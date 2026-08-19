/**
 * Find a natural cut near the target end, preferring paragraph and sentence boundaries.
 * @param {string} text
 * @param {number} start
 * @param {number} targetEnd
 */
function naturalBoundary(text, start, targetEnd) {
  if (targetEnd >= text.length) return text.length;
  const minimum = start + Math.floor((targetEnd - start) * 0.6);
  const window = text.slice(minimum, targetEnd);
  const boundaries = ["\n\n", ". ", "! ", "? ", "\n"];
  let best = -1;

  for (const boundary of boundaries) {
    const index = window.lastIndexOf(boundary);
    if (index >= 0) best = Math.max(best, minimum + index + boundary.length);
  }

  return best > start ? best : targetEnd;
}

/**
 * Character-based recursive boundary chunking. Chunks never cross page boundaries,
 * preserving precise citations while retaining configurable overlap.
 * @param {Array<{pageNumber: number, text: string}>} pages
 * @param {{chunkSize: number, overlap: number}} options
 * @returns {Array<{text: string, pageNumber: number, position: number}>}
 */
export function chunkDocument(pages, { chunkSize, overlap }) {
  if (overlap >= chunkSize) throw new Error("Chunk overlap must be smaller than chunk size");

  const chunks = [];
  let position = 0;

  for (const page of pages) {
    let start = 0;
    while (start < page.text.length) {
      const end = naturalBoundary(page.text, start, start + chunkSize);
      const text = page.text.slice(start, end).trim();

      if (text) {
        chunks.push({ text, pageNumber: page.pageNumber, position });
        position += 1;
      }

      if (end >= page.text.length) break;
      start = Math.max(start + 1, end - overlap);
      while (start < end && /\s/.test(page.text[start])) start += 1;
    }
  }

  return chunks;
}
