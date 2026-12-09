import crypto from 'node:crypto';
import { prisma } from '../config/database.js';
import { env } from '../config/env.js';
import { embedText } from '../ai/providers/gemini.provider.js';
import { chunkPages } from './chunking/chunker.js';

const questionTypes = new Map([
  ['MCQ', 'MCQ'], ['SINGLE', 'MCQ'], ['SINGLE_CHOICE', 'MCQ'], ['SINGLE_SELECT', 'MCQ'],
  ['MSQ', 'MSQ'], ['MULTIPLE_CHOICE', 'MSQ'], ['MULTI_SELECT', 'MSQ'],
  ['NAT', 'NAT'], ['NUMERICAL', 'NAT'], ['SUBJECTIVE', 'SUBJECTIVE'], ['UNKNOWN', 'UNKNOWN']
]);

function questionNumber(question, index) {
  return Number(question.id ?? question.number ?? question.questionNumber ?? index + 1);
}

function questionType(question) {
  return questionTypes.get(String(question.type ?? question.questionType ?? 'UNKNOWN').toUpperCase()) || 'UNKNOWN';
}

function getOptions(question) {
  if (Array.isArray(question.options)) {
    return question.options.map((option, index) => ({
      label: String(option.value ?? option.label ?? index + 1),
      text: String(option.text ?? '')
    }));
  }
  if (question.options && typeof question.options === 'object') {
    return Object.entries(question.options).map(([label, text]) => ({ label, text: String(text ?? '') }));
  }
  return null;
}

function sourceQuestionText(question) {
  const sections = [String(question.questionText ?? question.question ?? '').trim()];
  for (const [label, value] of Object.entries({
    'Source image content': question.source_image_content,
    'Source option image content': question.options_image_content
  })) {
    if (typeof value === 'string' && value.trim()) sections.push(`**${label}**\n\n${value.trim()}`);
  }
  const code = question.code;
  if (code && typeof code === 'object') {
    for (const [filename, body] of Object.entries(code)) {
      const extension = filename.split('.').at(-1)?.toLowerCase();
      const language = extension === 'py' ? 'python' : extension === 'html' ? 'html' : 'text';
      sections.push(`**${filename}**\n\n\u0060\u0060\u0060${language}\n${String(body)}\n\u0060\u0060\u0060`);
    }
  }
  if (question.unit) sections.push(`**Unit:** ${String(question.unit)}`);
  return sections.filter(Boolean).join('\n\n');
}

function answerValue(question, type) {
  let answer = question.correct_answer ?? question.correct_answers ?? question.answer ?? null;
  if (type === 'MCQ' && Array.isArray(answer) && answer.length === 1) answer = answer[0];
  return answer;
}

function normalizeQuestion(document, question, index) {
  const number = questionNumber(question, index);
  const type = questionType(question);
  const text = sourceQuestionText(question);
  const options = getOptions(question);
  const officialAnswer = answerValue(question, type);
  const hasImageContext = Boolean(question.source_image_content || question.options_image_content);
  const incompleteOptions = ['MCQ', 'MSQ'].includes(type)
    && (!options || options.length < 2 || options.some(option => !option.text)
      || (type === 'MCQ' && options.length < 4)
      || (type === 'MSQ' && options.length < 4));
  const answerLabels = Array.isArray(officialAnswer) ? officialAnswer.map(String) : [String(officialAnswer ?? '')];
  const answerMissingFromOptions = ['MCQ', 'MSQ'].includes(type)
    && answerLabels.some(answer => !options?.some(option => option.label === answer));
  const sourceKey = crypto.createHash('sha256')
    .update(`${number}\u0000${text.toLocaleLowerCase()}`)
    .digest('hex');

  return {
    documentId: document.id,
    questionNumber: number,
    sourceQuestionNumber: String(number),
    sourceKey,
    questionText: text,
    questionType: type,
    marks: Number.isFinite(Number(question.marks)) ? Number(question.marks) : null,
    options,
    officialAnswer,
    aiSuggestedAnswer: null,
    answerSource: officialAnswer == null ? 'UNVERIFIED' : 'OFFICIAL',
    aiExplanation: typeof question.explanation === 'string' ? question.explanation.trim() || null : null,
    topic: typeof question.topic === 'string' && question.topic.trim() ? question.topic.trim() : null,
    difficulty: typeof question.difficulty === 'string' && question.difficulty.trim() ? question.difficulty.trim().toUpperCase() : null,
    pageNumber: Number(question.source_page ?? question.pageNumber ?? question.page_number ?? index + 1),
    needsReview: hasImageContext || incompleteOptions || answerMissingFromOptions || officialAnswer == null,
    extractionStatus: 'IMPORTED_JSON'
  };
}

