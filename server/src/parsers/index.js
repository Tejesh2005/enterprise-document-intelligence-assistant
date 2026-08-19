import path from "node:path";
import { parsePdf } from "./pdf-parser.js";
import { parseDocx } from "./docx-parser.js";
import { parseTxt } from "./txt-parser.js";
import { ValidationError } from "../shared/errors.js";

/**
 * @param {{originalname: string, buffer: Buffer}} file
 */
export async function parseDocument(file) {
  const extension = path.extname(file.originalname).toLowerCase();

  if (extension === ".pdf") return parsePdf(file.buffer);
  if (extension === ".docx") return parseDocx(file.buffer);
  if (extension === ".txt") return parseTxt(file.buffer);

  throw new ValidationError(`No parser is available for ${extension || "this file type"}`);
}
