import { eq, and } from "drizzle-orm";
import { db } from "../db";
import {
  statements, contradictionLogs,
  type Statement, type CreateStatementRequest,
  type ContradictionLog,
} from "@shared/schema";
import { resolveContradiction, type StatementForResolution } from "../temporal";

export async function createVersionedStatement(input: {
  entityId: string;
  entityType: string;
  propertyName: string;
  value: unknown;
  sourceSystem?: string;
  confidenceScore?: number;
  domainModule?: string;
  workspaceId?: number | null;
  createdBy?: string | null;
}): Promise<{ statement: Statement; contradictions: ContradictionLog[] }> {
  const existing = await db
    .select()
    .from(statements)
    .where(
      and(
        eq(statements.entityId, input.entityId),
        eq(statements.entityType, input.entityType),
        eq(statements.propertyName, input.propertyName),
        eq(statements.status, "active"),
      ),
    );

  const now = new Date();
  const [newStmt] = await db
    .insert(statements)
    .values({
      entityId: input.entityId,
      entityType: input.entityType,
      propertyName: input.propertyName,
      value: input.value as any,
      sourceSystem: input.sourceSystem ?? "manual",
      confidenceScore: input.confidenceScore ?? 1.0,
      status: "active",
      validFrom: now,
      domainModule: input.domainModule,
      workspaceId: input.workspaceId ?? null,
      createdBy: input.createdBy ?? null,
    })
    .returning();

  const contradictions: ContradictionLog[] = [];

  for (const oldStmt of existing) {
    const oldVal = JSON.stringify(oldStmt.value);
    const newVal = JSON.stringify(input.value);
    if (oldVal === newVal) continue;

    const stmtA: StatementForResolution = {
      id: oldStmt.id,
      sourceSystem: oldStmt.sourceSystem,
      confidenceScore: oldStmt.confidenceScore,
      validFrom: oldStmt.validFrom,
      value: oldStmt.value,
    };
    const stmtB: StatementForResolution = {
      id: newStmt.id,
      sourceSystem: newStmt.sourceSystem,
      confidenceScore: newStmt.confidenceScore,
      validFrom: newStmt.validFrom,
      value: newStmt.value,
    };

    const resolution = resolveContradiction(stmtA, stmtB);

    await db
      .update(statements)
      .set({
        status: "superseded",
        supersededById: resolution.winnerId,
        supersededAt: now,
        validTo: now,
      })
      .where(eq(statements.id, resolution.loserId));

    const [cLog] = await db
      .insert(contradictionLogs)
      .values({
        statementAId: oldStmt.id,
        statementBId: newStmt.id,
        propertyName: input.propertyName,
        entityId: input.entityId,
        resolutionStatus: "auto_resolved",
        resolutionStrategy: resolution.strategy,
        winnerStatementId: resolution.winnerId,
        domainModule: input.domainModule,
        workspaceId: input.workspaceId ?? null,
      })
      .returning();

    contradictions.push(cLog);
  }

  return { statement: newStmt, contradictions };
}

export async function resolveConflicts(
  entityId: string,
  propertyName: string,
): Promise<ContradictionLog[]> {
  const active = await db
    .select()
    .from(statements)
    .where(
      and(
        eq(statements.entityId, entityId),
        eq(statements.propertyName, propertyName),
        eq(statements.status, "active"),
      ),
    );

  if (active.length <= 1) return [];

  const contradictions: ContradictionLog[] = [];
  for (let i = 0; i < active.length - 1; i++) {
    const stmtA: StatementForResolution = {
      id: active[i].id,
      sourceSystem: active[i].sourceSystem,
      confidenceScore: active[i].confidenceScore,
      validFrom: active[i].validFrom,
      value: active[i].value,
    };
    const stmtB: StatementForResolution = {
      id: active[i + 1].id,
      sourceSystem: active[i + 1].sourceSystem,
      confidenceScore: active[i + 1].confidenceScore,
      validFrom: active[i + 1].validFrom,
      value: active[i + 1].value,
    };
    const resolution = resolveContradiction(stmtA, stmtB);
    const now = new Date();

    await db
      .update(statements)
      .set({ status: "superseded", supersededById: resolution.winnerId, supersededAt: now, validTo: now })
      .where(eq(statements.id, resolution.loserId));

    const [cLog] = await db
      .insert(contradictionLogs)
      .values({
        statementAId: active[i].id,
        statementBId: active[i + 1].id,
        propertyName,
        entityId,
        resolutionStatus: "auto_resolved",
        resolutionStrategy: resolution.strategy,
        winnerStatementId: resolution.winnerId,
      })
      .returning();

    contradictions.push(cLog);
  }

  return contradictions;
}
