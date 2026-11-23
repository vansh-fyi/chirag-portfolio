import 'server-only';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
export async function requireAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) throw new Error('Sign in required.');
  const { data, error: roleError } = await supabase.rpc('is_admin');
  if (roleError || data !== true) throw new Error('Administrator access required.');
  return { supabase, user };
}
export async function requireAdminPage() {
  try {
    return await requireAdmin();
  } catch {
    redirect('/admin/login');
  }
}
