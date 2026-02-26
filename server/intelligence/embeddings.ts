import { eq, and } from "drizzle-orm";
import { db } from "../db";
import {
  entityEmbeddings, semanticRetrievalLogs,
  type EntityEmbedding, type SemanticRetrievalLog,
} from "@shared/schema";

export async function embedEntity(input: {
  entityType: string;
  entityId: string;
  fieldName: string;
  sourceText: string;
  embeddingModel?: string;
  workspaceId?: number | null;
}): Promise<EntityEmbedding> {
  const existing = await db
    .select()
    .from(entityEmbeddings)
    .where(
      and(
        eq(entityEmbeddings.entityType, input.entityType),
        eq(entityEmbeddings.entityId, input.entityId),
        eq(entityEmbeddings.fieldName, input.fieldName),
      ),
    )
    .limit(1);

  if (existing.length > 0) {
    const [row] = await db
      .update(entityEmbeddings)
      .set({
        sourceText: input.sourceText,
        embeddingModel: input.embeddingModel ?? "text-embedding-3-small",
        updatedAt: new Date(),
      })
      .where(eq(entityEmbeddings.id, existing[0].id))
      .returning();
    return row;
  }

  const [row] = await db
    .insert(entityEmbeddings)
    .values({
      entityType: input.entityType,
      entityId: input.entityId,
      fieldName: input.fieldName,
      sourceText: input.sourceText,
      embeddingModel: input.embeddingModel ?? "text-embedding-3-small",
      dimensions: 1536,
      workspaceId: input.workspaceId ?? null,
    })
    .returning();
  return row;
}

export async function semanticSearch(
  query: string,
  entityType?: string,
  limit: number = 10,
  workspaceId?: number | null,
): Promise<EntityEmbedding[]> {
  const conditions = [];
  if (entityType) {
    conditions.push(eq(entityEmbeddings.entityType, entityType));
  }
  if (workspaceId) {
    conditions.push(eq(entityEmbeddings.workspaceId, workspaceId));
  }

  const results = await db
    .select()
    .from(entityEmbeddings)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .limit(limit);

  return results;
}

export async function logRetrieval(input: {
  query: string;
  entityType?: string;
  entityId?: string;
  embeddingModel?: string;
  similarityScore?: number;
  retrievedNodeIris?: string[];
  resultCount?: number;
  latencyMs?: number;
  workspaceId?: number | null;
}): Promise<SemanticRetrievalLog> {
  const [row] = await db
    .insert(semanticRetrievalLogs)
    .values({
      query: input.query,
      entityType: input.entityType ?? null,
      entityId: input.entityId ?? null,
      embeddingModel: input.embeddingModel ?? "text-embedding-3-small",
      similarityScore: input.similarityScore ?? null,
      retrievedNodeIris: input.retrievedNodeIris ?? null,
      resultCount: input.resultCount ?? null,
      latencyMs: input.latencyMs ?? null,
      workspaceId: input.workspaceId ?? null,
    })
    .returning();
  return row;
}
