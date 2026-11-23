import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { ArticleBody } from '@/components/content/body';
import { contentSchema } from '@/lib/validation/content';
import type { ContentNode } from '@/lib/content/types';
const render = (...content: ContentNode[]) =>
  renderToStaticMarkup(<ArticleBody document={{ type: 'doc', content }} />);
const text = (value: string): ContentNode => ({ type: 'text', text: value });

describe('allowlisted public renderer', () => {
  it('renders all supported inline marks', () => {
    const html = render({
      ...text('Words'),
      marks: ['bold', 'italic', 'underline', 'strike', 'code'].map((type) => ({ type })),
    });
    for (const tag of ['strong', 'em', 'u', 's', 'code']) expect(html).toContain(`<${tag}`);
    expect(html).toContain('Words');
  });
  it.each([
    'https://example.com/article',
    'http://example.com',
    'mailto:writer@example.com',
    'tel:+12345',
    '/work/story',
    '#note-source',
  ])('preserves safe links %s', (href) => {
    expect(render({ ...text('Read'), marks: [{ type: 'link', attrs: { href } }] })).toContain(
      `href="${href}"`,
    );
  });
  it.each([
    'javascript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    '//evil.example',
    'vbscript:evil',
    '/\\evil.example',
    '/\n/evil.example',
    'https://safe.example\\@evil.example',
  ])('drops unsafe link targets %s', (href) => {
    const html = render({ ...text('Read'), marks: [{ type: 'link', attrs: { href } }] });
    expect(html).not.toContain('href=');
    expect(html).toContain('Read');
  });
  it('escapes HTML in prose, code, script fields and note text', () => {
    const attack = '<script>alert("x")</script>';
    const html = render(
      { type: 'paragraph', content: [text(attack)] },
      { type: 'codeBlock', content: [text(attack)] },
      { type: 'scriptCue', attrs: { dialogue: attack } },
      { type: 'footnote', attrs: { id: 'source', text: attack } },
    );
    expect(html).not.toContain('<script>');
    expect(html.match(/&lt;script&gt;/g)).toHaveLength(4);
    expect(html).toContain('<pre><code>&lt;script&gt;');
  });
  it.each(['/\\evil.example', '/\n/evil.example', 'https://safe.example\\@evil.example'])(
    'rejects URL parser bypasses at validation boundary %j',
    (href) => {
      expect(
        contentSchema.safeParse({
          type: 'doc',
          content: [{ ...text('Read'), marks: [{ type: 'link', attrs: { href } }] }],
        }).success,
      ).toBe(false);
    },
  );
  it('renders structured script cues with visual and production notes', () => {
    const html = render({
      type: 'scriptCue',
      attrs: {
        cueType: 'FAST ZOOM',
        speaker: 'HOST',
        dialogue: 'A line.',
        visual: 'Wide shot.',
        note: 'Hold two beats.',
      },
    });
    for (const value of [
      '[SCRIPT CUE · FAST ZOOM]',
      '<strong>HOST: </strong>',
      'A line.',
      'Wide shot.',
      'Hold two beats.',
    ])
      expect(html).toContain(value);
  });
  it('renders screenplay columns as table headers and cells', () => {
    const cell = (type: string, value: string) => ({
      type,
      content: [{ type: 'paragraph', content: [text(value)] }],
    });
    const html = render({
      type: 'table',
      content: [
        {
          type: 'tableRow',
          content: [cell('tableHeader', 'Script'), cell('tableHeader', 'Screenplay')],
        },
        {
          type: 'tableRow',
          content: [cell('tableCell', 'Narration'), cell('tableCell', 'Cut to wide')],
        },
      ],
    });
    expect(html).toMatch(/<table.*<th[^>]*><p>Script<\/p><\/th><th[^>]*><p>Screenplay<\/p><\/th>/);
    expect(html).toMatch(/<td[^>]*><p>Narration<\/p><\/td><td[^>]*><p>Cut to wide<\/p><\/td>/);
  });
  it('links footnotes and endnotes to stable notes and backlinks', () => {
    const html = render(
      ...['footnote', 'endnote'].map((type, i) => ({
        type,
        attrs: { id: `source-${i}`, text: `Citation ${i}` },
      })),
    );
    for (let i = 0; i < 2; i++) {
      expect(html).toContain(`id="ref-source-${i}"`);
      expect(html).toContain(`href="#note-source-${i}"`);
      expect(html).toContain(`id="note-source-${i}"`);
      expect(html).toContain(`href="#ref-source-${i}"`);
      expect(html).toContain(`aria-label="Note ${i + 1}"`);
    }
  });
  it('renders headings, lists, quotes, callouts, breaks and dividers', () => {
    const html = render(
      { type: 'heading', attrs: { level: 3 }, content: [text('Heading')] },
      { type: 'heading', attrs: { level: 99 }, content: [text('Safe heading')] },
      {
        type: 'orderedList',
        attrs: { start: 3 },
        content: [{ type: 'listItem', content: [{ type: 'paragraph', content: [text('Item')] }] }],
      },
      { type: 'bulletList', content: [] },
      { type: 'blockquote', content: [text('Quote')] },
      { type: 'callout', content: [text('Context')] },
      { type: 'hardBreak' },
      { type: 'horizontalRule' },
    );
    for (const fragment of [
      '<h3>Heading</h3>',
      '<h2>Safe heading</h2>',
      '<ol start="3">',
      '<li>',
      '<ul>',
      '<blockquote',
      '<aside',
      '<br',
      '<hr',
    ])
      expect(html).toContain(fragment);
  });
  it('ignores unknown nodes and external image URLs without a library media id', () => {
    const html = render(
      { type: 'iframe', attrs: { src: 'https://evil.example' }, content: [text('hidden')] },
      { type: 'image', attrs: { src: 'https://evil.example/image.png' } },
    );
    expect(html).not.toMatch(/iframe|evil\.example|hidden|<img/);
  });
  it('renders library images with escaped alt text and caption', () => {
    const html = render({
      type: 'image',
      attrs: {
        mediaId: '12345678-1234-4234-8234-123456789abc',
        alt: 'Scene "study"',
        caption: 'A <frame>',
      },
    });
    expect(html).toContain('<img');
    expect(html).toContain('alt="Scene &quot;study&quot;"');
    expect(html).toContain('<figcaption');
    expect(html).toContain('A &lt;frame&gt;');
  });
  it('validates supported public documents and rejects unsafe links and arbitrary nodes', () => {
    expect(
      contentSchema.safeParse({
        type: 'doc',
        content: [
          { type: 'codeBlock', content: [text('const x = 1;')] },
          { type: 'scriptCue', attrs: { speaker: 'HOST', dialogue: 'Hello' } },
        ],
      }).success,
    ).toBe(true);
    for (const node of [
      { type: 'iframe' },
      { ...text('Click'), marks: [{ type: 'link', attrs: { href: 'javascript:alert(1)' } }] },
    ])
      expect(contentSchema.safeParse({ type: 'doc', content: [node] }).success).toBe(false);
  });
});
