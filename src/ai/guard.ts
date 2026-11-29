/**
 * Safety checks run before any Gemini call.
 *
 * The AI flows are Server Actions, so any browser can call them. This module
 * makes sure a call (1) carries an image we are willing to send to Gemini,
 * (2) stays within per-visitor and daily limits, and (3) can be switched off
 * with AI_ENABLED=false. Limits are kept in memory per server instance: a
 * best-effort brake until per-user limits arrive with sign-in checks (Phase 2).
 */
import { headers } from 'next/headers';

export class AiGuardError extends Error {
  constructor(
    public readonly code: 'disabled' | 'invalid_image' | 'rate_limited' | 'daily_limit',
    message: string,
  ) {
    super(message);
    this.name = 'AiGuardError';
  }
}

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const DATA_URL = /^data:image\/(jpeg|jpg|png|webp|gif|heic|heif);base64,([A-Za-z0-9+/=\s]+)$/;
// Remote images we accept: uploads to our Cloudinary account, and the sample photos on the site.
const REMOTE_HOSTS = new Set(['res.cloudinary.com', 'images.pexels.com', 'images.unsplash.com']);

/** Throws AiGuardError unless the image is a small data URL or an https URL on an allowed host. */
export function assertSafeImage(url: unknown): string {
  if (typeof url !== 'string' || url.length === 0) {
    throw new AiGuardError('invalid_image', 'Please add a photo of your plant.');
  }
  const data = DATA_URL.exec(url);
  if (data) {
    const bytes = Math.floor((data[2].replace(/\s/g, '').length * 3) / 4);
    if (bytes > MAX_IMAGE_BYTES) throw new AiGuardError('invalid_image', 'That photo is larger than 5 MB.');
    return url;
  }
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new AiGuardError('invalid_image', 'That image link could not be read.');
  }
  if (parsed.protocol !== 'https:' || !REMOTE_HOSTS.has(parsed.hostname)) {
    throw new AiGuardError('invalid_image', 'Please upload a photo instead of linking to one.');
  }
  const cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  if (parsed.hostname === 'res.cloudinary.com' && cloud && !parsed.pathname.startsWith(`/${cloud}/`)) {
    throw new AiGuardError('invalid_image', 'Please upload a photo instead of linking to one.');
  }
  return url;
}

const perVisitor = new Map<string, number[]>();
let day = '';
let dayCount = 0;

function limit(name: string, fallback: number): number {
  const n = Number(process.env[name]);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

/** Throws AiGuardError when AI is off or a limit is reached; otherwise records the call. */
export async function checkAiQuota(): Promise<void> {
  if ((process.env.AI_ENABLED ?? 'true').toLowerCase() === 'false') {
    throw new AiGuardError('disabled', 'Plant analysis is paused right now. Please try again later.');
  }

  const today = new Date().toISOString().slice(0, 10);
  if (today !== day) {
    day = today;
    dayCount = 0;
  }
  if (dayCount >= limit('AI_DAILY_CAP', 300)) {
    throw new AiGuardError('daily_limit', 'Today’s free analyses are used up. Please try again tomorrow.');
  }

  const h = await headers();
  const visitor = (h.get('x-forwarded-for') ?? '').split(',')[0].trim() || h.get('x-real-ip') || 'unknown';
  const now = Date.now();
  const hourAgo = now - 60 * 60 * 1000;
  const recent = (perVisitor.get(visitor) ?? []).filter((t) => t > hourAgo);
  if (recent.length >= limit('AI_RATE_LIMIT_PER_HOUR', 20)) {
    throw new AiGuardError('rate_limited', 'You have analysed a lot of photos this hour. Please wait a little and try again.');
  }
  recent.push(now);
  perVisitor.set(visitor, recent);
  if (perVisitor.size > 5000) perVisitor.clear(); // keep memory bounded
  dayCount += 1;
}
