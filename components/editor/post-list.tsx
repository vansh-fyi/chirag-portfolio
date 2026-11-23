'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Post } from '@/lib/content/types';
import { duplicatePost, deletePost } from '@/app/admin/actions';
import {
  Container,
  PageHeading,
  ButtonLink,
  Button,
  Input,
  Select,
  Badge,
  EmptyState,
  ErrorState,
} from '@/components/ui/primitives';
import { Dialog } from '@/components/ui/overlays';
export function PostList({ posts }: { posts: Post[] }) {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [subtype, setSubtype] = useState('all');
  const [status, setStatus] = useState('all');
  const [target, setTarget] = useState<Post | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const filtered = posts.filter(
    (p) =>
      (category === 'all' || p.category === category) &&
      (status === 'all' || p.status === status) &&
      (subtype === 'all' || p.subtype === subtype) &&
      `${p.title} ${p.tags.map((t) => t.name).join(' ')}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  return (
    <Container className="py-12">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageHeading subtitle="Work and Blog share one writing desk.">Your writing</PageHeading>
        <ButtonLink href="/admin/content/new">New piece</ButtonLink>
      </div>
      <div className="mb-6 flex flex-wrap gap-3">
        <Input
          aria-label="Search writing"
          placeholder="Search titles or tags…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-sm"
        />
        <Select
          aria-label="Category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="all">Work &amp; Blog</option>
          <option value="work">Work</option>
          <option value="blog">Blog</option>
        </Select>
        <Select aria-label="Subtype" value={subtype} onChange={(e) => setSubtype(e.target.value)}>
          <option value="all">All formats</option>
          {Array.from(new Set(posts.map((p) => p.subtype).filter(Boolean)))
            .sort()
            .map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
        </Select>
        <Select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="all">All statuses</option>
          {['draft', 'published', 'archived'].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </Select>
      </div>
      {error && <ErrorState>{error}</ErrorState>}
      {filtered.length ? (
        filtered.map((p) => (
          <div
            key={p.id}
            className="flex flex-wrap items-center justify-between gap-4 border-b border-line/60 py-5"
          >
            <div>
              <ButtonLink
                className="px-0 text-lg font-semibold"
                variant="ghost"
                href={`/admin/content/${p.id}/edit`}
              >
                {p.title}
              </ButtonLink>
              <p className="text-sm capitalize text-muted">
                {p.category} · Edited {new Date(p.updated_at).toLocaleDateString()}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge>{p.status}</Badge>
              <Button
                variant="ghost"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  setError('');
                  try {
                    const r = await duplicatePost(p.id);
                    if (r.error) setError(r.error);
                    else if (r.post) router.push(`/admin/content/${r.post.id}/edit`);
                  } catch {
                    setError('Unable to duplicate this piece.');
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                Duplicate
              </Button>
              <Button variant="ghost" disabled={busy} onClick={() => setTarget(p)}>
                Delete
              </Button>
            </div>
          </div>
        ))
      ) : (
        <EmptyState title="No writing here yet">
          Create a new piece, or adjust your filters.
        </EmptyState>
      )}
      <Dialog
        size="compact"
        title="Delete this piece?"
        open={!!target}
        onOpenChange={(v) => !v && setTarget(null)}
      >
        <p className="mb-6">
          “{target?.title}” will be permanently deleted. This cannot be undone.
        </p>
        <div className="flex gap-4">
          <Button variant="secondary" onClick={() => setTarget(null)} disabled={busy}>
            Keep piece
          </Button>
          <Button
            variant="danger"
            disabled={busy}
            onClick={async () => {
              if (!target) return;
              setBusy(true);
              try {
                const r = await deletePost(target.id);
                if (r.error) setError(r.error);
                else {
                  setTarget(null);
                  router.refresh();
                }
              } catch {
                setError('Unable to delete this piece.');
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy ? 'Deleting…' : 'Delete permanently'}
          </Button>
        </div>
      </Dialog>
    </Container>
  );
}
