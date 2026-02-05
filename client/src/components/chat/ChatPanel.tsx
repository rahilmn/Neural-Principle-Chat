import { useEffect, useMemo, useRef, useState } from "react";
import { Plus, Trash2, MessageSquareText, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import ChatComposer from "@/components/chat/ChatComposer";
import ChatMessageBubble from "@/components/chat/ChatMessageBubble";
import { cn } from "@/lib/utils";
import type { Conversation } from "@shared/schema";

export default function ChatPanel({
  selectedId,
  onSelectId,
  onIngestText,
  onIngestFile,
  isIngesting,
}: {
  selectedId: number | null;
  onSelectId: (id: number) => void;
  onIngestText: (text: string, sourceLabel?: string) => void;
  onIngestFile: (file: File, text: string) => void;
  isIngesting?: boolean;
}) {
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<null | Conversation>(null);

  const list = useConversations();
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [list.data]);

  const messages = useMemo(() => {
    const base = conv.data?.messages ?? [];
    if (!isStreaming) return base;
    // Show a live assistant bubble without persisting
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

  return (
    <div className="h-full flex flex-col gap-3 enter-fade-up">
      <div className="glass-panel p-4 border-card-border/70">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-2xl leading-none">
              <span className="text-grad">Chat + Ingest</span>
            </h2>
            <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
              Chat with the agent while feeding documents. The graph refreshes
              automatically after each ingest.
            </p>
          </div>
          <div className="hidden sm:flex items-center gap-2">
            <Button
              variant="secondary"
              className="rounded-xl"
              onClick={async () => {
                const title = newTitle.trim() || "New Conversation";
                try {
                  const created = await createConv.mutateAsync({ title });
                  onSelectId(created.id);
                  setNewTitle("");
                  toast({
                    title: "Conversation created",
                    description: `Opened “${created.title}”.`,
                  });
                } catch (e: any) {
                  toast({
                    title: "Failed to create conversation",
                    description: e?.message ?? "Unknown error",
                    variant: "destructive",
                  });
                }
              }}
              disabled={createConv.isPending}
              data-testid="btn-new-conversation"
            >
              {createConv.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              New
            </Button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search conversations…"
            className="h-11 rounded-xl bg-background/40 border-2 border-border/80 focus:border-primary focus:ring-4 focus:ring-primary/10"
            data-testid="input-conversation-search"
          />
          <Input
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="New conversation title…"
            className="h-11 rounded-xl bg-background/40 border-2 border-border/80 focus:border-accent focus:ring-4 focus:ring-accent/10"
            data-testid="input-new-conversation-title"
          />
        </div>

        <div className="mt-3 sm:hidden">
          <Button
            className="w-full rounded-xl bg-gradient-to-r from-primary/95 to-primary/70 text-primary-foreground shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 hover:-translate-y-0.5 active:translate-y-0 transition-all"
            onClick={async () => {
              const title = newTitle.trim() || "New Conversation";
              try {
                const created = await createConv.mutateAsync({ title });
                onSelectId(created.id);
                setNewTitle("");
              } catch (e: any) {
                toast({
                  title: "Failed to create conversation",
                  description: e?.message ?? "Unknown error",
                  variant: "destructive",
                });
              }
            }}
            disabled={createConv.isPending}
            data-testid="btn-new-conversation-mobile"
          >
            <Plus className="h-4 w-4" />
            Create conversation
          </Button>
        </div>

        <Separator className="my-4 bg-border/60" />

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_2fr] gap-3">
          <div className="rounded-2xl border border-card-border/70 bg-white/3 overflow-hidden">
            <div className="px-3 py-2 flex items-center justify-between bg-gradient-to-b from-white/6 to-transparent">
              <div className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                Conversations
              </div>
              <div className="text-[11px] text-muted-foreground">
                {filtered.length}
              </div>
            </div>

            <ScrollArea className="h-48 lg:h-[320px] subtle-scroll">
              <div className="p-2 space-y-1">
                {list.isLoading ? (
                  <div className="p-3 text-sm text-muted-foreground flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Loading…
                  </div>
                ) : list.error ? (
                  <div className="p-3 text-sm text-destructive">
                    {(list.error as Error).message}
                  </div>
                ) : filtered.length === 0 ? (
                  <div className="p-3 text-sm text-muted-foreground">
                    No conversations yet.
                  </div>
                ) : (
                  filtered.map((c) => {
                    const active = c.id === selectedId;
                    return (
                      <button
                        key={c.id}
                        className={cn(
                          "w-full text-left rounded-xl px-3 py-2 transition-all duration-200 border",
                          active
                            ? "bg-primary/12 border-primary/20 shadow-sm shadow-primary/15"
                            : "bg-transparent border-transparent hover:border-border/70 hover:bg-white/4",
                        )}
                        onClick={() => onSelectId(c.id)}
                        data-testid={`conversation-${c.id}`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <MessageSquareText className="h-4 w-4 text-muted-foreground" />
                              <div className="truncate text-sm font-semibold">
                                {c.title}
                              </div>
                            </div>
                            <div className="mt-1 text-[11px] text-muted-foreground">
                              #{c.id}
                            </div>
                          </div>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-9 w-9 rounded-xl hover:bg-destructive/10 hover:text-destructive"
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmDelete(c);
                            }}
                            data-testid={`btn-delete-conversation-${c.id}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </ScrollArea>
          </div>

          <div className="rounded-2xl border border-card-border/70 bg-white/3 overflow-hidden flex flex-col">
            <div className="px-3 py-2 flex items-center justify-between bg-gradient-to-b from-white/6 to-transparent">
              <div className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                Messages
              </div>
              <div className="flex items-center gap-2">
                {isStreaming ? (
                  <span className="inline-flex items-center gap-2 text-xs text-primary">
                    <span className="pulse-dot h-2 w-2 rounded-full bg-primary relative" />
                    Streaming…
                  </span>
                ) : null}
                <Button
                  variant="secondary"
                  size="sm"
                  className="rounded-xl"
                  onClick={() => {
                    abortRef.current?.abort();
                    abortRef.current = null;
                    setIsStreaming(false);
                    setStreamingText("");
                    toast({
                      title: "Stopped",
                      description: "Streaming response cancelled.",
                    });
                  }}
                  disabled={!isStreaming}
                  data-testid="btn-stop-stream"
                >
                  Stop
                </Button>
              </div>
            </div>

            <ScrollArea className="h-56 lg:h-[320px] subtle-scroll">
              <div className="p-3 space-y-3">
                {conv.isLoading ? (
                  <div className="p-3 text-sm text-muted-foreground flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Loading conversation…
                  </div>
                ) : conv.error ? (
                  <div className="p-3 text-sm text-destructive">
                    {(conv.error as Error).message}
                  </div>
                ) : !conv.data ? (
                  <div className="p-3 text-sm text-muted-foreground">
                    Select a conversation to begin.
                  </div>
                ) : messages.length === 0 ? (
                  <div className="p-3 text-sm text-muted-foreground">
                    No messages yet. Send a prompt to start.
                  </div>
                ) : (
                  messages.map((m, idx) => (
                    <ChatMessageBubble
                      key={`${m.id}-${idx}`}
                      message={m as any}
                      isStreaming={m.id === -1}
                      data-testid={`msg-${m.id}-${idx}`}
                    />
                  ))
                )}
              </div>
            </ScrollArea>

            <div className="p-3 border-t border-border/60 bg-gradient-to-b from-transparent to-black/20">
              <ChatComposer
                onSend={async (content) => {
                  if (!selectedId) {
                    toast({
                      title: "No conversation",
                      description: "Create or select a conversation first.",
                      variant: "destructive",
                    });
                    return;
                  }

                  abortRef.current?.abort();
                  const ac = new AbortController();
                  abortRef.current = ac;

                  setIsStreaming(true);
                  setStreamingText("");

                  try {
                    await sendSse.mutateAsync({
                      id: selectedId,
                      input: { content },
                      signal: ac.signal,
                      onToken: (t) =>
                        setStreamingText((prev) => (prev || "") + t),
                      onDone: () => {
                        setIsStreaming(false);
                        abortRef.current = null;
                        setStreamingText("");
                      },
                      onError: (message) => {
                        setIsStreaming(false);
                        abortRef.current = null;
                        toast({
                          title: "Assistant error",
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
                }}
                onIngestText={(text, sourceLabel) => onIngestText(text, sourceLabel)}
                onIngestFile={(file, text) => onIngestFile(file, text)}
                isSending={sendSse.isPending || isStreaming}
                isIngesting={isIngesting}
                disabled={!selectedId || delConv.isPending}
              />
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={!!confirmDelete}
        onOpenChange={(o) => (!o ? setConfirmDelete(null) : undefined)}
        title="Delete conversation?"
        description="This will permanently remove the conversation and all its messages."
        confirmText={delConv.isPending ? "Deleting…" : "Delete"}
        destructive
        onConfirm={async () => {
          if (!confirmDelete) return;
          try {
            await delConv.mutateAsync(confirmDelete.id);
            toast({
              title: "Deleted",
              description: `Conversation “${confirmDelete.title}” removed.`,
            });
            if (selectedId === confirmDelete.id) {
              onSelectId(list.data?.[0]?.id ?? 0);
            }
            setConfirmDelete(null);
          } catch (e: any) {
            toast({
              title: "Delete failed",
              description: e?.message ?? "Unknown error",
              variant: "destructive",
            });
          }
        }}
        data-testid="dlg-delete-conversation"
      />
    </div>
  );
}
