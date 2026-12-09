import test from 'node:test';
import assert from 'node:assert/strict';
import { academicCatalog, getCatalogSubject } from '../src/modules/admin/academic-catalog.js';
import { isValidAdminKey } from '../src/middleware/admin-key.js';
import { normalizeAdminMetadata, validateAdminContent } from '../src/modules/admin/content-validation.js';

const completeQuiz = {
  questions: [{
    id: 1,
    question: 'Choose the correct answer.',
    type: 'single_select',
    options: [
      { value: 'A', text: 'Alpha' },
      { value: 'B', text: 'Beta' },
      { value: 'C', text: 'Gamma' },
      { value: 'D', text: 'Delta' }
    ],
    correct_answers: ['A']
  }]
};

test('DS catalog exposes the configured levels and MAD 1 subject', () => {
  const ds = academicCatalog.programs.find(program => program.code === 'DS');
  assert.ok(ds);
  assert.deepEqual(ds.levels.map(level => level.code), ['FOUNDATION', 'DIPLOMA_PROGRAMMING', 'DIPLOMA_DATA_SCIENCE', 'DEGREE']);
  assert.equal(getCatalogSubject('DS', 'DIPLOMA_PROGRAMMING', 'BSCS2003').subject.name, 'MAD 1');
  assert.equal(getCatalogSubject('DS', 'FOUNDATION', 'BSCS2003'), null);
});

test('admin metadata rejects a subject outside its selected academic level', () => {
  const result = normalizeAdminMetadata({
    program: 'DS', academicLevel: 'FOUNDATION', subjectCode: 'BSCS2003', contentCategory: 'QUIZ_1'
  });
  assert.equal(result.success, true);
  assert.equal(getCatalogSubject(result.data.program, result.data.academicLevel, result.data.subjectCode), null);
});

test('question category validates assessment JSON and counts questions', () => {
  const result = validateAdminContent('QUIZ_1', completeQuiz);
  assert.equal(result.valid, true);
  assert.equal(result.recordCount, 1);
  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.warnings, []);
});

test('image-only context and incomplete options produce review warnings, not silent inference', () => {
  const result = validateAdminContent('QUIZ_2', {
    questions: [{
      number: 4,
      question: 'Read the image and choose an option.',
      source_image_content: 'Code is embedded in an image.',
      type: 'single_select',
      options: [{ value: 'D', text: 'The only recovered choice' }],
      correct_answers: ['C']
    }]
  });
  assert.equal(result.valid, true);
  assert.equal(result.recordCount, 1);
  assert.ok(result.warnings.some(warning => warning.message.includes('image-only')));
  assert.ok(result.warnings.some(warning => warning.message.includes('incomplete')));
});

test('Notes validation uses page content rather than question schema', () => {
  const valid = validateAdminContent('NOTES', {
    schemaVersion: '1.0',
    pages: [{ pageNumber: 1, text: 'Notes page text.' }]
  });
  const invalid = validateAdminContent('NOTES', { questions: completeQuiz.questions });
  assert.equal(valid.valid, true);
  assert.equal(valid.recordCount, 1);
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.some(error => error.message.includes('Notes JSON')));
});

test('question count mismatch is rejected with a field-specific error', () => {
  const result = validateAdminContent('END_TERM', { total_questions: 2, questions: completeQuiz.questions });
  assert.equal(result.valid, false);
  assert.ok(result.errors.some(error => error.path === 'questions'));
});

test('admin key comparison accepts only the exact configured key', () => {
  assert.equal(isValidAdminKey('secret-admin-key', 'secret-admin-key'), true);
  assert.equal(isValidAdminKey('secret-admin-key ', 'secret-admin-key'), false);
  assert.equal(isValidAdminKey('wrong', 'secret-admin-key'), false);
  assert.equal(isValidAdminKey('secret-admin-key', ''), false);
});
