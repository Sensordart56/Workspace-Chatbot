import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const base = process.env.CONTEXTDESK_URL || 'http://localhost:3000';
const browser = await chromium.launch({ headless: true });
try {
  for (const [width, height] of [[1440, 900], [1366, 768], [1024, 768], [390, 844], [360, 800]]) {
    const context = await browser.newContext({ viewport: { width, height } });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(base, { waitUntil: 'networkidle' });
    await page.getByRole('heading', { name: /Ask your documents/ }).waitFor();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, 'overflow at ' + width);
    await page.getByRole('link', { name: 'Sign in' }).click();
    await page.getByLabel('Email address').waitFor();
    await page.getByRole('link', { name: 'Forgot password?' }).click();
    await page.getByRole('heading', { name: 'Reset your password' }).waitFor();
    assert.deepEqual(errors, []);
    await context.close();
  }
  if (process.env.E2E_LIVE_DEMO === 'existing-quota-approved') {
    const first = await browser.newContext(), second = await browser.newContext();
    try {
      for (const context of [first, second]) {
        const result = await context.request.post(new URL('/api/demo/start', base).toString());
        assert.equal(result.status(), 200);
      }
      const list = async context => (await context.request.get(new URL('/api/workspaces', base).toString())).json();
      const a = await list(first), b = await list(second);
      assert.ok(a.workspaces.length && b.workspaces.length);
      assert.notEqual(a.workspaces[0].id, b.workspaces[0].id);
      const forbidden = await second.request.get(new URL('/api/documents?workspaceId=' + a.workspaces[0].id, base).toString());
      assert.equal(forbidden.status(), 403);
      const page = await first.newPage();
      await page.goto(new URL('/app', base).toString());
      await page.getByLabel('Ask a question').fill('How many annual leave days am I entitled to?');
      await page.getByRole('button', { name: 'Send ↑' }).click();
      await page.getByRole('button', { name: /Open source 1/ }).waitFor({ timeout: 120000 });
      await page.getByRole('button', { name: /Open source 1/ }).click();
      await page.getByRole('dialog').waitFor();
    } finally {
      for (const context of [first, second]) {
        await context.request.post(new URL('/api/demo/exit', base).toString()).catch(() => {});
        await context.close();
      }
    }
  }
  console.log('Browser smoke checks passed.');
} finally { await browser.close(); }
