'use client';
import { MAX_STUDIO_IMAGE_BYTES } from '@/lib/content/media-limits';
import { MediaImage } from '@/components/ui/media-image';
import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import type { Media } from '@/lib/content/types';
import { uploadMedia, updateMedia, deleteMedia } from '@/app/admin/actions';
import {
  Button,
  Input,
  Textarea,
  Field,
  EmptyState,
  ErrorState,
  Grid,
} from '@/components/ui/primitives';
import { Dialog } from '@/components/ui/overlays';
export function MediaLibrary({
  initialMedia,
  onChoose,
}: {
  initialMedia: Media[];
  onChoose?: (media: Media) => void;
}) {
  const uploadForm = useRef<HTMLFormElement>(null);
  const [dragging, setDragging] = useState(false);
  const [items, setItems] = useState(initialMedia);
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<Media | null>(null);
  const [deleting, setDeleting] = useState<Media | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const router = useRouter();
  async function perform(task: () => Promise<void>) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await task();
    } catch {
      setError('Unable to connect. Please try again.');
    } finally {
      setBusy(false);
    }
  }
  function submitImage(data: FormData) {
    const file = data.get('file');
    if (!(file instanceof File) || !file.size || file.size > MAX_STUDIO_IMAGE_BYTES) {
      setError('Choose an image no larger than 4 MiB.');
      setNotice('');
      return;
    }
    void perform(async () => {
      const { media, error } = await uploadMedia(data);
      if (error) setError(error);
      else if (media) {
        setItems((old) => [media, ...old]);
        uploadForm.current?.reset();
        setNotice('Image uploaded.');
        router.refresh();
      }
    });
  }
  return (
    <div className="space-y-6">
      <form
        ref={uploadForm}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (busy) return;
          const file = e.dataTransfer.files[0];
          if (!file) return;
          const data = new FormData(e.currentTarget);
          data.set('file', file);
          submitImage(data);
        }}
        className={`space-y-4 rounded-lg border border-dashed p-4 ${dragging ? 'border-focus bg-surface' : 'border-line'}`}
        onSubmit={(e) => {
          e.preventDefault();
          submitImage(new FormData(e.currentTarget));
        }}
      >
        <Field
          label="Upload image"
          htmlFor="media-file"
          hint="Drop an image here or choose a file. PNG, JPEG, GIF or WebP, up to 4 MiB."
        >
          <Input
            id="media-file"
            name="file"
            type="file"
            accept="image/png,image/jpeg,image/gif,image/webp"
            required
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Alternative text" htmlFor="upload-alt">
            <Input id="upload-alt" name="alt" maxLength={2000} />
          </Field>
          <Field label="Caption" htmlFor="upload-caption">
            <Input id="upload-caption" name="caption" maxLength={2000} />
          </Field>
        </div>
        <Button type="submit" disabled={busy}>
          {busy ? 'Working…' : 'Upload image'}
        </Button>
      </form>
      {error && <ErrorState>{error}</ErrorState>}
      <p role="status" className="text-sm text-secondary">
        {notice}
      </p>
      <Input
        aria-label="Search images"
        placeholder="Search filenames or alt text…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <Grid>
        {items
          .filter((m) => `${m.filename} ${m.alt}`.toLowerCase().includes(query.toLowerCase()))
          .map((m) => (
            <div key={m.id} className="space-y-3 border-b border-line pb-4">
              {/* Authenticated media endpoint supports unpublished assets. */}
              <MediaImage
                mediaId={m.id}
                width={640}
                height={360}
                alt={m.alt}
                className="aspect-video w-full bg-line/30 object-cover"
              />
              <p className="break-all text-sm">{m.filename}</p>
              <p className="text-sm text-muted">
                {Math.ceil(m.size / 1024)} KB · {m.alt || 'No alt text'}
              </p>
              <div className="flex flex-wrap gap-2">
                {onChoose && (
                  <Button disabled={busy} onClick={() => onChoose(m)}>
                    Use image
                  </Button>
                )}
                <Button variant="secondary" onClick={() => setEditing(m)}>
                  Edit details
                </Button>
                <Button variant="ghost" onClick={() => setDeleting(m)}>
                  Delete
                </Button>
              </div>
            </div>
          ))}
      </Grid>
      {!items.length && (
        <EmptyState title="Your media library is empty">
          Upload an image to use it as a cover or in your writing.
        </EmptyState>
      )}
      <Dialog
        size="compact"
        title="Image details"
        open={!!editing}
        onOpenChange={(v) => !v && setEditing(null)}
      >
        {editing && (
          <form
            className="space-y-5"
            onSubmit={(e) => {
              e.preventDefault();
              void perform(async () => {
                const r = await updateMedia({
                  id: editing.id,
                  alt: editing.alt,
                  caption: editing.caption,
                });
                if (r.error) setError(r.error);
                else if (r.media) {
                  setItems((old) => old.map((m) => (m.id === r.media!.id ? r.media! : m)));
                  setEditing(null);
                  router.refresh();
                }
              });
            }}
          >
            <Field label="Alternative text" htmlFor="edit-alt">
              <Textarea
                id="edit-alt"
                value={editing.alt}
                onChange={(e) => setEditing({ ...editing, alt: e.target.value })}
              />
            </Field>
            <Field label="Caption" htmlFor="edit-caption">
              <Textarea
                id="edit-caption"
                value={editing.caption}
                onChange={(e) => setEditing({ ...editing, caption: e.target.value })}
              />
            </Field>
            {error && <ErrorState>{error}</ErrorState>}
            <Button type="submit" disabled={busy}>
              Save image details
            </Button>
          </form>
        )}
      </Dialog>
      <Dialog
        size="compact"
        title="Delete image?"
        open={!!deleting}
        onOpenChange={(v) => !v && setDeleting(null)}
      >
        <p className="mb-6">
          Delete “{deleting?.filename}” permanently? Images used in published writing cannot be
          removed.
        </p>
        {error && <ErrorState>{error}</ErrorState>}
        <div className="mt-6 flex gap-4">
          <Button variant="secondary" disabled={busy} onClick={() => setDeleting(null)}>
            Keep image
          </Button>
          <Button
            variant="danger"
            disabled={busy}
            onClick={() =>
              void perform(async () => {
                if (!deleting) return;
                const r = await deleteMedia(deleting.id);
                if (r.error) setError(r.error);
                else {
                  setItems((old) => old.filter((m) => m.id !== deleting.id));
                  setDeleting(null);
                  router.refresh();
                }
              })
            }
          >
            Delete permanently
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
