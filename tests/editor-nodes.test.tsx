// @vitest-environment jsdom
import { Editor, type JSONContent } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import { TableKit } from '@tiptap/extension-table';
import { afterEach, describe, expect, it } from 'vitest';
import { ScriptCue, Callout, Note, LibraryImage } from '@/lib/editor/extensions';
import { contentSchema } from '@/lib/validation/content';

const editors: Editor[] = [];
function editor(content: JSONContent | string) {
  const instance = new Editor({
    extensions: [
      StarterKit.configure({ link: { openOnClick: false }, trailingNode: false }),
      TableKit,
      ScriptCue,
      Callout,
      Note,
      LibraryImage,
    ],
    content,
  });
  editors.push(instance);
  return instance;
}
afterEach(() => {
  editors.splice(0).forEach((instance) => instance.destroy());
});
const doc = (...content: JSONContent[]): JSONContent => ({ type: 'doc', content });
const text = (value: string): JSONContent => ({ type: 'text', text: value });
const paragraph = (...content: JSONContent[]): JSONContent => ({ type: 'paragraph', content });
const mediaId = '12345678-1234-4234-8234-123456789abc';

function roundtrip(content: JSONContent) {
  const source = editor(content);
  source.state.doc.check();
  const json = source.getJSON();
  const html = source.getHTML();
  const parsed = editor(html);
  parsed.state.doc.check();
  expect(parsed.getJSON()).toEqual(json);
  expect(editor(json).getJSON()).toEqual(json);
  expect(contentSchema.safeParse(json).success).toBe(true);
  return { json, html, source };
}

describe('Tiptap editor node schema roundtrips', () => {
  it('preserves Script and Screenplay in distinct columns and supports adding rows', () => {
    const { source, html } = roundtrip(
      doc({
        type: 'table',
        content: [
          {
            type: 'tableRow',
            content: ['Script', 'Screenplay'].map((title) => ({
              type: 'tableHeader',
              content: [paragraph(text(title))],
            })),
          },
          {
            type: 'tableRow',
            content: ['Narration', 'Cut to a wide shot'].map((line) => ({
              type: 'tableCell',
              content: [paragraph(text(line))],
            })),
          },
        ],
      }),
    );
    expect(html).toMatch(/<th[^>]*><p>Script<\/p><\/th><th[^>]*><p>Screenplay<\/p><\/th>/);
    source.commands.setTextSelection(5);
    expect(source.commands.addRowAfter()).toBe(true);
    expect(source.getJSON().content?.[0].content).toHaveLength(3);
    expect(contentSchema.safeParse(source.getJSON()).success).toBe(true);
  });
  it('preserves all structured script cue fields, punctuation and Unicode through JSON and HTML', () => {
    const attrs = {
      cueType: 'CAMERA · WIDE',
      speaker: 'HOST (V.O.)',
      dialogue: '“Salt & water” <pause> — हिंदी',
      visual: 'Cut to A > B',
      note: 'Hold "two" beats.',
    };
    const { json, html, source } = roundtrip(doc({ type: 'scriptCue', attrs }));
    expect(json.content?.[0]).toEqual({ type: 'scriptCue', attrs });
    expect(html).toContain('data-script-cue');
    expect(source.schema.nodes.scriptCue.isAtom).toBe(true);
    expect(source.schema.nodes.scriptCue.spec.draggable).toBe(true);
  });

  it('keeps rich callout children, inline marks and multiple blocks', () => {
    const content = [
      paragraph({ ...text('A marked passage'), marks: [{ type: 'bold' }] }),
      {
        type: 'bulletList',
        content: [{ type: 'listItem', content: [paragraph(text('Context & detail'))] }],
      },
    ];
    const { json, html, source } = roundtrip(doc({ type: 'callout', content }));
    expect(json.content?.[0].content).toEqual(content);
    expect(html).toContain('<aside data-callout=');
    expect(() => source.schema.nodes.callout.createChecked()).toThrow(/Invalid content/);
    expect(
      source.schema.nodes.callout.createChecked(null, source.schema.nodes.paragraph.create())
        .childCount,
    ).toBe(1);
  });

  it.each(['footnote', 'endnote'])(
    'preserves inline %s identity and text between adjacent words',
    (kind) => {
      const attrs = { id: `source-${kind}`, kind, text: 'Citation “original” <source> & हिंदी' };
      const { json, html, source } = roundtrip(
        doc(paragraph(text('Before'), { type: 'note', attrs }, text(' after.'))),
      );
      expect(json.content?.[0].content?.[1]).toEqual({ type: 'note', attrs });
      const before = json.content?.[0].content?.[0];
      const after = json.content?.[0].content?.[2];
      if (!before || before.type !== 'text' || !('text' in before))
        throw new Error('Opening text was lost');
      if (!after || after.type !== 'text' || !('text' in after))
        throw new Error('Closing text was lost');
      expect(before.text).toBe('Before');
      expect(after.text).toBe(' after.');
      expect(html).toContain('data-note');
      expect(source.schema.nodes.note.isInline).toBe(true);
      expect(source.schema.nodes.note.isAtom).toBe(true);
    },
  );

  it('preserves library image identity, accessible metadata and source without externalizing the image', () => {
    const attrs = {
      src: `/api/media/${mediaId}`,
      mediaId,
      alt: 'A "scene" & detail',
      title: 'Original image',
      caption: 'Frame <study> — हिंदी',
    };
    const { json, html } = roundtrip(doc({ type: 'image', attrs }));
    expect(json.content?.[0].attrs).toMatchObject(attrs);
    expect(html).toContain(`/api/media/${mediaId}`);
    expect(html).not.toContain('<study>');
  });

  it('keeps mixed custom nodes in their original order and retains distinct note ids', () => {
    const { json } = roundtrip(
      doc(
        paragraph(text('Opening'), {
          type: 'note',
          attrs: { id: 'first', kind: 'footnote', text: 'First citation' },
        }),
        {
          type: 'scriptCue',
          attrs: {
            cueType: 'CUT',
            speaker: 'HOST',
            dialogue: 'Original line',
            visual: '',
            note: '',
          },
        },
        { type: 'callout', content: [paragraph(text('Context'))] },
        {
          type: 'image',
          attrs: { src: `/api/media/${mediaId}`, mediaId, alt: 'Frame', caption: '' },
        },
        paragraph(text('Closing'), {
          type: 'note',
          attrs: { id: 'second', kind: 'endnote', text: 'Second citation' },
        }),
      ),
    );
    expect(json.content?.map((node) => node.type)).toEqual([
      'paragraph',
      'scriptCue',
      'callout',
      'image',
      'paragraph',
    ]);
    const firstNote = json.content?.[0].content?.[1];
    const secondNote = json.content?.[4].content?.[1];
    if (!firstNote || firstNote.type !== 'note' || !('attrs' in firstNote))
      throw new Error('First note was lost');
    if (!secondNote || secondNote.type !== 'note' || !('attrs' in secondNote))
      throw new Error('Second note was lost');
    expect(firstNote.attrs?.id).toBe('first');
    expect(secondNote.attrs?.id).toBe('second');
  });
});
