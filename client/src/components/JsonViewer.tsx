import { useMemo, useState } from "react";
import { ChevronDown, Copy, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

function safeStringify(value: unknown) {
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

export default function JsonViewer({
  value,
  title = "JSON",
  collapsedByDefault = true,
  className,
  "data-testid": dataTestId,
}: {
  value: unknown;
  title?: string;
  collapsedByDefault?: boolean;
  className?: string;
  "data-testid"?: string;
}) {
  const [open, setOpen] = useState(!collapsedByDefault);
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  const text = useMemo(() => safeStringify(value), [value]);

  return (
    <div
      className={cn(
        "rounded-2xl border border-card-border/80 bg-white/3 shadow-sm shadow-black/40 overflow-hidden",
        className,
      )}
      data-testid={dataTestId}
    >
      <div className="flex items-center justify-between gap-3 px-3 py-2 bg-gradient-to-b from-white/6 to-transparent">
        <button
          className="group flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-foreground transition"
          onClick={() => setOpen((v) => !v)}
          data-testid={`${dataTestId}-toggle`}
        >
          <ChevronDown
            className={cn(
              "h-4 w-4 transition-transform duration-200",
              open ? "rotate-0" : "-rotate-90",
            )}
          />
          <span className="uppercase tracking-[0.18em]">{title}</span>
        </button>

        <Button
          size="sm"
          variant="secondary"
          className="h-8 rounded-xl"
          onClick={async () => {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            toast({ title: "Copied", description: "JSON copied to clipboard." });
            window.setTimeout(() => setCopied(false), 900);
          }}
          data-testid={`${dataTestId}-copy`}
        >
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          <span className="hidden sm:inline">Copy</span>
        </Button>
      </div>

      {open ? (
        <pre className="max-h-72 overflow-auto subtle-scroll px-3 pb-3 text-xs leading-relaxed text-foreground/90">
          <code>{text}</code>
        </pre>
      ) : null}
    </div>
  );
}
