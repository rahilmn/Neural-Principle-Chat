import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import type {
  ConversationCreateInput,
  ConversationSendInput,
} from "@shared/routes";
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

export function useConversations() {
  return useQuery({
    queryKey: [api.conversations.list.path],
    queryFn: async () => {
      const res = await fetch(api.conversations.list.path, {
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
      qc.invalidateQueries({ queryKey: [api.conversations.list.path] });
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
      await qc.invalidateQueries({ queryKey: [api.conversations.list.path] });
    },
  });
}

/**
 * SSE sender: POST /api/conversations/:id/messages
 * Server streams: `data: {"content":"..."}` + final `{"done":true}`
 */
export function useSendMessageSse() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      input,
      onToken,
      onDone,
      onError,
      signal,
    }: {
      id: number;
      input: ConversationSendInput;
      onToken: (token: string) => void;
      onDone: () => void;
      onError: (message: string) => void;
      signal?: AbortSignal;
    }) => {
      const validated = api.conversations.sendMessage.input.parse(input);
      const url = buildUrl(api.conversations.sendMessage.path, { id });

      const res = await fetch(url, {
        method: api.conversations.sendMessage.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
        signal,
      });

      // If backend returns SSE, it still has ok=true; errors might be json.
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

      // SSE stream parsing
      const reader = res.body?.getReader();
      if (!reader) {
        // Fallback: maybe backend returns JSON {ok:true}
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
            const evt = JSON.parse(payload) as
              | { content?: string; done?: boolean; error?: string }
              | Record<string, unknown>;

            if (typeof (evt as any).error === "string") {
              onError((evt as any).error);
              continue;
            }
            if (typeof (evt as any).content === "string") {
              onToken((evt as any).content);
            }
            if ((evt as any).done === true) {
              onDone();
            }
          } catch (e) {
            console.error("[SSE] Failed to parse chunk:", payload, e);
          }
        }
      }
    },
    onSuccess: async (_data, variables) => {
      // After assistant finishes, refresh conversation messages
      await qc.invalidateQueries({
        queryKey: [api.conversations.get.path, variables.id],
      });
      await qc.invalidateQueries({
        queryKey: [api.conversations.list.path],
      });
    },
  });
}
