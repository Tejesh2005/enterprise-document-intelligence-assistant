import { describe, expect, it, vi } from "vitest";
import { RetrievalService } from "../src/services/retrieval-service.js";

describe("RetrievalService", () => {
  it("converts cosine distance to similarity and filters weak matches", async () => {
    const embeddingService = { embedOne: vi.fn().mockResolvedValue([0.1, 0.2]) };
    const vectorStore = {
      query: vi.fn().mockResolvedValue([
        { id: "strong", text: "relevant", metadata: {}, distance: 0.1 },
        { id: "weak", text: "not relevant", metadata: {}, distance: 0.8 },
      ]),
    };
    const service = new RetrievalService({ embeddingService, vectorStore });

    const result = await service.retrieve("question", { threshold: 0.5, topK: 2 });

    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ id: "strong", score: 0.9 });
    expect(vectorStore.query).toHaveBeenCalledWith([0.1, 0.2], {
      topK: 2,
      documentIds: undefined,
    });
  });
});
