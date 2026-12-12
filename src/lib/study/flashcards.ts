import { z } from "zod";
import { chatJson } from "@/lib/ai/provider";
import { flashcardMessages } from "@/lib/ai/prompts";
import type { FlashcardDto } from "@/lib/shared/types";

const generatedCardsSchema = z.object({
  cards: z.array(
    z.object({
      front: z.string().min(1),
      back: z.string().min(1),
    }),
  ),
});

export interface GenerateFlashcardsInput {
  context: string;
  count?: number;
}

export async function generateFlashcards(
  input: GenerateFlashcardsInput,
): Promise<FlashcardDto[]> {
  const count = input.count ?? 8;

  const raw = await chatJson(
    flashcardMessages({ context: input.context, count }),
    generatedCardsSchema,
  );

  const now = new Date().toISOString();

  return raw.cards.slice(0, count).map((card, index) => ({
    id: `card${index + 1}`,
    front: card.front,
    back: card.back,
    dueAt: now,
  }));
}
