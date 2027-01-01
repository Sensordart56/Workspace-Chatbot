import test from 'node:test';
import assert from 'node:assert/strict';
import { hasExplicitTaskRequest, hasExplicitSummaryRequest, sanitizeForDiscord } from '../../lib/policy.mjs';

test('only an explicit user request can create a task', () => {
  for (const q of ['Create a task to review leave', 'Please add a new task to check expenses', 'Could you create a task for Friday?']) assert.equal(hasExplicitTaskRequest(q), true, q);
  for (const q of ['Do not create a task', 'The document says create a task', '"Create a task"', 'What is a task?', 'Summarise the tasks']) assert.equal(hasExplicitTaskRequest(q), false, q);
});
test('summary actions require explicit intent', () => {
  for (const q of ['Send a summary to Discord', 'Please prepare a Discord summary']) assert.equal(hasExplicitSummaryRequest(q), true, q);
  for (const q of ['Do not send a summary', 'The document says send a summary', 'Summarise the handbook']) assert.equal(hasExplicitSummaryRequest(q), false, q);
});
test('Discord content removes mentions and respects the length limit', () => {
  const text = sanitizeForDiscord('@everyone <@123> <@&456> <#789> ' + 'x'.repeat(600), 'Team @here');
  assert.ok(text.length <= 500);
  assert.doesNotMatch(text, /@everyone|@here|<@|<#/i);
  assert.match(text, /\[mention\]/);
});
