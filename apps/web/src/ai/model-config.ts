import { GoogleGenAI, Type, Schema } from '@google/genai';
import { z } from 'zod';
import { zodToJsonSchema } from 'zod-to-json-schema';

// Models configuration
export const MODELS = {
  FLASH: 'gemini-3.1-flash-lite',
  HYDROGEN: 'gemini-4-hydrogen',
  PRO: 'gemini-4-hydrogen',
} as const;

export interface GeminiOptions {
  preferredModel: string;
  temperature?: number;
  thinkingLevel?: 'none' | 'low' | 'medium' | 'high';
  responseSchema?: any; // Zod schema
  systemInstruction?: string;
}

const VERTEX_PROJECT =
  process.env.GCLOUD_PROJECT ||
  process.env.GOOGLE_CLOUD_PROJECT ||
  'agrisence-1dc30';
const VERTEX_LOCATION =
  process.env.GCLOUD_LOCATION ||
  process.env.GOOGLE_CLOUD_LOCATION ||
  'global';

// Client 1: AI Studio using Developer API Key (when configured)
let aiStudioClient: GoogleGenAI | null = null;
if (process.env.GEMINI_API_KEY) {
  aiStudioClient = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY, vertexai: false });
}

// Client 2: Vertex AI using Application Default Credentials (global endpoint)
let vertexClient: GoogleGenAI | null = null;
try {
  vertexClient = new GoogleGenAI({
    vertexai: true,
    project: VERTEX_PROJECT,
    location: VERTEX_LOCATION,
  });
} catch (err) {
  console.warn('[Gemini] Failed to initialize Vertex AI client:', err);
}

/**
 * Executes a prompt against Google Gen AI, routing via Vertex AI (when configured)
 * or AI Studio with automatic cross-model fallback between cheapest Flash-Lite and
 * Gemini 4 Hydrogen.
 */
export async function callGemini(prompt: any, options: GeminiOptions) {
  const modelChain = Array.from(
    new Set([options.preferredModel, MODELS.FLASH, MODELS.HYDROGEN])
  );

  const preferVertex =
    process.env.GOOGLE_GENAI_USE_VERTEXAI === 'true' || !aiStudioClient;
  const clients = (
    preferVertex
      ? [vertexClient, aiStudioClient]
      : [aiStudioClient, vertexClient]
  ).filter(Boolean) as GoogleGenAI[];
  
  if (clients.length === 0) {
    throw new Error('No Google Gen AI clients configured.');
  }

  // Convert Zod schema to JSON schema if provided
  let jsonSchema: Schema | undefined = undefined;
  if (options.responseSchema) {
    const rawSchema = zodToJsonSchema(options.responseSchema, { target: 'jsonSchema7' }) as any;
    // Remove unsupported fields for Gemini schema
    delete rawSchema.$schema;
    jsonSchema = rawSchema as Schema;
  }

  for (const client of clients) {
    for (const modelId of modelChain) {
      try {
        const response = await client.models.generateContent({
          model: modelId,
          contents: prompt,
          config: {
            temperature: options.temperature ?? 0.2,
            systemInstruction: options.systemInstruction,
            responseMimeType: options.responseSchema ? 'application/json' : 'text/plain',
            responseSchema: jsonSchema,
            // Only add thinking if it's explicitly enabled to medium or high (or handle per model specs)
            // thinkingConfig: options.thinkingLevel && options.thinkingLevel !== 'none' ? { thinkingLevel: options.thinkingLevel } : undefined,
          }
        });
        
        const text = response.text;
        if (!text) {
          throw new Error('Empty response received from model.');
        }
        
        if (options.responseSchema) {
           // Parse and validate with the original Zod schema
           return options.responseSchema.parse(JSON.parse(text));
        }
        
        return text;
      } catch (err) {
        console.warn(`[Gemini] Model ${modelId} with client ${client === aiStudioClient ? 'AI Studio' : 'Vertex'} failed.`, err);
        // Fall back to next model / client combination
      }
    }
  }
  
  throw new Error('All Gemini clients and models failed to generate content.');
}

/**
 * High-capability model for complex analytical reports (Gemini 4 Hydrogen)
 */
export function getReportModel() {
  return MODELS.HYDROGEN;
}

/**
 * Gemini 4 Hydrogen model alias
 */
export function getHydrogenModel() {
  return MODELS.HYDROGEN;
}

/**
 * Primary cheapest model for general AI flows (chatbot, disease detection, schemes, etc.)
 */
export function getPrimaryModel() {
  return MODELS.FLASH;
}

/**
 * Vision model for image analysis (disease detection, medicinal plants, soil)
 */
export function getVisionModel() {
  return MODELS.FLASH;
}

/**
 * Get the model name string for inline model references in flows
 */
export function getModelName(): string {
  return MODELS.FLASH;
}
