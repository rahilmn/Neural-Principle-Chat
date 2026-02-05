import { useEffect, useMemo, useRef, useState } from "react";
import { Plus, Trash2, Brain, Loader2, Sparkles, Paperclip, Image, Mic, X } from "lucide-react";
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

export default function EmbedAnalyzePanel({
  selectedId,
  onSelectId,
  onGraphUpdated,
}: {
  selectedId: number | null;
  onSelectId: (id: number) => void;
  onGraphUpdated?: () => void;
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
  const [lastSummary, setLastSummary] = useState<{ createdNodes: number; createdEdges: number; summary: string } | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const sessions = list.data ?? [];

  useEffect(() => {
    if (!selectedId && sessions.length > 0) {
      onSelectId(sessions[0].id);
    }
  }, [sessions, selectedId, onSelectId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [conv.data?.messages, streamingText]);

  const messages = useMemo(() => {
    const base = conv.data?.messages ?? [];
    if (!isStreaming) return base;
    return [
      ...base,
      {
        id: -1,
        conversationId: selectedId ?? -1,
        role: "assistant",
        content: streamingText || "Analyzing…",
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
        onSummary: (data) => { setLastSummary(data); onGraphUpdated?.(); },
        onDone: () => { setIsStreaming(false); abortRef.current = null; setStreamingText(""); onGraphUpdated?.(); },
        onError: (message) => { setIsStreaming(false); abortRef.current = null; toast({ title: "Error", description: message, variant: "destructive" }); },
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

  return (
    <div className="h-full flex flex-col overflow-hidden rounded-xl border border-card-border/70 bg-card/50">
      <div className="flex items-center justify-between gap-2 px-2 py-1.5 border-b border-border/50 bg-gradient-to-b from-white/5 to-transparent shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Brain className="h-4 w-4 text-accent shrink-0" />
          <span className="text-sm font-medium truncate">Embed & Analyze</span>
          {isStreaming && (
            <span className="text-xs text-accent flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-accent animate-pulse" />
            </span>
          )}
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="h-6 px-2 text-xs"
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
          {createConv.isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Plus className="h-3 w-3" />}
          New
        </Button>
      </div>

      <div className="flex items-center gap-1 px-2 py-1 border-b border-border/30 bg-black/10 overflow-x-auto shrink-0">
        {list.isLoading ? (
          <span className="text-xs text-muted-foreground flex items-center gap-1">
            <Loader2 className="h-3 w-3 animate-spin" /> Loading…
          </span>
        ) : sessions.length === 0 ? (
          <span className="text-xs text-muted-foreground">No sessions</span>
        ) : (
          sessions.slice(0, 5).map((c) => (
            <div
              key={c.id}
              className={cn(
                "flex items-center gap-1 px-2 py-0.5 rounded text-xs cursor-pointer whitespace-nowrap",
                c.id === selectedId ? "bg-accent/20 text-accent" : "hover:bg-white/5 text-muted-foreground"
              )}
              onClick={() => onSelectId(c.id)}
              data-testid={`analyze-conv-${c.id}`}
            >
              <span className="truncate max-w-[80px]">{c.title}</span>
              <button
                className="h-4 w-4 rounded flex items-center justify-center hover:bg-destructive/20 hover:text-destructive"
                onClick={(e) => { e.stopPropagation(); setConfirmDelete(c); }}
                data-testid={`btn-del-analyze-${c.id}`}
              >
                <Trash2 className="h-2.5 w-2.5" />
              </button>
            </div>
          ))
        )}
      </div>

      <div className="flex-1 overflow-y-auto min-h-0 p-2 space-y-2">
        {conv.isLoading ? (
          <div className="text-xs text-muted-foreground flex items-center gap-1 p-2">
            <Loader2 className="h-3 w-3 animate-spin" /> Loading…
          </div>
        ) : !conv.data ? (
          <div className="text-xs text-muted-foreground p-2">Select or create a session.</div>
        ) : messages.length === 0 ? (
          <div className="text-xs text-muted-foreground p-2">Paste text or upload content to embed into the graph.</div>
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
        <div className="mx-2 mb-1 p-1.5 rounded-lg bg-accent/10 border border-accent/20 shrink-0">
          <div className="text-xs font-medium text-accent">
            +{lastSummary.createdNodes} nodes, +{lastSummary.createdEdges} edges
          </div>
          <div className="text-xs text-muted-foreground line-clamp-1">{lastSummary.summary}</div>
        </div>
      )}

      <div className="p-2 border-t border-border/50 bg-black/20 shrink-0">
        {pendingFile && (
          <div className="mb-1.5 flex items-center gap-1.5 px-2 py-1 rounded-lg bg-accent/10 border border-accent/20 text-xs">
            <Paperclip className="h-3 w-3 text-accent" />
            <span className="flex-1 truncate">{pendingFile.name}</span>
            <button
              className="h-4 w-4 rounded flex items-center justify-center hover:bg-destructive/20 hover:text-destructive"
              onClick={() => setPendingFile(null)}
              data-testid="btn-remove-file"
            >
              <X className="h-2.5 w-2.5" />
            </button>
          </div>
        )}

        <div className="flex gap-1.5">
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste text, notes, transcripts…"
            className="min-h-[36px] max-h-[60px] resize-none rounded-lg bg-background/50 border border-border/60 flex-1 text-xs py-2"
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
              className="h-9 px-2 rounded-lg bg-accent text-accent-foreground text-xs"
              data-testid="btn-analyze-embed"
            >
              <Sparkles className="h-3.5 w-3.5 mr-1" />
              Go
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
              <Button size="icon" variant="ghost" className="h-6 w-6 rounded" onClick={() => fileRef.current?.click()} disabled={!selectedId || isStreaming} data-testid="btn-attach-file">
                <Paperclip className="h-3 w-3" />
              </Button>
              <Button size="icon" variant="ghost" className="h-6 w-6 rounded" onClick={() => imageRef.current?.click()} disabled={!selectedId || isStreaming} data-testid="btn-attach-image">
                <Image className="h-3 w-3" />
              </Button>
              <Button size="icon" variant="ghost" className="h-6 w-6 rounded" disabled={!selectedId || isStreaming}
                onClick={() => toast({ title: "Voice", description: "Voice recording coming soon." })} data-testid="btn-attach-voice"
              >
                <Mic className="h-3 w-3" />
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
        confirmText={delConv.isPending ? "Deleting…" : "Delete"}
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
