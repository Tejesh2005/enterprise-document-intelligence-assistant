export class AppError extends Error {
  /**
   * @param {string} message
   * @param {{statusCode?: number, code?: string, details?: unknown, cause?: unknown}} [options]
   */
  constructor(message, options = {}) {
    super(message, { cause: options.cause });
    this.name = "AppError";
    this.statusCode = options.statusCode ?? 500;
    this.code = options.code ?? "INTERNAL_ERROR";
    this.details = options.details;
    this.isOperational = true;
  }
}

export class NotFoundError extends AppError {
  /** @param {string} message */
  constructor(message) {
    super(message, { statusCode: 404, code: "NOT_FOUND" });
  }
}

export class ValidationError extends AppError {
  /** @param {string} message @param {unknown} [details] */
  constructor(message, details) {
    super(message, { statusCode: 400, code: "VALIDATION_ERROR", details });
  }
}

export class DependencyError extends AppError {
  /** @param {string} message @param {unknown} [cause] */
  constructor(message, cause) {
    super(message, { statusCode: 503, code: "DEPENDENCY_UNAVAILABLE", cause });
  }
}
