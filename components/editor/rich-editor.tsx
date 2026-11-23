'use client';
import { useEffect, useRef, useState } from 'react';
import { useEditor, EditorContent, useEditorState, type Editor } from '@tiptap/react';
import { BubbleMenu } from '@tiptap/react/menus';
import StarterKit from '@tiptap/starter-kit';
import { TableKit } from '@tiptap/extension-table';
import { DragHandle } from '@tiptap/extension-drag-handle-react';
import { GripVertical, Plus, ArrowUp, ArrowDown } from 'lucide-react';
import { ScriptCue, Callout, Note, LibraryImage } from '@/lib/editor/extensions';
import type { ContentDocument, Media } from '@/lib/content/types';
import { Button, Select, Input, Field, Textarea } from '@/components/ui/primitives';
import { Popover, Dialog, Tooltip } from '@/components/ui/overlays';
import { MediaLibrary } from './media-library';
import { writingTableClass } from '@/design-system/writing-table';

function insertScreenplayTable(editor: Editor) {
  if (editor.isActive('table')) return;
  editor
    .chain()
    .focus()
    .insertContent([
      {
        type: 'table',
        content: [
          {
            type: 'tableRow',
            content: ['Script', 'Screenplay'].map((text) => ({
              type: 'tableHeader',
              content: [{ type: 'paragraph', content: [{ type: 'text', text }] }],
            })),
          },
          {
            type: 'tableRow',
            content: Array.from({ length: 2 }, () => ({
              type: 'tableCell',
              content: [{ type: 'paragraph' }],
            })),
          },
        ],
      },
      { type: 'paragraph' },
    ])
    .run();
}

