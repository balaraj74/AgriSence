
'use server';
import {z} from 'zod';
import { getWeatherInfo } from './weather-search';
import { getDiagnosisHistory } from '@/lib/actions/diagnoses';
import { callGemini, getVisionModel } from "@/ai/model-config";

const MAX_DIAGNOSIS_IMAGES = 5;
const MAX_SINGLE_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_TOTAL_IMAGE_BYTES = 12 * 1024 * 1024;
const IMAGE_FETCH_TIMEOUT_MS = 15000;
const TRUSTED_STORAGE_BUCKET = 'agrisence-1dc30.firebasestorage.app';

function assertTrustedImageUrl(rawUri: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(rawUri);
  } catch {
    throw new Error('Invalid image URL.');
  }
  if (parsed.protocol !== 'https:' || parsed.username || parsed.password || parsed.port) {
    throw new Error('Untrusted image URL destination.');
  }
  const isFirebaseStorageHost =
    parsed.hostname === 'firebasestorage.googleapis.com' &&
    parsed.pathname.startsWith(`/v0/b/${TRUSTED_STORAGE_BUCKET}/o/`);
  const isGcsStorageHost =
    parsed.hostname === 'storage.googleapis.com' &&
    parsed.pathname.startsWith(`/${TRUSTED_STORAGE_BUCKET}/`);
  if (!isFirebaseStorageHost && !isGcsStorageHost) {
    throw new Error('Untrusted image URL destination.');
  }
  return parsed;
}

function estimateBase64ByteLength(b64: string): number {
  const clean = b64.replace(/\s+/g, '');
  const padding = clean.endsWith('==') ? 2 : clean.endsWith('=') ? 1 : 0;
  return Math.max(0, Math.floor((clean.length * 3) / 4) - padding);
}

async function fetchImageWithLimits(
  uri: string,
  totalTracker: { bytes: number }
): Promise<{ inlineData: { mimeType: string; data: string } }> {
  const url = assertTrustedImageUrl(uri);
  const imgResp = await fetch(url.toString(), {
    redirect: 'error',
    signal: AbortSignal.timeout(IMAGE_FETCH_TIMEOUT_MS),
  });
  if (!imgResp.ok) {
    throw new Error(`Failed to fetch image URL (${imgResp.status})`);
  }

  const contentLengthHeader = imgResp.headers.get('content-length');
  if (contentLengthHeader) {
    const declaredLength = Number(contentLengthHeader);
    if (Number.isFinite(declaredLength) && declaredLength > MAX_SINGLE_IMAGE_BYTES) {
      await imgResp.body?.cancel();
      throw new Error('Image exceeds per-image size limit.');
    }
    if (
      Number.isFinite(declaredLength) &&
      totalTracker.bytes + declaredLength > MAX_TOTAL_IMAGE_BYTES
    ) {
      await imgResp.body?.cancel();
      throw new Error('Total image payload exceeds aggregate size limit.');
    }
  }

  if (!imgResp.body) {
    throw new Error('Image response had no readable body.');
  }

  const reader = imgResp.body.getReader();
  const chunks: Uint8Array[] = [];
  let singleBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value || value.byteLength === 0) continue;

      if (singleBytes + value.byteLength > MAX_SINGLE_IMAGE_BYTES) {
        await reader.cancel();
        throw new Error('Image exceeds per-image size limit.');
      }
      if (totalTracker.bytes + value.byteLength > MAX_TOTAL_IMAGE_BYTES) {
        await reader.cancel();
        throw new Error('Total image payload exceeds aggregate size limit.');
      }

      singleBytes += value.byteLength;
      totalTracker.bytes += value.byteLength;
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const mimeType = imgResp.headers.get('content-type') || 'image/jpeg';
  return {
    inlineData: {
      mimeType,
      data: Buffer.concat(chunks, singleBytes).toString('base64'),
    },
  };
}

const DiagnoseCropDiseaseInputSchema = z.object({
  imageUris: z.array(z.string()).describe("A list of photos of a plant leaf, as data URIs. Up to 5 images. Format: 'data:<mimetype>;base64,<encoded_data>'."),
  geolocation: z.object({
    latitude: z.number(),
    longitude: z.number(),
  }).describe("The geolocation where the images were taken."),
  userId: z.string().describe("The ID of the user requesting the diagnosis for history tracking."),
  language: z.string().describe("The language for the response, e.g., 'English', 'Kannada', 'Hindi'."),
});
export type DiagnoseCropDiseaseInput = z.infer<typeof DiagnoseCropDiseaseInputSchema>;

