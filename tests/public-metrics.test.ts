import { describe, expect, it } from 'vitest';
import { plainText, readingTime, slugify, wordCount } from '@/lib/content/metrics';
import { slugify as validationSlugify, slugSchema } from '@/lib/validation/content';
import type { ContentDocument } from '@/lib/content/types';

describe('public content metrics', () => {
  it('joins inline marks without inventing word boundaries and separates blocks', () => {
    const document: ContentDocument = {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [
            { type: 'text', text: 'Story' },
            { type: 'text', text: 'telling', marks: [{ type: 'bold' }] },
          ],
        },
        { type: 'paragraph', content: [{ type: 'text', text: ' matters.' }] },
      ],
    };
    expect(plainText(document)).toBe('Storytelling  matters.');
    expect(wordCount(document)).toBe(2);
  });
  it('preserves adjacent code spans and line breaks when extracting code blocks', () => {
    const code = {
      type: 'codeBlock',
      content: [
        { type: 'text', text: 'const val' },
        { type: 'text', text: 'ue = 1;\nreturn value;' },
      ],
    };
    expect(plainText(code)).toBe('const value = 1;\nreturn value;');
  });
  it('counts structured script cues and note text', () => {
    expect(
      wordCount({
        type: 'scriptCue',
        attrs: {
          cueType: 'ZOOM',
          speaker: 'HOST',
          dialogue: 'Hello there',
          visual: 'Wide shot',
          note: 'Pause',
        },
      }),
    ).toBe(7);
    expect(plainText({ type: 'note', attrs: { text: 'Source citation' } })).toBe('Source citation');
  });
  it.each(['', '  \n\t ', { type: 'doc', content: [] }])('handles empty content: %j', (input) => {
    expect(wordCount(input)).toBe(0);
    expect(readingTime(input)).toBe(1);
  });
  it('counts Unicode whitespace and rounds up at 200 words per minute', () => {
    expect(wordCount('one\n two\tthree\u00a0four')).toBe(4);
    expect(readingTime('word '.repeat(200))).toBe(1);
    expect(readingTime('word '.repeat(201))).toBe(2);
    expect(readingTime('word '.repeat(400))).toBe(2);
  });
});

describe('public slugs', () => {
  it.each([
    ['  Crème brûlée!  ', 'creme-brulee'],
    ['The Toughest Choice (Fiction)', 'the-toughest-choice-fiction'],
    ['A / B___C — D', 'a-b-c-d'],
    ['Already-slugged-123', 'already-slugged-123'],
    ['!!!', ''],
  ])('normalizes %s consistently', (input, expected) => {
    expect(slugify(input)).toBe(expected);
    expect(validationSlugify(input)).toBe(expected);
    expect(slugify(expected)).toBe(expected);
    expect(slugSchema.safeParse(expected).success).toBe(Boolean(expected));
  });
  it.each(['', '-leading', 'trailing-', 'double--dash', 'UPPER', '../draft', 'has space'])(
    'rejects invalid route slug %j',
    (value) => {
      expect(slugSchema.safeParse(value).success).toBe(false);
    },
  );
});
