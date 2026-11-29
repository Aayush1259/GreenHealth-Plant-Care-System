/**
 * Safety checks run before any Gemini call.
 *
 * The AI flows are Server Actions, so any browser can call them. guardAiCall makes
 * sure a call (1) comes from a verified Firebase user (guests get an anonymous
 * account), (2) carries a real image we are willing to send to Gemini, checked by
 * its bytes rather than the browser's claim, (3) stays within per-user, per-address
 * and daily limits, and (4) can be switched off with AI_ENABLED=false.
 * Limits are kept in memory per server instance.
 */
import { headers } from 'next/headers';
import { verifyIdToken } from '@/ai/auth';

export class AiGuardError extends Error {
  constructor(
    public readonly code: 'disabled' | 'unauthenticated' | 'invalid_image' | 'rate_limited' | 'daily_limit',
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

/** Recognise real image files by their first bytes. */
function looksLikeImage(bytes: Uint8Array): boolean {
  const at = (i: number, ...sig: number[]) => sig.every((b, k) => bytes[i + k] === b);
  const ascii = (i: number, s: string) => at(i, ...Array.from(s, (c) => c.charCodeAt(0)));
  return (
    at(0, 0xff, 0xd8, 0xff) || // JPEG
    at(0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a) || // PNG
    (ascii(0, 'RIFF') && ascii(8, 'WEBP')) || // WebP
    ascii(0, 'GIF87a') ||
    ascii(0, 'GIF89a') ||
    (ascii(4, 'ftyp') && ['heic', 'heix', 'mif1', 'msf1', 'heim', 'heis', 'hevc'].some((b) => ascii(8, b))) // HEIC/HEIF
  );
}

/** Throws AiGuardError unless the image is a real image data URL (≤ 5 MB) or an https URL on an allowed host. */
export function assertSafeImage(url: unknown): string {
  if (typeof url !== 'string' || url.length === 0) {
    throw new AiGuardError('invalid_image', 'Please add a photo of your plant.');
  }
  const data = DATA_URL.exec(url);
  if (data) {
    const b64 = data[2].replace(/\s/g, '');
    const bytes = Math.floor((b64.length * 3) / 4);
    if (bytes > MAX_IMAGE_BYTES) throw new AiGuardError('invalid_image', 'That photo is larger than 5 MB.');
    // Never trust the declared type: check the file's own signature.
    if (!looksLikeImage(Buffer.from(b64.slice(0, 64), 'base64'))) {
      throw new AiGuardError('invalid_image', 'That file is not a photo we can read. Please use JPEG, PNG, WebP or HEIC.');
    }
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

function limit(name: string, fallback: number): number {
  const n = Number(process.env[name]);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

function flag(name: string, fallback: boolean): boolean {
  const v = process.env[name];
  return v === undefined ? fallback : v.toLowerCase() === 'true';
}

/** Returns the verified user id, or throws when sign-in is required and the token is missing or invalid. */
export async function requireUser(idToken: unknown): Promise<string | null> {
  if (typeof idToken === 'string' && idToken.length > 0) {
    try {
      return (await verifyIdToken(idToken)).uid;
    } catch {
      throw new AiGuardError('unauthenticated', 'Your session has expired. Please refresh the page and try again.');
    }
  }
  if (flag('AI_REQUIRE_SIGN_IN', true)) {
    throw new AiGuardError('unauthenticated', 'Please refresh the page (or sign in) to analyse photos.');
  }
  return null;
}

const buckets = new Map<string, number[]>();
let day = '';
let dayCount = 0;

/** Throws AiGuardError when AI is off or a limit is reached; otherwise records the call. */
export async function checkAiQuota(uid: string | null = null): Promise<void> {
  if (!flag('AI_ENABLED', true)) {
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
  const ip = (h.get('x-forwarded-for') ?? '').split(',')[0].trim() || h.get('x-real-ip') || 'unknown';
  // Count per address and per account: new guest accounts from one address share its limit.
  const keys = [`ip:${ip}`, ...(uid ? [`uid:${uid}`] : [])];
  const now = Date.now();
  const hourAgo = now - 60 * 60 * 1000;
  const perHour = limit('AI_RATE_LIMIT_PER_HOUR', 20);
  const recent = keys.map((k) => (buckets.get(k) ?? []).filter((t) => t > hourAgo));
  if (recent.some((r) => r.length >= perHour)) {
    throw new AiGuardError('rate_limited', 'You have analysed a lot of photos this hour. Please wait a little and try again.');
  }
  keys.forEach((k, i) => buckets.set(k, [...recent[i], now]));
  if (buckets.size > 10_000) buckets.clear(); // keep memory bounded
  dayCount += 1;
}

/** All checks for one AI call, in order: identity, image, limits. */
export async function guardAiCall(photoUrl: unknown, idToken: unknown): Promise<void> {
  const uid = await requireUser(idToken);
  assertSafeImage(photoUrl);
  await checkAiQuota(uid);
}
