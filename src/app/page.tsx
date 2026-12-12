import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";

const features = [
  {
    title: "Grounded AI tutor",
    body: "Answers cite the excerpts they came from, so revision stays tied to your own material.",
    href: "/chat",
  },
  {
    title: "Material analysis",
    body: "Upload notes, documents, and links; the pipeline extracts text and builds searchable chunks.",
    href: "/sources",
  },
  {
    title: "Practice and mock exams",
    body: "Generate quizzes at three difficulty levels and get graded feedback on every attempt.",
    href: "/quiz",
  },
  {
    title: "Spaced repetition",
    body: "Flash cards scheduled with an SM-2 style algorithm so weak topics resurface on time.",
    href: "/flashcards",
  },
  {
    title: "Study plans",
    body: "Turn a goal and a daily time budget into a dated task list you can actually finish.",
    href: "/plan",
  },
  {
    title: "Learning insights",
    body: "Mastery per topic, attempt history, and the next best thing to study.",
    href: "/insights",
  },
];

export default function LandingPage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-6">
      <header className="flex items-center justify-between py-6">
        <span className="text-sm font-semibold tracking-[0.2em] text-brand uppercase">
          Rack-It-Up
        </span>
        <nav className="flex items-center gap-2">
          <Link href="/login" className={buttonClasses("ghost", "sm")}>
            Log in
          </Link>
          <Link href="/register" className={buttonClasses("primary", "sm")}>
            Get started
          </Link>
        </nav>
      </header>

      <section className="py-16 sm:py-24">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted">
          AI study workspace · 2026
        </p>
        <h1 className="mt-4 max-w-3xl text-4xl font-semibold leading-tight sm:text-5xl">
          Spend less time searching and more time understanding.
        </h1>
        <p className="mt-5 max-w-2xl text-base text-muted">
          Rack-It-Up brings your documents, notes, and links into one workspace, then helps you
          summarise, question, practise, and revise them — with every answer grounded in the
          material you provided.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/dashboard" className={buttonClasses("primary")}>
            Open the workspace
          </Link>
          <Link href="/register" className={buttonClasses("secondary")}>
            Create an account
          </Link>
        </div>
      </section>

      <section className="grid gap-4 pb-20 sm:grid-cols-2 lg:grid-cols-3">
        {features.map((feature) => (
          <Link
            key={feature.title}
            href={feature.href}
            className="group rounded-xl border border-line bg-panel p-5 transition-colors hover:border-brand/60"
          >
            <h2 className="text-sm font-semibold text-slate-100">{feature.title}</h2>
            <p className="mt-2 text-sm text-muted">{feature.body}</p>
            <span className="mt-4 inline-block text-xs text-brand opacity-0 transition-opacity group-hover:opacity-100">
              Open →
            </span>
          </Link>
        ))}
      </section>

      <footer className="mt-auto border-t border-line py-6 text-xs text-muted">
        Apache-2.0 · Built to help students spend less time searching and more time understanding.
      </footer>
    </main>
  );
}
