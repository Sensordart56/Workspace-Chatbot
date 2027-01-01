import 'server-only';
import { createHash } from 'node:crypto';
import { cookies } from 'next/headers';
import { z } from 'zod';
import { createServerComponentClient, getSupabaseAdmin } from './supabase';
import { ForbiddenError, UnauthorizedError, UnavailableError, ValidationError } from './errors';

export const DEMO_COOKIE = 'contextdesk_demo';
export const uuidSchema = z.string().uuid();
export type AuthedUser = { id: string; isDemo: boolean; demoSessionId?: string };

export function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

export async function getAuthedUser(): Promise<AuthedUser> {
  const jar = await cookies();
  const token = jar.get(DEMO_COOKIE)?.value;
  if (token) {
    if (!/^[a-f0-9]{64}$/.test(token)) throw new UnauthorizedError();
    const { data, error } = await getSupabaseAdmin().from('demo_sessions')
      .select('id, owner_id, expires_at').eq('token_hash', hashToken(token))
      .gt('expires_at', new Date().toISOString()).maybeSingle();
    if (error) throw new UnavailableError();
    if (!data) throw new UnauthorizedError();
    return { id: data.owner_id, isDemo: true, demoSessionId: data.id };
  }
  const supabase = await createServerComponentClient();
  let result;
  try { result = await supabase.auth.getUser(); }
  catch { throw new UnavailableError(); }
  if (result.error || !result.data.user) {
    if (result.error && (result.error.status ?? 0) >= 500) throw new UnavailableError();
    throw new UnauthorizedError();
  }
  return { id: result.data.user.id, isDemo: false };
}

export async function getAuthedWorkspace(workspaceId: string, userId: string) {
  if (!uuidSchema.safeParse(workspaceId).success) throw new ValidationError('Invalid workspace ID.');
  const { data, error } = await getSupabaseAdmin().from('workspaces').select('id, name')
    .eq('id', workspaceId).eq('owner_id', userId).maybeSingle();
  if (error) throw new UnavailableError();
  if (!data) throw new ForbiddenError();
  return data as { id: string; name: string };
}

export async function provisionDefaultWorkspace(user: AuthedUser) {
  if (user.isDemo) return;
  const { error } = await getSupabaseAdmin().rpc('provision_default_workspace', { p_user_id: user.id });
  if (error) throw new UnavailableError();
}
