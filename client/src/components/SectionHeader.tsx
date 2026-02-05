import { cn } from "@/lib/utils";

export function SectionHeader({
  title,
  subtitle,
  right,
  className,
  "data-testid": dataTestId,
}: {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  className?: string;
  "data-testid"?: string;
}) {
  return (
    <div
      className={cn("flex items-start justify-between gap-3", className)}
      data-testid={dataTestId}
    >
      <div>
        <h2 className="text-xl sm:text-2xl leading-none">{title}</h2>
        {subtitle ? (
          <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
            {subtitle}
          </p>
        ) : null}
      </div>
      {right ? <div className="shrink-0">{right}</div> : null}
    </div>
  );
}
