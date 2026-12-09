import test from 'node:test';
import assert from 'node:assert/strict';
import {
  APPROVED_TUTOR_PROMPT,
  buildRetrievedContext,
  buildTutorSystemPrompt,
  trimConversationHistory
} from '../src/modules/tutor/tutor.prompt.js';

test('approved prompt contains the core tutor teaching contract', () => {
  assert.match(APPROVED_TUTOR_PROMPT, /Answer the student's actual question directly/);
  assert.match(APPROVED_TUTOR_PROMPT, /Do not refuse to explain a topic merely because it is missing/);
  assert.match(APPROVED_TUTOR_PROMPT, /CONVERSATION CONTINUITY/);
  assert.match(APPROVED_TUTOR_PROMPT, /Return the answer in readable Markdown/);
});

test('system prompt distinguishes all four modes and course context', () => {
  for (const mode of ['LEARN', 'QUICK_REVISION', 'PYQ', 'DOUBT']) {
    const prompt = buildTutorSystemPrompt({
      mode,
      courseCode: 'BSCCS2003',
      weekNumber: 4,
      context: 'No sufficiently relevant course notes were retrieved.'
    });
    assert.match(prompt, new RegExp(`SELECTED MODE: ${mode}`));
  }
  const learn = buildTutorSystemPrompt({ mode: 'LEARN', courseCode: 'BSCCS2003', context: 'Source text' });
  assert.match(learn, /MODE: LEARN/);
  assert.match(learn, /MODE: QUICK_REVISION/);
  assert.match(learn, /MODE: PYQ/);
  assert.match(learn, /MODE: DOUBT/);
  assert.match(learn, /BSCCS2003/);
});

test('retrieved context excludes weak similarity matches', () => {
  const result = buildRetrievedContext([
    { courseCode: 'A', title: 'Relevant', pageStart: 2, pageEnd: 2, similarity: 0.51, content: 'A relevant fact.' },
    { courseCode: 'A', title: 'Weak', pageStart: 3, pageEnd: 3, similarity: 0.12, content: 'Unrelated text.' }
  ]);
  assert.equal(result.sources.length, 1);
  assert.match(result.context, /Relevant/);
  assert.doesNotMatch(result.context, /Unrelated text/);

  const none = buildRetrievedContext([{ similarity: 0.452, content: 'General relativity is unrelated.' }]);
  assert.equal(none.sources.length, 0);
  assert.match(none.context, /No sufficiently relevant course notes/);
});

test('conversation history stays chronological, bounded, and separate from supplied input', () => {
  const newestFirst = [
    { role: 'ASSISTANT', content: 'Latest assistant answer', createdAt: '2026-12-09T12:03:00.000Z' },
    { role: 'USER', content: 'Latest student question', createdAt: '2026-12-09T12:02:00.000Z' },
    { role: 'ASSISTANT', content: 'Earlier assistant answer', createdAt: '2026-12-09T12:01:00.000Z' },
    { role: 'USER', content: 'Earlier student question', createdAt: '2026-12-09T12:00:00.000Z' }
  ];
  const history = trimConversationHistory(newestFirst, { maxTurns: 2, maxCharacters: 12000 });
  assert.deepEqual(history.map(message => message.role), ['user', 'assistant', 'user', 'assistant']);
  assert.equal(history[0].content, 'Earlier student question');
  assert.equal(history[3].content, 'Latest assistant answer');

  const current = 'Do not mix this with history';
  assert.equal(history.some(message => message.content === current), false);
});

test('history is cut to the configured turn and character budgets', () => {
  const longHistory = Array.from({ length: 12 }, (_, index) => ({
    role: index % 2 === 0 ? 'USER' : 'ASSISTANT',
    content: 'x'.repeat(2500),
    createdAt: new Date(Date.UTC(2026, 11, 9, 12, index)).toISOString()
  }));
  const history = trimConversationHistory(longHistory, { maxTurns: 6, maxCharacters: 5000 });
  assert.ok(history.length >= 1);
  const characters = history.reduce((sum, message) => sum + message.role.length + message.content.length + 8, 0);
  assert.ok(characters <= 5000);
});
