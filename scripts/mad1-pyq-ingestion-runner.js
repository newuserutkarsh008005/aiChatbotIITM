import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { PrismaClient } from '@prisma/client';
import { extractPdfPages } from '../src/rag/extractors/pdf.extractor.js';
import { normalizeSourceText } from '../src/modules/pyq/question-extraction.service.js';

const prisma = new PrismaClient({
  datasources: { db: { url: process.env.DIRECT_URL } },
  log: ['error']
});

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const papersDirectory = path.join(projectRoot, 'test-papers');
const reportPath = path.join(projectRoot, 'reports', 'mad1-pyq-ingestion-report.md');
const apiBase = (process.env.API_BASE_URL || `http://localhost:${process.env.PORT || 5000}/api/v1`).replace(/\/$/, '');
const sessionId = `mad1-pyq-e2e-${new Date().toISOString().replace(/[:.]/g, '-')}`;
const ingestionKey = process.env.INGESTION_API_KEY;
const confirmed = process.argv.includes('--confirm-upload');

const paperSpecs = [
  {
    key: 'quiz1',
    label: 'MAD-1 Quiz 1',
    title: 'MAD-1 Quiz 1 - 19 July 2026',
    documentType: 'QUIZ',
    examType: 'Quiz 1',
    examDate: '2026-07-19',
    filePattern: /quiz[\s._-]*1|q[\s._-]*1/i
  },
  {
    key: 'quiz2',
    label: 'MAD-1 Quiz 2',
    title: 'MAD-1 Quiz 2 - 16 August 2026',
    documentType: 'QUIZ',
    examType: 'Quiz 2',
    examDate: '2026-08-16',
    filePattern: /quiz[\s._-]*2|q[\s._-]*2/i
  },
  {
    key: 'endTerm',
    label: 'MAD-1 End-Term',
    title: 'MAD-1 End-Term - 10 May 2026',
    documentType: 'END_TERM',
    examType: 'End-Term',
    examDate: '2026-05-10',
    filePattern: /end[\s._-]*(term|semester)|endterm|endsem/i
  }
];

function assertPreflight(condition, message) {
  if (!condition) throw new Error(message);
}

async function findPaperFiles() {
  let entries;
  try {
    entries = await fs.readdir(papersDirectory, { withFileTypes: true });
  } catch (error) {
    if (error.code === 'ENOENT') {
      throw new Error('test-papers/ does not exist. Add all three PDFs before running this script.');
    }
    throw error;
  }
  const pdfNames = entries.filter(entry => entry.isFile() && path.extname(entry.name).toLowerCase() === '.pdf')
    .map(entry => entry.name);
  const matches = new Map();
  const problems = [];
  for (const spec of paperSpecs) {
    const candidates = pdfNames.filter(name => spec.filePattern.test(name));
    if (candidates.length !== 1) {
      problems.push(`${spec.label}: expected exactly one matching PDF; found ${candidates.length}`);
    } else {
      matches.set(spec.key, path.join(papersDirectory, candidates[0]));
    }
  }
  if (problems.length) throw new Error(`Paper preflight failed:\n${problems.join('\n')}`);
  return matches;
}

async function request(method, route, { body, filePath, paperSpec } = {}) {
  const headers = {};
  if (ingestionKey) headers['x-ingestion-key'] = ingestionKey;
  let requestBody = body;
  if (filePath) {
    const form = new FormData();
    const bytes = await fs.readFile(filePath);
    form.append('file', new Blob([bytes], { type: 'application/pdf' }), path.basename(filePath));
    requestBody = form;
    form.append('courseCode', 'BSCCS2003');
    form.append('courseName', 'Programming Modern Applications');
    if (paperSpec) {
      form.append('documentType', paperSpec.documentType);
      form.append('examType', paperSpec.examType);
      form.append('examDate', paperSpec.examDate);
      form.append('title', paperSpec.title);
    }
  }
  if (body !== undefined) {
    headers['content-type'] = 'application/json';
    requestBody = JSON.stringify(body);
  }

  const response = await fetch(`${apiBase}${route}`, { method, headers, body: requestBody });
  let payload;
  try { payload = await response.json(); } catch { payload = null; }
  if (!response.ok || payload?.success === false) {
    const code = payload?.error?.code || 'HTTP_ERROR';
    throw new Error(`${method} ${route} failed: HTTP ${response.status} (${code})`);
  }
  return payload?.data;
}

