import { Router } from "express";
import { uploadDocument } from "../middleware/upload.js";
import { asyncHandler } from "../shared/async-handler.js";

/** @param {import("../controllers/document-controller.js").DocumentController} controller */
export function createDocumentRouter(controller) {
  const router = Router();
  router.post("/", uploadDocument, asyncHandler(controller.create));
  router.get("/", asyncHandler(controller.list));
  router.get("/:id", asyncHandler(controller.get));
  router.delete("/:id", asyncHandler(controller.delete));
  return router;
}
