import { NextRequest, NextResponse } from 'next/server';
import { createServerComponentClient } from '@/lib/supabase';
import { DEMO_COOKIE } from '@/lib/auth';
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const next = url.searchParams.get('next') === '/reset-password' ? '/reset-password' : '/app';
  const code = url.searchParams.get('code');
  const token = url.searchParams.get('token_hash');
  const type = url.searchParams.get('type');
  try {
    const supabase = await createServerComponentClient();
    let error;
    if (code) ({ error } = await supabase.auth.exchangeCodeForSession(code));
    else if (token && (type === 'email' || type === 'signup' || type === 'recovery')) {
      ({ error } = await supabase.auth.verifyOtp({ token_hash: token, type }));
    } else throw new Error('Invalid callback');
    if (error) throw error;
    const response = NextResponse.redirect(new URL(next, url.origin));
    response.cookies.delete(DEMO_COOKIE);
    return response;
  } catch {
    return NextResponse.redirect(new URL('/login?link=expired', url.origin));
  }
}
