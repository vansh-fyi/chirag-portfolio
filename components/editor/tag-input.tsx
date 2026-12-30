'use client';
import { X } from 'lucide-react';
import { useState } from 'react';
import { saveTag } from '@/app/admin/actions';
import type { Tag } from '@/lib/content/types';
import { slugify } from '@/lib/content/metrics';

export const tagSlug = (name: string) =>
  slugify(name).slice(0, 180) || `tag-${crypto.randomUUID().slice(0, 6)}`;

/** Type a tag and press Enter. New tags are created on the spot. */
export function TagInput({
  id,
  value,
  known,
  onChange,
  onCreate,
}: {
  id: string;
  value: Tag[];
  known: Tag[];
  onChange: (tags: Tag[]) => void;
  onCreate: (tag: Tag) => void;
}) {
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function add() {
    const name = text.trim().replace(/^#+/, '').trim();
    if (!name || busy) return;
    setError('');
    let tag = known.find((t) => t.name.toLowerCase() === name.toLowerCase());
    if (!tag) {
      setBusy(true);
      const result = await saveTag({ name, slug: tagSlug(name) }).catch(() => ({
        tag: undefined,
        error: 'The tag could not be saved. Try again.',
      }));
      setBusy(false);
      if (!result.tag) return setError(result.error || 'The tag could not be saved.');
      tag = result.tag;
      onCreate(tag);
    }
    if (!value.some((t) => t.id === tag.id)) onChange([...value, tag]);
    setText('');
  }
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 rounded-control border border-line-strong/50 bg-surface/60 p-2 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus">
        {value.map((tag) => (
          <span
            key={tag.id}
            className="inline-flex items-center rounded-full border border-line-strong/40 bg-surface pl-3 text-sm"
          >
            #{tag.name}
            <button
              type="button"
              aria-label={`Remove ${tag.name}`}
              onClick={() => onChange(value.filter((t) => t.id !== tag.id))}
              className="flex size-8 items-center justify-center rounded-full hover:bg-line/40 focus-visible:outline-2 focus-visible:outline-focus"
            >
              <X size={14} />
            </button>
          </span>
        ))}
        <input
          id={id}
          list={`${id}-known`}
          value={text}
          maxLength={80}
          autoComplete="off"
          placeholder={value.length ? 'Add another…' : 'Type a tag, then press Enter'}
          className="min-h-8 min-w-40 flex-1 bg-transparent px-1 outline-none placeholder:text-muted"
          onChange={(e) => setText(e.target.value)}
          onBlur={() => void add()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ',') {
              e.preventDefault();
              void add();
            } else if (e.key === 'Backspace' && !text && value.length) onChange(value.slice(0, -1));
          }}
        />
        <datalist id={`${id}-known`}>
          {known
            .filter((tag) => !value.some((t) => t.id === tag.id))
            .map((tag) => (
              <option key={tag.id} value={tag.name} />
            ))}
        </datalist>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm text-error">
          {error}
        </p>
      )}
    </div>
  );
}
