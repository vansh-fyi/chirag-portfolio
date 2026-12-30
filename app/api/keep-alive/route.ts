import { createClient } from '@/lib/supabase/server';

// Called by the cron jobs in vercel.json: free Supabase projects pause after a quiet week.
// Public on purpose. It does one fixed read, cheaper than a homepage visit, and returns no data.
export const dynamic = 'force-dynamic';

export async function GET() {
  const headers = { 'Cache-Control': 'no-store' };
  try {
    const db = await createClient();
    const { error } = await db.from('posts').select('id').limit(1);
    if (error) throw error;
    return Response.json({ ok: true }, { headers });
  } catch (error) {
    console.error('Keep-alive could not reach the database', error);
    return Response.json({ ok: false }, { status: 503, headers });
  }
}
