import 'server-only';
import { getSupabaseAdmin } from './supabase';
import { LimitError, UnavailableError } from './errors';

export async function consumeUsage(bucket: string, limit: number, seconds: number) {
  const { data, error } = await getSupabaseAdmin().rpc('consume_usage', {
    p_bucket: bucket, p_limit: limit, p_seconds: seconds,
  });
  if (error) throw new UnavailableError();
  if (!data) throw new LimitError();
}

function globalLimit(name: string, fallback: number) {
  const value = Number(process.env[name]);
  return Number.isSafeInteger(value) && value > 0 && value <= 1000000 ? value : fallback;
}
export async function consumeDemoQuota(sessionId: string, kind: 'question' | 'task') {
  const limit = kind === 'question'
    ? globalLimit('DEMO_DAILY_QUESTIONS', 100)
    : globalLimit('DEMO_DAILY_TASKS', 50);
  const { data, error } = await getSupabaseAdmin().rpc('consume_demo_quota', {
    p_session_id: sessionId, p_kind: kind, p_global_limit: limit,
  });
  if (error) throw new UnavailableError();
  if (!data) throw new LimitError('This demo has reached its usage limit. Resetting does not replenish the limit.');
}
export { globalLimit };

export async function consumeAiRequest() {
  await consumeUsage('ai-requests', globalLimit('AI_DAILY_REQUESTS', 500), 86400);
}
export async function consumeAccountUsage(userId: string, kind: 'chat' | 'upload') {
  await consumeUsage('account-' + kind + '-' + userId, kind === 'chat' ? 50 : 10, 86400);
}
