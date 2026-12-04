import { getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

export const runtime = 'nodejs';

const locale = z.enum(['en-IN', 'hi-IN', 'kn-IN']);
const inputSchema = z.discriminatedUnion('task', [
  z.object({
    task: z.literal('asr'), locale,
    audio: z.string().min(32).max(384_000).regex(/^[A-Za-z0-9+/]+={0,2}$/),
  }),
  z.object({ task: z.literal('tts'), locale, text: z.string().trim().min(1).max(800) }),
  z.object({
    task: z.literal('metric'), locale,
    event: z.enum(['guide_done', 'guide_skipped', 'task_opened', 'result_shown', 'unrecognized', 'voice_retry']),
    flow: z.enum(['weather', 'market', 'scan']).optional(),
    elapsedMs: z.number().int().min(0).max(600_000).optional(),
  }),
  z.object({
    task: z.literal('market'),
    crop: z.enum(['Tomato', 'Onion', 'Potato']),
    market: z.enum(['Bangalore', 'Mysore', 'Kolar']),
  }),
]);

const districts = {
  Bangalore: 'Bengaluru',
  Mysore: 'Mysuru',
  Kolar: 'Kolar',
} as const;

async function lookupMarket(crop: string, market: keyof typeof districts) {
  if (!process.env.DATA_GOV_IN_API_KEY) throw new Error('Market provider unavailable');
  const district = districts[market];
  // Use the OGD portal's data endpoint. The API hostname is unreachable from App Hosting.
  const url = new URL('https://www.data.gov.in/backend/dataapi/v1/resource/9ef84268-d588-465a-a308-a864a43d0070');
  url.search = new URLSearchParams({
    'api-key': process.env.DATA_GOV_IN_API_KEY, format: 'json', limit: '100',
    'filters[state]': 'Karnataka', 'filters[district]': district, 'filters[commodity]': crop,
  }).toString();
  const response = await fetch(url, { cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(12_000) });
  if (!response.ok) throw new Error('Market provider unavailable');
  const result = z.object({ records: z.array(z.object({
    state: z.string(), district: z.string(), market: z.string().trim().min(1), commodity: z.string(), variety: z.string(),
    arrival_date: z.string(), modal_price: z.coerce.number(),
  })) }).parse(await response.json());
  const prices = result.records.flatMap((row) => {
    const date = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(row.arrival_date);
    if (!date || row.district.trim().toLowerCase() !== district.toLowerCase() ||
        row.commodity.toLowerCase() !== crop.toLowerCase() ||
        row.state.toLowerCase() !== 'karnataka' || !Number.isFinite(row.modal_price) ||
        row.modal_price <= 0) return [];
    const iso = `${date[3]}-${date[2]}-${date[1]}`;
    const time = Date.parse(iso);
    if (!Number.isFinite(time) || new Date(time).toISOString().slice(0, 10) !== iso ||
        time > Date.now()) return [];
    return [{ date: iso, market: row.market, price: row.modal_price, variety: row.variety }];
  }).sort((a, b) => b.date.localeCompare(a.date));
  return prices[0] ?? null;
}

export async function POST(request: NextRequest) {
  const authorization = request.headers.get('authorization');
  if (!authorization?.startsWith('Bearer ')) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }
  try {
    const app = getApps()[0] ?? initializeApp();
    await getAuth(app).verifyIdToken(authorization.slice(7));
  } catch {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }
  // Read a bounded body before JSON parsing, including for chunked uploads.
  const reader = request.body?.getReader();
  if (!reader) return NextResponse.json({ error: 'invalid' }, { status: 400 });
  const chunks: Uint8Array[] = [];
  let size = 0;
  let payload: unknown;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 390_000) {
        await reader.cancel();
        return NextResponse.json({ error: 'too_large' }, { status: 413 });
      }
      chunks.push(value);
    }
    payload = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    return NextResponse.json({ error: 'invalid' }, { status: 400 });
  }
  const parsed = inputSchema.safeParse(payload);
  if (!parsed.success) return NextResponse.json({ error: 'invalid' }, { status: 400 });

  try {
    const input = parsed.data;
    if (input.task === 'metric') {
      const { event, locale, flow, elapsedMs } = input;
      console.info(JSON.stringify({ event: 'farm_guide_pilot', action: event, locale, flow, elapsedMs }));
      return NextResponse.json({ ok: true });
    }
    if (input.task === 'market') {
      return NextResponse.json({ quote: await lookupMarket(input.crop, input.market) });
    }
    const sourceLanguage = input.locale.slice(0, 2);
    const key = process.env.BHASHINI_INFERENCE_KEY;
    const serviceId = process.env[`BHASHINI_${input.task.toUpperCase()}_${sourceLanguage.toUpperCase()}_SERVICE_ID`];
    if (!key || !serviceId) throw new Error('Speech provider unavailable');
    if (input.task === 'asr' && Buffer.from(input.audio, 'base64').toString('ascii', 4, 8) !== 'ftyp') {
      return NextResponse.json({ error: 'invalid_audio' }, { status: 400 });
    }
    const response = await fetch('https://dhruva-api.bhashini.gov.in/services/inference/pipeline', {
      method: 'POST',
      headers: { Authorization: key, 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(15_000),
      body: JSON.stringify({
        pipelineTasks: [{
          taskType: input.task,
          config: {
            language: { sourceLanguage }, serviceId,
            ...(input.task === 'asr' ? { audioFormat: 'm4a', samplingRate: 16000 } : { gender: 'female', audioFormat: 'wav' }),
          },
        }],
        inputData: input.task === 'asr'
          ? { audio: [{ audioContent: input.audio }] }
          : { input: [{ source: input.text }] },
      }),
    });
    if (!response.ok) throw new Error('Speech provider unavailable');
    const result = await response.json();
    const output = result.pipelineResponse?.[0];
    if (output?.taskType !== input.task) throw new Error('Unexpected speech response');
    if (input.task === 'asr') {
      const transcript = output.output?.[0]?.source;
      return NextResponse.json({ transcript: typeof transcript === 'string' ? transcript.trim().slice(0, 800) : '' });
    }
    const audio = output.audio?.[0]?.audioContent;
    if (typeof audio !== 'string' || !audio || audio.length > 3_000_000) throw new Error('Invalid speech audio');
    return NextResponse.json({ audio });
  } catch {
    return NextResponse.json({ error: 'unavailable' }, { status: 503 });
  }
}
