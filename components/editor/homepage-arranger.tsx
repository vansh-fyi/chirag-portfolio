'use client';
import { ArrowDown, ArrowUp, X } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { arrangeHomepage } from '@/app/admin/actions';
import { Button, EmptyState, IconButton, Select } from '@/components/ui/primitives';
import type { Category, Post } from '@/lib/content/types';

const LIMIT = 3;
function Section({ category, posts }: { category: Category; posts: Post[] }) {
  const published = posts.filter((p) => p.category === category && p.status === 'published');
  const [saved, setSaved] = useState(() =>
    published
      .filter((p) => p.featured)
      .sort(
        (a, b) =>
          a.sort_order - b.sort_order ||
          String(b.published_at).localeCompare(String(a.published_at)),
      )
      .map((p) => p.id),
  );
  const [ids, setIds] = useState(saved);
  const [busy, setBusy] = useState(false);
  const available = published.filter((p) => !ids.includes(p.id));
  const name = category === 'work' ? 'Work' : 'Blog';
  const move = (index: number, by: number) => {
    const next = [...ids];
    [next[index], next[index + by]] = [next[index + by], next[index]];
    setIds(next);
  };
  return (
    <section aria-label={name}>
      <h2 className="mb-1 text-2xl font-semibold">{name}</h2>
      {!published.length ? (
        <EmptyState title="Nothing published yet">
          Publish a piece to {name} and you can show it here.
        </EmptyState>
      ) : (
        <>
          <ol className="mb-5">
            {ids.map((id, index) => {
              const title = published.find((p) => p.id === id)?.title;
              return (
                <li key={id} className="flex items-center gap-1 border-b border-line/60 py-2">
                  <span className="w-7 shrink-0 text-muted tabular-nums">{index + 1}</span>
                  <span className="min-w-0 flex-1">
                    {title}
                    {index >= LIMIT && (
                      <span className="block text-sm text-warning">
                        Not shown. Only the first three appear.
                      </span>
                    )}
                  </span>
                  <IconButton
                    label={`Move ${title} up`}
                    className="size-11 px-0"
                    disabled={!index || busy}
                    onClick={() => move(index, -1)}
                  >
                    <ArrowUp size={17} />
                  </IconButton>
                  <IconButton
                    label={`Move ${title} down`}
                    className="size-11 px-0"
                    disabled={index === ids.length - 1 || busy}
                    onClick={() => move(index, 1)}
                  >
                    <ArrowDown size={17} />
                  </IconButton>
                  <IconButton
                    label={`Remove ${title}`}
                    className="size-11 px-0"
                    disabled={busy}
                    onClick={() => setIds(ids.filter((x) => x !== id))}
                  >
                    <X size={17} />
                  </IconButton>
                </li>
              );
            })}
            {!ids.length && (
              <li className="border-b border-line/60 py-4 text-muted">
                No pieces chosen, so this part of the homepage is empty.
              </li>
            )}
          </ol>
          <div className="flex flex-wrap gap-3">
            {available.length > 0 && (
              <Select
                aria-label={`Add a ${name} piece`}
                className="max-w-full"
                value=""
                disabled={busy}
                onChange={(e) => setIds([...ids, e.target.value])}
              >
                <option value="" disabled>
                  Add a piece…
                </option>
                {available.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </Select>
            )}
            <Button
              disabled={busy || ids.join() === saved.join()}
              onClick={async () => {
                setBusy(true);
                const result = await arrangeHomepage(category, ids).catch(() => ({
                  error: 'Could not reach the server. Try again.',
                }));
                setBusy(false);
                if (result.error) return void toast.error(result.error);
                setSaved(ids);
                toast.success('Homepage updated.');
              }}
            >
              {busy ? 'Saving…' : `Save ${name}`}
            </Button>
          </div>
        </>
      )}
    </section>
  );
}
export function HomepageArranger({ posts }: { posts: Post[] }) {
  return (
    <div className="grid gap-12 md:grid-cols-2">
      <Section category="work" posts={posts} />
      <Section category="blog" posts={posts} />
    </div>
  );
}
