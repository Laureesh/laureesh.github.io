import assert from 'node:assert/strict';
import test from 'node:test';
import { isTrueFalseQuestion } from '../src/pages/admin/flashbolt/questionTypeDetection.ts';

const card = { id: 'q', term: 'RAM is volatile.', definition: 'True' };
test('recognizes authored and imported true-or-false cards', () => {
  assert.equal(isTrueFalseQuestion(card), true);
  assert.equal(isTrueFalseQuestion({ ...card, definition: 'Explanation', questionType: 'true-false' }), true);
  assert.equal(isTrueFalseQuestion({ ...card, definition: 'Explanation', answerChoices: [' FALSE ', 'True'] }), true);
  assert.equal(isTrueFalseQuestion({ ...card, term: 'True or false: RAM is volatile.', definition: 'Explanation' }), true);
});
test('keeps ordinary questions and respects manually changed question types', () => {
  assert.equal(isTrueFalseQuestion({ ...card, definition: 'Volatile memory' }), false);
  assert.equal(isTrueFalseQuestion({ ...card, term: 'True or false: RAM is volatile.', questionTypeMode: 'manual', questionType: 'multiple-choice', answerChoices: ['Usually', 'Not always'] }), false);
  assert.equal(isTrueFalseQuestion({ ...card, definition: 'True statements about memory include these properties.' }), false);
});
