import { cn } from "@/lib/shared/utils";

export interface EmptyStateProps {
  title: string;
  description: string;
  hint?: string;
  action?: React.ReactNode;
  className?: string;
}

/**
 * Placeholder shown wherever a feature is scaffolded but not wired up yet.
 * Keeping the reason visible on screen avoids "is this broken?" confusion.
 */
export function EmptyState({ title, description, hint, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-start gap-3 rounded-xl border border-dashed border-line bg-panel/60 p-6",
        className,
      )}
    >
      <div>
        <h3 className="text-sm font-semibold text-slate-100">{title}</h3>
        <p className="mt-1 max-w-2xl text-sm text-muted">{description}</p>
      </div>
      {hint ? (
        <code className="rounded-md border border-line bg-canvas px-2 py-1 text-xs text-brand">
          {hint}
        </code>
      ) : null}
      {action}
    </div>
  );
}

export function Badge({
  children,
  tone = "neutral",
}: {
  children: React.ReactNode;
  tone?: "neutral" | "positive" | "warning" | "brand";
}) {
  const tones = {
    neutral: "border-line text-muted",
    positive: "border-positive/40 text-positive",
    warning: "border-warning/40 text-warning",
    brand: "border-brand/40 text-brand",
  } as const;

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-xs",
        tones[tone],
      )}
    >
      {children}
    </span>
  );
}
