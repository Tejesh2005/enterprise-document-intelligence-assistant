import path from "node:path";
import multer from "multer";
import { env } from "../config/env.js";
import { ValidationError } from "../shared/errors.js";

const allowedTypes = new Map([
  [".pdf", new Set(["application/pdf"])],
  [
    ".docx",
    new Set(["application/vnd.openxmlformats-officedocument.wordprocessingml.document"]),
  ],
  [".txt", new Set(["text/plain"])],
]);

export const uploadDocument = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.MAX_FILE_SIZE_BYTES, files: 1 },
  fileFilter: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    const mimeTypes = allowedTypes.get(extension);

    if (!mimeTypes || !mimeTypes.has(file.mimetype.toLowerCase())) {
      callback(
        new ValidationError(
          "Unsupported file. Upload a PDF, DOCX, or plain-text file with a matching MIME type.",
        ),
      );
      return;
    }

    callback(null, true);
  },
}).single("file");
