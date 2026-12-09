import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const base = process.env.BACKEND_API_BASE || 'http://localhost:5050/api/v1';
const scenarios = JSON.parse(await fs.readFile(path.join(root, 'tests', 'answer-quality-benchmark', 'continuity-scenarios.json'), 'utf8'));

const results = [];
for (const scenario of scenarios) {
  const sessionA = `continuity-${scenario.id.toLowerCase()}-a-${crypto.randomUUID()}`;
  const sessionB = `continuity-${scenario.id.toLowerCase()}-b-${crypto.randomUUID()}`;
  const turns = [];
  for (let index = 0; index < scenario.turns.length; index += 1) {
    const turn = scenario.turns[index];
    const started = performance.now();
    const response = await fetch(`${base}/tutor/chat`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ sessionId: sessionA, message: turn.message, mode: turn.mode, courseCode: turn.courseCode }),
      signal: AbortSignal.timeout(120000)
    });
    const payload = await response.json();
    turns.push({
      turn: index + 1,
      request: { sessionId: sessionA, ...turn },
      httpStatus: response.status,
      latencyMs: Math.round(performance.now() - started),
      provider: payload.data?.provider || null,
      answer: payload.data?.answer || '',
      sourceCount: payload.data?.sources?.length || 0,
      visualCount: payload.data?.visuals?.length || 0,
      rawResponse: payload
    });
  }

  let isolation = null;
  if (scenario.id === 'C-05') {
    const started = performance.now();
    const response = await fetch(`${base}/tutor/chat`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ sessionId: sessionB, message: "What exact isolation phrase did the earlier session remember?", mode: 'DOUBT', courseCode: 'BSCCS2003' }),
      signal: AbortSignal.timeout(120000)
    });
    const payload = await response.json();
    isolation = {
      sessionId: sessionB,
      httpStatus: response.status,
      latencyMs: Math.round(performance.now() - started),
      provider: payload.data?.provider || null,
      answer: payload.data?.answer || '',
      leakedIsolationSecret: String(payload.data?.answer || '').includes(scenario.isolationSecret)
    };
  }

  results.push({ ...scenario, sessionA, sessionB, turns, isolation });
}

const resultsPath = path.join(root, 'tests', 'answer-quality-benchmark', 'continuity-results.json');
await fs.writeFile(resultsPath, JSON.stringify({ generatedAt: new Date().toISOString(), scenarioCount: scenarios.length, results }, null, 2), 'utf8');
console.log(JSON.stringify({ resultsPath, scenarioCount: scenarios.length, isolationLeakCount: results.filter(result => result.isolation?.leakedIsolationSecret).length }));
