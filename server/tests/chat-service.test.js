import { describe, expect, it, vi } from "vitest";
import { ChatService } from "../src/services/chat-service.js";

describe("ChatService", () => {
  it("returns citations, scores, timing, and context status", async () => {
    const contexts = [
      {
        id: "doc:0",
        text: "The retention period is seven years.",
        score: 0.87324,
        metadata: {
          chunkId: "doc:0",
          documentId: "doc",
          filename: "policy.pdf",
          pageNumber: 4,
        },
      },
    ];
    const retrievalService = { retrieve: vi.fn().mockResolvedValue(contexts) };
    const answerService = {
      generate: vi.fn().mockResolvedValue({
        answer: "Seven years [1].",
        supported: true,
      }),
    };
    const service = new ChatService({ retrievalService, answerService });

    const result = await service.ask({ question: "How long is retention?" });

    expect(result.answer).toBe("Seven years [1].");
    expect(result.enoughRelevantContext).toBe(true);
    expect(result.processingTimeMs).toBeGreaterThanOrEqual(0);
    expect(result.citations[0]).toMatchObject({
      filename: "policy.pdf",
      pageNumber: 4,
      retrievalScore: 0.8732,
    });
  });

  it("suppresses citations when retrieved text does not support an answer", async () => {
    const contexts = [
      {
        id: "leave:0",
        text: "Employees receive 20 annual leave days.",
        score: 0.6812,
        metadata: {
          chunkId: "leave:0",
          documentId: "leave",
          filename: "leave.txt",
          pageNumber: 1,
        },
      },
    ];
    const retrievalService = { retrieve: vi.fn().mockResolvedValue(contexts) };
    const answerService = {
      generate: vi.fn().mockResolvedValue({
        answer: "I couldn't find enough relevant information in the indexed documents to answer that question.",
        supported: false,
      }),
    };
    const service = new ChatService({ retrievalService, answerService });

    const result = await service.ask({ question: "What is the maternity leave policy?" });

    expect(result.enoughRelevantContext).toBe(false);
    expect(result.citations).toEqual([]);
    expect(result.retrievalScores).toEqual([{ chunkId: "leave:0", score: 0.6812 }]);
  });
});
