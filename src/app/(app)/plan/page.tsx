import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, EmptyState } from "@/components/ui/empty-state";

export default function PlanPage() {
  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Study plan</CardTitle>
          <CardDescription>
            A goal plus a daily time budget becomes a dated task list. The generator enforces the
            budget even when the model overshoots.
          </CardDescription>
        </CardHeader>
        <div className="flex flex-wrap gap-2 text-xs">
          <Badge tone="brand">GET /api/plan</Badge>
          <Badge tone="brand">POST /api/plan</Badge>
        </div>
      </Card>

      <EmptyState
        title="No plan yet"
        description="Describe a goal — for example an exam date and the syllabus — and the plan builder will lay out the days."
        hint="src/lib/study/plan.ts"
      />
    </div>
  );
}
