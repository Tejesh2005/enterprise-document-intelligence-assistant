import { cleanText } from "../shared/text.js";

/** @param {Buffer} buffer */
export async function parseTxt(buffer) {
  const text = cleanText(buffer.toString("utf8"));
  return text ? [{ pageNumber: 1, text }] : [];
}
