import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, EmptyState } from "@/components/ui/empty-state";

export default function FlashcardsPage() {
  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Spaced repetition</CardTitle>
          <CardDescription>
            Cards are scheduled with a simplified SM-2 algorithm. Rate recall 0-5 and the next due
            date is recalculated.
          </CardDescription>
        </CardHeader>
        <div className="flex flex-wrap gap-2 text-xs">
          <Badge tone="brand">GET /api/flashcards</Badge>
          <Badge tone="brand">POST /api/flashcards</Badge>
          <Badge tone="brand">PUT /api/flashcards</Badge>
        </div>
      </Card>

      <EmptyState
        title="No cards due"
        description="Generate cards from a source, or come back when the next batch is scheduled."
        hint="src/lib/study/scoring.ts → scheduleReview"
      />
    </div>
  );
}
