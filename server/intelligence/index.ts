import { validateEntity, logAllViolations } from "./shacl";
import { createVersionedStatement } from "./versioning";
import { addTemporalBounds, computeDecay } from "./temporal";
import { propagateConfidence, computePropagationChain } from "./confidence";
import { checkGate } from "./inference-gate";
import { bayesianUpdate, weightedEvidence } from "./probabilistic";
import { checkRaci } from "./raci";
import { enforcePolicy } from "./policy";
import { detectDrift, alertOnDrift } from "./drift";
import { logExecution } from "./langgraph";
import { embedEntity, logRetrieval } from "./embeddings";
import { registerEndpoint } from "./api-docs";
import { createGraphNode, mapToOntology } from "./owl-mapper";

export interface IntelligenceContext {
  entityType: string;
  entityId: string;
  action: "create" | "update" | "delete" | "read";
  data: Record<string, unknown>;
  userId?: string;
  userRole?: string;
  workspaceId?: number | null;
  sourceSystem?: string;
  confidenceScore?: number;
  domainModule?: string;
  skipSteps?: number[];
}

export interface IntelligenceResult {
  shaclValid: boolean;
  shaclViolationCount: number;
  statementsCreated: number;
  contradictionsFound: number;
  confidenceScore: number;
  gateCheckPassed: boolean;
  raciAllowed: boolean;
  policyPassed: boolean;
  driftDetected: boolean;
  graphNodeIri: string | null;
  embeddingCreated: boolean;
}

