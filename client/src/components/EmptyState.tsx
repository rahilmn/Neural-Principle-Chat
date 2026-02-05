import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

export default function EmptyState({
  icon: Icon,
  title,
  description,
  actions,
  className,
  "data-testid": dataTestId,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  actions?: React.ReactNode;
  className?: string;
  "data-testid"?: string;
}) {
  return (
    <div
      className={cn(
        "glass-panel-soft p-8 text-center border-card-border/70",
        className,
      )}
      data-testid={dataTestId}
    >
      <div className="mx-auto h-12 w-12 rounded-2xl bg-white/5 ring-1 ring-white/10 grid place-items-center shadow-sm shadow-black/40">
        <Icon className="h-6 w-6 text-primary" />
      </div>
      <h3 className="mt-4 text-xl">{title}</h3>
      {description ? (
        <p className="mt-2 text-sm text-muted-foreground leading-relaxed max-w-md mx-auto">
          {description}
        </p>
      ) : null}
      {actions ? <div className="mt-5 flex justify-center">{actions}</div> : null}
    </div>
  );
}
