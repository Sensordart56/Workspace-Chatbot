import test from 'node:test';
import assert from 'node:assert/strict';

const base = process.env.CONTEXTDESK_URL;
test('configured deployment rejects unauthenticated private API access', { skip: !base }, async () => {
  for (const path of ['/api/workspaces', '/api/documents?workspaceId=00000000-0000-4000-8000-000000000000',
    '/api/tasks?workspaceId=00000000-0000-4000-8000-000000000000', '/api/tool-calls?workspaceId=00000000-0000-4000-8000-000000000000']) {
    const response = await fetch(new URL(path, base), { redirect: 'manual', signal: AbortSignal.timeout(15000) });
    assert.equal(response.status, 401, path);
    assert.match(response.headers.get('content-type') ?? '', /application\/json/);
  }
});
