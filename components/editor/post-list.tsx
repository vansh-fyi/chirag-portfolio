'use client';
import Link from 'next/link';
import { Ellipsis } from 'lucide-react';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import type { Post } from '@/lib/content/types';
import { duplicatePost, deletePost } from '@/app/admin/actions';
import { readingTime } from '@/lib/content/metrics';
import {
  Container,
  PageHeading,
  ButtonLink,
  Button,
  Input,
  Select,
  Badge,
  EmptyState,
} from '@/components/ui/primitives';
import { Dialog, Dropdown } from '@/components/ui/overlays';

const day = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' });
export const postStatus = (post: Post) =>
  post.status === 'published'
    ? post.pending_edits
      ? 'Live · unpublished edits'
      : 'Live'
    : post.status === 'draft'
      ? 'Draft'
      : 'Archived';
export function PostRow({ post, children }: { post: Post; children?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 border-b border-line/60">
      <Link
        href={`/admin/content/${post.id}/edit`}
        className="group min-w-0 flex-1 py-5 focus-visible:outline-2 focus-visible:outline-focus"
      >
        <span className="block text-lg leading-snug font-semibold underline-offset-4 group-hover:underline">
          {post.title}
        </span>
        <span className="mt-1 block text-sm text-muted">
          <span className="sm:hidden">{postStatus(post)} · </span>
          {post.category === 'work' ? 'Work' : 'Blog'}
          {post.subtype && ` · ${post.subtype}`} · {readingTime(post.body)} min read · Edited{' '}
          {day.format(new Date(post.updated_at))}
        </span>
      </Link>
      <Badge className="shrink-0 max-sm:hidden">{postStatus(post)}</Badge>
      {children}
    </div>
  );
}
const tabs = [
  ['all', 'All'],
  ['draft', 'Drafts'],
  ['published', 'Live'],
  ['archived', 'Archived'],
] as const;
export function PostList({ posts, initialStatus }: { posts: Post[]; initialStatus?: string }) {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [status, setStatus] = useState<string>(
    tabs.some(([id]) => id === initialStatus) ? initialStatus! : 'all',
  );
  const [target, setTarget] = useState<Post | null>(null);
  const [busy, setBusy] = useState(false);
  const filtered = posts.filter(
    (p) =>
      (category === 'all' || p.category === category) &&
      (status === 'all' || p.status === status) &&
      `${p.title} ${p.subtype} ${p.tags.map((t) => t.name).join(' ')}`
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  );
  async function duplicate(post: Post) {
    setBusy(true);
    const result = await duplicatePost(post.id).catch(() => ({
      post: undefined,
      error: 'Could not reach the server. Try again.',
    }));
    setBusy(false);
    if (result.post) router.push(`/admin/content/${result.post.id}/edit`);
    else toast.error(result.error);
  }
  async function remove(post: Post) {
    setBusy(true);
    const result = await deletePost(post.id).catch(() => ({
      error: 'Could not reach the server. Try again.',
    }));
    setBusy(false);
    if ('error' in result && result.error) return void toast.error(result.error);
    setTarget(null);
    toast.success('Deleted.');
    router.refresh();
  }
  return (
    <Container className="py-12">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageHeading>Your writing</PageHeading>
        <ButtonLink href="/admin/content/new" className="max-sm:mb-8">
          Write something new
        </ButtonLink>
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div role="group" aria-label="Status" className="mr-auto flex flex-wrap gap-1">
          {tabs.map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={status === id}
              onClick={() => setStatus(id)}
              className="min-h-11 rounded-full px-4 text-sm hover:bg-line/30 focus-visible:outline-2 focus-visible:outline-focus aria-pressed:bg-ink aria-pressed:text-canvas"
            >
              {label}{' '}
              <span className="tabular-nums opacity-80">
                {id === 'all' ? posts.length : posts.filter((p) => p.status === id).length}
              </span>
            </button>
          ))}
        </div>
        <Select aria-label="Section" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="all">Work and Blog</option>
          <option value="work">Work</option>
          <option value="blog">Blog</option>
        </Select>
        <Input
          type="search"
          aria-label="Search your writing"
          placeholder="Search…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="sm:max-w-52"
        />
      </div>
      {filtered.map((p) => (
        <PostRow key={p.id} post={p}>
          <Dropdown
            trigger={
              <Button
                variant="ghost"
                className="px-3"
                disabled={busy}
                aria-label={`Actions for ${p.title}`}
              >
                <Ellipsis size={18} />
              </Button>
            }
            items={[
              { label: 'Edit', onSelect: () => router.push(`/admin/content/${p.id}/edit`) },
              p.status === 'published' && {
                label: 'View on your site',
                onSelect: () => window.open(`/${p.category}/${p.slug}`, '_blank'),
              },
              { label: 'Make a copy', onSelect: () => void duplicate(p) },
              { label: 'Delete', danger: true, onSelect: () => setTarget(p) },
            ]}
          />
        </PostRow>
      ))}
      {!filtered.length &&
        (posts.length ? (
          <EmptyState title="Nothing matches">Try another search or filter.</EmptyState>
        ) : (
          <EmptyState title="Your first blank page awaits">
            Start writing, or import a Word document from the editor.
          </EmptyState>
        ))}
      <Dialog
        size="compact"
        title="Delete this piece?"
        open={Boolean(target)}
        onOpenChange={(open) => !open && setTarget(null)}
      >
        <p className="mb-6">
          “{target?.title}” and its earlier versions will be deleted for good. To hide it but keep
          it, archive it from the editor instead.
        </p>
        <div className="flex gap-3">
          <Button variant="secondary" onClick={() => setTarget(null)} disabled={busy}>
            Keep it
          </Button>
          <Button variant="danger" disabled={busy} onClick={() => target && void remove(target)}>
            {busy ? 'Deleting…' : 'Delete for good'}
          </Button>
        </div>
      </Dialog>
    </Container>
  );
}
