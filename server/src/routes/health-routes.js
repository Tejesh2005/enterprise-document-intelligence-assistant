import { Router } from "express";
import { successResponse } from "../shared/api-response.js";

export const healthRouter = Router();

healthRouter.get("/", (_req, res) => {
  res.json(
    successResponse({
      status: "ok",
      service: "enterprise-document-intelligence-api",
      timestamp: new Date().toISOString(),
    }, { requestId: res.locals.requestId }),
  );
});
