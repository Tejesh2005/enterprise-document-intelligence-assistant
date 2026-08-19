import { cleanText } from "../shared/text.js";
import { ValidationError } from "../shared/errors.js";

/**
 * Extract text page-by-page so citations retain true PDF page numbers.
 * @param {Buffer} buffer
 * @returns {Promise<Array<{pageNumber: number, text: string}>>}
 */
export async function parsePdf(buffer) {
  try {
    const { getDocument } = await import("pdfjs-dist/legacy/build/pdf.mjs");
    const pdf = await getDocument({
      data: new Uint8Array(buffer),
      useSystemFonts: true,
    }).promise;

    const pages = [];
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();
      const text = content.items
        .map((item) => ("str" in item ? item.str : ""))
        .join(" ");
      const cleaned = cleanText(text);
      if (cleaned) pages.push({ pageNumber, text: cleaned });
    }

    return pages;
  } catch (error) {
    throw new ValidationError("The PDF could not be parsed. It may be encrypted or corrupted.", {
      reason: error instanceof Error ? error.message : "Unknown PDF parsing error",
    });
  }
}
