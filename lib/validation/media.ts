import sharp from 'sharp';
/** Decode the input to reject forged headers and corrupt pixel data. */
export async function inspectImage(bytes: Uint8Array, declaredType: string) {
  const image = sharp(bytes, { failOn: 'warning', limitInputPixels: 40000000 });
  const metadata = await image.metadata();
  const mime = (
    { jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp' } as Record<
      string,
      string
    >
  )[metadata.format || ''];
  if (
    !mime ||
    mime !== declaredType ||
    !metadata.width ||
    !metadata.height ||
    metadata.width > 20000 ||
    metadata.height > 20000 ||
    (metadata.pages || 1) > 1
  )
    throw new Error(
      'Choose a valid, single-frame PNG, JPEG, GIF or WebP image up to 20,000 pixels per side.',
    );
  await image.raw().toBuffer();
  return { mime, width: metadata.width, height: metadata.height };
}
