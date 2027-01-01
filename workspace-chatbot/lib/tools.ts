import 'server-only';
import { z } from 'zod';
import type { FunctionDeclaration } from '@google/genai';
import { getSupabaseAdmin } from './supabase';
import { consumeDemoQuota } from './limits';
import { ForbiddenError, UnavailableError } from './errors';
import { hasExplicitTaskRequest, hasExplicitSummaryRequest, sanitizeForDiscord } from './policy.mjs';
import { postDiscordMessage } from './discord.mjs';

const taskSchema = z.object({ title: z.string().trim().min(1).max(200) }).strict();
const summarySchema = z.object({ summary: z.string().trim().min(1).max(2000) }).strict();
export const TOOL_DECLARATIONS: FunctionDeclaration[] = [
  { name: 'save_task', description: 'Save a task when the user explicitly requests one.',
    parametersJsonSchema: { type: 'object', properties: { title: { type: 'string' } }, required: ['title'] } },
  { name: 'send_channel_summary', description: 'Prepare a Discord summary preview for explicit user confirmation.',
    parametersJsonSchema: { type: 'object', properties: { summary: { type: 'string' } }, required: ['summary'] } },
];
export type ToolContext = { workspaceId: string; workspaceName: string; userId: string; demoSessionId?: string };
export type ToolResult = { name: string; status: 'success' | 'error'; result: Record<string, unknown> };

async function log(ctx: ToolContext, name: string, status: 'success' | 'error', result: Record<string, unknown>) {
  const { error } = await getSupabaseAdmin().from('tool_calls').insert({
    workspace_id: ctx.workspaceId, tool_name: name.slice(0, 80), arguments: {}, result, status,
  });
  if (error) console.error('tool_log_failed');
}
export async function executeTool(name: string, args: unknown, ctx: ToolContext, question: string): Promise<ToolResult> {
  try {
    let result: Record<string, unknown>;
    if (name === 'save_task') {
      const parsed = taskSchema.safeParse(args);
      if (!parsed.success || !hasExplicitTaskRequest(question)) {
        throw new ForbiddenError('A task requires an explicit request.');
      }
      if (ctx.demoSessionId) await consumeDemoQuota(ctx.demoSessionId, 'task');
      const { data, error } = await getSupabaseAdmin().from('tasks')
        .insert({ workspace_id: ctx.workspaceId, title: parsed.data.title }).select('id, title, completed_at').single();
      if (error || !data) throw new UnavailableError();
      result = { task: data, saved: true };
    } else if (name === 'send_channel_summary') {
      const parsed = summarySchema.safeParse(args);
      if (!parsed.success || !hasExplicitSummaryRequest(question)) throw new ForbiddenError('A summary requires an explicit request.');
      result = { preview: sanitizeForDiscord(parsed.data.summary, ctx.workspaceName), requiresConfirmation: true,
        simulated: Boolean(ctx.demoSessionId) };
    } else throw new ForbiddenError('Unknown tool.');
    await log(ctx, name, 'success', result);
    return { name, status: 'success', result };
  } catch (error) {
    const result = { error: error instanceof ForbiddenError || error instanceof UnavailableError ? error.message : 'Tool execution failed.' };
    await log(ctx, name, 'error', result);
    return { name, status: 'error', result };
  }
}

export async function sendConfirmedSummary(ctx: ToolContext, summary: string) {
  const content = sanitizeForDiscord(summary, ctx.workspaceName);
  if (ctx.demoSessionId) return { simulated: true, content };
  const owner = process.env.DISCORD_OWNER_USER_ID;
  const url = process.env.DISCORD_WEBHOOK_URL;
  if (!owner || owner !== ctx.userId || !url) throw new ForbiddenError('Discord sending is not enabled for this account.');
  try { await postDiscordMessage(url, content); }
  catch { throw new UnavailableError('Discord delivery failed. Please try again.'); }
  await log(ctx, 'send_channel_summary', 'success', { posted: true, content });
  return { posted: true, content };
}
