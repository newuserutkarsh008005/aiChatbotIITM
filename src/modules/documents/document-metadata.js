import { z } from 'zod';

const optionalText = z.preprocess(value => value === '' || value == null ? undefined : value,
  z.string().trim().min(1).max(200).optional());
const optionalPositiveNumber = z.preprocess(value => value === '' || value == null ? undefined : Number(value),
  z.number().finite().positive().optional());
const optionalPositiveInteger = z.preprocess(value => value === '' || value == null ? undefined : Number(value),
  z.number().int().positive().optional());

export const uploadMetadataSchema = z.object({
  courseCode: z.string().trim().min(1).max(50),
  courseName: z.string().trim().min(1).max(200),
  documentType: z.preprocess(value => value == null || value === '' ? 'NOTES' : String(value).toUpperCase(),
    z.enum(['NOTES', 'PYQ', 'QUIZ', 'END_TERM'])),
  weekNumber: optionalPositiveInteger,
  examType: optionalText,
  examDate: z.preprocess(value => value === '' || value == null ? undefined : value,
    z.coerce.date().optional()),
  totalMarks: optionalPositiveNumber,
  durationMinutes: optionalPositiveInteger,
  title: optionalText
}).superRefine((metadata, ctx) => {
  if (metadata.documentType === 'NOTES' && metadata.weekNumber == null) {
    ctx.addIssue({ code: 'custom', path: ['weekNumber'], message: 'NOTES documents require a positive integer weekNumber' });
  }
});
