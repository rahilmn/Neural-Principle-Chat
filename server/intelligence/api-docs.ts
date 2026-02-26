import { eq, and } from "drizzle-orm";
import { db } from "../db";
import { apiEndpointDocs, type ApiEndpointDoc } from "@shared/schema";

export async function registerEndpoint(input: {
  method: string;
  path: string;
  summary?: string;
  description?: string;
  requestSchema?: Record<string, unknown>;
  responseSchema?: Record<string, unknown>;
  edgeCases?: string[];
  version?: string;
  workspaceId?: number | null;
}): Promise<ApiEndpointDoc> {
  const existing = await db
    .select()
    .from(apiEndpointDocs)
    .where(
      and(
        eq(apiEndpointDocs.method, input.method),
        eq(apiEndpointDocs.path, input.path),
      ),
    )
    .limit(1);

  if (existing.length > 0) {
    const [row] = await db
      .update(apiEndpointDocs)
      .set({
        summary: input.summary ?? existing[0].summary,
        description: input.description ?? existing[0].description,
        requestSchema: input.requestSchema ?? existing[0].requestSchema,
        responseSchema: input.responseSchema ?? existing[0].responseSchema,
        edgeCases: input.edgeCases ?? existing[0].edgeCases,
        version: input.version ?? existing[0].version,
      })
      .where(eq(apiEndpointDocs.id, existing[0].id))
      .returning();
    return row;
  }

  const [row] = await db
    .insert(apiEndpointDocs)
    .values({
      method: input.method,
      path: input.path,
      summary: input.summary ?? null,
      description: input.description ?? null,
      requestSchema: input.requestSchema ?? null,
      responseSchema: input.responseSchema ?? null,
      edgeCases: input.edgeCases ?? null,
      version: input.version ?? "1.0",
      workspaceId: input.workspaceId ?? null,
    })
    .returning();
  return row;
}

export async function generateDocs(workspaceId?: number | null): Promise<ApiEndpointDoc[]> {
  if (workspaceId) {
    return db.select().from(apiEndpointDocs).where(eq(apiEndpointDocs.workspaceId, workspaceId));
  }
  return db.select().from(apiEndpointDocs);
}

export async function getEndpointDoc(method: string, path: string): Promise<ApiEndpointDoc | null> {
  const [row] = await db
    .select()
    .from(apiEndpointDocs)
    .where(and(eq(apiEndpointDocs.method, method), eq(apiEndpointDocs.path, path)))
    .limit(1);
  return row ?? null;
}
