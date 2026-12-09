import { prisma } from '../../config/database.js';
import { evaluateAnswer } from './answer-evaluation.service.js';
import { explainQuestion } from './question-explanation.service.js';
import { summarizeQuestionEvidence } from './preparation-analysis.js';
import { allocateMockQuestions, scoreMockAnswers } from './mock-test.logic.js';

const questionInclude = {
  document: { select: { id: true, title: true, courseCode: true, courseName: true, documentType: true, examType: true, examDate: true } }
};

function cleanQuestion(question, { includeExplanation = true } = {}) {
  return {
    id: question.id,
    questionNumber: question.questionNumber,
    sourceQuestionNumber: question.sourceQuestionNumber,
    questionText: question.questionText,
    questionType: question.questionType,
    marks: question.marks,
    options: question.options,
    officialAnswer: question.answerSource === 'OFFICIAL' ? question.officialAnswer : null,
    answerSource: question.answerSource,
    aiSuggestedAnswer: question.answerSource === 'AI_GENERATED' ? question.aiSuggestedAnswer : null,
    aiExplanation: includeExplanation ? question.aiExplanation : undefined,
    topic: question.topic,
    difficulty: question.difficulty,
    pageNumber: question.pageNumber,
    needsReview: question.needsReview,
    extractionStatus: question.extractionStatus,
    document: question.document
  };
}

function equalAnswer(left, right) {
  return JSON.stringify(left) === JSON.stringify(right);
}

function validateQuestionFilter(query) {
  const where = { document: { status: 'COMPLETED', documentType: { in: ['PYQ', 'QUIZ', 'END_TERM'] } } };
  if (query.courseCode) where.document.courseCode = query.courseCode;
  if (query.documentId) where.document.id = query.documentId;
  if (query.documentType) where.document.documentType = query.documentType;
  if (query.topic) where.topic = { equals: query.topic, mode: 'insensitive' };
  if (query.difficulty) where.difficulty = { equals: query.difficulty, mode: 'insensitive' };
  if (query.questionType) where.questionType = query.questionType;
  return where;
}

export async function listQuestions(query) {
  const limit = Math.min(Number(query.limit) || 50, 100);
  const page = Math.max(Number(query.page) || 1, 1);
  const where = validateQuestionFilter(query);
  const [total, questions] = await prisma.$transaction([
    prisma.question.count({ where }),
    prisma.question.findMany({
      where,
      include: questionInclude,
      orderBy: [{ topic: 'asc' }, { document: { examDate: 'desc' } }, { questionNumber: 'asc' }],
      skip: (page - 1) * limit,
      take: limit
    })
  ]);
  return { questions: questions.map(question => cleanQuestion(question, { includeExplanation: false })), pagination: { page, limit, total } };
}

export async function getQuestion(id) {
  const question = await prisma.question.findUnique({ where: { id }, include: questionInclude });
  return question ? cleanQuestion(question) : null;
}

export async function listPyqDocuments(query) {
  return prisma.studyDocument.findMany({
    where: {
      documentType: { in: ['PYQ', 'QUIZ', 'END_TERM'] },
      status: 'COMPLETED',
      ...(query.courseCode ? { courseCode: query.courseCode } : {}),
      ...(query.examType ? { examType: { equals: query.examType, mode: 'insensitive' } } : {})
    },
    select: {
      id: true, title: true, courseCode: true, courseName: true, documentType: true,
      examType: true, examDate: true, totalMarks: true, durationMinutes: true,
      pageCount: true, createdAt: true, _count: { select: { questions: true } }
    },
    orderBy: [{ examDate: 'desc' }, { createdAt: 'desc' }]
  });
}

export async function getTopics(query) {
  const rows = await prisma.question.groupBy({
    by: ['topic'],
    where: { ...validateQuestionFilter(query), topic: { not: null } },
    _count: { _all: true },
    orderBy: { topic: 'asc' }
  });
  return rows.map(row => ({ topic: row.topic, questionCount: row._count._all }));
}

export async function preparePyq(query) {
  const where = validateQuestionFilter(query);
  const [questions, documents, reviewCount] = await prisma.$transaction([
    prisma.question.findMany({ where, select: { topic: true, questionNumber: true, documentId: true, document: { select: { examDate: true, examType: true } } } }),
    prisma.studyDocument.findMany({
      where: {
        documentType: { in: ['PYQ', 'QUIZ', 'END_TERM'] }, status: 'COMPLETED',
        ...(query.courseCode ? { courseCode: query.courseCode } : {}),
        ...(query.documentId ? { id: query.documentId } : {})
      },
      select: { id: true, title: true, examType: true, examDate: true, totalMarks: true, durationMinutes: true }
    }),
    prisma.question.count({ where: { ...where, needsReview: true } })
  ]);
  const analysis = summarizeQuestionEvidence(questions);
  return {
    courseCode: query.courseCode || null,
    questionCount: questions.length,
    ...analysis,
    papers: documents,
    reviewQuestionCount: reviewCount,
    recommendationBasis: 'Counts reflect only successfully extracted questions; no official weightage is inferred.'
  };
}

export async function recordPractice({ sessionId, question, answer, timeTakenSeconds }) {
  const correctness = evaluateAnswer(question, answer);
  await prisma.questionAttempt.create({
    data: {
      sessionId,
      questionId: question.id,
      submittedAnswer: answer,
      correctness,
      timeTakenSeconds: timeTakenSeconds ?? null
    }
  });
  const explanation = await createExplanation(question);
  return {
    question: cleanQuestion(question),
    correctness,
    evaluation: correctness === null ? 'UNVERIFIED' : correctness ? 'CORRECT' : 'INCORRECT',
    explanation
  };
}

