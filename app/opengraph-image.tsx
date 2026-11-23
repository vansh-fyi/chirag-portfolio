import { ImageResponse } from 'next/og';
export const alt = 'Chirag Mohan — Creative Writer';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export default function OpenGraphImage() {
  return new ImageResponse(
    <div tw="flex h-full w-full flex-col justify-center bg-stone-300 p-24 text-stone-900">
      <div tw="mb-8 text-3xl uppercase tracking-widest">Chirag Mohan</div>
      <div tw="flex flex-col text-7xl">
        <div>Stories Crafted for</div>
        <div>Restless Minds.</div>
      </div>
      <div tw="mt-12 text-3xl">Creative writing · Scripts · Fiction</div>
    </div>,
    size,
  );
}
