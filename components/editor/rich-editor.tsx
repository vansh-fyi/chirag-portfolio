'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useEditor, EditorContent, type Editor } from '@tiptap/react';
import type { SuggestionProps } from '@tiptap/suggestion';
import { BubbleMenu } from '@tiptap/react/menus';
import StarterKit from '@tiptap/starter-kit';
import { TableKit } from '@tiptap/extension-table';
import { Placeholder } from '@tiptap/extensions';
import { DragHandle } from '@tiptap/extension-drag-handle-react';
import { GripVertical, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { ScriptCue, Callout, Note, LibraryImage } from '@/lib/editor/extensions';
import { SlashMenu } from '@/lib/editor/slash-menu';
import { cleanHtml } from '@/lib/editor/clean-html';
import { insertBlock } from '@/lib/editor/commands';
import { imageBlock, uploadImage } from '@/lib/editor/upload-image';
import { isSafeContentUrl } from '@/lib/content/urls';
import type { ContentDocument, Media } from '@/lib/content/types';
import { Button, Field } from '@/components/ui/primitives';
import { AutoTextarea } from '@/components/ui/auto-textarea';
import { AnchoredPanel, Dialog } from '@/components/ui/overlays';
import { articleBodyClass } from '@/components/content/body';
import { writingTableClass } from '@/design-system/writing-table';
import { MediaLibrary } from './media-library';
import { BlockMenu, blockChoices, matchBlocks, type BlockChoice } from './block-menu';
import { EditorToolbar, SelectionTools } from './editor-toolbar';

const imagesIn = (data: DataTransfer | null) =>
  [...(data?.files || [])].filter((file) => file.type.startsWith('image/'));

export function RichEditor({
  document,
  onChange,
  onReady,
  library,
  onLibraryChange,
  toolbar,
  children,
}: {
  document: ContentDocument;
  onChange: (doc: ContentDocument) => void;
  onReady: (editor: Editor) => void;
  library: Media[];
  onLibraryChange: (media: Media[]) => void;
  /** Extra controls at the end of the toolbar. */
  toolbar?: ReactNode;
  /** Title and cover, shown between the toolbar and the body. */
  children?: ReactNode;
}) {
  const [showMedia, setShowMedia] = useState(false);
  const [link, setLink] = useState(false);
  const [noteKind, setNoteKind] = useState<'footnote' | 'endnote' | null>(null);
  const [noteText, setNoteText] = useState('');
  const [slash, setSlash] = useState<SuggestionProps<BlockChoice> | null>(null);
  const [active, setActive] = useState(0);
  const [choices] = useState(() => blockChoices(() => setShowMedia(true)));
  const hovered = useRef<number | null>(null);
  // The editor is created once; these give its callbacks the latest values.
  const latest = useRef({ slash, active, library, onLibraryChange });
  useEffect(() => {
    latest.current = { slash, active, library, onLibraryChange };
  });
  async function addImages(editor: Editor, files: File[], at?: number) {
    const id = toast.loading(files.length > 1 ? 'Adding images…' : 'Adding image…');
    try {
      for (const file of files) {
        const media = await uploadImage(file);
        latest.current.onLibraryChange([media, ...latest.current.library]);
        insertBlock(editor, imageBlock(media), at);
      }
      toast.success(files.length > 1 ? 'Images added' : 'Image added', { id });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'The image could not be added.', { id });
    }
  }
  const editorRef = useRef<Editor | null>(null);
  /* eslint-disable react-hooks/refs -- refs are read inside editor events, never during render */
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        link: {
          openOnClick: false,
          defaultProtocol: 'https',
          isAllowedUri: (url) => isSafeContentUrl(url),
        },
        trailingNode: false,
        dropcursor: { width: 2, class: 'bg-ink' },
      }),
      TableKit.configure({
        table: { HTMLAttributes: { class: `my-8 ${writingTableClass}` } },
        tableHeader: { HTMLAttributes: { class: 'text-left' } },
      }),
      Placeholder.configure({
        placeholder: ({ node, editor }) =>
          node.type.name === 'heading'
            ? 'Heading'
            : editor.state.doc.childCount === 1
              ? 'Tell your story, or type / to add something…'
              : 'Type / to add something',
      }),
      SlashMenu.configure({
        items: (query) => matchBlocks(choices, query),
        onChange: (props) => {
          setSlash(props);
          setActive(0);
        },
        onKeyDown: ({ event }) => {
          const { slash, active } = latest.current;
          const count = slash?.items.length || 0;
          if (!slash || !count) return false;
          if (event.key === 'ArrowDown') setActive((active + 1) % count);
          else if (event.key === 'ArrowUp') setActive((active + count - 1) % count);
          else if (event.key === 'Enter' || event.key === 'Tab') slash.command(slash.items[active]);
          else return false;
          return true;
        },
      }),
      ScriptCue,
      Callout,
      Note,
      LibraryImage,
    ],
    immediatelyRender: false,
    content: document,
    onCreate: ({ editor }) => {
      editorRef.current = editor;
      onReady(editor);
    },
    onUpdate: ({ editor }) => onChange(editor.getJSON() as ContentDocument),
    editorProps: {
      attributes: {
        'aria-label': 'Article body',
        role: 'textbox',
        'aria-multiline': 'true',
        class: `${articleBodyClass} min-h-96 pb-24 outline-none [&_blockquote]:my-8 [&_blockquote]:border-l-2 [&_blockquote]:border-ink [&_blockquote]:pl-5 [&_blockquote]:text-lg [&_blockquote]:italic sm:[&_blockquote]:text-xl [&_hr]:my-10 [&_hr]:border-line-strong/40 [&_hr.ProseMirror-selectednode]:border-ink [&_.is-empty]:before:pointer-events-none [&_.is-empty]:before:float-left [&_.is-empty]:before:h-0 [&_.is-empty]:before:text-muted/70 [&_.is-empty]:before:content-[attr(data-placeholder)]`,
      },
      transformPastedHTML: (html) => {
        const cleaned = cleanHtml(html);
        if (cleaned.droppedImages)
          toast.info('The words were pasted, but pictures have to be added separately.', {
            description: 'Copy a picture on its own, or drag it in from your computer.',
          });
        return cleaned.html;
      },
      handlePaste: (_view, event) => {
        const files = imagesIn(event.clipboardData);
        // Word and Docs also put a picture of the text on the clipboard. Prefer the text.
        const hasText = Boolean(event.clipboardData?.getData('text/plain').trim());
        if (!files.length || hasText || !editorRef.current) return false;
        void addImages(editorRef.current, files);
        return true;
      },
      handleDrop: (view, event, _slice, moved) => {
        const files = imagesIn(event.dataTransfer);
        if (moved || !files.length || !editorRef.current) return false;
        event.preventDefault();
        const at = view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos;
        void addImages(editorRef.current, files, at);
        return true;
      },
    },
  });
  /* eslint-enable react-hooks/refs */
  if (!editor)
    return (
      <p role="status" className="mx-auto max-w-reading px-6 py-12 text-muted">
        Opening your writing desk…
      </p>
    );
  function addBelow() {
    if (!editor || hovered.current === null) return;
    const at = hovered.current;
    const node = editor.state.doc.nodeAt(at);
    if (!node) return;
    const empty = node.type.name === 'paragraph' && !node.content.size;
    const line = empty ? at : at + node.nodeSize;
    const chain = editor.chain().focus();
    if (!empty) chain.insertContentAt(line, { type: 'paragraph' });
    chain
      .setTextSelection(line + 1)
      .insertContent('/')
      .run();
  }
  return (
    <>
      <EditorToolbar
        editor={editor}
        choices={choices}
        link={link}
        onLinkChange={setLink}
        onNote={setNoteKind}
      >
        {toolbar}
      </EditorToolbar>
      <div className="mx-auto max-w-reading px-6 pt-8 sm:pt-10">
        {children}
        <DragHandle
          editor={editor}
          className="z-20 max-lg:hidden"
          onNodeChange={({ node, pos }) => {
            hovered.current = node ? pos : null;
          }}
        >
          <div className="flex items-center pr-2 text-muted">
            <button
              type="button"
              aria-label="Add a block below"
              title="Add a block below"
              onClick={addBelow}
              className="flex size-7 items-center justify-center rounded-control hover:bg-line/50 hover:text-ink"
            >
              <Plus size={17} />
            </button>
            <span
              title="Drag to move"
              className="flex size-7 cursor-grab items-center justify-center rounded-control hover:bg-line/50 hover:text-ink active:cursor-grabbing"
            >
              <GripVertical size={17} />
            </span>
          </div>
        </DragHandle>
        <BubbleMenu
          editor={editor}
          options={{ placement: 'top', offset: 8 }}
          shouldShow={({ editor, state }) =>
            !state.selection.empty &&
            editor.isEditable &&
            !editor.isActive('image') &&
            !editor.isActive('scriptCue') &&
            !editor.isActive('horizontalRule') &&
            state.doc.textBetween(state.selection.from, state.selection.to).trim() !== ''
          }
        >
          <SelectionTools editor={editor} onLink={() => setLink(true)} />
        </BubbleMenu>
        <EditorContent editor={editor} />
      </div>
      <AnchoredPanel
        open={Boolean(slash)}
        getRect={() => latest.current.slash?.clientRect?.() || null}
        onDismiss={() => setSlash(null)}
      >
        {slash && (
          <BlockMenu choices={slash.items} active={active} onChoose={(c) => slash.command(c)} />
        )}
      </AnchoredPanel>
      <Dialog title="Add an image" open={showMedia} onOpenChange={setShowMedia}>
        <MediaLibrary
          items={library}
          onItemsChange={onLibraryChange}
          onChoose={(media) => {
            insertBlock(editor, imageBlock(media));
            setShowMedia(false);
          }}
        />
      </Dialog>
      <Dialog
        size="compact"
        title={noteKind === 'endnote' ? 'Add an endnote' : 'Add a footnote'}
        open={Boolean(noteKind)}
        onOpenChange={(open) => !open && setNoteKind(null)}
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
                attrs: { id: crypto.randomUUID(), kind: noteKind, text: noteText.trim() },
              })
              .run();
            setNoteKind(null);
            setNoteText('');
          }}
        >
          <Field
            label="Note"
            htmlFor="new-note"
            hint="Readers see a small number here and the note at the end of the piece."
          >
            <AutoTextarea
              id="new-note"
              value={noteText}
              rows={3}
              onChange={(e) => setNoteText(e.target.value)}
              required
              maxLength={10000}
            />
          </Field>
          <Button type="submit">Add note</Button>
        </form>
      </Dialog>
    </>
  );
}
