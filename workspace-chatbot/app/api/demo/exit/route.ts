import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { DEMO_COOKIE, hashToken } from '@/lib/auth';
import { getSupabaseAdmin } from '@/lib/supabase';
import { removeDemoOwner } from '@/lib/demo';
export async function POST() {
  const token = (await cookies()).get(DEMO_COOKIE)?.value;
  if (token && /^[a-f0-9]{64}$/.test(token)) {
    try {
      const { data } = await getSupabaseAdmin().from('demo_sessions').select('owner_id').eq('token_hash', hashToken(token)).maybeSingle();
      if (data) await removeDemoOwner(data.owner_id);
    } catch { console.error('demo_exit_cleanup_deferred'); }
  }
  const response = NextResponse.json({ ok: true });
  response.cookies.delete(DEMO_COOKIE);
  return response;
}
