import { useEffect, useMemo, useRef, useState } from "react";
import { Plus, Trash2, Brain, Loader2, Sparkles, Paperclip, Image, Mic, X, CheckCircle2, Circle, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import {
  useConversation,
  useConversations,
  useCreateConversation,
  useDeleteConversation,
  useSendMessageSse,
} from "@/hooks/use-conversations";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import ChatMessageBubble from "@/components/chat/ChatMessageBubble";
import { cn } from "@/lib/utils";
import type { Conversation } from "@shared/schema";

interface StageInfo {
  stage: number;
  name: string;
  status: "pending" | "running" | "complete" | "error";
}

const STAGE_NAMES = [
  "Ontology Query",
  "Entity Extraction",
  "Relationship Building",
  "Facet Validation",
  "Statement Versioning",
  "Temporal Reasoning",
  "SWRL Evaluation",
  "Database Write-Back",
];

interface IngestionSummary {
  createdNodes: number;
  createdEdges: number;
  createdStatements: number;
  contradictions: number;
  temporalAnnotations: number;
  swrlInferences: number;
  webSearches: number;
  summary: string;
}

export default function EmbedAnalyzePanel({
  selectedId,
  onSelectId,
  onGraphUpdated,
  pendingEmbedContent,
  onEmbedContentConsumed,
}: {
  selectedId: number | null;
  onSelectId: (id: number) => void;
  onGraphUpdated?: () => void;
  pendingEmbedContent?: string | null;
  onEmbedContentConsumed?: () => void;
}) {
  const { toast } = useToast();
  const [confirmDelete, setConfirmDelete] = useState<null | Conversation>(null);
  const [text, setText] = useState("");
  const [pendingFile, setPendingFile] = useState<{ name: string; type: string; data: string } | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const imageRef = useRef<HTMLInputElement | null>(null);

  const list = useConversations("analyze");
  const conv = useConversation(selectedId);
  const createConv = useCreateConversation();
  const delConv = useDeleteConversation();
  const sendSse = useSendMessageSse();

  const [streamingText, setStreamingText] = useState<string>("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [lastSummary, setLastSummary] = useState<IngestionSummary | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const [stages, setStages] = useState<StageInfo[]>([]);

  const sessions = list.data ?? [];

  useEffect(() => {
    if (!selectedId && sessions.length > 0) {
      onSelectId(sessions[0].id);
    }
  }, [sessions, selectedId, onSelectId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [conv.data?.messages, streamingText]);

  useEffect(() => {
    if (!pendingEmbedContent || isStreaming) return;
    const autoEmbed = async () => {
      try {
        let convId = selectedId;
        if (!convId) {
          const created = await createConv.mutateAsync({ title: "Web Embed", type: "analyze" });
          convId = created.id;
          onSelectId(convId);
        }
        onEmbedContentConsumed?.();
        const ac = new AbortController();
        abortRef.current = ac;
        setIsStreaming(true);
        setStreamingText("");
        setLastSummary(null);
        setStages(STAGE_NAMES.map((name, i) => ({ stage: i + 1, name, status: "pending" })));
        await sendSse.mutateAsync({
          id: convId!,
          input: { content: pendingEmbedContent },
          signal: ac.signal,
          onToken: (t) => setStreamingText((prev) => (prev || "") + t),
          onDone: () => {
            setIsStreaming(false);
            abortRef.current = null;
            setStreamingText("");
            onGraphUpdated?.();
          },
          onError: (message) => {
            setIsStreaming(false);
            abortRef.current = null;
            toast({ title: "Embed Error", description: message, variant: "destructive" });
          },
          onSummary: (data) => {
            setLastSummary(data as unknown as IngestionSummary);
            onGraphUpdated?.();
          },
          onStage: (data) => {
            setStages((prev) =>
              prev.map((s) => (s.stage === data.stage ? { ...s, status: data.status as StageInfo["status"] } : s))
            );
          },
        });
      } catch (e: any) {
        setIsStreaming(false);
        abortRef.current = null;
        toast({ title: "Failed", description: e?.message ?? "Failed to embed", variant: "destructive" });
      }
    };
    autoEmbed();
  }, [pendingEmbedContent]);

  const messages = useMemo(() => {
    const base = conv.data?.messages ?? [];
    if (!isStreaming) return base;
    return [
      ...base,
      {
        id: -1,
        conversationId: selectedId ?? -1,
        role: "assistant",
        content: streamingText || "Initializing ReACT pipeline...",
        createdAt: new Date().toISOString(),
      } as any,
    ];
  }, [conv.data?.messages, isStreaming, streamingText, selectedId]);

  const canSend = (text.trim().length > 0 || pendingFile) && !isStreaming && selectedId;

  const handleAnalyze = async () => {
    if (!canSend) return;
    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;
    setIsStreaming(true);
    setStreamingText("");
    setLastSummary(null);
    setStages(STAGE_NAMES.map((name, i) => ({ stage: i + 1, name, status: "pending" })));

    const content = text.trim();
    setText("");

    const multimedia = pendingFile
      ? { type: pendingFile.type as "image" | "voice" | "file", data: pendingFile.data, filename: pendingFile.name }
      : undefined;
    setPendingFile(null);

    try {
      await sendSse.mutateAsync({
        id: selectedId!,
        input: { content: content || undefined, multimedia },
        signal: ac.signal,
        onToken: (t) => setStreamingText((prev) => (prev || "") + t),
        onSummary: (data) => {
          const d = data as Record<string, unknown>;
          setLastSummary({
            createdNodes: (d.createdNodes as number) ?? 0,
            createdEdges: (d.createdEdges as number) ?? 0,
            createdStatements: (d.createdStatements as number) ?? 0,
            contradictions: (d.contradictions as number) ?? 0,
            temporalAnnotations: (d.temporalAnnotations as number) ?? 0,
            swrlInferences: (d.swrlInferences as number) ?? 0,
            webSearches: (d.webSearches as number) ?? 0,
            summary: (d.summary as string) ?? "Complete",
          });
          onGraphUpdated?.();
        },
        onDone: () => {
          setIsStreaming(false);
          abortRef.current = null;
          setStreamingText("");
          onGraphUpdated?.();
        },
        onError: (message) => {
          setIsStreaming(false);
          abortRef.current = null;
          toast({ title: "Error", description: message, variant: "destructive" });
        },
        onStage: (stageData: { stage: number; name: string; status: string }) => {
          setStages((prev) =>
            prev.map((s) =>
              s.stage === stageData.stage
                ? { ...s, status: stageData.status as StageInfo["status"] }
                : s
            )
          );
        },
      });
    } catch (e: any) {
      setIsStreaming(false);
      abortRef.current = null;
      toast({ title: "Failed", description: e?.message ?? "Unknown error", variant: "destructive" });
    }
  };

  const handleFileSelect = async (file: File, type: "file" | "image" | "voice") => {
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = (reader.result as string).split(",")[1] || "";
      setPendingFile({ name: file.name, type, data: base64 });
    };
    reader.readAsDataURL(file);
  };

  const activeStageCount = stages.filter((s) => s.status === "complete").length;
  const showStages = isStreaming || (stages.length > 0 && activeStageCount > 0 && activeStageCount < 8);

  return (
    <div className="h-full flex flex-col overflow-hidden rounded-md border border-border bg-card">
      <div className="flex items-center justify-between gap-1 px-1.5 py-1 border-b border-border shrink-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <Brain className="h-3 w-3 text-accent shrink-0" />
          <span className="text-xs font-medium truncate">OWL Ingestion Agent</span>
          {isStreaming && <span className="h-1.5 w-1.5 rounded-full bg-accent animate-pulse" />}
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="h-5 px-1.5 text-[10px]"
          onClick={async () => {
            try {
              const created = await createConv.mutateAsync({ title: "Embed Session", type: "analyze" });
              onSelectId(created.id);
            } catch (e: any) {
              toast({ title: "Failed", description: e?.message, variant: "destructive" });
            }
          }}
          disabled={createConv.isPending}
          data-testid="btn-new-analyze-conversation"
        >
          {createConv.isPending ? <Loader2 className="h-2.5 w-2.5 animate-spin" /> : <Plus className="h-2.5 w-2.5" />}
          New
        </Button>
      </div>

      <div className="flex items-center gap-0.5 px-1.5 py-0.5 border-b border-border/30 bg-black/10 overflow-x-auto shrink-0">
        {list.isLoading ? (
          <span className="text-[10px] text-muted-foreground flex items-center gap-1">
            <Loader2 className="h-2.5 w-2.5 animate-spin" /> Loading...
          </span>
        ) : sessions.length === 0 ? (
          <span className="text-[10px] text-muted-foreground">No sessions</span>
        ) : (
          sessions.slice(0, 5).map((c) => (
            <div
              key={c.id}
              className={cn(
                "flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] cursor-pointer whitespace-nowrap",
                c.id === selectedId ? "bg-accent/20 text-accent" : "hover:bg-secondary text-muted-foreground"
              )}
              onClick={() => onSelectId(c.id)}
              data-testid={`analyze-conv-${c.id}`}
            >
              <span className="truncate max-w-[60px]">{c.title}</span>
              <button
                className="h-3.5 w-3.5 rounded flex items-center justify-center hover:bg-destructive/20 hover:text-destructive"
                onClick={(e) => { e.stopPropagation(); setConfirmDelete(c); }}
                data-testid={`btn-del-analyze-${c.id}`}
              >
                <Trash2 className="h-2 w-2" />
              </button>
            </div>
          ))
        )}
      </div>

      {showStages && (
        <div className="px-1.5 py-1 border-b border-border/30 bg-black/5 shrink-0" data-testid="stage-progress-panel">
          <div className="text-[9px] font-medium text-muted-foreground mb-0.5">
            ReACT Pipeline ({activeStageCount}/8)
          </div>
          <div className="grid grid-cols-4 gap-0.5">
            {stages.map((s) => (
              <div
                key={s.stage}
                className={cn(
                  "flex items-center gap-0.5 px-1 py-0.5 rounded text-[8px] truncate",
                  s.status === "complete" && "text-green-400",
                  s.status === "running" && "text-accent",
                  s.status === "error" && "text-destructive",
                  s.status === "pending" && "text-muted-foreground/50"
                )}
                data-testid={`stage-${s.stage}`}
              >
                {s.status === "complete" && <CheckCircle2 className="h-2.5 w-2.5 shrink-0" />}
                {s.status === "running" && <Loader2 className="h-2.5 w-2.5 shrink-0 animate-spin" />}
                {s.status === "error" && <AlertCircle className="h-2.5 w-2.5 shrink-0" />}
                {s.status === "pending" && <Circle className="h-2.5 w-2.5 shrink-0 opacity-30" />}
                <span className="truncate">{s.stage}. {s.name}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto min-h-0 p-1.5 space-y-1.5">
        {conv.isLoading ? (
          <div className="text-[10px] text-muted-foreground flex items-center gap-1 p-1">
            <Loader2 className="h-2.5 w-2.5 animate-spin" /> Loading...
          </div>
        ) : !conv.data ? (
          <div className="text-[10px] text-muted-foreground p-1">Select or create a session.</div>
        ) : messages.length === 0 ? (
          <div className="text-[10px] text-muted-foreground p-1">Paste text or upload content for OWL ingestion.</div>
        ) : (
          messages.map((m, idx) => (
            <ChatMessageBubble
              key={`${m.id}-${idx}`}
              message={m as any}
              isStreaming={m.id === -1}
              data-testid={`analyze-msg-${m.id}`}
            />
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {lastSummary && (
        <div className="mx-1.5 mb-0.5 p-1.5 rounded-md bg-accent/10 border border-accent/20 shrink-0" data-testid="ingestion-summary">
          <div className="text-[10px] font-medium text-accent mb-0.5">
            OWL Ingestion Complete
          </div>
          <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[9px] text-muted-foreground">
            <span>Nodes: +{lastSummary.createdNodes}</span>
            <span>Edges: +{lastSummary.createdEdges}</span>
            <span>Statements: +{lastSummary.createdStatements ?? 0}</span>
            <span>Contradictions: {lastSummary.contradictions ?? 0}</span>
            <span>Temporal: {lastSummary.temporalAnnotations ?? 0}</span>
            <span>SWRL: {lastSummary.swrlInferences ?? 0}</span>
            {(lastSummary.webSearches ?? 0) > 0 && (
              <span className="col-span-2">Web searches: {lastSummary.webSearches}</span>
            )}
          </div>
          <div className="text-[9px] text-muted-foreground mt-0.5 line-clamp-2">{lastSummary.summary}</div>
        </div>
      )}

      <div className="p-1.5 border-t border-border/50 bg-black/20 shrink-0">
        {pendingFile && (
          <div className="mb-1 flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-accent/10 border border-accent/20 text-[10px]">
            <Paperclip className="h-2.5 w-2.5 text-accent" />
            <span className="flex-1 truncate">{pendingFile.name}</span>
            <button
              className="h-3.5 w-3.5 rounded flex items-center justify-center hover:bg-destructive/20 hover:text-destructive"
              onClick={() => setPendingFile(null)}
              data-testid="btn-remove-file"
            >
              <X className="h-2 w-2" />
            </button>
          </div>
        )}

        <div className="flex gap-1">
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste text or notes for OWL ingestion..."
            className="min-h-[28px] max-h-[48px] resize-none rounded-md bg-background/50 border border-border/60 flex-1 text-[11px] py-1.5 px-2"
            disabled={!selectedId}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleAnalyze();
              }
            }}
            data-testid="input-analyze-content"
          />
          <div className="flex flex-col gap-1">
            <Button
              size="sm"
              onClick={handleAnalyze}
              disabled={!canSend}
              className="h-7 px-2 rounded-md bg-accent text-accent-foreground text-[11px]"
              data-testid="btn-analyze-embed"
            >
              <Sparkles className="h-3 w-3 mr-0.5" />
              Ingest
            </Button>
            <div className="flex gap-0.5">
              <input ref={fileRef} type="file" accept=".txt,.md,.json,.ttl,.csv" className="hidden"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFileSelect(f, "file"); if (fileRef.current) fileRef.current.value = ""; }}
                data-testid="input-file-hidden"
              />
              <input ref={imageRef} type="file" accept="image/*" className="hidden"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFileSelect(f, "image"); if (imageRef.current) imageRef.current.value = ""; }}
                data-testid="input-image-hidden"
              />
              <Button size="icon" variant="ghost" onClick={() => fileRef.current?.click()} disabled={!selectedId || isStreaming} aria-label="Attach file" data-testid="btn-attach-file">
                <Paperclip className="h-3 w-3" aria-hidden="true" />
              </Button>
              <Button size="icon" variant="ghost" onClick={() => imageRef.current?.click()} disabled={!selectedId || isStreaming} aria-label="Attach image" data-testid="btn-attach-image">
                <Image className="h-3 w-3" aria-hidden="true" />
              </Button>
              <Button size="icon" variant="ghost" disabled={!selectedId || isStreaming}
                onClick={() => toast({ title: "Voice", description: "Voice recording coming soon." })} aria-label="Record voice" data-testid="btn-attach-voice"
              >
                <Mic className="h-2.5 w-2.5" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={!!confirmDelete}
        onOpenChange={(o) => (!o ? setConfirmDelete(null) : undefined)}
        title="Delete session?"
        description="This will permanently remove the session and all its messages."
        confirmText={delConv.isPending ? "Deleting..." : "Delete"}
        destructive
        onConfirm={async () => {
          if (!confirmDelete) return;
          try {
            await delConv.mutateAsync(confirmDelete.id);
            toast({ title: "Deleted", description: `Session removed.` });
            if (selectedId === confirmDelete.id) {
              onSelectId(list.data?.[0]?.id ?? 0);
            }
            setConfirmDelete(null);
          } catch (e: any) {
            toast({ title: "Failed", description: e?.message, variant: "destructive" });
          }
        }}
        data-testid="dlg-del-analyze"
      />
    </div>
  );
}
