import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PrismaClient } from '@prisma/client';
import { env } from '../src/config/env.js';
import { embedText } from '../src/ai/providers/gemini.provider.js';
import { chunkPages } from '../src/rag/chunking/chunker.js';
import { extractPdfPages } from '../src/rag/extractors/pdf.extractor.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fileArgument = process.argv.find(value => value.startsWith('--file='));
const importPath = path.resolve(root, fileArgument?.slice('--file='.length) || 'knowledge-base/MAD1/mad1-quiz1-19-jul-2026.json');
const applyChanges = process.argv.includes('--apply');
const prisma = new PrismaClient({ log: ['error'] });
const questionTypes = new Map([
  ['single_choice', 'MCQ'],
  ['single_select', 'MCQ'],
  ['multiple_choice', 'MSQ'],
  ['multi_select', 'MSQ'],
  ['numerical', 'NAT'],
  ['subjective', 'SUBJECTIVE']
]);

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function validatePayload(payload) {
  assert(payload && typeof payload === 'object', 'Import JSON must contain an object');
  assert(typeof payload.courseCode === 'string' && payload.courseCode.trim(), 'courseCode is required');
  assert(['QUIZ', 'PYQ', 'END_TERM'].includes(payload.documentType), 'documentType must be QUIZ, PYQ, or END_TERM');
  assert(typeof payload.examType === 'string' && payload.examType.trim(), 'examType is required');
  assert(/^\d{4}-\d{2}-\d{2}$/.test(payload.examDate || ''), 'examDate must use YYYY-MM-DD');
  assert(Array.isArray(payload.questions) && payload.questions.length > 0, 'questions must be a non-empty array');
  const expectedQuestionCount = payload.total_questions ?? payload.metadata?.questions;
  assert(Number.isInteger(expectedQuestionCount), 'total_questions or metadata.questions is required');

  const ids = new Set();
  for (const question of payload.questions) {
    const number = question.id ?? question.number;
    assert(Number.isInteger(number) && number > 0, 'Every question needs a positive integer id/number');
    assert(!ids.has(number), `Duplicate question id ${number}`);
    ids.add(number);
    assert(typeof question.question === 'string' && question.question.trim(), `Question ${question.id} has no text`);
    assert(questionTypes.has(question.type), `Question ${question.id} has unsupported type ${question.type}`);
    const answers = question.correct_answer ?? question.correct_answers ?? (question.answer !== undefined ? question.answer : null);
    assert(answers !== null && answers !== undefined, `Question ${number} has no answer key`);
    assert(Number.isFinite(Number(question.marks)) && Number(question.marks) > 0, `Question ${question.id} has invalid marks`);
    assert(Number.isInteger(question.source_page) && question.source_page > 0, `Question ${number} needs a verified source_page`);
  }
  assert(ids.size === expectedQuestionCount, `Expected ${expectedQuestionCount} questions but received ${ids.size}`);
}

function languageFor(filename) {
  const extension = path.extname(filename).toLowerCase();
  if (extension === '.html' || extension === '.htm') return 'html';
  if (extension === '.py') return 'python';
  return 'text';
}

function buildQuestionText(question, questionById) {
  const sections = [question.question.trim()];
  const code = question.code || (question.id === 3 ? questionById.get(2)?.code : null);
  if (code && typeof code === 'object') {
    if (question.id === 3 && !question.code) sections.push('**Shared source from Question 2**');
    for (const [filename, source] of Object.entries(code)) {
      sections.push(`**${filename}**\n\n\u0060\u0060\u0060${languageFor(filename)}\n${String(source).trim()}\n\u0060\u0060\u0060`);
    }
  }
  if (question.input && typeof question.input === 'object') {
    sections.push(`**Input**\n\n${Object.entries(question.input).map(([key, value]) => `- ${key}: ${String(value)}`).join('\n')}`);
  }
  if (question.unit) sections.push(`**Unit:** ${question.unit}`);
  if (question.required_output) sections.push(`**Required output**\n\n\u0060\u0060\u0060text\n${String(question.required_output).trim()}\n\u0060\u0060\u0060`);
  for (const [label, value] of Object.entries({
    'Source image content': question.source_image_content,
    'Source option image content': question.options_image_content
  })) {
    if (typeof value === 'string' && value.trim()) sections.push(`**${label}**\n\n${value.trim()}`);
  }
  return sections.join('\n\n');
}

