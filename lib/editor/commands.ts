import type { Editor, JSONContent } from '@tiptap/core';
import { NodeSelection, TextSelection } from '@tiptap/pm/state';

/** Adds a block after the one at `at` (default: the cursor), or in place of an empty line. */
export function insertBlock(editor: Editor, block: JSONContent, at?: number) {
  const { doc, selection } = editor.state;
  const $pos = at === undefined ? selection.$from : doc.resolve(Math.min(at, doc.content.size));
  let from: number, to: number;
  if ($pos.depth === 0) from = to = at === undefined ? selection.to : $pos.pos;
  else {
    const current = $pos.node(1);
    const empty = current.type.name === 'paragraph' && current.content.size === 0;
    from = empty ? $pos.before(1) : $pos.after(1);
    to = $pos.after(1);
  }
  // Leave a line to keep writing on when the block lands at the end.
  const content = to >= doc.content.size ? [block, { type: 'paragraph' }] : [block];
  const chain = editor.chain().focus().insertContentAt({ from, to }, content);
  if (block.type === 'callout') chain.setTextSelection(from + 2);
  chain.scrollIntoView().run();
}

const paragraph = (text?: string): JSONContent => ({
  type: 'paragraph',
  ...(text ? { content: [{ type: 'text', text }] } : {}),
});
export function insertScreenplayTable(editor: Editor) {
  if (editor.isActive('table')) return;
  insertBlock(editor, {
    type: 'table',
    content: [
      {
        type: 'tableRow',
        content: ['Script', 'Screenplay'].map((text) => ({
          type: 'tableHeader',
          content: [paragraph(text)],
        })),
      },
      {
        type: 'tableRow',
        content: [0, 1].map(() => ({ type: 'tableCell', content: [paragraph()] })),
      },
    ],
  });
}

/** Moves the top-level block holding the cursor, keeping the cursor and undo history. */
export function moveBlock(editor: Editor, direction: -1 | 1) {
  const { state, view } = editor;
  const { $from, from } = state.selection;
  const index = $from.index(0);
  const target = index + direction;
  const node = state.doc.maybeChild(index);
  const neighbour = target < 0 ? null : state.doc.maybeChild(target);
  if (!node || !neighbour) return;
  const start = $from.posAtIndex(index, 0);
  const next = direction < 0 ? start - neighbour.nodeSize : start + neighbour.nodeSize;
  const tr = state.tr.delete(start, start + node.nodeSize).insert(next, node);
  const offset = from - start;
  tr.setSelection(
    offset === 0
      ? NodeSelection.create(tr.doc, next)
      : TextSelection.near(tr.doc.resolve(next + offset)),
  );
  view.dispatch(tr.scrollIntoView());
  view.focus();
}
