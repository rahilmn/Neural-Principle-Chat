import { SOURCE_SYSTEM_PRIORITY } from "@shared/schema";
import { computeDecayWeight, daysBetween, PRESET_DECAY_PROFILES } from "../temporal";

export function computeSourceWeight(sourceSystem: string): number {
  const priority = SOURCE_SYSTEM_PRIORITY[sourceSystem] ?? 99;
  return Math.max(0, 1 - (priority - 1) * 0.1);
}

export function propagateConfidence(
  baseConfidence: number,
  sourceSystem: string,
  ageDays: number,
  decayProfile: string = "financial",
): number {
  const sourceWeight = computeSourceWeight(sourceSystem);
  const profile = PRESET_DECAY_PROFILES[decayProfile] ?? PRESET_DECAY_PROFILES.financial;
  const decayWeight = computeDecayWeight(ageDays, profile);
  return Math.min(1.0, Math.max(0, baseConfidence * sourceWeight * decayWeight));
}

export function decayConfidence(
  confidence: number,
  createdAt: Date,
  profileName: string = "financial",
  now: Date = new Date(),
): number {
  const profile = PRESET_DECAY_PROFILES[profileName] ?? PRESET_DECAY_PROFILES.financial;
  const ageDays = daysBetween(createdAt, now);
  return confidence * computeDecayWeight(ageDays, profile);
}

export function aggregateConfidence(scores: number[]): number {
  if (scores.length === 0) return 0;
  const product = scores.reduce((acc, s) => acc * (1 - s), 1);
  return 1 - product;
}

export interface ConfidencePropagationResult {
  entityId: string;
  originalConfidence: number;
  propagatedConfidence: number;
  sourceWeight: number;
  decayFactor: number;
}

export function computePropagationChain(
  entityId: string,
  confidence: number,
  sourceSystem: string,
  createdAt: Date,
  decayProfile: string = "financial",
): ConfidencePropagationResult {
  const sourceWeight = computeSourceWeight(sourceSystem);
  const ageDays = daysBetween(createdAt, new Date());
  const profile = PRESET_DECAY_PROFILES[decayProfile] ?? PRESET_DECAY_PROFILES.financial;
  const decayFactor = computeDecayWeight(ageDays, profile);
  const propagated = Math.min(1.0, Math.max(0, confidence * sourceWeight * decayFactor));

  return {
    entityId,
    originalConfidence: confidence,
    propagatedConfidence: propagated,
    sourceWeight,
    decayFactor,
  };
}
