import { Loader2 } from "lucide-react";

export default function LoadingScreen({
  label = "Loading…",
  "data-testid": dataTestId,
}: {
  label?: string;
  "data-testid"?: string;
}) {
  return (
    <div
      className="h-[60vh] grid place-items-center"
      data-testid={dataTestId}
    >
      <div className="glass-panel-soft px-6 py-5 flex items-center gap-3">
        <Loader2 className="h-5 w-5 animate-spin text-primary" />
        <div>
          <div className="text-sm font-semibold">Please wait</div>
          <div className="text-xs text-muted-foreground">{label}</div>
        </div>
      </div>
    </div>
  );
}
