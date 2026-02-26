import { eq, and } from "drizzle-orm";
import { db } from "../db";
import {
  bayesianBeliefStates, bayesianUpdates,
  type BayesianBeliefState, type BayesianUpdate,
} from "@shared/schema";

export function computeProbability(
  priors: Record<string, number>,
  evidence: { type: string; value: unknown; likelihood: number },
): Record<string, number> {
  const posterior: Record<string, number> = {};
  let totalWeight = 0;

  for (const [key, prior] of Object.entries(priors)) {
    const weight = prior * evidence.likelihood;
    posterior[key] = weight;
    totalWeight += weight;
  }

  if (totalWeight > 0) {
    for (const key of Object.keys(posterior)) {
      posterior[key] /= totalWeight;
    }
  }

  return posterior;
}

export function weightedEvidence(
  scores: { value: number; weight: number }[],
): number {
  if (scores.length === 0) return 0;
  let totalWeight = 0;
  let weightedSum = 0;
  for (const s of scores) {
    weightedSum += s.value * s.weight;
    totalWeight += s.weight;
  }
  return totalWeight > 0 ? weightedSum / totalWeight : 0;
}

export async function bayesianUpdate(input: {
  entityType: string;
  entityId: string;
  propertyName: string;
  evidenceType: string;
  evidenceValue: unknown;
  likelihoodRatio: number;
  workspaceId?: number | null;
}): Promise<{ beliefState: BayesianBeliefState; update: BayesianUpdate }> {
  const existing = await db
    .select()
    .from(bayesianBeliefStates)
    .where(
      and(
        eq(bayesianBeliefStates.entityType, input.entityType),
        eq(bayesianBeliefStates.entityId, input.entityId),
        eq(bayesianBeliefStates.propertyName, input.propertyName),
      ),
    )
    .limit(1);

  let beliefState: BayesianBeliefState;

  if (existing.length === 0) {
    const prior = { default: 0.5 };
    const posterior = applyLikelihood(prior, input.likelihoodRatio);
    const [row] = await db
      .insert(bayesianBeliefStates)
      .values({
        entityType: input.entityType,
        entityId: input.entityId,
        propertyName: input.propertyName,
        priorDistribution: prior,
        posteriorDistribution: posterior,
        evidenceCount: 1,
        workspaceId: input.workspaceId ?? null,
      })
      .returning();
    beliefState = row;
  } else {
    beliefState = existing[0];
    const prior = (beliefState.posteriorDistribution ?? { default: 0.5 }) as Record<string, number>;
    const posterior = applyLikelihood(prior, input.likelihoodRatio);
    const [row] = await db
      .update(bayesianBeliefStates)
      .set({
        priorDistribution: prior,
        posteriorDistribution: posterior,
        evidenceCount: (beliefState.evidenceCount ?? 0) + 1,
        lastUpdated: new Date(),
      })
      .where(eq(bayesianBeliefStates.id, beliefState.id))
      .returning();
    beliefState = row;
  }

  const priorVal = Object.values((beliefState.priorDistribution ?? {}) as Record<string, number>)[0] ?? 0.5;
  const posteriorVal = Object.values((beliefState.posteriorDistribution ?? {}) as Record<string, number>)[0] ?? 0.5;

  const [update] = await db
    .insert(bayesianUpdates)
    .values({
      beliefStateId: beliefState.id,
      evidenceType: input.evidenceType,
      evidenceValue: input.evidenceValue as any,
      priorValue: priorVal,
      posteriorValue: posteriorVal,
      likelihoodRatio: input.likelihoodRatio,
    })
    .returning();

  return { beliefState, update };
}

function applyLikelihood(
  distribution: Record<string, number>,
  likelihoodRatio: number,
): Record<string, number> {
  const result: Record<string, number> = {};
  let total = 0;
  for (const [key, val] of Object.entries(distribution)) {
    const updated = val * likelihoodRatio;
    result[key] = updated;
    total += updated;
  }
  if (total > 0) {
    for (const key of Object.keys(result)) {
      result[key] /= total;
    }
  }
  return result;
}
