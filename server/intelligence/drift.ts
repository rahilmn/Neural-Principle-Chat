import { eq, and, gte, sql } from "drizzle-orm";
import { db } from "../db";
import {
  statements, beliefDriftEvents,
  type BeliefDriftEvent,
} from "@shared/schema";

export interface DriftDetectionResult {
  drifted: boolean;
  magnitude: number;
  direction: string;
  statementCount: number;
  significance: number;
}

export async function detectDrift(
  entityType: string,
  propertyName: string,
  windowDays: number = 30,
  workspaceId?: number | null,
): Promise<DriftDetectionResult> {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - windowDays);

  const conditions = [
    eq(statements.entityType, entityType),
    eq(statements.propertyName, propertyName),
    gte(statements.createdAt, cutoff),
  ];
  if (workspaceId) {
    conditions.push(eq(statements.workspaceId, workspaceId));
  }

  const recentStatements = await db
    .select()
    .from(statements)
    .where(and(...conditions));

  if (recentStatements.length < 2) {
    return { drifted: false, magnitude: 0, direction: "stable", statementCount: recentStatements.length, significance: 0 };
  }

  const { magnitude, direction } = computeDriftMagnitude(recentStatements);
  const significance = magnitude * Math.log2(recentStatements.length + 1);
  const drifted = significance > 0.5;

  return {
    drifted,
    magnitude,
    direction,
    statementCount: recentStatements.length,
    significance,
  };
}

export function computeDriftMagnitude(
  statementsArr: { value: unknown; confidenceScore: number; createdAt: Date }[],
): { magnitude: number; direction: string } {
  if (statementsArr.length < 2) return { magnitude: 0, direction: "stable" };

  const sorted = [...statementsArr].sort((a, b) =>
    new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );

  const halfIdx = Math.floor(sorted.length / 2);
  const firstHalf = sorted.slice(0, halfIdx);
  const secondHalf = sorted.slice(halfIdx);

  const avgFirst = firstHalf.reduce((s, x) => s + x.confidenceScore, 0) / firstHalf.length;
  const avgSecond = secondHalf.reduce((s, x) => s + x.confidenceScore, 0) / secondHalf.length;

  const magnitude = Math.abs(avgSecond - avgFirst);
  const direction = avgSecond > avgFirst ? "increasing" : avgSecond < avgFirst ? "decreasing" : "stable";

  return { magnitude, direction };
}

export async function alertOnDrift(
  entityType: string,
  propertyName: string,
  result: DriftDetectionResult,
  workspaceId?: number | null,
): Promise<BeliefDriftEvent | null> {
  if (!result.drifted) return null;

  const [event] = await db
    .insert(beliefDriftEvents)
    .values({
      entityType,
      propertyName,
      driftMagnitude: result.magnitude,
      driftDirection: result.direction,
      windowDays: 30,
      statementCount: result.statementCount,
      significance: result.significance,
      workspaceId: workspaceId ?? null,
    })
    .returning();

  return event;
}