function encodeQuery(values) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (value !== undefined && value !== null && value !== '') params.set(key, String(value));
  }
  return `?${params.toString()}`;
}

function makeReport(initializedAt) {
  return {
    initializedAt,
    apiBase,
    sessionId,
    papers: paperSpecs.map(spec => ({
      label: spec.label,
      title: spec.title,
      documentType: spec.documentType,
      examType: spec.examType,
      examDate: spec.examDate,
      uploadStatus: 'NOT_RUN',
      processingStatus: 'NOT_RUN',
      validationStatus: 'NOT_RUN',
      documentId: null,
      pageCount: null,
      rejectedQuestionCount: null,
      recordedExtractionCount: null,
      pagesNeedingReview: [],
      expectedQuestionCount: null,
      expectedCountBasis: null,
      extractedQuestionCount: null,
      questions: [],
      errors: []
    })),
    apiTests: [],
    errors: [],
    limitations: [
      'Expected counts are inferred from sequential question labels in selectable PDF text, not model output; confirm the labels and subparts manually.',
      'The database stores answer provenance but not the exact answer-evidence quote. The script checks official answer values against selectable text on the recorded page where possible; manual review is still needed for a complete quote-level audit.',
      'PDF image/OCR extraction is not available. Sparse or image-only pages and needsReview flags require manual inspection.'
    ]
  };
}

function logApi(report, label, action) {
  return action().then(result => {
    report.apiTests.push({ name: label, status: 'PASSED', result });
    return result;
  }).catch(error => {
    report.apiTests.push({ name: label, status: 'FAILED', error: error.message });
    report.errors.push(`${label}: ${error.message}`);
    return null;
  });
}

async function checkBackendHealth() {
  let lastError;
  for (let attempt = 1; attempt <= 4; attempt += 1) {
    try {
      const health = await request('GET', '/health');
      if (health?.database !== 'connected') throw new Error('Backend health reports database disconnected');
      return { database: health.database, attempts: attempt };
    } catch (error) {
      lastError = error;
      if (attempt < 4) await new Promise(resolve => setTimeout(resolve, 1500));
    }
  }
  throw lastError;
}

function valuesToCheck(answer) {
  if (answer === null || answer === undefined) return [];
  if (Array.isArray(answer)) return answer.flatMap(valuesToCheck);
  if (typeof answer === 'object') return Object.entries(answer)
    .filter(([key]) => !['partialMarks', 'tolerance'].includes(key))
    .flatMap(([, value]) => valuesToCheck(value));
  return [String(answer).trim()].filter(Boolean);
}

function answerAppearsOnPage(answer, pageText) {
  const normalizedPage = normalizeSourceText(pageText).toLocaleLowerCase();
  const values = valuesToCheck(answer);
  return values.length > 0 && values.every(value => {
    const normalized = normalizeSourceText(value).toLocaleLowerCase();
    if (!normalized) return false;
    if (normalized.length < 3) {
      const escaped = normalized.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp(`(^|[^\\p{L}\\p{N}])${escaped}([^\\p{L}\\p{N}]|$)`, 'u').test(normalizedPage);
    }
    return normalizedPage.includes(normalized);
  });
}

async function listAllQuestions(query) {
  const all = [];
  let page = 1;
  let total = Infinity;
  while (all.length < total) {
    const result = await request('GET', `/pyq/questions${encodeQuery({ ...query, page, limit: 100 })}`);
    const questions = result?.questions || [];
    all.push(...questions);
    total = result?.pagination?.total ?? all.length;
    if (!questions.length) break;
    page += 1;
  }
  return all;
}