const DiagnoseCropDiseaseOutputSchema = z.object({
  plantIdentification: z.object({
      isPlant: z.boolean().describe("Confirms if the image contains a plant. Set to false if the image quality is too poor (e.g., blurry, dark, partial view) to make a reliable identification."),
      plantName: z.string().describe("The common name of the identified plant. If not identifiable or if image quality is poor, provide a reason (e.g., 'Image too blurry', 'Not a plant')."),
      confidence: z.number().min(0).max(1).describe("The AI's confidence in the plant identification, from 0.0 to 1.0."),
  }),
  diseaseDiagnosis: z.object({
    diseaseName: z.string().describe("Name of the detected disease. 'Healthy' if no issue is found. 'Uncertain' if confidence is too low."),
    severity: z.enum(["Low", "Medium", "High", "Unknown"]).describe("The severity level of the issue."),
    affectedParts: z.array(z.string()).describe("The plant parts that are affected (e.g., 'Leaves', 'Stem', 'Fruit')."),
    confidenceScore: z.number().min(0).max(1).describe("The AI's confidence in the diagnosis, from 0.0 to 1.0."),
  }),
  remedies: z.object({
    chemicalRemedy: z.string().describe("Provide a very detailed, step-by-step suggested chemical treatment plan. Include common safe pesticide/fungicide names, recommended dosage (e.g., ml per liter of water), application timing, and safety precautions. The explanation should be easy for a farmer to understand and act upon."),
    organicRemedy: z.string().describe("Provide a very detailed, step-by-step guide to organic or home-based remedies. Explain how to prepare and apply the remedy, the frequency of application, and what results to expect. Make it practical for a farmer."),
    preventiveMeasures: z.string().describe("Provide a comprehensive and detailed list of preventive measures to avoid this issue in the future. Explain each measure clearly, covering topics like soil treatment, irrigation adjustments, crop rotation, and sanitation practices."),
  }),
  historicalInsight: z.string().describe("Provide a plausible, simulated historical insight based on the location and season. This should be a full sentence, e.g., 'In recent years, farmers in your district have reported a rise in downy mildew cases during the late monsoon season due to high humidity.'"),
  farmingRecommendations: z.object({
      alternativeCrops: z.string().describe("Suggest alternative crops or specific crop rotation practices in detail. Explain why these alternatives are beneficial for reducing the recurrence of the diagnosed disease."),
      preservationTips: z.string().describe("Provide detailed recommendations and practical tips for preserving the unaffected produce from the harvest to minimize losses."),
  }),
  nextDiseaseRisk: z.string().describe("Based on the current diagnosis and forecast, predict the next most likely disease or pest risk for this crop in the coming weeks. Provide a detailed explanation and suggest at least one key preventive action the farmer can take now.")
});
export type DiagnoseCropDiseaseOutput = z.infer<typeof DiagnoseCropDiseaseOutputSchema>;


