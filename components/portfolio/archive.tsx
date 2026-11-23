import Link from 'next/link';
import { ContentCard } from './cards';
import {
  Input,
  Select,
  Button,
  ButtonLink,
  Field,
  Grid,
  PageHeading,
  EmptyState,
} from '@/components/ui/primitives';
import { getPublishedPosts, getTags } from '@/lib/content/queries';
import type { Category } from '@/lib/content/types';
export type ArchiveParams = { q?: string; tag?: string; page?: string; subtype?: string };
export async function Archive({ category, params }: { category: Category; params: ArchiveParams }) {
  const page = Math.max(1, Math.min(1000, Number.parseInt(params.page || '1') || 1));
  const [entries, tags] = await Promise.all([
    getPublishedPosts(category, {
      search: params.q,
      tag: params.tag,
      subtype: params.subtype,
      limit: 13,
      offset: (page - 1) * 12,
    }),
    getTags(),
  ]);
  const posts = entries.slice(0, 12),
    next = entries.length > 12;
  const href = (p: number) =>
    `/${category}?${new URLSearchParams({ q: params.q || '', tag: params.tag || '', subtype: params.subtype || '', page: String(p) })}`;
  return (
    <>
      <PageHeading
        subtitle={
          category === 'work'
            ? 'Scripts, assignments, and professional writing.'
            : 'Personal writing, fiction, and reflections.'
        }
      >
        {category === 'work' ? 'My Works' : 'My Blog'}
      </PageHeading>
      <form className="mb-10 flex flex-wrap items-end gap-4" action={`/${category}`}>
        <div className="min-w-48 flex-1">
          <Field label="Search writing" htmlFor="q">
            <Input id="q" name="q" defaultValue={params.q} />
          </Field>
        </div>
        <Field label="Tag" htmlFor="tag">
          <Select id="tag" name="tag" defaultValue={params.tag || ''}>
            <option value="">All tags</option>
            {tags.map((t) => (
              <option key={t.id} value={t.slug}>
                {t.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Writing type" htmlFor="subtype">
          <Input
            id="subtype"
            name="subtype"
            className="max-w-48"
            placeholder="e.g. Reel Script"
            defaultValue={params.subtype}
          />
        </Field>
        <Button type="submit">Search</Button>
        {(params.q || params.tag || params.subtype) && (
          <Link className="py-2 underline" href={`/${category}`}>
            Clear filters
          </Link>
        )}
      </form>
      {posts.length ? (
        <Grid>
          {posts.map((p) => (
            <ContentCard key={p.id} post={p} />
          ))}
        </Grid>
      ) : (
        <EmptyState title="No writing found">
          Try another search, or return after new writing is published.
        </EmptyState>
      )}
      <nav aria-label="Pagination" className="mt-10 flex items-center justify-between gap-4">
        {page > 1 ? (
          <ButtonLink variant="secondary" href={href(page - 1)}>
            Previous page
          </ButtonLink>
        ) : (
          <span />
        )}
        {next && (
          <ButtonLink variant="secondary" href={href(page + 1)}>
            Next page
          </ButtonLink>
        )}
      </nav>
    </>
  );
}
