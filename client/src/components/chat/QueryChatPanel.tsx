import { useEffect, useMemo, useRef, useState } from "react";
import { Plus, Trash2, MessageSquareText, Loader2, Send, X } from "lucide-react";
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

export default function QueryChatPanel({
  selectedId,
  onSelectId,
}: {
  selectedId: number | null;
  onSelectId: (id: number) => void;
}) {
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<null | Conversation>(null);
  const [text, setText] = useState("");

  const list = useConversations("query");
  const conv = useConversation(selectedId);
  const createConv = useCreateConversation();
  const delConv = useDeleteConversation();
  const sendSse = useSendMessageSse();

  const [streamingText, setStreamingText] = useState<string>("");
  const [isStreaming, setIsStreaming] = useState(false);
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
        content: streamingText || "…",
        createdAt: new Date().toISOString(),
      } as any,
    ];
  }, [conv.data?.messages, isStreaming, streamingText, selectedId]);

  const canSend = text.trim().length > 0 && !isStreaming && selectedId;

  const handleSend = async () => {
    if (!canSend) return;

    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;

    setIsStreaming(true);
    setStreamingText("");

    const content = text.trim();
    setText("");

    try {
      await sendSse.mutateAsync({
        id: selectedId!,
        input: { content },
        signal: ac.signal,
        onToken: (t) => setStreamingText((prev) => (prev || "") + t),
        onDone: () => {
          setIsStreaming(false);
          abortRef.current = null;
          setStreamingText("");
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
        title: "Failed to send",
        description: e?.message ?? "Unknown error",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="h-full flex flex-col overflow-hidden">
      <div className="glass-panel p-3 border-card-border/70 flex-1 flex flex-col min-h-0 overflow-hidden">
        <div className="flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <h2 className="text-lg leading-none">
              <span className="text-grad">Query Chat</span>
            </h2>
            <p className="mt-1 text-xs text-muted-foreground leading-relaxed truncate">
              Ask questions about the knowledge graph.
            </p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            className="rounded-xl shrink-0"
            onClick={async () => {
              const title = newTitle.trim() || "Query Session";
              try {
                const created = await createConv.mutateAsync({ title, type: "query" });
                onSelectId(created.id);
                setNewTitle("");
                toast({ title: "Created", description: `Opened "${created.title}".` });
              } catch (e: any) {
                toast({ title: "Failed", description: e?.message, variant: "destructive" });
              }
            }}
            disabled={createConv.isPending}
            data-testid="btn-new-query-conversation"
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
            data-testid="input-query-search"
          />
          <Input
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="New title…"
            className="h-8 text-sm rounded-xl bg-background/40 border border-border/80"
            data-testid="input-query-title"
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
                            ? "bg-primary/12 border-primary/20"
                            : "bg-transparent border-transparent hover:bg-white/4",
                        )}
                        onClick={() => onSelectId(c.id)}
                        data-testid={`query-conv-${c.id}`}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => e.key === "Enter" && onSelectId(c.id)}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <MessageSquareText className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                            <span className="truncate">{c.title}</span>
                          </div>
                          <button
                            className="h-6 w-6 rounded-md flex items-center justify-center hover:bg-destructive/10 hover:text-destructive shrink-0"
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmDelete(c);
                            }}
                            data-testid={`btn-del-query-${c.id}`}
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
              <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Messages</span>
              {isStreaming && (
                <span className="inline-flex items-center gap-1.5 text-xs text-primary">
                  <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
                  Streaming…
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
                  <div className="p-2 text-xs text-muted-foreground">No messages yet.</div>
                ) : (
                  messages.map((m, idx) => (
                    <ChatMessageBubble
                      key={`${m.id}-${idx}`}
                      message={m as any}
                      isStreaming={m.id === -1}
                      data-testid={`query-msg-${m.id}`}
                    />
                  ))
                )}
              </div>
            </div>

            <div className="p-2 border-t border-border/60 bg-gradient-to-b from-transparent to-black/20 shrink-0">
              <div className="flex gap-2">
                <Textarea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Ask about the knowledge graph…"
                  className="min-h-[48px] max-h-[80px] resize-none rounded-xl bg-background/40 border border-border/80 flex-1 text-sm"
                  disabled={!selectedId}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                      e.preventDefault();
                      handleSend();
                    }
                  }}
                  data-testid="input-query-message"
                />
                <div className="flex flex-col gap-1">
                  <Button
                    size="sm"
                    onClick={handleSend}
                    disabled={!canSend}
                    className={cn(
                      "rounded-xl flex-1",
                      "bg-gradient-to-r from-primary/95 to-primary/70 text-primary-foreground",
                    )}
                    data-testid="btn-query-send"
                  >
                    <Send className="h-4 w-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    className="rounded-xl flex-1"
                    onClick={() => setText("")}
                    disabled={text.length === 0}
                    data-testid="btn-query-clear"
                  >
                    <X className="h-4 w-4" />
                  </Button>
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
        data-testid="dlg-del-query"
      />
    </div>
  );
}
