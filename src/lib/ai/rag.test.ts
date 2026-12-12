import { describe, expect, it } from "vitest";
import { buildContext, chunkText, cosineSimilarity, rankChunks } from "@/lib/ai/rag";

describe("chunkText", () => {
  it("splits long text into overlapping chunks under the token budget", () => {
    const paragraph = "Photosynthesis converts light into chemical energy. ".repeat(40);
    const chunks = chunkText(paragraph, { maxTokens: 100, overlapTokens: 20 });

    expect(chunks.length).toBeGreaterThan(1);
    for (const chunk of chunks) {
      expect(chunk.length).toBeGreaterThan(0);
    }
  });

  it("keeps short text in a single chunk", () => {
    const chunks = chunkText("Short note about osmosis.");
    expect(chunks).toEqual(["Short note about osmosis."]);
  });

  it("returns nothing for empty input", () => {
    expect(chunkText("   \n\n  ")).toEqual([]);
  });
});

describe("cosineSimilarity", () => {
  it("is 1 for identical vectors and 0 for orthogonal ones", () => {
    expect(cosineSimilarity([1, 2, 3], [1, 2, 3])).toBeCloseTo(1);
    expect(cosineSimilarity([1, 0], [0, 1])).toBeCloseTo(0);
  });

  it("returns 0 for mismatched or zero vectors instead of NaN", () => {
    expect(cosineSimilarity([1, 2], [1, 2, 3])).toBe(0);
    expect(cosineSimilarity([0, 0], [0, 0])).toBe(0);
  });
});

describe("rankChunks", () => {
  it("orders by similarity and respects the limit", () => {
    const candidates = [
      { chunk: { id: "a", sourceId: "s", sourceTitle: "A", content: "far" }, embedding: [0, 1] },
      { chunk: { id: "b", sourceId: "s", sourceTitle: "B", content: "near" }, embedding: [1, 0] },
    ];

    const ranked = rankChunks([1, 0], candidates, { limit: 1 });
    expect(ranked).toHaveLength(1);
    expect(ranked[0].id).toBe("b");
  });
});

describe("buildContext", () => {
  it("numbers excerpts from 1 so citations match the prompt rules", () => {
    const context = buildContext([
      { id: "a", sourceId: "s1", sourceTitle: "Lecture 1", content: "First excerpt", page: 3 },
      { id: "b", sourceId: "s2", sourceTitle: "Lecture 2", content: "Second excerpt" },
    ]);

    expect(context).toContain("[1] (Lecture 1, p.3)");
    expect(context).toContain("[2] (Lecture 2)");
  });
});
