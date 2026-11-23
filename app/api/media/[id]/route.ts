import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
export const dynamic = 'force-dynamic';
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return new NextResponse(null, { status: 404 });
  try {
    const db = await createClient();
    const { data: media, error } = await db.from('media').select('*').eq('id', id).maybeSingle();
    if (error || !media) return new NextResponse(null, { status: 404 });
    const { data: allowed } = await db.rpc('media_is_public', { media_id: id });
    if (!allowed) {
      const { data: admin } = await db.rpc('is_admin');
      if (!admin) return new NextResponse(null, { status: 404 });
    }
    const { data, error: downloadError } = await db.storage
      .from('writing-media')
      .download(media.storage_path, {}, { cache: 'no-store' })
      .asStream();
    if (downloadError || !data) return new NextResponse(null, { status: 404 });
    return new NextResponse(data, {
      headers: {
        'Content-Type': String(media.mime_type),
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'private, no-store',
        'Content-Security-Policy': "default-src 'none'; sandbox",
      },
    });
  } catch {
    return new NextResponse(null, { status: 503 });
  }
}
