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
        <div className="mt-0.5 h-6 w-6 rounded-md bg-secondary border border-border grid place-items-center shrink-0">
          <Bot className="h-3 w-3 text-primary" />
        </div>
      ) : null}

      <div
        className={cn(
          "max-w-[85%] rounded-md border px-3 py-2 overflow-hidden",
          isUser
            ? "bg-primary/10 border-primary/20"
            : "bg-secondary border-border",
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
        <div className="mt-0.5 h-6 w-6 rounded-md bg-secondary border border-border grid place-items-center shrink-0">
          <User className="h-3 w-3 text-foreground/80" />
        </div>
      ) : null}
    </div>
  );
}
