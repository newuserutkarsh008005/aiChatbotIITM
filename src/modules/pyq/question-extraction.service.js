import crypto from 'node:crypto';
import { generateGemini } from '../../ai/providers/gemini.provider.js';

const QUESTION_TYPES = new Set(['MCQ', 'MSQ', 'NAT', 'SUBJECTIVE', 'UNKNOWN']);
const BATCH_SIZE = 3;

export function normalizeSourceText(value = '') {
  return String(value).replace(/\s+/g, ' ').trim();
}

export function sourceContains(source, quote) {
  const normalizedQuote = normalizeSourceText(quote);
  return normalizedQuote.length > 0 && normalizeSourceText(source).includes(normalizedQuote);
}

export function parseModelJson(text) {
  const unfenced = String(text).trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  const firstObject = unfenced.indexOf('{');
  const firstArray = unfenced.indexOf('[');
  const start = [firstObject, firstArray].filter(index => index >= 0).sort((a, b) => a - b)[0];
  if (start === undefined) throw new Error('Gemini response did not contain JSON');
  const lastObject = unfenced.lastIndexOf('}');
  const lastArray = unfenced.lastIndexOf(']');
  const end = Math.max(lastObject, lastArray);
  if (end < start) throw new Error('Gemini response contained incomplete JSON');
  try {
    return JSON.parse(unfenced.slice(start, end + 1));
  } catch (error) {
    throw Object.assign(new Error('Gemini returned malformed JSON'), { code: 'MALFORMED_MODEL_JSON', cause: error });
  }
}

