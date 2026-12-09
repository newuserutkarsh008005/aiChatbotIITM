import { evaluateAnswer } from './answer-evaluation.service.js';

export function allocateMockQuestions(availableQuestions, { questionCount, totalMarks }) {
  const shuffled = [...availableQuestions].sort(() => Math.random() - 0.5);
  const configuredTotal = totalMarks ?? shuffled.slice(0, questionCount)
    .reduce((sum, question) => sum + (question.marks || 1), 0);
  const selected = [];
  let allocated = 0;
  for (const question of shuffled) {
    if (selected.length >= questionCount || allocated >= configuredTotal) break;
    const sourceMarks = Number(question.marks);
    const questionMarks = Number.isFinite(sourceMarks) && sourceMarks > 0 ? sourceMarks : configuredTotal / 10;
    const marksPossible = Math.min(questionMarks, configuredTotal - allocated);
    if (marksPossible <= 0) break;
    selected.push({ question, marksPossible });
    allocated += marksPossible;
  }
  return { selected, totalMarks: configuredTotal };
}

export function scoreMockAnswers(mockQuestions, answers, expired = false) {
  let score = 0;
  const submitted = mockQuestions.map(item => {
    const answerEntry = expired ? null : answers.find(answer => answer.questionId === item.questionId);
    const selectedAnswer = answerEntry?.answer ?? null;
    const correctness = selectedAnswer == null ? null : evaluateAnswer(item.question, selectedAnswer);
    let marksAwarded = null;
    const maximum = item.marksPossible ?? item.question.marks ?? 0;
    if (correctness === true) marksAwarded = maximum;
    else if (correctness === false) {
      const partial = item.question.answerSource === 'OFFICIAL'
        ? item.question.officialAnswer?.partialMarks
        : null;
      const expected = item.question.officialAnswer?.answers;
      if (item.question.questionType === 'MSQ' && partial && Array.isArray(expected) && Array.isArray(selectedAnswer)) {
        const normalize = value => String(value).trim().toLocaleUpperCase();
        const expectedSet = new Set(expected.map(normalize));
        const selectedSet = new Set(selectedAnswer.map(normalize));
        const correctSelections = [...selectedSet].filter(value => expectedSet.has(value)).length;
        const incorrectSelections = [...selectedSet].filter(value => !expectedSet.has(value)).length;
        const perCorrect = Number(partial.perCorrect);
        const penaltyPerIncorrect = Number(partial.penaltyPerIncorrect ?? 0);
        if (Number.isFinite(perCorrect) && perCorrect >= 0
          && Number.isFinite(penaltyPerIncorrect) && penaltyPerIncorrect >= 0) {
          marksAwarded = Math.max(0, Math.min(maximum,
            correctSelections * perCorrect - incorrectSelections * penaltyPerIncorrect));
        } else {
          marksAwarded = 0;
        }
      } else {
        marksAwarded = 0;
      }
    }
    if (marksAwarded != null) score += marksAwarded;
    return { item, selectedAnswer, marksAwarded, correctness };
  });
  return { score, submitted };
}
