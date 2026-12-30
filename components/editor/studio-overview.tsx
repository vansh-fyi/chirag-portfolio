import Link from 'next/link';
import type { Post } from '@/lib/content/types';
import { Container, PageHeading, ButtonLink, EmptyState } from '@/components/ui/primitives';
import { PostRow } from './post-list';
export function StudioOverview({ posts }: { posts: Post[] }) {
  const recent = posts.filter((p) => p.status !== 'archived').slice(0, 6);
  return (
    <Container className="py-12">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageHeading subtitle="Pick up where you left off, or start fresh.">
          Welcome back, Chirag
        </PageHeading>
        <ButtonLink href="/admin/content/new" className="max-sm:mb-8">
          Write something new
        </ButtonLink>
      </div>
      <div className="mb-12 grid grid-cols-2 border-y border-line">
        {(
          [
            ['draft', 'Drafts in progress'],
            ['published', 'Live on your site'],
          ] as const
        ).map(([status, label]) => (
          <Link
            key={status}
            href={`/admin/content?status=${status}`}
            className="group py-6 focus-visible:outline-2 focus-visible:outline-focus"
          >
            <span className="block text-3xl tabular-nums">
              {posts.filter((p) => p.status === status).length}
            </span>
            <span className="text-muted underline-offset-4 group-hover:underline">{label}</span>
          </Link>
        ))}
      </div>
      <h2 className="mb-2 text-2xl font-semibold">Recently edited</h2>
      {recent.length ? (
        recent.map((p) => <PostRow key={p.id} post={p} />)
      ) : (
        <EmptyState title="Your first blank page awaits">
          Start writing, or import a Word document from the editor.
        </EmptyState>
      )}
    </Container>
  );
}