export async function diagnoseCropDisease(input: DiagnoseCropDiseaseInput): Promise<DiagnoseCropDiseaseOutput> {
        try {
              if (!Array.isArray(input.imageUris) || input.imageUris.length === 0) {
                throw new Error('At least one crop image is required.');
              }
              if (input.imageUris.length > MAX_DIAGNOSIS_IMAGES) {
                throw new Error(`At most ${MAX_DIAGNOSIS_IMAGES} images can be analyzed per scan.`);
              }
              // 1. Fetch weather data
              let weatherData = null;
              try {
                weatherData = await getWeatherInfo({
                    lat: input.geolocation.latitude,
                    lon: input.geolocation.longitude
                });
              } catch (weatherError) {
                  console.warn("Could not fetch weather data, proceeding without it.", weatherError);
              }
              
              // 2. Fetch user's diagnosis history
              let historyData = "No previous diagnosis history available.";
              try {
                  const historyRecords = await getDiagnosisHistory(input.userId);
                  if (historyRecords.length > 0) {
                      historyData = historyRecords.slice(0, 5).map(record => 
                          `- Date: ${record.timestamp.toLocaleDateString()}, Plant: ${record.plantName}, Disease: ${record.diseaseName}, Severity: ${record.severity}`
                      ).join('\n');
                  }
              } catch (historyError) {
                  console.warn("Could not fetch diagnosis history.", historyError);
              }

              const weatherInfo = weatherData ? JSON.stringify(weatherData, null, 2) : "Not available";
              const promptText = `You are an expert agronomist and plant pathologist AI. Your task is to provide a comprehensive and highly detailed crop health report for a farmer. The explanations must be clear, thorough, and easy to understand.
IMPORTANT: Generate the entire response, including all names and descriptions, in the following language: ${input.language}.

1.  **Image Quality Check**: First, analyze the image quality. If it's too blurry, dark, or partial, set 'isPlant' to false and explain the issue in 'plantName'. Do not proceed with diagnosis.
2.  **Plant Identification**: If the image is clear, identify the plant, its common name, and your confidence.
3.  **Disease Diagnosis**: Analyze the plant for any signs of disease, stress, or deficiency. Determine the disease name, severity, affected parts, and your confidence score.
4.  **Generate Comprehensive Report**: Based on your analysis and the context below, provide a full, detailed report in the required JSON format. Ensure every section provides a deep, practical explanation.

The final output must be structured into these sections:
-   **Plant Identification**: { isPlant, plantName, confidence }
-   **Disease Diagnosis**: { diseaseName, severity, affectedParts, confidenceScore }
-   **Remedies**:
    -   \`chemicalRemedy\`: Provide a highly detailed, step-by-step chemical solution. Include common safe pesticide/fungicide names and specific dosage instructions (e.g., 'mix 2ml of BrandName per 1 liter of water'). Explain the best time to apply it and any safety measures.
    -   \`organicRemedy\`: Provide a highly detailed, step-by-step guide to an effective organic or home-based remedy. Explain the preparation process, application method, and frequency in simple terms.
    -   \`preventiveMeasures\`: List and explain in detail comprehensive preventive actions for the future. Go beyond simple lists; explain *why* each action (like soil treatment or irrigation adjustments) is important.
-   **Historical Insight**: Generate a plausible, simulated historical insight based on the location and season (e.g., "Last year in your district, there was a noticeable increase in fungal blight cases during the monsoon season.").
-   **Farming Recommendations**:
    -   \`alternativeCrops\`: Suggest alternative crops or specific crop rotation practices in detail. Explain why these are effective.
    -   \`preservationTips\`: Provide practical and detailed tips for preserving the currently unaffected produce from the harvest.
-   **Next Disease Risk**: Based on the current diagnosis, weather forecast, and history, predict the next most likely disease or pest risk for this crop in the coming weeks. Provide a detailed explanation for this prediction and suggest one key, well-explained preventive action.

Use the following contextual information to refine your analysis. Pay close attention to the user's past diagnosis history to identify recurring issues.

CONTEXT:
- Geolocation: Latitude ${input.geolocation.latitude}, Longitude ${input.geolocation.longitude}
- Current Weather & Forecast: ${weatherInfo}
- User's Recent Diagnosis History:
${historyData}
`;
              
              const totalImageBytes = { bytes: 0 };
              const imageParts = await Promise.all(
                input.imageUris.map(async (uri) => {
                  const match = uri.match(/^data:([^;]+);base64,(.+)$/);
                  if (match) {
                    const b64 = match[2]!;
                    const approxBytes = estimateBase64ByteLength(b64);
                    if (approxBytes > MAX_SINGLE_IMAGE_BYTES) {
                      throw new Error('Image exceeds per-image size limit.');
                    }
                    if (totalImageBytes.bytes + approxBytes > MAX_TOTAL_IMAGE_BYTES) {
                      throw new Error('Total image payload exceeds aggregate size limit.');
                    }
                    totalImageBytes.bytes += approxBytes;
                    return { inlineData: { mimeType: match[1]!, data: b64 } };
                  }
                  if (uri.startsWith('http://') || uri.startsWith('https://')) {
                    return fetchImageWithLimits(uri, totalImageBytes);
                  }
                  const rawB64 = uri.split(',')[1] || uri;
                  const approxBytes = estimateBase64ByteLength(rawB64);
                  if (approxBytes > MAX_SINGLE_IMAGE_BYTES) {
                    throw new Error('Image exceeds per-image size limit.');
                  }
                  if (totalImageBytes.bytes + approxBytes > MAX_TOTAL_IMAGE_BYTES) {
                    throw new Error('Total image payload exceeds aggregate size limit.');
                  }
                  totalImageBytes.bytes += approxBytes;
                  return { inlineData: { mimeType: 'image/jpeg', data: rawB64 } };
                })
              );

              const promptPayload = [
                ...imageParts,
                promptText,
              ];
              
              const output = await callGemini(promptPayload, {
                preferredModel: getVisionModel(),
                responseSchema: DiagnoseCropDiseaseOutputSchema,
              });

              if (!output) {
                throw new Error("No output was generated by the AI model.");
              }

              return output;

            } catch (error: any) {
               console.error("Error in diagnoseCropDiseaseFlow:", error);
               throw new Error(`The AI model failed to process the request. Details: ${error.message || 'Unknown error'}`);
            }
        }
