import { z } from 'zod';
import { getContentCategory } from './academic-catalog.js';

const optionSchema = z.object({
  value: z.string().trim().min(1).max(40).optional(),
  label: z.string().trim().min(1).max(40).optional(),
  text: z.string().max(20_000).optional()
}).passthrough().refine(option => option.value || option.label, {
  message: 'Each option needs a value or label'
});

const questionSchema = z.object({
  id: z.number().int().positive().optional(),
  number: z.number().int().positive().optional(),
  questionNumber: z.number().int().positive().optional(),
  question: z.string().trim().min(1).max(40_000).optional(),
  questionText: z.string().trim().min(1).max(40_000).optional(),
  type: z.enum(['MCQ', 'MSQ', 'NAT', 'SUBJECTIVE', 'UNKNOWN', 'single_choice', 'single_select', 'multiple_choice', 'multi_select', 'numerical']).optional(),
  questionType: z.enum(['MCQ', 'MSQ', 'NAT', 'SUBJECTIVE', 'UNKNOWN', 'single_choice', 'single_select', 'multiple_choice', 'multi_select', 'numerical']).optional(),
  marks: z.number().positive().optional(),
  options: z.union([z.record(z.string(), z.string()), z.array(optionSchema)]).optional(),
  correct_answer: z.unknown().optional(),
  correct_answers: z.array(z.unknown()).optional(),
  answer: z.unknown().optional(),
  explanation: z.string().max(40_000).optional(),
  source_page: z.number().int().positive().optional(),
  pageNumber: z.number().int().positive().optional()
}).passthrough().refine(question => question.question || question.questionText, {
  message: 'Each question needs question or questionText'
}).refine(question => question.id || question.number || question.questionNumber, {
  message: 'Each question needs a positive id, number, or questionNumber'
}).refine(question => question.type || question.questionType, {
  message: 'Each question needs a type or questionType'
});

const notesPageSchema = z.object({
  pageNumber: z.number().int().positive(),
  text: z.string().trim().min(1).max(100_000)
}).passthrough();

const notesSectionSchema = z.object({
  title: z.string().trim().min(1).max(500).optional(),
  content: z.string().trim().min(1).max(100_000).optional(),
  text: z.string().trim().min(1).max(100_000).optional()
}).passthrough().refine(section => section.content || section.text, {
  message: 'Each notes section needs content or text'
});

const notesSchema = z.object({
  schemaVersion: z.string().optional(),
  weekNumber: z.number().int().positive().optional(),
  metadata: z.object({ weekNumber: z.number().int().positive().optional() }).passthrough().optional(),
  pages: z.array(notesPageSchema).min(1).max(500).optional(),
  sections: z.array(notesSectionSchema).min(1).max(500).optional(),
  content: z.string().trim().min(1).max(2_000_000).optional()
}).passthrough().refine(value => value.pages?.length || value.sections?.length || value.content, {
  message: 'Notes JSON needs pages, sections, or a non-empty content string'
});

const questionsSchema = z.object({
  questions: z.array(questionSchema).min(1).max(500),
  total_questions: z.number().int().positive().optional(),
  metadata: z.object({ questions: z.number().int().positive().optional() }).passthrough().optional()
}).passthrough().refine(value => {
  const expected = value.total_questions ?? value.metadata?.questions;
  return expected === undefined || expected === value.questions.length;
}, {
  message: 'Declared question count does not match the questions array',
  path: ['questions']
});

function categoryRequiresQuestions(category) {
  return category !== 'NOTES';
}

export function validateAdminContent(categoryCode, content) {
  const category = getContentCategory(categoryCode);
  if (!category) {
    return { valid: false, errors: [{ path: 'contentCategory', message: 'Select a supported content category' }], warnings: [], recordCount: 0 };
  }

  const schema = categoryRequiresQuestions(categoryCode) ? questionsSchema : notesSchema;
  const parsed = schema.safeParse(content);
  if (!parsed.success) {
    return {
      valid: false,
      errors: parsed.error.issues.map(issue => ({
        path: issue.path.length ? issue.path.join('.') : 'content',
        message: issue.message
      })),
      warnings: [],
      recordCount: 0
    };
  }

  if (!categoryRequiresQuestions(categoryCode)) {
    const recordCount = content.pages?.length || content.sections?.length || 1;
    return { valid: true, errors: [], warnings: [], recordCount };
  }

  const warnings = [];
  const seen = new Set();
  for (const [index, question] of content.questions.entries()) {
    const number = question.id ?? question.number ?? question.questionNumber;
    if (seen.has(number)) warnings.push({ path: `questions.${index}`, message: `Question number ${number} is repeated` });
    seen.add(number);
    if (question.source_image_content || question.options_image_content) {
      warnings.push({ path: `questions.${index}`, message: 'Question references image-only content; it will be marked for manual review and will not be auto-graded' });
    }
    const options = Array.isArray(question.options)
      ? question.options
      : question.options && typeof question.options === 'object'
        ? Object.entries(question.options).map(([value, text]) => ({ value, text }))
        : [];
    const type = String(question.type ?? question.questionType ?? '').toUpperCase();
    if (['MCQ', 'MSQ', 'SINGLE_CHOICE', 'SINGLE_SELECT', 'MULTIPLE_CHOICE', 'MULTI_SELECT'].includes(type)) {
      const missingOptions = options.filter(option => !String(option.text ?? '').trim());
      if (options.length < 2 || missingOptions.length) {
        warnings.push({ path: `questions.${index}.options`, message: 'Choices are incomplete; the question will require manual review' });
      }
    }
    const hasAnswer = question.correct_answer !== undefined
      || question.correct_answers !== undefined
      || question.answer !== undefined;
    if (!hasAnswer) warnings.push({ path: `questions.${index}`, message: 'No answer key supplied; the question will be unverified' });
  }

  return { valid: true, errors: [], warnings, recordCount: content.questions.length };
}

export function normalizeAdminMetadata(metadata) {
  const schema = z.object({
    program: z.string().trim().min(1).max(30),
    academicLevel: z.string().trim().min(1).max(80),
    subjectCode: z.string().trim().min(1).max(50),
    contentCategory: z.string().trim().min(1).max(40),
    originalFilename: z.string().trim().max(255).optional(),
    weekNumber: z.number().int().positive().optional()
  });
  return schema.safeParse(metadata);
}