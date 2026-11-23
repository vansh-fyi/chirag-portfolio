import type { Post } from '@/lib/content/types';
import { Container, PageHeading, ButtonLink, Badge, EmptyState } from '@/components/ui/primitives';
import Link from 'next/link';
export function StudioOverview({ posts }: { posts: Post[] }) {
  return (
    <Container className="py-12">
      <PageHeading subtitle="Your writing, from first thought to published piece.">
        Writing Studio
      </PageHeading>
      <ButtonLink href="/admin/content/new">Write something new</ButtonLink>
      <div className="my-10 grid grid-cols-3 gap-6 border-y border-line py-6">
        {['draft', 'published', 'archived'].map((status) => (
          <div key={status}>
            <p className="text-3xl tabular-nums">
              {posts.filter((p) => p.status === status).length}
            </p>
            <p className="capitalize text-muted">{status}</p>
          </div>
        ))}
      </div>
      <h2 className="mb-4 text-2xl font-semibold">Recently edited</h2>
      {posts.length ? (
        posts.slice(0, 6).map((p) => (
          <Link
            className="flex items-center justify-between gap-4 border-b border-line/50 py-4 hover:bg-line/20"
            href={`/admin/content/${p.id}/edit`}
            key={p.id}
          >
            <span>
              {p.title}
              <span className="ml-3 text-sm capitalize text-muted">{p.category}</span>
            </span>
            <Badge>{p.status}</Badge>
          </Link>
        ))
      ) : (
        <EmptyState title="Your first blank page awaits">
          Create a Work sample or a personal Blog piece to begin.
        </EmptyState>
      )}
    </Container>
  );
}
