import test from 'node:test';
import assert from 'node:assert/strict';
import { uploadMetadataSchema } from '../src/modules/documents/document-metadata.js';
import { evaluateAnswer } from '../src/modules/pyq/answer-evaluation.service.js';
import { parseModelJson, validateExtractionOutput } from '../src/modules/pyq/question-extraction.service.js';
import { createExplanation } from '../src/modules/pyq/pyq.service.js';
import { summarizeQuestionEvidence } from '../src/modules/pyq/preparation-analysis.js';
import { allocateMockQuestions, scoreMockAnswers } from '../src/modules/pyq/mock-test.logic.js';

const sourcePage = {
  pageNumber: 2,
  text: '1. Which protocol is connection-oriented? A. UDP B. TCP Answer: B. TCP'
};

function extractedQuestion(overrides = {}) {
  return {
    questionNumber: 1,
    sourceQuestionNumber: '1',
    questionText: 'Which protocol is connection-oriented?',
    questionType: 'MCQ',
    marks: 1,
    options: [{ label: 'A', text: 'UDP' }, { label: 'B', text: 'TCP' }],
    officialAnswer: 'B',
    answerEvidence: 'Answer: B. TCP',
    answerEvidencePage: 2,
    topic: 'Networking',
    difficulty: 'EASY',
    pageNumber: 2,
    ...overrides
  };
}

test('document metadata defaults legacy uploads to NOTES and requires its week', () => {
  const legacy = uploadMetadataSchema.safeParse({ courseCode: 'CS1', courseName: 'Course', weekNumber: '2' });
  assert.equal(legacy.success, true);
  assert.equal(legacy.data.documentType, 'NOTES');
  assert.equal(uploadMetadataSchema.safeParse({ courseCode: 'CS1', courseName: 'Course' }).success, false);
});

test('document metadata accepts PYQ with no week and validates exam metadata', () => {
  const result = uploadMetadataSchema.safeParse({
    courseCode: 'CS1', courseName: 'Course', documentType: 'pyq', examType: 'End term',
    examDate: '2025-12-01', totalMarks: '100', durationMinutes: '180'
  });
  assert.equal(result.success, true);
  assert.equal(result.data.weekNumber, undefined);
  assert.equal(result.data.totalMarks, 100);
  assert.equal(uploadMetadataSchema.safeParse({ courseCode: 'CS1', courseName: 'Course', documentType: 'PYQ', totalMarks: '-1' }).success, false);
});

test('model JSON parser accepts fenced JSON and reports malformed output', () => {
  assert.deepEqual(parseModelJson('```json\n{"questions":[]}\n```'), { questions: [] });
  assert.throws(() => parseModelJson('not json'), /JSON/);
});

test('extraction validates exact source wording and prevents duplicate records', () => {
  const result = validateExtractionOutput({ questions: [
    extractedQuestion(), extractedQuestion({ questionNumber: 9, sourceQuestionNumber: '9', pageNumber: 3 }),
    extractedQuestion({
      questionNumber: 1,
      sourceQuestionNumber: '1',
      questionText: 'What is TCP?',
      pageNumber: 3
    }),
    extractedQuestion({ questionText: 'Which protocol is guaranteed to work?' })
  ] }, [sourcePage, { pageNumber: 3, text: 'Which protocol is connection-oriented? What is TCP?' }]);
  assert.equal(result.questions.length, 2);
  assert.equal(result.questions[0].sourceKey.length, 64);
  assert.equal(result.questions[1].questionNumber, result.questions[0].questionNumber);
  assert.equal(result.rejected.length, 1);
});

test('official answers require explicit answer-key evidence', () => {
  const verified = validateExtractionOutput({ questions: [extractedQuestion()] }, [sourcePage]).questions[0];
  assert.equal(verified.answerSource, 'OFFICIAL');
  const unsupported = validateExtractionOutput({ questions: [extractedQuestion({ answerEvidence: null })] }, [sourcePage]).questions[0];
  assert.equal(unsupported.answerSource, 'UNVERIFIED');
  assert.equal(unsupported.officialAnswer, null);
  assert.equal(unsupported.needsReview, true);
});

test('imported JSON explanations are served as supplied without regeneration', async () => {
  const result = await createExplanation({
    id: 'imported-question',
    extractionStatus: 'IMPORTED_JSON',
    aiExplanation: 'The supplied source explanation.',
    answerSource: 'OFFICIAL',
    needsReview: false
  });
  assert.equal(result.explanation, 'The supplied source explanation.');
  assert.equal(result.answerSource, 'OFFICIAL');
  assert.deepEqual(result.sources, []);
  const missingExplanation = await createExplanation({
    id: 'imported-question-without-explanation',
    extractionStatus: 'IMPORTED_JSON',
    aiExplanation: null,
    answerSource: 'OFFICIAL',
    needsReview: true
  });
  assert.equal(missingExplanation.explanation, 'No explanation was included in the supplied question JSON.');
  assert.equal(missingExplanation.needsReview, true);
});

