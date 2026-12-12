import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, EmptyState } from "@/components/ui/empty-state";
import { isAiConfigured } from "@/lib/env";

export default function ChatPage() {
  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>AI tutor</CardTitle>
          <CardDescription>
            Answers are grounded in retrieved excerpts and cite them as [1], [2], and so on.
          </CardDescription>
        </CardHeader>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Badge tone={isAiConfigured ? "positive" : "warning"}>
            {isAiConfigured ? "AI provider configured" : "AI provider not configured"}
          </Badge>
          <Badge>POST /api/chat</Badge>
          <Badge>src/lib/ai/rag.ts</Badge>
        </div>
      </Card>

      <EmptyState
        title="Chat panel goes here"
        description="The message list, composer, and citation popovers are the next UI task. Retrieval, prompt building, and persistence are already implemented."
        hint="src/app/(app)/chat/page.tsx"
      />
    </div>
  );
}