function notesPages(content) {
  if (Array.isArray(content.pages)) {
    return content.pages.map((page, index) => ({
      pageNumber: Number(page.pageNumber ?? index + 1),
      text: String(page.text ?? '')
    }));
  }
  if (Array.isArray(content.sections)) {
    return content.sections.map((section, index) => ({
      pageNumber: Number(section.pageNumber ?? section.source_page ?? index + 1),
      text: [section.title, section.content ?? section.text].filter(Boolean).join('\n\n')
    }));
  }
  return [{ pageNumber: 1, text: String(content.content ?? '') }];
}

function questionPages(questions) {
  const byPage = new Map();
  for (const question of questions) {
    const optionText = question.options?.map(option => `${option.label}. ${option.text}`).join('\n') || '';
    const text = `Question ${question.sourceQuestionNumber}: ${question.questionText}${optionText ? `\nOptions:\n${optionText}` : ''}`;
    byPage.set(question.pageNumber, `${byPage.get(question.pageNumber) || ''}\n\n${text}`.trim());
  }
  return [...byPage].map(([pageNumber, text]) => ({ pageNumber, text }));
}

async function createChunks(pages) {
  const chunks = chunkPages(pages, { size: env.CHUNK_SIZE_CHARS, overlap: env.CHUNK_OVERLAP_CHARS });
  const vectors = [];
  for (const chunk of chunks) vectors.push(await embedText(chunk.content));
  return { chunks, vectors };
}

async function persistChunks(tx, documentId, chunks, vectors) {
  await tx.documentChunk.deleteMany({ where: { documentId } });
  for (const [index, chunk] of chunks.entries()) {
    const saved = await tx.documentChunk.create({
      data: {
        documentId,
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
}

export async function processJsonDocument(document) {
  await prisma.studyDocument.update({
    where: { id: document.id },
    data: { status: 'PROCESSING', processingStartedAt: new Date(), errorMessage: null }
  });

  try {
    const content = document.originalContent;
    const isNotes = document.documentType === 'NOTES';
    const questions = isNotes ? [] : content.questions.map((question, index) => normalizeQuestion(document, question, index));
    const pages = isNotes ? notesPages(content) : questionPages(questions);
    const { chunks, vectors } = await createChunks(pages);
    if (!chunks.length) throw Object.assign(new Error('The JSON content did not produce searchable text'), { status: 422 });
    const processedAt = new Date();

    const processedContent = isNotes
      ? {
          schemaVersion: content.schemaVersion || '1.0',
          course: { code: document.courseCode, name: document.courseName },
          weekNumber: document.weekNumber,
          source: { documentId: document.id, fileName: document.fileName, title: document.title, mimeType: 'application/json' },
          extraction: { method: 'admin-json', pageCount: pages.length, generatedAt: processedAt.toISOString(), notes: 'Content is preserved from the administrator-supplied JSON.' },
          pages
        }
      : {
          schemaVersion: '1.0',
          documentType: document.documentType,
          metadata: { program: document.program, academicLevel: document.academicLevel, contentCategory: document.contentCategory },
          questionCount: questions.length,
          reviewQuestionCount: questions.filter(question => question.needsReview).length,
          questions: questions.map(question => ({
            questionNumber: question.questionNumber,
            questionType: question.questionType,
            pageNumber: question.pageNumber,
            needsReview: question.needsReview
          }))
        };

    await prisma.$transaction(async tx => {
      if (!isNotes) {
        for (const question of questions) {
          const { documentId, ...data } = question;
          await tx.question.upsert({
            where: { documentId_sourceKey: { documentId, sourceKey: data.sourceKey } },
            create: { documentId, ...data },
            update: { ...data, aiSuggestedAnswer: null }
          });
        }
      }
      await persistChunks(tx, document.id, chunks, vectors);
      await tx.studyDocument.update({
        where: { id: document.id },
        data: {
          status: 'COMPLETED',
          pageCount: pages.length,
          chunkCount: chunks.length,
          contentRecordCount: isNotes ? pages.length : questions.length,
          contentJson: processedContent,
          processedAt,
          errorMessage: null
        }
      });
    }, { maxWait: 10_000, timeout: 120_000 });

    return {
      documentId: document.id,
      pageCount: pages.length,
      chunkCount: chunks.length,
      recordCount: isNotes ? pages.length : questions.length,
      reviewQuestionCount: questions.filter(question => question.needsReview).length
    };
  } catch (error) {
    await prisma.studyDocument.update({
      where: { id: document.id },
      data: { status: 'FAILED', errorMessage: String(error.message || 'JSON processing failed').slice(0, 1000) }
    });
    throw error;
  }
}