import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const benchmarkPath = path.join(root, 'tests', 'answer-quality-benchmark', 'benchmark-results.json');
const retrievalPath = path.join(root, 'tests', 'answer-quality-benchmark', 'retrieval-results.json');
const summaryPath = path.join(root, 'tests', 'answer-quality-benchmark', 'benchmark-summary.md');

const benchmark = JSON.parse(await fs.readFile(benchmarkPath, 'utf8'));
let retrieval = null;
try { retrieval = JSON.parse(await fs.readFile(retrievalPath, 'utf8')); } catch {}

function average(values) {
  const usable = values.filter(value => typeof value === 'number' && Number.isFinite(value));
  return usable.length ? Number((usable.reduce((sum, value) => sum + value, 0) / usable.length).toFixed(2)) : null;
}

function percentile(values, percentileValue) {
  const sorted = [...values].filter(value => Number.isFinite(value)).sort((a, b) => a - b);
  if (!sorted.length) return null;
  const index = Math.ceil((percentileValue / 100) * sorted.length) - 1;
  return sorted[Math.max(0, index)];
}

const results = benchmark.results || [];
const statusCounts = results.reduce((counts, result) => {
  counts[result.status] = (counts[result.status] || 0) + 1;
  return counts;
}, {});

const dimensions = ['correctness', 'completeness', 'explanationQuality', 'relevance', 'grounding', 'structure', 'modeAdherence', 'continuity', 'examUsefulness'];
const dimensionAverages = Object.fromEntries(dimensions.map(dimension => [
  dimension,
  average(results.flatMap(result => {
    const value = result.dimensions?.[dimension];
    return typeof value === 'number' ? [value] : [];
  }))
]));

const modeAverages = {};
for (const mode of ['LEARN', 'QUICK_REVISION', 'PYQ', 'DOUBT']) {
  const rows = results.filter(result => result.mode === mode);
  modeAverages[mode] = {
    caseCount: rows.length,
    averageScore: average(rows.map(result => result.average)),
    passed: rows.filter(result => result.status === 'passed').length,
    partiallyPassed: rows.filter(result => result.status === 'partially-passed').length,
    failed: rows.filter(result => result.status === 'failed').length
  };
}

const latencies = results.map(result => result.latencyMs).filter(value => Number.isFinite(value));
const criticalRows = results.filter(result =>
  Object.entries(result.flags || {}).some(([key, value]) =>
    ['criticalFactualError', 'unsupportedSourceAttribution', 'hallucinatedFacts', 'wrongFinalAnswer'].includes(key) && value
  )
);

const providerCounts = results.reduce((counts, result) => {
  const provider = result.provider || 'unknown';
  counts[provider] = (counts[provider] || 0) + 1;
  return counts;
}, {});

const weakest = [...dimensions].sort((left, right) => (dimensionAverages[left] ?? 0) - (dimensionAverages[right] ?? 0)).slice(0, 5);
const strongest = [...dimensions].sort((left, right) => (dimensionAverages[right] ?? 0) - (dimensionAverages[left] ?? 0)).slice(0, 5);

const lines = [
  '# AI Tutor Answer-Quality Benchmark Summary',
  '',
  `Generated: ${new Date().toISOString()}`,
  '',
  '> Automated preliminary evaluation. These scores are approximations and should be reviewed by a human subject-matter evaluator before release decisions.',
  '',
  '## Executive summary',
  '',
  `- Executed cases: ${results.length}`,
  `- Passed: ${statusCounts.passed || 0}`,
  `- Partially passed: ${statusCounts['partially-passed'] || 0}`,
  `- Failed: ${statusCounts.failed || 0}`,
  `- Overall average: ${average(results.map(result => result.average)) ?? 'N/A'} / 5`,
  `- Critical factual/source/answer failures: ${criticalRows.length}`,
  `- Provider counts: ${JSON.stringify(providerCounts)}`,
  `- Gemini primary: ${providerCounts.gemini || 0} responses`,
  `- Groq fallback/direct provider observations: ${benchmark.groqDirect?.executed ? benchmark.groqDirect.provider : 'blocked or not executed'}`,
  `- Injected fallback unit: ${benchmark.fallbackUnit?.success ? 'passed' : 'not passed'}`,
  '',
  '## Mode-wise performance',
  ''
];

