import { useMemo, useRef, useState } from "react";
import { Send, Paperclip, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export default function ChatComposer({
  onSend,
  onIngestText,
  onIngestFile,
  isSending,
  isIngesting,
  disabled,
}: {
  onSend: (content: string) => void;
  onIngestText: (text: string, sourceLabel?: string) => void;
  onIngestFile: (file: File, text: string) => void;
  isSending?: boolean;
  isIngesting?: boolean;
  disabled?: boolean;
}) {
  const [text, setText] = useState("");
  const [ingestText, setIngestText] = useState("");
  const fileRef = useRef<HTMLInputElement | null>(null);

  const canSend = useMemo(() => text.trim().length > 0 && !disabled, [text, disabled]);
  const canIngest = useMemo(
    () => ingestText.trim().length > 0 && !disabled,
    [ingestText, disabled],
  );

  return (
    <div className="space-y-3">
      <div className="rounded-md border border-border bg-card overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-3 py-2 border-b border-border">
          <div className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            Chat
          </div>
          <div className="text-[11px] text-muted-foreground">
            SSE streaming response
          </div>
        </div>

        <div className="p-3">
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Ask: map this knowledge into PMF OWL ontology…"
            className={cn(
              "min-h-[96px] resize-none rounded-md bg-background border border-border",
              "focus-visible:ring-2 focus-visible:ring-ring/20 focus-visible:border-primary/50",
            )}
            disabled={disabled}
            data-testid="input-chat"
          />

          <div className="mt-3 flex items-center gap-2">
            <Button
              onClick={() => {
                onSend(text.trim());
                setText("");
              }}
              disabled={!canSend || !!isSending}
              data-testid="btn-send"
            >
              <Send className="h-4 w-4" />
              {isSending ? "Sending…" : "Send"}
            </Button>

            <Button
              variant="secondary"
              onClick={() => setText("")}
              disabled={disabled || text.length === 0}
              data-testid="btn-clear-chat"
            >
              <X className="h-4 w-4" />
              Clear
            </Button>

            <div className="ml-auto text-[11px] text-muted-foreground">
              ⌘/Ctrl+Enter to send (optional)
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-md border border-border bg-card overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-3 py-2 border-b border-border">
          <div className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            Ingest
          </div>
          <div className="flex items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept=".txt,.md,.json,.ttl"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const raw = await file.text();
                onIngestFile(file, raw);
                if (fileRef.current) fileRef.current.value = "";
              }}
              disabled={disabled}
              data-testid="input-file"
            />
            <Button
              variant="secondary"
              onClick={() => fileRef.current?.click()}
              disabled={disabled || !!isIngesting}
              data-testid="btn-upload"
            >
              <Paperclip className="h-4 w-4" />
              Upload
            </Button>
          </div>
        </div>

        <div className="p-3">
          <Textarea
            value={ingestText}
            onChange={(e) => setIngestText(e.target.value)}
            placeholder="Paste text (.ttl snippets, notes, hypotheses, transcripts)…"
            className={cn(
              "min-h-[96px] resize-none rounded-md bg-background border border-border",
              "focus-visible:ring-2 focus-visible:ring-ring/20 focus-visible:border-primary/50",
            )}
            disabled={disabled}
            data-testid="input-ingest-text"
          />
          <div className="mt-3 flex items-center gap-2">
            <Button
              onClick={() => {
                onIngestText(ingestText.trim(), "pasted-text");
                setIngestText("");
              }}
              disabled={!canIngest || !!isIngesting}
              data-testid="btn-ingest"
            >
              <Sparkles className="h-4 w-4" />
              {isIngesting ? "Ingesting…" : "Ingest"}
            </Button>

            <Button
              variant="secondary"
              onClick={() => setIngestText("")}
              disabled={disabled || ingestText.length === 0}
              data-testid="btn-clear-ingest"
            >
              <X className="h-4 w-4" />
              Clear
            </Button>

            <div className="ml-auto text-[11px] text-muted-foreground">
              Supports .txt · .md · .json · .ttl
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
