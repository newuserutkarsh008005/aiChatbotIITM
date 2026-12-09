# AI Tutor Answer-Quality Benchmark

This directory evaluates the existing tutor pipeline without changing production application code or database records.

## Reproduce

From the project root:

```bash
npm test
node tests/answer-quality-benchmark/run-retrieval-benchmark.js
node tests/answer-quality-benchmark/run-benchmark.js
node tests/answer-quality-benchmark/summarize-benchmark.js
```

The benchmark requires:

- The backend at `http://localhost:5050` or `BACKEND_API_BASE`.
- Neon/PostgreSQL availability for retrieval.
- Configured Gemini for primary calls.
- Optional Groq configuration for direct Groq and fallback tests.

## Dataset

`benchmark-dataset.json` contains 48 cases:

- 12 LEARN
- 10 QUICK_REVISION
- 14 PYQ
- 12 DOUBT

PYQ cases use stored MAD1 question records where sufficient evidence is available. Cases labelled synthetic are explicitly marked and are not presented as actual PYQs.

## Execution

The runner creates a unique session per case and calls `POST /api/v1/tutor/chat` sequentially with a 350 ms pause. It preserves HTTP status, provider, latency, sources, visuals and the exact answer. It does not delete conversations or documents.

The benchmark also runs:

- One direct Groq call when Groq is configured.
- An injected Gemini-failure-to-Groq-fallback unit scenario.

## Scoring

Use `evaluation-rubric.md`. Automated dimension scores are approximations, not expert human evaluation. The results script creates preliminary scores from key-concept coverage and observable response structure; critical reasoning should be reviewed manually.

## Artifacts

- `benchmark-dataset.json`
- `benchmark-results.json`
- `retrieval-dataset.json`
- `retrieval-results.json`
- `benchmark-summary.md`
- `evaluation-rubric.md`