async function inspectQuestions(report, paper, filePath) {
  const pdf = await extractPdfPages(filePath);
  const pageText = new Map(pdf.pages.map(page => [page.pageNumber, page.text]));
  const sourceNumbers = [...new Set(pdf.pages.flatMap(page =>
    [...page.text.matchAll(/\b(?:question|q)\s*[-.#:]?\s*(\d{1,2})\b/gi)].map(match => Number(match[1]))
  ))].sort((a, b) => a - b);
  const sequential = sourceNumbers.length > 0
    && sourceNumbers.every((number, index) => number === index + 1);
  paper.expectedQuestionCount = sequential ? sourceNumbers.length : null;
  paper.expectedCountBasis = sequential
    ? `Selectable-text question labels form a sequence from 1 to ${sourceNumbers.at(-1)}; verify numbering and subparts manually.`
    : `Selectable-text markers found: ${sourceNumbers.join(', ') || 'none'}; no reliable expected count inferred.`;
  const questions = await prisma.question.findMany({
    where: { documentId: paper.documentId },
    include: { document: { select: { id: true, title: true, courseCode: true, documentType: true } } },
    orderBy: [{ questionNumber: 'asc' }, { id: 'asc' }]
  });
  paper.extractedQuestionCount = questions.length;
  const numberCounts = new Map();
  const normalizedTexts = new Map();
  for (const question of questions) {
    numberCounts.set(question.questionNumber, (numberCounts.get(question.questionNumber) || 0) + 1);
    const normalizedText = normalizeSourceText(question.questionText).toLocaleLowerCase();
    normalizedTexts.set(normalizedText, (normalizedTexts.get(normalizedText) || 0) + 1);
  }

  for (const question of questions) {
    const sourcePage = pageText.get(question.pageNumber) || '';
    const normalizedText = normalizeSourceText(question.questionText).toLocaleLowerCase();
    paper.questions.push({
      id: question.id,
      questionNumber: question.questionNumber,
      sourceQuestionNumber: question.sourceQuestionNumber,
      questionText: question.questionText,
      questionType: question.questionType,
      options: question.options,
      marks: question.marks,
      pageNumber: question.pageNumber,
      officialAnswer: question.answerSource === 'OFFICIAL' ? question.officialAnswer : null,
      answerSource: question.answerSource,
      currentAnswerSource: question.answerSource,
      aiSuggestedAnswer: question.aiSuggestedAnswer ?? null,
      officialAnswerFoundOnRecordedPage: question.answerSource === 'OFFICIAL'
        ? answerAppearsOnPage(question.officialAnswer, sourcePage)
        : null,
      aiExplanationStatus: question.aiExplanation ? 'PRESENT_IN_DATABASE' : 'NOT_GENERATED',
      aiExplanation: question.aiExplanation,
      aiAnswerSource: question.answerSource,
      needsReview: question.needsReview,
      extractionStatus: question.extractionStatus,
      duplicateQuestionNumber: numberCounts.get(question.questionNumber) > 1,
      duplicateQuestionText: normalizedTexts.get(normalizedText) > 1,
      sourcePageHasQuestionText: sourcePage && normalizeSourceText(sourcePage).toLocaleLowerCase()
        .includes(normalizedText)
    });
  }
  if (paper.questions.some(question => !question.sourcePageHasQuestionText
    || question.needsReview
    || question.extractionStatus !== 'EXTRACTED'
    || question.officialAnswerFoundOnRecordedPage === false)) {
    paper.errors.push('One or more stored questions need manual source review.');
  }
}

function firstAnswerFor(question) {
  if (question.questionType === 'MCQ') return question.options?.[0]?.label || 'A';
  if (question.questionType === 'MSQ') return question.options?.[0]?.label ? [question.options[0].label] : ['A'];
  if (question.questionType === 'NAT') return '0';
  return 'E2E test response';
}

function mockAnswerFor(question) {
  if (question.answerSource === 'OFFICIAL' && question.officialAnswer !== null) {
    const answer = question.officialAnswer;
    if (question.questionType === 'MSQ' && answer && !Array.isArray(answer) && Array.isArray(answer.answers)) return answer.answers;
    if (question.questionType === 'NAT' && answer && typeof answer === 'object' && 'value' in answer) return String(answer.value);
    return answer;
  }
  return firstAnswerFor(question);
}

async function runApiTests(report, extractedQuestions) {
  const targetPapers = report.papers.filter(paper => paper.documentId);
  await logApi(report, 'PYQ document listing', async () => {
    const docs = await request('GET', `/pyq/documents${encodeQuery({ courseCode: 'BSCCS2003' })}`);
    assertPreflight(Array.isArray(docs), 'PYQ document listing did not return an array');
    const targetIds = new Set(targetPapers.map(paper => paper.documentId));
    return { returnedCount: docs.length, targetPapersListed: docs.filter(document => targetIds.has(document.id)).length };
  });

  await logApi(report, 'Question listing', async () => {
    const results = [];
    for (const paper of targetPapers) {
      const result = await request('GET', `/pyq/questions${encodeQuery({ courseCode: 'BSCCS2003', documentId: paper.documentId, limit: 100 })}`);
      assertPreflight(Array.isArray(result?.questions), 'Question listing returned no question array');
      results.push({ paper: paper.label, count: result.questions.length, total: result.pagination?.total });
    }
    return { papers: results };
  });

  await logApi(report, 'Topic analysis', async () => {
    const results = [];
    for (const paper of targetPapers) {
      const topics = await request('GET', `/pyq/topics${encodeQuery({ courseCode: 'BSCCS2003', documentId: paper.documentId })}`);
      assertPreflight(Array.isArray(topics), 'Topic analysis returned no topic array');
      results.push({ paper: paper.label, topicCount: topics.length });
    }
    return { papers: results };
  });

  await logApi(report, 'Preparation recommendations', async () => {
    const results = [];
    for (const paper of targetPapers) {
      const analysis = await request('POST', '/pyq/prepare', { body: { courseCode: 'BSCCS2003', documentId: paper.documentId } });
      assertPreflight(typeof analysis?.questionCount === 'number', 'Preparation response did not include observed question count');
      results.push({ paper: paper.label, questionCount: analysis.questionCount, recommendedTopics: analysis.recommendedTopics?.length || 0 });
    }
    return { papers: results };
  });

  const practicePaper = report.papers.find(paper => paper.documentId && paper.questions.length > 0);
  const practiceQuestion = practicePaper?.questions[0];
  if (practiceQuestion && practicePaper) {
    let selectedPracticeQuestion;
    const selection = await logApi(report, 'Practice question selection', async () => {
      const result = await request('POST', '/pyq/practice', {
        body: { sessionId, courseCode: 'BSCCS2003', documentId: practicePaper.documentId, limit: 5 }
      });
      assertPreflight(Array.isArray(result?.questions), 'Practice selection returned no question array');
      selectedPracticeQuestion = result.questions[0];
      return { selectedCount: result.questions.length };
    });
    const questionToAttempt = selection?.selectedCount ? selectedPracticeQuestion : practiceQuestion;
    await logApi(report, 'Practice answer submission and explanation', async () => {
      const result = await request('POST', '/pyq/practice', {
        body: {
          sessionId,
          questionId: questionToAttempt.id,
          answer: firstAnswerFor(questionToAttempt),
          timeTakenSeconds: 1
        }
      });
      return { questionId: questionToAttempt.id, evaluation: result.evaluation, correctness: result.correctness };
    });

    const mock = await logApi(report, 'Mock test creation', async () => {
      const result = await request('POST', '/pyq/mock/start', {
        body: {
          sessionId,
          courseCode: 'BSCCS2003',
          documentId: practicePaper.documentId,
          title: 'MAD-1 E2E verification mock',
          questionCount: Math.max(1, Math.min(5, practicePaper.questions.length)),
          durationMinutes: 60
        }
      });
      assertPreflight(Boolean(result?.id), 'Mock creation returned no test ID');
      return { id: result.id, questionCount: result.questions?.length || 0 };
    });

    if (mock?.id) {
      try {
        const mockDetails = await request('GET', `/pyq/mock/${encodeURIComponent(mock.id)}${encodeQuery({ sessionId })}`);
        await logApi(report, 'Mock test submission', async () => {
          const answers = (mockDetails.questions || []).map(item => ({
            questionId: item.questionId,
            answer: mockAnswerFor(item.question)
          }));
          const result = await request('POST', '/pyq/mock/submit', {
            body: { mockTestId: mock.id, sessionId, answers }
          });
          return { id: mock.id, status: result.mock?.status, score: result.mock?.score };
        });
      } catch (error) {
        report.apiTests.push({ name: 'Mock test submission', status: 'FAILED', error: error.message });
      }
    } else {
      report.apiTests.push({ name: 'Mock test submission', status: 'BLOCKED', error: 'Mock creation failed; no test could be submitted.' });
    }
  } else {
    report.apiTests.push({
      name: 'Practice, mock creation, and mock submission',
      status: 'BLOCKED',
      error: 'No extracted questions available for this course; no test attempt or mock was created.'
    });
  }

  await logApi(report, 'Student analytics', async () => {
    const analytics = await request('GET', `/pyq/analytics/${encodeURIComponent(sessionId)}${encodeQuery({ courseCode: 'BSCCS2003' })}`);
    return { sessionId, attempts: analytics.attempts, mockTests: analytics.mockTests?.length || 0 };
  });
}

function markdown(report) {
  const lines = [
    '# MAD-1 PYQ Ingestion and E2E Test Report',
    '',
    `Generated: ${new Date().toISOString()}`,
    `API base: ${report.apiBase}`,
    `Dedicated test session: ${report.sessionId}`,
    `Ingestion key configured: ${report.ingestionKeyConfigured ? 'yes' : 'no (accepted only if backend development configuration allows it)'}`,
    '',
    '## Paper Status',
    '',
    '| Paper | Type | Date | Upload | Processing | Validation | Document ID | Source numbering markers (heuristic) | Extraction entries | Unique question rows |',
    '|---|---|---|---|---|---|---|---|---|---|'
  ];
  for (const paper of report.papers) {
    lines.push(`| ${paper.label} | ${paper.documentType} | ${paper.examDate} | ${paper.uploadStatus} | ${paper.processingStatus} | ${paper.validationStatus} | ${paper.documentId || 'n/a'} | ${paper.expectedQuestionCount ?? 'unclear'} | ${paper.recordedExtractionCount ?? 'n/a'} | ${paper.extractedQuestionCount ?? 'n/a'} |`);
  }
  lines.push('', '## Extraction Observations', '');
  for (const paper of report.papers) {
    lines.push(`### ${paper.label}`, '', `- Processing: ${paper.processingStatus}`, `- Validation: ${paper.validationStatus}`, `- Pages: ${paper.pageCount ?? 'not available'}`, `- Extraction entries before stable-key upsert: ${paper.recordedExtractionCount ?? 'not available'}`, `- Unique persisted question rows: ${paper.extractedQuestionCount ?? 'not available'}`, `- Rejected extraction entries: ${paper.rejectedQuestionCount ?? 'not available'}`, `- Pages needing review: ${paper.pagesNeedingReview.length ? paper.pagesNeedingReview.join(', ') : 'none reported'}`);
    if (paper.expectedCountBasis) lines.push(`- Source numbering inspection: ${paper.expectedCountBasis}`);
    if (paper.expectedQuestionCount != null && paper.extractedQuestionCount != null) {
      const difference = paper.extractedQuestionCount - paper.expectedQuestionCount;
      lines.push(`- Difference from marker-based count (not a verified expected count): ${difference >= 0 ? '+' : ''}${difference} unique rows.`);
    }
    if (paper.recordedExtractionCount != null && paper.extractedQuestionCount != null) {
      lines.push(`- Stable-key duplicate suppression: ${paper.recordedExtractionCount - paper.extractedQuestionCount} extraction entries mapped to existing question rows.`);
    }
    for (const question of paper.questions) {
      lines.push(`- Q${question.sourceQuestionNumber || question.questionNumber} (record ${question.questionNumber}), page ${question.pageNumber ?? 'unknown'}, ${question.questionType}, ${question.marks ?? 'marks unknown'} marks; answer source: ${question.answerSource}; current answer source: ${question.currentAnswerSource}; review: ${question.needsReview}; explanation: ${question.aiExplanationStatus}; source text match: ${question.sourcePageHasQuestionText ? 'yes' : 'no'}; duplicate number/text: ${question.duplicateQuestionNumber}/${question.duplicateQuestionText}; official answer page check: ${question.officialAnswerFoundOnRecordedPage ?? 'not applicable'}${question.aiExplanationError ? `; explanation error: ${question.aiExplanationError}` : ''}.`);
      lines.push(`  - Text: ${question.questionText}`);
      if (question.options) lines.push(`  - Options: ${JSON.stringify(question.options)}`);
      if (question.aiExplanation) lines.push(`  - AI explanation: ${question.aiExplanation}`);
      if (question.officialAnswer !== null) lines.push(`  - Stored official answer: ${JSON.stringify(question.officialAnswer)}`);
      if (question.aiSuggestedAnswer !== null) lines.push(`  - Stored AI-generated suggestion (not official): ${JSON.stringify(question.aiSuggestedAnswer)}`);
    }
    for (const error of paper.errors) lines.push(`- Error: ${error}`);
    lines.push('');
  }
  lines.push('## API Test Results', '');
  for (const result of report.apiTests) {
    lines.push(`- ${result.status}: ${result.name}${result.result ? ` (${JSON.stringify(result.result)})` : ''}${result.error ? `: ${result.error}` : ''}`);
  }
  lines.push('', '## Errors', '');
  lines.push(...(report.errors.length ? report.errors.map(error => `- ${error}`) : ['- None reported.']));
  lines.push('', '## Extraction Accuracy and Manual Review', '',
    '- Question wording source checks compare normalized stored text with selectable text on the recorded PDF page.',
    '- Official answers are included only when the stored provenance is OFFICIAL. AI_GENERATED/UNVERIFIED answers are never reported as official.',
    '- Duplicate-number flags are informational because repeated numbering across sections may be legitimate. Duplicate-text flags indicate same normalized wording in the same paper.',
    '- Review `needsReview`, failed page text checks, missing options/marks, missing explanations, and failed answer-page checks manually against the source PDF.',
    '', '## Limitations', '');
  lines.push(...report.limitations.map(item => `- ${item}`), '');
  return lines.join('\n');
}

async function main() {
  const files = await findPaperFiles();
  if (!confirmed) {
    console.log('Preflight passed: found one matching PDF for each required paper. No API requests were made.');
    console.log('After you confirm all PDFs are in test-papers/, run with --confirm-upload to authorize uploads and E2E writes.');
    return;
  }
  assertPreflight(Boolean(process.env.GEMINI_API_KEY), 'GEMINI_API_KEY is not configured in the script environment/.env');
  const report = makeReport(new Date().toISOString());
  report.ingestionKeyConfigured = Boolean(ingestionKey);
  try {
    await logApi(report, 'Backend health', async () => {
      return checkBackendHealth();
    });

    const existing = await request('GET', '/documents');
    assertPreflight(Array.isArray(existing), 'Document listing did not return an array');
    for (const spec of paperSpecs) {
      const paper = report.papers.find(item => item.label === spec.label);
      const filePath = files.get(spec.key);
      const fileName = path.basename(filePath);
      const candidates = existing.filter(document => document.courseCode === 'BSCCS2003'
        && (document.fileName === fileName
          || (document.title === spec.title && document.examDate?.slice(0, 10) === spec.examDate)));
      if (candidates.length > 1) {
        paper.uploadStatus = 'ABORTED_AMBIGUOUS_EXISTING_MATCH';
        paper.errors.push('Multiple existing records match this paper; refusing to create or alter records.');
        continue;
      }
      let document = candidates[0];
      if (document) {
        const samePaper = document.documentType === spec.documentType
          && document.examDate?.slice(0, 10) === spec.examDate
          && document.courseCode === 'BSCCS2003';
        if (!samePaper) {
          paper.uploadStatus = 'ABORTED_EXISTING_COLLISION';
          paper.errors.push('An existing record uses this filename/title but has different metadata; refusing to overwrite it.');
          continue;
        }
        paper.uploadStatus = 'REUSED_EXISTING_MATCH';
      } else {
        try {
          const uploadData = await request('POST', '/documents/upload', { filePath, paperSpec: spec });
          document = uploadData?.document;
          assertPreflight(Boolean(document?.id), 'Upload response did not contain a document ID');
          paper.uploadStatus = 'UPLOADED';
        } catch (error) {
          paper.uploadStatus = 'FAILED';
          paper.errors.push(error.message);
          report.errors.push(`${paper.label} upload: ${error.message}`);
          continue;
        }
      }
      paper.documentId = document.id;
      try {
        if (document.status !== 'COMPLETED') {
          await request('POST', `/pyq/documents/${encodeURIComponent(document.id)}/process`);
        }
        const status = await request('GET', `/documents/${encodeURIComponent(document.id)}`);
        paper.processingStatus = status.status;
        if (status.status !== 'COMPLETED') throw new Error(`Document status is ${status.status}`);
        const content = await request('GET', `/documents/${encodeURIComponent(document.id)}/content`);
        paper.pageCount = content.contentJson?.pageCount ?? content.pageCount ?? status.pageCount;
        paper.recordedExtractionCount = content.contentJson?.extractedQuestionCount ?? null;
        paper.rejectedQuestionCount = content.contentJson?.rejectedQuestionCount ?? 0;
        paper.pagesNeedingReview = content.contentJson?.pagesNeedingReview ?? [];
        paper.uploadStatus = paper.uploadStatus === 'UPLOADED' ? 'UPLOADED' : paper.uploadStatus;
        try {
          await inspectQuestions(report, paper, filePath);
          paper.validationStatus = paper.errors.length ? 'COMPLETED_WITH_WARNINGS' : 'COMPLETED';
        } catch (error) {
          paper.validationStatus = 'FAILED';
          paper.errors.push(`Validation: ${error.message}`);
          report.errors.push(`${paper.label} validation: ${error.message}`);
        }
      } catch (error) {
        paper.processingStatus = 'FAILED';
        paper.validationStatus = 'BLOCKED';
        paper.errors.push(error.message);
        report.errors.push(`${paper.label} processing/inspection: ${error.message}`);
      }
    }

    const usableQuestions = report.papers.flatMap(paper => paper.questions);
    try { await runApiTests(report, usableQuestions); }
    catch (error) { report.errors.push(`API test workflow stopped: ${error.message}`); }
  } catch (error) {
    report.errors.push(error.message);
  } finally {
    await fs.mkdir(path.dirname(reportPath), { recursive: true });
    await fs.writeFile(reportPath, markdown(report), 'utf8');
    console.log(`Report written to reports/${path.basename(reportPath)}.`);
    console.log(`Dedicated session: ${sessionId}`);
    console.log(`Paper statuses: ${report.papers.map(paper => `${paper.label}=${paper.processingStatus}`).join('; ')}`);
    await prisma.$disconnect();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