export async function applyIntelligenceLayer(ctx: IntelligenceContext): Promise<IntelligenceResult> {
  const result: IntelligenceResult = {
    shaclValid: true,
    shaclViolationCount: 0,
    statementsCreated: 0,
    contradictionsFound: 0,
    confidenceScore: ctx.confidenceScore ?? 1.0,
    gateCheckPassed: true,
    raciAllowed: true,
    policyPassed: true,
    driftDetected: false,
    graphNodeIri: null,
    embeddingCreated: false,
  };

  const skip = new Set(ctx.skipSteps ?? []);
  const startTime = Date.now();

  try {
    if (!skip.has(1)) {
      const validation = await validateEntity(ctx.entityType, ctx.entityId, ctx.data, ctx.workspaceId);
      result.shaclValid = validation.valid;
      result.shaclViolationCount = validation.violations.length;
      if (!validation.valid) {
        await logAllViolations(ctx.entityType, ctx.entityId, validation, ctx.workspaceId);
      }
    }

    if (!skip.has(2) && (ctx.action === "create" || ctx.action === "update")) {
      for (const [key, value] of Object.entries(ctx.data)) {
        if (value === undefined || value === null) continue;
        try {
          const { contradictions } = await createVersionedStatement({
            entityId: ctx.entityId,
            entityType: ctx.entityType,
            propertyName: key,
            value,
            sourceSystem: ctx.sourceSystem ?? "manual",
            confidenceScore: ctx.confidenceScore ?? 1.0,
            domainModule: ctx.domainModule,
            workspaceId: ctx.workspaceId,
          });
          result.statementsCreated++;
          result.contradictionsFound += contradictions.length;
        } catch {
        }
      }
    }

    if (!skip.has(3)) {
      addTemporalBounds(ctx.data);
    }

    if (!skip.has(4)) {
      const confidence = ctx.confidenceScore ?? 1.0;
      const sourceSystem = ctx.sourceSystem ?? "manual";
      const createdAt = (ctx.data.createdAt as Date) ?? new Date();
      const chain = computePropagationChain(ctx.entityId, confidence, sourceSystem, createdAt);
      result.confidenceScore = chain.propagatedConfidence;
    }

    if (!skip.has(5)) {
      const gateResult = await checkGate(ctx.entityType, result.confidenceScore, ctx.workspaceId);
      result.gateCheckPassed = gateResult.passed;
    }

    if (!skip.has(6) && !skip.has(7) && (ctx.action === "create" || ctx.action === "update")) {
      try {
        const mainField = Object.keys(ctx.data)[0];
        if (mainField) {
          await bayesianUpdate({
            entityType: ctx.entityType,
            entityId: ctx.entityId,
            propertyName: mainField,
            evidenceType: ctx.action,
            evidenceValue: ctx.data[mainField],
            likelihoodRatio: result.confidenceScore > 0.5 ? 1.2 : 0.8,
            workspaceId: ctx.workspaceId,
          });
        }
      } catch {
      }
    }

    if (!skip.has(8)) {
      const userRole = ctx.userRole ?? "member";
      const raciResult = await checkRaci(ctx.entityType, ctx.action, userRole, ctx.workspaceId);
      result.raciAllowed = raciResult.allowed;
    }

    if (!skip.has(9) && (ctx.action === "create" || ctx.action === "update" || ctx.action === "delete")) {
      const policyResult = await enforcePolicy(
        ctx.entityType, ctx.action, ctx.entityId, ctx.data, ctx.userId, ctx.workspaceId,
      );
      result.policyPassed = policyResult.passed;
    }

    if (!skip.has(10) && (ctx.action === "create" || ctx.action === "update")) {
      try {
        const driftResult = await detectDrift(ctx.entityType, Object.keys(ctx.data)[0] ?? "default", 30, ctx.workspaceId);
        result.driftDetected = driftResult.drifted;
        if (driftResult.drifted) {
          await alertOnDrift(ctx.entityType, Object.keys(ctx.data)[0] ?? "default", driftResult, ctx.workspaceId);
        }
      } catch {
      }
    }

    if (!skip.has(11)) {
      try {
        const durationMs = Date.now() - startTime;
        await logExecution({
          nodeName: `${ctx.action}_${ctx.entityType}`,
          nodeType: "crud",
          entityType: ctx.entityType,
          executionInput: { entityId: ctx.entityId, action: ctx.action },
          executionOutput: { success: true },
          durationMs,
          workspaceId: ctx.workspaceId,
        });

        const textFields = Object.entries(ctx.data)
          .filter(([, v]) => typeof v === "string" && (v as string).length > 10)
          .slice(0, 3);

        for (const [field, value] of textFields) {
          await embedEntity({
            entityType: ctx.entityType,
            entityId: ctx.entityId,
            fieldName: field,
            sourceText: value as string,
            workspaceId: ctx.workspaceId,
          });
          result.embeddingCreated = true;
        }
      } catch {
      }
    }

    if (!skip.has(14)) {
      try {
        const label = (ctx.data.name as string) ?? (ctx.data.title as string) ?? ctx.entityId;
        const node = await createGraphNode({
          entityType: ctx.entityType,
          entityId: ctx.entityId,
          label,
          description: (ctx.data.description as string) ?? undefined,
          data: ctx.data,
          domainModule: ctx.domainModule,
          workspaceId: ctx.workspaceId,
        });
        result.graphNodeIri = node.iri;
      } catch {
      }
    }
  } catch {
  }

  return result;
}

export {
  validateEntity, logAllViolations, registerConstraint, listConstraints,
} from "./shacl";
export { createVersionedStatement, resolveConflicts } from "./versioning";
export { addTemporalBounds, queryBiTemporal, computeDecay, computeTemporalRelation } from "./temporal";
export { propagateConfidence, computeSourceWeight, decayConfidence, aggregateConfidence, computePropagationChain } from "./confidence";
export { checkGate, executeWithGate, logGateResult } from "./inference-gate";
export { computeProbability, weightedEvidence, bayesianUpdate } from "./probabilistic";
export { checkRaci, getRaciForAction, enforceRls } from "./raci";
export { evaluatePolicy, enforcePolicy, logViolation as logPolicyViolation } from "./policy";
export { detectDrift, computeDriftMagnitude, alertOnDrift } from "./drift";
export { registerNode, executeNode, completeExecution, logExecution } from "./langgraph";
export { embedEntity, semanticSearch, logRetrieval } from "./embeddings";
export { logRequest, logResponse, ioLoggerMiddleware } from "./io-logger";
export { registerEndpoint, generateDocs, getEndpointDoc } from "./api-docs";
export { mapToOntology, createGraphNode, createGraphEdge, registerOwlTypeMapping } from "./owl-mapper";
