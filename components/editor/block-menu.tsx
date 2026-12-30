'use client';
import type { Editor } from '@tiptap/react';
import {
  Clapperboard,
  Heading2,
  Heading3,
  Image as ImageIcon,
  Info,
  List,
  ListOrdered,
  Minus,
  Quote,
  Table2,
  type LucideIcon,
} from 'lucide-react';
import { insertBlock, insertScreenplayTable } from '@/lib/editor/commands';
import { cn } from '@/lib/utils';

export type BlockChoice = {
  label: string;
  hint: string;
  words: string;
  icon: LucideIcon;
  run: (editor: Editor) => void;
};
export function blockChoices(chooseImage: () => void): BlockChoice[] {
  return [
    {
      label: 'Image',
      hint: 'Upload or pick from your library',
      words: 'photo picture',
      icon: ImageIcon,
      run: chooseImage,
    },
    {
      label: 'Heading',
      hint: 'Start a new section',
      words: 'title h2',
      icon: Heading2,
      run: (e) => e.chain().focus().setHeading({ level: 2 }).run(),
    },
    {
      label: 'Subheading',
      hint: 'A smaller section title',
      words: 'title h3',
      icon: Heading3,
      run: (e) => e.chain().focus().setHeading({ level: 3 }).run(),
    },
    {
      label: 'Pull quote',
      hint: 'Set a line apart',
      words: 'blockquote',
      icon: Quote,
      run: (e) => e.chain().focus().toggleBlockquote().run(),
    },
    {
      label: 'Script cue',
      hint: 'Speaker, dialogue and visuals',
      words: 'scene dialogue host voice',
      icon: Clapperboard,
      run: (e) =>
        insertBlock(e, {
          type: 'scriptCue',
          attrs: { cueType: '', speaker: '', dialogue: '', visual: '', note: '' },
        }),
    },
    {
      label: 'Script table',
      hint: 'Narration beside the screenplay',
      words: 'screenplay columns two',
      icon: Table2,
      run: insertScreenplayTable,
    },
    {
      label: 'Callout',
      hint: 'A boxed aside',
      words: 'note box info',
      icon: Info,
      run: (e) => insertBlock(e, { type: 'callout', content: [{ type: 'paragraph' }] }),
    },
    {
      label: 'Bulleted list',
      hint: 'Points in any order',
      words: 'unordered',
      icon: List,
      run: (e) => e.chain().focus().toggleBulletList().run(),
    },
    {
      label: 'Numbered list',
      hint: 'Steps in order',
      words: 'ordered',
      icon: ListOrdered,
      run: (e) => e.chain().focus().toggleOrderedList().run(),
    },
    {
      label: 'Divider',
      hint: 'A break between scenes',
      words: 'line rule separator',
      icon: Minus,
      run: (e) => insertBlock(e, { type: 'horizontalRule' }),
    },
  ];
}
export const matchBlocks = (choices: BlockChoice[], query: string) =>
  choices.filter((c) => `${c.label} ${c.words}`.toLowerCase().includes(query.toLowerCase()));

export function BlockMenu({
  choices,
  active,
  onChoose,
}: {
  choices: BlockChoice[];
  active?: number;
  onChoose: (choice: BlockChoice) => void;
}) {
  return (
    <div role="listbox" aria-label="Add a block" className="w-64">
      {choices.map((choice, index) => (
        <button
          key={choice.label}
          type="button"
          role="option"
          aria-selected={index === active}
          ref={(element) => {
            if (index === active) element?.scrollIntoView({ block: 'nearest' });
          }}
          // Keep the cursor in the text while the pointer is used.
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => onChoose(choice)}
          className={cn(
            'flex w-full items-center gap-3 rounded-control px-3 py-2 text-left hover:bg-action-hover focus-visible:bg-action-hover focus-visible:outline-none',
            index === active && 'bg-action-hover',
          )}
        >
          <choice.icon size={18} aria-hidden="true" className="shrink-0 text-line" />
          <span>
            <span className="block text-sm">{choice.label}</span>
            <span className="block text-xs text-line">{choice.hint}</span>
          </span>
        </button>
      ))}
      {!choices.length && <p className="px-3 py-2 text-sm text-line">No matching block.</p>}
    </div>
  );
}
