import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { extractPdfPages } from '../src/rag/extractors/pdf.extractor.js';
import { normalizeSourceText } from '../src/modules/pyq/question-extraction.service.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const apiBase = (process.env.API_BASE_URL || `http://localhost:${process.env.PORT || 5000}/api/v1`).replace(/\/$/, '');
const documents = [
  { id: 'cmxf3iu770000suo1eqogcxjt', name: 'MAD-1 Quiz 1', file: 'MAD-1-Quiz-1-19-Jul-2026-Set-1-2-Quiz-Space.pdf' },
  { id: 'cmxf3ktgo000psuo1ubyhjgn8', name: 'MAD-1 Quiz 2', file: 'MAD-1-Quiz-2-16-Aug-2026-Quiz-Space.pdf' },
  { id: 'cmxf3li5z001csuo1i7qqcd20', name: 'MAD-1 End-Term', file: 'MAD-1-End-Term-10-May-2026-Quiz-Space.pdf' }
];

function sourceIncludes(source, value) {
  const normalized = normalizeSourceText(value).toLocaleLowerCase();
  return normalized.length > 0 && normalizeSourceText(source).toLocaleLowerCase().includes(normalized);
}

function answerParts(answer) {
  if (answer == null) return [];
  if (Array.isArray(answer)) return answer.flatMap(answerParts);
  if (typeof answer === 'object') return Object.entries(answer)
    .filter(([key]) => !['tolerance', 'partialMarks'].includes(key))
    .flatMap(([, value]) => answerParts(value));
  return [String(answer)];
}

