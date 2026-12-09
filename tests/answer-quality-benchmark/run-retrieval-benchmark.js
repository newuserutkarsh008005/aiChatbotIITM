import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { searchKnowledge } from '../../src/rag/retrieval/vector-search.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const datasetPath = path.join(root, 'tests', 'answer-quality-benchmark', 'retrieval-dataset.json');
const resultsPath = path.join(root, 'tests', 'answer-quality-benchmark', 'retrieval-results.json');
const dataset = JSON.parse(await fs.readFile(datasetPath, 'utf8'));

function relevanceByTerms(chunk, terms) {
  const text = `${chunk.content || ''} ${chunk.title || ''}`.toLowerCase();
  const hits = terms.filter(term => text.includes(term.toLowerCase()));
  return hits.length >= 1;
}

const results = [];
for (const testCase of dataset) {
  const started = performance.now();
  try {
    const chunks = await searchKnowledge({ query: testCase.query, courseCode: testCase.courseCode, topK: 6 });
    const evaluated = chunks.map(chunk => {
      const relevant = relevanceByTerms(chunk, testCase.relevantTerms);
      return {
        chunkId: chunk.id,
        title: chunk.title,
        courseCode: chunk.courseCode,
        weekNumber: chunk.weekNumber,
        pageStart: chunk.pageStart,
        pageEnd: chunk.pageEnd,
        similarity: Number(chunk.similarity),
        relevant,
        contentExcerpt: String(chunk.content || '').slice(0, 400)
      };
    });
    const relevantRetrieved = evaluated.filter(chunk => chunk.relevant).length;
    const relevantTop = evaluated.slice(0, 3).filter(chunk => chunk.relevant).length;
    results.push({
      ...testCase,
      executed: true,
      latencyMs: Math.round(performance.now() - started),
      chunks: evaluated,
      precisionAt6: evaluated.length ? relevantRetrieved / evaluated.length : 0,
      precisionAt3: evaluated.length ? relevantTop / Math.min(3, evaluated.length) : 0,
      relevantRetrieved,
      cutoffRetained: evaluated.filter(chunk => chunk.similarity >= 0.48).length,
      cutoffFalsePositiveRisk: evaluated.filter(chunk => chunk.similarity >= 0.48 && !chunk.relevant).length,
      cutoffFalseNegativeRisk: evaluated.filter(chunk => chunk.similarity < 0.48 && chunk.relevant).length
    });
  } catch (error) {
    results.push({
      ...testCase,
      executed: false,
      latencyMs: Math.round(performance.now() - started),
      reason: error.code || error.message,
      chunks: []
    });
  }
}

const executed = results.filter(result => result.executed);
const noRelevant = results.filter(result => /No relevant|No relevant|Short ambiguous|Follow-up/i.test(result.topic));
const precisionAt6 = executed.length ? executed.reduce((sum, result) => sum + result.precisionAt6, 0) / executed.length : null;
const precisionAt3 = executed.length ? executed.reduce((sum, result) => sum + result.precisionAt3, 0) / executed.length : null;

await fs.writeFile(resultsPath, JSON.stringify({
  generatedAt: new Date().toISOString(),
  cutoff: 0.48,
  queryCount: dataset.length,
  executedCount: executed.length,
  precisionAt6,
  precisionAt3,
  noRelevantQueryCount: noRelevant.length,
  results
}, null, 2), 'utf8');

console.log(JSON.stringify({resultsPath,queryCount:dataset.length,executedCount:executed.length,precisionAt6,precisionAt3}));
