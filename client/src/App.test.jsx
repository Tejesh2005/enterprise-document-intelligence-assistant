import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { Answer, App } from "./App.jsx";

describe("App", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("loads the document library and shows the grounded Q&A prompt", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ success: true, data: [] }),
      }),
    );

    render(<App />);

    expect(screen.getByText("Turn documents into answers")).toBeInTheDocument();
    await waitFor(() => expect(fetch).toHaveBeenCalledWith("/api/documents", {}));
    expect(screen.getByPlaceholderText(/Ask a question/)).toBeEnabled();
  });

  it("shows no sources when retrieved passages do not support the answer", () => {
    render(
      <Answer
        question="What is the maternity leave policy?"
        result={{
          answer:
            "I couldn't find enough relevant information in the indexed documents to answer that question.",
          citations: [],
          retrievalScores: [{ chunkId: "leave:0", score: 0.68 }],
          processingTimeMs: 1200,
          enoughRelevantContext: false,
        }}
      />,
    );

    expect(screen.getByText(/1200/)).toHaveTextContent("0 sources");
    expect(screen.queryByRole("heading", { name: "Sources" })).not.toBeInTheDocument();
    expect(
      screen.getByText("No retrieved passage directly supports an answer."),
    ).toBeInTheDocument();
  });
});
