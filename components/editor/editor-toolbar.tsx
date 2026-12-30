'use client';
import { useState, type ReactNode } from 'react';
import { useEditorState, type Editor } from '@tiptap/react';
import {
  ArrowDown,
  ArrowUp,
  Bold,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Plus,
  Quote,
  Redo2,
  Table2,
  Underline,
  Undo2,
} from 'lucide-react';
import { Button, Field, Input, Select } from '@/components/ui/primitives';
import { Popover, Tooltip } from '@/components/ui/overlays';
import { isSafeContentUrl } from '@/lib/content/urls';
import { moveBlock } from '@/lib/editor/commands';
import { cn } from '@/lib/utils';
import { BlockMenu, type BlockChoice } from './block-menu';

function useFormats(editor: Editor) {
  return useEditorState({
    editor,
    selector: ({ editor }) => ({
      bold: editor.isActive('bold'),
      italic: editor.isActive('italic'),
      underline: editor.isActive('underline'),
      link: editor.isActive('link'),
      href: String(editor.getAttributes('link').href || ''),
      bullet: editor.isActive('bulletList'),
      ordered: editor.isActive('orderedList'),
      quote: editor.isActive('blockquote'),
      table: editor.isActive('table'),
      heading: editor.isActive('heading') ? Number(editor.getAttributes('heading').level) : 0,
      undo: editor.can().undo(),
      redo: editor.can().redo(),
    }),
  });
}
function Tool({
  label,
  sign,
  keys,
  active,
  dark,
  children,
  ...props
}: {
  label: string;
  /** Text drawn on the button, when it differs from the label. */
  sign?: string;
  keys?: string;
  active?: boolean;
  dark?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Tooltip label={keys ? `${label} (${keys})` : label}>
      <button
        type="button"
        aria-label={sign ? `${label} ${sign}` : label}
        aria-pressed={active}
        onMouseDown={(e) => e.preventDefault()}
        className={cn(
          'flex size-9 shrink-0 items-center justify-center rounded-control text-sm focus-visible:outline-2 focus-visible:outline-focus disabled:opacity-35 max-sm:size-11',
          dark
            ? 'hover:bg-action-hover aria-pressed:bg-secondary'
            : 'text-ink hover:bg-line/40 aria-pressed:bg-line/60',
        )}
        {...props}
      >
        {children}
      </button>
    </Tooltip>
  );
}
const Rule = ({ dark = false }) => (
  <span
    aria-hidden="true"
    className={cn('mx-1 h-5 w-px shrink-0', dark ? 'bg-secondary' : 'bg-line-strong/40')}
  />
);

/** Adds https:// to a bare domain, and mailto: to an email address. */
export function normalizeLink(value: string): string | null {
  const text = value.trim();
  const url = /^[^\s@/:]+@[^\s@/]+\.[^\s@/]+$/.test(text)
    ? `mailto:${text}`
    : /^([a-z][a-z0-9+.-]*:|\/|#)/i.test(text)
      ? text
      : `https://${text}`;
  return text && isSafeContentUrl(url) ? url : null;
}
export function LinkForm({
  editor,
  href,
  onDone,
}: {
  editor: Editor;
  href: string;
  onDone: () => void;
}) {
  const [url, setUrl] = useState(href);
  const [error, setError] = useState('');
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        const link = normalizeLink(url);
        if (!link) return setError('Enter a web address, such as example.com.');
        const chain = editor.chain().focus();
        if (editor.state.selection.empty && !href)
          chain
            .insertContent({
              type: 'text',
              text: url.trim(),
              marks: [{ type: 'link', attrs: { href: link } }],
            })
            .run();
        else chain.extendMarkRange('link').setLink({ href: link }).run();
        onDone();
      }}
    >
      <Field label="Link to" htmlFor="editor-link" hint={error || undefined}>
        <Input
          id="editor-link"
          value={url}
          autoFocus
          autoComplete="off"
          placeholder="example.com"
          aria-invalid={Boolean(error)}
          onChange={(e) => setUrl(e.target.value)}
        />
      </Field>
      <div className="flex gap-2">
        <Button type="submit">{href ? 'Update link' : 'Add link'}</Button>
        {href && (
          <Button
            variant="ghost"
            type="button"
            onClick={() => {
              editor.chain().focus().extendMarkRange('link').unsetLink().run();
              onDone();
            }}
          >
            Remove
          </Button>
        )}
      </div>
    </form>
  );
}

/** The small dark bar that follows selected text. */
export function SelectionTools({ editor, onLink }: { editor: Editor; onLink: () => void }) {
  const active = useFormats(editor);
  const heading = (level: 2 | 3) => (
    <Tool
      dark
      label={level === 2 ? 'Heading' : 'Subheading'}
      active={active.heading === level}
      onClick={() => editor.chain().focus().toggleHeading({ level }).run()}
    >
      H{level}
    </Tool>
  );
  return (
    <div className="flex items-center rounded-lg border border-action-hover bg-ink p-1 text-elevated shadow-xl">
      <Tool
        dark
        label="Bold"
        active={active.bold}
        onClick={() => editor.chain().focus().toggleBold().run()}
      >
        <Bold size={16} />
      </Tool>
      <Tool
        dark
        label="Italic"
        active={active.italic}
        onClick={() => editor.chain().focus().toggleItalic().run()}
      >
        <Italic size={16} />
      </Tool>
      <Tool
        dark
        label="Underline"
        active={active.underline}
        onClick={() => editor.chain().focus().toggleUnderline().run()}
      >
        <Underline size={16} />
      </Tool>
      <Rule dark />
      {heading(2)}
      {heading(3)}
      <Tool
        dark
        label="Pull quote"
        active={active.quote}
        onClick={() => editor.chain().focus().toggleBlockquote().run()}
      >
        <Quote size={16} />
      </Tool>
      <Rule dark />
      <Tool dark label="Link" active={active.link} onClick={onLink}>
        <LinkIcon size={16} />
      </Tool>
    </div>
  );
}

