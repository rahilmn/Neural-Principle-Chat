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
        "flex gap-3",
        isUser ? "justify-end" : "justify-start",
      )}
      data-testid={dataTestId}
    >
      {!isUser ? (
        <div className="mt-1 h-8 w-8 rounded-2xl bg-gradient-to-br from-primary/25 to-white/5 ring-1 ring-white/10 grid place-items-center shadow-sm shadow-black/50">
          <Bot className="h-4 w-4 text-primary" />
        </div>
      ) : null}

      <div
        className={cn(
          "max-w-[85%] rounded-2xl border px-4 py-3 shadow-sm shadow-black/50",
          isUser
            ? "bg-gradient-to-br from-primary/16 to-primary/6 border-primary/20"
            : "bg-white/4 border-card-border/80",
        )}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="text-xs font-semibold text-muted-foreground">
            {isUser ? "You" : "Assistant"}
            {isStreaming ? (
              <span className="ml-2 inline-flex items-center gap-1 text-primary">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
                streaming
              </span>
            ) : null}
          </div>
          <div className="text-[11px] text-muted-foreground/80">
            {message.createdAt
              ? formatDistanceToNow(new Date(message.createdAt), {
                  addSuffix: true,
                })
              : ""}
          </div>
        </div>

        <div className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">
          {message.content}
        </div>
      </div>

      {isUser ? (
        <div className="mt-1 h-8 w-8 rounded-2xl bg-white/5 ring-1 ring-white/10 grid place-items-center shadow-sm shadow-black/50">
          <User className="h-4 w-4 text-foreground/80" />
        </div>
      ) : null}
    </div>
  );
}
