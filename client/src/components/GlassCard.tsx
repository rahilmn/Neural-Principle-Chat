import { cn } from "@/lib/utils";

export function GlassCard({
  className,
  children,
  "data-testid": dataTestId,
}: {
  className?: string;
  children: React.ReactNode;
  "data-testid"?: string;
}) {
  return (
    <div className={cn("surface-panel", className)} data-testid={dataTestId}>
      {children}
    </div>
  );
}
