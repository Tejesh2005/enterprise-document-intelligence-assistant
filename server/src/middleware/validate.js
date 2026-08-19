/**
 * @param {import("zod").ZodType} schema
 * @returns {import("express").RequestHandler}
 */
export function validateBody(schema) {
  return (req, _res, next) => {
    req.body = schema.parse(req.body);
    next();
  };
}
