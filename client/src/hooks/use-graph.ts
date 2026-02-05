import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import type {
  GraphEdgeCreateInput,
  GraphNodeCreateInput,
  GraphNodeUpdateInput,
  GraphParseInput,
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

export function useGraphSnapshot() {
  return useQuery({
    queryKey: [api.graph.snapshot.path],
    queryFn: async () => {
      const res = await fetch(api.graph.snapshot.path, {
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to fetch graph snapshot");
      const json = await res.json();
      return parseWithLogging(
        api.graph.snapshot.responses[200],
        json,
        "graph.snapshot[200]",
      );
    },
  });
}

export function useGraphNodes(params?: { type?: string; q?: string }) {
  return useQuery({
    queryKey: [api.graph.nodes.list.path, params?.type || "", params?.q || ""],
    queryFn: async () => {
      const input = api.graph.nodes.list.input?.parse(params);
      const url = new URL(api.graph.nodes.list.path, window.location.origin);
      if (input?.type) url.searchParams.set("type", input.type);
      if (input?.q) url.searchParams.set("q", input.q);

      const res = await fetch(url.toString().replace(window.location.origin, ""), {
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to fetch nodes");
      const json = await res.json();
      return parseWithLogging(
        api.graph.nodes.list.responses[200],
        json,
        "graph.nodes.list[200]",
      );
    },
  });
}

export function useGraphEdges(params?: {
  from?: string;
  to?: string;
  predicate?: string;
}) {
  return useQuery({
    queryKey: [
      api.graph.edges.list.path,
      params?.from || "",
      params?.to || "",
      params?.predicate || "",
    ],
    queryFn: async () => {
      const input = api.graph.edges.list.input?.parse(params);
      const url = new URL(api.graph.edges.list.path, window.location.origin);
      if (input?.from) url.searchParams.set("from", input.from);
      if (input?.to) url.searchParams.set("to", input.to);
      if (input?.predicate) url.searchParams.set("predicate", input.predicate);

      const res = await fetch(url.toString().replace(window.location.origin, ""), {
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to fetch edges");
      const json = await res.json();
      return parseWithLogging(
        api.graph.edges.list.responses[200],
        json,
        "graph.edges.list[200]",
      );
    },
  });
}

export function useCreateGraphNode() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: GraphNodeCreateInput) => {
      const validated = api.graph.nodes.create.input.parse(input);
      const res = await fetch(api.graph.nodes.create.path, {
        method: api.graph.nodes.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      if (!res.ok) {
        if (res.status === 400) {
          const errJson = await res.json();
          const err = parseWithLogging(
            api.graph.nodes.create.responses[400],
            errJson,
            "graph.nodes.create[400]",
          );
          throw new Error(err.message);
        }
        throw new Error("Failed to create node");
      }
      const json = await res.json();
      return parseWithLogging(
        api.graph.nodes.create.responses[201],
        json,
        "graph.nodes.create[201]",
      );
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: [api.graph.snapshot.path] });
      await qc.invalidateQueries({ queryKey: [api.graph.nodes.list.path] });
    },
  });
}

export function useUpdateGraphNode() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      updates,
    }: {
      id: number;
      updates: GraphNodeUpdateInput;
    }) => {
      const validated = api.graph.nodes.update.input.parse(updates);
      const url = buildUrl(api.graph.nodes.update.path, { id });
      const res = await fetch(url, {
        method: api.graph.nodes.update.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      if (!res.ok) {
        if (res.status === 400) {
          const errJson = await res.json();
          const err = parseWithLogging(
            api.graph.nodes.update.responses[400],
            errJson,
            "graph.nodes.update[400]",
          );
          throw new Error(err.message);
        }
        if (res.status === 404) {
          const errJson = await res.json();
          const err = parseWithLogging(
            api.graph.nodes.update.responses[404],
            errJson,
            "graph.nodes.update[404]",
          );
          throw new Error(err.message);
        }
        throw new Error("Failed to update node");
      }
      const json = await res.json();
      return parseWithLogging(
        api.graph.nodes.update.responses[200],
        json,
        "graph.nodes.update[200]",
      );
    },
    onSuccess: async (_data, variables) => {
      await qc.invalidateQueries({ queryKey: [api.graph.snapshot.path] });
      await qc.invalidateQueries({ queryKey: [api.graph.nodes.list.path] });
      await qc.invalidateQueries({
        queryKey: [api.graph.nodes.update.path, variables.id],
      });
    },
  });
}

export function useDeleteGraphNode() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.graph.nodes.delete.path, { id });
      const res = await fetch(url, {
        method: api.graph.nodes.delete.method,
        credentials: "include",
      });
      if (!res.ok) {
        if (res.status === 404) {
          const errJson = await res.json();
          const err = parseWithLogging(
            api.graph.nodes.delete.responses[404],
            errJson,
            "graph.nodes.delete[404]",
          );
          throw new Error(err.message);
        }
        throw new Error("Failed to delete node");
      }
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: [api.graph.snapshot.path] });
      await qc.invalidateQueries({ queryKey: [api.graph.nodes.list.path] });
      await qc.invalidateQueries({ queryKey: [api.graph.edges.list.path] });
    },
  });
}

export function useCreateGraphEdge() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: GraphEdgeCreateInput) => {
      const validated = api.graph.edges.create.input.parse(input);
      const res = await fetch(api.graph.edges.create.path, {
        method: api.graph.edges.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      if (!res.ok) {
        if (res.status === 400) {
          const errJson = await res.json();
          const err = parseWithLogging(
            api.graph.edges.create.responses[400],
            errJson,
            "graph.edges.create[400]",
          );
          throw new Error(err.message);
        }
        throw new Error("Failed to create edge");
      }
      const json = await res.json();
      return parseWithLogging(
        api.graph.edges.create.responses[201],
        json,
        "graph.edges.create[201]",
      );
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: [api.graph.snapshot.path] });
      await qc.invalidateQueries({ queryKey: [api.graph.edges.list.path] });
    },
  });
}

export function useDeleteGraphEdge() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.graph.edges.delete.path, { id });
      const res = await fetch(url, {
        method: api.graph.edges.delete.method,
        credentials: "include",
      });
      if (!res.ok) {
        if (res.status === 404) {
          const errJson = await res.json();
          const err = parseWithLogging(
            api.graph.edges.delete.responses[404],
            errJson,
            "graph.edges.delete[404]",
          );
          throw new Error(err.message);
        }
        throw new Error("Failed to delete edge");
      }
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: [api.graph.snapshot.path] });
      await qc.invalidateQueries({ queryKey: [api.graph.edges.list.path] });
    },
  });
}

export function useParseIntoOwl() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: GraphParseInput) => {
      const validated = api.graph.parse.input.parse(input);
      const res = await fetch(api.graph.parse.path, {
        method: api.graph.parse.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      if (!res.ok) {
        if (res.status === 400) {
          const errJson = await res.json();
          const err = parseWithLogging(
            api.graph.parse.responses[400],
            errJson,
            "graph.parse[400]",
          );
          throw new Error(err.message);
        }
        throw new Error("Failed to parse into OWL");
      }
      const json = await res.json();
      return parseWithLogging(
        api.graph.parse.responses[200],
        json,
        "graph.parse[200]",
      );
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: [api.graph.snapshot.path] });
      await qc.invalidateQueries({ queryKey: [api.graph.nodes.list.path] });
      await qc.invalidateQueries({ queryKey: [api.graph.edges.list.path] });
    },
  });
}