for (const mode of ['LEARN', 'QUICK_REVISION', 'PYQ', 'DOUBT']) {
  const modeResult = modeAverages[mode];
  lines.push(`- ${mode}: ${modeResult.caseCount} cases, average ${modeResult.averageScore ?? 'N/A'}, passed ${modeResult.passed}, partially passed ${modeResult.partiallyPassed}, failed ${modeResult.failed}`);
}

lines.push('', '## Quality dimensions', '');
for (const dimension of dimensions) lines.push(`- ${dimension}: ${dimensionAverages[dimension] ?? 'N/A'} / 5`);

lines.push('', '## Strongest dimensions', '', ...strongest.map(dimension => `- ${dimension}: ${dimensionAverages[dimension]}`));
lines.push('', '## Weakest dimensions', '', ...weakest.map(dimension => `- ${dimension}: ${dimensionAverages[dimension]}`));

lines.push('', '## Performance', '',
  `- Average latency: ${average(latencies) ?? 'N/A'} ms`,
  `- Median latency: ${latencies.length ? percentile(latencies, 50) : 'N/A'} ms`,
  `- P95 latency: ${latencies.length ? percentile(latencies, 95) : 'N/A'} ms`,
  `- HTTP success count: ${results.filter(result => result.httpStatus === 200).length}/${results.length}`,
  `- Empty/invalid answer count: ${results.filter(result => !result.exactAnswer || result.exactAnswer.trim().length === 0).length}`,
  `- Timeout/error count: ${results.filter(result => result.error).length}`,
  '',
  '## Retrieval analysis', ''
);

if (retrieval) {
  lines.push(
    `- Queries: ${retrieval.executedCount}/${retrieval.queryCount}`,
    `- Precision@3: ${retrieval.precisionAt3 ?? 'N/A'}`,
    `- Precision@6: ${retrieval.precisionAt6 ?? 'N/A'}`,
    `- Active cutoff: ${retrieval.cutoff}`,
    '- Retrieval quality requires human review of chunk relevance. The script uses keyword-based relevance proxies and should not be treated as expert recall.'
  );
} else {
  lines.push('- Retrieval results were not available.');
}

lines.push('', '## Critical failures', '');
if (!criticalRows.length) {
  lines.push('- No critical flag was produced by the automated approximation.');
} else {
  for (const result of criticalRows) {
    lines.push(`- **${result.caseId}** — ${result.question}`);
    lines.push(`  - Provider: ${result.provider || 'unknown'}; status: ${result.status}; average: ${result.average}`);
    lines.push(`  - Expected: ${result.expectedAnswer}`);
    lines.push(`  - Actual excerpt: ${String(result.exactAnswer).slice(0, 500)}`);
  }
}

lines.push('', '## Failure analysis', '',
  '- Human review is required for numerical correctness, source relevance and unsupported attributions.',
  '- Cases with zero sources are expected for unrelated/general-knowledge questions but may still expose noisy citations elsewhere.',
  '- A high structure score must not compensate for missing reasoning or a wrong final answer.',
  '',
  '## Recommendations', '',
  '- P0: Add automated hallucination/source-claim validation and preserve session isolation.',
  '- P1: Improve retrieval re-ranking and the source-relevance cutoff with offline relevance labels.',
  '- P1: Replace the weak answer-quality heuristic with a blinded human rubric or a separate judge model.',
  '- P1: Add provider timeout/fallback observability and expose fallback status only in logs/diagnostics.',
  '- P2: Strengthen PYQ option/step verification and insufficient-data refusal behavior.',
  '- P2: Improve continuation/deduplication of history without duplicating persisted turns in the frontend.',
  '- P3: Enrich visual-only responses and preserve visuals in history.'
);

await fs.writeFile(summaryPath, lines.join('\n'), 'utf8');
console.log(JSON.stringify({summaryPath,executed:results.length,overallAverage:average(results.map(result=>result.average)),statusCounts,dimensionAverages}));
