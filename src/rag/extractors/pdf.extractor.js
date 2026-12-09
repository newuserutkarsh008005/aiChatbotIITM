import fs from 'node:fs/promises';

export async function extractPdfPages(filePath) {
  // Load PDF.js only when a PDF is actually processed. Importing the API
  // must not crash the whole serverless function during cold start.
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const data = new Uint8Array(await fs.readFile(filePath));
  const pdf = await getDocument({ data, useSystemFonts: true }).promise;
  const pages = [];
  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber);
    const textContent = await page.getTextContent();
    const text = textContent.items
      .filter(item => typeof item.str === 'string')
      .map(item => item.str)
      .join(' ')
      .replace(/\\s+/g, ' ')
      .trim();
    pages.push({ pageNumber, text });
  }
  return { pageCount: pdf.numPages, pages };
}
