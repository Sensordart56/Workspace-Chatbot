import test from 'node:test';
import assert from 'node:assert/strict';
import { chunkText } from '../../lib/chunking.ts';

test('empty and short documents remain predictable', () => {
  assert.deepEqual(chunkText('  \r\n '), []);
  assert.deepEqual(chunkText('  First\r\nSecond  '), ['First\nSecond']);
});
test('long documents are bounded and overlap', () => {
  const text = Array.from({ length: 900 }, (_, i) => 'word' + i).join(' ');
  const chunks = chunkText(text);
  assert.ok(chunks.length > 2);
  assert.ok(chunks.every(c => c.length > 0 && c.length <= 2000));
  assert.ok(chunks[0].slice(-100).split(' ').some(word => chunks[1].includes(word)));
  assert.match(chunks.at(-1), /word899$/);
});
