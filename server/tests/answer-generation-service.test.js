import { describe, expect, it, vi } from "vitest";
import {
  AnswerGenerationService,
  FALLBACK_ANSWER,
} from "../src/services/answer-generation-service.js";

describe("AnswerGenerationService", () => {
  it("does not call the LLM when retrieval found no qualifying context", async () => {
    const clientFactory = vi.fn();
    const service = new AnswerGenerationService({ clientFactory });

    await expect(service.generate("Unknown question", [])).resolves.toEqual({
      answer: FALLBACK_ANSWER,
      supported: false,
    });
    expect(clientFactory).not.toHaveBeenCalled();
  });

  it("generates a grounded answer through Gemini chat completions", async () => {
    const create = vi.fn().mockResolvedValue({
      choices: [
        {
          message: {
            content: JSON.stringify({
              supported: true,
              answer: "The retention period is seven years [1].",
            }),
          },
        },
      ],
    });
    const clientFactory = vi.fn(() => ({ chat: { completions: { create } } }));
    const service = new AnswerGenerationService({
      clientFactory,
      model: "gemini-test-model",
    });

    const answer = await service.generate("What is the retention period?", [
      {
        text: "Records must be kept for seven years.",
        score: 0.9,
        metadata: { filename: "policy.pdf", pageNumber: 4 },
      },
    ]);

    expect(answer).toEqual({
      answer: "The retention period is seven years [1].",
      supported: true,
    });
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        model: "gemini-test-model",
        response_format: expect.objectContaining({ type: "json_schema" }),
        messages: expect.arrayContaining([
          expect.objectContaining({ role: "system" }),
          expect.objectContaining({
            role: "user",
            content: expect.stringContaining("Records must be kept for seven years."),
          }),
        ]),
      }),
    );
  });

  it("uses the fallback when Gemini returns no answer text", async () => {
    const clientFactory = () => ({
      chat: { completions: { create: vi.fn().mockResolvedValue({ choices: [] }) } },
    });
    const service = new AnswerGenerationService({ clientFactory });

    await expect(
      service.generate("Question?", [
        { text: "Context", score: 0.8, metadata: { filename: "a.txt", pageNumber: 1 } },
      ]),
    ).resolves.toEqual({ answer: FALLBACK_ANSWER, supported: false });
  });

  it("marks semantically related but unsupported context as insufficient", async () => {
    const clientFactory = () => ({
      chat: {
        completions: {
          create: vi.fn().mockResolvedValue({
            choices: [
              {
                message: {
                  content: JSON.stringify({
                    supported: false,
                    answer: "The context discusses annual leave but not maternity leave.",
                  }),
                },
              },
            ],
          }),
        },
      },
    });
    const service = new AnswerGenerationService({ clientFactory });

    await expect(
      service.generate("What is the maternity leave policy?", [
        {
          text: "Employees receive 20 paid annual leave days.",
          score: 0.68,
          metadata: { filename: "leave.txt", pageNumber: 1 },
        },
      ]),
    ).resolves.toEqual({ answer: FALLBACK_ANSWER, supported: false });
  });
});