export function EditorToolbar({
  editor,
  choices,
  link,
  onLinkChange,
  onNote,
  children,
}: {
  editor: Editor;
  choices: BlockChoice[];
  link: boolean;
  onLinkChange: (open: boolean) => void;
  onNote: (kind: 'footnote' | 'endnote') => void;
  children?: ReactNode;
}) {
  const active = useFormats(editor);
  const [adding, setAdding] = useState(false);
  const [table, setTable] = useState(false);
  const run = () => editor.chain().focus();
  return (
    <div className="sticky top-studio-header z-30 border-b border-line-strong/30 bg-line/95">
      <div
        role="toolbar"
        aria-label="Formatting"
        className="mx-auto flex max-w-studio items-center gap-0.5 overflow-x-auto px-3 py-1.5 sm:px-6"
      >
        <Popover
          tone="dark"
          open={adding}
          onOpenChange={setAdding}
          trigger={
            <Button className="mr-1 min-h-9 shrink-0 px-3 max-sm:min-h-11">
              <Plus size={16} />
              Add
            </Button>
          }
        >
          <BlockMenu
            choices={choices}
            onChoose={(choice) => {
              setAdding(false);
              choice.run(editor);
            }}
          />
        </Popover>
        <Select
          aria-label="Text style"
          className="min-h-9 shrink-0 bg-canvas/70 py-1 text-sm max-sm:min-h-11"
          value={active.heading}
          onChange={(e) => {
            const level = Number(e.target.value);
            if (!level) run().setParagraph().run();
            else
              run()
                .setHeading({ level: level as 1 | 2 | 3 | 4 | 5 | 6 })
                .run();
          }}
        >
          <option value={0}>Paragraph</option>
          {[1, 2, 3, 4, 5, 6].map((level) => (
            <option value={level} key={level}>
              Heading {level}
            </option>
          ))}
        </Select>
        <Rule />
        <Tool label="Bold" keys="⌘B" active={active.bold} onClick={() => run().toggleBold().run()}>
          <Bold size={17} />
        </Tool>
        <Tool
          label="Italic"
          keys="⌘I"
          active={active.italic}
          onClick={() => run().toggleItalic().run()}
        >
          <Italic size={17} />
        </Tool>
        <Tool
          label="Underline"
          keys="⌘U"
          active={active.underline}
          onClick={() => run().toggleUnderline().run()}
        >
          <Underline size={17} />
        </Tool>
        <Popover
          open={link}
          onOpenChange={onLinkChange}
          trigger={
            <button
              type="button"
              aria-label="Link"
              aria-pressed={active.link}
              className="flex size-9 shrink-0 items-center justify-center rounded-control text-ink hover:bg-line/40 focus-visible:outline-2 focus-visible:outline-focus aria-pressed:bg-line/60 max-sm:size-11"
            >
              <LinkIcon size={17} />
            </button>
          }
        >
          <LinkForm editor={editor} href={active.href} onDone={() => onLinkChange(false)} />
        </Popover>
        <Rule />
        <Tool
          label="Bulleted list"
          active={active.bullet}
          onClick={() => run().toggleBulletList().run()}
        >
          <List size={17} />
        </Tool>
        <Tool
          label="Numbered list"
          active={active.ordered}
          onClick={() => run().toggleOrderedList().run()}
        >
          <ListOrdered size={17} />
        </Tool>
        <Rule />
        <Tool label="Footnote" sign="fn1" onClick={() => onNote('footnote')}>
          <span>
            fn<sup>1</sup>
          </span>
        </Tool>
        <Tool label="Endnote" sign="eni" onClick={() => onNote('endnote')}>
          <span>
            en<sup>i</sup>
          </span>
        </Tool>
        <Rule />
        <Tool label="Move block up" onClick={() => moveBlock(editor, -1)}>
          <ArrowUp size={17} />
        </Tool>
        <Tool label="Move block down" onClick={() => moveBlock(editor, 1)}>
          <ArrowDown size={17} />
        </Tool>
        <Tool label="Undo" keys="⌘Z" disabled={!active.undo} onClick={() => run().undo().run()}>
          <Undo2 size={17} />
        </Tool>
        <Tool label="Redo" keys="⌘⇧Z" disabled={!active.redo} onClick={() => run().redo().run()}>
          <Redo2 size={17} />
        </Tool>
        {active.table && (
          <Popover
            open={table}
            onOpenChange={setTable}
            trigger={
              <Button variant="secondary" className="min-h-9 shrink-0 px-3 max-sm:min-h-11">
                <Table2 size={16} />
                Table
              </Button>
            }
          >
            <div className="flex flex-col items-stretch">
              {(
                [
                  ['Add row below', () => run().addRowAfter().run()],
                  ['Add column to the right', () => run().addColumnAfter().run()],
                  ['Delete row', () => run().deleteRow().run()],
                  ['Delete column', () => run().deleteColumn().run()],
                  ['Delete table', () => run().deleteTable().run()],
                ] as [string, () => void][]
              ).map(([label, action]) => (
                <Button
                  key={label}
                  variant="ghost"
                  className="justify-start px-3"
                  onClick={() => {
                    action();
                    setTable(false);
                  }}
                >
                  {label}
                </Button>
              ))}
            </div>
          </Popover>
        )}
        <div className="ml-auto flex shrink-0 items-center gap-3 pl-3">{children}</div>
      </div>
    </div>
  );
}
