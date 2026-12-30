'use client';
import type { Media } from '@/lib/content/types';
import { cleanHtml, convertWordNotes } from './clean-html';
import { uploadImage } from './upload-image';

export const IMPORT_TYPES = '.docx,.txt';
const escape = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Reads a document in the browser. The words come across unchanged; layout is simplified. */
export async function importDocument(file: File): Promise<{
  title: string;
  html: string;
  media: Media[];
  droppedImages: number;
}> {
  const extension = file.name.split('.').pop()?.toLowerCase();
  let title = file.name.replace(/\.[^.]*$/, '');
  if (extension === 'txt') {
    const html = (await file.text())
      .replace(/\r\n?/g, '\n')
      .split(/\n{2,}/)
      .filter((block) => block.trim())
      .map((block) => `<p>${escape(block.trim()).replace(/\n/g, '<br>')}</p>`)
      .join('');
    return { title, html, media: [], droppedImages: 0 };
  }
  if (extension !== 'docx')
    throw new Error(
      extension === 'pdf' || extension === 'doc'
        ? 'Open this file in Google Docs, choose File → Download → Microsoft Word (.docx), then import that.'
        : 'Choose a Word document (.docx) or a plain text file (.txt).',
    );
  const { default: mammoth } = await import('mammoth');
  const media: Media[] = [];
  let droppedImages = 0;
  const { value } = await mammoth
    .convertToHtml(
      { arrayBuffer: await file.arrayBuffer() },
      {
        styleMap: ['u => u', 'strike => s'],
        convertImage: mammoth.images.imgElement(async (image) => {
          try {
            const bytes = await image.readAsArrayBuffer();
            const item = await uploadImage(
              new File([bytes], `${title} image`, { type: image.contentType }),
            );
            media.push(item);
            return {
              src: `/api/media/${item.id}`,
              mediaid: item.id,
              width: String(item.width),
              height: String(item.height),
            };
          } catch {
            droppedImages++;
            return { src: '' };
          }
        }),
      },
    )
    .catch(() => {
      throw new Error('This Word document could not be read. Save it again as .docx and retry.');
    });
  const doc = new DOMParser().parseFromString(cleanHtml(convertWordNotes(value)).html, 'text/html');
  // Word wraps pictures in a paragraph; here an image is its own block.
  doc.querySelectorAll('p > img, h1 > img, h2 > img').forEach((img) => {
    const parent = img.parentElement!;
    parent.after(img);
    if (!parent.textContent?.trim() && !parent.children.length) parent.remove();
  });
  const first = doc.body.firstElementChild;
  if (first?.tagName === 'H1' && first.textContent?.trim()) {
    title = first.textContent.trim();
    first.remove();
  }
  return { title, html: doc.body.innerHTML, media, droppedImages };
}
