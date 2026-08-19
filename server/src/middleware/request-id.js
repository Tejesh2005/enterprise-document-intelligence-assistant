import { randomUUID } from "node:crypto";

/** @type {import("express").RequestHandler} */
export function requestId(req, res, next) {
  const id = req.get("x-request-id") || randomUUID();
  res.locals.requestId = id;
  res.setHeader("x-request-id", id);
  return next();
}
