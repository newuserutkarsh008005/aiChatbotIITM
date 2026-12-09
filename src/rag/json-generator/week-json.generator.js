// Deterministic source-preserving JSON. It intentionally does not invent lecture titles/topics.
export function buildWeekJson({ courseCode, courseName, weekNumber, document, pages }) {
  return {
    schemaVersion: '1.0',
    course: { code: courseCode, name: courseName },
    weekNumber,
    source: {
      documentId: document.id,
      fileName: document.fileName,
      title: document.title,
      mimeType: document.mimeType
    },
    extraction: {
      method: 'pdf-text-extraction',
      pageCount: pages.length,
      generatedAt: new Date().toISOString(),
      notes: 'Text is preserved page-wise. Lecture/topic boundaries should be curated when not explicitly identifiable in the source.'
    },
    pages: pages.map(({ pageNumber, text }) => ({ pageNumber, text }))
  };
}
