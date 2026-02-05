import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@shared/routes";
import type { OntologyUpsertInput } from "@shared/routes";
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

export function useOntology() {
  return useQuery({
    queryKey: [api.ontology.get.path],
    retry: false,
    queryFn: async () => {
      const res = await fetch(api.ontology.get.path, {
        credentials: "include",
      });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to fetch ontology");
      const json = await res.json();
      return parseWithLogging(
        api.ontology.get.responses[200],
        json,
        "ontology.get[200]",
      );
    },
  });
}

export function useUpsertOntology() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: OntologyUpsertInput) => {
      const validated = api.ontology.upsert.input.parse(input);
      const res = await fetch(api.ontology.upsert.path, {
        method: api.ontology.upsert.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      if (!res.ok) {
        if (res.status === 400) {
          const errJson = await res.json();
          const err = parseWithLogging(
            api.ontology.upsert.responses[400],
            errJson,
            "ontology.upsert[400]",
          );
          throw new Error(err.message);
        }
        throw new Error("Failed to upsert ontology");
      }
      const json = await res.json();
      return parseWithLogging(
        api.ontology.upsert.responses[201],
        json,
        "ontology.upsert[201]",
      );
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: [api.ontology.get.path] });
    },
  });
}