export async function startMockTest(input) {
  const available = await prisma.question.findMany({
    where: {
      ...validateQuestionFilter({ ...input, questionType: undefined }),
      ...(input.topic ? { topic: { equals: input.topic, mode: 'insensitive' } } : {}),
      ...(input.difficulty ? { difficulty: { equals: input.difficulty, mode: 'insensitive' } } : {})
    },
    include: questionInclude
  });
  if (!available.length) return null;

  const { selected, totalMarks } = allocateMockQuestions(available, input);
  if (!selected.length) return null;

  const mock = await prisma.mockTest.create({
    data: {
      sessionId: input.sessionId,
      courseCode: input.courseCode,
      title: input.title || `${input.courseCode} Practice Mock`,
      totalMarks,
      durationMinutes: input.durationMinutes,
      questions: {
        create: selected.map((item, index) => ({
          questionId: item.question.id,
          order: index + 1,
          marksPossible: item.marksPossible
        }))
      }
    },
    include: { questions: { include: { question: { include: questionInclude } }, orderBy: { order: 'asc' } } }
  });
  return {
    ...mock,
    questions: mock.questions.map(item => ({
      order: item.order,
      marksPossible: item.marksPossible,
      question: cleanQuestion(item.question, { includeExplanation: false })
    }))
  };
}

export async function getMockTest(id) {
  return prisma.mockTest.findUnique({
    where: { id },
    include: { questions: { include: { question: { include: questionInclude } }, orderBy: { order: 'asc' } } }
  });
}

export async function submitMockTest({ id, sessionId, answers }) {
  return prisma.$transaction(async tx => {
    const mock = await tx.mockTest.findUnique({
      where: { id },
      include: { questions: { include: { question: { include: questionInclude } }, orderBy: { order: 'asc' } } }
    });
    if (!mock || mock.sessionId !== sessionId) return { error: 'NOT_FOUND' };
    if (mock.status !== 'IN_PROGRESS') return { mock, alreadySubmitted: true };

    const submittedAt = new Date();
    const expired = submittedAt.getTime() > mock.startedAt.getTime() + mock.durationMinutes * 60_000;
    const { score, submitted } = scoreMockAnswers(mock.questions, answers, expired);

    for (const result of submitted) {
      await tx.mockTestQuestion.update({
        where: { id: result.item.id },
        data: { selectedAnswer: result.selectedAnswer, marksAwarded: result.marksAwarded }
      });
    }
    const updated = await tx.mockTest.update({
      where: { id },
      data: { submittedAt, status: expired ? 'EXPIRED' : 'SUBMITTED', score }
    });
    return { mock: { ...mock, ...updated }, alreadySubmitted: false, expired };
  });
}

export async function getAnalytics(sessionId, query) {
  const where = {
    sessionId,
    question: { ...(query.courseCode ? { document: { courseCode: query.courseCode } } : {}) }
  };
  const [attempts, tests] = await prisma.$transaction([
    prisma.questionAttempt.findMany({ where, include: { question: { select: { topic: true, answerSource: true } } }, orderBy: { createdAt: 'asc' } }),
    prisma.mockTest.findMany({ where: { sessionId, ...(query.courseCode ? { courseCode: query.courseCode } : {}) }, orderBy: { startedAt: 'desc' } })
  ]);
  const topicMap = new Map();
  for (const attempt of attempts) {
    const topic = attempt.question.topic || 'Uncategorized';
    const current = topicMap.get(topic) || { topic, attempts: 0, evaluated: 0, correct: 0 };
    current.attempts += 1;
    if (attempt.correctness !== null) {
      current.evaluated += 1;
      if (attempt.correctness) current.correct += 1;
    }
    topicMap.set(topic, current);
  }
  return {
    sessionId,
    attempts: attempts.length,
    evaluatedAttempts: attempts.filter(attempt => attempt.correctness !== null).length,
    accuracy: attempts.some(attempt => attempt.correctness !== null)
      ? attempts.filter(attempt => attempt.correctness === true).length / attempts.filter(attempt => attempt.correctness !== null).length
      : null,
    topics: [...topicMap.values()].map(item => ({ ...item, accuracy: item.evaluated ? item.correct / item.evaluated : null })),
    mockTests: tests,
    recentAttempts: attempts.slice(-20).reverse().map(attempt => ({
      questionId: attempt.questionId,
      correctness: attempt.correctness,
      createdAt: attempt.createdAt,
      topic: attempt.question.topic
    }))
  };
}

export async function createExplanation(question) {
  if (question.extractionStatus === 'IMPORTED_JSON') {
    return {
      explanation: question.aiExplanation || 'No explanation was included in the supplied question JSON.',
      suggestedAnswer: null,
      answerSource: question.answerSource,
      needsReview: question.needsReview,
      sources: []
    };
  }

  const explanation = await explainQuestion(question);
  await prisma.question.update({ where: { id: question.id }, data: {
    aiExplanation: explanation.explanation,
    aiSuggestedAnswer: explanation.answerSource === 'AI_GENERATED' ? explanation.suggestedAnswer : null,
    answerSource: question.answerSource === 'OFFICIAL' ? 'OFFICIAL' : explanation.answerSource,
    needsReview: question.needsReview || explanation.needsReview
  } });
  return explanation;
}
