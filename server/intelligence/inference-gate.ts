import { eq, and } from "drizzle-orm";
import { db } from "../db";
import {
  inferenceGates, inferenceGateLogs,
  type InferenceGate, type InsertInferenceGateLog,
} from "@shared/schema";

export interface GateCheckResult {
  passed: boolean;
  gate: InferenceGate | null;
  reason?: string;
  confidenceScore?: number;
}

export async function checkGate(
  entityType: string,
  confidenceScore: number,
  workspaceId?: number | null,
): Promise<GateCheckResult> {
  const conditions = [eq(inferenceGates.entityType, entityType), eq(inferenceGates.enabled, true)];
  if (workspaceId) {
    conditions.push(eq(inferenceGates.workspaceId, workspaceId));
  }

  const gates = await db.select().from(inferenceGates).where(and(...conditions)).limit(1);
  if (gates.length === 0) {
    return { passed: true, gate: null, reason: "No gate defined" };
  }

  const gate = gates[0];
  const threshold = gate.confidenceThreshold ?? 0.7;

  if (confidenceScore < threshold) {
    return {
      passed: false,
      gate,
      reason: `Confidence ${confidenceScore.toFixed(3)} below threshold ${threshold}`,
      confidenceScore,
    };
  }

  if (gate.requiresHumanReview) {
    return {
      passed: false,
      gate,
      reason: "Human review required",
      confidenceScore,
    };
  }

  return { passed: true, gate, confidenceScore };
}

export async function executeWithGate<T>(
  entityType: string,
  entityId: string,
  confidenceScore: number,
  workspaceId: number | null | undefined,
  fn: () => Promise<T>,
): Promise<{ result: T | null; gateResult: GateCheckResult }> {
  const gateResult = await checkGate(entityType, confidenceScore, workspaceId);

  await logGateResult({
    gateId: gateResult.gate?.id ?? null,
    entityId,
    entityType,
    confidenceScore,
    passed: gateResult.passed,
    blockedReason: gateResult.reason ?? null,
    workspaceId: workspaceId ?? null,
  });

  if (!gateResult.passed) {
    return { result: null, gateResult };
  }

  const result = await fn();
  return { result, gateResult };
}

export async function logGateResult(input: {
  gateId: number | null;
  entityId: string;
  entityType: string;
  confidenceScore: number;
  passed: boolean;
  blockedReason: string | null;
  input?: Record<string, unknown>;
  output?: Record<string, unknown>;
  tokenUsage?: number;
  costUsd?: number;
  workspaceId?: number | null;
}): Promise<void> {
  await db.insert(inferenceGateLogs).values({
    gateId: input.gateId,
    entityId: input.entityId,
    entityType: input.entityType,
    input: input.input ?? null,
    output: input.output ?? null,
    confidenceScore: input.confidenceScore,
    passed: input.passed,
    blockedReason: input.blockedReason,
    tokenUsage: input.tokenUsage ?? null,
    costUsd: input.costUsd ?? null,
    workspaceId: input.workspaceId ?? null,
  });
}
