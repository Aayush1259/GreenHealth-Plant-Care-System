const MAX_SIDE = 1600;
const MAX_BYTES = 5 * 1024 * 1024;

function toDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error('That photo could not be read.'));
    reader.readAsDataURL(blob);
  });
}

/** Draws a photo at a sensible size. Large phone photos then upload quickly, and hidden data such as GPS is dropped. */
export function drawPhoto(source: CanvasImageSource, width: number, height: number, maxSide = MAX_SIDE): string {
  const scale = Math.min(1, maxSide / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('This browser could not prepare the photo.');
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.88);
}

export async function readPhoto(file: File, maxSide = MAX_SIDE): Promise<string> {
  if (file.type && !file.type.startsWith('image/')) throw new Error('Please choose a photo.');
  try {
    const bitmap = await createImageBitmap(file);
    return drawPhoto(bitmap, bitmap.width, bitmap.height, maxSide);
  } catch {
    // Some browsers cannot open HEIC photos, but the plant check can.
    if (!/heic|heif/i.test(file.type + file.name)) throw new Error('That file is not a photo we can read. Please use JPEG, PNG or WebP.');
    if (file.size > MAX_BYTES) throw new Error('That photo is larger than 5 MB.');
    return toDataUrl(file);
  }
}
