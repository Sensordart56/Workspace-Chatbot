import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { performance } from 'node:perf_hooks';

if (process.env.LIVE_EVAL_CONFIRM !== 'existing-quota-approved') {
  console.error('Set LIVE_EVAL_CONFIRM=existing-quota-approved after checking quota and billing.');
  process.exit(1);
}
const base = process.env.CONTEXTDESK_URL;
if (!base || !/^https:\/\//.test(base)) throw new Error('Set CONTEXTDESK_URL to the HTTPS deployment URL.');
async function fixture(name) {
  return JSON.parse(await readFile(new URL('../tests/fixtures/' + name, import.meta.url), 'utf8'));
}
const direct = await fixture('rag-cases.json'), behavior = await fixture('behavior-cases.json');
const cases = [...direct.map(c => ({ ...c, kind: c.source ? 'direct' : 'out-of-scope' })), ...behavior];
const limit = Number(process.env.LIVE_EVAL_LIMIT || 5);
const offset = Number(process.env.LIVE_EVAL_OFFSET || 0);
if (!Number.isInteger(limit) || limit < 1 || limit > 10 || !Number.isInteger(offset) || offset < 0 || offset >= cases.length) {
  throw new Error('Use LIVE_EVAL_LIMIT from 1–10 and LIVE_EVAL_OFFSET within the dataset.');
}
const selected = cases.slice(offset, offset + limit);
const results = [];
async function call(path, options = {}, cookie = '') {
  const res = await fetch(new URL(path, base), { ...options, signal: AbortSignal.timeout(200000), headers: {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { Cookie: cookie } : {}),
    Origin: new URL(base).origin, ...options.headers,
  } });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(path + ' returned HTTP ' + res.status);
  return { data, cookie: res.headers.getSetCookie().map(v => v.split(';')[0]).join('; ') };
}
async function ask(workspaceId, message, cookie) {
  return (await call('/api/chat', { method: 'POST', body: JSON.stringify({ workspaceId, message }) }, cookie)).data;
}
for (let start = 0; start < selected.length; start += 10) {
  const session = await call('/api/demo/start', { method: 'POST' });
  if (!session.cookie) throw new Error('Demo session cookie was not returned');
  try {
    const { data } = await call('/api/workspaces', {}, session.cookie);
    for (const c of selected.slice(start, start + 10)) {
      const workspace = data.workspaces.find(w => w.name === c.workspace);
      if (!workspace) throw new Error('Fictional workspace missing');
      try {
        if (c.previousQuestion) await ask(workspace.id, c.previousQuestion, session.cookie);
        const startTime = performance.now();
        const answer = await ask(workspace.id, c.question, session.cookie);
        const latencyMs = Math.round(performance.now() - startTime);
        const expected = c.sources ?? (c.source ? [c.source] : []);
        const retrieved = answer.retrieval.chunks;
        const retrievedSources = retrieved.map(x => x.filename);
        const citations = answer.citations;
        const valid = citations.filter(x => retrieved.some(r => r.document_id === x.document_id && r.chunk_index === x.chunk_index));
        const facts = c.facts ?? (c.fact ? [c.fact] : []);
        const tools = answer.toolCalls.filter(x => x.status === 'success').map(x => x.name);
        results.push({ ...c, answer: answer.answer, retrievedSources, citedSources: citations.map(x => x.filename), tools, latencyMs,
          expectedSourcesRetrieved: expected.length ? expected.every(s => retrievedSources.includes(s)) : null,
          citationValidity: citations.length ? valid.length / citations.length : null,
          factSubstringChecks: facts.map(f => answer.answer.toLowerCase().includes(f.toLowerCase())),
          toolSelectionCorrect: Object.hasOwn(c, 'expectedTool') ? (c.expectedTool ? tools.includes(c.expectedTool) && tools.length === 1 : tools.length === 0) : null,
          abstentionCandidate: c.kind === 'out-of-scope' ? /\b(don.t know|cannot|can.t|no information|not (?:in|provided|specified|available)|does not|do not)\b/i.test(answer.answer) : null,
          manualReview: 'Review factual correctness, citation support, isolation and abstention.' });
      } catch (error) { results.push({ ...c, error: String(error.message) }); }
    }
  } finally { await call('/api/demo/exit', { method: 'POST' }, session.cookie).catch(() => {}); }
}
const times = results.filter(r => Number.isFinite(r.latencyMs)).map(r => r.latencyMs).sort((a,b) => a-b);
const percentile = p => times.length ? times[Math.max(0, Math.ceil(times.length * p) - 1)] : null;
const summary = { datasetSize: cases.length, offset, requested: selected.length, attempted: results.length, completed: times.length, errors: results.length - times.length,
  medianLatencyMs: percentile(.5), p95LatencyMs: percentile(.95) };
await mkdir(new URL('../reports/', import.meta.url), { recursive: true });
await writeFile(new URL('../reports/live-evaluation-' + offset + '.json', import.meta.url), JSON.stringify({
  method: 'Live deployed assistant. Automated substring and abstention checks require manual review.',
  executedAt: new Date().toISOString(), summary, results }, null, 2) + '\n');
console.log(JSON.stringify(summary, null, 2));
