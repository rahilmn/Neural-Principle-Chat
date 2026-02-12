import { useEffect, useMemo, useRef, useState } from "react";
import { Plus, Trash2, MessageSquareText, Loader2, Send, Globe, ArrowRight } from "lucide-react";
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

export default function QueryChatPanel({
  selectedId,
  onSelectId,
  onEmbedWebData,
}: {
  selectedId: number | null;
  onSelectId: (id: number) => void;
  onEmbedWebData?: (content: string) => void;
}) {
  const { toast } = useToast();
  const [confirmDelete, setConfirmDelete] = useState<null | Conversation>(null);
  const [text, setText] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const list = useConversations("query");
  const conv = useConversation(selectedId);
  const createConv = useCreateConversation();
  const delConv = useDeleteConversation();
  const sendSse = useSendMessageSse();

  const [streamingText, setStreamingText] = useState<string>("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [isWebSearching, setIsWebSearching] = useState(false);
  const [webDataContent, setWebDataContent] = useState<string | null>(null);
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
        content: streamingText || (isWebSearching ? "Searching the web..." : "Querying knowledge graph..."),
        createdAt: new Date().toISOString(),
      } as any,
    ];
  }, [conv.data?.messages, isStreaming, streamingText, selectedId, isWebSearching]);

  const canSend = text.trim().length > 0 && !isStreaming && selectedId;

  const handleSend = async () => {
    if (!canSend) return;
    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;
    setIsStreaming(true);
    setStreamingText("");
    setIsWebSearching(false);
    setWebDataContent(null);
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
          setIsWebSearching(false);
          abortRef.current = null;
          setStreamingText("");
        },
        onError: (message) => {
          setIsStreaming(false);
          setIsWebSearching(false);
          abortRef.current = null;
          toast({ title: "Error", description: message, variant: "destructive" });
        },
        onWebSearch: (data) => {
          setIsWebSearching(data.status === "searching");
        },
        onWebDataFetched: (data) => {
          setWebDataContent(data.webContent);
        },
      });
    } catch (e: any) {
      setIsStreaming(false);
      setIsWebSearching(false);
      abortRef.current = null;
      toast({ title: "Failed", description: e?.message ?? "Unknown error", variant: "destructive" });
    }
  };

  const handleEmbedResponse = (action: "yes" | "no") => {
    if (action === "no" || !webDataContent) {
      setWebDataContent(null);
      return;
    }
    if (onEmbedWebData && webDataContent) {
      onEmbedWebData(webDataContent);
      toast({
        title: "Sending to Embed agent",
        description: "The web-fetched data is being ingested into the knowledge graph.",
      });
    }
    setWebDataContent(null);
  };

  return (
    <div className="h-full flex flex-col overflow-hidden rounded-xl border border-card-border/70 bg-card/50">
      <div className="flex items-center justify-between gap-1 px-1.5 py-1 border-b border-border/50 bg-gradient-to-b from-white/5 to-transparent shrink-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <MessageSquareText className="h-3 w-3 text-primary shrink-0" />
          <span className="text-xs font-medium truncate">Query</span>
          {isStreaming && <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />}
          {isWebSearching && (
            <span className="flex items-center gap-0.5 text-[9px] text-accent">
              <Globe className="h-2.5 w-2.5 animate-spin" />
              Web
            </span>
          )}
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="h-5 px-1.5 text-[10px]"
          onClick={async () => {
            try {
              const created = await createConv.mutateAsync({ title: "Query Session", type: "query" });
              onSelectId(created.id);
            } catch (e: any) {
              toast({ title: "Failed", description: e?.message, variant: "destructive" });
            }
          }}
          disabled={createConv.isPending}
          data-testid="btn-new-query-conversation"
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
                c.id === selectedId ? "bg-primary/20 text-primary" : "hover:bg-white/5 text-muted-foreground"
              )}
              onClick={() => onSelectId(c.id)}
              data-testid={`query-conv-${c.id}`}
            >
              <span className="truncate max-w-[60px]">{c.title}</span>
              <button
                className="h-3.5 w-3.5 rounded flex items-center justify-center hover:bg-destructive/20 hover:text-destructive"
                onClick={(e) => { e.stopPropagation(); setConfirmDelete(c); }}
                data-testid={`btn-del-query-${c.id}`}
              >
                <Trash2 className="h-2 w-2" />
              </button>
            </div>
          ))
        )}
      </div>

      <div className="flex-1 overflow-y-auto min-h-0 p-1.5 space-y-1.5">
        {conv.isLoading ? (
          <div className="text-[10px] text-muted-foreground flex items-center gap-1 p-1">
            <Loader2 className="h-2.5 w-2.5 animate-spin" /> Loading...
          </div>
        ) : !conv.data ? (
          <div className="text-[10px] text-muted-foreground p-1">Select or create a session.</div>
        ) : messages.length === 0 ? (
          <div className="text-[10px] text-muted-foreground p-1">No messages yet.</div>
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
        <div ref={messagesEndRef} />
      </div>

      {webDataContent && !isStreaming && (
        <div className="mx-1.5 mb-0.5 p-1.5 rounded-md bg-accent/10 border border-accent/20 shrink-0" data-testid="web-embed-prompt">
          <div className="text-[10px] font-medium text-accent mb-1 flex items-center gap-1">
            <Globe className="h-3 w-3" />
            New web data available for embedding
          </div>
          <div className="text-[9px] text-muted-foreground mb-1.5">
            Send web-fetched information to the Embed agent to add it to the knowledge graph?
          </div>
          <div className="flex items-center gap-1">
            <Button
              size="sm"
              className="h-5 px-2 text-[9px] bg-accent text-accent-foreground"
              onClick={() => handleEmbedResponse("yes")}
              data-testid="btn-embed-yes"
            >
              <ArrowRight className="h-2.5 w-2.5 mr-0.5" />
              Yes, embed data
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="h-5 px-2 text-[9px]"
              onClick={() => handleEmbedResponse("no")}
              data-testid="btn-embed-skip"
            >
              No thanks
            </Button>
          </div>
        </div>
      )}

      <div className="p-1.5 border-t border-border/50 bg-black/20 shrink-0">
        <div className="flex gap-1">
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Ask about the graph..."
            className="min-h-[28px] max-h-[48px] resize-none rounded-md bg-background/50 border border-border/60 flex-1 text-[11px] py-1.5 px-2"
            disabled={!selectedId}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            data-testid="input-query-message"
          />
          <Button
            size="sm"
            onClick={handleSend}
            disabled={!canSend}
            className="h-7 px-2 rounded-md bg-primary text-primary-foreground"
            data-testid="btn-query-send"
          >
            <Send className="h-3 w-3" />
          </Button>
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
        data-testid="dlg-del-query"
      />
    </div>
  );
}
