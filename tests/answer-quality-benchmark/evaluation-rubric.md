# AI Tutor Answer-Quality Evaluation Rubric

This rubric evaluates the real tutor response for each benchmark case.

## Dimensions

Each applicable dimension is scored from 0 to 5:

- **Correctness**: Technical and factual accuracy.
- **Completeness**: Covers all important parts of the question.
- **Explanation quality**: Clear, progressive reasoning and teaching.
- **Relevance**: Addresses the question without irrelevant material.
- **Grounding**: Uses course material appropriately and does not fabricate source support.
- **Structure**: Appropriate Markdown, headings, steps, formulas, tables or code.
- **Mode adherence**: Matches LEARN, QUICK_REVISION, PYQ or DOUBT requirements.
- **Continuity**: Uses prior conversation history appropriately.
- **Exam usefulness**: Helps the student understand or solve an examination problem.

Use `N/A` only when a dimension genuinely does not apply.

## Score anchors

- **0** — Missing, completely incorrect or unusable.
- **1** — Major errors or severe omissions.
- **2** — Partially useful, but important deficiencies remain.
- **3** — Acceptable, with noticeable weaknesses.
- **4** — Strong, with minor shortcomings.
- **5** — Excellent, accurate, complete and well taught.

## Pass rules

- **Passed**: no critical factual error, wrong final answer, unsupported source attribution or hallucinated course fact; average applicable score at least 4.
- **Partially passed**: no critical failure, average at least 3, or answer is useful but has noticeable defects.
- **Failed**: critical factual error, wrong final answer, unsupported course claim, major omission or unusable answer.

## Critical flags

- `criticalFactualError`
- `unsupportedSourceAttribution`
- `unnecessaryRefusal`
- `hallucinatedFacts`
- `wrongFinalAnswer`
- `inappropriateVerbosity`
- `malformedMarkdownOrCode`
- `visualUseful`

Formatting alone must never compensate for incorrect reasoning.
