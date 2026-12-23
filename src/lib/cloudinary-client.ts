/**
 * Browser-side Cloudinary upload.
 *
 * Production uses signed uploads: the server verifies the user and signs the upload
 * for that user's own folder and image formats only (src/actions/cloudinary-sign.ts).
 * Only if signing is not configured (local development) does it fall back to the
 * unsigned upload preset.
 */
import { signImageUpload } from '@/actions/cloudinary-sign';
import { getAiToken } from '@/lib/ai-token';
import { usingEmulator } from '@/lib/emulator';
import { readPhoto } from '@/lib/photo';

export interface UploadResult {
  url: string;
  publicId: string;
  success: boolean;
  error?: unknown;
}

const MAX_BYTES = 5 * 1024 * 1024;
const TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']);

async function toBlob(file: Blob | string): Promise<Blob> {
  if (typeof file !== 'string') return file;
  return (await fetch(file)).blob(); // data: or blob: URL from the camera
}

export async function uploadImage(file: Blob | string): Promise<UploadResult> {
  try {
    const blob = await toBlob(file);
    if (blob.size > MAX_BYTES) throw new Error('That photo is larger than 5 MB.');
    if (blob.type && !TYPES.has(blob.type)) throw new Error('Please use a JPEG, PNG, WebP or HEIC photo.');

    // Local testing: nothing leaves the computer, so keep a small copy in the local database.
    if (usingEmulator()) {
      const url = await readPhoto(new File([blob], 'photo', { type: blob.type }), 480);
      return { url, publicId: 'local', success: true };
    }

    const form = new FormData();
    form.append('file', blob);

    const signed = await signImageUpload(await getAiToken());
    let cloudName = signed?.cloudName;
    if (signed) {
      form.append('api_key', signed.apiKey);
      form.append('timestamp', String(signed.timestamp));
      form.append('signature', signed.signature);
      form.append('folder', signed.folder);
      form.append('allowed_formats', signed.allowedFormats);
    } else {
      const preset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;
      cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
      if (!preset || !cloudName) throw new Error('Image upload is not configured.');
      form.append('upload_preset', preset);
      form.append('folder', 'greenhealth/dev');
    }

    const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, { method: 'POST', body: form });
    if (!response.ok) throw new Error(`Upload failed (${response.status})`);
    const result = await response.json();
    return { url: result.secure_url, publicId: result.public_id, success: true };
  } catch (error) {
    console.error('Error uploading to Cloudinary:', error);
    return { url: '', publicId: '', success: false, error };
  }
}
