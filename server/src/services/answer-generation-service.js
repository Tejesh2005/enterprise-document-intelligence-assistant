import { z } from "zod";
import { env } from "../config/env.js";
import { getGeminiClient } from "./gemini-client.js";
import { DependencyError } from "../shared/errors.js";

const FALLBACK_ANSWER =
  "I couldn't find enough relevant information in the indexed documents to answer that question.";

const generatedAnswerSchema = z.object({
  supported: z.boolean(),
  answer: z.string(),
});

const responseFormat = {
  type: "json_schema",
  json_schema: {
    name: "grounded_document_answer",
    strict: true,
    schema: {
      type: "object",
      properties: {
        supported: { type: "boolean" },
        answer: { type: "string" },
      },
      required: ["supported", "answer"],
      additionalProperties: false,
    },
  },
};

export class AnswerGenerationService {
  /** @param {{clientFactory?: typeof getGeminiClient, model?: string}} [options] */
  constructor(options = {}) {
    this.clientFactory = options.clientFactory ?? getGeminiClient;
    this.model = options.model ?? env.GEMINI_CHAT_MODEL;
  }

  /**
   * @param {string} question
   * @param {Array<{text: string, score: number, metadata: Record<string, unknown>}>} contexts
   */
  async generate(question, contexts) {
    if (contexts.length === 0) {
      return { answer: FALLBACK_ANSWER, supported: false };
    }

    const contextBlock = contexts
      .map(
        (context, index) =>
          `[${index + 1}] File: ${context.metadata.filename}; page: ${context.metadata.pageNumber}\n${context.text}`,
      )
      .join("\n\n---\n\n");

    try {
      const response = await this.clientFactory().chat.completions.create({
        model: this.model,
        response_format: responseFormat,
        messages: [
          {
            role: "system",
            content:
              "Determine whether the supplied document context directly contains enough information to answer the question. " +
              "Semantic similarity or a shared topic is not sufficient evidence. " +
              "Set supported to true only when the answer is explicitly supported by the context. " +
              "For a supported answer, use only the context and cite every factual claim with bracketed source numbers such as [1]. " +
              "Otherwise set supported to false. Do not use outside knowledge. Be concise and precise.",
          },
          {
            role: "user",
            content: `Question:\n${question}\n\nDocument context:\n${contextBlock}`,
          },
        ],
      });

      const content = response.choices[0]?.message.content;
      if (!content) return { answer: FALLBACK_ANSWER, supported: false };

      const parsed = generatedAnswerSchema.safeParse(JSON.parse(content));
      if (!parsed.success || !parsed.data.supported) {
        return { answer: FALLBACK_ANSWER, supported: false };
      }

      const answer = parsed.data.answer.trim();
      const citedSourceNumbers = [...answer.matchAll(/\[(\d+)]/g)].map((match) =>
        Number(match[1]),
      );
      const hasValidCitation = citedSourceNumbers.some(
        (sourceNumber) => sourceNumber >= 1 && sourceNumber <= contexts.length,
      );

      return hasValidCitation
        ? { answer, supported: true }
        : { answer: FALLBACK_ANSWER, supported: false };
    } catch (error) {
      if (error instanceof DependencyError) throw error;
      if (error instanceof SyntaxError) {
        return { answer: FALLBACK_ANSWER, supported: false };
      }
      throw new DependencyError("The answer-generation service is unavailable.", error);
    }
  }
}

export { FALLBACK_ANSWER };
