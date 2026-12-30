'use client';
import { useEffect, useState } from 'react';
import { listRevisions } from '@/app/admin/actions';
import { Article } from '@/components/content/article';
import { Button, EmptyState, ErrorState, LoadingState } from '@/components/ui/primitives';
import { wordCount } from '@/lib/content/metrics';
import type { Post, Revision } from '@/lib/content/types';

const when = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' });
export function VersionHistory({
  post,
  onRestore,
}: {
  post: Post;
  onRestore: (snapshot: Revision['snapshot']) => void;
}) {
  const [revisions, setRevisions] = useState<Revision[] | null>(null);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<Revision | null>(null);
  useEffect(() => {
    let current = true;
    listRevisions(post.id)
      .then((result) => {
        if (!current) return;
        if (result.error) setError(result.error);
        else setRevisions(result.revisions || []);
      })
      .catch(() => current && setError('Earlier versions could not be loaded. Try again.'));
    return () => {
      current = false;
    };
  }, [post.id]);
  if (error) return <ErrorState>{error}</ErrorState>;
  if (!revisions) return <LoadingState />;
  if (selected)
    return (
      <div>
        <div className="sticky top-0 z-10 mb-8 flex flex-wrap items-center gap-3 border-b border-line bg-canvas pb-4">
          <p className="mr-auto text-sm text-secondary">
            Version from {when.format(new Date(selected.created_at))}
          </p>
          <Button variant="ghost" onClick={() => setSelected(null)}>
            All versions
          </Button>
          <Button onClick={() => onRestore(selected.snapshot)}>Restore this version</Button>
        </div>
        <div className="mx-auto max-w-reading">
          <Article post={{ ...post, ...selected.snapshot, cover_media: null }} preview />
        </div>
      </div>
    );
  if (!revisions.length)
    return (
      <EmptyState title="No earlier versions yet">
        Versions are kept as you write, about every ten minutes, and each time you publish.
      </EmptyState>
    );
  return (
    <ul>
      {revisions.map((revision) => (
        <li key={revision.id} className="border-b border-line/50">
          <button
            type="button"
            onClick={() => setSelected(revision)}
            className="flex w-full flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-2 py-4 text-left hover:bg-line/20 focus-visible:outline-2 focus-visible:outline-focus"
          >
            <span>{when.format(new Date(revision.created_at))}</span>
            <span className="text-sm text-muted">
              {revision.snapshot.status === 'published' ? 'Was live · ' : ''}
              {wordCount(revision.snapshot.body).toLocaleString('en')} words
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
