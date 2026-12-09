export function chunkPages(pages, { size = 1200, overlap: requestedOverlap = 180 } = {}) {
  const chunks = [];
  const overlap = Math.min(requestedOverlap, Math.max(0, size - 1));
  for (const page of pages) {
    const text = page.text?.trim();
    if (!text) continue;
    let start = 0;
    while (start < text.length) {
      let end = Math.min(start + size, text.length);
      if (end < text.length) {
        const boundary = text.lastIndexOf(' ', end);
        if (boundary > start + size * 0.6) end = boundary;
      }
      const content = text.slice(start, end).trim();
      if (content) chunks.push({
        content,
        pageStart: page.pageNumber,
        pageEnd: page.pageNumber,
        chunkIndex: chunks.length
      });
      if (end >= text.length) break;
      start = Math.max(start + 1, end - overlap);
    }
  }
  return chunks;
}
