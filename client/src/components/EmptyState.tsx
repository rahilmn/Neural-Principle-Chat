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
        "surface-panel p-8",
        className,
      )}
      data-testid={dataTestId}
    >
      <div className="h-12 w-12 rounded-[--radius] bg-secondary border border-border grid place-items-center">
        <Icon className="h-6 w-6 text-primary" aria-hidden="true" />
      </div>
      <h3 className="mt-4 text-lg font-semibold">{title}</h3>
      {description ? (
        <p className="mt-2 text-sm text-muted-foreground leading-relaxed max-w-md">
          {description}
        </p>
      ) : null}
      {actions ? <div className="mt-5">{actions}</div> : null}
    </div>
  );
}
