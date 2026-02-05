import { cn } from "@/lib/utils";
import type { OwlType } from "@shared/schema";

const typeToClass: Record<string, string> = {
  Agent: "bg-primary/15 text-primary ring-1 ring-primary/25",
  Sensing: "bg-sky-400/10 text-sky-200 ring-1 ring-sky-400/20",
  Perceiving: "bg-emerald-400/10 text-emerald-200 ring-1 ring-emerald-400/20",
  Feeling: "bg-rose-400/10 text-rose-200 ring-1 ring-rose-400/20",
  Thinking: "bg-violet-400/10 text-violet-200 ring-1 ring-violet-400/20",
  Actions: "bg-amber-400/10 text-amber-200 ring-1 ring-amber-400/20",
  Plasticity: "bg-teal-400/10 text-teal-200 ring-1 ring-teal-400/20",
  Entity: "bg-white/8 text-foreground/80 ring-1 ring-white/10",
  Artifact: "bg-fuchsia-400/10 text-fuchsia-200 ring-1 ring-fuchsia-400/20",
  Signal: "bg-cyan-400/10 text-cyan-200 ring-1 ring-cyan-400/20",
  BeliefState: "bg-indigo-400/10 text-indigo-200 ring-1 ring-indigo-400/20",
  Hypothesis: "bg-lime-400/10 text-lime-200 ring-1 ring-lime-400/20",
  LearningEvent: "bg-emerald-400/10 text-emerald-200 ring-1 ring-emerald-400/20",
  ModelVersion: "bg-orange-400/10 text-orange-200 ring-1 ring-orange-400/20",
};

export function OwlTypePill({
  type,
  className,
  "data-testid": dataTestId,
}: {
  type: OwlType | string;
  className?: string;
  "data-testid"?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold tracking-wide",
        typeToClass[type] ?? "bg-white/6 text-muted-foreground ring-1 ring-white/10",
        className,
      )}
      data-testid={dataTestId}
    >
      {type}
    </span>
  );
}
