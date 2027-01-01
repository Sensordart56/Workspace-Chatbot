import { randomBytes, randomUUID } from 'node:crypto';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const expectedHost = process.env.AUTH_SMOKE_EXPECTED_SUPABASE_HOST;
let base;
try {
  const origin = new URL(process.env.CONTEXTDESK_URL);
  if (origin.protocol !== 'https:' || origin.username || origin.password ||
      origin.pathname !== '/' || origin.search || origin.hash) throw new Error('invalid origin');
  base = origin.origin;
} catch {
  console.error('auth_smoke: a valid HTTPS application origin is required');
  process.exit(1);
}
const created = [];
let step = 'configuration';
let failure;
const cleanupFailures = [];
if (process.env.CI || process.env.AUTH_SMOKE_CONFIRM !== 'existing-quota-disposable-accounts-approved' ||
    !url || !anon || !key || !expectedHost || new URL(url).hostname !== expectedHost) {
  console.error('auth_smoke: expected project configuration unavailable');
  process.exit(1);
}
const [{ createClient }, { createServerClient }] = await Promise.all([import('@supabase/supabase-js'), import('@supabase/ssr')]);
const admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
function assert(value) { if (!value) throw new Error('check failed'); }
async function createAccount() {
  const email = randomUUID() + '@contextdesk-test.invalid';
  const password = randomBytes(32).toString('base64url');
  const { data, error } = await admin.auth.admin.createUser({
    email, password, email_confirm: true, user_metadata: { contextdesk_test: true }
  });
  assert(!error && data.user?.id);
  created.push(data.user.id);
  const jar = new Map();
  const client = createServerClient(url, anon, { cookies: {
    getAll: () => [...jar].map(([name, value]) => ({ name, value })),
    setAll: items => { for (const { name, value } of items) jar.set(name, value); }
  }});
  const signed = await client.auth.signInWithPassword({ email, password });
  assert(!signed.error && signed.data.session && jar.size);
  return [...jar].map(([name, value]) => name + '=' + encodeURIComponent(value)).join('; ');
}
async function request(path, cookie, options = {}, expected = 200) {
  const response = await fetch(base + path, {
    ...options, headers: { ...options.headers, cookie },
    redirect: 'manual', signal: AbortSignal.timeout(90000)
  });
  if (response.status !== expected) throw new Error('http ' + response.status);
  return response;
}
const json = (method, body) => ({ method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
try {
  step = 'create and sign in two disposable accounts';
  const first = await createAccount();
  const second = await createAccount();
  step = 'session and default workspace';
  await request('/app', first);
  const initial = await (await request('/api/workspaces', first)).json();
  assert(initial.workspaces?.length >= 1 && initial.isDemo === false);
  await request('/api/workspaces', second);
  step = 'create and rename workspace';
  const createdWorkspace = await (await request('/api/workspaces', first, json('POST', { name: 'ContextDesk smoke fixture' }), 201)).json();
  const id = createdWorkspace.workspace.id;
  await request('/api/workspaces/' + id, first, json('PATCH', { name: 'ContextDesk smoke renamed' }));
  step = 'cross-account access';
  await request('/api/documents?workspaceId=' + id, second, {}, 403);
  step = 'upload and duplicate detection';
  function upload() {
    const form = new FormData();
    form.set('workspaceId', id);
    form.set('file', new Blob(['ContextDesk fictional smoke fixture. The sample project code is ORCHID-42.'], { type: 'text/plain' }), 'smoke.txt');
    return { method: 'POST', body: form };
  }
  const uploaded = await (await request('/api/upload', first, upload(), 201)).json();
  assert(uploaded.document?.id && uploaded.duplicate === false && uploaded.chunkCount > 0);
  const duplicate = await (await request('/api/upload', first, upload(), 200)).json();
  assert(duplicate.duplicate === true && duplicate.document.id === uploaded.document.id);
  step = 'delete document and workspace';
  await request('/api/documents/' + uploaded.document.id + '?workspaceId=' + id, first, { method: 'DELETE' });
  await request('/api/workspaces/' + id, first, { method: 'DELETE' });
  step = 'session persistence';
  await request('/api/workspaces', first);
  step = 'complete';
} catch (error) {
  failure = error instanceof Error && /^http [0-9]{3}$/.test(error.message) ? error.message : 'check failed';
} finally {
  for (const id of created) {
    try {
      const removed = await admin.from('workspaces').delete().eq('owner_id', id);
      if (removed.error) { cleanupFailures.push(id); continue; }
      const deleted = await admin.auth.admin.deleteUser(id);
      if (deleted.error) cleanupFailures.push(id);
    } catch {
      cleanupFailures.push(id);
    }
  }
}
console.log('auth_smoke ' + JSON.stringify({ passed: !failure && !cleanupFailures.length, step, failure, cleanupFailures }));
if (failure || cleanupFailures.length) process.exitCode = 1;
