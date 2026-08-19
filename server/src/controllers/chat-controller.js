import { successResponse } from "../shared/api-response.js";

export class ChatController {
  /** @param {import("../services/chat-service.js").ChatService} chatService */
  constructor(chatService) {
    this.chatService = chatService;
  }

  /** @type {import("express").RequestHandler} */
  ask = async (req, res) => {
    const result = await this.chatService.ask(req.body);
    res.json(successResponse(result, { requestId: res.locals.requestId }));
  };
}
