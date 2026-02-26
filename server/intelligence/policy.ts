import { eq, and } from "drizzle-orm";
import { db } from "../db";
import {
  policyRules, policyViolations,
  type PolicyRule, type PolicyViolation,
} from "@shared/schema";

export interface PolicyEvaluationResult {
  passed: boolean;
  violations: { ruleId: number; name: string; severity: string; details: string }[];
}

export async function evaluatePolicy(
  resourceType: string,
  action: string,
  data: Record<string, unknown>,
  workspaceId?: number | null,
): Promise<PolicyEvaluationResult> {
  const conditions = [
    eq(policyRules.resourceType, resourceType),
    eq(policyRules.enabled, true),
  ];
  if (workspaceId) {
    conditions.push(eq(policyRules.workspaceId, workspaceId));
  }

  const rules = await db.select().from(policyRules).where(and(...conditions));
  const violations: PolicyEvaluationResult["violations"] = [];

  for (const rule of rules) {
    if (rule.action !== action && rule.action !== "*") continue;

    const condition = rule.condition as Record<string, unknown>;
    const passed = evaluateCondition(condition, data);

    if (!passed) {
      violations.push({
        ruleId: rule.id,
        name: rule.name,
        severity: rule.severity,
        details: `Policy '${rule.name}' violated for ${action} on ${resourceType}`,
      });
    }
  }

  return { passed: violations.length === 0, violations };
}

function evaluateCondition(condition: Record<string, unknown>, data: Record<string, unknown>): boolean {
  if (!condition || Object.keys(condition).length === 0) return true;

  const op = condition.operator as string | undefined;
  const field = condition.field as string | undefined;
  const value = condition.value;

  if (!field) return true;

  const dataValue = data[field];

  switch (op) {
    case "gt":
      return typeof dataValue === "number" && typeof value === "number" && dataValue > value;
    case "gte":
      return typeof dataValue === "number" && typeof value === "number" && dataValue >= value;
    case "lt":
      return typeof dataValue === "number" && typeof value === "number" && dataValue < value;
    case "lte":
      return typeof dataValue === "number" && typeof value === "number" && dataValue <= value;
    case "eq":
      return dataValue === value;
    case "neq":
      return dataValue !== value;
    case "in":
      return Array.isArray(value) && value.includes(dataValue);
    case "required":
      return dataValue !== undefined && dataValue !== null && dataValue !== "";
    default:
      return true;
  }
}

export async function enforcePolicy(
  resourceType: string,
  action: string,
  entityId: string,
  data: Record<string, unknown>,
  userId?: string,
  workspaceId?: number | null,
): Promise<PolicyEvaluationResult> {
  const result = await evaluatePolicy(resourceType, action, data, workspaceId);

  for (const v of result.violations) {
    await logViolation({
      ruleId: v.ruleId,
      entityType: resourceType,
      entityId,
      userId: userId ?? null,
      action,
      details: { message: v.details, severity: v.severity },
      workspaceId: workspaceId ?? null,
    });
  }

  return result;
}

export async function logViolation(input: {
  ruleId: number;
  entityType: string;
  entityId: string;
  userId: string | null;
  action: string;
  details: Record<string, unknown>;
  workspaceId: number | null;
}): Promise<PolicyViolation> {
  const [row] = await db
    .insert(policyViolations)
    .values({
      ruleId: input.ruleId,
      entityType: input.entityType,
      entityId: input.entityId,
      userId: input.userId,
      action: input.action,
      details: input.details,
      workspaceId: input.workspaceId,
    })
    .returning();
  return row;
}
