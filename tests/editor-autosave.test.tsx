// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { savePost, savePostDraft } from '@/app/admin/actions';
import { lastSaved, useAutosave } from '@/lib/editor/use-autosave';
import type { Post } from '@/lib/content/types';

// Exercises the client save protocol; no external Supabase service is contacted.
vi.mock('@/app/admin/actions', () => ({ savePost: vi.fn(), savePostDraft: vi.fn() }));
const savePostMock = vi.mocked(savePost);
const saveDraftMock = vi.mocked(savePostDraft);
const initial: Post = {
  id: '12345678-1234-4234-8234-123456789abc',
  category: 'work',
  subtype: '',
  status: 'draft',
  slug: 'original-script',
  title: 'Original script',
  dek: '',
  excerpt: '',
  body: {
    type: 'doc',
    content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Original words.' }] }],
  },
  cover_media_id: null,
  cover_caption: '',
  published_at: null,
  created_at: '2026-11-20T10:00:00.000Z',
  updated_at: '2026-11-23T10:00:00.000Z',
  seo_title: '',
  seo_description: '',
  featured: false,
  sort_order: 0,
  tags: [{ id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', name: 'Script', slug: 'script' }],
};
type SaveResponse = Awaited<ReturnType<typeof savePost>>;
function deferred() {
  let resolve!: (response: SaveResponse) => void;
  const promise = new Promise<SaveResponse>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}
const saved = (title: string, version: string): SaveResponse => ({
  post: { ...initial, title, updated_at: version },
});
const recoveryKey = `chirag-recovery:${initial.id}`;

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-11-23T12:00:00.000Z'));
  // Node's native Web Storage can shadow jsdom's storage in the test worker.
  const values = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, String(value));
    },
    removeItem: (key: string) => {
      values.delete(key);
    },
    clear: () => values.clear(),
  });
  lastSaved.clear();
  savePostMock.mockReset();
  saveDraftMock.mockReset();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('editor autosave protocol', () => {
  it('does not save an idle document, even for an explicit Save', async () => {
    const { result } = renderHook(() => useAutosave(initial));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000);
    });
    let ok: boolean | undefined;
    await act(async () => {
      ok = await result.current.save();
    });
    expect(ok).toBe(true);
    expect(result.current.state).toBe('saved');
    expect(savePostMock).not.toHaveBeenCalled();
  });

  it('debounces edits and saves the newest document with its expected version and tag ids', async () => {
    savePostMock.mockResolvedValue(saved('Second edit', '2026-11-23T12:00:01.000Z'));
    const { result } = renderHook(() => useAutosave(initial));
    act(() => result.current.update({ title: 'First edit' }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(750);
    });
    act(() => result.current.update({ title: 'Second edit' }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(999);
    });
    expect(savePostMock).not.toHaveBeenCalled();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });
    expect(savePostMock).toHaveBeenCalledTimes(1);
    expect(savePostMock).toHaveBeenCalledWith(
      expect.objectContaining({
        id: initial.id,
        title: 'Second edit',
        expected_updated_at: initial.updated_at,
        tag_ids: [initial.tags[0].id],
      }),
    );
    expect(savePostMock.mock.calls[0][0]).not.toHaveProperty('tags');
    expect(result.current.state).toBe('saved');
    expect(localStorage.getItem(recoveryKey)).toBeNull();
  });

  it('keeps edits made during an in-flight save and uses the returned version for the next save', async () => {
    const first = deferred(),
      second = deferred();
    savePostMock.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
    const { result } = renderHook(() => useAutosave(initial));
    act(() => result.current.update({ title: 'First edit' }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    act(() => result.current.update({ title: 'Newer edit', dek: 'Newer subtitle' }));
    await act(async () => {
      first.resolve(saved('First edit', '2026-11-23T12:00:01.000Z'));
    });
    expect(result.current.post.title).toBe('Newer edit');
    expect(result.current.post.dek).toBe('Newer subtitle');
    expect(result.current.state).toBe('unsaved');
    expect(JSON.parse(localStorage.getItem(recoveryKey)!).post.title).toBe('Newer edit');
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    expect(savePostMock).toHaveBeenCalledTimes(2);
    expect(savePostMock.mock.calls[1][0]).toMatchObject({
      title: 'Newer edit',
      dek: 'Newer subtitle',
      expected_updated_at: '2026-11-23T12:00:01.000Z',
    });
    await act(async () => {
      second.resolve(saved('Newer edit', '2026-11-23T12:00:02.000Z'));
    });
    expect(result.current.state).toBe('saved');
  });

  it('retains the server-generated publication date for subsequent saves while preserving newer local edits', async () => {
    const first = deferred();
    const publishedAt = '2026-11-23T12:00:01.000Z';
    savePostMock.mockReturnValueOnce(first.promise);
    saveDraftMock.mockResolvedValueOnce({ updated_at: '2026-11-23T12:00:02.000Z' });
    const { result } = renderHook(() => useAutosave(initial));
    act(() => result.current.update({ status: 'published', title: 'Publishing edit' }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    expect(savePostMock.mock.calls[0][0]).toMatchObject({
      status: 'published',
      published_at: null,
    });
    act(() => result.current.update({ title: 'Newer edit' }));
    await act(async () => {
      first.resolve({
        post: {
          ...initial,
          status: 'published',
          title: 'Publishing edit',
          published_at: publishedAt,
          updated_at: publishedAt,
        },
      });
    });
    expect(result.current.post.title).toBe('Newer edit');
    expect(result.current.post.published_at).toBe(publishedAt);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    // The newer edit is to a piece that is now live, so it is saved privately.
    expect(savePostMock).toHaveBeenCalledTimes(1);
    expect(saveDraftMock).toHaveBeenCalledTimes(1);
    expect(saveDraftMock.mock.calls[0][0]).toMatchObject({
      title: 'Newer edit',
      status: 'published',
      published_at: publishedAt,
      expected_updated_at: publishedAt,
    });
    expect(result.current.post.published_at).toBe(publishedAt);
    expect(result.current.state).toBe('saved');
  });

  it('blocks autosave and explicit retries after a conflict while retaining later edits for recovery', async () => {
    const pending = deferred();
    savePostMock.mockReturnValueOnce(pending.promise);
    const { result } = renderHook(() => useAutosave(initial));
    act(() => result.current.update({ title: 'Local edit' }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    act(() => result.current.update({ title: 'Newer unsaved edit' }));
    await act(async () => {
      pending.resolve({ error: 'This document changed elsewhere. Reload before saving.' });
    });
    expect(result.current.state).toBe('conflict');
    expect(result.current.error).toMatch(/changed elsewhere/);
    act(() => result.current.update({ dek: 'Keep this too' }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000);
    });
    let ok: boolean | undefined;
    await act(async () => {
      ok = await result.current.save();
    });
    expect(ok).toBe(false);
    expect(savePostMock).toHaveBeenCalledTimes(1);
    expect(result.current.state).toBe('conflict');
    expect(JSON.parse(localStorage.getItem(recoveryKey)!).post).toMatchObject({
      title: 'Newer unsaved edit',
      dek: 'Keep this too',
    });
  });

  it('makes queued explicit Saves wait for the newest edits without concurrent requests', async () => {
    const first = deferred(),
      second = deferred(),
      third = deferred();
    savePostMock
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise)
      .mockReturnValueOnce(third.promise);
    const { result } = renderHook(() => useAutosave(initial));
    act(() => result.current.update({ title: 'First edit' }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    act(() => result.current.update({ title: 'Second edit' }));
    let firstSave!: Promise<boolean>, queuedSave!: Promise<boolean>;
    let firstFinished = false,
      queuedFinished = false;
    act(() => {
      firstSave = result.current.save().then((ok) => {
        firstFinished = true;
        return ok;
      });
      queuedSave = result.current.save().then((ok) => {
        queuedFinished = true;
        return ok;
      });
    });
    expect(savePostMock).toHaveBeenCalledTimes(1);
    await act(async () => {
      first.resolve(saved('First edit', '2026-11-23T12:00:01.000Z'));
    });
    expect(savePostMock).toHaveBeenCalledTimes(2);
    expect(firstFinished).toBe(false);
    expect(queuedFinished).toBe(false);
    act(() => result.current.update({ title: 'Third edit' }));
    await act(async () => {
      second.resolve(saved('Second edit', '2026-11-23T12:00:02.000Z'));
    });
    expect(savePostMock).toHaveBeenCalledTimes(3);
    expect(savePostMock.mock.calls[2][0]).toMatchObject({
      title: 'Third edit',
      expected_updated_at: '2026-11-23T12:00:02.000Z',
    });
    expect(firstFinished).toBe(false);
    expect(queuedFinished).toBe(false);
    await act(async () => {
      third.resolve(saved('Third edit', '2026-11-23T12:00:03.000Z'));
    });
    await expect(firstSave).resolves.toBe(true);
    await expect(queuedSave).resolves.toBe(true);
    expect(result.current.state).toBe('saved');
    expect(result.current.post.title).toBe('Third edit');
  });

  it('returns failure to queued Saves when the active save conflicts, without issuing another request', async () => {
    const pending = deferred();
    savePostMock.mockReturnValueOnce(pending.promise);
    const { result } = renderHook(() => useAutosave(initial));
    act(() => result.current.update({ title: 'First edit' }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    act(() => result.current.update({ title: 'Newer edit' }));
    let firstSave!: Promise<boolean>, secondSave!: Promise<boolean>;
    act(() => {
      firstSave = result.current.save();
      secondSave = result.current.save();
    });
    await act(async () => {
      pending.resolve({ error: 'Version conflict. Reload before saving.' });
    });
    await expect(firstSave).resolves.toBe(false);
    await expect(secondSave).resolves.toBe(false);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000);
    });
    expect(savePostMock).toHaveBeenCalledTimes(1);
    expect(result.current.state).toBe('conflict');
    expect(result.current.post.title).toBe('Newer edit');
  });

  it('retains the document after a transport failure and permits a deliberate retry', async () => {
    savePostMock
      .mockRejectedValueOnce(new Error('Offline'))
      .mockResolvedValueOnce(saved('Unsaved work', '2026-11-23T12:00:01.000Z'));
    const { result } = renderHook(() => useAutosave(initial));
    act(() => result.current.update({ title: 'Unsaved work' }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    expect(result.current.state).toBe('error');
    expect(result.current.post.title).toBe('Unsaved work');
    expect(localStorage.getItem(recoveryKey)).not.toBeNull();
    await act(async () => {
      expect(await result.current.save()).toBe(true);
    });
    expect(result.current.state).toBe('saved');
    expect(savePostMock).toHaveBeenCalledTimes(2);
  });

  it('moves a new document recovery buffer to its saved id so refresh can recover a later failed save', async () => {
    const newPost: Post = { ...initial, id: '', created_at: '', updated_at: '' };
    const firstSaved: Post = {
      ...initial,
      title: 'New writing',
      updated_at: '2026-11-23T12:00:00.500Z',
    };
    const replaceState = vi.spyOn(window.history, 'replaceState').mockImplementation(() => {});
    savePostMock
      .mockResolvedValueOnce({ post: firstSaved })
      .mockResolvedValueOnce({ error: 'Temporary outage.' });
    const firstSession = renderHook(() => useAutosave(newPost));
    act(() => firstSession.result.current.update({ title: 'New writing' }));
    expect(localStorage.getItem('chirag-recovery:new')).not.toBeNull();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    expect(firstSession.result.current.state).toBe('saved');
    expect(firstSession.result.current.post.id).toBe(firstSaved.id);
    expect(savePostMock.mock.calls[0][0]).not.toHaveProperty('id');
    expect(replaceState).toHaveBeenCalledWith(null, '', `/admin/content/${firstSaved.id}/edit`);
    expect(localStorage.getItem('chirag-recovery:new')).toBeNull();

    act(() => firstSession.result.current.update({ title: 'Words written after first save' }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    expect(firstSession.result.current.state).toBe('error');
    expect(savePostMock.mock.calls[1][0]).toMatchObject({
      id: firstSaved.id,
      expected_updated_at: firstSaved.updated_at,
    });
    const raw = localStorage.getItem(`chirag-recovery:${firstSaved.id}`);
    expect(raw).not.toBeNull();
    if (!raw) throw new Error('Recovery was not stored under the saved document id');
    expect(JSON.parse(raw).post).toMatchObject({
      id: firstSaved.id,
      title: 'Words written after first save',
    });
    expect(localStorage.getItem('chirag-recovery:new')).toBeNull();

    firstSession.unmount();
    const refreshed = renderHook(() => useAutosave(firstSaved));
    expect(refreshed.result.current.post.title).toBe('New writing');
    expect(refreshed.result.current.recovery).toMatchObject({
      id: firstSaved.id,
      title: 'Words written after first save',
    });
    expect(savePostMock).toHaveBeenCalledTimes(2);
  });

  it('offers newer local recovery without silently replacing the server document, then saves an explicit restoration', async () => {
    const recovered = {
      ...initial,
      title: 'Recovered words',
      updated_at: '2026-11-21T09:00:00.000Z',
    };
    localStorage.setItem(
      recoveryKey,
      JSON.stringify({ post: recovered, savedAt: '2026-11-23T11:00:00.000Z' }),
    );
    savePostMock.mockResolvedValueOnce(saved('Recovered words', '2026-11-23T12:00:01.000Z'));
    const { result } = renderHook(() => useAutosave(initial));
    expect(result.current.post.title).toBe(initial.title);
    expect(result.current.recovery?.title).toBe('Recovered words');
    expect(savePostMock).not.toHaveBeenCalled();
    act(() => result.current.restore());
    expect(result.current.recovery).toBeNull();
    expect(result.current.post).toMatchObject({
      title: 'Recovered words',
      id: initial.id,
      updated_at: initial.updated_at,
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    expect(savePostMock.mock.calls[0][0]).toMatchObject({
      title: 'Recovered words',
      expected_updated_at: initial.updated_at,
    });
    expect(result.current.state).toBe('saved');
    expect(localStorage.getItem(recoveryKey)).toBeNull();
  });

  it.each([
    ['older buffer', { post: { ...initial, title: 'Old' }, savedAt: '2026-11-22T10:00:00.000Z' }],
    [
      'different document',
      {
        post: { ...initial, id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb' },
        savedAt: '2026-11-23T11:00:00.000Z',
      },
    ],
  ])('does not offer recovery for %s', (_label, record) => {
    localStorage.setItem(recoveryKey, JSON.stringify(record));
    const { result } = renderHook(() => useAutosave(initial));
    expect(result.current.recovery).toBeNull();
    expect(result.current.post.title).toBe(initial.title);
    expect(savePostMock).not.toHaveBeenCalled();
  });

  it('discards offered recovery without saving or replacing the server copy', () => {
    localStorage.setItem(
      recoveryKey,
      JSON.stringify({
        post: { ...initial, title: 'Recovered words' },
        savedAt: '2026-11-23T11:00:00.000Z',
      }),
    );
    const { result } = renderHook(() => useAutosave(initial));
    act(() => result.current.discardRecovery());
    expect(result.current.recovery).toBeNull();
    expect(result.current.post.title).toBe(initial.title);
    expect(localStorage.getItem(recoveryKey)).toBeNull();
    expect(savePostMock).not.toHaveBeenCalled();
  });

  const live: Post = {
    ...initial,
    id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    status: 'published',
    published_at: '2026-11-22T10:00:00.000Z',
  };
  it('keeps edits to a live piece private until they are published', async () => {
    saveDraftMock.mockResolvedValue({ updated_at: '2026-11-23T12:00:01.000Z' });
    const { result } = renderHook(() => useAutosave(live));
    act(() => result.current.update({ title: 'Half a thou' }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    expect(savePostMock).not.toHaveBeenCalled();
    expect(result.current.post.pending_edits).toBe(true);
    expect(result.current.state).toBe('saved');

    savePostMock.mockResolvedValue({
      post: { ...live, title: 'Half a thou', updated_at: '2026-11-23T12:00:05.000Z' },
    });
    // Nothing is unsaved, but publishing must still reach the server.
    await act(async () => {
      expect(await result.current.save(true, true)).toBe(true);
    });
    expect(savePostMock.mock.calls[0][0]).toMatchObject({
      title: 'Half a thou',
      status: 'published',
      expected_updated_at: '2026-11-23T12:00:01.000Z',
    });
    expect(savePostMock.mock.calls[0][0]).not.toHaveProperty('pending_edits');
    expect(result.current.post.pending_edits).toBeUndefined();
  });

  it('saves untitled words under a stand-in title and address, without showing them', async () => {
    const blank: Post = { ...initial, id: '', title: '', slug: '', created_at: '', updated_at: '' };
    vi.spyOn(window.history, 'replaceState').mockImplementation(() => {});
    savePostMock.mockImplementation(async (input) => ({
      post: { ...initial, id: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd', title: input.title },
    }));
    const { result } = renderHook(() => useAutosave(blank));
    act(() => result.current.update({ dek: 'Only a subtitle' }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    expect(savePostMock.mock.calls[0][0].title).toBe('Untitled');
    expect(savePostMock.mock.calls[0][0].slug).toMatch(/^piece-[a-z0-9]{6}$/);
    expect(result.current.post.title).toBe('');
  });

  it('does not create an empty piece, and saves pending words when the page is left', async () => {
    const blank: Post = {
      ...initial,
      id: '',
      title: '',
      body: { type: 'doc', content: [{ type: 'paragraph' }] },
    };
    const { result, unmount } = renderHook(() => useAutosave(blank));
    act(() => result.current.update({ category: 'blog' }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });
    expect(savePostMock).not.toHaveBeenCalled();
    savePostMock.mockResolvedValue(saved('Last words', '2026-11-23T12:00:09.000Z'));
    act(() => result.current.update({ title: 'Last words' }));
    unmount();
    expect(savePostMock).toHaveBeenCalledTimes(1);
  });
});
