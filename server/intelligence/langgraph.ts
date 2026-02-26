import { eq } from "drizzle-orm";
import { db } from "../db";
import {
  langgraphNodes, langgraphExecutions,
  type LanggraphNode, type LanggraphExecution,
} from "@shared/schema";

export async function registerNode(input: {
  nodeName: string;
  nodeType: string;
  entityType?: string;
  description?: string;
  inputSchema?: Record<string, unknown>;
  outputSchema?: Record<string, unknown>;
  workspaceId?: number | null;
}): Promise<LanggraphNode> {
  const existing = await db
    .select()
    .from(langgraphNodes)
    .where(eq(langgraphNodes.nodeName, input.nodeName))
    .limit(1);

  if (existing.length > 0) {
    return existing[0];
  }

  const [row] = await db
    .insert(langgraphNodes)
    .values({
      nodeName: input.nodeName,
      nodeType: input.nodeType,
      entityType: input.entityType ?? null,
      description: input.description ?? null,
      inputSchema: input.inputSchema ?? null,
      outputSchema: input.outputSchema ?? null,
      workspaceId: input.workspaceId ?? null,
    })
    .returning();
  return row;
}

export async function executeNode(
  nodeId: number,
  input: Record<string, unknown>,
  workspaceId?: number | null,
  parentExecutionId?: number,
): Promise<LanggraphExecution> {
  const startTime = Date.now();

  const [execution] = await db
    .insert(langgraphExecutions)
    .values({
      nodeId,
      input,
      output: null,
      status: "running",
      durationMs: null,
      parentExecutionId: parentExecutionId ?? null,
      workspaceId: workspaceId ?? null,
    })
    .returning();

  return execution;
}

export async function completeExecution(
  executionId: number,
  output: Record<string, unknown>,
  status: string = "completed",
  durationMs?: number,
): Promise<LanggraphExecution> {
  const [row] = await db
    .update(langgraphExecutions)
    .set({
      output,
      status,
      durationMs: durationMs ?? null,
    })
    .where(eq(langgraphExecutions.id, executionId))
    .returning();
  return row;
}

export async function logExecution(input: {
  nodeName: string;
  nodeType: string;
  entityType?: string;
  executionInput: Record<string, unknown>;
  executionOutput: Record<string, unknown>;
  status?: string;
  durationMs?: number;
  workspaceId?: number | null;
  parentExecutionId?: number;
}): Promise<{ node: LanggraphNode; execution: LanggraphExecution }> {
  const node = await registerNode({
    nodeName: input.nodeName,
    nodeType: input.nodeType,
    entityType: input.entityType,
    workspaceId: input.workspaceId,
  });

  const [execution] = await db
    .insert(langgraphExecutions)
    .values({
      nodeId: node.id,
      input: input.executionInput,
      output: input.executionOutput,
      status: input.status ?? "completed",
      durationMs: input.durationMs ?? null,
      parentExecutionId: input.parentExecutionId ?? null,
      workspaceId: input.workspaceId ?? null,
    })
    .returning();

  return { node, execution };
}
