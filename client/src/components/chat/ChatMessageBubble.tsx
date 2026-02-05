import { cn } from "@/lib/utils";
import { Bot, User } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import type { Message } from "@shared/schema";

export default function ChatMessageBubble({
  message,
  isStreaming,
  "data-testid": dataTestId,
}: {
  message: Message & { createdAt?: any };
  isStreaming?: boolean;
  "data-testid"?: string;
}) {
  const isUser = message.role === "user";

  return (
    <div
      className={cn(
        "flex gap-2",
        isUser ? "justify-end" : "justify-start",
      )}
      data-testid={dataTestId}
    >
      {!isUser ? (
        <div className="mt-0.5 h-6 w-6 rounded-xl bg-gradient-to-br from-primary/25 to-white/5 ring-1 ring-white/10 grid place-items-center shadow-sm shadow-black/50 shrink-0">
          <Bot className="h-3 w-3 text-primary" />
        </div>
      ) : null}

      <div
        className={cn(
          "max-w-[85%] rounded-xl border px-3 py-2 shadow-sm shadow-black/50 overflow-hidden",
          isUser
            ? "bg-gradient-to-br from-primary/16 to-primary/6 border-primary/20"
            : "bg-white/4 border-card-border/80",
        )}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="text-[10px] font-semibold text-muted-foreground">
            {isUser ? "You" : "Assistant"}
            {isStreaming ? (
              <span className="ml-1.5 inline-flex items-center gap-1 text-primary">
                <span className="inline-block h-1 w-1 rounded-full bg-primary animate-pulse" />
                streaming
              </span>
            ) : null}
          </div>
          <div className="text-[10px] text-muted-foreground/80">
            {message.createdAt
              ? formatDistanceToNow(new Date(message.createdAt), {
                  addSuffix: true,
                })
              : ""}
          </div>
        </div>

        <div className="mt-1 whitespace-pre-wrap break-words text-xs leading-relaxed text-foreground/90">
          {message.content}
        </div>
      </div>

      {isUser ? (
        <div className="mt-0.5 h-6 w-6 rounded-xl bg-white/5 ring-1 ring-white/10 grid place-items-center shadow-sm shadow-black/50 shrink-0">
          <User className="h-3 w-3 text-foreground/80" />
        </div>
      ) : null}
    </div>
  );
}
