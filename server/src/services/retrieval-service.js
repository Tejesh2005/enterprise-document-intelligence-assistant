import { env } from "../config/env.js";

export class RetrievalService {
  /**
   * @param {{embeddingService: import("./embedding-service.js").EmbeddingService, vectorStore: import("./vector-store-service.js").VectorStoreService}}
   */
  constructor({ embeddingService, vectorStore }) {
    this.embeddingService = embeddingService;
    this.vectorStore = vectorStore;
  }

  /**
   * @param {string} question
   * @param {{topK?: number, threshold?: number, documentIds?: string[]}} [options]
   * @returns {Promise<Array<{id: string, text: string, metadata: Record<string, unknown>, distance: number, score: number}>>}
   */
  async retrieve(question, options = {}) {
    const topK = options.topK ?? env.RETRIEVAL_TOP_K;
    const threshold = options.threshold ?? env.SIMILARITY_THRESHOLD;
    const queryEmbedding = await this.embeddingService.embedOne(question);
    const matches = await this.vectorStore.query(queryEmbedding, {
      topK,
      documentIds: options.documentIds,
    });

    return matches
      .map((match) => ({
        ...match,
        score: Math.max(-1, Math.min(1, 1 - match.distance)),
      }))
      .filter((match) => match.score >= threshold);
  }
}
