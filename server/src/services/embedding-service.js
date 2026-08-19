import { env } from "../config/env.js";
import { getGeminiClient } from "./gemini-client.js";
import { DependencyError } from "../shared/errors.js";

export class EmbeddingService {
  /**
   * @param {{clientFactory?: typeof getGeminiClient, model?: string, batchSize?: number}} [options]
   */
  constructor(options = {}) {
    this.clientFactory = options.clientFactory ?? getGeminiClient;
    this.model = options.model ?? env.GEMINI_EMBEDDING_MODEL;
    this.batchSize = options.batchSize ?? env.GEMINI_EMBEDDING_BATCH_SIZE;
  }

  /** @param {string[]} texts */
  async embed(texts) {
    if (texts.length === 0) return [];

    try {
      const embeddings = [];
      const client = this.clientFactory();

      for (let index = 0; index < texts.length; index += this.batchSize) {
        const batch = texts.slice(index, index + this.batchSize);
        const response = await client.embeddings.create({
          model: this.model,
          input: batch,
        });
        const ordered = [...response.data].sort((left, right) => left.index - right.index);
        for (const item of ordered) embeddings.push(item.embedding);
      }

      return embeddings;
    } catch (error) {
      if (error instanceof DependencyError) throw error;
      throw new DependencyError("The embedding service is unavailable.", error);
    }
  }

  /** @param {string} text */
  async embedOne(text) {
    const [embedding] = await this.embed([text]);
    return embedding;
  }
}
