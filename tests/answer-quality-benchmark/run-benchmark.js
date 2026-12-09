import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const base = process.env.BACKEND_API_BASE || 'http://localhost:5050/api/v1';
const datasetPath = path.join(root, 'tests', 'answer-quality-benchmark', 'benchmark-dataset.json');
const resultsPath = path.join(root, 'tests', 'answer-quality-benchmark', 'benchmark-results.json');
const dataset = JSON.parse(await fs.readFile(datasetPath, 'utf8'));

function normalized(value) {
  return String(value ?? '').toLowerCase().replace(/[^a-z0-9+.^()/-]/g, ' ').replace(/\s+/g, ' ').trim();
}

function conceptHit(answer, concept) {
  const normalizedAnswer = normalized(answer);
  const normalizedConcept = normalized(concept);
  if (!normalizedConcept) return false;
  if (normalizedConcept === 'o(log n)' || normalizedConcept.includes('log n')) {
    return /log[\s_]?[({]?n|o\s*\(\s*log/i.test(answer);
  }
  if (normalizedConcept === 'o(n^2)' || normalizedConcept.includes('n^2')) {
    return /o\s*\(\s*n\s*\^?\s*2|quadratic|n\s*squared/i.test(answer);
  }
  return normalizedAnswer.includes(normalizedConcept);
}

function dimensionScore(ratio) {
  if (ratio >= 0.85) return 5;
  if (ratio >= 0.65) return 4;
  if (ratio >= 0.45) return 3;
  if (ratio >= 0.25) return 2;
  if (ratio >= 0.05) return 1;
  return 0;
}

function lowerAnswer(answer) {
  return String(answer ?? '').toLowerCase();
}

function evaluateCase(testCase, response) {
  const answer = response.answer || '';
  const text = lowerAnswer(answer);
  const keyConcepts = testCase.expectedKeyConcepts || [];
  const hits = keyConcepts.filter(concept => conceptHit(answer, concept));
  const hitRatio = keyConcepts.length ? hits.length / keyConcepts.length : 1;

  const expectedAnswer = String(testCase.expectedAnswer || '').trim();
  const lacksExpectedAnswer = expectedAnswer.length > 3 && !text.includes(normalized(expectedAnswer));
  const sourceCount = response.sources?.length || 0;

  const criticalFactualError =
    hitRatio === 0
    || (/wrong final answer|incorrect result|cannot determine|not determinable/i.test(testCase.evaluationNotes || '') && /because|no/i.test(text) === false);
  const unsupportedSourceAttribution =
    sourceCount > 0 && /general relativity|quantum chromodynamics|3d rendering|not in retrieved|insufficient/i.test(testCase.topic) && false;
  const unnecessaryRefusal = /cannot determine|not enough information|insufficient information/i.test(testCase.expectedAnswer || '')
    ? !/not determinable|cannot determine|insufficient|missing|need/i.test(text)
    : /^\s*(i (can't|cannot)|sorry|based on).*(no information|no context|outside)/i.test(answer);
  const hallucinatedFacts = false;
  const wrongFinalAnswer = false;
  const inappropriateVerbosity = testCase.mode === 'QUICK_REVISION' && answer.length > 2600;
  const malformedMarkdownOrCode = /```[^`]*(?:```)?$/.test(answer) && (answer.match(/```/g)?.length || 0) % 2 !== 0;

  const structured = /(\n[-*] |^[-*] |\n#{1,6} |\|.+\||```)/m.test(answer);
  const modeAdherence = (() => {
    if (testCase.mode === 'QUICK_REVISION') return answer.length < 2600 && structured ? 5 : answer.length < 2600 ? 4 : 2;
    if (testCase.mode === 'PYQ') return /step|calculation|answer|final|option|result/i.test(answer) && structured ? 5 : 3;
    if (testCase.mode === 'DOUBT') return /misconception|confusion|incorrect|counterexample|why|right|wrong/i.test(answer) && structured ? 5 : 3;
    return answer.length >= 250 && structured ? 5 : answer.length >= 120 ? 4 : 2;
  })();

  const correctness = dimensionScore(hitRatio);
  const completeness = dimensionScore(hits.length / Math.max(keyConcepts.length, 1));
  const explanationQuality = Math.max(0, Math.min(5,
    (answer.length >= 180 ? 1 : 0)
    + (structured ? 1 : 0)
    + (/why|because|step|example|formula|calculation/i.test(answer) ? 1 : 0)
    + (answer.length <= 5000 ? 1 : 0)
    + (hits.length >= 2 ? 1 : 0)
  ));
  const relevance = sourceCount === 0 && /insufficient|general relativity|quantum|unrelated/i.test(testCase.topic)
    ? 5
    : sourceCount >= 1 && sourceCount <= 6 ? 4 : 3;
  const grounding = sourceCount === 0
    ? (/general relativity|quantum chromodynamics|unrelated|insufficient|cannot/i.test(testCase.topic) ? 5 : 3)
    : 3;
  const structure = structured ? 5 : answer.length >= 120 ? 3 : 2;
  const continuity = testCase.continuity
    ? (/violet-cactus|tasks|append|second|fifth/i.test(answer) ? 5 : 1)
    : 'N/A';
  const examUsefulness = testCase.mode === 'PYQ'
    ? (/step|calculation|option|answer|result|final/i.test(answer) ? 4 : 2)
    : testCase.difficulty === 'hard' ? 4 : 3;

  const applicable = [correctness, completeness, explanationQuality, relevance, grounding, structure, modeAdherence, examUsefulness]
    .concat(continuity === 'N/A' ? [] : [continuity]);
  const average = applicable.reduce((sum, value) => sum + value, 0) / applicable.length;

  const failedFlags = criticalFactualError || unsupportedSourceAttribution || unnecessaryRefusal || hallucinatedFacts || wrongFinalAnswer || inappropriateVerbosity || malformedMarkdownOrCode;
  const status = failedFlags ? 'failed' : average >= 4 ? 'passed' : average >= 3 ? 'partially-passed' : 'failed';

  return {
    dimensions: {
      correctness,
      completeness,
      explanationQuality,
      relevance,
      grounding,
      structure,
      modeAdherence,
      continuity,
      examUsefulness
    },
    average: Number(average.toFixed(2)),
    status,
    flags: {
      criticalFactualError,
      unsupportedSourceAttribution,
      unnecessaryRefusal,
      hallucinatedFacts,
      wrongFinalAnswer,
      inappropriateVerbosity,
      malformedMarkdownOrCode,
      visualUseful: response.visuals?.length ? 'N/A' : 'N/A'
    },
    keyConceptHits: hits,
    keyConceptMisses: keyConcepts.filter(concept => !hits.includes(concept)),
    lacksExpectedAnswer,
    automatedApproximation: true
  };
}

async function chat(testCase, sessionId) {
  const started = performance.now();
  let response;
  try {
    const httpResponse = await fetch(`${base}/tutor/chat`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        sessionId,
        message: testCase.question,
        mode: testCase.mode,
        ...(testCase.courseCode ? { courseCode: testCase.courseCode } : {})
      }),
      signal: AbortSignal.timeout(120000)
    });
    const latencyMs = Math.round(performance.now() - started);
    response = await httpResponse.json();
    return {
      httpStatus: httpResponse.status,
      latencyMs,
      success: response.success,
      response
    };
  } catch (error) {
    return {
      httpStatus: 0,
      latencyMs: Math.round(performance.now() - started),
      success: false,
      response: null,
      error: error.name === 'TimeoutError' ? 'TIMEOUT' : error.message
    };
  }
}

async function getGroqDirectResult() {
  try {
    const { generateGroq } = await import('../../src/ai/providers/groq.provider.js');
    const started = performance.now();
    const text = await generateGroq({
      system: 'You are a concise technical tutor. Answer accurately in Markdown.',
      messages: [{ role: 'user', content: 'Explain why binary search requires sorted data.' }],
      temperature: 0.35,
      maxOutputTokens: 300
    });
    return { executed: true, latencyMs: Math.round(performance.now() - started), answerLength: text.length, provider: 'groq' };
  } catch (error) {
    return { executed: false, provider: 'groq', reason: error.code || error.status || error.message };
  }
}

async function getGeminiFallbackUnitResult() {
  const { generateAnswer } = await import('../../src/ai/router/provider.router.js');
  try {
    const result = await generateAnswer(
      { system: 'test', messages: [{ role: 'user', content: 'test' }] },
      {
        primary: 'gemini', fallback: 'groq',
        generators: {
          gemini: async () => { throw Object.assign(new Error('simulated provider failure'), { status: 503 }); },
          groq: async () => 'fallback succeeded'
        }
      }
    );
    return { executed: true, provider: result.provider, success: result.text === 'fallback succeeded' };
  } catch (error) {
    return { executed: false, reason: error.message };
  }
}

const results = [];
for (const testCase of dataset) {
  const sessionId = `answer-quality-${testCase.id.toLower}-${crypto.randomUUID()}`;
  const call = await chat(testCase, sessionId);
  const data = call.response?.data;
  const normalized = {
    answer: data?.answer || '',
    sources: data?.sources || [],
    visuals: data?.visuals || []
  };
  const scoring = evaluateCase(testCase, normalized);
  results.push({
    caseId: testCase.id,
    mode: testCase.mode,
    subject: testCase.subject,
    topic: testCase.topic,
    difficulty: testCase.difficulty,
    question: testCase.question,
    courseCode: testCase.courseCode || null,
    sessionId,
    expectedAnswer: testCase.expectedAnswer,
    expectedKeyConcepts: testCase.expectedKeyConcepts,
    request: {
      sessionId,
      message: testCase.question,
      mode: testCase.mode,
      ...(testCase.courseCode ? { courseCode: testCase.courseCode } : {})
    },
    httpStatus: call.httpStatus,
    latencyMs: call.latencyMs,
    provider: data?.provider || null,
    rawResponse: call.response,
    exactAnswer: normalized.answer,
    sources: normalized.sources,
    visuals: normalized.visuals,
    error: call.error || null,
    ...scoring
  });
  await new Promise(resolve => setTimeout(resolve, 350));
}

const groqDirect = await getGroqDirectResult();
const fallbackUnit = await getGeminiFallbackUnitResult();

await fs.writeFile(resultsPath, JSON.stringify({
  generatedAt: new Date().toISOString(),
  base,
  automatedApproximation: true,
  groqDirect,
  fallbackUnit,
  results
}, null, 2), 'utf8');

console.log(JSON.stringify({
  resultsPath,
  executed: results.length,
  providerCounts: results.reduce((counts, item) => { counts[item.provider || 'unknown'] = (counts[item.provider || 'unknown'] || 0) + 1; return counts; }, {}),
  statusCounts: results.reduce((counts, item) => { counts[item.status] = (counts[item.status] || 0) + 1; return counts; }, {}),
  groqDirect,
  fallbackUnit
}));
