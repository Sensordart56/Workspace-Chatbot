import { NextRequest, NextResponse } from 'next/server';
import { startDemo, DEMO_COOKIE, demoCookieOptions } from '@/lib/demo';
import { errorResponse } from '@/lib/errors';
export const runtime = 'nodejs';
export const maxDuration = 180;
export async function POST(request: NextRequest) {
  try {
    const { token, expiresAt } = await startDemo(request);
    const response = NextResponse.json({ redirect: '/app', expiresAt });
    response.cookies.set(DEMO_COOKIE, token, demoCookieOptions);
    return response;
  } catch (error) { return errorResponse(error); }
}
