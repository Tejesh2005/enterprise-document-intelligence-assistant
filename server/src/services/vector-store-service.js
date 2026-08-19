import fs from "node:fs/promises";
import path from "node:path";
import { env } from "../config/env.js";

/**
 * @param {number[]} left
 * @param {number[]} right
 */
function cosineSimilarity(left, right) {
  if (left.length !== right.length || left.length === 0) return -1;

  let dotProduct = 0;
  let leftMagnitude = 0;
  let rightMagnitude = 0;
  for (let index = 0; index < left.length; index += 1) {
    dotProduct += left[index] * right[index];
    leftMagnitude += left[index] ** 2;
    rightMagnitude += right[index] ** 2;
  }

  const denominator = Math.sqrt(leftMagnitude) * Math.sqrt(rightMagnitude);
  return denominator === 0 ? -1 : dotProduct / denominator;
}

export class VectorStoreService {
  /** @param {{filePath?: string}} [options] */
  constructor(options = {}) {
    this.filePath = options.filePath ?? env.VECTOR_STORE_PATH;
  }

  async initialize() {
    await fs.mkdir(path.dirname(this.filePath), { recursive: true });
    try {
      await fs.access(this.filePath);
    } catch {
      await fs.writeFile(this.filePath, "[]\n", "utf8");
    }
  }

  /**
   * @returns {Promise<Array<{id: string, text: string, embedding: number[], metadata: Record<string, string | number | boolean>}>>}
   */
  async read() {
    await this.initialize();
    const content = await fs.readFile(this.filePath, "utf8");
    return JSON.parse(content);
  }

  /** @param {Awaited<ReturnType<VectorStoreService["read"]>>} records */
  async write(records) {
    await this.initialize();
    const temporaryPath = `${this.filePath}.tmp`;
    await fs.writeFile(temporaryPath, `${JSON.stringify(records)}\n`, "utf8");
    await fs.rename(temporaryPath, this.filePath);
  }

  /**
   * @param {Array<{id: string, text: string, embedding: number[], metadata: Record<string, string | number | boolean>}>} chunks
   */
  async addChunks(chunks) {
    const records = await this.read();
    const incomingIds = new Set(chunks.map((chunk) => chunk.id));
    const retained = records.filter((record) => !incomingIds.has(record.id));
    await this.write([...retained, ...chunks]);
  }

  /** @param {string} documentId */
  async deleteDocument(documentId) {
    const records = await this.read();
    await this.write(
      records.filter((record) => record.metadata.documentId !== documentId),
    );
  }

  /**
   * @param {number[]} queryEmbedding
   * @param {{topK: number, documentIds?: string[]}} options
   * @returns {Promise<Array<{id: string, text: string, metadata: Record<string, unknown>, distance: number}>>}
   */
  async query(queryEmbedding, { topK, documentIds }) {
    const selectedDocuments = documentIds ? new Set(documentIds) : null;
    const records = await this.read();

    return records
      .filter(
        (record) =>
          !selectedDocuments ||
          selectedDocuments.has(String(record.metadata.documentId)),
      )
      .map((record) => ({
        id: record.id,
        text: record.text,
        metadata: record.metadata,
        distance: 1 - cosineSimilarity(queryEmbedding, record.embedding),
      }))
      .sort((left, right) => left.distance - right.distance)
      .slice(0, topK);
  }
}

export { cosineSimilarity };
