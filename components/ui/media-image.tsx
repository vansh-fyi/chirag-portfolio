import Image, { type ImageProps } from 'next/image';
/** Private media must bypass the optimizer so publication checks run on every request. */
export function MediaImage({
  mediaId,
  alt,
  ...props
}: Omit<ImageProps, 'src' | 'alt' | 'unoptimized'> & { mediaId: string; alt: string }) {
  return <Image {...props} src={`/api/media/${mediaId}`} alt={alt} unoptimized />;
}
