import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { VectorStoreService } from "../src/services/vector-store-service.js";

describe("VectorStoreService", () => {
  const temporaryDirectories = [];

  afterEach(async () => {
    await Promise.all(
      temporaryDirectories.splice(0).map((directory) =>
        fs.rm(directory, { recursive: true, force: true }),
      ),
    );
  });

  it("persists, searches, filters, and deletes vector records", async () => {
    const directory = await fs.mkdtemp(path.join(os.tmpdir(), "edia-vectors-"));
    temporaryDirectories.push(directory);
    const service = new VectorStoreService({
      filePath: path.join(directory, "vectors.json"),
    });

    await service.addChunks([
      {
        id: "alpha:0",
        text: "Alpha policy",
        embedding: [1, 0],
        metadata: { documentId: "alpha", filename: "alpha.txt" },
      },
      {
        id: "beta:0",
        text: "Beta policy",
        embedding: [0, 1],
        metadata: { documentId: "beta", filename: "beta.txt" },
      },
    ]);

    const allResults = await service.query([0.9, 0.1], { topK: 2 });
    expect(allResults.map((result) => result.id)).toEqual(["alpha:0", "beta:0"]);

    const filtered = await service.query([0.9, 0.1], {
      topK: 2,
      documentIds: ["beta"],
    });
    expect(filtered.map((result) => result.id)).toEqual(["beta:0"]);

    await service.deleteDocument("alpha");
    expect(await service.query([1, 0], { topK: 2 })).toHaveLength(1);
  });
});
