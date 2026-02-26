import {
  computeAllenRelation,
  computeDecayWeight,
  daysBetween,
  PRESET_DECAY_PROFILES,
  type Interval,
  type DecayParams,
} from "../temporal";

export function addTemporalBounds(record: Record<string, unknown>): Record<string, unknown> {
  const now = new Date();
  return {
    ...record,
    validFrom: record.validFrom ?? now,
    validTo: record.validTo ?? null,
  };
}

export interface BiTemporalQueryParams {
  validAt?: Date;
  knownAt?: Date;
}

export function queryBiTemporal<T extends { validFrom?: Date | null; validTo?: Date | null; createdAt?: Date | null; status?: string }>(
  records: T[],
  params: BiTemporalQueryParams,
): T[] {
  const validAt = params.validAt ?? new Date();
  const knownAt = params.knownAt;

  return records.filter((r) => {
    const vFrom = r.validFrom ? new Date(r.validFrom as any) : new Date(0);
    const vTo = r.validTo ? new Date(r.validTo as any) : new Date("9999-12-31");
    if (validAt < vFrom || validAt > vTo) return false;

    if (knownAt) {
      const cAt = r.createdAt ? new Date(r.createdAt as any) : new Date(0);
      if (cAt > knownAt) return false;
    }

    return true;
  });
}

export function computeDecay(
  confidenceScore: number,
  createdAt: Date,
  profileName?: string,
  now?: Date,
): number {
  const profile = profileName
    ? PRESET_DECAY_PROFILES[profileName] ?? PRESET_DECAY_PROFILES.financial
    : PRESET_DECAY_PROFILES.financial;
  const ageDays = daysBetween(createdAt, now ?? new Date());
  const weight = computeDecayWeight(ageDays, profile);
  return confidenceScore * weight;
}

export function computeTemporalRelation(a: Interval, b: Interval) {
  return computeAllenRelation(a, b);
}

export { type Interval, type DecayParams };