function normalizeQuestion(question, questionById) {
  const questionNumber = question.id ?? question.number;
  const type = questionTypes.get(question.type);
  const options = Array.isArray(question.options)
    ? question.options.filter(option => option && typeof option === 'object' && typeof option.value === 'string')
      .map(option => ({ label: option.value.trim(), text: typeof option.text === 'string' ? option.text.trim() : '' }))
    : question.options && typeof question.options === 'object'
      ? Object.entries(question.options).map(([label, text]) => ({ label, text: String(text).trim() }))
    : null;
  const rawAnswer = question.correct_answer ?? question.correct_answers ?? question.answer;
  const officialAnswer = type === 'NAT'
    ? rawAnswer
    : type === 'MCQ' && Array.isArray(rawAnswer) && rawAnswer.length === 1
      ? String(rawAnswer[0])
      : Array.isArray(rawAnswer) ? rawAnswer : String(rawAnswer);
  const hasMissingImageContext = Boolean(question.source_image_content || question.options_image_content);
  const hasIncompleteChoices = ['MCQ', 'MSQ'].includes(type)
    && (!options || options.length < 2 || options.some(option => !option.text)
      || (type === 'MCQ' && options.length < 4)
      || (type === 'MSQ' && options.length < 4));
  const answerLabels = Array.isArray(officialAnswer) ? officialAnswer.map(String) : [String(officialAnswer)];
  const answerMissingFromChoices = ['MCQ', 'MSQ'].includes(type)
    && answerLabels.some(answer => !options?.some(option => option.label === answer));
  const needsReview = hasMissingImageContext || hasIncompleteChoices || answerMissingFromChoices
    || /not recoverable|not present in the extracted text|not present in extracted text/i.test(question.question);
  return {
    questionNumber,
    sourceQuestionNumber: String(questionNumber),
    sourceKey: `manual-json-v1-q${questionNumber}`,
    questionText: buildQuestionText(question, questionById),
    questionType: type,
    marks: Number(question.marks),
    options,
    officialAnswer,
    aiSuggestedAnswer: null,
    answerSource: 'OFFICIAL',
    aiExplanation: typeof question.explanation === 'string' && question.explanation.trim() ? question.explanation.trim() : null,
    topic: null,
    difficulty: null,
    pageNumber: question.source_page,
    needsReview,
    extractionStatus: 'IMPORTED_JSON'
  };
}

function expectedQuestionCount(payload) {
  return payload.total_questions ?? payload.metadata?.questions;
}

function matchesExistingQuestion(existing, question) {
  const number = String(question.questionNumber);
  return existing.sourceQuestionNumber === number
    || existing.sourceQuestionNumber === `Question ${number}`
    || existing.sourceKey === question.sourceKey;
}

function buildIndexPages(questions) {
  const byPage = new Map();
  for (const question of questions) {
    const optionText = question.options?.map(option => `${option.label}. ${option.text}`).join('\n') || '';
    const source = `Question ${question.questionNumber}: ${question.questionText}${optionText ? `\nOptions:\n${optionText}` : ''}`;
    byPage.set(question.pageNumber, `${byPage.get(question.pageNumber) || ''}\n\n${source}`.trim());
  }
  return [...byPage].map(([pageNumber, text]) => ({ pageNumber, text }));
}

function isApplyFlag() {
  return process.argv.includes('--apply');
}

