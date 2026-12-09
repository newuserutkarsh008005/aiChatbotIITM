import { prisma } from '../../config/database.js';
import { env } from '../../config/env.js';
import { embedText } from '../../ai/providers/gemini.provider.js';
import { chunkPages } from '../../rag/chunking/chunker.js';
import { extractPdfPages } from '../../rag/extractors/pdf.extractor.js';
import { extractQuestionsFromPages } from './question-extraction.service.js';

function questionIndexPages(questions) {
  const pageText = new Map();
  for (const question of questions) {
    const options = question.options?.map(option => `${option.label}. ${option.text}`).join(' ') || '';
    const content = `Question ${question.sourceQuestionNumber || question.questionNumber}: ${question.questionText} ${options}`.trim();
    pageText.set(question.pageNumber, `${pageText.get(question.pageNumber) || ''}\n\n${content}`.trim());
  }
  return [...pageText].map(([pageNumber, text]) => ({ pageNumber, text }));
}

export async function processQuestionDocument(document) {
  await prisma.studyDocument.update({
    where: { id: document.id },
    data: { status: 'PROCESSING', errorMessage: null }
  });

  try {
    const { pageCount, pages } = await extractPdfPages(document.localPath);
    const extraction = await extractQuestionsFromPages(document, pages);
    const searchablePages = questionIndexPages(extraction.questions);
    const chunks = chunkPages(searchablePages, {
      size: env.CHUNK_SIZE_CHARS,
      overlap: env.CHUNK_OVERLAP_CHARS
    });
    const vectors = [];
    for (const chunk of chunks) vectors.push(await embedText(chunk.content));

    const result = await prisma.$transaction(async tx => {
      const savedQuestions = [];
      for (const question of extraction.questions) {
        const { sourceKey, ...data } = question;
        savedQuestions.push(await tx.question.upsert({
          where: { documentId_sourceKey: { documentId: document.id, sourceKey } },
          create: { documentId: document.id, sourceKey, ...data },
          update: { ...data, aiExplanation: null, aiSuggestedAnswer: null }
        }));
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
        documentType: document.documentType,
        pageCount,
        extractedQuestionCount: savedQuestions.length,
        rejectedQuestionCount: extraction.rejected.length,
        pagesNeedingReview: extraction.imageOrSparsePages,
        questions: savedQuestions.map(question => ({
          id: question.id,
          questionNumber: question.questionNumber,
          sourceQuestionNumber: question.sourceQuestionNumber,
          questionType: question.questionType,
          pageNumber: question.pageNumber,
          topic: question.topic,
          needsReview: question.needsReview
        }))
      };
      const updatedDocument = await tx.studyDocument.update({
        where: { id: document.id },
        data: {
          status: 'COMPLETED',
          pageCount,
          contentJson,
          chunkCount: chunks.length,
          processedAt: new Date(),
          errorMessage: extraction.imageOrSparsePages.length
            ? `Manual review needed for pages: ${extraction.imageOrSparsePages.join(', ')}`
            : null
        }
      });
      return { updatedDocument, savedQuestions };
    }, { maxWait: 10_000, timeout: 60_000 });

    return {
      documentId: document.id,
      pageCount,
      questionCount: result.savedQuestions.length,
      rejectedQuestionCount: extraction.rejected.length,
      pagesNeedingReview: extraction.imageOrSparsePages,
      chunkCount: chunks.length
    };
  } catch (error) {
    await prisma.studyDocument.update({
      where: { id: document.id },
      data: { status: 'FAILED', errorMessage: String(error.message || 'Extraction failed').slice(0, 1000) }
    });
    throw error;
  }
}
