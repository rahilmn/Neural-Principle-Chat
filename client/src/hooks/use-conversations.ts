import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { z } from "zod";

function parseWithLogging<T>(
  schema: z.ZodSchema<T>,
  data: unknown,
  label: string,
): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    console.error(`[Zod] ${label} validation failed:`, result.error.format());
    throw result.error;
  }
  return result.data;
}

export function useConversations(type?: "query" | "analyze") {
  return useQuery({
    queryKey: [api.conversations.list.path, type ?? "all"],
    queryFn: async () => {
      const url = type
        ? `${api.conversations.list.path}?type=${type}`
        : api.conversations.list.path;
      const res = await fetch(url, {
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to fetch conversations");
      const json = await res.json();
      return parseWithLogging(
        api.conversations.list.responses[200],
        json,
        "conversations.list[200]",
      );
    },
  });
}

export function useConversation(id: number | null) {
  return useQuery({
    queryKey: [api.conversations.get.path, id ?? "null"],
    enabled: typeof id === "number" && Number.isFinite(id),
    queryFn: async () => {
      const url = buildUrl(api.conversations.get.path, { id: id as number });
      const res = await fetch(url, { credentials: "include" });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to fetch conversation");
      const json = await res.json();
      return parseWithLogging(
        api.conversations.get.responses[200],
        json,
        "conversations.get[200]",
      );
    },
  });
}

export type ConversationCreateInput = {
  title?: string;
  type?: "query" | "analyze";
};

export function useCreateConversation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: ConversationCreateInput) => {
      const validated = api.conversations.create.input.parse(input);
      const res = await fetch(api.conversations.create.path, {
        method: api.conversations.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      if (!res.ok) {
        if (res.status === 400) {
          const errJson = await res.json();
          const err = parseWithLogging(
            api.conversations.create.responses[400],
            errJson,
            "conversations.create[400]",
          );
          throw new Error(err.message);
        }
        throw new Error("Failed to create conversation");
      }
      const json = await res.json();
      return parseWithLogging(
        api.conversations.create.responses[201],
        json,
        "conversations.create[201]",
      );
    },
    onSuccess: () => {
      qc.invalidateQueries({ 
        predicate: (query) => 
          Array.isArray(query.queryKey) && 
          query.queryKey[0] === api.conversations.list.path 
      });
    },
  });
}

export function useDeleteConversation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.conversations.delete.path, { id });
      const res = await fetch(url, {
        method: api.conversations.delete.method,
        credentials: "include",
      });
      if (!res.ok) {
        if (res.status === 404) {
          const errJson = await res.json();
          const err = parseWithLogging(
            api.conversations.delete.responses[404],
            errJson,
            "conversations.delete[404]",
          );
          throw new Error(err.message);
        }
        throw new Error("Failed to delete conversation");
      }
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ 
        predicate: (query) => 
          Array.isArray(query.queryKey) && 
          query.queryKey[0] === api.conversations.list.path 
      });
    },
  });
}

export type ConversationSendInput = {
  content?: string;
  multimedia?: {
    type: "image" | "voice" | "file";
    data: string;
    filename?: string;
  };
};

export type SseCallbacks = {
  onToken: (token: string) => void;
  onDone: () => void;
  onError: (message: string) => void;
  onSummary?: (data: Record<string, unknown>) => void;
  onStage?: (data: { stage: number; name: string; status: string }) => void;
  onWebSearch?: (data: { status: string }) => void;
  onWebDataFetched?: (data: { webContent: string }) => void;
};

export function useSendMessageSse() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      input,
      onToken,
      onDone,
      onError,
      onSummary,
      onStage,
      onWebSearch,
      onWebDataFetched,
      signal,
    }: {
      id: number;
      input: ConversationSendInput;
      signal?: AbortSignal;
    } & SseCallbacks) => {
      const validated = api.conversations.sendMessage.input.parse(input);
      const url = buildUrl(api.conversations.sendMessage.path, { id });

      const res = await fetch(url, {
        method: api.conversations.sendMessage.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
        signal,
      });

      if (!res.ok) {
        if (res.status === 400) {
          const errJson = await res.json();
          const err = parseWithLogging(
            api.conversations.sendMessage.responses[400],
            errJson,
            "conversations.sendMessage[400]",
          );
          throw new Error(err.message);
        }
        if (res.status === 404) {
          const errJson = await res.json();
          const err = parseWithLogging(
            api.conversations.sendMessage.responses[404],
            errJson,
            "conversations.sendMessage[404]",
          );
          throw new Error(err.message);
        }
        throw new Error("Failed to send message");
      }

      const reader = res.body?.getReader();
      if (!reader) {
        try {
          const json = await res.json();
          parseWithLogging(
            api.conversations.sendMessage.responses[200],
            json,
            "conversations.sendMessage[200]",
          );
          onDone();
          return;
        } catch {
          throw new Error("No response stream");
        }
      }

      const decoder = new TextDecoder();
      let buf = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buf += decoder.decode(value, { stream: true });
        const parts = buf.split("\n");
        buf = parts.pop() || "";

        for (const line of parts) {
          const trimmed = line.trim();
          if (!trimmed.startsWith("data:")) continue;

          const payload = trimmed.slice(5).trim();
          if (!payload) continue;

          try {
            const evt = JSON.parse(payload) as Record<string, unknown>;

            if (evt.type === "error" && typeof evt.message === "string") {
              onError(evt.message);
              continue;
            }
            if (evt.type === "token" && typeof evt.content === "string") {
              onToken(evt.content);
            }
            if (evt.type === "stage" && onStage) {
              onStage({
                stage: evt.stage as number,
                name: evt.name as string,
                status: evt.status as string,
              });
            }
            if (evt.type === "web_search" && onWebSearch) {
              onWebSearch({ status: evt.status as string });
            }
            if (evt.type === "web_data_fetched" && onWebDataFetched) {
              onWebDataFetched({ webContent: evt.webContent as string });
            }
            if (evt.type === "summary" && onSummary) {
              onSummary(evt as Record<string, unknown>);
            }
            if (evt.type === "done") {
              onDone();
            }
          } catch (e) {
            console.error("[SSE] Failed to parse chunk:", payload, e);
          }
        }
      }
    },
    onSuccess: async (_data, variables) => {
      await qc.invalidateQueries({
        queryKey: [api.conversations.get.path, variables.id],
      });
      await qc.invalidateQueries({
        queryKey: [api.conversations.list.path],
      });
      await qc.invalidateQueries({
        queryKey: ["/api/graph/snapshot"],
      });
    },
  });
}
