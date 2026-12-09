function unwrapAnswer(value) {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    for (const key of ['answer', 'value', 'correctAnswer']) {
      if (Object.hasOwn(value, key)) return value[key];
    }
  }
  return value;
}

function normalizeChoice(value) {
  return String(value ?? '').trim().toLocaleUpperCase();
}

function normalizeNumber(value) {
  const parsed = Number(String(value ?? '').replaceAll(',', '').trim());
  return Number.isFinite(parsed) ? parsed : null;
}

export function evaluateAnswer(question, submittedAnswer) {
  if (question.needsReview || question.answerSource !== 'OFFICIAL' || question.officialAnswer == null) return null;
  const expected = unwrapAnswer(question.officialAnswer);

  if (question.questionType === 'MCQ') {
    if (submittedAnswer == null) return false;
    return normalizeChoice(unwrapAnswer(expected)) === normalizeChoice(unwrapAnswer(submittedAnswer));
  }

  if (question.questionType === 'MSQ') {
    if (!Array.isArray(expected) || !Array.isArray(submittedAnswer)) return false;
    const expectedSet = new Set(expected.map(normalizeChoice));
    const submittedSet = new Set(submittedAnswer.map(normalizeChoice));
    return expectedSet.size === submittedSet.size && [...expectedSet].every(value => submittedSet.has(value));
  }

  if (question.questionType === 'NAT') {
    const expectedValue = normalizeNumber(unwrapAnswer(expected));
    const submittedValue = normalizeNumber(unwrapAnswer(submittedAnswer));
    if (expectedValue === null || submittedValue === null) return false;
    const configuredTolerance = Number(question.officialAnswer?.tolerance);
    const tolerance = Number.isFinite(configuredTolerance) && configuredTolerance >= 0
      ? configuredTolerance : 1e-9;
    return Math.abs(expectedValue - submittedValue) <= tolerance;
  }

  return null;
}
