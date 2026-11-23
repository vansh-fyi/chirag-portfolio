import { describe, it, expect } from 'vitest';
import { contentSchema } from '@/lib/validation/content';
import { inspectImage } from '@/lib/validation/media';
import sharp from 'sharp';
describe('bounded documents', () => {
  it('rejects extreme depth before recursive parsing', () => {
    let value: unknown = { type: 'paragraph' };
    for (let i = 0; i < 20000; i++) value = { type: 'blockquote', content: [value] };
    expect(contentSchema.safeParse({ type: 'doc', content: [value] }).success).toBe(false);
  });
  it('rejects duplicate note identities', () => {
    const note = { type: 'note', attrs: { id: 'a', kind: 'footnote', text: 'Original' } };
    expect(
      contentSchema.safeParse({
        type: 'doc',
        content: [{ type: 'paragraph', content: [note, structuredClone(note)] }],
      }).success,
    ).toBe(false);
  });
  it('rejects cycles without throwing', () => {
    const value: { type: string; content: unknown[] } = { type: 'doc', content: [] };
    value.content.push(value);
    expect(contentSchema.safeParse(value).success).toBe(false);
  });
  it('accepts distinct footnote and endnote content', () => {
    expect(
      contentSchema.safeParse({
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [
              { type: 'note', attrs: { id: 'one', kind: 'footnote', text: 'Citation' } },
              { type: 'note', attrs: { id: 'two', kind: 'endnote', text: 'Second' } },
            ],
          },
        ],
      }).success,
    ).toBe(true);
  });
});
describe('decoded uploads', () => {
  it('extracts real image dimensions', async () => {
    const bytes = await sharp({ create: { width: 3, height: 2, channels: 3, background: '#fff' } })
      .png()
      .toBuffer();
    expect(await inspectImage(bytes, 'image/png')).toEqual({
      mime: 'image/png',
      width: 3,
      height: 2,
    });
  });
  it('rejects forged image headers and MIME mismatches', async () => {
    await expect(inspectImage(new Uint8Array([137, 80, 78, 71, 0]), 'image/png')).rejects.toThrow();
    const bytes = await sharp({ create: { width: 1, height: 1, channels: 3, background: '#fff' } })
      .png()
      .toBuffer();
    await expect(inspectImage(bytes, 'image/jpeg')).rejects.toThrow();
  });
});
