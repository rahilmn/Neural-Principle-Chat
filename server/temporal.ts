import { SOURCE_SYSTEM_PRIORITY } from "@shared/schema";

export type AllenRelation =
  | "before" | "after"
  | "meets" | "metBy"
  | "overlaps" | "overlappedBy"
  | "starts" | "startedBy"
  | "during" | "contains"
  | "finishes" | "finishedBy"
  | "equals";

export interface Interval {
  start: Date;
  end: Date | null;
}

export function computeAllenRelation(a: Interval, b: Interval): AllenRelation {
  const aEnd = a.end ?? new Date("9999-12-31");
  const bEnd = b.end ?? new Date("9999-12-31");
  const aStart = a.start.getTime();
  const aEndT = aEnd.getTime();
  const bStart = b.start.getTime();
  const bEndT = bEnd.getTime();

  if (aEndT < bStart) return "before";
  if (bEndT < aStart) return "after";
  if (aEndT === bStart) return "meets";
  if (bEndT === aStart) return "metBy";

  if (aStart === bStart && aEndT === bEndT) return "equals";
  if (aStart === bStart && aEndT < bEndT) return "starts";
  if (aStart === bStart && aEndT > bEndT) return "startedBy";
  if (aEndT === bEndT && aStart > bStart) return "finishes";
  if (aEndT === bEndT && aStart < bStart) return "finishedBy";
  if (aStart > bStart && aEndT < bEndT) return "during";
  if (aStart < bStart && aEndT > bEndT) return "contains";
  if (aStart < bStart && aEndT < bEndT) return "overlaps";
  return "overlappedBy";
}

export type DecayFunctionType = "exponential" | "linear" | "logarithmic" | "step";

export interface DecayParams {
  decayFunction: DecayFunctionType;
  halfLifeDays: number;
  validityWindowDays?: number;
}

export function computeDecayWeight(
  ageDays: number,
  params: DecayParams
): number {
  if (ageDays < 0) return 1.0;

  switch (params.decayFunction) {
    case "exponential": {
      const lambda = Math.LN2 / params.halfLifeDays;
      return Math.exp(-lambda * ageDays);
    }
    case "linear": {
      const tMax = params.halfLifeDays;
      return Math.max(0, 1 - ageDays / tMax);
    }
    case "logarithmic": {
      return 1 / (1 + Math.log(1 + ageDays / 7));
    }
    case "step": {
      const validityDays = params.validityWindowDays ?? params.halfLifeDays;
      const graceDays = 365;
      if (ageDays <= validityDays) return 1.0;
      if (ageDays <= validityDays + graceDays) return 0.5;
      return 0.0;
    }
    default:
      return 1.0;
  }
}

export const PRESET_DECAY_PROFILES: Record<string, DecayParams> = {
  contact_engagement: { decayFunction: "exponential", halfLifeDays: 30 },
  market_signal: { decayFunction: "exponential", halfLifeDays: 90 },
  financial: { decayFunction: "linear", halfLifeDays: 180 },
  tech_stack: { decayFunction: "step", halfLifeDays: 365, validityWindowDays: 365 },
  regulatory_compliance: { decayFunction: "logarithmic", halfLifeDays: 21 },
};

export function daysBetween(from: Date, to: Date): number {
  return (to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24);
}

export function applyConfidenceDecay(
  confidence: number,
  createdAt: Date,
  now: Date = new Date()
): number {
  const ageDays = daysBetween(createdAt, now);
  const weight = computeDecayWeight(ageDays, PRESET_DECAY_PROFILES.financial);
  return confidence * weight;
}

export function applySignalDecay(
  weight: number,
  detectedAt: Date,
  now: Date = new Date()
): number {
  const ageDays = daysBetween(detectedAt, now);
  return weight * computeDecayWeight(ageDays, PRESET_DECAY_PROFILES.market_signal);
}

export function applyEngagementDecay(
  weight: number,
  occurredAt: Date,
  now: Date = new Date()
): number {
  const ageDays = daysBetween(occurredAt, now);
  return weight * computeDecayWeight(ageDays, PRESET_DECAY_PROFILES.contact_engagement);
}

export interface StatementForResolution {
  id: number;
  sourceSystem: string;
  confidenceScore: number;
  validFrom: Date | null;
  value: unknown;
}

export type ResolutionStrategy =
  | "manual_override"
  | "source_priority"
  | "confidence"
  | "recency"
  | "consensus";

