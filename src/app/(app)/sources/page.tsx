import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, EmptyState } from "@/components/ui/empty-state";

const supported = [
  { kind: "Note", status: "ready" as const, detail: "Paste text, chunked and stored immediately." },
  { kind: "PDF / Document", status: "planned" as const, detail: "Needs a parser plus OCR fallback." },
  { kind: "Web page", status: "planned" as const, detail: "Fetch and readability-extract." },
  { kind: "Video / Audio", status: "planned" as const, detail: "Transcript or speech-to-text." },
];

export default function SourcesPage() {
  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Add study material</CardTitle>
          <CardDescription>
            The upload form is the next piece of UI. The API behind it already exists.
          </CardDescription>
        </CardHeader>
        <div className="flex flex-wrap gap-2 text-xs">
          <Badge tone="brand">POST /api/sources</Badge>
          <Badge tone="brand">POST /api/sources/:id/process</Badge>
          <Badge>GET /api/sources</Badge>
          <Badge>DELETE /api/sources/:id</Badge>
        </div>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Supported inputs</CardTitle>
          <CardDescription>Only the first row works end to end today.</CardDescription>
        </CardHeader>
        <ul className="divide-y divide-line">
          {supported.map((item) => (
            <li key={item.kind} className="flex items-center justify-between gap-4 py-3">
              <div>
                <p className="text-sm text-slate-100">{item.kind}</p>
                <p className="text-xs text-muted">{item.detail}</p>
              </div>
              <Badge tone={item.status === "ready" ? "positive" : "neutral"}>
                {item.status === "ready" ? "Ready" : "Planned"}
              </Badge>
            </li>
          ))}
        </ul>
      </Card>

      <EmptyState
        title="No sources yet"
        description="Sources you add will appear here with their processing status and chunk count."
        hint="src/app/(app)/sources/page.tsx"
      />
    </div>
  );
}
