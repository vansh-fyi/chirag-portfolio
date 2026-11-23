'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Post, SavePostInput } from '@/lib/content/types';
import { savePost } from '@/app/admin/actions';
export type SaveState = 'saved' | 'unsaved' | 'saving' | 'error' | 'conflict';
export function saveInput(post: Post): SavePostInput {
  const { id, created_at, updated_at, tags, cover_media, ...fields } = post;
  void created_at;
  void cover_media;
  return {
    ...fields,
    ...(id ? { id, expected_updated_at: updated_at } : {}),
    tag_ids: tags.map((t) => t.id),
  };
}
export function useAutosave(initial: Post) {
  const [post, setPost] = useState(initial);
  const current = useRef(initial);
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
            record.savedAt > initial.updated_at
          )
            setRecovery(record.post);
        }
      }
    } catch {
      setRecoveryWarning('Browser recovery is unavailable. Use Save before leaving this page.');
    }
    ready.current = true;
  }, [initial.id, initial.updated_at]);
  const backup = useCallback(() => {
    try {
      localStorage.setItem(
        key.current,
        JSON.stringify({ post: current.current, savedAt: new Date().toISOString() }),
      );
    } catch {
      setRecoveryWarning(
        'Browser recovery could not be written. Keep this page open until the server save completes.',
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
    async function save(drain = true): Promise<boolean> {
      do {
        if (flight.current) {
          const pending = flight.current;
          const ok = await pending;
          if (!ok) return false;
          if (flight.current === pending) flight.current = null;
          continue;
        }
        if (blocked.current) return false;
        if (generation.current === savedGeneration.current) return true;
        if (!current.current.title.trim() || !current.current.slug.trim()) {
          setState('unsaved');
          setError('Add a title and URL slug before saving.');
          return false;
        }
        const run = async () => {
          const snapshot = current.current;
          const revision = generation.current;
          setState('saving');
          setError('');
          try {
            const result = await savePost(saveInput(snapshot));
            if (result.error || !result.post) {
              const message = result.error || 'No saved document was returned.';
              blocked.current = /conflict|changed|version|reload/i.test(message);
              setState(blocked.current ? 'conflict' : 'error');
              setError(message);
              backup();
              return false;
            }
            const saved = result.post;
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
                setRecoveryWarning('Server saved. Browser recovery could not be migrated.');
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
                setRecoveryWarning('Saved to the server. Browser recovery could not be cleared.');
              }
            } else {
              setState('unsaved');
              backup();
            }
            if (!snapshot.id)
              window.history.replaceState(null, '', `/admin/content/${saved.id}/edit`);
            return true;
          } catch {
            setState('error');
            setError(
              'The server could not be reached. Your changes remain on this page. Retry Save.',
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
        setRecoveryWarning('Browser recovery could not be cleared.');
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