test('MCQ, MSQ, and NAT evaluation requires verified answers', () => {
  assert.equal(evaluateAnswer({ questionType: 'MCQ', answerSource: 'OFFICIAL', officialAnswer: 'B' }, 'b'), true);
  assert.equal(evaluateAnswer({ questionType: 'MSQ', answerSource: 'OFFICIAL', officialAnswer: ['A', 'C'] }, ['C', 'A']), true);
  assert.equal(evaluateAnswer({ questionType: 'MSQ', answerSource: 'OFFICIAL', officialAnswer: ['A', 'C'] }, ['A']), false);
  assert.equal(evaluateAnswer({ questionType: 'NAT', answerSource: 'OFFICIAL', officialAnswer: { value: '3.14', tolerance: 0.01 } }, '3.145'), true);
  assert.equal(evaluateAnswer({ questionType: 'NAT', answerSource: 'OFFICIAL', officialAnswer: 2 }, '3'), false);
  assert.equal(evaluateAnswer({ questionType: 'MCQ', answerSource: 'AI_GENERATED', officialAnswer: 'A' }, 'A'), null);
  assert.equal(evaluateAnswer({ questionType: 'SUBJECTIVE', answerSource: 'OFFICIAL', officialAnswer: 'text' }, 'text'), null);
});

test('questions requiring source review are not automatically graded', () => {
  assert.equal(evaluateAnswer({
    questionType: 'MCQ',
    answerSource: 'OFFICIAL',
    officialAnswer: 'C',
    needsReview: true
  }, 'C'), null);
});

test('preparation analysis reports only observed topic and exam-year counts', () => {
  const result = summarizeQuestionEvidence([
    { topic: 'Networks', documentId: 'paper-a', document: { examType: 'End term', examDate: new Date('2024-12-01') } },
    { topic: 'Networks', documentId: 'paper-b', document: { examType: 'End term', examDate: new Date('2025-12-01') } },
    { topic: null, documentId: 'paper-b', document: { examType: null, examDate: null } }
  ]);
  assert.deepEqual(result.topicCounts, [{ topic: 'Networks', questionCount: 2, papersWithTopic: 2 }]);
  assert.equal(result.examYearDistribution.reduce((sum, item) => sum + item.questionCount, 0), 2);
  assert.equal(result.recommendedTopics[0].reason, 'Repeated in the extracted question set');
});

test('mock allocation respects configured marks and only scores verified answers', () => {
  const questions = [
    { id: 'q1', marks: 3, questionType: 'MCQ', answerSource: 'OFFICIAL', officialAnswer: 'A' },
    { id: 'q2', marks: 4, questionType: 'SUBJECTIVE', answerSource: 'UNVERIFIED', officialAnswer: null }
  ];
  const allocation = allocateMockQuestions(questions, { questionCount: 2, totalMarks: 5 });
  assert.equal(allocation.totalMarks, 5);
  assert.equal(allocation.selected.reduce((sum, item) => sum + item.marksPossible, 0), 5);
  const testQuestions = allocation.selected.map((item, index) => ({
    ...item, order: index + 1, questionId: item.question.id
  }));
  const result = scoreMockAnswers(testQuestions, [
    { questionId: 'q1', answer: 'A' }, { questionId: 'q2', answer: 'some response' }
  ]);
  assert.equal(result.score, allocation.selected.find(item => item.question.id === 'q1').marksPossible);
  assert.equal(result.submitted.find(item => item.item.questionId === 'q2').marksAwarded, null);
  const expired = scoreMockAnswers(testQuestions, [{ questionId: 'q1', answer: 'A' }], true);
  assert.equal(expired.score, 0);
  assert.ok(expired.submitted.every(item => item.selectedAnswer === null));
});

test('mock partial credit is applied only from explicit official MSQ rules', () => {
  const question = {
    id: 'msq', questionType: 'MSQ', answerSource: 'OFFICIAL',
    officialAnswer: { answers: ['A', 'C'], partialMarks: { perCorrect: 1, penaltyPerIncorrect: 0.5 } }
  };
  const item = { questionId: 'msq', question, marksPossible: 2 };
  const result = scoreMockAnswers([item], [{ questionId: 'msq', answer: ['A', 'B'] }]);
  assert.equal(result.score, 0.5);
  const unconfigured = scoreMockAnswers([{
    ...item, question: { ...question, officialAnswer: ['A', 'C'] }
  }], [{ questionId: 'msq', answer: ['A'] }]);
  assert.equal(unconfigured.score, 0);
});
