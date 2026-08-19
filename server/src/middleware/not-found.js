import { NotFoundError } from "../shared/errors.js";

/** @type {import("express").RequestHandler} */
export function notFound(req, _res, next) {
  return next(new NotFoundError(`Route ${req.method} ${req.originalUrl} was not found`));
}