function Tools({ editor, tableControls = false }: { editor: Editor; tableControls?: boolean }) {
  useEditorState({
    editor,
    selector: ({ editor }) =>
      editor.state.selection.from +
      ':' +
      editor.state.selection.to +
      ':' +
      editor.state.doc.content.size +
      ':' +
      JSON.stringify(editor.getAttributes('heading')) +
      editor.isActive('bold') +
      editor.isActive('italic') +
      editor.isActive('underline'),
  });
  const [url, setUrl] = useState('');
  return (
    <>
      <Select
        aria-label="Paragraph style"
        value={editor.isActive('heading') ? String(editor.getAttributes('heading').level) : 'p'}
        onChange={(e) => {
          const value = e.target.value;
          if (value === 'p') editor.chain().focus().setParagraph().run();
          else
            editor
              .chain()
              .focus()
              .toggleHeading({ level: Number(value) as 1 | 2 | 3 | 4 | 5 | 6 })
              .run();
        }}
      >
        <option value="p">Paragraph</option>
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <option value={n} key={n}>
            Heading {n}
          </option>
        ))}
      </Select>
      {(['bold', 'italic', 'underline'] as const).map((name, i) => (
        <Tooltip label={`${name} (⌘ / Ctrl + ${['B', 'I', 'U'][i]})`} key={name}>
          <Button
            variant="ghost"
            aria-label={name}
            aria-pressed={editor.isActive(name)}
            onClick={() => {
              const chain = editor.chain().focus();
              if (name === 'bold') chain.toggleBold().run();
              if (name === 'italic') chain.toggleItalic().run();
              if (name === 'underline') chain.toggleUnderline().run();
            }}
            className="px-3 aria-pressed:bg-line/50"
          >
            {['B', 'I', 'U'][i]}
          </Button>
        </Tooltip>
      ))}
      <Button
        variant="ghost"
        aria-pressed={editor.isActive('bulletList')}
        onClick={() => editor.chain().focus().toggleBulletList().run()}
      >
        Bullets
      </Button>
      <Button
        variant="ghost"
        aria-pressed={editor.isActive('orderedList')}
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
      >
        Numbered
      </Button>
      <Popover trigger={<Button variant="ghost">Link</Button>}>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (/^(https?:\/\/|mailto:|tel:|\/[^/]|#)/i.test(url)) {
              editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
              setUrl('');
            }
          }}
        >
          <Field label="Link address" htmlFor="editor-link">
            <Input
              id="editor-link"
              value={url}
              placeholder="https://…"
              onChange={(e) => setUrl(e.target.value)}
              required
              pattern="(https?://|mailto:|tel:|/[^/]|#).*"
            />
          </Field>
          <Button type="submit">Apply link</Button>
          <Button
            variant="ghost"
            type="button"
            onClick={() => editor.chain().focus().unsetLink().run()}
          >
            Remove link
          </Button>
        </form>
      </Popover>
      <Button
        variant="ghost"
        onClick={() => editor.chain().focus().undo().run()}
        disabled={!editor.can().undo()}
      >
        Undo
      </Button>
      <Button
        variant="ghost"
        onClick={() => editor.chain().focus().redo().run()}
        disabled={!editor.can().redo()}
      >
        Redo
      </Button>
      {tableControls && editor.isActive('table') && (
        <Popover trigger={<Button variant="secondary">Table</Button>}>
          <div className="flex flex-col gap-1">
            <Button variant="ghost" onClick={() => editor.chain().focus().addRowAfter().run()}>
              Add row below
            </Button>
            <Button variant="ghost" onClick={() => editor.chain().focus().deleteRow().run()}>
              Delete row
            </Button>
          </div>
        </Popover>
      )}
    </>
  );
}
export function RichEditor({
  document,
  onChange,
  media,
  resetKey,
}: {
  document: ContentDocument;
  onChange: (doc: ContentDocument) => void;
  media: Media[];
  resetKey: number;
}) {
  const [showMedia, setShowMedia] = useState(false);
  const lastReset = useRef(resetKey);
  const [noteKind, setNoteKind] = useState<'footnote' | 'endnote' | null>(null);
  const [noteText, setNoteText] = useState('');
  const editor = useEditor({
    extensions: [
      StarterKit.configure({ link: { openOnClick: false }, trailingNode: false }),
      TableKit.configure({
        table: { HTMLAttributes: { class: `my-8 ${writingTableClass}` } },
        tableHeader: { HTMLAttributes: { class: 'text-left' } },
      }),
      ScriptCue,
      Callout,
      Note,
      LibraryImage,
    ],
    immediatelyRender: false,
    content: document,
    onUpdate: ({ editor }) => onChange(editor.getJSON() as ContentDocument),
    editorProps: {
      attributes: {
        'aria-label': 'Article body',
        role: 'textbox',
        'aria-multiline': 'true',
        class:
          'min-h-96 text-base sm:text-lg leading-relaxed text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus [&_p]:mb-6 [&_h1]:text-3xl [&_h1]:font-bold [&_h2]:text-2xl [&_h2]:font-bold [&_h3]:text-xl [&_h3]:font-bold [&_h4]:text-lg [&_h4]:font-bold [&_h5]:font-bold [&_h6]:font-bold [&_h1]:mt-10 [&_h2]:mt-10 [&_h3]:mt-8 [&_blockquote]:border-l-2 [&_blockquote]:border-ink [&_blockquote]:pl-5 [&_blockquote]:italic [&_blockquote]:my-8 [&_ul]:list-disc [&_ul]:ml-6 [&_ol]:list-decimal [&_ol]:ml-6 [&_hr]:my-10 [&_hr]:border-line [&_a]:underline [&_pre]:overflow-auto [&_pre]:bg-surface [&_pre]:p-4 [&_pre]:font-mono [&_pre]:text-sm',
      },
    },
  });
  useEffect(() => {
    if (editor && resetKey !== lastReset.current) {
      lastReset.current = resetKey;
      editor.commands.setContent(document, { emitUpdate: false });
    }
  }, [resetKey, editor, document]);
  if (!editor) return <p role="status">Opening your writing desk…</p>;
  function move(direction: -1 | 1) {
    if (!editor) return;
    const { $from } = editor.state.selection;
    if ($from.depth < 1) return;
    const index = $from.index(0);
    const blocks = editor.getJSON().content || [];
    const other = index + direction;
    if (other < 0 || other >= blocks.length) return;
    [blocks[index], blocks[other]] = [blocks[other], blocks[index]];
    editor.commands.setContent({ type: 'doc', content: blocks });
  }
  return (
    <>
      <div className="sticky top-studio-header z-30 -mx-6 mb-8 flex flex-wrap items-center gap-1 border-y border-line/50 bg-canvas/95 px-4 py-2">
        <Tools editor={editor} tableControls />
      </div>
      <div className="mb-6 flex flex-wrap gap-1">
        <Popover
          trigger={
            <Button variant="secondary">
              <Plus size={16} />
              Add block
            </Button>
          }
        >
          <div className="flex flex-col items-stretch gap-1">
            {[
              [
                'Paragraph',
                () => editor.chain().focus().insertContent({ type: 'paragraph' }).run(),
              ],
              ['Image & caption', () => setShowMedia(true)],
              ['Script / Screenplay table', () => insertScreenplayTable(editor)],
              [
                'Script cue',
                () =>
                  editor
                    .chain()
                    .focus()
                    .insertContent({
                      type: 'scriptCue',
                      attrs: { cueType: '', speaker: '', dialogue: '', visual: '', note: '' },
                    })
                    .run(),
              ],
              ['Pull quote', () => editor.chain().focus().toggleBlockquote().run()],
              [
                'Callout',
                () =>
                  editor
                    .chain()
                    .focus()
                    .insertContent({ type: 'callout', content: [{ type: 'paragraph' }] })
                    .run(),
              ],
              ['Divider', () => editor.chain().focus().setHorizontalRule().run()],
            ].map(([label, action]) => (
              <Button key={String(label)} variant="ghost" onClick={action as () => void}>
                {String(label)}
              </Button>
            ))}
          </div>
        </Popover>
        <Button variant="ghost" onClick={() => setNoteKind('footnote')}>
          Footnote
        </Button>
        <Button variant="ghost" onClick={() => setNoteKind('endnote')}>
          Endnote
        </Button>
        <Tooltip label="Move selected block up">
          <Button variant="ghost" aria-label="Move selected block up" onClick={() => move(-1)}>
            <ArrowUp size={16} />
          </Button>
        </Tooltip>
        <Tooltip label="Move selected block down">
          <Button variant="ghost" aria-label="Move selected block down" onClick={() => move(1)}>
            <ArrowDown size={16} />
          </Button>
        </Tooltip>
      </div>
      <DragHandle editor={editor}>
        <span
          className="flex size-10 cursor-grab items-center justify-center text-muted"
          aria-label="Drag block to reorder"
        >
          <GripVertical size={18} />
        </span>
      </DragHandle>
      <BubbleMenu editor={editor}>
        <div className="flex flex-wrap items-center rounded-lg border border-line bg-canvas p-1 shadow-lg">
          <Tools editor={editor} />
        </div>
      </BubbleMenu>
      <EditorContent editor={editor} />
      <Dialog title="Choose an image" open={showMedia} onOpenChange={setShowMedia}>
        <MediaLibrary
          initialMedia={media}
          onChoose={(m) => {
            editor
              .chain()
              .focus()
              .insertContent({
                type: 'image',
                attrs: {
                  src: `/api/media/${m.id}`,
                  mediaId: m.id,
                  alt: m.alt,
                  caption: m.caption,
                  width: m.width,
                  height: m.height,
                },
              })
              .run();
            setShowMedia(false);
          }}
        />
      </Dialog>
      <Dialog
        title={`Insert ${noteKind || 'note'}`}
        open={!!noteKind}
        onOpenChange={(v) => !v && setNoteKind(null)}
      >
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            editor
              .chain()
              .focus()
              .insertContent({
                type: 'note',
                attrs: { id: crypto.randomUUID(), kind: noteKind, text: noteText },
              })
              .run();
            setNoteKind(null);
            setNoteText('');
          }}
        >
          <Field label="Note text" htmlFor="new-note">
            <Textarea
              id="new-note"
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              required
              maxLength={10000}
            />
          </Field>
          <Button type="submit">Insert note</Button>
        </form>
      </Dialog>
    </>
  );
}
