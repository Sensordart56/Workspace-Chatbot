import 'server-only';
import { createHmac, randomBytes, randomUUID } from 'node:crypto';
import type { NextRequest } from 'next/server';
import { DEMO_COOKIE, hashToken } from './auth';
import { getSupabaseAdmin } from './supabase';
import { demoOrganizations } from './demo-content';
import { embedDocument } from './embeddings';
import { sha256Hex } from './hash';
import { consumeUsage, globalLimit } from './limits';
import { UnavailableError } from './errors';

async function ensureTemplates() {
  const admin = getSupabaseAdmin();
  const expected = demoOrganizations.reduce((n, org) => n + org.documents.length, 0);
  const count = async () => {
    const { count: n, error } = await admin.from('demo_templates').select('filename', { count: 'exact', head: true });
    if (error) throw new UnavailableError();
    return n ?? 0;
  };
  if (await count() === expected) return;
  const holder = randomUUID();
  const lock = await admin.rpc('claim_demo_seed', { p_holder: holder });
  if (lock.error || !lock.data) throw new UnavailableError('The demo is being prepared. Please try again shortly.');
  try {
    for (const org of demoOrganizations) {
      for (const doc of org.documents) {
        const { data, error } = await admin.from('demo_templates').select('filename')
          .eq('organization', org.name).eq('filename', doc.name).maybeSingle();
        if (error) throw new UnavailableError();
        if (data) continue;
        const [embedding] = await embedDocument([doc.text]);
        const { error: insertError } = await admin.from('demo_templates').insert({
          organization: org.name, filename: doc.name, content: doc.text, embedding: JSON.stringify(embedding),
        });
        if (insertError) throw new UnavailableError();
      }
    }
  } finally {
    await admin.from('demo_seed_locks').delete().eq('name', 'v1').eq('holder', holder);
  }
}

async function createDemoWorkspaces(ownerId: string) {
  const admin = getSupabaseAdmin();
  const { data: templates, error } = await admin.from('demo_templates')
    .select('organization, filename, content, embedding');
  if (error || !templates || templates.length !== 12) throw new UnavailableError();
  for (const org of demoOrganizations) {
    const { data: workspace, error: workspaceError } = await admin.from('workspaces')
      .insert({ owner_id: ownerId, name: org.name }).select('id').single();
    if (workspaceError || !workspace) throw new UnavailableError();
    for (const doc of templates.filter(t => t.organization === org.name)) {
      const { data: document, error: docError } = await admin.from('documents').insert({
        workspace_id: workspace.id, filename: doc.filename + '.txt',
        content_hash: sha256Hex(Buffer.from(doc.content, 'utf8')),
      }).select('id').single();
      if (docError || !document) throw new UnavailableError();
      const { error: chunkError } = await admin.from('chunks').insert({
        workspace_id: workspace.id, document_id: document.id, chunk_index: 0,
        content: doc.content, embedding: typeof doc.embedding === 'string' ? doc.embedding : JSON.stringify(doc.embedding),
      });
      if (chunkError) throw new UnavailableError();
    }
  }
}

export async function removeDemoOwner(ownerId: string) {
  const admin = getSupabaseAdmin();
  const { data, error } = await admin.auth.admin.getUserById(ownerId);
  if (error || !data.user || data.user.app_metadata?.contextdesk_demo !== true) throw new UnavailableError();
  const { error: deleteError } = await admin.from('workspaces').delete().eq('owner_id', ownerId);
  if (deleteError) throw new UnavailableError();
  const result = await admin.auth.admin.deleteUser(ownerId);
  if (result.error) throw new UnavailableError();
}

export async function cleanupExpiredDemos() {
  const { data, error } = await getSupabaseAdmin().from('demo_sessions').select('owner_id')
    .lte('expires_at', new Date().toISOString()).limit(10);
  if (error) throw new UnavailableError();
  let removed = 0;
  for (const row of data ?? []) {
    try { await removeDemoOwner(row.owner_id); removed++; } catch {
      console.error('demo_cleanup_failed');
    }
  }
  await getSupabaseAdmin().from('usage_counters').delete().lt('window_start', new Date(Date.now() - 172800000).toISOString());
  return removed;
}

export async function startDemo(request: NextRequest) {
  const ip = (request.headers.get('x-vercel-forwarded-for') ?? request.headers.get('x-forwarded-for') ?? 'local').split(',')[0].trim();
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) throw new UnavailableError();
  const ipHash = createHmac('sha256', secret).update(ip).digest('hex');
  await consumeUsage('demo-ip-' + ipHash, 5, 3600);
  await consumeUsage('demo-start', globalLimit('DEMO_DAILY_SESSIONS', 100), 86400);
  await cleanupExpiredDemos();
  await ensureTemplates();
  const admin = getSupabaseAdmin();
  const token = randomBytes(32).toString('hex');
  const account = await admin.auth.admin.createUser({
    email: 'demo-' + randomUUID() + '@example.com',
    password: randomBytes(32).toString('base64url'),
    email_confirm: true, app_metadata: { contextdesk_demo: true },
  });
  if (account.error || !account.data.user) throw new UnavailableError();
  const ownerId = account.data.user.id;
  try {
    const expiresAt = new Date(Date.now() + 3600000).toISOString();
    const { error } = await admin.from('demo_sessions').insert({
      owner_id: ownerId, token_hash: hashToken(token), expires_at: expiresAt,
    });
    if (error) throw new UnavailableError();
    await createDemoWorkspaces(ownerId);
    return { token, expiresAt };
  } catch (error) {
    try { await removeDemoOwner(ownerId); } catch { console.error('demo_cleanup_failed'); }
    throw error;
  }
}

export async function resetDemo(ownerId: string) {
  const admin = getSupabaseAdmin();
  const { data, error } = await admin.auth.admin.getUserById(ownerId);
  if (error || data.user?.app_metadata?.contextdesk_demo !== true) throw new UnavailableError();
  await ensureTemplates();
  const deleted = await admin.from('workspaces').delete().eq('owner_id', ownerId);
  if (deleted.error) throw new UnavailableError();
  await createDemoWorkspaces(ownerId);
}

export const demoCookieOptions = {
  httpOnly: true, secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const, path: '/', maxAge: 3600,
};
export { DEMO_COOKIE };
