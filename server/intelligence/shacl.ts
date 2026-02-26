import { eq, and } from "drizzle-orm";
import { db } from "../db";
import {
  shaclConstraints, shaclViolations,
  type ShaclConstraint, type InsertShaclConstraint,
  type ShaclViolation, type InsertShaclViolation,
} from "@shared/schema";

export async function registerConstraint(input: InsertShaclConstraint): Promise<ShaclConstraint> {
  const [row] = await db.insert(shaclConstraints).values(input).returning();
  return row;
}

export async function listConstraints(targetTable: string, workspaceId?: number | null): Promise<ShaclConstraint[]> {
  const conditions = [eq(shaclConstraints.targetTable, targetTable), eq(shaclConstraints.enabled, true)];
  if (workspaceId) {
    conditions.push(eq(shaclConstraints.workspaceId, workspaceId));
  }
  return db.select().from(shaclConstraints).where(and(...conditions));
}

export interface ValidationResult {
  valid: boolean;
  violations: { constraintId: number; message: string; severity: string; value: unknown }[];
}

export async function validateEntity(
  entityType: string,
  entityId: string,
  data: Record<string, unknown>,
  workspaceId?: number | null,
): Promise<ValidationResult> {
  const constraints = await listConstraints(entityType, workspaceId);
  const violations: ValidationResult["violations"] = [];

  for (const constraint of constraints) {
    const col = constraint.targetColumn;
    if (!col) continue;
    const value = data[col];
    const cv = constraint.constraintValue as Record<string, unknown> | null;
    let passed = true;

    switch (constraint.constraintType) {
      case "required":
        passed = value !== undefined && value !== null && value !== "";
        break;
      case "regex": {
        const pattern = cv?.pattern as string | undefined;
        if (pattern && typeof value === "string") {
          passed = new RegExp(pattern).test(value);
        }
        break;
      }
      case "min": {
        const min = cv?.min as number | undefined;
        if (min !== undefined && typeof value === "number") {
          passed = value >= min;
        }
        break;
      }
      case "max": {
        const max = cv?.max as number | undefined;
        if (max !== undefined && typeof value === "number") {
          passed = value <= max;
        }
        break;
      }
      case "enum": {
        const allowed = cv?.values as string[] | undefined;
        if (allowed && value !== undefined && value !== null) {
          passed = allowed.includes(String(value));
        }
        break;
      }
      case "minLength": {
        const ml = cv?.minLength as number | undefined;
        if (ml !== undefined && typeof value === "string") {
          passed = value.length >= ml;
        }
        break;
      }
      case "maxLength": {
        const ml = cv?.maxLength as number | undefined;
        if (ml !== undefined && typeof value === "string") {
          passed = value.length <= ml;
        }
        break;
      }
      default:
        break;
    }

    if (!passed) {
      violations.push({
        constraintId: constraint.id,
        message: constraint.message ?? `Constraint ${constraint.constraintType} failed on ${col}`,
        severity: constraint.severity,
        value,
      });
    }
  }

  return { valid: violations.length === 0, violations };
}

export async function logViolation(input: InsertShaclViolation): Promise<ShaclViolation> {
  const [row] = await db.insert(shaclViolations).values(input).returning();
  return row;
}

export async function logAllViolations(
  entityType: string,
  entityId: string,
  result: ValidationResult,
  workspaceId?: number | null,
): Promise<ShaclViolation[]> {
  const logged: ShaclViolation[] = [];
  for (const v of result.violations) {
    const row = await logViolation({
      constraintId: v.constraintId,
      entityType,
      entityId,
      violatingValue: v.value as any,
      severity: v.severity,
      message: v.message,
      workspaceId: workspaceId ?? null,
    });
    logged.push(row);
  }
  return logged;
}

export async function seedDefaultConstraints(seeds: Array<{
  targetTable: string;
  targetColumn: string | null;
  constraintType: string;
  constraintValue: Record<string, unknown> | null;
  severity: string;
  message: string;
}>): Promise<number> {
  let count = 0;
  for (const seed of seeds) {
    const existing = await db
      .select()
      .from(shaclConstraints)
      .where(
        and(
          eq(shaclConstraints.targetTable, seed.targetTable),
          eq(shaclConstraints.constraintType, seed.constraintType),
          ...(seed.targetColumn ? [eq(shaclConstraints.targetColumn, seed.targetColumn)] : []),
        ),
      )
      .limit(1);

    if (existing.length === 0) {
      await db.insert(shaclConstraints).values({
        targetTable: seed.targetTable,
        targetColumn: seed.targetColumn,
        constraintType: seed.constraintType,
        constraintValue: seed.constraintValue,
        severity: seed.severity,
        message: seed.message,
        enabled: true,
        workspaceId: null,
      });
      count++;
    }
  }
  return count;
}
