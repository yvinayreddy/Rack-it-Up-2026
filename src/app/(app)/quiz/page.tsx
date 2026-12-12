import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, EmptyState } from "@/components/ui/empty-state";

const kinds = ["Multiple choice", "Short answer", "Long answer", "Code"];

export default function QuizPage() {
  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Practice quizzes</CardTitle>
          <CardDescription>
            Generate questions from a source, answer them, then get a graded attempt stored in
            history.
          </CardDescription>
        </CardHeader>
        <div className="flex flex-wrap gap-2">
          {kinds.map((kind) => (
            <Badge key={kind}>{kind}</Badge>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-2 text-xs">
          <Badge tone="brand">POST /api/quiz</Badge>
          <Badge tone="brand">PUT /api/quiz</Badge>
        </div>
      </Card>

      <EmptyState
        title="No quizzes yet"
        description="Create a quiz from a processed source. Objective questions are graded deterministically; long answers and code go through the evaluator prompt."
        hint="src/lib/study/scoring.ts"
      />
    </div>
  );
}
