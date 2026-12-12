import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, EmptyState } from "@/components/ui/empty-state";

export default function InsightsPage() {
  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Learning insights</CardTitle>
          <CardDescription>
            Mastery per topic, attempt trends, and the weakest areas to review next.
          </CardDescription>
        </CardHeader>
        <div className="flex flex-wrap gap-2 text-xs">
          <Badge tone="brand">GET /api/insights</Badge>
          <Badge>TopicProgress</Badge>
          <Badge>QuizAttempt</Badge>
        </div>
      </Card>

      <EmptyState
        title="Not enough data yet"
        description="Insights appear after a few quiz attempts. Mastery blends accuracy with topic coverage."
        hint="src/lib/study/scoring.ts → computeMastery"
      />
    </div>
  );
}
