import { describe, expect, it } from "vitest";
import { chunkDocument } from "../src/chunking/chunk-document.js";

describe("chunkDocument", () => {
  it("creates ordered chunks without crossing page boundaries", () => {
    const pages = [
      { pageNumber: 1, text: "Alpha paragraph. ".repeat(30) },
      { pageNumber: 2, text: "Beta paragraph. ".repeat(25) },
    ];

    const chunks = chunkDocument(pages, { chunkSize: 120, overlap: 20 });

    expect(chunks.length).toBeGreaterThan(2);
    expect(chunks.map((chunk) => chunk.position)).toEqual(
      chunks.map((_, index) => index),
    );
    expect(chunks.filter((chunk) => chunk.pageNumber === 1)).not.toHaveLength(0);
    expect(chunks.filter((chunk) => chunk.pageNumber === 2)).not.toHaveLength(0);
    expect(chunks.every((chunk) => chunk.text.length <= 120)).toBe(true);
  });

  it("rejects overlap equal to the chunk size", () => {
    expect(() =>
      chunkDocument([{ pageNumber: 1, text: "content" }], {
        chunkSize: 10,
        overlap: 10,
      }),
    ).toThrow("smaller");
  });
});
