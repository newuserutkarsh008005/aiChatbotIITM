import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const base = process.env.BACKEND_API_BASE || 'http://localhost:5050/api/v1';
const datasetPath = path.join(root, 'tests', 'answer-quality-benchmark', 'benchmark-dataset.json');
const resultsPath = path.join(root, 'tests', 'answer-quality-benchmark', 'benchmark-results.json');
const dataset = JSON.parse(await fs.readFile(datasetPath, 'utf8'));
const benchmark = JSON.parse(await fs.readFile(resultsPath, 'utf8'));

for (const id of ['P-07', 'P-08']) {
  const testCase = dataset.find(item => item.id === id);
  const sessionId = `answer-quality-${id.toLowerCase()}-correction-${crypto.randomUUID()}`;
  const started = performance.now();
  const response = await fetch(`${base}/tutor/chat`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ sessionId, message: testCase.question, mode: testCase.mode, courseCode: testCase.courseCode }),
    signal: AbortSignal.timeout(120000)
  });
  const payload = await response.json();
  const existingIndex = benchmark.results.findIndex(result => result.caseId === id);
  if (existingIndex >= 0) {
    benchmark.results[existingIndex] = {
      ...benchmark.results[existingIndex],
      question: testCase.question,
      expectedAnswer: testCase.expectedAnswer,
      expectedKeyConcepts: testCase.expectedKeyConcepts,
      sessionId,
      request: { sessionId, message: testCase.question, mode: testCase.mode, courseCode: testCase.courseCode },
      httpStatus: response.status,
      latencyMs: Math.round(performance.now() - started),
      provider: payload.data?.provider || null,
      rawResponse: payload,
      exactAnswer: payload.data?.answer || '',
      sources: payload.data?.sources || [],
      visuals: payload.data?.visuals || []
    };
  }
}

await fs.writeFile(resultsPath, JSON.stringify(benchmark, null, 2), 'utf8');
console.log(JSON.stringify({ correctedCases: ['P-07', 'P-08'], resultsPath }));
