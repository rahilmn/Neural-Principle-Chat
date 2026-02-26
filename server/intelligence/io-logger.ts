import { db } from "../db";
import { ioLogs, type IoLog } from "@shared/schema";
import type { Request, Response, NextFunction } from "express";

export async function logRequest(input: {
  method: string;
  path: string;
  requestBody?: Record<string, unknown>;
  userId?: string;
  workspaceId?: number | null;
}): Promise<number> {
  const [row] = await db
    .insert(ioLogs)
    .values({
      method: input.method,
      path: input.path,
      requestBody: input.requestBody ?? null,
      userId: input.userId ?? null,
      workspaceId: input.workspaceId ?? null,
    })
    .returning();
  return row.id;
}

export async function logResponse(
  logId: number,
  responseBody: Record<string, unknown> | null,
  statusCode: number,
  durationMs: number,
  error?: string,
): Promise<void> {
  const { eq } = await import("drizzle-orm");
  await db
    .update(ioLogs)
    .set({
      responseBody,
      statusCode,
      durationMs,
      error: error ?? null,
    })
    .where(eq(ioLogs.id, logId));
}

export function ioLoggerMiddleware() {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (!req.path.startsWith("/api/")) {
      return next();
    }

    const startTime = Date.now();
    let logId: number | null = null;

    try {
      logId = await logRequest({
        method: req.method,
        path: req.path,
        requestBody: req.body && typeof req.body === "object" ? req.body : undefined,
        userId: (req as any).user?.id,
        workspaceId: (req as any).workspaceId ?? null,
      });
    } catch {
    }

    const originalJson = res.json.bind(res);
    res.json = function (body: any) {
      const durationMs = Date.now() - startTime;
      if (logId) {
        logResponse(logId, typeof body === "object" ? body : { data: body }, res.statusCode, durationMs).catch(() => {});
      }
      return originalJson(body);
    };

    next();
  };
}
