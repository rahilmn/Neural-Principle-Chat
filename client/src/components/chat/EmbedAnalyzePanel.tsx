import { useEffect, useMemo, useRef, useState } from "react";
import { Plus, Trash2, Brain, Loader2, Sparkles, X, Paperclip, Image, Mic } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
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
  const [search, setSearch] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<null | Conversation>(null);
  const [text, setText] = useState("");
  const [pendingFile, setPendingFile] = useState<{ name: string; type: string; data: string } | null>(null);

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

  const filtered = useMemo(() => {
    const items = list.data ?? [];
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter((c) => c.title.toLowerCase().includes(q));
  }, [list.data, search]);

  useEffect(() => {
    if (!selectedId && (list.data?.length ?? 0) > 0) {
      onSelectId(list.data![0].id);
    }
  }, [list.data, selectedId, onSelectId]);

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
      ? {
          type: pendingFile.type as "image" | "voice" | "file",
          data: pendingFile.data,
          filename: pendingFile.name,
        }
      : undefined;
    setPendingFile(null);

    try {
      await sendSse.mutateAsync({
        id: selectedId!,
        input: { content: content || undefined, multimedia },
        signal: ac.signal,
        onToken: (t) => setStreamingText((prev) => (prev || "") + t),
        onSummary: (data) => {
          setLastSummary(data);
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
          toast({
            title: "Error",
            description: message,
            variant: "destructive",
          });
        },
      });
    } catch (e: any) {
      setIsStreaming(false);
      abortRef.current = null;
      toast({
        title: "Failed",
        description: e?.message ?? "Unknown error",
        variant: "destructive",
      });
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
    <div className="h-full flex flex-col overflow-hidden">
      <div className="glass-panel p-3 border-card-border/70 flex-1 flex flex-col min-h-0 overflow-hidden">
        <div className="flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <h2 className="text-lg leading-none">
              <span className="text-grad">Embed & Analyze</span>
            </h2>
            <p className="mt-1 text-xs text-muted-foreground leading-relaxed truncate">
              Add text, images, voice, or files to the graph.
            </p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            className="rounded-xl shrink-0"
            onClick={async () => {
              const title = newTitle.trim() || "Embed Session";
              try {
                const created = await createConv.mutateAsync({ title, type: "analyze" });
                onSelectId(created.id);
                setNewTitle("");
                toast({ title: "Created", description: `Opened "${created.title}".` });
              } catch (e: any) {
                toast({ title: "Failed", description: e?.message, variant: "destructive" });
              }
            }}
            disabled={createConv.isPending}
            data-testid="btn-new-analyze-conversation"
          >
            {createConv.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            New
          </Button>
        </div>

        <div className="mt-2 grid grid-cols-2 gap-2 shrink-0">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search…"
            className="h-8 text-sm rounded-xl bg-background/40 border border-border/80"
            data-testid="input-analyze-search"
          />
          <Input
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="New title…"
            className="h-8 text-sm rounded-xl bg-background/40 border border-border/80"
            data-testid="input-analyze-title"
          />
        </div>

        <Separator className="my-2 bg-border/60 shrink-0" />

        <div className="flex-1 grid grid-cols-1 lg:grid-cols-[160px_1fr] gap-2 min-h-0 overflow-hidden">
          <div className="rounded-xl border border-card-border/70 bg-white/3 overflow-hidden flex flex-col">
            <div className="px-2 py-1.5 text-xs font-semibold uppercase tracking-widest text-muted-foreground bg-gradient-to-b from-white/6 to-transparent">
              Sessions
            </div>
            <ScrollArea className="flex-1">
              <div className="p-1.5 space-y-1">
                {list.isLoading ? (
                  <div className="p-2 text-xs text-muted-foreground flex items-center gap-2">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    Loading…
                  </div>
                ) : filtered.length === 0 ? (
                  <div className="p-2 text-xs text-muted-foreground">No sessions.</div>
                ) : (
                  filtered.map((c) => {
                    const active = c.id === selectedId;
                    return (
                      <div
                        key={c.id}
                        className={cn(
                          "w-full text-left rounded-lg px-2 py-1.5 transition-all border text-sm cursor-pointer",
                          active
                            ? "bg-accent/12 border-accent/20"
                            : "bg-transparent border-transparent hover:bg-white/4",
                        )}
                        onClick={() => onSelectId(c.id)}
                        data-testid={`analyze-conv-${c.id}`}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => e.key === "Enter" && onSelectId(c.id)}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <Brain className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                            <span className="truncate">{c.title}</span>
                          </div>
                          <button
                            className="h-6 w-6 rounded-md flex items-center justify-center hover:bg-destructive/10 hover:text-destructive shrink-0"
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmDelete(c);
                            }}
                            data-testid={`btn-del-analyze-${c.id}`}
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </ScrollArea>
          </div>

          <div className="rounded-xl border border-card-border/70 bg-white/3 overflow-hidden flex flex-col min-h-0">
            <div className="px-2 py-1 flex items-center justify-between bg-gradient-to-b from-white/6 to-transparent shrink-0">
              <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Analysis</span>
              {isStreaming && (
                <span className="inline-flex items-center gap-1.5 text-xs text-accent">
                  <span className="h-1.5 w-1.5 rounded-full bg-accent animate-pulse" />
                  Processing…
                </span>
              )}
            </div>

            <div className="flex-1 overflow-y-auto min-h-0">
              <div className="p-2 space-y-2">
                {conv.isLoading ? (
                  <div className="p-2 text-xs text-muted-foreground flex items-center gap-2">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    Loading…
                  </div>
                ) : !conv.data ? (
                  <div className="p-2 text-xs text-muted-foreground">Select a session.</div>
                ) : messages.length === 0 ? (
                  <div className="p-2 text-xs text-muted-foreground">
                    Paste text or upload content to embed into the graph.
                  </div>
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
              </div>
            </div>

            {lastSummary && (
              <div className="mx-2 mb-1 p-2 rounded-lg bg-accent/10 border border-accent/20 shrink-0">
                <div className="text-xs font-semibold text-accent">
                  +{lastSummary.createdNodes} nodes, +{lastSummary.createdEdges} edges
                </div>
                <div className="text-xs text-muted-foreground mt-1 line-clamp-2">
                  {lastSummary.summary}
                </div>
              </div>
            )}

            <div className="p-2 border-t border-border/60 bg-gradient-to-b from-transparent to-black/20 shrink-0">
              {pendingFile && (
                <div className="mb-2 flex items-center gap-2 p-1.5 rounded-lg bg-accent/10 border border-accent/20">
                  <Paperclip className="h-3.5 w-3.5 text-accent" />
                  <span className="text-xs flex-1 truncate">{pendingFile.name}</span>
                  <button
                    className="h-5 w-5 rounded flex items-center justify-center hover:bg-destructive/10 hover:text-destructive"
                    onClick={() => setPendingFile(null)}
                    data-testid="btn-remove-file"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              )}

              <div className="flex gap-2">
                <Textarea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Paste text, notes, transcripts…"
                  className="min-h-[48px] max-h-[80px] resize-none rounded-xl bg-background/40 border border-border/80 flex-1 text-sm"
                  disabled={!selectedId}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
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
                    className={cn(
                      "rounded-xl",
                      "bg-gradient-to-r from-accent/95 to-accent/65 text-accent-foreground",
                    )}
                    data-testid="btn-analyze-embed"
                  >
                    <Sparkles className="h-4 w-4" />
                    Analyze
                  </Button>
                  <div className="flex gap-1">
                    <input
                      ref={fileRef}
                      type="file"
                      accept=".txt,.md,.json,.ttl,.csv"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleFileSelect(file, "file");
                        if (fileRef.current) fileRef.current.value = "";
                      }}
                      data-testid="input-file-hidden"
                    />
                    <input
                      ref={imageRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleFileSelect(file, "image");
                        if (imageRef.current) imageRef.current.value = "";
                      }}
                      data-testid="input-image-hidden"
                    />
                    <Button
                      size="icon"
                      variant="secondary"
                      className="rounded-lg h-7 w-7"
                      onClick={() => fileRef.current?.click()}
                      disabled={!selectedId || isStreaming}
                      data-testid="btn-attach-file"
                    >
                      <Paperclip className="h-3 w-3" />
                    </Button>
                    <Button
                      size="icon"
                      variant="secondary"
                      className="rounded-lg h-7 w-7"
                      onClick={() => imageRef.current?.click()}
                      disabled={!selectedId || isStreaming}
                      data-testid="btn-attach-image"
                    >
                      <Image className="h-3 w-3" />
                    </Button>
                    <Button
                      size="icon"
                      variant="secondary"
                      className="rounded-lg h-7 w-7"
                      disabled={!selectedId || isStreaming}
                      onClick={() => {
                        toast({
                          title: "Voice recording",
                          description: "Voice recording feature coming soon. For now, paste a transcript.",
                        });
                      }}
                      data-testid="btn-attach-voice"
                    >
                      <Mic className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              </div>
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
