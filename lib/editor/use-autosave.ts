'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Post, SavePostInput } from '@/lib/content/types';
import { savePost, savePostDraft } from '@/app/admin/actions';
import { plainText, slugForTitle } from '@/lib/content/metrics';
export type SaveState = 'saved' | 'unsaved' | 'saving' | 'error' | 'conflict';
export const UNTITLED = 'Untitled';
/** The database needs a title; the page shows an empty one instead of the stand-in. */
const withoutPlaceholder = (post: Post): Post =>
  post.title === UNTITLED ? { ...post, title: '' } : post;
const hasContent = (post: Post) =>
  Boolean(
    post.title.trim() ||
    post.dek.trim() ||
    post.cover_media_id ||
    plainText(post.body).trim() ||
    post.body.content.some((node) => node.type !== 'paragraph'),
  );
// The router can bring back a page as it was first loaded. Remember what was saved since, so
// returning to a piece with the Back button never looks like a conflict.
export const lastSaved = new Map<string, Post>();
function newest(initial: Post): Post {
  const known = lastSaved.get(initial.id);
  return known && known.updated_at > initial.updated_at ? known : initial;
}
export function saveInput(post: Post): SavePostInput {
  const { id, created_at, updated_at, tags, cover_media, pending_edits, ...fields } = post;
  void created_at;
  void cover_media;
  void pending_edits;
  return {
    ...fields,
    title: post.title.trim() ? post.title : UNTITLED,
    // ProseMirror attributes have no prototype, and Server Actions refuse such objects. Without
    // this copy, a piece with any heading, link, image or table cannot be saved.
    body: JSON.parse(JSON.stringify(post.body)),
    ...(id ? { id, expected_updated_at: updated_at } : {}),
    tag_ids: tags.map((t) => t.id),
  };
}
async function saveLiveEdits(post: Post): Promise<{ post?: Post; error?: string }> {
  const { updated_at, error } = await savePostDraft(saveInput(post));
  if (error || !updated_at) return { error: error || 'Your edits could not be saved.' };
  return { post: { ...post, updated_at, pending_edits: true } };
}
export function useAutosave(initial: Post) {
  const [seed] = useState(() => withoutPlaceholder(newest(initial)));
  const [post, setPost] = useState(seed);
  const current = useRef(seed);
  const serverStatus = useRef(seed.status);
  const mounted = useRef(true);
  const failed = useRef(false);
  const [state, setState] = useState<SaveState>('saved');
  const [error, setError] = useState('');
  const [recovery, setRecovery] = useState<Post | null>(null);
  const [recoveryWarning, setRecoveryWarning] = useState('');
  const generation = useRef(0);
  const savedGeneration = useRef(0);
  const flight = useRef<Promise<boolean> | null>(null);
  const blocked = useRef(false);
  const key = useRef(`chirag-recovery:${initial.id || 'new'}`);
  const ready = useRef(false);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(key.current);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && 'post' in parsed && 'savedAt' in parsed) {
          const record = parsed as { post: Post; savedAt: string };
          if (
            record.post.id === initial.id &&
            record.post.body?.type === 'doc' &&
            record.savedAt > seed.updated_at
          )
            setRecovery(record.post);
        }
      }
    } catch {
      setRecoveryWarning(
        'This browser cannot keep a backup copy. Wait for “Saved” before leaving this page.',
      );
    }
    ready.current = true;
  }, [initial.id, seed.updated_at]);
  const backup = useCallback(() => {
    try {
      localStorage.setItem(
        key.current,
        JSON.stringify({ post: current.current, savedAt: new Date().toISOString() }),
      );
    } catch {
      setRecoveryWarning(
        'This browser cannot keep a backup copy. Keep this page open until you see “Saved”.',
      );
    }
  }, []);
  const update = useCallback(
    (patch: Partial<Post>) => {
      current.current = { ...current.current, ...patch };
      generation.current++;
      setPost(current.current);
      setState(blocked.current ? 'conflict' : 'unsaved');
      backup();
    },
    [backup],
  );
  const save = useCallback(
    async function save(drain = true, publish = false): Promise<boolean> {
      do {
        if (flight.current) {
          const pending = flight.current;
          const ok = await pending;
          if (!ok) return false;
          if (flight.current === pending) flight.current = null;
          continue;
        }
        if (blocked.current) return false;
        if (generation.current === savedGeneration.current && !publish) return true;
        if (!current.current.id && !hasContent(current.current)) return true;
        if (!current.current.slug.trim())
          current.current = { ...current.current, slug: slugForTitle(current.current.title) };
        const run = async () => {
          const snapshot = current.current;
          const revision = generation.current;
          // Edits to a live piece stay private until the writer publishes them.
          const asDraft =
            !publish && snapshot.status === 'published' && serverStatus.current === 'published';
          setState('saving');
          setError('');
          try {
            const result = asDraft
              ? await saveLiveEdits(snapshot)
              : await savePost(saveInput(snapshot));
            if (result.error || !result.post) {
              const message = result.error || 'No saved document was returned.';
              failed.current = true;
              blocked.current = /conflict|changed|version|reload/i.test(message);
              setState(blocked.current ? 'conflict' : 'error');
              setError(message);
              backup();
              return false;
            }
            failed.current = false;
            const saved = withoutPlaceholder(result.post);
            serverStatus.current = saved.status;
            lastSaved.set(saved.id, saved);
            if (!snapshot.id) {
              const previousKey = key.current;
              key.current = `chirag-recovery:${saved.id}`;
              try {
                localStorage.setItem(
                  key.current,
                  JSON.stringify({
                    post: {
                      ...current.current,
                      id: saved.id,
                      updated_at: saved.updated_at,
                      created_at: saved.created_at,
                    },
                    savedAt: new Date().toISOString(),
                  }),
                );
                localStorage.removeItem(previousKey);
              } catch {
                setRecoveryWarning('Saved, but this browser could not keep a backup copy.');
              }
            }
            current.current =
              generation.current === revision
                ? saved
                : {
                    ...current.current,
                    id: saved.id,
                    updated_at: saved.updated_at,
                    created_at: saved.created_at,
                    pending_edits: saved.pending_edits,
                    ...(current.current.slug === snapshot.slug ? { slug: saved.slug } : {}),
                    ...(current.current.cover_media_id === snapshot.cover_media_id
                      ? { cover_media: saved.cover_media }
                      : {}),
                    ...(current.current.published_at === snapshot.published_at
                      ? { published_at: saved.published_at }
                      : {}),
                  };
            savedGeneration.current = revision;
            setPost(current.current);
            if (generation.current === revision) {
              setState('saved');
              try {
                localStorage.removeItem(key.current);
              } catch {
                setRecoveryWarning('Saved, but this browser could not clear its backup copy.');
              }
            } else {
              setState('unsaved');
              backup();
            }
            if (!snapshot.id && mounted.current)
              window.history.replaceState(null, '', `/admin/content/${saved.id}/edit`);
            return true;
          } catch {
            failed.current = true;
            setState('error');
            setError(
              'You seem to be offline. Your words are safe on this page and will save when the connection returns.',
            );
            backup();
            return false;
          }
        };
        const pending = run();
        flight.current = pending;
        const result = await pending;
        if (flight.current === pending) flight.current = null;
        if (!result) return false;
        publish = false;
      } while (drain && generation.current !== savedGeneration.current);
      return true;
    },
    [backup],
  );
  useEffect(() => {
    if (state !== 'unsaved' || !ready.current) return;
    const timer = setTimeout(() => void save(false), 1000);
    return () => clearTimeout(timer);
  }, [post, state, save]);
  useEffect(() => {
    if (state !== 'error') return;
    // Covers a dropped connection and signing in again from another tab.
    const retry = () => void save(false);
    window.addEventListener('online', retry);
    window.addEventListener('focus', retry);
    return () => {
      window.removeEventListener('online', retry);
      window.removeEventListener('focus', retry);
    };
  }, [state, save]);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      // The newest values are wanted here, not those from when the effect ran.
      // eslint-disable-next-line react-hooks/exhaustive-deps
      if (generation.current !== savedGeneration.current && !failed.current) void save(false);
    };
  }, [save]);
  useEffect(() => {
    const before = (e: BeforeUnloadEvent) => {
      if (generation.current !== savedGeneration.current) {
        backup();
        e.preventDefault();
      }
    };
    window.addEventListener('beforeunload', before);
    return () => window.removeEventListener('beforeunload', before);
  }, [backup]);
  return {
    post,
    update,
    save,
    state,
    error,
    recovery,
    recoveryWarning,
    restore: () => {
      if (recovery)
        update({ ...recovery, id: current.current.id, updated_at: current.current.updated_at });
      setRecovery(null);
    },
    discardRecovery: () => {
      setRecovery(null);
      try {
        localStorage.removeItem(key.current);
      } catch {
        setRecoveryWarning('This browser could not clear its backup copy.');
      }
    },
    download: () => {
      const url = URL.createObjectURL(
        new Blob([JSON.stringify(current.current, null, 2)], { type: 'application/json' }),
      );
      const a = document.createElement('a');
      a.href = url;
      a.download = `${current.current.slug || 'writing'}-recovery.json`;
      a.click();
      URL.revokeObjectURL(url);
    },
  };
}
