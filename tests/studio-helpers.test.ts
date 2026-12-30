// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { cleanHtml, convertWordNotes } from '@/lib/editor/clean-html';
import { friendlyError } from '@/lib/content/errors';
import { defaultHomepage, readHomepage } from '@/lib/content/homepage';
import { isAutomaticSlug, slugForTitle } from '@/lib/content/metrics';
import { savePostSchema } from '@/lib/validation/content';

describe('web addresses', () => {
  it('always produces a valid address', () => {
    expect(slugForTitle('How ORS Was Discovered')).toBe('how-ors-was-discovered');
    expect(slugForTitle('सबसे कठिन फैसला')).toMatch(/^piece-[a-z0-9]{6}$/);
    expect(slugForTitle('a'.repeat(300)).length).toBeLessThanOrEqual(180);
  });
  it('follows the title only while it was generated from it', () => {
    expect(isAutomaticSlug('my-story', 'My story')).toBe(true);
    expect(isAutomaticSlug('my-story-a1b2', 'My story')).toBe(true);
    expect(isAutomaticSlug('chosen-by-hand', 'My story')).toBe(false);
  });
});
describe('messages for the writer', () => {
  it('never shows raw validation or database output', () => {
    const invalid = savePostSchema.safeParse({ category: 'work', title: '', slug: 'a', body: {} });
    expect(friendlyError(invalid.error)).toBe('Add a title of up to 300 characters.');
    expect(
      friendlyError({ code: '23505', message: 'duplicate key "posts_category_slug_key"' }),
    ).toMatch(/already uses that web address/);
    expect(friendlyError(new z.ZodError([]))).not.toMatch(/[[{]/);
  });
  it('keeps the wording the editor recognises as a conflict', () => {
    const text = 'This document changed elsewhere. Reload before saving.';
    expect(friendlyError({ code: '40001', message: text })).toBe(text);
  });
});
describe('pasted and imported HTML', () => {
  it('unwraps Google Docs and removes only outside images', () => {
    const { html, droppedImages } = cleanHtml(
      '<b id="docs-internal-guid-x"><p>One <b>bold</b></p><img src="https://x.test/a.png"><img mediaid="1" src="/api/media/1"></b>',
    );
    expect(droppedImages).toBe(1);
    expect(html).toBe('<p>One <b>bold</b></p><img mediaid="1" src="/api/media/1">');
  });
  it('turns Word footnotes into notes and removes the list they came from', () => {
    const html = convertWordNotes(
      '<p>Fact<sup><a href="#footnote-2" id="footnote-ref-2">[1]</a></sup>.</p><ol><li id="footnote-2"><p> The source. <a href="#footnote-ref-2">↑</a></p></li></ol>',
    );
    expect(html).toBe('<p>Fact<span data-note="" kind="footnote" text="The source."></span>.</p>');
  });
});
describe('homepage text', () => {
  it('falls back to the approved copy, but lets optional lines be hidden', () => {
    expect(readHomepage(undefined)).toEqual(defaultHomepage);
    expect(readHomepage({ headline: ' ', passions: '' })).toMatchObject({
      headline: defaultHomepage.headline,
      passions: '',
    });
  });
});
