// Prepares a picture the way the model expects: centre square, 224 pixels, grayscale.
// This happens in the browser, so the original file is never uploaded.
import { XRAY_SIZE as SIZE } from '../../shared/types';

export async function readXray(file: File): Promise<string> {
  if (!['image/png', 'image/jpeg'].includes(file.type)) throw new Error('Choose a PNG or JPEG image. DICOM is not supported.');
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error('That image could not be read. It may be damaged.');
  });
  const side = Math.min(bitmap.width, bitmap.height);
  if (side < SIZE) throw new Error(`The image is too small. It needs to be at least ${SIZE} pixels on each side.`);

  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const context = canvas.getContext('2d')!;
  context.imageSmoothingQuality = 'high';
  context.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, SIZE, SIZE);
  bitmap.close();

  const { data } = context.getImageData(0, 0, SIZE, SIZE);
  const gray = new Uint8Array(SIZE * SIZE);
  let colour = 0;
  for (let i = 0; i < gray.length; i++) {
    const [r, g, b] = [data[4 * i], data[4 * i + 1], data[4 * i + 2]];
    colour += Math.max(r, g, b) - Math.min(r, g, b);
    gray[i] = Math.round((r + g + b) / 3);
  }
  // X-rays are gray. This stops obvious mistakes; it cannot tell whether a gray picture is a chest.
  if (colour / gray.length > 12) throw new Error('This looks like a colour picture, not an X-ray.');

  return btoa(Array.from(gray, (v) => String.fromCharCode(v)).join(''));
}

/** Turns the stored grayscale pixels back into something an <img> can show. */
export function pixelsToDataUrl(pixels: string): string {
  const gray = atob(pixels);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const context = canvas.getContext('2d')!;
  const image = context.createImageData(SIZE, SIZE);
  for (let i = 0; i < gray.length; i++) {
    const v = gray.charCodeAt(i);
    image.data.set([v, v, v, 255], 4 * i);
  }
  context.putImageData(image, 0, 0);
  return canvas.toDataURL();
}
