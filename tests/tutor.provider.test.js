import test from 'node:test';
import assert from 'node:assert/strict';
import { generateAnswer, isRetryableProviderError } from '../src/ai/router/provider.router.js';

test('Gemini failure falls back to Groq with the same system and history messages', async () => {
  let geminiInput;
  let groqInput;
  const generators = {
    gemini: async input => {
      geminiInput = input;
      Object.assign(new Error('rate limited'), { status: 429 });
      throw Object.assign(new Error('rate limited'), { status: 429 });
    },
    groq: async input => {
      groqInput = input;
      return 'Groq fallback answer';
    }
  };
  const input = {
    system: 'approved tutor system prompt',
    messages: [
      { role: 'user', content: 'Earlier question' },
      { role: 'assistant', content: 'Earlier answer' },
      { role: 'user', content: 'Follow-up question' }
    ],
    temperature: 0.35,
    maxOutputTokens: 2200
  };
  const result = await generateAnswer(input, { generators, primary: 'gemini', fallback: 'groq' });
  assert.equal(result.provider, 'groq');
  assert.equal(result.text, 'Groq fallback answer');
  assert.strictEqual(geminiInput, input);
  assert.strictEqual(groqInput, input);
  assert.equal(groqInput.messages[2].content, 'Follow-up question');
});

test('non-retryable Gemini failure does not invoke Groq', async () => {
  let fallbackCalled = false;
  await assert.rejects(
    generateAnswer(
      { system: 'test', messages: [] },
      {
        primary: 'gemini',
        fallback: 'groq',
        generators: {
          gemini: async () => { throw Object.assign(new Error('invalid request'), { status: 400 }); },
          groq: async () => { fallbackCalled = true; return 'unexpected'; }
        }
      }
    ),
    /invalid request/
  );
  assert.equal(fallbackCalled, false);
});

test('retryable provider errors are bounded to configured status codes', () => {
  assert.equal(isRetryableProviderError({ status: 429 }), true);
  assert.equal(isRetryableProviderError({ status: 503 }), true);
  assert.equal(isRetryableProviderError({ code: 'ETIMEDOUT' }), true);
  assert.equal(isRetryableProviderError({ status: 400 }), false);
});
