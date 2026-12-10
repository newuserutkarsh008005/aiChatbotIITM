import { prisma } from '../config/database.js';
import { buildWeekJson } from './json-generator/week-json.generator.js';
import { chunkPages } from './chunking/chunker.js';
import { embedText } from '../ai/providers/gemini.provider.js';
import { env } from '../config/env.js';

export async function processDocument(documentId) {
  const doc = await prisma.studyDocument.findUnique({ where: { id: documentId } });
  if (!doc) throw Object.assign(new Error('Document not found'), { status: 404 });
  if (doc.sourceFormat === 'JSON') {
    const { processJsonDocument } = await import('./json-document.service.js');
    return processJsonDocument(doc);
  }
  if (doc.documentType !== 'NOTES') {
    const { processQuestionDocument } = await import('../modules/pyq/question-document.service.js');
    return processQuestionDocument(doc);
  }
  await prisma.studyDocument.update({ where: { id: documentId }, data: { status: 'PROCESSING', processingStartedAt: new Date(), errorMessage: null } });
  try {
    const { extractPdfPages } = await import('./extractors/pdf.extractor.js');
    const { pageCount, pages } = await extractPdfPages(doc.localPath);
    const extractedChars = pages.reduce((sum, p) => sum + p.text.length, 0);
    if (extractedChars < 40) {
      throw Object.assign(new Error('Very little selectable text was found. This PDF may be scanned or handwritten; OCR is not enabled in this starter.'), { status: 422 });
    }
    const contentJson = buildWeekJson({
      courseCode: doc.courseCode, courseName: doc.courseName,
      weekNumber: doc.weekNumber, document: doc, pages
    });
    const chunks = chunkPages(pages, { size: env.CHUNK_SIZE_CHARS, overlap: env.CHUNK_OVERLAP_CHARS });
    await prisma.documentChunk.deleteMany({ where: { documentId } });
    for (const chunk of chunks) {
      const vector = await embedText(chunk.content);
      const saved = await prisma.documentChunk.create({
        data: {
          documentId, content: chunk.content, pageStart: chunk.pageStart,
          pageEnd: chunk.pageEnd, chunkIndex: chunk.chunkIndex
        }
      });
      const literal = `[${vector.join(',')}]`;
      await prisma.$executeRaw`
        UPDATE "DocumentChunk" SET embedding = ${literal}::vector WHERE id = ${saved.id}
      `;
    }
    await prisma.studyDocument.update({
      where: { id: documentId },
      data: { status: 'COMPLETED', pageCount, contentJson, chunkCount: chunks.length, processedAt: new Date() }
    });
    return { documentId, pageCount, chunkCount: chunks.length, extractedChars };
  } catch (error) {
    await prisma.studyDocument.update({
      where: { id: documentId },
      data: { status: 'FAILED', errorMessage: error.message.slice(0, 1000) }
    });
    throw error;
  }
}
