import Link from "next/link";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, EmptyState } from "@/components/ui/empty-state";
import { buttonClasses } from "@/components/ui/button";

const stats = [
  { label: "Sources", value: "0", hint: "Documents, links, notes" },
  { label: "Cards due", value: "0", hint: "Spaced repetition queue" },
  { label: "Quiz average", value: "—", hint: "Across completed attempts" },
];

const steps = [
  { title: "Add material", body: "Upload a document, paste notes, or connect a link.", href: "/sources" },
  { title: "Summarise", body: "Get an outline and key topics from the source.", href: "/chat" },
  { title: "Practise", body: "Generate a quiz and review the graded result.", href: "/quiz" },
  { title: "Track", body: "Watch mastery per topic and adjust the plan.", href: "/insights" },
];

export default function DashboardPage() {
  return (
    <div className="flex flex-col gap-6">
      <section className="grid gap-4 sm:grid-cols-3">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardHeader>
              <CardDescription>{stat.label}</CardDescription>
            </CardHeader>
            <p className="text-3xl font-semibold text-slate-100">{stat.value}</p>
            <p className="mt-1 text-xs text-muted">{stat.hint}</p>
          </Card>
        ))}
      </section>

      <Card>
        <CardHeader>
          <CardTitle>The MVP learning loop</CardTitle>
          <CardDescription>Four steps, in order. Everything else is a bonus.</CardDescription>
        </CardHeader>
        <ol className="grid gap-3 sm:grid-cols-2">
          {steps.map((step, index) => (
            <li key={step.title}>
              <Link
                href={step.href}
                className="flex h-full gap-3 rounded-lg border border-line bg-panel-soft p-3 transition-colors hover:border-brand/60"
              >
                <span className="text-sm font-semibold text-brand">{index + 1}</span>
                <span>
                  <span className="block text-sm font-medium text-slate-100">{step.title}</span>
                  <span className="mt-0.5 block text-xs text-muted">{step.body}</span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </Card>

      <EmptyState
        title="Nothing to show yet"
        description="Once a source has been processed, this dashboard fills in with due cards, recent attempts, and weak topics."
        hint="GET /api/insights"
        action={
          <Link href="/sources" className={buttonClasses("primary", "sm")}>
            Add your first source
          </Link>
        }
      />

      <div className="flex items-center gap-2 text-xs text-muted">
        <Badge tone="warning">Auth not wired</Badge>
        <span>Protected routes return 401 until the auth milestone is complete.</span>
      </div>
    </div>
  );
}
