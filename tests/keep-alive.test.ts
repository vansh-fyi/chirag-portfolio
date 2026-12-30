import { beforeEach, expect, it, vi } from 'vitest';

const limit = vi.hoisted(() => vi.fn());
vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({ from: () => ({ select: () => ({ limit }) }) }),
}));
import { GET } from '@/app/api/keep-alive/route';

beforeEach(() => limit.mockReset());

it('reads the database and returns no content from it', async () => {
  limit.mockResolvedValue({ data: [{ id: 'private' }], error: null });
  const response = await GET();
  expect(limit).toHaveBeenCalledOnce();
  expect(response.status).toBe(200);
  expect(response.headers.get('cache-control')).toBe('no-store');
  expect(await response.json()).toEqual({ ok: true });
});

it('reports a failed read so the cron run shows as an error', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  limit.mockResolvedValue({ data: null, error: new Error('paused') });
  expect((await GET()).status).toBe(503);
});
