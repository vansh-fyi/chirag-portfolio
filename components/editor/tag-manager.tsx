'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Tag } from '@/lib/content/types';
import { slugify } from '@/lib/content/metrics';
import { saveTag, deleteTag } from '@/app/admin/actions';
import { Button, Input, Field, ErrorState, EmptyState } from '@/components/ui/primitives';
import { Dialog } from '@/components/ui/overlays';
export function TagManager({ tags }: { tags: Tag[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<{ id?: string; name: string; slug: string }>({
    name: '',
    slug: '',
  });
  const [target, setTarget] = useState<Tag | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  return (
    <div className="space-y-8">
      <form
        className="max-w-xl space-y-5"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError('');
          try {
            const r = await saveTag(editing);
            if (r.error) setError(r.error);
            else {
              setEditing({ name: '', slug: '' });
              setNotice('Tag saved.');
              router.refresh();
            }
          } catch {
            setError('Unable to save tag. Try again.');
          } finally {
            setBusy(false);
          }
        }}
      >
        <Field label="Tag name" htmlFor="tag-name">
          <Input
            id="tag-name"
            required
            maxLength={80}
            value={editing.name}
            onChange={(e) =>
              setEditing({
                ...editing,
                name: e.target.value,
                ...(!editing.id && (!editing.slug || editing.slug === slugify(editing.name))
                  ? { slug: slugify(e.target.value) }
                  : {}),
              })
            }
          />
        </Field>
        <Field label="Tag slug" htmlFor="tag-slug">
          <Input
            id="tag-slug"
            required
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            maxLength={180}
            value={editing.slug}
            onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
          />
        </Field>
        <Button type="submit" disabled={busy}>
          {busy ? 'Saving…' : editing.id ? 'Update tag' : 'Create tag'}
        </Button>
        {editing.id && (
          <Button type="button" variant="ghost" onClick={() => setEditing({ name: '', slug: '' })}>
            Cancel edit
          </Button>
        )}
      </form>
      {error && <ErrorState>{error}</ErrorState>}
      <p role="status">{notice}</p>
      {tags.length ? (
        tags.map((tag) => (
          <div
            key={tag.id}
            className="flex flex-wrap items-center justify-between gap-3 border-b border-line py-4"
          >
            <div>
              <p className="font-semibold">{tag.name}</p>
              <p className="text-sm text-muted">{tag.slug}</p>
            </div>
            <div>
              <Button variant="ghost" onClick={() => setEditing(tag)}>
                Edit
              </Button>
              <Button variant="ghost" onClick={() => setTarget(tag)}>
                Delete
              </Button>
            </div>
          </div>
        ))
      ) : (
        <EmptyState title="No tags yet">
          Create your first tag above, then add it to a piece in the editor.
        </EmptyState>
      )}
      <Dialog
        size="compact"
        title="Delete tag?"
        open={!!target}
        onOpenChange={(v) => !v && setTarget(null)}
      >
        <p className="mb-6">
          Delete “{target?.name}” and remove it from associated writing? The writing itself will be
          kept.
        </p>
        {error && <ErrorState>{error}</ErrorState>}
        <div className="mt-4 flex gap-4">
          <Button variant="secondary" disabled={busy} onClick={() => setTarget(null)}>
            Keep tag
          </Button>
          <Button
            variant="danger"
            disabled={busy}
            onClick={async () => {
              if (!target) return;
              setBusy(true);
              setError('');
              try {
                const r = await deleteTag(target.id);
                if (r.error) setError(r.error);
                else {
                  setTarget(null);
                  router.refresh();
                }
              } catch {
                setError('Unable to delete tag.');
              } finally {
                setBusy(false);
              }
            }}
          >
            Delete tag
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