function incompleteStem(question, pageText) {
  const lower = question.toLocaleLowerCase();
  const referencesMissingContext = /following\s+(?:python|flask|html|css|sql|jinja|code|program|figure|diagram)|above\s+(?:code|data|figure|diagram)|below\s+(?:code|figure|diagram)|given\s+(?:code|figure|diagram|table)/i.test(lower);
  if (!referencesMissingContext) return false;
  const hasCodeOrDetail = /(?:def\s+\w+|class\s+\w+|<\w+|\{\s*['"]|select\s+.+\s+from\s+|figure|diagram|table|statement\s+\d)/i.test(pageText);
  return !hasCodeOrDetail;
}

function markdown(data) {
  const out = [
    '# MAD1 Question Extraction Manual Review', '',
    `Generated: ${new Date().toISOString()}`, '',
    `Read-only API source: ${apiBase}`, '',
    '## Paper Summary', '',
    '| Paper | Status | Persisted rows | Review flag | Text/page mismatch | Choice option issues | Number collisions | Official answer not visible on cited page |',
    '|---|---|---:|---:|---:|---:|---:|---:|'
  ];
  for (const paper of data.papers) {
    out.push(`| ${paper.name} | ${paper.status} | ${paper.questions.length} | ${paper.questions.filter(q => q.needsReview).length} | ${paper.questions.filter(q => q.issues.includes('question text does not match cited page')).length} | ${paper.questions.filter(q => q.issues.some(issue => issue.startsWith('missing/blank option'))).length} | ${paper.questions.filter(q => q.duplicateNumber).length} | ${paper.questions.filter(q => q.issues.includes('official answer is not visible on cited page')).length} |`);
  }
  out.push('', '## Questions Requiring Attention', '');
  for (const paper of data.papers) {
    out.push(`### ${paper.name}`, '');
    const flagged = paper.questions.filter(question => question.issues.length);
    if (!flagged.length) {
      out.push('No issues detected by the automated source checks.', '');
      continue;
    }
    for (const question of flagged) {
      out.push(`#### Record ${question.id} | printed ${question.sourceQuestionNumber || 'unknown'} | record number ${question.questionNumber} | page ${question.pageNumber ?? 'unknown'}`);
      out.push(`- Type/marks: ${question.questionType} / ${question.marks ?? 'unknown'}`);
      out.push(`- Review flag: ${question.needsReview}; answer provenance: ${question.answerSource}`);
      out.push(`- Issues: ${question.issues.join('; ')}`);
      out.push(`- Question text: ${question.questionText}`);
      out.push(`- Options: ${JSON.stringify(question.options)}`);
      if (question.answerSource === 'OFFICIAL') {
        out.push(`- Official answer: ${JSON.stringify(question.officialAnswer)}; values visible on cited page: ${question.officialAnswerOnPage}`);
      } else if (question.answerSource === 'AI_GENERATED') {
        out.push(`- AI suggestion (not official): ${JSON.stringify(question.aiSuggestedAnswer)}`);
      }
      out.push('');
    }
  }
  out.push('## Automated Check Limits', '',
    '- Exact text comparison uses whitespace-normalized selectable text, not image OCR.',
    '- Code/diagram references are flagged when the cited selectable page has no recognizable accompanying artifact; manual PDF inspection remains authoritative.',
    '- Repeated printed numbers may be legitimate subparts. A collision is listed, not automatically treated as an extraction duplicate.',
    '- No question, option, answer, or expected question count is inferred by this audit.', '');
  return out.join('\n');
}

async function main() {
  const papers = [];
  for (const paper of documents) {
    const documentResponse = await fetch(`${apiBase}/documents/${encodeURIComponent(paper.id)}`);
    const documentPayload = await documentResponse.json();
    if (!documentResponse.ok || !documentPayload.success) throw new Error(`Could not read document ${paper.id}`);
    const document = documentPayload.data;
    const { pages } = await extractPdfPages(path.join(root, 'test-papers', paper.file));
    const pageMap = new Map(pages.map(page => [page.pageNumber, page.text]));
    const questionsResponse = await fetch(`${apiBase}/pyq/questions?courseCode=BSCCS2003&documentId=${encodeURIComponent(paper.id)}&limit=100`);
    const questionsPayload = await questionsResponse.json();
    if (!questionsResponse.ok || !questionsPayload.success) throw new Error(`Could not read questions for ${paper.id}`);
    const questions = questionsPayload.data.questions;
    const numberCounts = new Map();
    for (const question of questions) numberCounts.set(question.questionNumber, (numberCounts.get(question.questionNumber) || 0) + 1);
    const records = questions.map(question => {
      const pageText = pageMap.get(question.pageNumber) || '';
      const issues = [];
      if (!question.questionText?.trim()) issues.push('empty question text');
      if (!sourceIncludes(pageText, question.questionText)) issues.push('question text does not match cited page');
      if (incompleteStem(question.questionText, pageText)) issues.push('question references missing code/figure/data; inspect full source context');
      const options = Array.isArray(question.options) ? question.options : [];
      if (['MCQ', 'MSQ'].includes(question.questionType)) {
        if (options.length < 2) issues.push('fewer than two extracted options');
        for (const option of options) {
          if (!option.text?.trim()) issues.push(`missing/blank option ${option.label || '(unlabeled)'}`);
          else if (!sourceIncludes(pageText, option.text)) issues.push(`option ${option.label || '(unlabeled)'} not found on cited page`);
        }
      }
      if (question.marks == null || !Number.isFinite(Number(question.marks)) || Number(question.marks) <= 0) issues.push('marks missing or invalid');
      if (numberCounts.get(question.questionNumber) > 1) issues.push('record questionNumber collision');
      const officialAnswerOnPage = question.answerSource === 'OFFICIAL'
        ? answerParts(question.officialAnswer).every(value => sourceIncludes(pageText, value))
        : null;
      if (officialAnswerOnPage === false) issues.push('official answer is not visible on cited page');
      if (question.needsReview) issues.push('needsReview=true');
      if (question.questionType === 'UNKNOWN') issues.push('question type UNKNOWN');
      if (question.answerSource === 'UNVERIFIED') issues.push('answer unverified');
      return {
        id: question.id,
        questionNumber: question.questionNumber,
        sourceQuestionNumber: question.sourceQuestionNumber,
        questionText: question.questionText,
        questionType: question.questionType,
        marks: question.marks,
        options: question.options,
        officialAnswer: question.officialAnswer,
        aiSuggestedAnswer: question.aiSuggestedAnswer,
        answerSource: question.answerSource,
        officialAnswerOnPage,
        pageNumber: question.pageNumber,
        needsReview: question.needsReview,
        duplicateNumber: numberCounts.get(question.questionNumber) > 1,
        issues: [...new Set(issues)]
      };
    });
    papers.push({ name: paper.name, documentId: paper.id, status: document?.status, recordedExtractionCount: document?.contentJson?.extractedQuestionCount, rejectedExtractionCount: document?.contentJson?.rejectedQuestionCount, questions: records });
  }
  const target = process.argv.includes('--before')
    ? 'mad1-question-review-before.md'
    : 'mad1-question-manual-review.md';
  await fs.mkdir(path.join(root, 'reports'), { recursive: true });
  await fs.writeFile(path.join(root, 'reports', target), markdown({ papers }), 'utf8');
  console.log(JSON.stringify({ report: `reports/${target}`, papers: papers.map(paper => ({ name: paper.name, status: paper.status, rowCount: paper.questions.length, reviewFlags: paper.questions.filter(q => q.needsReview).length, issueRows: paper.questions.filter(q => q.issues.length).length, blankOptionRows: paper.questions.filter(q => q.issues.some(issue => issue.startsWith('missing/blank option'))).length, numberCollisions: paper.questions.filter(q => q.duplicateNumber).length })) }));
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
