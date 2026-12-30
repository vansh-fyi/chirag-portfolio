'use client';
import { ImagePlus } from 'lucide-react';
import { useRef, useState } from 'react';
import { MediaImage } from '@/components/ui/media-image';
import type { Media } from '@/lib/content/types';
import { updateMedia, deleteMedia } from '@/app/admin/actions';
import { uploadImage } from '@/lib/editor/upload-image';
import { Button, EmptyState, ErrorState, Field, Input } from '@/components/ui/primitives';
import { AutoTextarea } from '@/components/ui/auto-textarea';
import { Dialog } from '@/components/ui/overlays';
import { cn } from '@/lib/utils';

/** With `onChoose`, picking or uploading an image selects it. Otherwise images open for editing. */
export function MediaLibrary({
  items,
  onItemsChange,
  onChoose,
}: {
  items: Media[];
  onItemsChange: (items: Media[]) => void;
  onChoose?: (media: Media) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<Media | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  async function add(files: File[]) {
    if (!files.length || busy) return;
    setBusy(true);
    setError('');
    setNotice('');
    const added: Media[] = [];
    try {
      for (const file of files) added.unshift(await uploadImage(file));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The image could not be uploaded.');
    }
    if (added.length) {
      onItemsChange([...added, ...items]);
      setNotice(added.length > 1 ? `${added.length} images added.` : 'Image added.');
      if (onChoose && files.length === 1) onChoose(added[0]);
    }
    setBusy(false);
  }
  async function perform(task: () => Promise<{ error?: string }>) {
    setBusy(true);
    setError('');
    try {
      const result = await task();
      if (result.error) setError(result.error);
      else {
        setEditing(null);
        setConfirming(false);
      }
    } catch {
      setError('Could not reach the server. Please try again.');
    } finally {
      setBusy(false);
    }
  }
  const shown = items.filter((m) =>
    `${m.filename} ${m.alt} ${m.caption}`.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <div className="space-y-6">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void add([...e.dataTransfer.files]);
        }}
        className={cn(
          'flex flex-col items-center gap-3 rounded-lg border border-dashed px-4 py-8 text-center',
          dragging ? 'border-ink bg-surface' : 'border-line-strong/60',
        )}
      >
        <input
          ref={input}
          type="file"
          accept="image/*"
          multiple={!onChoose}
          className="sr-only"
          tabIndex={-1}
          aria-label="Upload images"
          onChange={(e) => {
            const files = [...(e.target.files || [])];
            e.target.value = '';
            void add(files);
          }}
        />
        <Button disabled={busy} onClick={() => input.current?.click()}>
          <ImagePlus size={17} />
          {busy ? 'Working…' : onChoose ? 'Upload an image' : 'Upload images'}
        </Button>
        <p className="text-sm text-muted">
          Or drop {onChoose ? 'one' : 'them'} here. Large photos are resized for you.
        </p>
      </div>
      {error && !editing && <ErrorState>{error}</ErrorState>}
      <p role="status" className="sr-only">
        {notice}
      </p>
      {items.length > 8 && (
        <Input
          type="search"
          aria-label="Search images"
          placeholder="Search images…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      )}
      {shown.length > 0 && (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
          {shown.map((m) => (
            <li key={m.id}>
              <button
                type="button"
                disabled={busy}
                onClick={() => (onChoose ? onChoose(m) : setEditing(m))}
                className="group block w-full text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus"
              >
                <MediaImage
                  mediaId={m.id}
                  width={320}
                  height={320}
                  alt=""
                  className="aspect-square w-full bg-line/40 object-cover transition-opacity group-hover:opacity-85"
                />
                <span className="sr-only">{onChoose ? 'Use' : 'Edit'} </span>
                <span className="mt-2 block truncate text-sm">{m.caption || m.filename}</span>
                {!m.alt && !onChoose && (
                  <span className="block text-sm text-warning">Needs a description</span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
      {items.length > 0 && !shown.length && <p className="text-muted">No images match.</p>}
      {!items.length && !onChoose && (
        <EmptyState title="No images yet">
          Images you add here, or while writing, are kept for reuse.
        </EmptyState>
      )}
      <Dialog
        size="compact"
        title={confirming ? 'Delete this image?' : 'Image details'}
        open={Boolean(editing)}
        onOpenChange={(open) => {
          if (open) return;
          setEditing(null);
          setConfirming(false);
          setError('');
        }}
      >
        {editing && confirming && (
          <div className="space-y-5">
            <p>“{editing.filename}” will be deleted for good.</p>
            {error && <ErrorState>{error}</ErrorState>}
            <div className="flex gap-3">
              <Button variant="secondary" disabled={busy} onClick={() => setConfirming(false)}>
                Keep image
              </Button>
              <Button
                variant="danger"
                disabled={busy}
                onClick={() =>
                  void perform(async () => {
                    const result = await deleteMedia(editing.id);
                    if (!result.error) onItemsChange(items.filter((m) => m.id !== editing.id));
                    return result;
                  })
                }
              >
                Delete image
              </Button>
            </div>
          </div>
        )}
        {editing && !confirming && (
          <form
            className="space-y-5"
            onSubmit={(e) => {
              e.preventDefault();
              void perform(async () => {
                const { id, alt, caption } = editing;
                const result = await updateMedia({ id, alt, caption });
                if (result.media)
                  onItemsChange(items.map((m) => (m.id === id ? result.media! : m)));
                return result;
              });
            }}
          >
            <MediaImage
              mediaId={editing.id}
              width={editing.width || 640}
              height={editing.height || 360}
              alt=""
              className="max-h-60 w-full object-contain"
            />
            <Field
              label="Description"
              htmlFor="edit-alt"
              hint="Read aloud to people who can’t see the image."
            >
              <AutoTextarea
                id="edit-alt"
                rows={2}
                maxLength={2000}
                value={editing.alt}
                onChange={(e) => setEditing({ ...editing, alt: e.target.value })}
              />
            </Field>
            <Field label="Caption" htmlFor="edit-caption">
              <Input
                id="edit-caption"
                maxLength={2000}
                value={editing.caption}
                onChange={(e) => setEditing({ ...editing, caption: e.target.value })}
              />
            </Field>
            {error && <ErrorState>{error}</ErrorState>}
            <div className="flex justify-between gap-3">
              <Button type="submit" disabled={busy}>
                Save
              </Button>
              <Button
                variant="ghost"
                type="button"
                className="text-error"
                onClick={() => setConfirming(true)}
              >
                Delete image
              </Button>
            </div>
          </form>
        )}
      </Dialog>
    </div>
  );
}
export function MediaScreen({ initial }: { initial: Media[] }) {
  const [items, setItems] = useState(initial);
  return <MediaLibrary items={items} onItemsChange={setItems} />;
}
