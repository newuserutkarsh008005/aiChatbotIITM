import test from 'node:test';
import assert from 'node:assert/strict';
import { chunkPages } from '../src/rag/chunking/chunker.js';

test('chunkPages preserves page references and non-empty text', () => {
  const chunks = chunkPages([{ pageNumber: 3, text: 'A'.repeat(2800) }]);
  assert.ok(chunks.length > 1);
  assert.ok(chunks.every(c => c.pageStart === 3 && c.pageEnd === 3 && c.content.length > 0));
});
