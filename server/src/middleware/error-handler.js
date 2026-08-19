import multer from "multer";
import { ZodError } from "zod";
import { AppError } from "../shared/errors.js";

/** @type {import("express").ErrorRequestHandler} */
export function errorHandler(error, _req, res, _next) {
  let normalized = error;

  if (error instanceof ZodError) {
    normalized = new AppError("Request validation failed", {
      statusCode: 400,
      code: "VALIDATION_ERROR",
      details: error.flatten(),
    });
  } else if (error instanceof multer.MulterError) {
    normalized = new AppError(
      error.code === "LIMIT_FILE_SIZE" ? "Uploaded file exceeds the size limit" : error.message,
      { statusCode: 400, code: error.code },
    );
  }

  const isOperational = normalized instanceof AppError;
  const statusCode = isOperational ? normalized.statusCode : 500;
  const code = isOperational ? normalized.code : "INTERNAL_ERROR";
  const message = isOperational ? normalized.message : "An unexpected error occurred";

  if (process.env.NODE_ENV !== "test") {
    if (!isOperational) {
      console.error(normalized);
    } else if (normalized.cause instanceof Error) {
      console.error({
        code,
        message: normalized.message,
        cause: normalized.cause.message,
      });
    }
  }

  return res.status(statusCode).json({
    success: false,
    error: {
      code,
      message,
      ...(isOperational && normalized.details !== undefined
        ? { details: normalized.details }
        : {}),
    },
    meta: { requestId: res.locals.requestId },
  });
}
