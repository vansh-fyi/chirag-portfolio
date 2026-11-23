'use client';
import { MediaImage } from '@/components/ui/media-image';
import { useId } from 'react';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Node, mergeAttributes } from '@tiptap/core';
import Image from '@tiptap/extension-image';
import {
  NodeViewWrapper,
  NodeViewContent,
  ReactNodeViewRenderer,
  type NodeViewProps,
} from '@tiptap/react';
import { Input, Textarea, Field } from '@/components/ui/primitives';
function ScriptView({ node, updateAttributes }: NodeViewProps) {
  const fieldId = useId();
  return (
    <NodeViewWrapper
      className="my-7 border-l-4 border-ink bg-line/20 p-4 font-mono text-sm"
      contentEditable={false}
    >
      <div className="mb-4 text-xs uppercase tracking-wide">Script cue</div>
      <div className="grid gap-3 sm:grid-cols-2">
        {(['cueType', 'speaker', 'dialogue', 'visual', 'note'] as const).map((key) => (
          <Field
            key={key}
            label={key === 'cueType' ? 'Scene / cue' : key[0].toUpperCase() + key.slice(1)}
            htmlFor={`${key}-${fieldId}`}
          >
            <Textarea
              id={`${key}-${fieldId}`}
              value={String(node.attrs[key] || '')}
              rows={key === 'dialogue' ? 3 : 1}
              onChange={(e) => updateAttributes({ [key]: e.target.value })}
            />
          </Field>
        ))}
      </div>
    </NodeViewWrapper>
  );
}
function NoteView({ node, updateAttributes }: NodeViewProps) {
  return (
    <NodeViewWrapper as="span" className="inline-block align-super text-xs" contentEditable={false}>
      <details className="inline-block">
        <summary
          className="cursor-pointer rounded bg-surface px-1"
          aria-label={`Edit ${node.attrs.kind}`}
        >
          [{node.attrs.kind === 'endnote' ? 'en' : 'fn'}]
        </summary>
        <span className="absolute z-20 block w-72 rounded-lg border border-line bg-canvas p-3 shadow-lg">
          <label className="block text-sm">
            {node.attrs.kind === 'endnote' ? 'Endnote' : 'Footnote'}
            <Input
              aria-label="Note text"
              value={String(node.attrs.text || '')}
              onChange={(e) => updateAttributes({ text: e.target.value })}
            />
          </label>
        </span>
      </details>
    </NodeViewWrapper>
  );
}
function CalloutView() {
  return (
    <NodeViewWrapper className="my-6 rounded-lg border border-line bg-line/20 p-4">
      <NodeViewContent className="leading-relaxed" />
    </NodeViewWrapper>
  );
}
function ImageView({ node, updateAttributes }: NodeViewProps) {
  return (
    <NodeViewWrapper as="figure" className="my-8" contentEditable={false}>
      <MediaImage
        mediaId={String(node.attrs.mediaId)}
        width={Number(node.attrs.width) || 1200}
        height={Number(node.attrs.height) || 675}
        alt={String(node.attrs.alt || '')}
        className="max-h-96 w-full object-cover"
      />
      <div className="grid gap-2 py-2 sm:grid-cols-2">
        <Input
          aria-label="Image alt text"
          placeholder="Describe this image"
          value={String(node.attrs.alt || '')}
          onChange={(e) => updateAttributes({ alt: e.target.value })}
        />
        <Input
          aria-label="Image caption"
          placeholder="Image caption"
          value={String(node.attrs.caption || '')}
          onChange={(e) => updateAttributes({ caption: e.target.value })}
        />
      </div>
    </NodeViewWrapper>
  );
}
export const ScriptCue = Node.create({
  name: 'scriptCue',
  group: 'block',
  atom: true,
  draggable: true,
  addAttributes: () =>
    Object.fromEntries(
      ['cueType', 'speaker', 'dialogue', 'visual', 'note'].map((k) => [k, { default: '' }]),
    ),
  parseHTML: () => [{ tag: 'div[data-script-cue]' }],
  renderHTML: ({ HTMLAttributes }) => [
    'div',
    mergeAttributes(HTMLAttributes, { 'data-script-cue': '' }),
  ],
  addNodeView: () => ReactNodeViewRenderer(ScriptView),
});
export const Callout = Node.create({
  name: 'callout',
  group: 'block',
  content: 'block+',
  defining: true,
  parseHTML: () => [{ tag: 'aside[data-callout]' }],
  renderHTML: ({ HTMLAttributes }) => [
    'aside',
    mergeAttributes(HTMLAttributes, { 'data-callout': '' }),
    0,
  ],
  addNodeView: () => ReactNodeViewRenderer(CalloutView),
});
export const Note = Node.create({
  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: new PluginKey('uniqueNoteIds'),
        appendTransaction(transactions, _oldState, state) {
          if (!transactions.some((transaction) => transaction.docChanged)) return null;
          const seen = new Set<string>();
          const transaction = state.tr;
          state.doc.descendants((node, pos) => {
            if (node.type.name !== 'note') return;
            let id = String(node.attrs.id || '');
            if (!id || seen.has(id)) {
              id = crypto.randomUUID();
              transaction.setNodeMarkup(pos, undefined, { ...node.attrs, id });
            }
            seen.add(id);
          });
          return transaction.docChanged ? transaction : null;
        },
      }),
    ];
  },
  name: 'note',
  group: 'inline',
  inline: true,
  atom: true,
  addAttributes: () => ({
    id: { default: '' },
    kind: { default: 'footnote' },
    text: { default: '' },
  }),
  parseHTML: () => [{ tag: 'span[data-note]' }],
  renderHTML: ({ HTMLAttributes }) => [
    'span',
    mergeAttributes(HTMLAttributes, { 'data-note': '' }),
    String(HTMLAttributes.text || ''),
  ],
  addNodeView: () => ReactNodeViewRenderer(NoteView),
});
export const LibraryImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      mediaId: { default: null },
      caption: { default: '' },
      width: { default: null },
      height: { default: null },
    };
  },
  addNodeView: () => ReactNodeViewRenderer(ImageView),
});
