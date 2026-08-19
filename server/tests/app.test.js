import { beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";

const document = {
  id: "123e4567-e89b-42d3-a456-426614174000",
  filename: "handbook.txt",
  mimeType: "text/plain",
  sizeBytes: 42,
  pageCount: 1,
  chunkCount: 1,
  status: "ready",
  createdAt: "2026-01-01T00:00:00.000Z",
};

describe("API", () => {
  let documentService;
  let chatService;
  let app;

  beforeEach(() => {
    documentService = {
      create: vi.fn().mockResolvedValue(document),
      list: vi.fn().mockResolvedValue([document]),
      get: vi.fn().mockResolvedValue(document),
      delete: vi.fn().mockResolvedValue(undefined),
    };
    chatService = {
      ask: vi.fn().mockResolvedValue({
        answer: "Grounded answer [1].",
        citations: [],
        retrievalScores: [],
        processingTimeMs: 12,
        enoughRelevantContext: true,
      }),
    };
    app = createApp({ documentService, chatService });
  });

  it("reports health", async () => {
    const response = await request(app).get("/api/health").expect(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.status).toBe("ok");
  });

  it("lists documents with a consistent envelope", async () => {
    const response = await request(app).get("/api/documents").expect(200);
    expect(response.body).toMatchObject({ success: true, data: [document] });
    expect(response.body.meta.requestId).toBeTypeOf("string");
  });

  it("validates chat requests", async () => {
    const response = await request(app)
      .post("/api/chat")
      .send({ question: "x" })
      .expect(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(chatService.ask).not.toHaveBeenCalled();
  });

  it("passes valid chat input to the service", async () => {
    const response = await request(app)
      .post("/api/chat")
      .send({ question: "What is the policy?" })
      .expect(200);
    expect(response.body.data.answer).toContain("Grounded");
  });

  it("accepts a valid text document", async () => {
    const response = await request(app)
      .post("/api/documents")
      .attach("file", Buffer.from("Useful policy text"), {
        filename: "handbook.txt",
        contentType: "text/plain",
      })
      .expect(201);
    expect(response.body.data.filename).toBe("handbook.txt");
    expect(documentService.create).toHaveBeenCalledOnce();
  });

  it("rejects an unsupported upload", async () => {
    const response = await request(app)
      .post("/api/documents")
      .attach("file", Buffer.from("binary"), {
        filename: "program.exe",
        contentType: "application/octet-stream",
      })
      .expect(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });
});