function positiveInteger(value, fallback) {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

function createSourceKey(pageNumber, questionText) {
  const normalized = normalizeSourceText(questionText).toLocaleLowerCase();
  return crypto.createHash('sha256').update(normalized).digest('hex');
}

export function validateExtractionOutput(payload, pages) {
  if (!payload || !Array.isArray(payload.questions)) {
    throw new Error('Extraction JSON must contain a questions array');
  }

  const pageMap = new Map(pages.map(page => [page.pageNumber, page.text]));
  const unique = new Map();
  const rejected = [];
  for (const [index, raw] of payload.questions.entries()) {
    if (!raw || typeof raw !== 'object') {
      rejected.push({ index, reason: 'Question entry is not an object' });
      continue;
    }

    const pageNumber = Number(raw.pageNumber);
    const questionText = typeof raw.questionText === 'string' ? raw.questionText.trim() : '';
    const source = pageMap.get(pageNumber);
    if (!source || !sourceContains(source, questionText)) {
      rejected.push({ pageNumber: Number.isInteger(pageNumber) ? pageNumber : null, index, reason: 'Question wording was not found verbatim on its cited page' });
      continue;
    }

    const sourceQuestionNumber = raw.sourceQuestionNumber == null ? null : String(raw.sourceQuestionNumber).trim();
    const questionNumber = positiveInteger(raw.questionNumber, index + 1);
    const questionType = QUESTION_TYPES.has(String(raw.questionType).toUpperCase())
      ? String(raw.questionType).toUpperCase()
      : 'UNKNOWN';
    const options = Array.isArray(raw.options) ? raw.options
      .filter(option => option && typeof option.label === 'string' && typeof option.text === 'string')
      .map(option => ({ label: option.label.trim(), text: option.text.trim() })) : null;
    const hasAnswerEvidence = typeof raw.answerEvidence === 'string'
      && sourceContains(pageMap.get(Number(raw.answerEvidencePage)) || '', raw.answerEvidence);
    const officialAnswer = raw.officialAnswer != null && hasAnswerEvidence ? raw.officialAnswer : null;
    const answerSource = officialAnswer === null ? 'UNVERIFIED' : 'OFFICIAL';
    const needsReview = Boolean(raw.needsReview)
      || questionType === 'UNKNOWN'
      || (['MCQ', 'MSQ'].includes(questionType) && (!options || options.length < 2))
      || (raw.officialAnswer != null && officialAnswer === null);
    const sourceKey = createSourceKey(pageNumber, questionText);
    if (unique.has(sourceKey)) continue;

    unique.set(sourceKey, {
      questionNumber,
      sourceQuestionNumber,
      questionText,
      questionType,
      marks: Number.isFinite(Number(raw.marks)) && raw.marks !== null ? Number(raw.marks) : null,
      options,
      officialAnswer,
      answerSource,
      topic: typeof raw.topic === 'string' && raw.topic.trim() ? raw.topic.trim() : null,
      difficulty: typeof raw.difficulty === 'string' && raw.difficulty.trim() ? raw.difficulty.trim().toUpperCase() : null,
      pageNumber,
      needsReview,
      extractionStatus: 'EXTRACTED',
      sourceKey
    });
  }

  return { questions: [...unique.values()], rejected };
}

function batches(items, size) {
  const output = [];
  for (let index = 0; index < items.length; index += size) output.push(items.slice(index, index + size));
  return output;
}

function isTransient(error) {
  return [408, 429, 500, 502, 503, 504].includes(Number(error.status || error.statusCode))
    || ['ECONNRESET', 'ETIMEDOUT', 'EAI_AGAIN'].includes(error.code);
}

async function extractBatch(document, pages) {
  const pageText = pages.map(page => `PAGE ${page.pageNumber}\n${page.text}`).join('\n\n');
  const system = `You extract exam questions from supplied source text. Return JSON only with this shape: {"questions":[{"questionNumber":1,"sourceQuestionNumber":"Q1","questionText":"exact contiguous wording","questionType":"MCQ|MSQ|NAT|SUBJECTIVE|UNKNOWN","marks":1,"options":[{"label":"A","text":"exact option"}],"officialAnswer":null,"answerEvidence":null,"answerEvidencePage":null,"topic":null,"difficulty":"EASY|MEDIUM|HARD|UNKNOWN","pageNumber":1,"needsReview":false}]}.\nCopy question wording and option text exactly; do not complete clipped text or infer missing options. Include only questions whose wording is present. Use page number printed in the PAGE marker. Set officialAnswer only when an answer is explicitly printed in the supplied paper or answer key. When doing so, include an exact answerEvidence quote and its answerEvidencePage. Otherwise return officialAnswer, answerEvidence, and answerEvidencePage as null. Use UNKNOWN and needsReview=true when classification is uncertain. Do not solve questions.`;

  let lastError;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const text = await generateGemini({
        system,
        messages: [{ role: 'user', content: `Course: ${document.courseCode} - ${document.courseName}\nDocument: ${document.title}\n\n${pageText}` }]
      });
      return parseModelJson(text);
    } catch (error) {
      lastError = error;
      if (attempt === 2 || (attempt > 0 && !isTransient(error))) break;
      if (!isTransient(error) && error.code !== 'MALFORMED_MODEL_JSON') break;
    }
  }
  throw lastError;
}

export async function extractQuestionsFromPages(document, pages) {
  const usablePages = pages.filter(page => normalizeSourceText(page.text).length >= 20);
  const imageOrSparsePages = pages.filter(page => normalizeSourceText(page.text).length < 20).map(page => page.pageNumber);
  const extracted = [];
  const rejected = [];

  for (const pageBatch of batches(usablePages, BATCH_SIZE)) {
    try {
      const payload = await extractBatch(document, pageBatch);
      const result = validateExtractionOutput(payload, pageBatch);
      extracted.push(...result.questions);
      rejected.push(...result.rejected.map(item => ({ ...item, documentId: document.id })));
    } catch (error) {
      console.error(`PYQ extraction failed for document ${document.id}, pages ${pageBatch.map(page => page.pageNumber).join(',')}: ${error.message}`);
      throw error;
    }
  }

  for (const item of rejected) {
    console.warn(`PYQ extraction rejected document ${document.id}, page ${item.pageNumber ?? 'unknown'}: ${item.reason}`);
  }
  for (const pageNumber of imageOrSparsePages) {
    console.warn(`PYQ page needs manual review: document ${document.id}, page ${pageNumber}; selectable text is absent or sparse and OCR is unavailable.`);
  }
  return { questions: extracted, rejected, imageOrSparsePages };
}
