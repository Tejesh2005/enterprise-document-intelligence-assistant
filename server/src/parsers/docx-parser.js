import mammoth from "mammoth";
import { cleanText } from "../shared/text.js";
import { ValidationError } from "../shared/errors.js";

/**
 * DOCX files do not store stable rendered page boundaries; MVP citations use page 1.
 * @param {Buffer} buffer
 */
export async function parseDocx(buffer) {
  try {
    const result = await mammoth.extractRawText({ buffer });
    const text = cleanText(result.value);
    return text ? [{ pageNumber: 1, text }] : [];
  } catch (error) {
    throw new ValidationError("The DOCX file could not be parsed.", {
      reason: error instanceof Error ? error.message : "Unknown DOCX parsing error",
    });
  }
}
