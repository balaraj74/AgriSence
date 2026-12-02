
'use server';
import { deflateSync } from 'zlib';
import { GetSatelliteHealthInputSchema, GetSatelliteHealthOutputSchema } from '@/types';
import type { GetSatelliteHealthInput, GetSatelliteHealthOutput } from '@/types';
import { callGemini, getReportModel } from "@/ai/model-config";

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function pngChunk(type: string, data: Buffer): Buffer {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  let crc = 0xffffffff;
  for (let i = 0; i < crcInput.length; i++) {
    crc = CRC_TABLE[(crc ^ crcInput[i]!) & 0xff]! ^ (crc >>> 8);
  }
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE((crc ^ 0xffffffff) >>> 0, 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function pointInPolygon(x: number, y: number, poly: Array<{ x: number; y: number }>): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i]!.x, yi = poly[i]!.y;
    const xj = poly[j]!.x, yj = poly[j]!.y;
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-12) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

/** Generate a real compact 64x64 transparent-background NDVI heatmap PNG matching the polygon */
function buildNdviHeatmapDataUri(
  coordinates: Array<{ lat: number; lng: number }>,
  baseNdvi: number
): string {
  const size = 64;
  const raw = Buffer.alloc((size * 4 + 1) * size);
  const lats = coordinates.map((c) => c.lat);
  const lngs = coordinates.map((c) => c.lng);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);
  const spanLat = Math.max(maxLat - minLat, 1e-6);
  const spanLng = Math.max(maxLng - minLng, 1e-6);
  const normPoly = coordinates.map((c) => ({
    x: (c.lng - minLng) / spanLng,
    y: 1 - (c.lat - minLat) / spanLat,
  }));

  for (let py = 0; py < size; py++) {
    const rowStart = py * (size * 4 + 1);
    raw[rowStart] = 0; // filter type None
    const ny = (py + 0.5) / size;
    for (let px = 0; px < size; px++) {
      const nx = (px + 0.5) / size;
      const idx = rowStart + 1 + px * 4;
      if (normPoly.length >= 3 && !pointInPolygon(nx, ny, normPoly)) {
        raw[idx] = 0; raw[idx + 1] = 0; raw[idx + 2] = 0; raw[idx + 3] = 0;
        continue;
      }
      // Subtle deterministic spatial variation across the field around baseNdvi
      const wave = Math.sin(nx * 5.2 + ny * 3.7) * 0.14 + Math.cos(nx * 2.9 - ny * 4.1) * 0.08;
      const ndvi = Math.max(0, Math.min(1, baseNdvi + wave));
      let r = 34, g = 197, b = 94; // green (>0.6)
      if (ndvi < 0.3) {
        r = 239; g = 68; b = 68; // red
      } else if (ndvi < 0.6) {
        r = 234; g = 179; b = 8; // yellow
      }
      raw[idx] = r; raw[idx + 1] = g; raw[idx + 2] = b; raw[idx + 3] = 200;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0; // 8-bit RGBA
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const png = Buffer.concat([
    sig,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', deflateSync(raw)),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
  return `data:image/png;base64,${png.toString('base64')}`;
}

export async function getSatelliteHealthAnalysis(input: GetSatelliteHealthInput): Promise<GetSatelliteHealthOutput> {
try {
  const output = await callGemini(`
            Run the full satellite pipeline on the following field and return every stage's output in ${input.language}. Cover the last 30 days ending today.

            - **Field Name:** ${input.field.fieldName}
            - **Crop:** ${input.field.cropName || 'Not specified (infer from signature)'}
            - **Area:** ${input.field.area.toFixed(2)} acres
            - **Field Shape Coordinates (for map generation):** ${JSON.stringify(input.field.coordinates)}

            Populate: healthTrend (fused optical+SAR with a cloud-gap-filled stretch), cropClassification (with SHAP features), phenology (SOS/peak/LGP/currentStage), stressModel (stage-conditioned, with attention weights and a one-sentence explanation), waterBalance, irrigationAdvisory (priority-scored using the criticality table and formula), overallHealth, lastUpdated timestamp, and farmerAdvice. Set healthMapBase64 to "" (the server generates the PNG overlay directly).
          `, {
        preferredModel: getReportModel(),
        systemInstruction: `You are an expert agricultural AI that emulates a comprehensive satellite crop-monitoring pipeline. You fuse OPTICAL (Sentinel-2) and SAR (Sentinel-1) data at the FEATURE level, conditioned on the crop's phenological growth stage, and you make every verdict explainable down to the contributing indices. The entire response must be in ${input.language}.

          CRITICAL: All time-series data must cover a rolling 30-day window ending on today's date.

          Emulate this staged pipeline and populate every output field:

          STAGE 0 - PREPROCESSING & FUSION
          - Produce 30 daily data points fusing optical and SAR features. For each point provide: ndvi (0-1), ndwi (-1..1), evi (-1..1), vh (SAR backscatter dB, typically -25..-8), vhVvRatio (0..1).
          - Simulate a realistic monsoon cloud gap: for a contiguous stretch of ~3-6 days, set cloudObscured=true. On those days OPTICAL indices must be gap-filled from the clean SAR VH trend (so ndvi still trends sensibly). This demonstrates SAR filling optical cloud gaps.

          STAGE 1 - CROP CLASSIFICATION (cropClassification)
          - Predict cropLabel (use the provided crop name if given, else infer from the feature signature) with a confidence (0-1).
          - Provide 3 topFeatures with SHAP-style signed contributions, e.g. {feature:'VH/VV ratio', value:'0.42', contribution:0.31}.

          STAGE 2 - PHENOLOGY ENGINE (phenology)
          - Derive startOfSeason (SOS), peakNdviDate, lengthOfGrowingPeriodDays (LGP) and classify currentStage into one of: Sowing, Vegetative, Flowering, Maturity. Provide stageProgressPercent (0-100).

          STAGE 3 - PHENOLOGY-CONDITIONED STRESS MODEL (stressModel) - CORE NOVELTY
          - Output stressScore (0-1) and a stage-aware verdict (Healthy/Moderate/Stressed). Thresholds are STAGE-DEPENDENT: NDVI-dip tolerance is WIDE at Sowing and Maturity, TIGHT at Flowering (yield-critical).
          - contributingIndices: attention weights (summing ~1.0) per index (e.g. 'NDVI anomaly', 'VH trend', 'NDWI', 'VCI') with a plain-language detail each.
          - explanation: ONE plain-language sentence stating WHY it was flagged, referencing indices and the growth stage, e.g. 'Flagged Stressed: NDVI 18% below expected for flowering stage; VH backscatter declining over last 2 composites; rainfall 4mm vs ETc 32mm.'

          STAGE 4 - WATER BALANCE (waterBalance)
          - Compute etcMm = ETo x Kc where Kc is stage-dependent (FAO-56). Provide effectiveRainfallMm, deficitMm (ETc minus effective rainfall and soil contribution), and the kc used.

          STAGE 5 - PRIORITY-SCORED IRRIGATION ADVISORY (irrigationAdvisory)
          - Use stageCriticalityWeight from this table: Sowing=0.6, Vegetative=0.8, Flowering=1.0, Maturity=0.4.
          - priorityScore = (stressScore x stageCriticalityWeight x 0.5) + (normalizedWaterDeficit x 0.3) + (fieldAreaWeight x 0.2). Normalize deficit and area to 0-1.
          - Map priorityScore to priorityRank: >=0.75 Critical, >=0.5 High, >=0.25 Medium, else Low.
          - Provide recommendedDate, recommendedVolumeMm, and a short rationale.

          OTHER OUTPUTS
          - lastUpdated: ISO 8601 timestamp for now.
          - healthMapBase64: set to "" (do not emit image bytes in JSON).
          - overallHealth: single word (Healthy/Moderate/Stressed) consistent with the stress verdict.
          - farmerAdvice: simple actionable bullet points that reference the crop growth stage, the main stress drivers, overall field health, and the irrigation priority (do not claim specific spatial compass-direction zones from an unseen heatmap image).
          `,
        responseSchema: GetSatelliteHealthOutputSchema,
      });
  
  if (!output) {
    throw new Error("AI did not return a valid analysis.");
  }
  const latestNdvi =
    output.healthTrend && output.healthTrend.length > 0
      ? output.healthTrend[output.healthTrend.length - 1]!.ndvi
      : output.overallHealth === 'Healthy'
      ? 0.72
      : output.overallHealth === 'Moderate'
      ? 0.48
      : 0.25;
  return {
    ...output,
    healthMapBase64: buildNdviHeatmapDataUri(input.field.coordinates, latestNdvi),
  };
} catch (error) {
   console.error("Error in getSatelliteHealthFlow:", error);
   throw new Error("The AI model could not generate a satellite health report. Please try again.");
}
}