export interface ResolutionResult {
  winnerId: number;
  loserId: number;
  strategy: ResolutionStrategy;
}

export function resolveContradiction(
  stmtA: StatementForResolution,
  stmtB: StatementForResolution,
  allStatementsForConsensus?: StatementForResolution[]
): ResolutionResult {
  if (stmtA.sourceSystem === "manual" && stmtB.sourceSystem !== "manual") {
    return { winnerId: stmtA.id, loserId: stmtB.id, strategy: "manual_override" };
  }
  if (stmtB.sourceSystem === "manual" && stmtA.sourceSystem !== "manual") {
    return { winnerId: stmtB.id, loserId: stmtA.id, strategy: "manual_override" };
  }

  const prioA = SOURCE_SYSTEM_PRIORITY[stmtA.sourceSystem] ?? 99;
  const prioB = SOURCE_SYSTEM_PRIORITY[stmtB.sourceSystem] ?? 99;
  if (prioA !== prioB) {
    return prioA < prioB
      ? { winnerId: stmtA.id, loserId: stmtB.id, strategy: "source_priority" }
      : { winnerId: stmtB.id, loserId: stmtA.id, strategy: "source_priority" };
  }

  if (Math.abs(stmtA.confidenceScore - stmtB.confidenceScore) > 0.001) {
    return stmtA.confidenceScore > stmtB.confidenceScore
      ? { winnerId: stmtA.id, loserId: stmtB.id, strategy: "confidence" }
      : { winnerId: stmtB.id, loserId: stmtA.id, strategy: "confidence" };
  }

  const timeA = stmtA.validFrom ? stmtA.validFrom.getTime() : 0;
  const timeB = stmtB.validFrom ? stmtB.validFrom.getTime() : 0;
  if (timeA !== timeB) {
    return timeA > timeB
      ? { winnerId: stmtA.id, loserId: stmtB.id, strategy: "recency" }
      : { winnerId: stmtB.id, loserId: stmtA.id, strategy: "recency" };
  }

  if (allStatementsForConsensus && allStatementsForConsensus.length > 2) {
    const valA = JSON.stringify(stmtA.value);
    const valB = JSON.stringify(stmtB.value);
    let countA = 0;
    let countB = 0;
    for (const s of allStatementsForConsensus) {
      const sv = JSON.stringify(s.value);
      if (sv === valA) countA++;
      if (sv === valB) countB++;
    }
    if (countA !== countB) {
      return countA > countB
        ? { winnerId: stmtA.id, loserId: stmtB.id, strategy: "consensus" }
        : { winnerId: stmtB.id, loserId: stmtA.id, strategy: "consensus" };
    }
  }

  return { winnerId: stmtA.id, loserId: stmtB.id, strategy: "recency" };
}

export interface BiTemporalQuery {
  entityId: string;
  propertyName: string;
  validAt?: Date;
  knownAt?: Date;
}

export function buildBiTemporalWhereClause(query: BiTemporalQuery): {
  validAtCondition: string;
  knownAtCondition: string;
} {
  const validAt = query.validAt ? `'${query.validAt.toISOString()}'` : "NOW()";
  const knownAt = query.knownAt ? `'${query.knownAt.toISOString()}'` : null;

  const validAtCondition = `valid_from <= ${validAt} AND (valid_to IS NULL OR valid_to > ${validAt})`;

  const knownAtCondition = knownAt
    ? `created_at <= ${knownAt} AND (superseded_at IS NULL OR superseded_at > ${knownAt})`
    : `status = 'active'`;

  return { validAtCondition, knownAtCondition };
}

export const TEMPORAL_QUERY_PATTERNS = [
  { name: "Point-in-time snapshot", description: "Retrieve all active facts for an entity as of a specific date" },
  { name: "Temporal window aggregation", description: "Aggregate events or signals within a rolling window" },
  { name: "Sequence detection", description: "Check if events occurred in a specific temporal order" },
  { name: "Duration calculation", description: "Compute time spent in a state or between two events" },
  { name: "Trend detection", description: "Identify increasing/decreasing patterns over time windows" },
  { name: "Temporal join", description: "Join two entities based on overlapping temporal intervals" },
  { name: "Staleness detection", description: "Flag entities whose temporal data has exceeded a freshness threshold" },
  { name: "Velocity calculation", description: "Rate of state transitions per unit time" },
] as const;
