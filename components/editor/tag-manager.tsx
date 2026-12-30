'use client';
import { useState } from 'react';
import type { Tag } from '@/lib/content/types';
import { saveTag, deleteTag } from '@/app/admin/actions';
import { Button, Input, ErrorState, EmptyState } from '@/components/ui/primitives';
import { Dialog } from '@/components/ui/overlays';
import { tagSlug } from './tag-input';
const byName = (a: Tag, b: Tag) => a.name.localeCompare(b.name);
export function TagManager({
  initial,
  counts,
}: {
  initial: Tag[];
  counts: Record<string, number>;
}) {
  const [tags, setTags] = useState(initial);
  const [name, setName] = useState('');
  const [editing, setEditing] = useState<Tag | null>(null);
  const [target, setTarget] = useState<Tag | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function perform<T extends { error?: string }>(
    task: () => Promise<T>,
    done: (result: T) => void,
  ) {
    setBusy(true);
    setError('');
    try {
      const result = await task();
      if (result.error) setError(result.error);
      else done(result);
    } catch {
      setError('Could not reach the server. Please try again.');
    } finally {
      setBusy(false);
    }
  }
  const store = (tag: Tag) =>
    setTags((old) => [...old.filter((t) => t.id !== tag.id), tag].sort(byName));
  return (
    <div className="max-w-2xl">
      <form
        className="mb-8 flex gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          void perform(
            () => saveTag({ name, slug: tagSlug(name) }),
            ({ tag }) => {
              if (tag) store(tag);
              setName('');
            },
          );
        }}
      >
        <Input
          aria-label="New tag"
          placeholder="New tag"
          required
          maxLength={80}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <Button type="submit" className="shrink-0" disabled={busy}>
          Add tag
        </Button>
      </form>
      {error && !target && <ErrorState>{error}</ErrorState>}
      {tags.map((tag) => (
        <div
          key={tag.id}
          className="flex min-h-16 flex-wrap items-center gap-2 border-b border-line/60 py-2"
        >
          {editing?.id === tag.id ? (
            <form
              className="flex flex-1 gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                void perform(
                  () => saveTag(editing),
                  ({ tag }) => {
                    if (tag) store(tag);
                    setEditing(null);
                  },
                );
              }}
            >
              <Input
                aria-label="Tag name"
                autoFocus
                required
                maxLength={80}
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
              />
              <Button type="submit" disabled={busy}>
                Save
              </Button>
              <Button type="button" variant="ghost" onClick={() => setEditing(null)}>
                Cancel
              </Button>
            </form>
          ) : (
            <>
              <p className="flex-1">
                #{tag.name}
                <span className="ml-3 text-sm text-muted">
                  {counts[tag.id]
                    ? `${counts[tag.id]} ${counts[tag.id] === 1 ? 'piece' : 'pieces'}`
                    : 'Not used'}
                </span>
              </p>
              <Button variant="ghost" onClick={() => setEditing(tag)}>
                Rename
              </Button>
              <Button variant="ghost" onClick={() => setTarget(tag)}>
                Delete
              </Button>
            </>
          )}
        </div>
      ))}
      {!tags.length && (
        <EmptyState title="No tags yet">
          Add one here, or type it into a piece’s Details while you write.
        </EmptyState>
      )}
      <Dialog
        size="compact"
        title="Delete this tag?"
        open={Boolean(target)}
        onOpenChange={(open) => !open && setTarget(null)}
      >
        <p className="mb-6">
          “{target?.name}” will be removed from every piece that uses it. The writing stays.
        </p>
        {error && <ErrorState>{error}</ErrorState>}
        <div className="mt-4 flex gap-3">
          <Button variant="secondary" disabled={busy} onClick={() => setTarget(null)}>
            Keep tag
          </Button>
          <Button
            variant="danger"
            disabled={busy}
            onClick={() =>
              target &&
              void perform(
                () => deleteTag(target.id),
                () => {
                  setTags((old) => old.filter((t) => t.id !== target.id));
                  setTarget(null);
                },
              )
            }
          >
            Delete tag
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
