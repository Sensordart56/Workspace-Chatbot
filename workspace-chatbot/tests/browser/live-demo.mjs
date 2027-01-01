import { chromium } from 'playwright';
import assert from 'node:assert/strict';

if (process.env.E2E_LIVE_DEMO !== 'existing-quota-approved') {
  throw new Error('Check provider quota and billing, then set E2E_LIVE_DEMO=existing-quota-approved.');
}
const base = process.env.CONTEXTDESK_URL;
if (!base || !['http:', 'https:'].includes(new URL(base).protocol)) throw new Error('Set CONTEXTDESK_URL.');
const origin = new URL(base).origin;
const browser = await chromium.launch({ headless: true });
const first = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const second = await browser.newContext();
const checks = [];
async function post(context, path, data) {
  return context.request.post(new URL(path, origin).toString(), { headers: { Origin: origin }, ...(data ? { data } : {}), timeout: 200000 });
}
try {
  const page = await first.newPage();
  await page.goto(origin, { waitUntil: 'networkidle' });
  const started = page.waitForResponse(r => r.url().includes('/api/demo/start') && r.request().method() === 'POST', { timeout: 200000 });
  await page.getByRole('button', { name: /Try demo/ }).click();
  assert.equal((await started).status(), 200);
  await page.getByRole('heading', { name: 'Start with a question' }).waitFor();
  const workspaces = await (await first.request.get(origin + '/api/workspaces')).json();
  assert.equal(workspaces.workspaces.length, 2);
  assert.equal((await post(second, '/api/demo/start')).status(), 200);
  const other = await (await second.request.get(origin + '/api/workspaces')).json();
  assert.notEqual(other.workspaces[0].id, workspaces.workspaces[0].id);
  assert.equal((await second.request.get(origin + '/api/documents?workspaceId=' + workspaces.workspaces[0].id)).status(), 403);
  checks.push('isolated guest sessions');

  async function ask(question) {
    const response = page.waitForResponse(r => r.url().includes('/api/chat') && r.request().method() === 'POST', { timeout: 200000 });
    await page.getByLabel('Ask a question').fill(question);
    await page.getByRole('button', { name: 'Send ↑' }).click();
    const result = await response;
    assert.equal(result.status(), 200);
    await page.waitForFunction(() => !document.querySelector('.composer button')?.textContent?.includes('Working'), undefined, { timeout: 200000 });
    return result.json();
  }
  const acme = await ask('How many annual leave days do Acme employees receive?');
  assert.ok(acme.citations.length);
  await page.locator('.source-chip').first().click();
  await page.getByRole('dialog').waitFor();
  await page.getByRole('button', { name: 'Close' }).click();
  const followup = await ask('How far in advance must I request it?');
  assert.ok(followup.citations.length);
  const task = await ask('Create a task to review the leave policy.');
  assert.ok(task.toolCalls.some(t => t.name === 'save_task' && t.status === 'success'));
  const checkbox = page.locator('.task-list input[type=checkbox]').first();
  await checkbox.waitFor();
  const patch = page.waitForResponse(r => r.url().includes('/api/tasks/') && r.request().method() === 'PATCH');
  await checkbox.check();
  assert.equal((await patch).status(), 200);
  await page.getByLabel('Select workspace').selectOption(workspaces.workspaces.find(w => w.name === 'Nova Industries').id);
  await page.getByRole('heading', { name: 'Start with a question' }).waitFor();
  const nova = await ask('How many annual leave days do Nova employees receive?');
  assert.ok(nova.citations.length);
  await ask('What is the international relocation allowance?');
  const summary = await ask('Prepare a summary of the leave policy.');
  assert.ok(summary.toolCalls.some(t => t.name === 'send_channel_summary' && t.status === 'success' && t.result.simulated));
  assert.equal((await post(first, '/api/demo/reset')).status(), 200);
  checks.push('citations, follow-up, task, workspace switch, abstention, simulated summary and reset');
  console.log(JSON.stringify({ liveCases: 6, checks }));
} finally {
  for (const context of [first, second]) {
    await post(context, '/api/demo/exit').catch(() => {});
    await context.close();
  }
  await browser.close();
}
