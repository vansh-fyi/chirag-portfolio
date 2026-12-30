'use client';
import { uploadMedia } from '@/app/admin/actions';
import { MAX_STUDIO_IMAGE_BYTES } from '@/lib/content/media-limits';
import type { Media } from '@/lib/content/types';

const MAX_EDGE = 2400;
const toBlob = (canvas: HTMLCanvasElement, type: string, quality: number) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

/**
 * Redraws a photo at a sensible size before upload. Phone photos fit the upload limit, sideways
 * photos are turned upright, and location data stored inside the file is dropped.
 */
export async function prepareImage(file: File): Promise<File> {
  if (file.type === 'image/gif') return file;
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    throw new Error(
      `“${file.name}” could not be opened. Save it as a JPEG or PNG and add it again.`,
    );
  }
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('This browser could not prepare the image.');
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  for (const quality of [0.88, 0.7, 0.5]) {
    let blob = await toBlob(canvas, 'image/webp', quality);
    // Safari cannot write WebP and quietly returns a PNG. JPEG has no transparency, so flatten it.
    if (blob && blob.type !== 'image/webp') {
      context.globalCompositeOperation = 'destination-over';
      context.fillStyle = 'white';
      context.fillRect(0, 0, canvas.width, canvas.height);
      blob = await toBlob(canvas, 'image/jpeg', quality);
    }
    if (blob && blob.size <= MAX_STUDIO_IMAGE_BYTES) {
      const name = file.name.replace(/\.[^.]*$/, '') || 'image';
      return new File([blob], `${name}.${blob.type === 'image/webp' ? 'webp' : 'jpg'}`, {
        type: blob.type,
      });
    }
  }
  throw new Error('This image is too detailed to upload. Try a smaller version.');
}

export async function uploadImage(file: File): Promise<Media> {
  const prepared = await prepareImage(file);
  if (prepared.size > MAX_STUDIO_IMAGE_BYTES)
    throw new Error('This GIF is larger than 4 MB. Choose a smaller one.');
  const data = new FormData();
  data.set('file', prepared);
  const { media, error } = await uploadMedia(data);
  if (error || !media) throw new Error(error || 'The image could not be uploaded.');
  return media;
}

export const imageBlock = (media: Media) => ({
  type: 'image',
  attrs: {
    src: `/api/media/${media.id}`,
    mediaId: media.id,
    alt: media.alt,
    caption: media.caption,
    width: media.width,
    height: media.height,
  },
});
