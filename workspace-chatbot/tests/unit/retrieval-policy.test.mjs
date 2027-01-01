import test from 'node:test';
import assert from 'node:assert/strict';
import { buildRetrievalQuery, removeInvalidCitations } from '../../lib/retrieval-policy.mjs';

test('short follow-ups retain the previous question for retrieval', () => {
  assert.match(buildRetrievalQuery('And when should I request it?', 'How much leave do I get?'), /How much leave/);
  assert.equal(buildRetrievalQuery('What is the expense deadline?', 'How much leave?'), 'What is the expense deadline?');
  assert.equal(buildRetrievalQuery('What about that?', undefined), 'What about that?');
});
test('only citations to retrieved chunks remain', () => {
  assert.equal(removeInvalidCitations('Claim [1] and [3], [0].', 2), 'Claim [1] and , .');
});
