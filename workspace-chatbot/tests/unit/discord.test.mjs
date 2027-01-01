import test from 'node:test';
import assert from 'node:assert/strict';
import { postDiscordMessage } from '../../lib/discord.mjs';

test('the mock transport receives a mention-disabled payload', async () => {
  let request;
  await postDiscordMessage(['https://discord.com/api/', 'webhooks/123/test-token'].join(''), '[Acme] Summary', async (url, init) => {
    request = { url, ...init }; return { ok: true };
  });
  assert.equal(request.method, 'POST');
  assert.deepEqual(JSON.parse(request.body), { content: '[Acme] Summary', allowed_mentions: { parse: [] } });
});
test('unapproved destinations never reach the transport', async () => {
  let calls = 0;
  for (const url of [['http://discord.com/api/', 'webhooks/123/token'].join(''), ['https://discord.com.evil.test/api/', 'webhooks/123/token'].join(''), 'https://discord.com/other']) {
    await assert.rejects(() => postDiscordMessage(url, 'test', async () => { calls++; return { ok: true }; }));
  }
  assert.equal(calls, 0);
});
test('delivery failures are surfaced', async () => {
  await assert.rejects(() => postDiscordMessage(['https://discord.com/api/', 'webhooks/123/test-token'].join(''), 'test', async () => ({ ok: false })));
});
