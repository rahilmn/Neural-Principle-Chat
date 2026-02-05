import { cn } from "@/lib/utils";

export function InlineStatus({
  dotClassName,
  label,
  hint,
  "data-testid": dataTestId,
}: {
  dotClassName: string;
  label: string;
  hint?: string;
  "data-testid"?: string;
}) {
  return (
    <div
      className="flex items-center gap-2 text-xs text-muted-foreground"
      data-testid={dataTestId}
    >
      <span
        className={cn(
          "relative h-2.5 w-2.5 rounded-full shadow-[0_0_0_4px] shadow-white/5",
          dotClassName,
        )}
      />
      <span className="font-medium">{label}</span>
      {hint ? <span className="opacity-75">{hint}</span> : null}
    </div>
  );
}