async function main() {
  const payload = JSON.parse(await fs.readFile(importPath, 'utf8'));
  validatePayload(payload);
  assert(process.env.DATABASE_URL, 'DATABASE_URL is not configured');
  assert(process.env.GEMINI_API_KEY, 'GEMINI_API_KEY is required to refresh the question search index');

  const pdfPath = path.resolve(root, payload.sourcePdf || '');
  const { pageCount } = await extractPdfPages(pdfPath);
  for (const question of payload.questions) {
    assert(question.source_page <= pageCount, `Question ${question.id} source page exceeds the PDF page count`);
  }

  const examDate = new Date(`${payload.examDate}T00:00:00.000Z`);
  const nextDay = new Date(examDate.getTime() + 24 * 60 * 60 * 1000);
  const documents = await prisma.studyDocument.findMany({
    where: {
      courseCode: payload.courseCode,
      documentType: payload.documentType,
      examType: { equals: payload.examType, mode: 'insensitive' },
      examDate: { gte: examDate, lt: nextDay }
    },
    include: { _count: { select: { questions: true, chunks: true } } }
  });
  assert(documents.length === 1, `Expected exactly one matching database document; found ${documents.length}`);
  const document = documents[0];
  const existingQuestions = await prisma.question.findMany({
    where: { documentId: document.id },
    select: { id: true, sourceKey: true, sourceQuestionNumber: true }
  });
  const attemptCount = await prisma.questionAttempt.count({ where: { question: { documentId: document.id } } });
  const mockReferenceCount = await prisma.mockTestQuestion.count({ where: { question: { documentId: document.id } } });
  const questionById = new Map(payload.questions.map(question => [question.id, question]));
  const normalized = payload.questions.map(question => normalizeQuestion(question, questionById));
  const sourcePages = buildIndexPages(normalized);
  const chunks = chunkPages(sourcePages, { size: env.CHUNK_SIZE_CHARS, overlap: env.CHUNK_OVERLAP_CHARS });

  console.log(JSON.stringify({
    mode: applyChanges ? 'apply' : 'dry-run',
    document: { id: document.id, title: document.title, courseCode: document.courseCode, examType: document.examType, examDate: document.examDate.toISOString().slice(0, 10) },
    currentQuestions: existingQuestions.length,
    incomingQuestions: normalized.length,
    existingRowsMatched: normalized.filter(question => existingQuestions.some(existing => matchesExistingQuestion(existing, question))).length,
    newRows: normalized.filter(question => !existingQuestions.some(existing => matchesExistingQuestion(existing, question))).length,
    questionIdsWithCode: payload.questions.filter(question => question.code || (question.id === 3 && questionById.get(2)?.code)).map(question => question.id),
    questionsNeedingReview: normalized.filter(question => question.needsReview).map(question => question.questionNumber),
    sourcePageCount: pageCount,
    refreshedChunks: chunks.length,
    preservedPracticeAttempts: attemptCount,
    preservedMockQuestionReferences: mockReferenceCount,
    actionRequired: applyChanges ? 'No question rows will be deleted; matched rows retain their IDs.' : 'Review this plan, then rerun with --apply to write it.'
  }, null, 2));

  if (!isApplyFlag()) return;

  const vectors = [];
  for (const chunk of chunks) vectors.push(await embedText(chunk.content));
  const importedAt = new Date();
  const result = await prisma.$transaction(async tx => {
    const currentRows = await tx.question.findMany({
      where: { documentId: document.id },
      select: { id: true, sourceKey: true, sourceQuestionNumber: true }
    });
    let updated = 0;
    let created = 0;
    for (const question of normalized) {
      const matches = currentRows.filter(existing => matchesExistingQuestion(existing, question));
      assert(matches.length <= 1, `Multiple database rows match ${question.sourceQuestionNumber}; refusing an ambiguous import`);
      const { sourceKey, ...data } = question;
      if (matches[0]) {
        await tx.question.update({ where: { id: matches[0].id }, data: { ...data, sourceKey } });
        updated += 1;
      } else {
        await tx.question.create({ data: { documentId: document.id, sourceKey, ...data } });
        created += 1;
      }
    }

    await tx.documentChunk.deleteMany({ where: { documentId: document.id } });
    for (const [index, chunk] of chunks.entries()) {
      const saved = await tx.documentChunk.create({
        data: {
          documentId: document.id,
          content: chunk.content,
          pageStart: chunk.pageStart,
          pageEnd: chunk.pageEnd,
          chunkIndex: index
        }
      });
      const literal = `[${vectors[index].join(',')}]`;
      await tx.$executeRaw`
        UPDATE "DocumentChunk" SET embedding = ${literal}::vector WHERE id = ${saved.id}
      `;
    }

    const contentJson = {
      importFormat: 'manual-question-json-v1',
      importedAt: importedAt.toISOString(),
      sourcePdf: payload.sourcePdf,
      sourcePageCount: pageCount,
      questionCount: payload.questions.length,
      sourceJson: payload
    };
    await tx.studyDocument.update({
      where: { id: document.id },
      data: {
        status: 'COMPLETED',
          totalMarks: Number(payload.total_marks ?? payload.metadata?.marks),
          durationMinutes: Number(payload.duration_minutes ?? payload.metadata?.duration_minutes),
        contentJson,
        chunkCount: chunks.length,
        processedAt: importedAt,
        errorMessage: null
      }
    });
    return { updated, created };
  }, { maxWait: 10_000, timeout: 120_000 });

  const [storedQuestions, storedChunks, remainingAttempts, remainingMockReferences] = await Promise.all([
    prisma.question.findMany({ where: { documentId: document.id }, orderBy: { questionNumber: 'asc' } }),
    prisma.documentChunk.count({ where: { documentId: document.id } }),
    prisma.questionAttempt.count({ where: { question: { documentId: document.id } } }),
    prisma.mockTestQuestion.count({ where: { question: { documentId: document.id } } })
  ]);
  assert(storedQuestions.length === expectedQuestionCount(payload), `Post-import verification failed: expected ${expectedQuestionCount(payload)} questions, found ${storedQuestions.length}`);
  assert(storedQuestions.every(question => question.answerSource === 'OFFICIAL' && question.extractionStatus === 'IMPORTED_JSON'), 'Post-import verification found an unexpected question state');
  assert(remainingAttempts === attemptCount && remainingMockReferences === mockReferenceCount, 'Post-import verification detected a changed practice/mock reference count');
  console.log(JSON.stringify({
    result: 'verified',
    documentId: document.id,
    ...result,
    totalQuestions: storedQuestions.length,
    allAnswersStored: storedQuestions.every(question => question.officialAnswer !== null),
    questionsNeedingReview: storedQuestions.filter(question => question.needsReview).map(question => question.questionNumber),
    allSourcePagesStored: storedQuestions.every(question => question.pageNumber !== null),
    codeBlocksStored: storedQuestions.filter(question => question.questionText.includes('```')).length,
    searchChunksStored: storedChunks,
    practiceAttemptsPreserved: remainingAttempts,
    mockQuestionReferencesPreserved: remainingMockReferences
  }, null, 2));
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
}).finally(async () => {
  await prisma.$disconnect();
});
