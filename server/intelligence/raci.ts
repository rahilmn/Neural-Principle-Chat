import { eq, and } from "drizzle-orm";
import { db } from "../db";
import { raciPolicies, type RaciPolicy } from "@shared/schema";
import type { Request, Response, NextFunction } from "express";

export async function getRaciForAction(
  resourceType: string,
  action: string,
  workspaceId?: number | null,
): Promise<RaciPolicy | null> {
  const conditions = [
    eq(raciPolicies.resourceType, resourceType),
    eq(raciPolicies.action, action),
  ];
  if (workspaceId) {
    conditions.push(eq(raciPolicies.workspaceId, workspaceId));
  }
  const [policy] = await db.select().from(raciPolicies).where(and(...conditions)).limit(1);
  return policy ?? null;
}

export interface RaciCheckResult {
  allowed: boolean;
  reason?: string;
  policy?: RaciPolicy;
}

export async function checkRaci(
  resourceType: string,
  action: string,
  userRole: string,
  workspaceId?: number | null,
): Promise<RaciCheckResult> {
  const policy = await getRaciForAction(resourceType, action, workspaceId);
  if (!policy) {
    return { allowed: true, reason: "No RACI policy defined" };
  }

  const allowedRoles = new Set<string>();
  if (policy.responsibleRole) allowedRoles.add(policy.responsibleRole);
  if (policy.accountableRole) allowedRoles.add(policy.accountableRole);
  const consulted = (policy.consultedRoles ?? []) as string[];
  for (const r of consulted) allowedRoles.add(r);

  if (userRole === "admin" || userRole === "owner") {
    return { allowed: true, policy, reason: "Admin/owner override" };
  }

  if (allowedRoles.size === 0) {
    return { allowed: true, policy, reason: "No role restrictions" };
  }

  if (allowedRoles.has(userRole)) {
    return { allowed: true, policy };
  }

  return {
    allowed: false,
    policy,
    reason: `Role '${userRole}' not authorized for ${action} on ${resourceType}. Required: ${Array.from(allowedRoles).join(", ")}`,
  };
}

export function enforceRls() {
  return async (req: Request, _res: Response, next: NextFunction) => {
    next();
  };
}
