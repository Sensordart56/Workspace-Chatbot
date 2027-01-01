import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { demoOrganizations } from '../lib/demo-content.ts';

const cases = JSON.parse(await readFile(new URL('../tests/fixtures/rag-cases.json', import.meta.url), 'utf8'));
const stop = new Set('a an and are as at be by can do does for from how in is it many may of on or the their to what when where who with'.split(' '));
function words(text) {
  return [...new Set(text.toLowerCase().match(/[a-z0-9]+/g) ?? [])].filter(w => !stop.has(w));
}
function rank(question, docs) {
  const query = words(question);
  return docs.map(doc => {
    const body = new Set(words(doc.text)), title = new Set(words(doc.name));
    const score = query.reduce((n, word) => n + (body.has(word) ? 1 : 0) + (title.has(word) ? 2 : 0), 0);
    return { source: doc.name + '.txt', score };
  }).sort((a, b) => b.score - a.score || a.source.localeCompare(b.source));
}
const results = cases.map(c => {
  const org = demoOrganizations.find(o => o.name === c.workspace);
  if (!org) throw new Error('Unknown workspace in fixture');
  if (!c.source) return { ...c, expectedOutOfScope: true, evaluated: false };
  const expected = org.documents.find(d => d.name + '.txt' === c.source);
  if (!expected || !expected.text.toLowerCase().includes(c.fact.toLowerCase())) {
    throw new Error('Fixture fact does not occur in the expected source: ' + c.question);
  }
  const ranked = rank(c.question, org.documents);
  return { ...c, ranked: ranked.map(r => r.source), hitAt1: ranked[0]?.source === c.source,
    hitAt5: ranked.slice(0, 5).some(r => r.source === c.source) };
});
const positive = results.filter(r => r.source);
const report = { method: 'Deterministic lexical baseline over fictional documents. This does not measure the deployed vector search or model answers.',
  cases: results.length, answerable: positive.length, outOfScope: results.length - positive.length,
  recallAt1: positive.filter(r => r.hitAt1).length / positive.length,
  recallAt5: positive.filter(r => r.hitAt5).length / positive.length, results };
await mkdir(new URL('../reports/', import.meta.url), { recursive: true });
await writeFile(new URL('../reports/offline-retrieval.json', import.meta.url), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ cases: report.cases, answerable: report.answerable, outOfScope: report.outOfScope,
  recallAt1: report.recallAt1, recallAt5: report.recallAt5 }, null, 2));
