import { describe, expect, it, vi } from "vitest";
import { EmbeddingService } from "../src/services/embedding-service.js";

describe("EmbeddingService", () => {
  it("batches Gemini embedding requests and preserves input order", async () => {
    const create = vi
      .fn()
      .mockResolvedValueOnce({
        data: [
          { index: 1, embedding: [0, 1] },
          { index: 0, embedding: [1, 0] },
        ],
      })
      .mockResolvedValueOnce({ data: [{ index: 0, embedding: [1, 1] }] });
    const service = new EmbeddingService({
      clientFactory: () => ({ embeddings: { create } }),
      model: "gemini-embedding-test",
      batchSize: 2,
    });

    await expect(service.embed(["first", "second", "third"])).resolves.toEqual([
      [1, 0],
      [0, 1],
      [1, 1],
    ]);
    expect(create).toHaveBeenNthCalledWith(1, {
      model: "gemini-embedding-test",
      input: ["first", "second"],
    });
    expect(create).toHaveBeenNthCalledWith(2, {
      model: "gemini-embedding-test",
      input: ["third"],
    });
  });

  it("does not call Gemini for an empty input list", async () => {
    const clientFactory = vi.fn();
    const service = new EmbeddingService({ clientFactory });

    await expect(service.embed([])).resolves.toEqual([]);
    expect(clientFactory).not.toHaveBeenCalled();
  });
});
