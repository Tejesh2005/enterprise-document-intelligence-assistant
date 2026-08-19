import { env } from "../config/env.js";
import { excerpt } from "../shared/text.js";

export class ChatService {
  /**
   * @param {{retrievalService: import("./retrieval-service.js").RetrievalService, answerService: import("./answer-generation-service.js").AnswerGenerationService}}
   */
  constructor({ retrievalService, answerService }) {
    this.retrievalService = retrievalService;
    this.answerService = answerService;
  }

  /** @param {{question: string, documentIds?: string[], topK?: number}} input */
  async ask(input) {
    const startedAt = performance.now();
    /** @type {Awaited<ReturnType<import("./retrieval-service.js").RetrievalService["retrieve"]>>} */
    const contexts = await this.retrievalService.retrieve(input.question, {
      documentIds: input.documentIds,
      topK: input.topK ?? env.RETRIEVAL_TOP_K,
      threshold: env.SIMILARITY_THRESHOLD,
    });
    const generation = await this.answerService.generate(input.question, contexts);

    const retrievalScores = contexts.map((context) => ({
      chunkId: String(context.metadata.chunkId ?? context.id),
      score: Number(context.score.toFixed(4)),
    }));
    const citedSourceNumbers = new Set(
      [...generation.answer.matchAll(/\[(\d+)]/g)].map((match) => Number(match[1])),
    );
    const citations = generation.supported
      ? contexts.flatMap((context, index) => {
        if (!citedSourceNumbers.has(index + 1)) return [];
        return [{
      chunkId: String(context.metadata.chunkId ?? context.id),
      documentId: String(context.metadata.documentId ?? ""),
      filename: String(context.metadata.filename ?? "Unknown document"),
      pageNumber: Number(context.metadata.pageNumber ?? 1),
      excerpt: excerpt(context.text),
      retrievalScore: Number(context.score.toFixed(4)),
        }];
      })
      : [];
    const enoughRelevantContext = generation.supported && citations.length > 0;

    return {
      answer: generation.answer,
      citations,
      retrievalScores,
      processingTimeMs: Math.round(performance.now() - startedAt),
      enoughRelevantContext,
    };
  }
}
