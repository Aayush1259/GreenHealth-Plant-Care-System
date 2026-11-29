/**
 * Minimal Gemini client: send one image and a prompt, get JSON back.
 * Server-only; the API key never reaches the browser.
 */
import { GoogleGenAI, type Schema } from '@google/genai';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

let client: GoogleGenAI | null = null;

export function geminiModel(): string {
  return process.env.GEMINI_MODEL || 'gemini-2.5-flash';
}

function getClient(): GoogleGenAI {
  const apiKey = process.env.GOOGLE_GENAI_API_KEY;
  if (!apiKey) throw new Error('GOOGLE_GENAI_API_KEY is not set');
  client ??= new GoogleGenAI({ apiKey });
  return client;
}

export interface InlineImage {
  mimeType: string;
  data: string; // base64
}

/**
 * Turns a data URL or an already-vetted https URL (see guard.ts) into inline image
 * data. Remote images are fetched without following redirects, with a timeout and
 * a size limit, and must really be images.
 */
export async function toInlineImage(url: string): Promise<InlineImage> {
  const dataUrl = /^data:(image\/[a-z+.-]+);base64,(.+)$/i.exec(url);
  if (dataUrl) return { mimeType: dataUrl[1].toLowerCase(), data: dataUrl[2].replace(/\s/g, '') };

  const res = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`Image download failed (${res.status})`);
  const mimeType = (res.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
  if (!mimeType.startsWith('image/')) throw new Error('The link did not return an image');
  const declared = Number(res.headers.get('content-length') ?? 0);
  if (declared > MAX_IMAGE_BYTES) throw new Error('Image is larger than 5 MB');
  const bytes = Buffer.from(await res.arrayBuffer());
  if (bytes.length > MAX_IMAGE_BYTES) throw new Error('Image is larger than 5 MB');
  return { mimeType, data: bytes.toString('base64') };
}

/** Asks Gemini about one image and returns the parsed JSON answer. */
export async function askAboutImage(imageUrl: string, prompt: string, responseSchema: Schema): Promise<unknown> {
  const image = await toInlineImage(imageUrl);
  const response = await getClient().models.generateContent({
    model: geminiModel(),
    contents: [{ role: 'user', parts: [{ inlineData: image }, { text: prompt }] }],
    config: { responseMimeType: 'application/json', responseSchema, temperature: 0.2 },
  });
  const text = response.text;
  if (!text) throw new Error('Gemini returned an empty answer');
  return JSON.parse(text);
}
