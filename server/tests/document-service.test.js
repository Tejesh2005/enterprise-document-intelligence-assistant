import { describe, expect, it, vi } from "vitest";
import { DocumentService } from "../src/services/document-service.js";

describe("DocumentService", () => {
  it("attaches complete citation metadata to every indexed chunk", async () => {
    const repository = { create: vi.fn(async (value) => value) };
    const embeddingService = {
      embed: vi.fn(async (texts) => texts.map(() => [0.1, 0.2, 0.3])),
    };
    const vectorStore = {
      addChunks: vi.fn().mockResolvedValue(undefined),
      deleteDocument: vi.fn().mockResolvedValue(undefined),
    };
    const parser = vi.fn().mockResolvedValue([
      { pageNumber: 3, text: "A concise but useful enterprise policy passage." },
    ]);
    const service = new DocumentService({
      repository,
      embeddingService,
      vectorStore,
      parser,
    });

    const result = await service.create({
      originalname: "policy.txt",
      mimetype: "text/plain",
      size: 46,
      buffer: Buffer.from("content"),
    });

    const [chunks] = vectorStore.addChunks.mock.calls[0];
    expect(chunks).toHaveLength(1);
    expect(chunks[0].metadata).toMatchObject({
      documentId: result.id,
      filename: "policy.txt",
      pageNumber: 3,
      chunkId: `${result.id}:0`,
      chunkPosition: 0,
    });
  });
});
