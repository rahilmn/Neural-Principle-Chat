import { eq, and } from "drizzle-orm";
import { db } from "../db";
import {
  graphNodes, graphEdges, owlTypeMappings,
  type GraphNode, type GraphEdge, type OwlTypeMapping,
} from "@shared/schema";
import crypto from "node:crypto";

function stableIri(kind: string, label: string): string {
  const h = crypto.createHash("sha256").update(`${kind}:${label}`).digest("hex").slice(0, 16);
  return `urn:pw:${kind}:${h}`;
}

export async function mapToOntology(
  entityTable: string,
  workspaceId?: number | null,
): Promise<OwlTypeMapping | null> {
  const conditions = [eq(owlTypeMappings.entityTable, entityTable)];
  if (workspaceId) {
    conditions.push(eq(owlTypeMappings.workspaceId, workspaceId));
  }
  const [mapping] = await db.select().from(owlTypeMappings).where(and(...conditions)).limit(1);
  return mapping ?? null;
}

export async function createGraphNode(input: {
  entityType: string;
  entityId: string;
  label: string;
  description?: string;
  data?: Record<string, unknown>;
  domainModule?: string;
  workspaceId?: number | null;
  createdBy?: string;
}): Promise<GraphNode> {
  const iri = stableIri(input.entityType, `${input.entityId}:${input.label}`);

  const existing = await db
    .select()
    .from(graphNodes)
    .where(eq(graphNodes.iri, iri))
    .limit(1);

  if (existing.length > 0) {
    const [row] = await db
      .update(graphNodes)
      .set({
        label: input.label,
        description: input.description ?? existing[0].description,
        data: input.data ?? existing[0].data,
      })
      .where(eq(graphNodes.id, existing[0].id))
      .returning();
    return row;
  }

  const [row] = await db
    .insert(graphNodes)
    .values({
      iri,
      label: input.label,
      type: input.entityType,
      description: input.description ?? null,
      domainModule: input.domainModule ?? null,
      data: input.data ?? {},
      workspaceId: input.workspaceId ?? null,
      createdBy: input.createdBy ?? null,
    })
    .returning();
  return row;
}

export async function createGraphEdge(input: {
  fromNodeIri: string;
  predicate: string;
  toNodeIri: string;
  confidence?: number;
  evidence?: string;
  workspaceId?: number | null;
}): Promise<GraphEdge> {
  const existing = await db
    .select()
    .from(graphEdges)
    .where(
      and(
        eq(graphEdges.fromNodeIri, input.fromNodeIri),
        eq(graphEdges.predicate, input.predicate),
        eq(graphEdges.toNodeIri, input.toNodeIri),
      ),
    )
    .limit(1);

  if (existing.length > 0) {
    return existing[0];
  }

  const [row] = await db
    .insert(graphEdges)
    .values({
      fromNodeIri: input.fromNodeIri,
      predicate: input.predicate,
      toNodeIri: input.toNodeIri,
      confidence: input.confidence ?? null,
      evidence: input.evidence ?? null,
      workspaceId: input.workspaceId ?? null,
    })
    .returning();
  return row;
}

export async function registerOwlTypeMapping(input: {
  entityTable: string;
  owlType: string;
  predicateOnCreate?: string;
  predicateOnUpdate?: string;
  predicateOnDelete?: string;
  workspaceId?: number | null;
}): Promise<OwlTypeMapping> {
  const existing = await db
    .select()
    .from(owlTypeMappings)
    .where(eq(owlTypeMappings.entityTable, input.entityTable))
    .limit(1);

  if (existing.length > 0) {
    const [row] = await db
      .update(owlTypeMappings)
      .set({
        owlType: input.owlType,
        predicateOnCreate: input.predicateOnCreate ?? existing[0].predicateOnCreate,
        predicateOnUpdate: input.predicateOnUpdate ?? existing[0].predicateOnUpdate,
        predicateOnDelete: input.predicateOnDelete ?? existing[0].predicateOnDelete,
      })
      .where(eq(owlTypeMappings.id, existing[0].id))
      .returning();
    return row;
  }

  const [row] = await db
    .insert(owlTypeMappings)
    .values({
      entityTable: input.entityTable,
      owlType: input.owlType,
      predicateOnCreate: input.predicateOnCreate ?? null,
      predicateOnUpdate: input.predicateOnUpdate ?? null,
      predicateOnDelete: input.predicateOnDelete ?? null,
      workspaceId: input.workspaceId ?? null,
    })
    .returning();
  return row;
}

export async function seedDefaultOwlTypeMappings(seeds: Array<{
  entityTable: string;
  owlType: string;
  predicateOnCreate: string;
  predicateOnUpdate: string;
  predicateOnDelete: string;
}>): Promise<number> {
  let count = 0;
  for (const seed of seeds) {
    const existing = await db
      .select()
      .from(owlTypeMappings)
      .where(eq(owlTypeMappings.entityTable, seed.entityTable))
      .limit(1);

    if (existing.length === 0) {
      await db.insert(owlTypeMappings).values({
        entityTable: seed.entityTable,
        owlType: seed.owlType,
        predicateOnCreate: seed.predicateOnCreate,
        predicateOnUpdate: seed.predicateOnUpdate,
        predicateOnDelete: seed.predicateOnDelete,
        workspaceId: null,
      });
      count++;
    }
  }
  return count;
}
