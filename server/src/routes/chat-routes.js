import { Router } from "express";
import { validateBody } from "../middleware/validate.js";
import { chatSchema } from "../validation/schemas.js";
import { asyncHandler } from "../shared/async-handler.js";

/** @param {import("../controllers/chat-controller.js").ChatController} controller */
export function createChatRouter(controller) {
  const router = Router();
  router.post("/", validateBody(chatSchema), asyncHandler(controller.ask));
  return router;
}
