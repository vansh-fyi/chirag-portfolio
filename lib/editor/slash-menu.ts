import { Extension } from '@tiptap/core';
import Suggestion, { type SuggestionKeyDownProps, type SuggestionProps } from '@tiptap/suggestion';
import type { BlockChoice } from '@/components/editor/block-menu';

type Handlers = {
  items: (query: string) => BlockChoice[];
  onChange: (props: SuggestionProps<BlockChoice> | null) => void;
  onKeyDown: (props: SuggestionKeyDownProps) => boolean;
};
/** Opens the block menu when “/” is typed at the start of a line or after a space. */
export const SlashMenu = Extension.create<Handlers>({
  name: 'slashMenu',
  addOptions: () => ({ items: () => [], onChange: () => {}, onKeyDown: () => false }),
  addProseMirrorPlugins() {
    const { items, onChange, onKeyDown } = this.options;
    return [
      Suggestion<BlockChoice>({
        editor: this.editor,
        char: '/',
        items: ({ query }) => items(query),
        allow: ({ state, range }) => state.doc.resolve(range.from).parent.type.name === 'paragraph',
        command: ({ editor, range, props }) => {
          editor.chain().focus().deleteRange(range).run();
          props.run(editor);
        },
        render: () => ({
          onStart: onChange,
          onUpdate: onChange,
          onKeyDown,
          onExit: () => onChange(null),
        }),
      }),
    ];
  },
});
