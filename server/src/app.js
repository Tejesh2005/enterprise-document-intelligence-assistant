import express from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { env } from "./config/env.js";
import { requestId } from "./middleware/request-id.js";
import { notFound } from "./middleware/not-found.js";
import { errorHandler } from "./middleware/error-handler.js";
import { healthRouter } from "./routes/health-routes.js";
import { createDocumentRouter } from "./routes/document-routes.js";
import { createChatRouter } from "./routes/chat-routes.js";
import { DocumentRepository } from "./repositories/document-repository.js";
import { EmbeddingService } from "./services/embedding-service.js";
import { VectorStoreService } from "./services/vector-store-service.js";
import { RetrievalService } from "./services/retrieval-service.js";
import { AnswerGenerationService } from "./services/answer-generation-service.js";
import { DocumentService } from "./services/document-service.js";
import { ChatService } from "./services/chat-service.js";
import { DocumentController } from "./controllers/document-controller.js";
import { ChatController } from "./controllers/chat-controller.js";

/**
 * @param {{documentService?: DocumentService, chatService?: ChatService}} [overrides]
 */
export function createApp(overrides = {}) {
  const app = express();
  if (env.TRUST_PROXY) app.set("trust proxy", 1);

  const repository = new DocumentRepository(env.DOCUMENT_STORE_PATH);
  const embeddingService = new EmbeddingService();
  const vectorStore = new VectorStoreService();
  const retrievalService = new RetrievalService({ embeddingService, vectorStore });
  const documentService =
    overrides.documentService ??
    new DocumentService({ repository, embeddingService, vectorStore });
  const chatService =
    overrides.chatService ??
    new ChatService({
      retrievalService,
      answerService: new AnswerGenerationService(),
    });

  app.disable("x-powered-by");
  app.use(helmet());
  app.use(
    cors({
      origin: env.CLIENT_ORIGIN,
      methods: ["GET", "POST", "DELETE"],
    }),
  );
  app.use(requestId);
  app.use(express.json({ limit: "100kb" }));
  app.use(
    "/api",
    rateLimit({
      windowMs: env.RATE_LIMIT_WINDOW_MS,
      limit: env.RATE_LIMIT_MAX,
      standardHeaders: "draft-8",
      legacyHeaders: false,
      skip: (req) => req.path === "/health",
      handler: (_req, res) => {
        res.status(429).json({
          success: false,
          error: { code: "RATE_LIMITED", message: "Too many requests; try again later" },
          meta: { requestId: res.locals.requestId },
        });
      },
    }),
  );

  app.use("/api/health", healthRouter);
  app.use("/api/documents", createDocumentRouter(new DocumentController(documentService)));
  app.use("/api/chat", createChatRouter(new ChatController(chatService)));
  app.use(notFound);
  app.use(errorHandler);

  return app;
}
