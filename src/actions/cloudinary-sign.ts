'use server';

/**
 * Signs one Cloudinary upload for a verified user.
 *
 * With signed uploads, nobody can upload to our Cloudinary account without asking
 * the server first, and the signature fixes the folder (one per user) and the
 * allowed image formats. Returns null when signing is not configured (local
 * development falls back to the unsigned preset) or the token is not valid.
 */
import { createHash } from 'node:crypto';
import { requireUser } from '@/ai/guard';

export interface UploadSignature {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  signature: string;
  folder: string;
  allowedFormats: string;
}

const ALLOWED_FORMATS = 'jpg,png,webp,heic';

export async function signImageUpload(idToken: string | undefined): Promise<UploadSignature | null> {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const secret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !secret) return null;

  let uid: string | null;
  try {
    uid = await requireUser(idToken);
  } catch {
    return null;
  }
  if (!uid) return null;

  const timestamp = Math.floor(Date.now() / 1000);
  const folder = `greenhealth/users/${uid}`;
  // Cloudinary signs the parameters in alphabetical order, joined with &, plus the secret.
  const toSign = `allowed_formats=${ALLOWED_FORMATS}&folder=${folder}&timestamp=${timestamp}`;
  const signature = createHash('sha1').update(toSign + secret).digest('hex');
  return { cloudName, apiKey, timestamp, signature, folder, allowedFormats: ALLOWED_FORMATS };
}
