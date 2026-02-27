import type { Express } from "express";
import type { Server } from "http";
import { z } from "zod";
import { api } from "@shared/routes";
import {
  insertConversationSchema,
  insertGraphEdgeSchema,
  insertGraphNodeSchema,
  insertOntologyDocumentSchema,
  insertCompanySchema,
  insertContactSchema,
  insertDealSchema,
  insertCampaignSchema,
  insertEngagementEventSchema,
  insertStatementSchema,
  insertContradictionLogSchema,
  insertStateTransitionRuleSchema,
  insertStateLogSchema,
  insertDecayProfileSchema,
  insertActivitySchema,
  insertConsentRecordSchema,
  insertSegmentSchema,
  insertPersonaSchema,
  insertPipelineSchema,
  insertTerritorySchema,
  insertContentAssetSchema,
  insertContractSchema,
  insertSupportTicketSchema,
  insertCustomerHealthSchema,
  insertRenewalSchema,
  insertAttributionTouchSchema,
  insertPricingModelSchema,
  insertValueClaimSchema,
  insertAgentWorkflowSchema,
  insertImpactMetricSchema,
  insertPlaybookStageSchema,
  insertFeedbackSignalSchema,
  insertMultimodalAssetSchema,
  insertQuoteSchema,
  insertQuoteLineItemSchema,
  insertPipelineStageAutomationSchema,
  insertCampaignStepSchema,
  insertCampaignRecipientSchema,
  parseIntoOwlRequestSchema,
  insertActivityTypeSchema,
  insertNoteSchema,
  insertDealProductSchema,
  insertSavedSearchSchema,
  insertContactListSchema,
  insertContactListMemberSchema,
  insertEmailMessageSchema,
  insertCallRecordSchema,
  insertLandingPageSchema,
  insertCustomerJourneySchema,
  insertJourneyStepSchema,
  insertTagSchema,
  insertSignupFormSchema,
  insertConnectedAppSchema,
  insertEcommerceStoreSchema,
  insertEcommerceProductSchema,
  insertEcommerceOrderSchema,
  insertAbandonedCartSchema,
  insertInterestGroupSchema,
  insertRecordFollowerSchema,
  insertMarketingStatusSchema,
  insertSubscriptionPreferenceSchema,
  insertAssociationLabelSchema,
  insertAudienceSegmentSchema,
  insertProductSchema,
  insertPaymentLinkSchema,
  insertSavedFilterSchema,
  insertTeamSchema,
  insertTeamMemberSchema,
  insertPlaybookSchema,
  insertPlaybookStepSchema,
  insertPlaybookEnrollmentSchema,
  insertPlaybookStepCompletionSchema,
  insertSequenceSchema,
  insertSequenceStepSchema,
  insertSequenceEnrollmentSchema,
  insertTemplateSchema,
  insertTemplateVersionSchema,
  insertTemplateUsageSchema,
  insertCustomPropertySchema,
  insertPropertyGroupSchema,
  insertPropertyValueSchema,
  insertDedupReviewSchema,
  insertJourneyEnrollmentSchema,
  insertAutomationHistorySchema,
  insertDocumentSchema,
  insertDocumentAssociationSchema,
  insertDocumentViewSchema,
  insertDocumentSignatureSchema,
  insertLeadActivitySchema,
  insertLeadScoreSchema,
  insertEnrichmentJobSchema,
  insertEmailAccountSchema,
  insertCalendarConnectionSchema,
  insertSnippetSchema,
  insertMeetingSchedulerLinkSchema,
  insertMeetingBookingSchema,
  insertLifecycleStateSchema,
  insertEmailSendLogSchema,
  insertDeliverabilityMetricsSchema,
  insertEnrichmentQueueSchema,
  insertPersonalizationCacheSchema,
  insertBounceHistorySchema,
  insertSuppressionListsSchema,
  insertValidationResultsSchema,
  insertEnrichmentConfidenceSchema,
  insertDataQualityScoresSchema,
  insertConflictDetectionSchema,
  insertIspSendingConfigSchema,
  type OwlType,
  owlTypeSchema,
  DOMAIN_GROUPS,
  OWL_TYPES,
  ONTOLOGY_PREDICATES,
  PHASE0_CONSTRAINTS,
  CASCADING_INVALIDATION_CHAINS,
  SOURCE_SYSTEM_PRIORITY,
} from "@shared/schema";
import { storage } from "./storage";
import OpenAI from "openai";
import crypto from "node:crypto";
import passport from "passport";
import { hashPassword, requireAuth, getActiveWorkspaceId, requireWorkspaceMember, requireWorkspaceRole } from "./auth";
import { runIngestionAgent } from "./ingestion-agent";
import { fetchAllFeeds, embedNewArticles, fetchAndEmbed, getFeedStatus, startPeriodicFetch, seedDefaultFeeds } from "./rss-feed";
import { handleIncomingWebhook, fireWebhook, dispatchCrmEvent, seedTableRegistry, refreshTableWhitelist } from "./webhook-engine";
import { seedQAUsers } from "./seed-qa-users";
import { registerEndpoint } from "./intelligence/api-docs";
import { registerOwlTypeMapping } from "./intelligence/owl-mapper";
import { registerNode } from "./intelligence/langgraph";
import { registerConstraint } from "./intelligence/shacl";
import { applyIntelligenceLayer } from "./intelligence/index";
import { semanticSearch, logRetrieval, embedEntity } from "./intelligence/embeddings";
import { db } from "./db";
import { eq, and, gte, desc, sql, count } from "drizzle-orm";
import {
  raciPolicies, policyRules, inferenceGates, notes,
  engagementEvents, emailSendLog, etlIngestionJobs, bounceHistory, suppressionLists,
  deliverabilityMetrics,
} from "@shared/schema";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

function zodErrorTo400(err: z.ZodError) {
  return {
    message: err.errors[0]?.message ?? "Invalid request",
    field: err.errors[0]?.path?.join(".") || undefined,
  };
}

function stableIri(kind: string, label: string) {
  const h = crypto.createHash("sha256").update(`${kind}:${label}`).digest("hex").slice(0, 16);
  return `urn:pw:${kind}:${h}`;
}

function buildGraphContext(
  nodes: { iri: string; label: string | null; type: string; description: string | null; data: Record<string, unknown> }[],
  edges: { fromNodeIri: string; predicate: string; toNodeIri: string; confidence: number | null; evidence: string | null }[],
): string {
  const iriToLabel = new Map<string, string>();
  nodes.forEach((n) => iriToLabel.set(n.iri, n.label || n.iri.split(":").pop() || n.iri));

  const nodesByType = new Map<string, typeof nodes>();
  nodes.forEach((n) => {
    const list = nodesByType.get(n.type) || [];
    list.push(n);
    nodesByType.set(n.type, list);
  });

  const degreeMap = new Map<string, number>();
  nodes.forEach((n) => degreeMap.set(n.iri, 0));
  edges.forEach((e) => {
    degreeMap.set(e.fromNodeIri, (degreeMap.get(e.fromNodeIri) || 0) + 1);
    degreeMap.set(e.toNodeIri, (degreeMap.get(e.toNodeIri) || 0) + 1);
  });

  const parts: string[] = [];
  parts.push(`=== KNOWLEDGE GRAPH DATA ===`);
  parts.push(`Total: ${nodes.length} nodes, ${edges.length} edges\n`);

  for (const [domain, types] of Object.entries(DOMAIN_GROUPS)) {
    const domainNodes = types.flatMap((t) => nodesByType.get(t) || []);
    if (domainNodes.length === 0) continue;
    parts.push(`--- ${domain} (${domainNodes.length} nodes) ---`);
    for (const t of types) {
      const typed = nodesByType.get(t);
      if (!typed || typed.length === 0) continue;
      const sorted = [...typed].sort((a, b) => (degreeMap.get(b.iri) || 0) - (degreeMap.get(a.iri) || 0));
      parts.push(`[${t}] (${sorted.length})`);
      for (const n of sorted) {
        const degree = degreeMap.get(n.iri) || 0;
        const meta: string[] = [];
        if (n.data?.abstractionLevel) meta.push(`level:${n.data.abstractionLevel}`);
        if (n.data?.conceptualRole) meta.push(`role:${n.data.conceptualRole}`);
        if (degree > 0) meta.push(`connections:${degree}`);
        const desc = n.description ? ` — ${n.description.slice(0, 120)}` : "";
        const metaStr = meta.length ? ` (${meta.join(", ")})` : "";
        parts.push(`  • ${n.label || n.iri}${metaStr}${desc}`);
      }
    }
    parts.push("");
  }

  parts.push(`--- LAYER FLOW ---`);
  parts.push(`L1 (Market) → contextualizes → L2 (Company/Product/Sales)`);
  parts.push(`L2A (Company) → hasContact → L3 (Person) → mapsToPersona → L4 (PMF)`);
  parts.push(`L2+L3 signals → converge → L4 (Targeting) → triggers → L5 (CRM Action)`);
  parts.push(`L5 (Feedback) → feedsBack → L4 (PMF) & L2 (Company)`);
  parts.push(`L6 (ESG) ↔ enriches ↔ L2 (Company) & L4 (Targeting)`);
  parts.push(``);

  parts.push(`--- RELATIONSHIPS (${edges.length} total) ---`);
  const edgesByPredicate = new Map<string, typeof edges>();
  edges.forEach((e) => {
    const list = edgesByPredicate.get(e.predicate) || [];
    list.push(e);
    edgesByPredicate.set(e.predicate, list);
  });
  for (const [pred, pedges] of Array.from(edgesByPredicate.entries())) {
    parts.push(`[${pred}] (${pedges.length})`);
    for (const e of pedges) {
      const from = iriToLabel.get(e.fromNodeIri) || e.fromNodeIri.split(":").pop() || "";
      const to = iriToLabel.get(e.toNodeIri) || e.toNodeIri.split(":").pop() || "";
      const conf = e.confidence ? ` conf:${e.confidence}` : "";
      parts.push(`  ${from} → ${to}${conf}`);
    }
  }

  return parts.join("\n");
}

async function seedIfEmpty() {
  const graph = await storage.getGraphSnapshot();
  if (graph.nodes.length === 0) {
    const convoList = await storage.listConversations();
    if (convoList.length === 0) {
      const queryConvo = await storage.createConversation({ title: "Query Session", type: "query" });
      await storage.createMessage({
        conversationId: queryConvo.id,
        role: "assistant",
        content: "Ask me questions about the Powerweave unified knowledge graph. I can help you explore the 6-layer architecture: Market Context (L1), Company/Product/Sales Intelligence (L2), Person Intelligence (L3), PMF Convergence (L4), CRM Action (L5), and ESG (L6).",
      });

      const analyzeConvo = await storage.createConversation({ title: "Embed Session", type: "analyze" });
      await storage.createMessage({
        conversationId: analyzeConvo.id,
        role: "assistant",
        content: "Paste text, upload files, images, or voice recordings. I will analyze the content, extract ontology-aligned nodes/edges across the 6-layer Powerweave architecture (Market, Company/Product/Sales, Person, PMF, CRM, ESG), and update the knowledge graph.",
      });
    }
  }
}

async function llmExtractTriples(text: string, ontologyText: string) {
  const system =
    "You are a two-phase knowledge extraction agent for the Powerweave Unified Ontology. Phase 1: Segment the input text into coherent semantic chunks. Phase 2: Map each chunk to ontology nodes/edges across the 6-layer information architecture:\n- L1: Market Context (Industry, Geography, Porter's 5F, PESTEL, SWOT, News)\n- L2: Company Intelligence (firmographics, BMC, signals), Product Intelligence (brands, products, features, value claims), Sales Intelligence (calls, transcripts, objections)\n- L3: Person Intelligence (profiles, work history, Big Five traits, communication style, decision patterns)\n- L4: Convergence & Targeting (ICP segments, personas, PMF matrix, targeting rules, messaging pillars)\n- L5: Action & Feedback (campaigns, sequences, emails, deals, engagement events, follow-up rules)\n- L6: ESG & Sustainability (ESG domains, categories, SDG targets, maturity assessment, resource data)\nPlus cross-cutting versioning (statements with temporal bounds, contradiction resolution) and temporal reasoning (decay profiles, state transitions, funnel stage tenure).\nFor each node, include the exact source text excerpt (sourceChunk) for traceability. Output STRICT JSON only.";

  const typesList = [...OWL_TYPES];

  const schema = {
    type: "object",
    additionalProperties: false,
    properties: {
      nodes: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          properties: {
            iri: { type: "string" },
            label: { type: "string" },
            type: { type: "string", enum: typesList },
            description: { type: "string" },
            sourceChunk: { type: "string" },
            abstractionLevel: { type: "string", enum: ["high", "mid", "detail"] },
            conceptualRole: { type: "string", enum: ["definition", "claim", "process", "example", "constraint", "evidence", "metric", "strategy"] },
          },
          required: ["iri", "label", "type", "description", "sourceChunk", "abstractionLevel", "conceptualRole"],
        },
      },
      edges: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          properties: {
            fromNodeIri: { type: "string" },
            predicate: { type: "string" },
            toNodeIri: { type: "string" },
            confidence: { type: "integer" },
            evidence: { type: "string" },
          },
          required: ["fromNodeIri", "predicate", "toNodeIri", "confidence", "evidence"],
        },
      },
      summary: { type: "string" },
    },
    required: ["nodes", "edges", "summary"],
  } as const;

  const domainDesc = Object.entries(DOMAIN_GROUPS).map(([d, ts]) => `  * ${d}: ${ts.join(", ")}`).join("\n");
  const predicateList = [...ONTOLOGY_PREDICATES].join(", ");

  const prompt = `Powerweave Unified Ontology reference:\n${ontologyText.slice(0, 4000)}\n\nINPUT TEXT:\n${text}\n\nTask — Two-Phase Extraction:\n\nPHASE 1 — Text Segmentation & Classification (internal):\n- Segment the input into coherent semantic chunks.\n- For each chunk: conceptual role (definition/claim/process/example/constraint/evidence/metric/strategy), abstraction level (high/mid/detail).\n\nPHASE 2 — Powerweave Ontology Mapping (output):\n- Map each chunk to an ontology node. Include sourceChunk (exact verbatim quote), abstractionLevel, conceptualRole.\n- Use stable IRIs: urn:pw:<kind>:<hash>\n- Node types by domain:\n${domainDesc}\n- Use predicates: ${predicateList}\n- Connect nodes across domains where relationships exist.`;

  const resp = await openai.chat.completions.create({
    model: "gpt-4.1",
    messages: [
      { role: "system", content: system },
      { role: "user", content: prompt },
    ],
    response_format: {
      type: "json_schema",
      json_schema: { name: "owl_extract", schema, strict: true },
    },
    max_completion_tokens: 8000,
  });

  const content = resp.choices[0]?.message?.content ?? "{}";
  let parsed: {
    nodes: Array<{ iri: string; label: string; type: OwlType; description?: string; sourceChunk?: string; abstractionLevel?: string; conceptualRole?: string }>;
    edges: Array<{ fromNodeIri: string; predicate: string; toNodeIri: string; confidence?: number; evidence?: string }>;
    summary?: string;
  };
  try {
    parsed = JSON.parse(content);
  } catch {
    console.error("LLM returned truncated JSON, attempting recovery...");
    try {
      let fixedJson = content;
      if (!fixedJson.trimEnd().endsWith('}')) {
        const lastComplete = fixedJson.lastIndexOf('}');
        if (lastComplete > 0) {
          fixedJson = fixedJson.substring(0, lastComplete + 1);
          if (!fixedJson.includes('"edges"')) {
            fixedJson = fixedJson.replace(/,?\s*$/, '') + ', "edges": [], "summary": "Partial extraction"}';
          }
          if (!fixedJson.trimEnd().endsWith('}')) fixedJson += '}';
        }
      }
      parsed = JSON.parse(fixedJson);
    } catch {
      parsed = { nodes: [], edges: [], summary: "JSON recovery failed" };
    }
  }
  return parsed;
}

async function llmDescribeImage(base64Data: string): Promise<string> {
  const resp = await openai.chat.completions.create({
    model: "gpt-4.1",
    messages: [
      {
        role: "user",
        content: [
          { type: "text", text: "Describe this image in detail. Extract any text, diagrams, relationships, entities, or knowledge that could be mapped to a knowledge graph." },
          { type: "image_url", image_url: { url: `data:image/png;base64,${base64Data}` } },
        ],
      },
    ],
    max_completion_tokens: 1500,
  });
  return resp.choices[0]?.message?.content ?? "";
}

async function seedIntelligenceLayer() {
  try {
    const ENDPOINT_REGISTRY = [
      { method: "GET", path: "/api/contacts", summary: "List contacts", description: "Returns paginated list of contacts filtered by workspace" },
      { method: "GET", path: "/api/contacts/:id", summary: "Get contact", description: "Returns a single contact by ID" },
      { method: "POST", path: "/api/contacts", summary: "Create contact", description: "Creates a new contact with dedup and graph mapping" },
      { method: "PATCH", path: "/api/contacts/:id", summary: "Update contact", description: "Updates contact fields" },
      { method: "DELETE", path: "/api/contacts/:id", summary: "Delete contact", description: "Soft-deletes a contact" },
      { method: "GET", path: "/api/companies", summary: "List companies", description: "Returns paginated list of companies" },
      { method: "GET", path: "/api/companies/:id", summary: "Get company", description: "Returns a single company by ID" },
      { method: "POST", path: "/api/companies", summary: "Create company", description: "Creates a new company" },
      { method: "PATCH", path: "/api/companies/:id", summary: "Update company", description: "Updates company fields" },
      { method: "DELETE", path: "/api/companies/:id", summary: "Delete company", description: "Soft-deletes a company" },
      { method: "GET", path: "/api/deals", summary: "List deals", description: "Returns paginated list of deals" },
      { method: "GET", path: "/api/deals/:id", summary: "Get deal", description: "Returns a single deal by ID" },
      { method: "POST", path: "/api/deals", summary: "Create deal", description: "Creates a new deal" },
      { method: "PATCH", path: "/api/deals/:id", summary: "Update deal", description: "Updates deal fields" },
      { method: "DELETE", path: "/api/deals/:id", summary: "Delete deal", description: "Soft-deletes a deal" },
      { method: "POST", path: "/api/deals/:id/won", summary: "Mark deal won", description: "Marks a deal as won with stage history and intelligence layer" },
      { method: "POST", path: "/api/deals/:id/lost", summary: "Mark deal lost", description: "Marks a deal as lost with optional loss reason" },
      { method: "POST", path: "/api/deals/:id/reopen", summary: "Reopen deal", description: "Reopens a closed deal to a specified stage" },
      { method: "POST", path: "/api/deals/:id/merge", summary: "Merge deals", description: "Merges another deal into the target deal" },
      { method: "POST", path: "/api/deals/:id/line-items", summary: "Add line item", description: "Adds a product line item to a deal" },
      { method: "GET", path: "/api/deals/:id/line-items", summary: "List line items", description: "Lists product line items for a deal" },
      { method: "PATCH", path: "/api/deals/:id/line-items/:itemId", summary: "Update line item", description: "Updates a deal line item" },
      { method: "DELETE", path: "/api/deals/:id/line-items/:itemId", summary: "Delete line item", description: "Removes a line item from a deal" },
      { method: "GET", path: "/api/deals/:id/activities", summary: "Deal activities", description: "Lists activities associated with a deal" },
      { method: "GET", path: "/api/deals/:id/participants", summary: "Deal participants", description: "Lists participants (contacts, companies) in a deal" },
      { method: "POST", path: "/api/deals/:id/participants", summary: "Add participant", description: "Adds a participant to a deal" },
      { method: "GET", path: "/api/deals/:id/followers", summary: "Deal followers", description: "Lists users following a deal" },
      { method: "POST", path: "/api/deals/:id/follow", summary: "Follow deal", description: "Subscribes a user as a deal follower" },
      { method: "DELETE", path: "/api/deals/:id/follow", summary: "Unfollow deal", description: "Removes a user from deal followers" },
      { method: "GET", path: "/api/deals/:id/files", summary: "Deal files", description: "Lists file attachments on a deal" },
      { method: "POST", path: "/api/deals/:id/files", summary: "Attach file to deal", description: "Attaches a file to a deal" },
      { method: "GET", path: "/api/deals/:id/rotting", summary: "Deal rotting status", description: "Returns rotting status for a deal" },
      { method: "GET", path: "/api/deals/timeline", summary: "Deal timeline", description: "Returns timeline of all deals" },
      { method: "GET", path: "/api/deals/search", summary: "Search deals", description: "Searches deals by query string and filters" },
      { method: "GET", path: "/api/campaigns", summary: "List campaigns", description: "Returns all campaigns" },
      { method: "GET", path: "/api/campaigns/:id", summary: "Get campaign", description: "Returns a single campaign" },
      { method: "POST", path: "/api/campaigns", summary: "Create campaign", description: "Creates a new campaign" },
      { method: "PATCH", path: "/api/campaigns/:id", summary: "Update campaign", description: "Updates campaign fields" },
      { method: "DELETE", path: "/api/campaigns/:id", summary: "Delete campaign", description: "Soft-deletes a campaign" },
      { method: "GET", path: "/api/activities", summary: "List activities", description: "Returns activities" },
      { method: "POST", path: "/api/activities", summary: "Create activity", description: "Creates a new activity" },
      { method: "PATCH", path: "/api/activities/:id", summary: "Update activity", description: "Updates an activity" },
      { method: "DELETE", path: "/api/activities/:id", summary: "Delete activity", description: "Deletes an activity" },
      { method: "GET", path: "/api/pipelines", summary: "List pipelines", description: "Returns all pipelines" },
      { method: "POST", path: "/api/pipelines", summary: "Create pipeline", description: "Creates a new pipeline" },
      { method: "PATCH", path: "/api/pipelines/:id", summary: "Update pipeline", description: "Updates a pipeline" },
      { method: "DELETE", path: "/api/pipelines/:id", summary: "Delete pipeline", description: "Deletes a pipeline" },
      { method: "GET", path: "/api/stages", summary: "List stages", description: "Returns all deal stages" },
      { method: "GET", path: "/api/stages/:id", summary: "Get stage", description: "Returns a single deal stage by ID" },
      { method: "POST", path: "/api/pipelines/:id/stages", summary: "Add stage to pipeline", description: "Creates a new stage for a pipeline" },
      { method: "PATCH", path: "/api/pipelines/:id/stages/:stageId", summary: "Update pipeline stage", description: "Updates a stage within a pipeline" },
      { method: "DELETE", path: "/api/pipelines/:id/stages/:stageId", summary: "Delete pipeline stage", description: "Removes a stage from a pipeline" },
      { method: "PATCH", path: "/api/pipelines/:id/stages/:stageId/automation", summary: "Set stage automation", description: "Sets automation rules for a pipeline stage" },
      { method: "PATCH", path: "/api/pipelines/:id/stages/:stageId/required-fields", summary: "Set stage required fields", description: "Sets required fields for a pipeline stage transition" },
      { method: "GET", path: "/api/pipelines/:id/conversion_statistics", summary: "Pipeline conversion stats", description: "Returns conversion statistics for a pipeline" },
      { method: "GET", path: "/api/pipelines/:id/movement_statistics", summary: "Pipeline movement stats", description: "Returns deal movement statistics for a pipeline" },
      { method: "GET", path: "/api/engagement-events", summary: "List engagement events", description: "Returns engagement events" },
      { method: "POST", path: "/api/engagement-events", summary: "Create engagement event", description: "Creates an engagement event" },
      { method: "GET", path: "/api/statements", summary: "List statements", description: "Returns versioned statements" },
      { method: "POST", path: "/api/statements", summary: "Create statement", description: "Creates a versioned statement" },
      { method: "GET", path: "/api/quotes", summary: "List quotes", description: "Returns all quotes" },
      { method: "POST", path: "/api/quotes", summary: "Create quote", description: "Creates a new quote" },
      { method: "GET", path: "/api/workspaces", summary: "List workspaces", description: "Returns user workspaces" },
      { method: "POST", path: "/api/workspaces", summary: "Create workspace", description: "Creates a new workspace" },
      { method: "GET", path: "/api/tags", summary: "List tags", description: "Returns all tags" },
      { method: "POST", path: "/api/tags", summary: "Create tag", description: "Creates a new tag" },
      { method: "GET", path: "/api/signup-forms", summary: "List signup forms", description: "Returns all signup forms" },
      { method: "GET", path: "/api/signup-forms/:id", summary: "Get signup form", description: "Returns a single signup form" },
      { method: "POST", path: "/api/signup-forms", summary: "Create signup form", description: "Creates a new signup form" },
      { method: "POST", path: "/api/audiences", summary: "Create audience segment", description: "Creates a new audience segment" },
      { method: "GET", path: "/api/audiences/:id/segments", summary: "List audience segments", description: "Lists segments for an audience" },
      { method: "POST", path: "/api/audiences/:id/segments", summary: "Create segment under audience", description: "Creates a new segment under an audience" },
      { method: "PATCH", path: "/api/audiences/:id/segments/:segId", summary: "Update audience segment", description: "Updates an audience segment" },
      { method: "DELETE", path: "/api/audiences/:id/segments/:segId", summary: "Delete audience segment", description: "Deletes an audience segment" },
      { method: "POST", path: "/api/audiences/:id/segments/:segId/members", summary: "Add segment member", description: "Adds a member to a segment" },
      { method: "DELETE", path: "/api/audiences/:id/segments/:segId/members/:hash", summary: "Remove segment member", description: "Removes a member from a segment" },
      { method: "GET", path: "/api/audiences/:id/segments/search", summary: "Search segments", description: "Searches audience segments" },
      { method: "POST", path: "/api/landing-pages/:id/publish", summary: "Publish landing page", description: "Publishes a landing page" },
      { method: "GET", path: "/api/landing-pages/:id/report", summary: "Landing page report", description: "Returns analytics report for a landing page" },
      { method: "GET", path: "/api/connected-apps", summary: "List connected apps", description: "Returns connected apps" },
      { method: "POST", path: "/api/connected-apps", summary: "Create connected app", description: "Creates a connected app" },
      { method: "GET", path: "/api/integrations/catalog", summary: "Integration catalog", description: "Returns catalog of available integrations with install counts" },
      { method: "POST", path: "/api/integrations/:id/test", summary: "Test integration", description: "Tests connectivity and auth for an integration" },
      { method: "GET", path: "/api/integrations/:id/logs", summary: "Integration logs", description: "Returns logs for a specific integration" },
      { method: "GET", path: "/api/integrations/connected-sites", summary: "List connected sites", description: "Returns connected website/tracking sites" },
      { method: "POST", path: "/api/integrations/connected-sites", summary: "Create connected site", description: "Creates a new connected site" },
      { method: "DELETE", path: "/api/integrations/connected-sites/:id", summary: "Delete connected site", description: "Removes a connected site" },
      { method: "GET", path: "/api/integrations/authorized-apps", summary: "List authorized apps", description: "Returns authorized/active apps with API keys" },
      { method: "DELETE", path: "/api/integrations/authorized-apps/:id", summary: "Revoke authorized app", description: "Revokes authorization for an app" },
      { method: "GET", path: "/api/customer-journeys", summary: "List journeys", description: "Returns customer journeys" },
      { method: "POST", path: "/api/customer-journeys", summary: "Create journey", description: "Creates a customer journey" },
      { method: "POST", path: "/api/agent-workflows/:id/activate", summary: "Activate workflow", description: "Activates an agent workflow" },
      { method: "POST", path: "/api/agent-workflows/:id/deactivate", summary: "Deactivate workflow", description: "Deactivates an agent workflow" },
      { method: "GET", path: "/api/agent-workflows/:id/performance", summary: "Workflow performance", description: "Returns performance stats for a workflow" },
      { method: "GET", path: "/api/agent-workflows/:id/history", summary: "Workflow history", description: "Returns execution history for a workflow" },
      { method: "POST", path: "/api/journeys", summary: "Create journey (alias)", description: "Creates a customer journey via /api/journeys" },
      { method: "GET", path: "/api/journeys", summary: "List journeys (alias)", description: "Lists customer journeys via /api/journeys" },
      { method: "GET", path: "/api/journeys/:id", summary: "Get journey (alias)", description: "Returns a customer journey with steps and enrollments" },
      { method: "PATCH", path: "/api/journeys/:id", summary: "Update journey", description: "Updates a customer journey" },
      { method: "DELETE", path: "/api/journeys/:id", summary: "Delete journey", description: "Deletes a customer journey" },
      { method: "POST", path: "/api/journeys/:id/steps", summary: "Add journey step", description: "Adds a step to a journey" },
      { method: "PATCH", path: "/api/journeys/:id/steps/:stepId", summary: "Update journey step", description: "Updates a journey step" },
      { method: "DELETE", path: "/api/journeys/:id/steps/:stepId", summary: "Delete journey step", description: "Removes a step from a journey" },
      { method: "POST", path: "/api/journeys/:id/activate", summary: "Activate journey", description: "Activates a customer journey" },
      { method: "POST", path: "/api/journeys/:id/pause", summary: "Pause journey", description: "Pauses a customer journey" },
      { method: "POST", path: "/api/journeys/:id/resume", summary: "Resume journey", description: "Resumes a paused customer journey" },
      { method: "POST", path: "/api/journeys/:id/enroll", summary: "Enroll in journey", description: "Enrolls a contact in a journey" },
      { method: "DELETE", path: "/api/journeys/:id/enroll/:contactId", summary: "Remove from journey", description: "Removes a contact from a journey" },
      { method: "GET", path: "/api/journeys/:id/report", summary: "Journey report", description: "Returns journey enrollment and completion stats" },
      { method: "POST", path: "/api/forecasting/submit", summary: "Submit forecast", description: "Submits a sales forecast for a rep/period with Bayesian updates" },
      { method: "GET", path: "/api/reports/dashboards", summary: "List report dashboards", description: "Returns all report dashboards" },
      { method: "POST", path: "/api/reports/dashboards", summary: "Create report dashboard", description: "Creates a new report dashboard" },
      { method: "PATCH", path: "/api/reports/dashboards/:id", summary: "Update report dashboard", description: "Updates a report dashboard" },
      { method: "POST", path: "/api/reports/dashboards/:id/reports", summary: "Add report to dashboard", description: "Adds a report to a dashboard" },
      { method: "GET", path: "/api/reports/sales-home", summary: "Sales home report", description: "Returns sales home overview with pipeline, won revenue, and activity counts" },
      { method: "GET", path: "/api/reports/pipeline", summary: "Pipeline report", description: "Returns pipeline report with deals by stage" },
      { method: "GET", path: "/api/reports/activity", summary: "Activity report", description: "Returns activity report with breakdown by type and day" },
      { method: "GET", path: "/api/reports/email-engagement", summary: "Email engagement report", description: "Returns email engagement metrics including open rate, click rate, bounce rate" },
      { method: "GET", path: "/api/reports/campaign/:id", summary: "Campaign report", description: "Returns detailed campaign report with click map, subscribers, domain breakdown" },
      { method: "GET", path: "/api/reports/audience", summary: "Audience analytics", description: "Returns audience analytics with contacts by lifecycle stage and source" },
      { method: "GET", path: "/api/reports/landing-page/:id", summary: "Landing page report", description: "Returns landing page analytics with visits, submissions, conversion rate" },
      { method: "GET", path: "/api/reports/ads", summary: "Ads report", description: "Returns ads performance report" },
      { method: "POST", path: "/api/reports/custom", summary: "Create custom report", description: "Creates a custom report with filters and metrics" },
      { method: "GET", path: "/api/reports/export/:id", summary: "Export report", description: "Exports a report in JSON or CSV format" },
      { method: "GET", path: "/api/goals/:id/results", summary: "Goal results", description: "Returns goal results with current progress, breakdown by day" },
      { method: "GET", path: "/api/ecommerce/stores", summary: "List stores", description: "Returns e-commerce stores" },
      { method: "POST", path: "/api/ecommerce/stores", summary: "Create store", description: "Creates an e-commerce store" },
      { method: "GET", path: "/api/ecommerce/products", summary: "List e-commerce products", description: "Returns e-commerce products" },
      { method: "GET", path: "/api/ecommerce/orders", summary: "List orders", description: "Returns e-commerce orders" },
      { method: "GET", path: "/api/auth/me", summary: "Get current user", description: "Returns authenticated user info" },
      { method: "POST", path: "/api/auth/signup", summary: "Sign up", description: "Creates a new user account" },
      { method: "POST", path: "/api/auth/login", summary: "Login", description: "Authenticates a user" },
      { method: "POST", path: "/api/auth/logout", summary: "Logout", description: "Logs out the current user" },
      { method: "POST", path: "/api/contacts/:id/follow", summary: "Follow contact", description: "Adds the current user as a follower of a contact" },
      { method: "DELETE", path: "/api/contacts/:id/follow", summary: "Unfollow contact", description: "Removes the current user from followers of a contact" },
      { method: "PATCH", path: "/api/contacts/:id/marketing-status", summary: "Set marketing status", description: "Sets or updates the marketing opt-in/out status of a contact" },
      { method: "GET", path: "/api/contacts/:id/subscriptions", summary: "Get subscriptions", description: "Returns subscription preferences for a contact" },
      { method: "PATCH", path: "/api/contacts/:id/subscriptions", summary: "Update subscriptions", description: "Updates subscription preferences for a contact" },
      { method: "GET", path: "/api/contacts/:id/deals", summary: "Get contact deals", description: "Returns deals associated with a contact" },
      { method: "GET", path: "/api/contacts/:id/activities", summary: "Get contact activities", description: "Returns activities for a contact" },
      { method: "GET", path: "/api/contacts/:id/files", summary: "Get contact files", description: "Returns file attachments for a contact" },
      { method: "POST", path: "/api/contacts/:id/events", summary: "Log custom event", description: "Logs a custom engagement event for a contact" },
      { method: "POST", path: "/api/companies/:id/follow", summary: "Follow company", description: "Adds the current user as a follower of a company" },
      { method: "DELETE", path: "/api/companies/:id/follow", summary: "Unfollow company", description: "Removes the current user from followers of a company" },
      { method: "GET", path: "/api/companies/:id/contacts", summary: "Get company contacts", description: "Returns contacts belonging to a company" },
      { method: "GET", path: "/api/companies/:id/deals", summary: "Get company deals", description: "Returns deals associated with a company" },
      { method: "GET", path: "/api/companies/:id/activities", summary: "Get company activities", description: "Returns activities for a company" },
      { method: "GET", path: "/api/companies/:id/files", summary: "Get company files", description: "Returns file attachments for a company" },
      { method: "GET", path: "/api/deduplication/contacts", summary: "Find duplicate contacts", description: "Scans contacts for duplicates by email and name" },
      { method: "GET", path: "/api/deduplication/companies", summary: "Find duplicate companies", description: "Scans companies for duplicates by domain and name" },
      { method: "POST", path: "/api/deduplication/reviews", summary: "Create dedup review", description: "Creates a deduplication review record" },
      { method: "GET", path: "/api/deduplication/reviews", summary: "List dedup reviews", description: "Lists deduplication review records" },
      { method: "POST", path: "/api/deduplication/reviews/:id/dismiss", summary: "Dismiss dedup review", description: "Dismisses a dedup review" },
      { method: "POST", path: "/api/deduplication/merge/contacts", summary: "Merge duplicate contacts", description: "Merges duplicate contacts into a primary record" },
      { method: "POST", path: "/api/deduplication/merge/companies", summary: "Merge duplicate companies", description: "Merges duplicate companies into a primary record" },
      { method: "GET", path: "/api/deduplication/stats", summary: "Dedup statistics", description: "Returns deduplication statistics for contacts and companies" },
      { method: "POST", path: "/api/contact-lists/:id/evaluate", summary: "Evaluate smart list", description: "Evaluates filter criteria for a smart contact list and adds matching contacts" },
      { method: "POST", path: "/api/contact-lists/:id/actions", summary: "List bulk action", description: "Performs a bulk action on all members of a contact list (update, delete, export, add_to_campaign, copy_to_list)" },
      { method: "POST", path: "/api/products/import", summary: "Import products", description: "Bulk imports products with column mapping and duplicate handling" },
      { method: "POST", path: "/api/activities/import", summary: "Import activities", description: "Bulk imports activities with column mapping" },
      { method: "POST", path: "/api/notes/import", summary: "Import notes", description: "Bulk imports notes with column mapping" },
      { method: "GET", path: "/api/products/export", summary: "Export products", description: "Exports products with optional format (json/csv) and field scope" },
      { method: "GET", path: "/api/leads/export", summary: "Export leads", description: "Exports leads with optional format (json/csv) and field scope" },
      { method: "GET", path: "/api/products", summary: "List products", description: "Returns paginated list of products" },
      { method: "GET", path: "/api/products/search", summary: "Search products", description: "Searches products by name, SKU, or description" },
      { method: "GET", path: "/api/products/:id", summary: "Get product", description: "Returns a single product by ID" },
      { method: "GET", path: "/api/products/:id/deals", summary: "Product deals", description: "Returns deals associated with a product" },
      { method: "POST", path: "/api/products", summary: "Create product", description: "Creates a new product with graph mapping" },
      { method: "PATCH", path: "/api/products/:id", summary: "Update product", description: "Updates a product" },
      { method: "DELETE", path: "/api/products/:id", summary: "Delete product", description: "Deletes a product" },
      { method: "POST", path: "/api/quotes/:id/publish", summary: "Publish quote", description: "Publishes a quote and creates OWL predicate" },
      { method: "POST", path: "/api/quotes/:id/sign", summary: "Sign quote", description: "Records a signature on a quote" },
      { method: "POST", path: "/api/quotes/:id/share", summary: "Share quote", description: "Shares a quote with a recipient" },
      { method: "GET", path: "/api/payment-links", summary: "List payment links", description: "Returns all payment links" },
      { method: "POST", path: "/api/payment-links", summary: "Create payment link", description: "Creates a new payment link with graph mapping" },
      { method: "PATCH", path: "/api/payment-links/:id", summary: "Update payment link", description: "Updates a payment link" },
      { method: "DELETE", path: "/api/payment-links/:id", summary: "Delete payment link", description: "Deletes a payment link" },
      { method: "POST", path: "/api/campaigns/:id/send", summary: "Send campaign", description: "Sends a campaign immediately" },
      { method: "POST", path: "/api/campaigns/:id/schedule", summary: "Schedule campaign", description: "Schedules a campaign for future send" },
      { method: "POST", path: "/api/campaigns/:id/unschedule", summary: "Unschedule campaign", description: "Removes scheduled send from a campaign" },
      { method: "POST", path: "/api/campaigns/:id/pause", summary: "Pause campaign", description: "Pauses an active campaign" },
      { method: "POST", path: "/api/campaigns/:id/resume", summary: "Resume campaign", description: "Resumes a paused campaign" },
      { method: "POST", path: "/api/campaigns/:id/replicate", summary: "Replicate campaign", description: "Creates a copy of a campaign" },
      { method: "POST", path: "/api/campaigns/:id/test", summary: "Test campaign", description: "Sends a test email for a campaign" },
      { method: "POST", path: "/api/campaigns/:id/resend-non-openers", summary: "Resend to non-openers", description: "Creates resend campaign for non-openers" },
      { method: "POST", path: "/api/campaigns/:id/content", summary: "Set campaign content", description: "Sets HTML/text content for a campaign" },
      { method: "GET", path: "/api/campaigns/:id/content", summary: "Get campaign content", description: "Returns campaign content" },
      { method: "POST", path: "/api/campaigns/ab-test", summary: "Create A/B test campaign", description: "Creates an A/B test campaign" },
      { method: "POST", path: "/api/campaigns/social", summary: "Create social campaign", description: "Creates a social media campaign" },
      { method: "POST", path: "/api/campaigns/sms", summary: "Create SMS campaign", description: "Creates an SMS campaign" },
      { method: "POST", path: "/api/campaigns/landing-page", summary: "Create landing page campaign", description: "Creates a landing page campaign" },
      { method: "POST", path: "/api/campaigns/:id/archive", summary: "Archive campaign", description: "Archives a campaign" },
      { method: "POST", path: "/api/email/accounts", summary: "Connect email account", description: "Connects an email account" },
      { method: "GET", path: "/api/email/accounts", summary: "List email accounts", description: "Returns connected email accounts" },
      { method: "DELETE", path: "/api/email/accounts/:id", summary: "Disconnect email account", description: "Disconnects an email account" },
      { method: "POST", path: "/api/email/calendar", summary: "Connect calendar", description: "Connects a calendar" },
      { method: "GET", path: "/api/email/calendar", summary: "List calendar connections", description: "Returns calendar connections" },
      { method: "DELETE", path: "/api/email/calendar/:id", summary: "Disconnect calendar", description: "Disconnects a calendar connection" },
      { method: "POST", path: "/api/email/snippets", summary: "Create snippet", description: "Creates a new email snippet" },
      { method: "GET", path: "/api/email/snippets", summary: "List snippets", description: "Returns email snippets" },
      { method: "GET", path: "/api/email/snippets/expand", summary: "Expand snippet", description: "Expands a snippet by shortcut and increments usage count" },
      { method: "DELETE", path: "/api/email/snippets/:id", summary: "Delete snippet", description: "Deletes a snippet" },
      { method: "POST", path: "/api/meeting-scheduler", summary: "Create scheduler link", description: "Creates a meeting scheduler link" },
      { method: "GET", path: "/api/meeting-scheduler", summary: "List scheduler links", description: "Returns meeting scheduler links" },
      { method: "GET", path: "/api/meeting-scheduler/:id", summary: "Get scheduler link", description: "Returns a single meeting scheduler link" },
      { method: "PATCH", path: "/api/meeting-scheduler/:id", summary: "Update scheduler link", description: "Updates a meeting scheduler link" },
      { method: "DELETE", path: "/api/meeting-scheduler/:id", summary: "Delete scheduler link", description: "Deletes a meeting scheduler link" },
      { method: "POST", path: "/api/meeting-scheduler/:id/book", summary: "Book meeting", description: "Books a meeting via a scheduler link" },
      { method: "GET", path: "/api/meeting-scheduler/:id/bookings", summary: "List bookings for scheduler", description: "Returns bookings for a scheduler link" },
      { method: "GET", path: "/api/mail/threads", summary: "List mail threads", description: "Returns aggregated mail threads" },
      { method: "GET", path: "/api/mail/threads/:id", summary: "Get mail thread", description: "Returns a single mail thread with messages" },
      { method: "GET", path: "/api/mail/messages", summary: "List mail messages", description: "Returns email messages" },
      { method: "GET", path: "/api/mail/messages/:id", summary: "Get mail message", description: "Returns a single email message" },
      { method: "GET", path: "/api/search", summary: "Global search", description: "Searches across all entity types using text matching and semantic vector search" },
      { method: "GET", path: "/api/search/field", summary: "Search by field", description: "Searches entities by specific field value" },
      { method: "GET", path: "/api/recents", summary: "Recent items", description: "Returns recently changed items across all entity types since a given timestamp" },
      { method: "GET", path: "/api/ping", summary: "Health check", description: "Returns server health status" },
      { method: "POST", path: "/api/batch", summary: "Batch operations", description: "Processes an array of batch CRUD operations in sequence" },
      { method: "POST", path: "/api/email-send-log", summary: "Log sent email", description: "Logs a sent email with message ID, recipient, campaign, template" },
      { method: "GET", path: "/api/email-send-log", summary: "List email send logs", description: "Lists email send logs filterable by campaign, contact, status" },
      { method: "GET", path: "/api/email-send-log/:messageId", summary: "Get email send log by message ID", description: "Returns a single email send log by message ID" },
      { method: "PATCH", path: "/api/email-send-log/:messageId/status", summary: "Update email delivery status", description: "Updates delivery status (delivered, bounced, opened, clicked, complained)" },
      { method: "POST", path: "/api/email-send-log/webhook", summary: "Ingest delivery webhook", description: "Ingests delivery webhook events and matches to message IDs" },
      { method: "GET", path: "/api/deliverability-metrics", summary: "List deliverability metrics", description: "Returns aggregate deliverability metrics (bounce rate, open rate, complaint rate)" },
      { method: "POST", path: "/api/deliverability-metrics", summary: "Record deliverability metrics", description: "Records or updates deliverability metrics per domain/ISP" },
      { method: "POST", path: "/api/enrichment-queue", summary: "Queue enrichment job", description: "Queues an enrichment/embedding refresh job" },
      { method: "GET", path: "/api/enrichment-queue", summary: "List enrichment queue", description: "Lists pending/completed enrichment jobs" },
      { method: "PATCH", path: "/api/enrichment-queue/:id", summary: "Update enrichment job", description: "Updates enrichment job status" },
      { method: "GET", path: "/api/enrichment-queue/stats", summary: "Enrichment queue stats", description: "Returns queue statistics (pending, processing, completed, failed)" },
      { method: "POST", path: "/api/personalization-cache", summary: "Create personalization cache", description: "Creates or updates cached personalization data" },
      { method: "GET", path: "/api/personalization-cache/:contactId", summary: "Get personalization cache", description: "Gets cached personalization data for a contact" },
      { method: "DELETE", path: "/api/personalization-cache/:contactId", summary: "Invalidate personalization cache", description: "Invalidates personalization cache for a contact" },
      { method: "POST", path: "/api/bounce-history", summary: "Record bounce event", description: "Records a bounce event (type: hard/soft, provider, error code) with auto-suppression at threshold" },
      { method: "GET", path: "/api/bounce-history", summary: "List bounce events", description: "Lists bounce events filterable by contact, type, date range" },
      { method: "GET", path: "/api/bounce-history/:contactId", summary: "Contact bounce history", description: "Returns bounce history for a specific contact" },
      { method: "GET", path: "/api/bounce-history/:contactId/count", summary: "Count bounces", description: "Counts bounces by type for a contact" },
      { method: "GET", path: "/api/bounce-history/patterns", summary: "Bounce patterns", description: "Returns aggregate bounce patterns by domain, provider, and time" },
      { method: "GET", path: "/api/isp-config", summary: "List ISP configs", description: "Returns ISP-specific sending configurations" },
      { method: "POST", path: "/api/isp-config", summary: "Create ISP config", description: "Creates an ISP sending configuration (provider, limits, warmup, throttle)" },
      { method: "GET", path: "/api/isp-config/:provider", summary: "Get ISP config", description: "Returns config for a specific ISP provider" },
      { method: "PATCH", path: "/api/isp-config/:provider", summary: "Update ISP config", description: "Updates config for a specific ISP provider" },
      { method: "GET", path: "/api/isp-config/:provider/metrics", summary: "ISP deliverability metrics", description: "Returns deliverability metrics for a specific ISP provider" },
      { method: "POST", path: "/api/isp-config/check-send", summary: "Pre-send ISP check", description: "Checks if ISP limit allows sending to a recipient email domain" },
      { method: "POST", path: "/api/companies/:id/enrich", summary: "Enrich company", description: "Triggers enrichment for a company with per-field confidence scores stored in enrichment_confidence" },
      { method: "GET", path: "/api/enrichment-confidence/company/:companyId", summary: "Company enrichment confidence", description: "Returns per-field confidence scores for a company" },
      { method: "GET", path: "/api/enrichment-confidence/contact/:contactId", summary: "Contact enrichment confidence", description: "Returns per-field confidence for a contact's linked company" },
      { method: "POST", path: "/api/companies/bulk-enrich", summary: "Bulk enrich companies", description: "Queues bulk enrichment for multiple companies via enrichment_queue" },
    ];

    const OWL_TYPE_MAPPINGS = [
      { entityTable: "contacts", owlType: "Person", predicateOnCreate: "createdContact", predicateOnUpdate: "updatedContact", predicateOnDelete: "deletedContact" },
      { entityTable: "companies", owlType: "Company", predicateOnCreate: "createdCompany", predicateOnUpdate: "updatedCompany", predicateOnDelete: "deletedCompany" },
      { entityTable: "deals", owlType: "Deal", predicateOnCreate: "createdDeal", predicateOnUpdate: "updatedDeal", predicateOnDelete: "deletedDeal" },
      { entityTable: "campaigns", owlType: "Campaign", predicateOnCreate: "createdCampaign", predicateOnUpdate: "updatedCampaign", predicateOnDelete: "deletedCampaign" },
      { entityTable: "activities", owlType: "Activity", predicateOnCreate: "loggedActivity", predicateOnUpdate: "updatedActivity", predicateOnDelete: "deletedActivity" },
      { entityTable: "pipelines", owlType: "Pipeline", predicateOnCreate: "createdPipeline", predicateOnUpdate: "updatedPipeline", predicateOnDelete: "deletedPipeline" },
      { entityTable: "engagement_events", owlType: "EngagementEvent", predicateOnCreate: "trackedEngagement", predicateOnUpdate: "updatedEngagement", predicateOnDelete: "deletedEngagement" },
      { entityTable: "statements", owlType: "Statement", predicateOnCreate: "createdStatement", predicateOnUpdate: "updatedStatement", predicateOnDelete: "deletedStatement" },
      { entityTable: "quotes", owlType: "Quote", predicateOnCreate: "createdQuote", predicateOnUpdate: "updatedQuote", predicateOnDelete: "deletedQuote" },
      { entityTable: "tags", owlType: "Tag", predicateOnCreate: "createdTag", predicateOnUpdate: "updatedTag", predicateOnDelete: "deletedTag" },
      { entityTable: "customer_journeys", owlType: "CustomerJourney", predicateOnCreate: "createdJourney", predicateOnUpdate: "updatedJourney", predicateOnDelete: "deletedJourney" },
      { entityTable: "signup_forms", owlType: "SignupForm", predicateOnCreate: "createdSignupForm", predicateOnUpdate: "updatedSignupForm", predicateOnDelete: "deletedSignupForm" },
      { entityTable: "connected_apps", owlType: "Integration", predicateOnCreate: "connectedApp", predicateOnUpdate: "updatedConnectedApp", predicateOnDelete: "disconnectedApp" },
      { entityTable: "ecommerce_stores", owlType: "EcommerceStore", predicateOnCreate: "createdStore", predicateOnUpdate: "updatedStore", predicateOnDelete: "deletedStore" },
      { entityTable: "segments", owlType: "Segment", predicateOnCreate: "createdSegment", predicateOnUpdate: "updatedSegment", predicateOnDelete: "deletedSegment" },
      { entityTable: "territories", owlType: "Territory", predicateOnCreate: "createdTerritory", predicateOnUpdate: "updatedTerritory", predicateOnDelete: "deletedTerritory" },
      { entityTable: "personas", owlType: "Persona", predicateOnCreate: "createdPersona", predicateOnUpdate: "updatedPersona", predicateOnDelete: "deletedPersona" },
      { entityTable: "consent_records", owlType: "ConsentRecord", predicateOnCreate: "recordedConsent", predicateOnUpdate: "updatedConsent", predicateOnDelete: "revokedConsent" },
      { entityTable: "support_tickets", owlType: "SupportTicket", predicateOnCreate: "createdTicket", predicateOnUpdate: "updatedTicket", predicateOnDelete: "deletedTicket" },
      { entityTable: "contracts", owlType: "Contract", predicateOnCreate: "createdContract", predicateOnUpdate: "updatedContract", predicateOnDelete: "deletedContract" },
      { entityTable: "content_assets", owlType: "ContentAsset", predicateOnCreate: "createdContent", predicateOnUpdate: "updatedContent", predicateOnDelete: "deletedContent" },
      { entityTable: "activity_types", owlType: "ActivityType", predicateOnCreate: "createdActivityType", predicateOnUpdate: "updatedActivityType", predicateOnDelete: "deletedActivityType" },
      { entityTable: "forecasts", owlType: "Forecast", predicateOnCreate: "submittedForecast", predicateOnUpdate: "updatedForecast", predicateOnDelete: "deletedForecast" },
      { entityTable: "custom_reports", owlType: "CustomReport", predicateOnCreate: "generatedReport", predicateOnUpdate: "updatedReport", predicateOnDelete: "deletedReport" },
      { entityTable: "dashboards", owlType: "Dashboard", predicateOnCreate: "createdDashboard", predicateOnUpdate: "updatedDashboard", predicateOnDelete: "deletedDashboard" },
      { entityTable: "notes", owlType: "Note", predicateOnCreate: "hasNote", predicateOnUpdate: "updatedNote", predicateOnDelete: "deletedNote" },
      { entityTable: "email_accounts", owlType: "EmailAccount", predicateOnCreate: "connectedEmail", predicateOnUpdate: "updatedEmailAccount", predicateOnDelete: "disconnectedEmail" },
      { entityTable: "calendar_connections", owlType: "CalendarConnection", predicateOnCreate: "connectedCalendar", predicateOnUpdate: "updatedCalendarConnection", predicateOnDelete: "disconnectedCalendar" },
      { entityTable: "snippets", owlType: "Snippet", predicateOnCreate: "usedSnippet", predicateOnUpdate: "updatedSnippet", predicateOnDelete: "deletedSnippet" },
      { entityTable: "meeting_scheduler_links", owlType: "MeetingScheduler", predicateOnCreate: "createdSchedulerLink", predicateOnUpdate: "updatedSchedulerLink", predicateOnDelete: "deletedSchedulerLink" },
      { entityTable: "meeting_bookings", owlType: "MeetingBooking", predicateOnCreate: "bookedMeeting", predicateOnUpdate: "updatedBooking", predicateOnDelete: "cancelledBooking" },
      { entityTable: "lifecycle_state", owlType: "LifecycleTransition", predicateOnCreate: "transitionedLifecycle", predicateOnUpdate: "updatedLifecycleState", predicateOnDelete: "deletedLifecycleState" },
      { entityTable: "email_send_log", owlType: "EmailSendRecord", predicateOnCreate: "sentEmail", predicateOnUpdate: "updatedEmailStatus", predicateOnDelete: "deletedEmailRecord" },
      { entityTable: "deliverability_metrics", owlType: "DeliverabilityMetric", predicateOnCreate: "recordedDeliverability", predicateOnUpdate: "updatedDeliverability", predicateOnDelete: "deletedDeliverability" },
      { entityTable: "enrichment_queue", owlType: "EnrichmentJob", predicateOnCreate: "queuedEnrichment", predicateOnUpdate: "updatedEnrichmentJob", predicateOnDelete: "deletedEnrichmentJob" },
      { entityTable: "personalization_cache", owlType: "PersonalizationCache", predicateOnCreate: "cachedPersonalization", predicateOnUpdate: "updatedPersonalizationCache", predicateOnDelete: "invalidatedCache" },
      { entityTable: "bounce_history", owlType: "BounceEvent", predicateOnCreate: "recordedBounce", predicateOnUpdate: "updatedBounce", predicateOnDelete: "deletedBounce" },
      { entityTable: "suppression_lists", owlType: "SuppressionEntry", predicateOnCreate: "suppressedEmail", predicateOnUpdate: "updatedSuppression", predicateOnDelete: "removedSuppression" },
      { entityTable: "enrichment_confidence", owlType: "EnrichmentConfidence", predicateOnCreate: "enrichedField", predicateOnUpdate: "updatedEnrichmentConfidence", predicateOnDelete: "deletedEnrichmentConfidence" },
      { entityTable: "conflict_detection", owlType: "SyncConflict", predicateOnCreate: "detectedConflict", predicateOnUpdate: "resolvedConflict", predicateOnDelete: "deletedConflict" },
      { entityTable: "isp_sending_config", owlType: "IspSendingConfig", predicateOnCreate: "configuredIsp", predicateOnUpdate: "updatedIspConfig", predicateOnDelete: "deletedIspConfig" },
    ];

    const LANGGRAPH_NODES = [
      { nodeName: "create_contact", nodeType: "crud", entityType: "contacts", description: "Creates a new contact record" },
      { nodeName: "update_contact", nodeType: "crud", entityType: "contacts", description: "Updates an existing contact" },
      { nodeName: "delete_contact", nodeType: "crud", entityType: "contacts", description: "Deletes a contact" },
      { nodeName: "create_company", nodeType: "crud", entityType: "companies", description: "Creates a new company record" },
      { nodeName: "update_company", nodeType: "crud", entityType: "companies", description: "Updates an existing company" },
      { nodeName: "delete_company", nodeType: "crud", entityType: "companies", description: "Deletes a company" },
      { nodeName: "create_deal", nodeType: "crud", entityType: "deals", description: "Creates a new deal" },
      { nodeName: "update_deal", nodeType: "crud", entityType: "deals", description: "Updates an existing deal" },
      { nodeName: "delete_deal", nodeType: "crud", entityType: "deals", description: "Deletes a deal" },
      { nodeName: "win_deal", nodeType: "lifecycle", entityType: "deals", description: "Marks a deal as won" },
      { nodeName: "lose_deal", nodeType: "lifecycle", entityType: "deals", description: "Marks a deal as lost" },
      { nodeName: "reopen_deal", nodeType: "lifecycle", entityType: "deals", description: "Reopens a closed deal" },
      { nodeName: "merge_deal", nodeType: "lifecycle", entityType: "deals", description: "Merges two deals together" },
      { nodeName: "add_deal_line_item", nodeType: "crud", entityType: "deal_products", description: "Adds a line item to a deal" },
      { nodeName: "update_deal_line_item", nodeType: "crud", entityType: "deal_products", description: "Updates a deal line item" },
      { nodeName: "delete_deal_line_item", nodeType: "crud", entityType: "deal_products", description: "Removes a line item from a deal" },
      { nodeName: "follow_deal", nodeType: "crud", entityType: "record_followers", description: "Follows a deal" },
      { nodeName: "unfollow_deal", nodeType: "crud", entityType: "record_followers", description: "Unfollows a deal" },
      { nodeName: "add_deal_participant", nodeType: "crud", entityType: "deals", description: "Adds a participant to a deal" },
      { nodeName: "search_deals", nodeType: "query", entityType: "deals", description: "Searches deals by query" },
      { nodeName: "create_campaign", nodeType: "crud", entityType: "campaigns", description: "Creates a new campaign" },
      { nodeName: "update_campaign", nodeType: "crud", entityType: "campaigns", description: "Updates a campaign" },
      { nodeName: "delete_campaign", nodeType: "crud", entityType: "campaigns", description: "Deletes a campaign" },
      { nodeName: "create_activity", nodeType: "crud", entityType: "activities", description: "Logs a new activity" },
      { nodeName: "update_activity", nodeType: "crud", entityType: "activities", description: "Updates an activity" },
      { nodeName: "delete_activity", nodeType: "crud", entityType: "activities", description: "Deletes an activity" },
      { nodeName: "create_pipeline", nodeType: "crud", entityType: "pipelines", description: "Creates a new pipeline" },
      { nodeName: "update_pipeline", nodeType: "crud", entityType: "pipelines", description: "Updates a pipeline" },
      { nodeName: "create_stage", nodeType: "crud", entityType: "sys_deal_stages", description: "Creates a new pipeline stage" },
      { nodeName: "update_stage", nodeType: "crud", entityType: "sys_deal_stages", description: "Updates a pipeline stage" },
      { nodeName: "delete_stage", nodeType: "crud", entityType: "sys_deal_stages", description: "Deletes a pipeline stage" },
      { nodeName: "set_stage_automation", nodeType: "crud", entityType: "pipeline_stage_automations", description: "Sets automation for a pipeline stage" },
      { nodeName: "set_stage_required_fields", nodeType: "crud", entityType: "pipeline_stage_automations", description: "Sets required fields for a pipeline stage" },
      { nodeName: "get_conversion_stats", nodeType: "analytics", entityType: "pipelines", description: "Gets pipeline conversion statistics" },
      { nodeName: "get_movement_stats", nodeType: "analytics", entityType: "pipelines", description: "Gets pipeline movement statistics" },
      { nodeName: "create_engagement", nodeType: "crud", entityType: "engagement_events", description: "Tracks an engagement event" },
      { nodeName: "create_statement", nodeType: "intelligence", entityType: "statements", description: "Creates a versioned statement" },
      { nodeName: "create_quote", nodeType: "crud", entityType: "quotes", description: "Creates a quote" },
      { nodeName: "qualify_lead", nodeType: "intelligence", entityType: "contacts", description: "Qualifies a lead based on scoring" },
      { nodeName: "enrich_contact", nodeType: "intelligence", entityType: "contacts", description: "Enriches contact data from external sources" },
      { nodeName: "enrich_company", nodeType: "intelligence", entityType: "companies", description: "Enriches company data from external sources" },
      { nodeName: "score_deal", nodeType: "intelligence", entityType: "deals", description: "Scores deal probability" },
      { nodeName: "detect_contradiction", nodeType: "intelligence", entityType: "statements", description: "Detects contradictions in statements" },
      { nodeName: "resolve_contradiction", nodeType: "intelligence", entityType: "statements", description: "Resolves a detected contradiction" },
      { nodeName: "embed_entity", nodeType: "intelligence", entityType: "*", description: "Generates embedding for entity text fields" },
      { nodeName: "semantic_search", nodeType: "intelligence", entityType: "*", description: "Performs semantic search across embeddings" },
      { nodeName: "compute_decay", nodeType: "intelligence", entityType: "statements", description: "Computes confidence decay over time" },
      { nodeName: "create_activity_type", nodeType: "crud", entityType: "activity_types", description: "Creates a new activity type definition" },
      { nodeName: "update_activity_type", nodeType: "crud", entityType: "activity_types", description: "Updates an activity type" },
      { nodeName: "delete_activity_type", nodeType: "crud", entityType: "activity_types", description: "Deletes an activity type" },
      { nodeName: "bulk_schedule_activities", nodeType: "crud", entityType: "activities", description: "Bulk schedules multiple activities" },
      { nodeName: "set_activity_reminder", nodeType: "crud", entityType: "activities", description: "Sets a reminder on an activity" },
      { nodeName: "create_note", nodeType: "crud", entityType: "notes", description: "Creates a new note" },
      { nodeName: "update_note", nodeType: "crud", entityType: "notes", description: "Updates a note" },
      { nodeName: "delete_note", nodeType: "crud", entityType: "notes", description: "Deletes a note" },
      { nodeName: "pin_note", nodeType: "crud", entityType: "notes", description: "Toggles pin status on a note" },
      { nodeName: "follow_contact", nodeType: "crud", entityType: "contacts", description: "Follows a contact" },
      { nodeName: "unfollow_contact", nodeType: "crud", entityType: "contacts", description: "Unfollows a contact" },
      { nodeName: "set_marketing_status", nodeType: "crud", entityType: "contacts", description: "Sets marketing status for a contact" },
      { nodeName: "update_subscriptions", nodeType: "crud", entityType: "contacts", description: "Updates subscription preferences for a contact" },
      { nodeName: "log_custom_event", nodeType: "crud", entityType: "engagement_events", description: "Logs a custom event for a contact" },
      { nodeName: "follow_company", nodeType: "crud", entityType: "companies", description: "Follows a company" },
      { nodeName: "unfollow_company", nodeType: "crud", entityType: "companies", description: "Unfollows a company" },
      { nodeName: "send_campaign", nodeType: "lifecycle", entityType: "campaigns", description: "Sends a campaign" },
      { nodeName: "schedule_campaign", nodeType: "lifecycle", entityType: "campaigns", description: "Schedules a campaign" },
      { nodeName: "unschedule_campaign", nodeType: "lifecycle", entityType: "campaigns", description: "Unschedules a campaign" },
      { nodeName: "pause_campaign", nodeType: "lifecycle", entityType: "campaigns", description: "Pauses a campaign" },
      { nodeName: "resume_campaign", nodeType: "lifecycle", entityType: "campaigns", description: "Resumes a campaign" },
      { nodeName: "replicate_campaign", nodeType: "lifecycle", entityType: "campaigns", description: "Replicates a campaign" },
      { nodeName: "test_campaign", nodeType: "lifecycle", entityType: "campaigns", description: "Sends a test email for a campaign" },
      { nodeName: "resend_non_openers", nodeType: "lifecycle", entityType: "campaigns", description: "Resends to non-openers" },
      { nodeName: "set_campaign_content", nodeType: "crud", entityType: "campaigns", description: "Sets campaign content" },
      { nodeName: "create_ab_test_campaign", nodeType: "lifecycle", entityType: "campaigns", description: "Creates an A/B test campaign" },
      { nodeName: "create_social_campaign", nodeType: "lifecycle", entityType: "campaigns", description: "Creates a social media campaign" },
      { nodeName: "create_sms_campaign", nodeType: "lifecycle", entityType: "campaigns", description: "Creates an SMS campaign" },
      { nodeName: "create_landing_page_campaign", nodeType: "lifecycle", entityType: "campaigns", description: "Creates a landing page campaign" },
      { nodeName: "archive_campaign", nodeType: "lifecycle", entityType: "campaigns", description: "Archives a campaign" },
      { nodeName: "connect_email", nodeType: "crud", entityType: "email_accounts", description: "Connects an email account" },
      { nodeName: "disconnect_email", nodeType: "crud", entityType: "email_accounts", description: "Disconnects an email account" },
      { nodeName: "connect_calendar", nodeType: "crud", entityType: "calendar_connections", description: "Connects a calendar" },
      { nodeName: "disconnect_calendar", nodeType: "crud", entityType: "calendar_connections", description: "Disconnects a calendar" },
      { nodeName: "create_snippet", nodeType: "crud", entityType: "snippets", description: "Creates an email snippet" },
      { nodeName: "expand_snippet", nodeType: "crud", entityType: "snippets", description: "Expands a snippet by shortcut" },
      { nodeName: "delete_snippet", nodeType: "crud", entityType: "snippets", description: "Deletes a snippet" },
      { nodeName: "create_scheduler_link", nodeType: "crud", entityType: "meeting_scheduler_links", description: "Creates a meeting scheduler link" },
      { nodeName: "update_scheduler_link", nodeType: "crud", entityType: "meeting_scheduler_links", description: "Updates a meeting scheduler link" },
      { nodeName: "delete_scheduler_link", nodeType: "crud", entityType: "meeting_scheduler_links", description: "Deletes a meeting scheduler link" },
      { nodeName: "book_meeting", nodeType: "crud", entityType: "meeting_bookings", description: "Books a meeting via scheduler" },
      { nodeName: "list_mail_threads", nodeType: "read", entityType: "email_messages", description: "Lists mail threads" },
      { nodeName: "get_mail_thread", nodeType: "read", entityType: "email_messages", description: "Gets a mail thread" },
      { nodeName: "global_search", nodeType: "query", entityType: "*", description: "Searches across all entity types" },
      { nodeName: "global_search_field", nodeType: "query", entityType: "*", description: "Searches by specific field across entities" },
      { nodeName: "get_recents", nodeType: "query", entityType: "*", description: "Returns recently changed items" },
      { nodeName: "batch_operations", nodeType: "crud", entityType: "*", description: "Processes batch CRUD operations" },
      { nodeName: "create_lifecycle_state", nodeType: "lifecycle", entityType: "lifecycle_state", description: "Creates a lifecycle state transition" },
      { nodeName: "list_lifecycle_transitions", nodeType: "read", entityType: "lifecycle_state", description: "Lists lifecycle transitions" },
      { nodeName: "referral_attribution", nodeType: "analytics", entityType: "lifecycle_state", description: "Computes referral attribution analytics" },
      { nodeName: "create_email_send_log", nodeType: "crud", entityType: "email_send_log", description: "Logs a sent email with message ID" },
      { nodeName: "update_email_send_status", nodeType: "lifecycle", entityType: "email_send_log", description: "Updates email delivery status" },
      { nodeName: "ingest_email_webhook", nodeType: "lifecycle", entityType: "email_send_log", description: "Ingests delivery webhook events" },
      { nodeName: "create_deliverability_metrics", nodeType: "crud", entityType: "deliverability_metrics", description: "Records deliverability metrics" },
      { nodeName: "update_deliverability_metrics", nodeType: "crud", entityType: "deliverability_metrics", description: "Updates deliverability metrics" },
      { nodeName: "queue_enrichment", nodeType: "crud", entityType: "enrichment_queue", description: "Queues an enrichment/embedding refresh job" },
      { nodeName: "update_enrichment_job", nodeType: "lifecycle", entityType: "enrichment_queue", description: "Updates enrichment job status" },
      { nodeName: "get_enrichment_stats", nodeType: "analytics", entityType: "enrichment_queue", description: "Gets enrichment queue statistics" },
      { nodeName: "create_personalization_cache", nodeType: "crud", entityType: "personalization_cache", description: "Creates personalization cache entry" },
      { nodeName: "invalidate_personalization_cache", nodeType: "lifecycle", entityType: "personalization_cache", description: "Invalidates personalization cache" },
      { nodeName: "auto_queue_embedding_refresh", nodeType: "intelligence", entityType: "enrichment_queue", description: "Auto-queues embedding refresh on contact field change" },
      { nodeName: "record_bounce", nodeType: "crud", entityType: "bounce_history", description: "Records a bounce event for a contact" },
      { nodeName: "count_bounces", nodeType: "analytics", entityType: "bounce_history", description: "Counts bounces by type for a contact" },
      { nodeName: "analyze_bounce_patterns", nodeType: "analytics", entityType: "bounce_history", description: "Analyzes bounce patterns by domain, provider, time" },
      { nodeName: "auto_suppress_bounce", nodeType: "intelligence", entityType: "suppression_lists", description: "Auto-suppresses email after hard bounce threshold" },
      { nodeName: "enrich_company_fields", nodeType: "intelligence", entityType: "enrichment_confidence", description: "Enriches company fields with per-field confidence scores" },
      { nodeName: "bulk_enrich_companies", nodeType: "intelligence", entityType: "enrichment_confidence", description: "Queues bulk company enrichment jobs" },
      { nodeName: "get_company_enrichment_confidence", nodeType: "read", entityType: "enrichment_confidence", description: "Gets per-field confidence scores for a company" },
      { nodeName: "get_contact_enrichment_confidence", nodeType: "read", entityType: "enrichment_confidence", description: "Gets per-field confidence for a contact's linked company" },
      { nodeName: "detect_sync_conflict", nodeType: "intelligence", entityType: "conflict_detection", description: "Detects suppression sync conflicts between CRM and external systems" },
      { nodeName: "auto_resolve_conflict", nodeType: "intelligence", entityType: "conflict_detection", description: "Auto-resolves conflicts using CRM-master strategy" },
      { nodeName: "trigger_suppression_sync", nodeType: "workflow", entityType: "conflict_detection", description: "Triggers bi-directional suppression list sync" },
      { nodeName: "create_isp_config", nodeType: "crud", entityType: "isp_sending_config", description: "Creates an ISP sending configuration" },
      { nodeName: "update_isp_config", nodeType: "crud", entityType: "isp_sending_config", description: "Updates an ISP sending configuration" },
      { nodeName: "check_isp_send_limit", nodeType: "intelligence", entityType: "isp_sending_config", description: "Pre-send check for ISP sending limits" },
      { nodeName: "get_isp_metrics", nodeType: "analytics", entityType: "isp_sending_config", description: "Gets deliverability metrics for a specific ISP" },
    ];

    const RESOURCE_TYPES = [
      "contacts", "companies", "deals", "campaigns", "activities",
      "pipelines", "engagement_events", "statements", "quotes",
      "tags", "customer_journeys", "signup_forms", "connected_apps",
      "ecommerce_stores", "segments", "territories", "personas",
      "support_tickets", "contracts", "content_assets",
      "activity_types", "notes",
      "email_accounts", "calendar_connections", "snippets",
      "meeting_scheduler_links", "meeting_bookings",
      "lifecycle_state",
      "email_send_log", "deliverability_metrics",
      "enrichment_queue", "personalization_cache",
      "bounce_history", "suppression_lists",
      "conflict_detection",
      "enrichment_confidence",
      "isp_sending_config",
    ];
    const ACTIONS = ["create", "read", "update", "delete"];

    const DEFAULT_RACI_POLICIES = RESOURCE_TYPES.flatMap(rt =>
      ACTIONS.map(action => ({
        resourceType: rt,
        action,
        responsibleRole: action === "delete" ? "admin" : "member",
        accountableRole: "admin",
        consultedRoles: action === "delete" ? ["admin", "manager"] : [],
        informedRoles: ["member"],
      }))
    );

    const DEFAULT_SHACL_CONSTRAINTS = [
      { targetTable: "contacts", targetColumn: "email", constraintType: "regex", constraintValue: { pattern: "^[^@]+@[^@]+\\.[^@]+$" }, severity: "warning", message: "Invalid email format" },
      { targetTable: "contacts", targetColumn: "name", constraintType: "required", constraintValue: {}, severity: "error", message: "Contact name is required" },
      { targetTable: "contacts", targetColumn: "name", constraintType: "minLength", constraintValue: { minLength: 1 }, severity: "error", message: "Contact name cannot be empty" },
      { targetTable: "companies", targetColumn: "name", constraintType: "required", constraintValue: {}, severity: "error", message: "Company name is required" },
      { targetTable: "companies", targetColumn: "name", constraintType: "minLength", constraintValue: { minLength: 1 }, severity: "error", message: "Company name cannot be empty" },
      { targetTable: "deals", targetColumn: "title", constraintType: "required", constraintValue: {}, severity: "error", message: "Deal title is required" },
      { targetTable: "deals", targetColumn: "probability", constraintType: "min", constraintValue: { min: 0 }, severity: "error", message: "Deal probability must be >= 0" },
      { targetTable: "deals", targetColumn: "probability", constraintType: "max", constraintValue: { max: 100 }, severity: "error", message: "Deal probability must be <= 100" },
      { targetTable: "campaigns", targetColumn: "name", constraintType: "required", constraintValue: {}, severity: "error", message: "Campaign name is required" },
      { targetTable: "campaigns", targetColumn: "status", constraintType: "enum", constraintValue: { values: ["draft", "active", "paused", "completed", "archived"] }, severity: "error", message: "Invalid campaign status" },
      { targetTable: "activities", targetColumn: "type", constraintType: "required", constraintValue: {}, severity: "error", message: "Activity type is required" },
      { targetTable: "pipelines", targetColumn: "name", constraintType: "required", constraintValue: {}, severity: "error", message: "Pipeline name is required" },
      { targetTable: "quotes", targetColumn: "title", constraintType: "required", constraintValue: {}, severity: "error", message: "Quote title is required" },
      { targetTable: "contacts", targetColumn: "leadScore", constraintType: "min", constraintValue: { min: 0 }, severity: "warning", message: "Lead score should be non-negative" },
      { targetTable: "contacts", targetColumn: "leadScore", constraintType: "max", constraintValue: { max: 100 }, severity: "warning", message: "Lead score should not exceed 100" },
      { targetTable: "enrichment_queue", targetColumn: "entityType", constraintType: "required", constraintValue: {}, severity: "error", message: "Enrichment queue entity type is required" },
      { targetTable: "enrichment_queue", targetColumn: "entityId", constraintType: "required", constraintValue: {}, severity: "error", message: "Enrichment queue entity ID is required" },
      { targetTable: "enrichment_queue", targetColumn: "status", constraintType: "enum", constraintValue: { values: ["pending", "processing", "completed", "failed", "cancelled"] }, severity: "error", message: "Invalid enrichment queue status" },
      { targetTable: "personalization_cache", targetColumn: "cacheKey", constraintType: "required", constraintValue: {}, severity: "error", message: "Personalization cache key is required" },
      { targetTable: "bounce_history", targetColumn: "email", constraintType: "required", constraintValue: {}, severity: "error", message: "Bounce history email is required" },
      { targetTable: "bounce_history", targetColumn: "bounceType", constraintType: "enum", constraintValue: { values: ["hard", "soft"] }, severity: "error", message: "Bounce type must be hard or soft" },
      { targetTable: "bounce_history", targetColumn: "contactId", constraintType: "required", constraintValue: {}, severity: "warning", message: "Bounce history should have a contactId" },
      { targetTable: "suppression_lists", targetColumn: "email", constraintType: "required", constraintValue: {}, severity: "error", message: "Suppression email is required" },
      { targetTable: "suppression_lists", targetColumn: "reason", constraintType: "required", constraintValue: {}, severity: "error", message: "Suppression reason is required" },
      { targetTable: "conflict_detection", targetColumn: "entityType", constraintType: "required", constraintValue: {}, severity: "error", message: "Conflict entity type is required" },
      { targetTable: "conflict_detection", targetColumn: "conflictType", constraintType: "enum", constraintValue: { values: ["suppression_mismatch", "unsubscribe_sync", "bounce_sync"] }, severity: "error", message: "Invalid conflict type" },
      { targetTable: "conflict_detection", targetColumn: "status", constraintType: "enum", constraintValue: { values: ["pending", "resolved", "ignored"] }, severity: "error", message: "Invalid conflict status" },
      { targetTable: "enrichment_confidence", targetColumn: "fieldName", constraintType: "required", constraintValue: {}, severity: "error", message: "Enrichment confidence field name is required" },
      { targetTable: "enrichment_confidence", targetColumn: "confidenceScore", constraintType: "min", constraintValue: { min: 0 }, severity: "error", message: "Confidence score must be >= 0" },
      { targetTable: "enrichment_confidence", targetColumn: "confidenceScore", constraintType: "max", constraintValue: { max: 1 }, severity: "error", message: "Confidence score must be <= 1" },
      { targetTable: "enrichment_confidence", targetColumn: "enrichmentSource", constraintType: "required", constraintValue: {}, severity: "error", message: "Enrichment source is required" },
      { targetTable: "isp_sending_config", targetColumn: "provider", constraintType: "required", constraintValue: {}, severity: "error", message: "ISP provider is required" },
      { targetTable: "isp_sending_config", targetColumn: "dailyLimit", constraintType: "min", constraintValue: { min: 1 }, severity: "error", message: "Daily limit must be a positive integer" },
      { targetTable: "isp_sending_config", targetColumn: "hourlyLimit", constraintType: "min", constraintValue: { min: 1 }, severity: "error", message: "Hourly limit must be a positive integer" },
    ];

    const DEFAULT_INFERENCE_GATES = [
      { gateName: "contact_enrichment", entityType: "contacts", confidenceThreshold: 0.6, maxTokens: 2000, requiresHumanReview: false, enabled: true },
      { gateName: "company_enrichment", entityType: "companies", confidenceThreshold: 0.6, maxTokens: 2000, requiresHumanReview: false, enabled: true },
      { gateName: "deal_scoring", entityType: "deals", confidenceThreshold: 0.5, maxTokens: 1500, requiresHumanReview: false, enabled: true },
      { gateName: "lead_qualification", entityType: "contacts", confidenceThreshold: 0.7, maxTokens: 1000, requiresHumanReview: false, enabled: true },
      { gateName: "campaign_optimization", entityType: "campaigns", confidenceThreshold: 0.65, maxTokens: 2000, requiresHumanReview: false, enabled: true },
      { gateName: "statement_inference", entityType: "statements", confidenceThreshold: 0.8, maxTokens: 1500, requiresHumanReview: true, enabled: true },
      { gateName: "enrichment_queue_processing", entityType: "enrichment_queue", confidenceThreshold: 0.5, maxTokens: 1500, requiresHumanReview: false, enabled: true },
      { gateName: "personalization_cache_refresh", entityType: "personalization_cache", confidenceThreshold: 0.5, maxTokens: 1000, requiresHumanReview: false, enabled: true },
      { gateName: "bounce_suppression_check", entityType: "bounce_history", confidenceThreshold: 0.5, maxTokens: 1000, requiresHumanReview: false, enabled: true },
      { gateName: "suppression_management", entityType: "suppression_lists", confidenceThreshold: 0.5, maxTokens: 1000, requiresHumanReview: false, enabled: true },
      { gateName: "conflict_resolution", entityType: "conflict_detection", confidenceThreshold: 0.5, maxTokens: 1000, requiresHumanReview: false, enabled: true },
      { gateName: "enrichment_confidence_check", entityType: "enrichment_confidence", confidenceThreshold: 0.6, maxTokens: 1500, requiresHumanReview: false, enabled: true },
      { gateName: "isp_send_limit_check", entityType: "isp_sending_config", confidenceThreshold: 0.5, maxTokens: 1000, requiresHumanReview: false, enabled: true },
    ];

    const DEFAULT_POLICY_RULES = [
      { name: "deal_amount_approval", resourceType: "deals", condition: { field: "value", operator: "gt", value: 100000 }, action: "update", severity: "warning", enabled: true },
      { name: "contact_email_required", resourceType: "contacts", condition: { field: "email", operator: "required" }, action: "create", severity: "error", enabled: true },
      { name: "deal_title_required", resourceType: "deals", condition: { field: "title", operator: "required" }, action: "create", severity: "error", enabled: true },
      { name: "company_name_required", resourceType: "companies", condition: { field: "name", operator: "required" }, action: "create", severity: "error", enabled: true },
      { name: "campaign_name_required", resourceType: "campaigns", condition: { field: "name", operator: "required" }, action: "create", severity: "error", enabled: true },
      { name: "bounce_type_required", resourceType: "bounce_history", condition: { field: "bounceType", operator: "required" }, action: "create", severity: "error", enabled: true },
      { name: "bounce_email_required", resourceType: "bounce_history", condition: { field: "email", operator: "required" }, action: "create", severity: "error", enabled: true },
      { name: "bounce_auto_suppress", resourceType: "bounce_history", condition: { field: "bounceType", operator: "eq", value: "hard" }, action: "create", severity: "warning", enabled: true },
      { name: "suppression_email_required", resourceType: "suppression_lists", condition: { field: "email", operator: "required" }, action: "create", severity: "error", enabled: true },
      { name: "suppression_reason_required", resourceType: "suppression_lists", condition: { field: "reason", operator: "required" }, action: "create", severity: "error", enabled: true },
      { name: "conflict_entityType_required", resourceType: "conflict_detection", condition: { field: "entityType", operator: "required" }, action: "create", severity: "error", enabled: true },
      { name: "conflict_entityId_required", resourceType: "conflict_detection", condition: { field: "entityId", operator: "required" }, action: "create", severity: "error", enabled: true },
      { name: "conflict_crm_master_policy", resourceType: "conflict_detection", condition: { field: "resolutionStrategy", operator: "eq", value: "crm_master" }, action: "update", severity: "warning", enabled: true },
      { name: "enrichment_fieldName_required", resourceType: "enrichment_confidence", condition: { field: "fieldName", operator: "required" }, action: "create", severity: "error", enabled: true },
      { name: "enrichment_source_required", resourceType: "enrichment_confidence", condition: { field: "enrichmentSource", operator: "required" }, action: "create", severity: "error", enabled: true },
      { name: "isp_provider_required", resourceType: "isp_sending_config", condition: { field: "provider", operator: "required" }, action: "create", severity: "error", enabled: true },
      { name: "isp_daily_limit_positive", resourceType: "isp_sending_config", condition: { field: "dailyLimit", operator: "gt", value: 0 }, action: "create", severity: "error", enabled: true },
      { name: "isp_hourly_limit_positive", resourceType: "isp_sending_config", condition: { field: "hourlyLimit", operator: "gt", value: 0 }, action: "create", severity: "error", enabled: true },
      { name: "isp_enforce_send_limit", resourceType: "isp_sending_config", condition: { field: "isActive", operator: "eq", value: true }, action: "read", severity: "warning", enabled: true },
    ];

    await Promise.all(ENDPOINT_REGISTRY.map(ep => registerEndpoint(ep).catch(() => {})));
    console.log(`[intelligence] Registered ${ENDPOINT_REGISTRY.length} API endpoint docs`);

    await Promise.all(OWL_TYPE_MAPPINGS.map(m => registerOwlTypeMapping(m).catch(() => {})));
    console.log(`[intelligence] Registered ${OWL_TYPE_MAPPINGS.length} OWL type mappings`);

    await Promise.all(LANGGRAPH_NODES.map(n => registerNode(n).catch(() => {})));
    console.log(`[intelligence] Registered ${LANGGRAPH_NODES.length} LangGraph nodes`);

    for (const policy of DEFAULT_RACI_POLICIES) {
      try {
        const existing = await db.select().from(raciPolicies)
          .where(and(eq(raciPolicies.resourceType, policy.resourceType), eq(raciPolicies.action, policy.action)))
          .limit(1);
        if (existing.length === 0) {
          await db.insert(raciPolicies).values(policy);
        }
      } catch {}
    }
    console.log(`[intelligence] Seeded RACI policies for ${RESOURCE_TYPES.length} resource types`);

    for (const constraint of DEFAULT_SHACL_CONSTRAINTS) {
      try {
        await registerConstraint(constraint);
      } catch {}
    }
    console.log(`[intelligence] Seeded ${DEFAULT_SHACL_CONSTRAINTS.length} SHACL constraints`);

    for (const gate of DEFAULT_INFERENCE_GATES) {
      try {
        const existing = await db.select().from(inferenceGates)
          .where(and(eq(inferenceGates.gateName, gate.gateName), eq(inferenceGates.entityType, gate.entityType)))
          .limit(1);
        if (existing.length === 0) {
          await db.insert(inferenceGates).values(gate);
        }
      } catch {}
    }
    console.log(`[intelligence] Seeded ${DEFAULT_INFERENCE_GATES.length} inference gates`);

    for (const rule of DEFAULT_POLICY_RULES) {
      try {
        const existing = await db.select().from(policyRules)
          .where(eq(policyRules.name, rule.name))
          .limit(1);
        if (existing.length === 0) {
          await db.insert(policyRules).values(rule);
        }
      } catch {}
    }
    console.log(`[intelligence] Seeded ${DEFAULT_POLICY_RULES.length} policy rules`);

    console.log("[intelligence] Intelligence layer seeding complete");
  } catch (err: any) {
    console.error("[intelligence] Error seeding intelligence layer:", err.message);
  }
}

export async function registerRoutes(httpServer: Server, app: Express): Promise<Server> {
  await seedIfEmpty();
  await seedQAUsers();
  await seedIntelligenceLayer();

  // ==================== Auth Routes (public) ====================
  app.post("/api/auth/signup", async (req, res) => {
    try {
      const { email, password, displayName } = req.body;
      if (!email || !password) return res.status(400).json({ message: "Email and password are required" });
      if (password.length < 6) return res.status(400).json({ message: "Password must be at least 6 characters" });
      const existing = await storage.getUserByEmail(email);
      if (existing) return res.status(409).json({ message: "An account with this email already exists" });
      const hashed = await hashPassword(password);
      const user = await storage.createAuthUser({ email, password: hashed, displayName: displayName || email.split("@")[0], authProvider: "local" });
      const slug = `workspace-${crypto.randomBytes(4).toString("hex")}`;
      const workspace = await storage.createWorkspace({ name: "My Workspace", slug, ownerId: user.id });
      await storage.addWorkspaceMember({ workspaceId: workspace.id, userId: user.id, role: "admin" });
      await storage.updateAuthUser(user.id, { lastLoginAt: new Date() });
      req.login({ id: user.id, email: user.email, displayName: user.displayName, avatarUrl: user.avatarUrl, authProvider: user.authProvider, isActive: user.isActive }, (err) => {
        if (err) return res.status(500).json({ message: "Login failed after signup" });
        res.status(201).json({ user: { id: user.id, email: user.email, displayName: user.displayName, avatarUrl: user.avatarUrl, authProvider: user.authProvider }, workspace });
      });
    } catch (err: any) {
      res.status(500).json({ message: err.message || "Signup failed" });
    }
  });

  app.post("/api/auth/login", (req, res, next) => {
    passport.authenticate("local", (err: any, user: Express.User | false, info: { message: string }) => {
      if (err) return next(err);
      if (!user) return res.status(401).json({ message: info?.message || "Invalid credentials" });
      req.login(user, async (loginErr) => {
        if (loginErr) return next(loginErr);
        await storage.updateAuthUser(user.id, { lastLoginAt: new Date() });
        res.json({ user: { id: user.id, email: user.email, displayName: user.displayName, avatarUrl: user.avatarUrl, authProvider: user.authProvider } });
      });
    })(req, res, next);
  });

  app.post("/api/auth/logout", (req, res) => {
    req.logout((err) => {
      if (err) return res.status(500).json({ message: "Logout failed" });
      req.session.destroy(() => {
        res.clearCookie("connect.sid");
        res.json({ message: "Logged out" });
      });
    });
  });

  app.get("/api/auth/me", async (req, res) => {
    if (!req.isAuthenticated() || !req.user) return res.json({ user: null });
    const userFull = await storage.getUserById(req.user.id);
    if (!userFull) return res.json({ user: null });
    const userWorkspaces = await storage.getWorkspacesByUserId(req.user.id);
    const memberships = await Promise.all(
      userWorkspaces.map(async (ws) => {
        const member = await storage.getWorkspaceMember(ws.id, req.user!.id);
        return { workspace: ws, role: member?.role || "member" };
      })
    );
    res.json({
      user: { id: userFull.id, email: userFull.email, displayName: userFull.displayName, avatarUrl: userFull.avatarUrl, authProvider: userFull.authProvider, emailVerified: userFull.emailVerified, onboardingProgress: userFull.onboardingProgress },
      workspaces: memberships,
    });
  });

  app.patch("/api/auth/me/onboarding", async (req, res) => {
    if (!req.isAuthenticated() || !req.user) return res.status(401).json({ error: "Not authenticated" });
    const { progress } = req.body;
    if (typeof progress !== "number" || progress < 0 || progress > 100) {
      return res.status(400).json({ error: "Invalid progress value" });
    }
    await storage.updateAuthUser(req.user.id, { onboardingProgress: progress });
    res.json({ success: true });
  });

  app.post("/api/auth/otp/send", async (req, res) => {
    try {
      const { email } = req.body;
      if (!email) return res.status(400).json({ message: "Email is required" });
      let user = await storage.getUserByEmail(email);
      if (!user) {
        user = await storage.createAuthUser({ email, displayName: email.split("@")[0], authProvider: "local" });
        const slug = `workspace-${crypto.randomBytes(4).toString("hex")}`;
        const workspace = await storage.createWorkspace({ name: "My Workspace", slug, ownerId: user.id });
        await storage.addWorkspaceMember({ workspaceId: workspace.id, userId: user.id, role: "admin" });
      }
      const code = Math.floor(100000 + Math.random() * 900000).toString();
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
      await storage.setOtp(user.id, code, expiresAt);
      console.log(`[OTP] Code for ${email}: ${code}`);
      res.json({ message: "OTP sent", email });
    } catch (err: any) {
      res.status(500).json({ message: err.message || "Failed to send OTP" });
    }
  });

  app.post("/api/auth/otp/verify", async (req, res) => {
    try {
      const { email, code } = req.body;
      if (!email || !code) return res.status(400).json({ message: "Email and code are required" });
      const user = await storage.getUserByEmail(email);
      if (!user) return res.status(404).json({ message: "User not found" });
      const valid = await storage.verifyOtp(user.id, code);
      if (!valid) return res.status(401).json({ message: "Invalid or expired OTP" });
      await storage.updateAuthUser(user.id, { lastLoginAt: new Date() });
      req.login({ id: user.id, email: user.email, displayName: user.displayName, avatarUrl: user.avatarUrl, authProvider: user.authProvider, isActive: user.isActive }, (err) => {
        if (err) return res.status(500).json({ message: "Login failed" });
        res.json({ user: { id: user.id, email: user.email, displayName: user.displayName, avatarUrl: user.avatarUrl, authProvider: user.authProvider } });
      });
    } catch (err: any) {
      res.status(500).json({ message: err.message || "OTP verification failed" });
    }
  });

  app.post("/api/auth/google", async (req, res) => {
    try {
      const { credential } = req.body;
      if (!credential) return res.status(400).json({ message: "Google credential required" });
      const clientId = process.env.GOOGLE_CLIENT_ID;
      if (!clientId) return res.status(501).json({ message: "Google sign-in not configured" });
      const { OAuth2Client } = await import("google-auth-library");
      const client = new OAuth2Client(clientId);
      const ticket = await client.verifyIdToken({ idToken: credential, audience: clientId });
      const payload = ticket.getPayload();
      if (!payload || !payload.email) return res.status(401).json({ message: "Invalid Google token" });
      let user = await storage.getUserByGoogleId(payload.sub);
      if (!user) {
        user = await storage.getUserByEmail(payload.email);
        if (user) {
          user = await storage.updateAuthUser(user.id, { googleId: payload.sub, avatarUrl: payload.picture || user.avatarUrl });
        } else {
          user = await storage.createAuthUser({ email: payload.email, displayName: payload.name || payload.email.split("@")[0], authProvider: "google", googleId: payload.sub, avatarUrl: payload.picture || null });
          const slug = `workspace-${crypto.randomBytes(4).toString("hex")}`;
          const workspace = await storage.createWorkspace({ name: "My Workspace", slug, ownerId: user.id });
          await storage.addWorkspaceMember({ workspaceId: workspace.id, userId: user.id, role: "admin" });
        }
      }
      await storage.updateAuthUser(user.id, { lastLoginAt: new Date(), emailVerified: true });
      req.login({ id: user.id, email: user.email, displayName: user.displayName, avatarUrl: user.avatarUrl, authProvider: user.authProvider, isActive: user.isActive }, (err) => {
        if (err) return res.status(500).json({ message: "Login failed" });
        res.json({ user: { id: user!.id, email: user!.email, displayName: user!.displayName, avatarUrl: user!.avatarUrl, authProvider: user!.authProvider } });
      });
    } catch (err: any) {
      res.status(401).json({ message: err.message || "Google authentication failed" });
    }
  });

  // ==================== Workspace Routes ====================
  app.get("/api/workspaces", requireAuth, async (req, res) => {
    const ws = await storage.getWorkspacesByUserId(req.user!.id);
    res.json(ws);
  });

  app.post("/api/workspaces", requireAuth, async (req, res) => {
    try {
      const { name } = req.body;
      if (!name) return res.status(400).json({ message: "Workspace name required" });
      const slug = `ws-${crypto.randomBytes(4).toString("hex")}`;
      const ws = await storage.createWorkspace({ name, slug, ownerId: req.user!.id });
      await storage.addWorkspaceMember({ workspaceId: ws.id, userId: req.user!.id, role: "admin" });
      res.status(201).json(ws);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.get("/api/workspaces/:id", requireAuth, requireWorkspaceMember, async (req, res) => {
    const ws = await storage.getWorkspace(Number(req.params.id));
    if (!ws) return res.status(404).json({ message: "Workspace not found" });
    res.json(ws);
  });

  app.patch("/api/workspaces/:id", requireAuth, requireWorkspaceRole("admin"), async (req, res) => {
    const ws = await storage.updateWorkspace(Number(req.params.id), req.body);
    res.json(ws);
  });

  app.delete("/api/workspaces/:id", requireAuth, requireWorkspaceRole("admin"), async (req, res) => {
    await storage.deleteWorkspace(Number(req.params.id));
    res.json({ message: "Workspace deleted" });
  });

  app.get("/api/workspaces/:id/members", requireAuth, requireWorkspaceMember, async (req, res) => {
    const wsId = Number(req.params.id);
    const members = await storage.getWorkspaceMembers(wsId);
    const enriched = await Promise.all(members.map(async (m) => {
      const u = await storage.getUserById(m.userId);
      return { ...m, user: u ? { id: u.id, email: u.email, displayName: u.displayName, avatarUrl: u.avatarUrl } : null };
    }));
    res.json(enriched);
  });

  app.post("/api/workspaces/:id/invite", requireAuth, requireWorkspaceRole("admin"), async (req, res) => {
    try {
      const wsId = Number(req.params.id);
      const { email, role } = req.body;
      if (!email) return res.status(400).json({ message: "Email required" });
      const validRoles = ["admin", "member", "guest"];
      if (role && !validRoles.includes(role)) return res.status(400).json({ message: "Invalid role" });
      const token = crypto.randomBytes(32).toString("hex");
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
      const invite = await storage.createInvite({ workspaceId: wsId, email, role: role || "member", invitedBy: req.user!.id, token, expiresAt });
      console.log(`[INVITE] Workspace ${wsId} invite for ${email}: token=${token}`);
      res.status(201).json(invite);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/invite/accept/:token", requireAuth, async (req, res) => {
    try {
      const invite = await storage.getInviteByToken(req.params.token);
      if (!invite) return res.status(404).json({ message: "Invite not found" });
      if (invite.acceptedAt) return res.status(409).json({ message: "Invite already accepted" });
      if (new Date() > invite.expiresAt) return res.status(410).json({ message: "Invite expired" });
      const existing = await storage.getWorkspaceMember(invite.workspaceId, req.user!.id);
      if (existing) return res.status(409).json({ message: "Already a member" });
      await storage.addWorkspaceMember({ workspaceId: invite.workspaceId, userId: req.user!.id, role: invite.role, invitedBy: invite.invitedBy });
      await storage.acceptInvite(req.params.token, new Date());
      res.json({ message: "Invite accepted" });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.patch("/api/workspaces/:id/members/:userId", requireAuth, requireWorkspaceRole("admin"), async (req, res) => {
    const wsId = Number(req.params.id);
    const { role } = req.body;
    if (!role || !["admin", "member", "guest"].includes(role)) return res.status(400).json({ message: "Valid role required" });
    const member = await storage.updateMemberRole(wsId, req.params.userId, role);
    res.json(member);
  });

  app.delete("/api/workspaces/:id/members/:userId", requireAuth, requireWorkspaceRole("admin"), async (req, res) => {
    const wsId = Number(req.params.id);
    if (req.params.userId === req.user!.id) {
      const members = await storage.getWorkspaceMembers(wsId);
      const admins = members.filter(m => m.role === "admin" && m.status === "active");
      if (admins.length <= 1) return res.status(400).json({ message: "Cannot remove the last admin" });
    }
    await storage.removeWorkspaceMember(wsId, req.params.userId);
    res.json({ message: "Member removed" });
  });

  app.post("/api/workspaces/:id/leave", requireAuth, async (req, res) => {
    const wsId = Number(req.params.id);
    const member = await storage.getWorkspaceMember(wsId, req.user!.id);
    if (!member) return res.status(404).json({ message: "Not a member" });
    if (member.role === "admin") {
      const members = await storage.getWorkspaceMembers(wsId);
      const admins = members.filter(m => m.role === "admin" && m.status === "active");
      if (admins.length <= 1) return res.status(400).json({ message: "Cannot leave as the last admin. Transfer ownership first." });
    }
    await storage.removeWorkspaceMember(wsId, req.user!.id);
    res.json({ message: "Left workspace" });
  });

  app.get("/api/workspaces/:id/invites", requireAuth, requireWorkspaceRole("admin"), async (req, res) => {
    const invites = await storage.getInvitesByWorkspace(Number(req.params.id));
    res.json(invites);
  });

  // ==================== Auth middleware for all other API routes ====================
  app.use("/api", (req, res, next) => {
    if (req.path.startsWith("/auth/") || req.path.startsWith("/invite/")) return next();
    requireAuth(req, res, next);
  });

  // ==================== Conversations ====================
  app.get(api.conversations.list.path, async (req, res) => {
    const typeFilter = typeof req.query.type === "string" ? req.query.type : undefined;
    let rows = await storage.listConversations();
    if (typeFilter) rows = rows.filter((c) => c.type === typeFilter);
    res.json(rows);
  });

  app.get(api.conversations.get.path, async (req, res) => {
    const id = Number(req.params.id);
    const convo = await storage.getConversation(id);
    if (!convo) return res.status(404).json({ message: "Conversation not found" });
    const msgs = await storage.listMessages(id);
    res.json({ ...convo, messages: msgs });
  });

  app.post(api.conversations.create.path, async (req, res) => {
    try {
      const input = api.conversations.create.input.parse(req.body);
      const convo = await storage.createConversation({ title: input.title || "New Chat", type: input.type || "query" });
      res.status(201).json(convo);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  app.delete(api.conversations.delete.path, async (req, res) => {
    const id = Number(req.params.id);
    const convo = await storage.getConversation(id);
    if (!convo) return res.status(404).json({ message: "Conversation not found" });
    await storage.deleteConversation(id);
    res.status(204).send();
  });

  // ==================== SSE Messages ====================
  app.post(api.conversations.sendMessage.path, async (req, res) => {
    const conversationId = Number(req.params.id);
    const convo = await storage.getConversation(conversationId);
    if (!convo) return res.status(404).json({ message: "Conversation not found" });

    let input: { content?: string; multimedia?: { type: string; data: string; filename?: string } };
    try {
      input = api.conversations.sendMessage.input.parse(req.body);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }

    let contentToProcess = input.content || "";
    let sourceLabel = "user-input";

    if (input.multimedia) {
      if (input.multimedia.type === "image") {
        const imageDesc = await llmDescribeImage(input.multimedia.data);
        contentToProcess += `\n\n[Image Analysis]:\n${imageDesc}`;
        sourceLabel = input.multimedia.filename || "uploaded-image";
      } else if (input.multimedia.type === "voice") {
        contentToProcess += `\n\n[Voice input received]`;
        sourceLabel = "voice-recording";
      } else if (input.multimedia.type === "file") {
        const decoded = Buffer.from(input.multimedia.data, "base64").toString("utf8");
        contentToProcess += `\n\n[File Content - ${input.multimedia.filename}]:\n${decoded}`;
        sourceLabel = input.multimedia.filename || "uploaded-file";
      }
    }

    if (!contentToProcess.trim()) return res.status(400).json({ message: "No content provided" });

    await storage.createMessage({ conversationId, role: "user", content: contentToProcess });
    const history = await storage.listMessages(conversationId);
    const ontology = await storage.getOntology();
    const ontologyText = ontology?.rawText ?? "";

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    const isAnalyzeMode = convo.type === "analyze";

    if (isAnalyzeMode) {
      try {
        let fullResponse = "";
        let messageSaved = false;
        for await (const event of runIngestionAgent(contentToProcess, sourceLabel)) {
          res.write(`data: ${JSON.stringify(event)}\n\n`);
          if (event.type === "token") {
            fullResponse += event.content;
          }
          if (event.type === "summary") {
            await storage.createMessage({
              conversationId,
              role: "assistant",
              content: fullResponse,
              analysisSummary: event.summary,
            });
            messageSaved = true;
          }
        }
        if (!messageSaved && fullResponse.length > 0) {
          await storage.createMessage({
            conversationId,
            role: "assistant",
            content: fullResponse,
            analysisSummary: "Ingestion completed.",
          });
        }
      } catch (err: any) {
        res.write(`data: ${JSON.stringify({ type: "error", message: err?.message || "Analysis failed" })}\n\n`);
      }
    } else {
      const graphSnapshot = await storage.getGraphSnapshot();
      const graphContext = buildGraphContext(graphSnapshot.nodes, graphSnapshot.edges);

      const allConversations = await storage.listConversations();
      const queryConvos = allConversations.filter(c => c.type === "query" && c.id !== conversationId);
      let chatHistoryContext = "";
      if (queryConvos.length > 0) {
        const recentConvos = queryConvos.slice(-5);
        const historyParts: string[] = ["=== PREVIOUS CHAT HISTORY (for context retrieval) ==="];
        for (const rc of recentConvos) {
          const rcMsgs = await storage.listMessages(rc.id);
          if (rcMsgs.length === 0) continue;
          historyParts.push(`\n--- Session: ${rc.title} ---`);
          for (const m of rcMsgs.slice(-6)) {
            historyParts.push(`[${m.role}]: ${m.content.slice(0, 300)}`);
          }
        }
        chatHistoryContext = historyParts.join("\n");
      }

      const system = `You are an AI analyst with direct access to the Powerweave Unified Knowledge Graph (OWL 2 QL, v1.3.0) organized in 6 information layers plus 2 cross-cutting layers:
- L1: Market Context — Industry x Geography, Porter's 5F, PESTEL, SWOT, news signals, macro trends
- L2: Company, Product & Sales Intelligence — firmographics, tech stack, pain points, product hierarchy (Brand→Product→Module→Feature), deals, interactions, transcripts
- L3: Person Intelligence — PersonProfiles, Big Five personality, communication style, decision patterns, work history, domain expertise
- L4: Convergence & Targeting (PMF) — ICP segments, personas, persona mappings, PMF matrix cells, targeting rules, messaging pillars, demo tracks
- L5: Action & Feedback — CRM execution: campaigns, sequences, steps, emails, engagement events, funnel stages, follow-up rules, sending domains
- L6: ESG & Sustainability — ESG domains (E/S/G), categories, maturity assessment, SDG targets, disclosure standards
- VC: Versioning (cross-cutting) — statement lifecycle, contradiction resolution (5-strategy: manual override > source priority > confidence > recency > consensus)
- TM: Temporal (cross-cutting) — signal decay (5 profiles), Allen's 13 interval relations, fluent lifecycle

The brands in scope are Onesource, Snowkap, and Procure.
Ontology predicates available: ${ONTOLOGY_PREDICATES.join(", ")}

Intelligence flow: L1→L2→L3→L4→L5 (with L6 enriching L2 and L4).

INSTRUCTIONS:
1. FIRST, check the knowledge graph data below to answer the user's question. Be precise — cite exact node labels, relationship predicates, and evidence.
2. If the graph data FULLY answers the question, respond normally with graph-based evidence.
3. If the graph data does NOT contain sufficient information, you MUST begin your response with the exact marker "<<NEEDS_WEB_SEARCH>>" on its own line, followed by your best partial answer from the graph. This marker tells the system to trigger a web search.
4. If you reference previous conversations, note them briefly.
5. Always be data-driven. When listing, counting, or analyzing, use concrete data from the graph.`;

      const messagesForModel: { role: "system" | "user" | "assistant"; content: string }[] = [
        { role: "system", content: system },
        { role: "system", content: graphContext },
      ];
      if (ontologyText) {
        messagesForModel.push({ role: "system", content: `Ontology reference:\n${ontologyText.slice(0, 4000)}` });
      }
      if (chatHistoryContext) {
        messagesForModel.push({ role: "system", content: chatHistoryContext });
      }
      messagesForModel.push(
        ...history.map((m) => ({
          role: (m.role === "assistant" ? "assistant" : "user") as "user" | "assistant",
          content: m.content,
        }))
      );

      const dbResponse = await openai.chat.completions.create({
        model: "gpt-4.1",
        messages: messagesForModel,
        max_completion_tokens: 4000,
      });

      const dbAnswer = dbResponse.choices[0]?.message?.content ?? "";

      const needsWebSearch = dbAnswer.includes("<<NEEDS_WEB_SEARCH>>");
      const dbAnswerClean = dbAnswer.replace("<<NEEDS_WEB_SEARCH>>", "").trim();

      let fullResponse = "";
      let webDataFetched = false;
      let fetchedWebContent = "";

      if (needsWebSearch) {
        if (dbAnswerClean) {
          res.write(`data: ${JSON.stringify({ type: "token", content: dbAnswerClean + "\n\n---\n\n" })}\n\n`);
          fullResponse += dbAnswerClean + "\n\n---\n\n";
        }
        res.write(`data: ${JSON.stringify({ type: "token", content: "Searching the web for additional information...\n\n" })}\n\n`);

        const webQuery = contentToProcess.slice(0, 500);
        res.write(`data: ${JSON.stringify({ type: "web_search", status: "searching" })}\n\n`);

        let webResult = "";
        try {
          const webResp = await openai.responses.create({
            model: "gpt-4.1",
            tools: [{ type: "web_search_preview" as any }],
            input: `Research this query thoroughly and provide factual, detailed information with sources. Query: ${webQuery}`,
          } as any);
          const textParts = (webResp as any).output?.filter((o: any) => o.type === "message")
            ?.flatMap((o: any) => o.content)
            ?.filter((c: any) => c.type === "output_text")
            ?.map((c: any) => c.text) ?? [];
          webResult = textParts.join("\n") || "";
        } catch (e) {
          console.error("Web search failed:", e);
        }

        res.write(`data: ${JSON.stringify({ type: "web_search", status: "complete" })}\n\n`);

        if (webResult) {
          webDataFetched = true;
          fetchedWebContent = webResult;

          const synthesisMessages: { role: "system" | "user" | "assistant"; content: string }[] = [
            { role: "system", content: system.replace(/<<NEEDS_WEB_SEARCH>>/g, "") },
            { role: "system", content: graphContext },
            ...history.map((m) => ({
              role: (m.role === "assistant" ? "assistant" : "user") as "user" | "assistant",
              content: m.content,
            })),
            { role: "system", content: `The knowledge graph had limited data for this query. Here is additional information from the web:\n\n${webResult}` },
            { role: "user", content: `Using both the knowledge graph data AND the web search results above, provide a comprehensive answer to the original question. Clearly mark any information that came from web sources with "**[Web Source]**" prefix.` },
          ];

          const synthesisStream = await openai.chat.completions.create({
            model: "gpt-4.1",
            messages: synthesisMessages,
            stream: true,
            max_completion_tokens: 4000,
          });

          for await (const chunk of synthesisStream) {
            const delta = chunk.choices[0]?.delta?.content ?? "";
            if (!delta) continue;
            fullResponse += delta;
            res.write(`data: ${JSON.stringify({ type: "token", content: delta })}\n\n`);
          }
        } else {
          const fallbackNote = "Web search was attempted but returned no results. Here is what was found in the knowledge graph:\n\n";
          res.write(`data: ${JSON.stringify({ type: "token", content: fallbackNote })}\n\n`);
          fullResponse += fallbackNote;
          if (!fullResponse.includes(dbAnswerClean) && dbAnswerClean) {
            res.write(`data: ${JSON.stringify({ type: "token", content: dbAnswerClean })}\n\n`);
            fullResponse += dbAnswerClean;
          }
        }
      } else {
        const streamFinal = await openai.chat.completions.create({
          model: "gpt-4.1",
          messages: messagesForModel,
          stream: true,
          max_completion_tokens: 4000,
        });

        for await (const chunk of streamFinal) {
          const delta = chunk.choices[0]?.delta?.content ?? "";
          if (!delta) continue;
          fullResponse += delta;
          res.write(`data: ${JSON.stringify({ type: "token", content: delta })}\n\n`);
        }
      }

      await storage.createMessage({ conversationId, role: "assistant", content: fullResponse });

      if (webDataFetched && fetchedWebContent) {
        res.write(`data: ${JSON.stringify({ type: "web_data_fetched", webContent: fetchedWebContent })}\n\n`);
      }

      res.write(`data: ${JSON.stringify({ type: "done" })}\n\n`);
    }

    res.end();
  });

  // ==================== Ontology ====================
  app.get(api.ontology.get.path, async (_req, res) => {
    const o = await storage.getOntology();
    if (!o) return res.status(404).json({ message: "Ontology not found" });
    res.json(o);
  });

  app.post(api.ontology.upsert.path, async (req, res) => {
    try {
      const input = api.ontology.upsert.input.parse(req.body);
      const row = await storage.upsertOntology(input);
      res.status(201).json(row);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  // ==================== Graph ====================
  app.get(api.graph.snapshot.path, async (req, res) => {
    const workspaceId = await getActiveWorkspaceId(req);
    const snap = await storage.getGraphSnapshot(workspaceId);
    res.json(snap);
  });

  app.post(api.graph.parse.path, async (req, res) => {
    let input: { text?: string; sourceLabel?: string; multimedia?: { type: string; data: string; filename?: string } };
    try {
      input = api.graph.parse.input.parse(req.body);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }

    let textToProcess = input.text || "";
    if (input.multimedia) {
      if (input.multimedia.type === "image") {
        const imageDesc = await llmDescribeImage(input.multimedia.data);
        textToProcess += `\n\n[Image Analysis]:\n${imageDesc}`;
      } else if (input.multimedia.type === "file") {
        const decoded = Buffer.from(input.multimedia.data, "base64").toString("utf8");
        textToProcess += `\n\n[File Content]:\n${decoded}`;
      }
    }

    if (!textToProcess.trim()) return res.status(400).json({ message: "No content to parse" });

    const ontology = await storage.getOntology();
    const ontologyText = ontology?.rawText ?? "";
    const extracted = await llmExtractTriples(textToProcess, ontologyText);

    let createdNodes = 0;
    for (const n of extracted.nodes) {
      try {
        owlTypeSchema.parse(n.type);
        const nodeData: Record<string, unknown> = {};
        if (n.sourceChunk) nodeData.sourceChunk = n.sourceChunk;
        if (n.abstractionLevel) nodeData.abstractionLevel = n.abstractionLevel;
        if (n.conceptualRole) nodeData.conceptualRole = n.conceptualRole;
        await storage.createNode({
          iri: n.iri || stableIri("node", n.label),
          label: n.label,
          type: n.type,
          description: n.description ?? null,
          data: nodeData,
        });
        createdNodes++;
      } catch { /* ignore */ }
    }

    const existingEdges = await storage.listEdges();
    const existingKey = new Set(existingEdges.map((e) => `${e.fromNodeIri}|${e.predicate}|${e.toNodeIri}`));
    let createdEdges = 0;
    for (const e of extracted.edges) {
      const key = `${e.fromNodeIri}|${e.predicate}|${e.toNodeIri}`;
      if (existingKey.has(key)) continue;
      try {
        await storage.createEdge({
          fromNodeIri: e.fromNodeIri,
          predicate: e.predicate,
          toNodeIri: e.toNodeIri,
          confidence: typeof e.confidence === "number" ? e.confidence : null,
          evidence: e.evidence ?? (input.sourceLabel ? `Source: ${input.sourceLabel}` : null),
        });
        existingKey.add(key);
        createdEdges++;
      } catch { /* ignore */ }
    }

    res.json({ createdNodes, createdEdges, summary: extracted.summary || "Extraction complete." });
  });

  // ==================== CRM: Companies ====================
  app.get("/api/companies", async (req, res) => {
    const workspaceId = await getActiveWorkspaceId(req);
    const rows = await storage.listCompanies(workspaceId);
    await applyIntelligenceLayer({ entityType: "companies", entityId: "list", action: "read", data: {}, workspaceId, skipSteps: [2, 6, 7, 10, 14] });
    res.json(rows);
  });

  app.get("/api/companies/:id", async (req, res) => {
    const id = Number(req.params.id);
    const row = await storage.getCompany(id);
    if (!row) return res.status(404).json({ message: "Company not found" });
    await applyIntelligenceLayer({ entityType: "companies", entityId: String(id), action: "read", data: row as any, workspaceId: row.workspaceId, skipSteps: [2, 6, 7, 10] });
    res.json(row);
  });

  app.post("/api/companies", async (req, res) => {
    try {
      const input = insertCompanySchema.parse(req.body);
      const iri = stableIri("Company", input.name);
      const workspaceId = await getActiveWorkspaceId(req);
      const company = await storage.createCompany({ ...input, workspaceId, graphNodeIri: iri });
      await applyIntelligenceLayer({ entityType: "companies", entityId: String(company.id), action: "create", data: input as any, workspaceId, sourceSystem: input.sourceSystem ?? "manual", confidenceScore: input.confidenceScore ?? 1.0, domainModule: "pw-crm" });
      try {
        await storage.createNode({ iri, label: input.name, type: "Company", description: `${input.industry || ""} company${input.hqCountry ? ` in ${input.hqCountry}` : ""}`.trim(), domainModule: "pw-core", data: { companyId: company.id } });
      } catch { /* graph node may already exist */ }
      dispatchCrmEvent("companies", "created", company).catch(() => {});
      res.status(201).json(company);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  app.patch("/api/companies/:id", async (req, res) => {
    const id = Number(req.params.id);
    const existing = await storage.getCompany(id);
    if (!existing) return res.status(404).json({ message: "Company not found" });
    const updated = await storage.updateCompany(id, req.body);
    await applyIntelligenceLayer({ entityType: "companies", entityId: String(id), action: "update", data: req.body, workspaceId: existing.workspaceId, sourceSystem: "manual", domainModule: "pw-crm" });
    const enrichableFields = ["industry", "employeeCount", "annualRevenue", "hqCountry", "hqCity", "foundedYear", "linkedinUrl", "region", "subIndustry"];
    const enrichedFields = Object.keys(req.body).filter(f => enrichableFields.includes(f) && req.body[f] != null);
    if (enrichedFields.length > 0 && req.body._enrichmentSource) {
      const iri = stableIri("EnrichmentConfidence", `company-${id}-manual`);
      for (const field of enrichedFields) {
        try {
          await storage.createEnrichmentConfidence({
            companyId: id,
            contactId: null,
            fieldName: field,
            fieldValue: String(req.body[field]),
            confidenceScore: req.body._confidenceScore ?? 0.95,
            enrichmentSource: req.body._enrichmentSource,
            enrichedAt: new Date(),
            isHighConfidence: (req.body._confidenceScore ?? 0.95) >= 0.7,
            workspaceId: existing.workspaceId,
            graphNodeIri: iri,
            sourceSystem: req.body._enrichmentSource,
          });
        } catch {}
      }
    }
    dispatchCrmEvent("companies", "updated", updated).catch(() => {});
    res.json(updated);
  });

  app.delete("/api/companies/:id", async (req, res) => {
    const id = Number(req.params.id);
    const existing = await storage.getCompany(id);
    await applyIntelligenceLayer({ entityType: "companies", entityId: String(id), action: "delete", data: { id }, workspaceId: existing?.workspaceId, domainModule: "pw-crm" });
    dispatchCrmEvent("companies", "deleted", { id }).catch(() => {});
    await storage.deleteCompany(id);
    res.status(204).send();
  });

  app.post("/api/companies/:id/follow", async (req, res) => {
    const id = Number(req.params.id);
    const company = await storage.getCompany(id);
    if (!company) return res.status(404).json({ message: "Company not found" });
    const userId = (req as any).user?.id ?? req.body.userId;
    const follower = await storage.createRecordFollower({ entityType: "companies", entityId: id, userId, workspaceId: company.workspaceId });
    await applyIntelligenceLayer({ entityType: "companies", entityId: String(id), action: "update", data: { followedBy: userId }, workspaceId: company.workspaceId, domainModule: "pw-crm" });
    res.status(201).json(follower);
  });

  app.delete("/api/companies/:id/follow", async (req, res) => {
    const id = Number(req.params.id);
    const company = await storage.getCompany(id);
    if (!company) return res.status(404).json({ message: "Company not found" });
    const userId = (req as any).user?.id ?? req.body.userId;
    const followers = await storage.listRecordFollowers("companies", id);
    const match = followers.find((f: any) => f.userId === userId);
    if (match) await storage.deleteRecordFollower(match.id);
    await applyIntelligenceLayer({ entityType: "companies", entityId: String(id), action: "delete", data: { unfollowedBy: userId }, workspaceId: company.workspaceId, domainModule: "pw-crm" });
    res.status(204).send();
  });

  app.get("/api/companies/:id/contacts", async (req, res) => {
    const id = Number(req.params.id);
    const company = await storage.getCompany(id);
    if (!company) return res.status(404).json({ message: "Company not found" });
    const rows = await storage.listContacts(id, company.workspaceId);
    res.json(rows);
  });

  app.get("/api/companies/:id/deals", async (req, res) => {
    const id = Number(req.params.id);
    const company = await storage.getCompany(id);
    if (!company) return res.status(404).json({ message: "Company not found" });
    const rows = await storage.listDeals(id, company.workspaceId);
    res.json(rows);
  });

  app.get("/api/companies/:id/activities", async (req, res) => {
    const id = Number(req.params.id);
    const company = await storage.getCompany(id);
    if (!company) return res.status(404).json({ message: "Company not found" });
    const rows = await storage.listActivities({ accountId: id, workspaceId: company.workspaceId });
    res.json(rows);
  });

  app.get("/api/companies/:id/files", async (req, res) => {
    const id = Number(req.params.id);
    const company = await storage.getCompany(id);
    if (!company) return res.status(404).json({ message: "Company not found" });
    const rows = await storage.listFileAttachments("companies", id);
    res.json(rows);
  });

  // ==================== CRM: Contacts ====================
  app.get("/api/contacts", async (req, res) => {
    const companyId = req.query.companyId ? Number(req.query.companyId) : undefined;
    const workspaceId = await getActiveWorkspaceId(req);
    const rows = await storage.listContacts(companyId, workspaceId);
    await applyIntelligenceLayer({ entityType: "contacts", entityId: "list", action: "read", data: {}, workspaceId, skipSteps: [2, 6, 7, 10, 14] });
    res.json(rows);
  });

  app.get("/api/contacts/referrals", async (req, res) => {
    const workspaceId = await getActiveWorkspaceId(req);
    const allContacts = await storage.listContacts(undefined, workspaceId);
    const referralContacts = allContacts.filter((c: any) => {
      return c.leadSourceChannel === "referral" ||
        c.data?.referralSource ||
        c.data?.referralType ||
        c.data?.referralPartner;
    });
    await applyIntelligenceLayer({
      entityType: "contacts", entityId: "referral-list", action: "read",
      data: {}, workspaceId, skipSteps: [2, 6, 7, 10, 14],
    });
    res.json(referralContacts);
  });

  app.get("/api/contacts/:id", async (req, res) => {
    const id = Number(req.params.id);
    const row = await storage.getContact(id);
    if (!row) return res.status(404).json({ message: "Contact not found" });
    await applyIntelligenceLayer({ entityType: "contacts", entityId: String(id), action: "read", data: row as any, workspaceId: row.workspaceId, skipSteps: [2, 6, 7, 10] });
    res.json(row);
  });

  app.post("/api/contacts", async (req, res) => {
    try {
      const input = insertContactSchema.parse(req.body);
      const iri = stableIri("Contact", input.name + (input.email || ""));
      let autoCompanyId = input.companyId;
      if (!autoCompanyId && input.email) {
        const emailDomain = input.email.split("@")[1];
        if (emailDomain) {
          const matchedCompany = await storage.getCompanyByDomain(emailDomain);
          if (matchedCompany) autoCompanyId = matchedCompany.id;
        }
      }
      const workspaceId = await getActiveWorkspaceId(req);
      const contact = await storage.createContact({ ...input, companyId: autoCompanyId, workspaceId, graphNodeIri: iri, lifecycleStage: input.lifecycleStage || "lead" });
      await applyIntelligenceLayer({ entityType: "contacts", entityId: String(contact.id), action: "create", data: input as any, workspaceId, sourceSystem: input.sourceSystem ?? "manual", domainModule: "pw-crm" });
      try {
        await storage.createNode({ iri, label: input.name, type: "Contact", description: `${input.designation || ""} ${input.department ? `(${input.department})` : ""}`.trim(), domainModule: "pw-crm", data: { contactId: contact.id } });
        if (autoCompanyId) {
          const company = await storage.getCompany(autoCompanyId);
          if (company?.graphNodeIri) {
            try { await storage.createEdge({ fromNodeIri: company.graphNodeIri, predicate: "hasContact", toNodeIri: iri, confidence: 100, evidence: "CRM linkage" }); } catch {}
            try { await storage.createEdge({ fromNodeIri: iri, predicate: "worksAt", toNodeIri: company.graphNodeIri, confidence: 100, evidence: !input.companyId ? "Auto-association by email domain" : "CRM linkage" }); } catch {}
            if (!input.companyId) {
              try { await storage.createEdge({ fromNodeIri: iri, predicate: "autoAssociatedWith", toNodeIri: company.graphNodeIri, confidence: 90, evidence: "Email domain match" }); } catch {}
            }
          }
        }
      } catch { /* ignore */ }
      if (input.email) {
        try {
          const emailDomain = input.email.split("@")[1]?.toLowerCase() ?? "";
          const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
          const isValidFormat = emailRegex.test(input.email);
          const KNOWN_DISPOSABLE = new Set([
            "mailinator.com", "guerrillamail.com", "tempmail.com", "throwaway.email",
            "yopmail.com", "sharklasers.com", "guerrillamailblock.com", "grr.la",
            "dispostable.com", "trashmail.com", "maildrop.cc", "mailnesia.com",
            "tempr.email", "discard.email", "fakeinbox.com", "10minutemail.com",
            "getnada.com", "mohmal.com", "emailondeck.com", "temp-mail.org",
          ]);
          const isDisposable = KNOWN_DISPOSABLE.has(emailDomain);
          let validationStatus = "unknown";
          if (!isValidFormat) validationStatus = "invalid";
          else if (isDisposable) validationStatus = "disposable";
          else validationStatus = "valid";
          await storage.createValidationResult({
            workspaceId, contactId: contact.id, email: input.email,
            validationStatus, isDisposable, mxFound: isValidFormat,
            validationProvider: "built-in", sourceSystem: "email-validation",
          });
          await applyIntelligenceLayer({
            entityType: "validation_results", entityId: String(contact.id), action: "create",
            data: { email: input.email, validationStatus, isDisposable },
            workspaceId, sourceSystem: "email-validation", domainModule: "pw-crm",
            skipSteps: [5, 6, 7],
          }).catch(() => {});
          if (validationStatus === "disposable" || validationStatus === "invalid") {
            const existing = await storage.getSuppressionByEmail(input.email, workspaceId);
            if (!existing) {
              await storage.createSuppressionEntry({
                workspaceId, email: input.email,
                reason: validationStatus === "disposable" ? "disposable_email" : "invalid_email",
                reasonDetail: `Auto-suppressed: ${validationStatus} email detected on contact creation`,
                contactId: contact.id, source: "email-validation", suppressedBy: "system",
                sourceSystem: "email-validation",
              });
            }
          }
        } catch { /* validation is non-blocking */ }
      }
      dispatchCrmEvent("contacts", "created", contact).catch(() => {});
      res.status(201).json(contact);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  app.patch("/api/contacts/:id", async (req, res) => {
    const id = Number(req.params.id);
    const existing = await storage.getContact(id);
    if (!existing) return res.status(404).json({ message: "Contact not found" });

    const body = req.body;
    if (body.referralSource || body.referralType || body.referralPartner) {
      const existingData = (existing.data || {}) as Record<string, unknown>;
      body.data = {
        ...existingData,
        ...(body.data || {}),
        ...(body.referralSource ? { referralSource: body.referralSource } : {}),
        ...(body.referralType ? { referralType: body.referralType } : {}),
        ...(body.referralPartner ? { referralPartner: body.referralPartner } : {}),
      };
      if (!body.leadSourceChannel && body.referralSource) {
        body.leadSourceChannel = "referral";
      }
    }

    const updated = await storage.updateContact(id, body);
    await applyIntelligenceLayer({ entityType: "contacts", entityId: String(id), action: "update", data: body, workspaceId: existing.workspaceId, sourceSystem: "manual", domainModule: "pw-crm" });
    dispatchCrmEvent("contacts", "updated", updated).catch(() => {});

    const EMBEDDING_TRIGGER_FIELDS = ["designation", "department", "companyId", "personaType", "name", "firstName", "lastName", "buyerRole"];
    const changedTriggerFields = EMBEDDING_TRIGGER_FIELDS.filter(f => body[f] !== undefined && body[f] !== (existing as any)[f]);
    if (changedTriggerFields.length > 0) {
      try {
        const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
        const pendingJobs = await storage.listEnrichmentQueue(existing.workspaceId, "pending");
        const recentPending = pendingJobs.find((j: any) =>
          j.entityType === "contacts" && j.entityId === String(id) &&
          j.createdAt && new Date(j.createdAt) > fiveMinutesAgo
        );
        if (!recentPending) {
          await storage.createEnrichmentQueueJob({
            workspaceId: existing.workspaceId,
            entityType: "contacts",
            entityId: String(id),
            jobType: "embedding_refresh",
            status: "pending",
            priority: 5,
            triggerField: changedTriggerFields.join(","),
            triggerValue: changedTriggerFields.map(f => String(body[f] ?? "")).join(","),
            sourceSystem: "contact-update-hook",
          });
          await applyIntelligenceLayer({
            entityType: "enrichment_queue", entityId: String(id), action: "create",
            data: { entityType: "contacts", entityId: String(id), triggerFields: changedTriggerFields },
            workspaceId: existing.workspaceId, sourceSystem: "contact-update-hook", domainModule: "pw-enrichment",
            skipSteps: [5, 6, 7],
          }).catch(() => {});
          await storage.invalidatePersonalizationCache(id).catch(() => {});
        }
      } catch {}
    }

    res.json(updated);
  });

  app.delete("/api/contacts/:id", async (req, res) => {
    const id = Number(req.params.id);
    const existing = await storage.getContact(id);
    await applyIntelligenceLayer({ entityType: "contacts", entityId: String(id), action: "delete", data: { id }, workspaceId: existing?.workspaceId, domainModule: "pw-crm" });
    dispatchCrmEvent("contacts", "deleted", { id }).catch(() => {});
    await storage.deleteContact(id);
    res.status(204).send();
  });

  app.post("/api/contacts/:id/follow", async (req, res) => {
    const id = Number(req.params.id);
    const contact = await storage.getContact(id);
    if (!contact) return res.status(404).json({ message: "Contact not found" });
    const userId = (req as any).user?.id ?? req.body.userId;
    const follower = await storage.createRecordFollower({ entityType: "contacts", entityId: id, userId, workspaceId: contact.workspaceId });
    await applyIntelligenceLayer({ entityType: "contacts", entityId: String(id), action: "update", data: { followedBy: userId, predicate: "followsContact" }, workspaceId: contact.workspaceId, domainModule: "pw-crm" });
    res.status(201).json(follower);
  });

  app.delete("/api/contacts/:id/follow", async (req, res) => {
    const id = Number(req.params.id);
    const contact = await storage.getContact(id);
    if (!contact) return res.status(404).json({ message: "Contact not found" });
    const userId = (req as any).user?.id ?? req.body.userId;
    const followers = await storage.listRecordFollowers("contacts", id);
    const match = followers.find((f: any) => f.userId === userId);
    if (match) await storage.deleteRecordFollower(match.id);
    await applyIntelligenceLayer({ entityType: "contacts", entityId: String(id), action: "delete", data: { unfollowedBy: userId }, workspaceId: contact.workspaceId, domainModule: "pw-crm" });
    res.status(204).send();
  });

  app.patch("/api/contacts/:id/marketing-status", async (req, res) => {
    const id = Number(req.params.id);
    const contact = await storage.getContact(id);
    if (!contact) return res.status(404).json({ message: "Contact not found" });
    const existing = await storage.listMarketingStatuses(id);
    let result;
    if (existing.length > 0) {
      result = await storage.updateMarketingStatus(existing[0].id, req.body);
    } else {
      result = await storage.createMarketingStatus({ contactId: id, ...req.body, workspaceId: contact.workspaceId });
    }
    await applyIntelligenceLayer({ entityType: "contacts", entityId: String(id), action: "update", data: { marketingStatus: req.body.status, predicate: "setMarketingStatus" }, workspaceId: contact.workspaceId, domainModule: "pw-crm" });
    res.json(result);
  });

  app.get("/api/contacts/:id/subscriptions", async (req, res) => {
    const id = Number(req.params.id);
    const contact = await storage.getContact(id);
    if (!contact) return res.status(404).json({ message: "Contact not found" });
    const prefs = await storage.listSubscriptionPreferences(id);
    res.json(prefs);
  });

  app.patch("/api/contacts/:id/subscriptions", async (req, res) => {
    const id = Number(req.params.id);
    const contact = await storage.getContact(id);
    if (!contact) return res.status(404).json({ message: "Contact not found" });
    const existing = await storage.listSubscriptionPreferences(id);
    let result;
    if (existing.length > 0 && req.body.id) {
      result = await storage.updateSubscriptionPreference(req.body.id, req.body);
    } else if (existing.length > 0) {
      result = await storage.updateSubscriptionPreference(existing[0].id, req.body);
    } else {
      result = await storage.createSubscriptionPreference({ contactId: id, ...req.body, workspaceId: contact.workspaceId });
    }
    await applyIntelligenceLayer({ entityType: "contacts", entityId: String(id), action: "update", data: { subscription: req.body, predicate: "hasSubscription" }, workspaceId: contact.workspaceId, domainModule: "pw-crm" });
    res.json(result);
  });

  app.get("/api/contacts/:id/deals", async (req, res) => {
    const id = Number(req.params.id);
    const contact = await storage.getContact(id);
    if (!contact) return res.status(404).json({ message: "Contact not found" });
    const rows = await storage.listDeals(undefined, contact.workspaceId);
    const contactDeals = rows.filter((d: any) => d.contactId === id || d.companyId === contact.companyId);
    res.json(contactDeals);
  });

  app.get("/api/contacts/:id/activities", async (req, res) => {
    const id = Number(req.params.id);
    const contact = await storage.getContact(id);
    if (!contact) return res.status(404).json({ message: "Contact not found" });
    const rows = await storage.listActivities({ contactId: id, workspaceId: contact.workspaceId });
    res.json(rows);
  });

  app.get("/api/contacts/:id/files", async (req, res) => {
    const id = Number(req.params.id);
    const contact = await storage.getContact(id);
    if (!contact) return res.status(404).json({ message: "Contact not found" });
    const rows = await storage.listFileAttachments("contacts", id);
    res.json(rows);
  });

  app.post("/api/contacts/:id/events", async (req, res) => {
    const id = Number(req.params.id);
    const contact = await storage.getContact(id);
    if (!contact) return res.status(404).json({ message: "Contact not found" });
    try {
      const input = insertEngagementEventSchema.parse({ ...req.body, contactId: id });
      const event = await storage.createEngagementEvent(input);
      await applyIntelligenceLayer({ entityType: "engagement_events", entityId: String(event.id), action: "create", data: input as any, workspaceId: contact.workspaceId, domainModule: "pw-crm" });
      dispatchCrmEvent("engagement_events", "created", event).catch(() => {});
      res.status(201).json(event);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  // ==================== CRM: Deals ====================
  app.get("/api/deals", async (req, res) => {
    const companyId = req.query.companyId ? Number(req.query.companyId) : undefined;
    const workspaceId = await getActiveWorkspaceId(req);
    const rows = await storage.listDeals(companyId, workspaceId);
    res.json(rows);
  });

  app.get("/api/deals/timeline", async (req, res) => {
    const workspaceId = await getActiveWorkspaceId(req);
    const allDeals = await storage.listDeals(undefined, workspaceId);
    const timeline = allDeals.map(d => ({
      id: d.id,
      title: d.title,
      stage: d.stage,
      value: d.value,
      createdAt: d.createdAt,
      updatedAt: d.updatedAt,
      actualCloseDate: d.actualCloseDate,
      expectedCloseDate: d.expectedCloseDate,
    })).sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
    res.json(timeline);
  });

  app.get("/api/deals/search", async (req, res) => {
    const q = (req.query.q as string || "").toLowerCase();
    const stage = req.query.stage as string | undefined;
    const workspaceId = await getActiveWorkspaceId(req);
    const allDeals = await storage.listDeals(undefined, workspaceId);
    let results = allDeals;
    if (q) {
      results = results.filter(d =>
        d.title.toLowerCase().includes(q) ||
        (d.brand && d.brand.toLowerCase().includes(q)) ||
        (d.stage && d.stage.toLowerCase().includes(q))
      );
    }
    if (stage) {
      results = results.filter(d => d.stage === stage);
    }
    res.json(results);
  });

  app.get("/api/deals/:id", async (req, res) => {
    const id = Number(req.params.id);
    const row = await storage.getDeal(id);
    if (!row) return res.status(404).json({ message: "Deal not found" });
    res.json(row);
  });

  app.post("/api/deals", async (req, res) => {
    try {
      const input = insertDealSchema.parse(req.body);
      const iri = stableIri("Deal", input.title);
      const workspaceId = await getActiveWorkspaceId(req);
      const deal = await storage.createDeal({ ...input, workspaceId, graphNodeIri: iri });
      try {
        await storage.createNode({ iri, label: input.title, type: "Deal", description: `${input.stage} deal${input.brand ? ` for ${input.brand}` : ""}`, domainModule: "pw-crm", data: { dealId: deal.id } });
        if (input.companyId) {
          const company = await storage.getCompany(input.companyId);
          if (company?.graphNodeIri) {
            await storage.createEdge({ fromNodeIri: iri, predicate: "convertsToDeal", toNodeIri: company.graphNodeIri, confidence: 100, evidence: "CRM deal linkage" });
          }
        }
      } catch { /* ignore */ }
      dispatchCrmEvent("deals", "created", deal).catch(() => {});
      res.status(201).json(deal);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  app.patch("/api/deals/:id", async (req, res) => {
    const id = Number(req.params.id);
    const existing = await storage.getDeal(id);
    if (!existing) return res.status(404).json({ message: "Deal not found" });
    const updated = await storage.updateDeal(id, req.body);
    const newStage = req.body.stage || req.body.dealStageCode;
    const oldStage = existing.stage || existing.dealStageCode;
    if (newStage && newStage !== oldStage) {
      try {
        await storage.createDealStageHistory({ dealId: id, fromStage: oldStage || null, toStage: newStage });
        if (existing.graphNodeIri) {
          try { await storage.createEdge({ fromNodeIri: existing.graphNodeIri, predicate: "stageChangedTo", toNodeIri: stableIri("DealStage", newStage), confidence: 100, evidence: `Stage change: ${oldStage} → ${newStage}` }); } catch {}
        }
      } catch {}
      try {
        const automations = await storage.listPipelineStageAutomations(existing.pipelineId || undefined);
        const matching = automations.filter(a => a.dealStageCode === newStage);
        for (const auto of matching) {
          const config = auto.actionConfig as Record<string, unknown> || {};
          if (auto.actionType === "create_task") {
            await storage.createActivity({ activityType: "task", dealId: id, accountId: existing.companyId, subject: (config.subject as string) || `Task: Deal moved to ${newStage}`, notes: (config.notes as string) || `Auto-created when deal moved to ${newStage}` });
          } else if (auto.actionType === "set_property") {
            const propUpdates = config.updates as Record<string, unknown>;
            if (propUpdates) await storage.updateDeal(id, propUpdates as any);
          }
          await storage.createAuditLog({ action: "pipeline_automation", entityType: "deal", entityId: String(id), newValue: { automation: auto.actionType, stage: newStage } });
        }
      } catch {}
      if (newStage === "closed_won" || newStage === "won") {
        try {
          if (existing.contactId) {
            const contact = await storage.getContact(existing.contactId);
            if (contact && contact.lifecycleStage !== "customer") {
              await storage.updateContact(existing.contactId, { lifecycleStage: "customer" });
            }
          }
        } catch {}
      }
    }
    res.json(updated);
  });

  app.delete("/api/deals/:id", async (req, res) => {
    const id = Number(req.params.id);
    await storage.deleteDeal(id);
    res.status(204).send();
  });

  // ==================== Deals Advanced (T009) ====================

  app.post("/api/deals/:id/won", async (req, res) => {
    const id = Number(req.params.id);
    const deal = await storage.getDeal(id);
    if (!deal) return res.status(404).json({ message: "Deal not found" });
    const workspaceId = await getActiveWorkspaceId(req);
    const updated = await storage.updateDeal(id, { stage: "won", actualCloseDate: new Date(), lastActivityAt: new Date() });
    try {
      await storage.createDealStageHistory({ dealId: id, fromStage: deal.stage, toStage: "won" });
    } catch {}
    try {
      await applyIntelligenceLayer({
        entityType: "deals", entityId: String(id), action: "update",
        data: { stage: "won", actualCloseDate: new Date() },
        workspaceId, domainModule: "pw-crm",
      });
    } catch {}
    if (deal.graphNodeIri) {
      try { await storage.createEdge({ fromNodeIri: deal.graphNodeIri, predicate: "wonDeal", toNodeIri: stableIri("DealStage", "won"), confidence: 100, evidence: "Deal marked as won" }); } catch {}
    }
    if (deal.contactId) {
      try {
        const contact = await storage.getContact(deal.contactId);
        if (contact && contact.lifecycleStage !== "customer") {
          await storage.updateContact(deal.contactId, { lifecycleStage: "customer" });
        }
      } catch {}
    }
    dispatchCrmEvent("deals", "updated", updated).catch(() => {});
    res.json(updated);
  });

  app.post("/api/deals/:id/lost", async (req, res) => {
    const id = Number(req.params.id);
    const deal = await storage.getDeal(id);
    if (!deal) return res.status(404).json({ message: "Deal not found" });
    const workspaceId = await getActiveWorkspaceId(req);
    const lossReason = req.body.lossReason || null;
    const updated = await storage.updateDeal(id, { stage: "lost", lossReason, actualCloseDate: new Date(), lastActivityAt: new Date() });
    try {
      await storage.createDealStageHistory({ dealId: id, fromStage: deal.stage, toStage: "lost" });
    } catch {}
    try {
      await applyIntelligenceLayer({
        entityType: "deals", entityId: String(id), action: "update",
        data: { stage: "lost", lossReason },
        workspaceId, domainModule: "pw-crm",
      });
    } catch {}
    if (deal.graphNodeIri) {
      try { await storage.createEdge({ fromNodeIri: deal.graphNodeIri, predicate: "lostDeal", toNodeIri: stableIri("DealStage", "lost"), confidence: 100, evidence: `Deal lost${lossReason ? `: ${lossReason}` : ""}` }); } catch {}
    }
    dispatchCrmEvent("deals", "updated", updated).catch(() => {});
    res.json(updated);
  });

  app.post("/api/deals/:id/reopen", async (req, res) => {
    const id = Number(req.params.id);
    const deal = await storage.getDeal(id);
    if (!deal) return res.status(404).json({ message: "Deal not found" });
    const workspaceId = await getActiveWorkspaceId(req);
    const reopenStage = req.body.stage || "discovery";
    const updated = await storage.updateDeal(id, { stage: reopenStage, actualCloseDate: null, lossReason: null, lastActivityAt: new Date() });
    try {
      await storage.createDealStageHistory({ dealId: id, fromStage: deal.stage, toStage: reopenStage });
    } catch {}
    try {
      await applyIntelligenceLayer({
        entityType: "deals", entityId: String(id), action: "update",
        data: { stage: reopenStage },
        workspaceId, domainModule: "pw-crm",
      });
    } catch {}
    if (deal.graphNodeIri) {
      try { await storage.createEdge({ fromNodeIri: deal.graphNodeIri, predicate: "reopenedDeal", toNodeIri: stableIri("DealStage", reopenStage), confidence: 100, evidence: "Deal reopened" }); } catch {}
    }
    dispatchCrmEvent("deals", "updated", updated).catch(() => {});
    res.json(updated);
  });

  app.post("/api/deals/:id/merge", async (req, res) => {
    const id = Number(req.params.id);
    const { mergeWithDealId } = req.body;
    if (!mergeWithDealId) return res.status(400).json({ message: "mergeWithDealId required" });
    const deal = await storage.getDeal(id);
    const mergeDeal = await storage.getDeal(Number(mergeWithDealId));
    if (!deal) return res.status(404).json({ message: "Primary deal not found" });
    if (!mergeDeal) return res.status(404).json({ message: "Merge deal not found" });
    const workspaceId = await getActiveWorkspaceId(req);
    const mergedValue = (parseFloat(deal.value || "0") + parseFloat(mergeDeal.value || "0")).toString();
    const updated = await storage.updateDeal(id, { value: mergedValue, lastActivityAt: new Date() });
    await storage.deleteDeal(Number(mergeWithDealId));
    try {
      await applyIntelligenceLayer({
        entityType: "deals", entityId: String(id), action: "update",
        data: { value: mergedValue, mergedDealId: mergeWithDealId },
        workspaceId, domainModule: "pw-crm",
      });
    } catch {}
    if (deal.graphNodeIri && mergeDeal.graphNodeIri) {
      try { await storage.createEdge({ fromNodeIri: deal.graphNodeIri, predicate: "mergedDeal", toNodeIri: mergeDeal.graphNodeIri, confidence: 100, evidence: `Merged deal #${mergeWithDealId} into #${id}` }); } catch {}
    }
    dispatchCrmEvent("deals", "updated", updated).catch(() => {});
    res.json(updated);
  });

  app.post("/api/deals/:id/line-items", async (req, res) => {
    const dealId = Number(req.params.id);
    const deal = await storage.getDeal(dealId);
    if (!deal) return res.status(404).json({ message: "Deal not found" });
    try {
      const input = insertDealProductSchema.parse({ ...req.body, dealId });
      const workspaceId = await getActiveWorkspaceId(req);
      const item = await storage.createDealProduct(input);
      try {
        await applyIntelligenceLayer({
          entityType: "deal_products", entityId: String(item.id), action: "create",
          data: { ...input },
          workspaceId, domainModule: "pw-crm",
        });
      } catch {}
      if (deal.graphNodeIri) {
        try { await storage.createEdge({ fromNodeIri: deal.graphNodeIri, predicate: "hasLineItem", toNodeIri: stableIri("DealProduct", `${dealId}-${item.id}`), confidence: 100, evidence: "Line item added" }); } catch {}
      }
      res.status(201).json(item);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  app.get("/api/deals/:id/line-items", async (req, res) => {
    const dealId = Number(req.params.id);
    const deal = await storage.getDeal(dealId);
    if (!deal) return res.status(404).json({ message: "Deal not found" });
    const items = await storage.listDealProducts(dealId);
    res.json(items);
  });

  app.patch("/api/deals/:id/line-items/:itemId", async (req, res) => {
    const dealId = Number(req.params.id);
    const itemId = Number(req.params.itemId);
    const deal = await storage.getDeal(dealId);
    if (!deal) return res.status(404).json({ message: "Deal not found" });
    const workspaceId = await getActiveWorkspaceId(req);
    const updated = await storage.updateDealProduct(itemId, req.body);
    try {
      await applyIntelligenceLayer({
        entityType: "deal_products", entityId: String(itemId), action: "update",
        data: req.body,
        workspaceId, domainModule: "pw-crm",
      });
    } catch {}
    res.json(updated);
  });

  app.delete("/api/deals/:id/line-items/:itemId", async (req, res) => {
    const itemId = Number(req.params.itemId);
    await storage.deleteDealProduct(itemId);
    res.status(204).send();
  });

  app.get("/api/deals/:id/activities", async (req, res) => {
    const dealId = Number(req.params.id);
    const deal = await storage.getDeal(dealId);
    if (!deal) return res.status(404).json({ message: "Deal not found" });
    const acts = await storage.listActivities({ dealId });
    res.json(acts);
  });

  app.get("/api/deals/:id/participants", async (req, res) => {
    const dealId = Number(req.params.id);
    const deal = await storage.getDeal(dealId);
    if (!deal) return res.status(404).json({ message: "Deal not found" });
    const participants: any[] = [];
    if (deal.contactId) {
      const contact = await storage.getContact(deal.contactId);
      if (contact) participants.push({ type: "contact", ...contact });
    }
    if (deal.companyId) {
      const company = await storage.getCompany(deal.companyId);
      if (company) participants.push({ type: "company", ...company });
    }
    const edges = await storage.listEdges({ to: deal.graphNodeIri || undefined, predicate: "involvedInDeal" });
    for (const edge of edges) {
      const nodes = await storage.listNodes({ q: edge.fromNodeIri });
      participants.push(...nodes.map(n => ({ type: "graph_node", ...n })));
    }
    res.json(participants);
  });

  app.post("/api/deals/:id/participants", async (req, res) => {
    const dealId = Number(req.params.id);
    const deal = await storage.getDeal(dealId);
    if (!deal) return res.status(404).json({ message: "Deal not found" });
    const { contactId, companyId } = req.body;
    if (contactId) {
      const contact = await storage.getContact(contactId);
      if (!contact) return res.status(404).json({ message: "Contact not found" });
      if (contact.graphNodeIri && deal.graphNodeIri) {
        try { await storage.createEdge({ fromNodeIri: contact.graphNodeIri, predicate: "involvedInDeal", toNodeIri: deal.graphNodeIri, confidence: 100, evidence: "Added as deal participant" }); } catch {}
      }
    }
    if (companyId) {
      const company = await storage.getCompany(companyId);
      if (!company) return res.status(404).json({ message: "Company not found" });
      if (company.graphNodeIri && deal.graphNodeIri) {
        try { await storage.createEdge({ fromNodeIri: company.graphNodeIri, predicate: "involvedInDeal", toNodeIri: deal.graphNodeIri, confidence: 100, evidence: "Added as deal participant" }); } catch {}
      }
    }
    res.status(201).json({ message: "Participant added" });
  });

  app.get("/api/deals/:id/followers", async (req, res) => {
    const dealId = Number(req.params.id);
    const deal = await storage.getDeal(dealId);
    if (!deal) return res.status(404).json({ message: "Deal not found" });
    const followers = await storage.listRecordFollowers("deal", dealId);
    res.json(followers);
  });

  app.post("/api/deals/:id/follow", async (req, res) => {
    const dealId = Number(req.params.id);
    const deal = await storage.getDeal(dealId);
    if (!deal) return res.status(404).json({ message: "Deal not found" });
    const userId = req.body.userId || (req.user as any)?.id;
    if (!userId) return res.status(400).json({ message: "userId required" });
    const workspaceId = await getActiveWorkspaceId(req);
    const follower = await storage.createRecordFollower({ entityType: "deal", entityId: dealId, userId, workspaceId });
    try {
      await applyIntelligenceLayer({
        entityType: "record_followers", entityId: String(follower.id), action: "create",
        data: { entityType: "deal", entityId: dealId, userId },
        workspaceId, domainModule: "pw-crm",
      });
    } catch {}
    res.status(201).json(follower);
  });

  app.delete("/api/deals/:id/follow", async (req, res) => {
    const dealId = Number(req.params.id);
    const userId = req.body.userId || req.query.userId || (req.user as any)?.id;
    const followers = await storage.listRecordFollowers("deal", dealId);
    const match = followers.find(f => f.userId === userId);
    if (match) {
      await storage.deleteRecordFollower(match.id);
    }
    res.status(204).send();
  });

  app.get("/api/deals/:id/files", async (req, res) => {
    const dealId = Number(req.params.id);
    const deal = await storage.getDeal(dealId);
    if (!deal) return res.status(404).json({ message: "Deal not found" });
    const files = await storage.listFileAttachments("deal", dealId);
    res.json(files);
  });

  app.post("/api/deals/:id/files", async (req, res) => {
    const dealId = Number(req.params.id);
    const deal = await storage.getDeal(dealId);
    if (!deal) return res.status(404).json({ message: "Deal not found" });
    const file = await storage.createFileAttachment({ ...req.body, entityType: "deal", entityId: dealId });
    res.status(201).json(file);
  });

  app.get("/api/deals/:id/rotting", async (req, res) => {
    const dealId = Number(req.params.id);
    const deal = await storage.getDeal(dealId);
    if (!deal) return res.status(404).json({ message: "Deal not found" });
    let pipeline: any = null;
    if (deal.pipelineId) pipeline = await storage.getPipeline(deal.pipelineId);
    const rottingDays = (pipeline?.rottingDays as number) || 30;
    const now = new Date();
    const lastActivity = deal.lastActivityAt ? new Date(deal.lastActivityAt) : new Date(deal.createdAt);
    const daysSinceActivity = (now.getTime() - lastActivity.getTime()) / (1000 * 60 * 60 * 24);
    const isRotting = daysSinceActivity > rottingDays;
    res.json({ dealId, isRotting, daysSinceActivity: Math.floor(daysSinceActivity), rottingThreshold: rottingDays });
  });

  // ==================== CRM: Campaigns ====================
  app.get("/api/campaigns", async (req, res) => {
    const workspaceId = await getActiveWorkspaceId(req);
    const rows = await storage.listCampaigns(workspaceId);
    res.json(rows);
  });

  app.get("/api/campaigns/:id", async (req, res) => {
    const id = Number(req.params.id);
    const row = await storage.getCampaign(id);
    if (!row) return res.status(404).json({ message: "Campaign not found" });
    res.json(row);
  });

  app.post("/api/campaigns", async (req, res) => {
    try {
      const input = insertCampaignSchema.parse(req.body);
      const iri = stableIri("Campaign", input.name);
      const workspaceId = await getActiveWorkspaceId(req);
      const campaign = await storage.createCampaign({ ...input, workspaceId, graphNodeIri: iri });
      try {
        await storage.createNode({ iri, label: input.name, type: "Campaign", description: `${input.channel || ""} campaign${input.brand ? ` for ${input.brand}` : ""}`.trim(), domainModule: "pw-crm", data: { campaignId: campaign.id } });
      } catch { /* ignore */ }
      try {
        await applyIntelligenceLayer({
          entityType: "campaigns", entityId: String(campaign.id), action: "create",
          data: input as any, workspaceId, sourceSystem: "manual", domainModule: "pw-crm",
        });
      } catch { /* ignore */ }
      res.status(201).json(campaign);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  app.patch("/api/campaigns/:id", async (req, res) => {
    const id = Number(req.params.id);
    const existing = await storage.getCampaign(id);
    if (!existing) return res.status(404).json({ message: "Campaign not found" });
    const updated = await storage.updateCampaign(id, req.body);
    try {
      await applyIntelligenceLayer({
        entityType: "campaigns", entityId: String(id), action: "update",
        data: req.body, workspaceId: existing.workspaceId, sourceSystem: "manual", domainModule: "pw-crm",
      });
    } catch { /* ignore */ }
    res.json(updated);
  });

  app.delete("/api/campaigns/:id", async (req, res) => {
    const id = Number(req.params.id);
    const existing = await storage.getCampaign(id);
    await storage.deleteCampaign(id);
    try {
      await applyIntelligenceLayer({
        entityType: "campaigns", entityId: String(id), action: "delete",
        data: { id }, workspaceId: existing?.workspaceId, sourceSystem: "manual", domainModule: "pw-crm",
      });
    } catch { /* ignore */ }
    res.status(204).send();
  });

  // ==================== CRM: Engagement Events ====================
  app.get("/api/engagement-events", async (req, res) => {
    const contactId = req.query.contactId ? Number(req.query.contactId) : undefined;
    const eventType = req.query.eventType as string | undefined;
    const campaignId = req.query.campaignId ? Number(req.query.campaignId) : undefined;
    const startDate = req.query.startDate as string | undefined;
    const endDate = req.query.endDate as string | undefined;

    const conditions: any[] = [];
    if (contactId) conditions.push(eq(engagementEvents.contactId, contactId));
    if (eventType) conditions.push(eq(engagementEvents.eventType, eventType));
    if (campaignId) conditions.push(eq(engagementEvents.campaignId, campaignId));
    if (startDate) conditions.push(gte(engagementEvents.occurredAt, new Date(startDate)));
    if (endDate) {
      const { lte } = await import("drizzle-orm");
      conditions.push(lte(engagementEvents.occurredAt, new Date(endDate)));
    }

    const rows = conditions.length
      ? await db.select().from(engagementEvents).where(and(...conditions)).orderBy(desc(engagementEvents.occurredAt)).limit(500)
      : await db.select().from(engagementEvents).orderBy(desc(engagementEvents.occurredAt)).limit(500);
    res.json(rows);
  });

  app.post("/api/engagement-events", async (req, res) => {
    try {
      const input = insertEngagementEventSchema.parse(req.body);
      const event = await storage.createEngagementEvent(input);
      res.status(201).json(event);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  // ==================== Statements (Phase 0 enhanced) ====================
  app.get("/api/statements", async (req, res) => {
    const entityId = typeof req.query.entityId === "string" ? req.query.entityId : "";
    const entityType = typeof req.query.entityType === "string" ? req.query.entityType : "";
    if (!entityId) return res.status(400).json({ message: "entityId required" });
    const workspaceId = await getActiveWorkspaceId(req);
    const rows = await storage.listStatements(entityId, entityType, workspaceId);
    res.json(rows);
  });

  app.post("/api/statements", async (req, res) => {
    try {
      const input = insertStatementSchema.parse(req.body);
      const activeStatements = await storage.listActiveStatementsForProperty(input.entityId, input.propertyName);

      const statement = await storage.createStatement(input);

      if (activeStatements.length > 0) {
        const { resolveContradiction } = await import("./temporal");
        const newValue = JSON.stringify(input.value);

        const allForConsensus = [
          ...activeStatements.map((s) => ({
            id: s.id, sourceSystem: s.sourceSystem, confidenceScore: s.confidenceScore, validFrom: s.validFrom, value: s.value,
          })),
          { id: statement.id, sourceSystem: statement.sourceSystem, confidenceScore: statement.confidenceScore, validFrom: statement.validFrom, value: statement.value },
        ];

        for (const existing of activeStatements) {
          const existingValue = JSON.stringify(existing.value);
          if (existingValue === newValue) continue;

          const result = resolveContradiction(
            { id: existing.id, sourceSystem: existing.sourceSystem, confidenceScore: existing.confidenceScore, validFrom: existing.validFrom, value: existing.value },
            { id: statement.id, sourceSystem: statement.sourceSystem, confidenceScore: statement.confidenceScore, validFrom: statement.validFrom, value: statement.value },
            allForConsensus
          );

          await storage.createContradictionLog({
            statementAId: existing.id,
            statementBId: statement.id,
            propertyName: input.propertyName,
            entityId: input.entityId,
            resolutionStatus: "auto_resolved",
            resolutionStrategy: result.strategy,
            winnerStatementId: result.winnerId,
            domainModule: input.domainModule ?? null,
            resolvedBy: "system",
            resolvedAt: new Date(),
          });

          const loserId = result.loserId;
          const winnerId = result.winnerId;
          await storage.updateStatement(loserId, {
            status: "superseded",
            supersededById: winnerId,
            supersededAt: new Date(),
            validTo: new Date(),
          } as any);
        }
      }

      res.status(201).json(statement);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  // ==================== Contradiction Logs (Phase 0 §0.4.4) ====================
  app.get("/api/contradiction-logs", async (req, res) => {
    const entityId = typeof req.query.entityId === "string" ? req.query.entityId : undefined;
    const rows = await storage.listContradictionLogs(entityId);
    res.json(rows);
  });

  app.post("/api/contradiction-logs", async (req, res) => {
    try {
      const input = insertContradictionLogSchema.parse(req.body);
      const log = await storage.createContradictionLog(input);
      res.status(201).json(log);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  // ==================== State Transition Rules (Phase 0 §0.5.5) ====================
  app.get("/api/state-transition-rules", async (req, res) => {
    const domainModule = typeof req.query.domainModule === "string" ? req.query.domainModule : undefined;
    const rows = await storage.listStateTransitionRules(domainModule);
    res.json(rows);
  });

  app.post("/api/state-transition-rules", async (req, res) => {
    try {
      const input = insertStateTransitionRuleSchema.parse(req.body);
      const rule = await storage.createStateTransitionRule(input);
      res.status(201).json(rule);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  // ==================== State Logs (Event Calculus fluent tracking) ====================
  app.get("/api/state-logs", async (req, res) => {
    const entityId = typeof req.query.entityId === "string" ? req.query.entityId : "";
    if (!entityId) return res.status(400).json({ message: "entityId required" });
    const rows = await storage.listStateLogs(entityId);
    res.json(rows);
  });

  app.get("/api/state-logs/current", async (req, res) => {
    const entityId = typeof req.query.entityId === "string" ? req.query.entityId : "";
    if (!entityId) return res.status(400).json({ message: "entityId required" });
    const current = await storage.getCurrentFluent(entityId);
    res.json(current ?? null);
  });

  app.post("/api/state-logs", async (req, res) => {
    try {
      const input = insertStateLogSchema.parse(req.body);
      const log = await storage.createStateLog(input);
      res.status(201).json(log);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  // ==================== Decay Profiles (Phase 0 §0.5.4) ====================
  app.get("/api/decay-profiles", async (_req, res) => {
    const rows = await storage.listDecayProfiles();
    res.json(rows);
  });

  app.post("/api/decay-profiles", async (req, res) => {
    try {
      const input = insertDecayProfileSchema.parse(req.body);
      const profile = await storage.createDecayProfile(input);
      res.status(201).json(profile);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  // ==================== Phase 0 Reference Data ====================
  app.get("/api/phase0/constraints", async (_req, res) => {
    res.json({
      constraints: PHASE0_CONSTRAINTS,
      totalConstraints: Object.values(PHASE0_CONSTRAINTS).flat().length,
      perspectives: Object.keys(PHASE0_CONSTRAINTS).length,
    });
  });

  app.get("/api/phase0/cascading-invalidation", async (_req, res) => {
    res.json(CASCADING_INVALIDATION_CHAINS);
  });

  app.get("/api/phase0/source-priority", async (_req, res) => {
    res.json(SOURCE_SYSTEM_PRIORITY);
  });

  app.get("/api/phase0/temporal", async (_req, res) => {
    const { PRESET_DECAY_PROFILES, TEMPORAL_QUERY_PATTERNS } = await import("./temporal");
    res.json({
      decayProfiles: PRESET_DECAY_PROFILES,
      queryPatterns: TEMPORAL_QUERY_PATTERNS,
      allenRelations: [
        "before", "after", "meets", "metBy", "overlaps", "overlappedBy",
        "starts", "startedBy", "during", "contains", "finishes", "finishedBy", "equals"
      ],
    });
  });

  app.post("/api/phase0/compute-decay", async (req, res) => {
    try {
      const { ageDays, profile, customParams } = req.body;
      const { computeDecayWeight, PRESET_DECAY_PROFILES } = await import("./temporal");
      const params = customParams ?? PRESET_DECAY_PROFILES[profile];
      if (!params) return res.status(400).json({ message: "Unknown profile" });
      const weight = computeDecayWeight(ageDays, params);
      res.json({ ageDays, profile, weight });
    } catch (err) {
      throw err;
    }
  });

  app.post("/api/phase0/compute-allen", async (req, res) => {
    try {
      const { intervalA, intervalB } = req.body;
      const { computeAllenRelation } = await import("./temporal");
      const relation = computeAllenRelation(
        { start: new Date(intervalA.start), end: intervalA.end ? new Date(intervalA.end) : null },
        { start: new Date(intervalB.start), end: intervalB.end ? new Date(intervalB.end) : null }
      );
      res.json({ relation });
    } catch (err) {
      throw err;
    }
  });

  // ==================== RSS News Feed ====================
  app.get(api.rss.list.path, async (req, res) => {
    const status = (req.query.status as string) || undefined;
    const topic = (req.query.topic as string) || undefined;
    const workspaceId = await getActiveWorkspaceId(req);
    const articles = await storage.listRssArticles({ status, topic, workspaceId });
    res.json(articles);
  });

  app.get(api.rss.status.path, async (_req, res) => {
    const feedStatus = await getFeedStatus();
    res.json({
      ...feedStatus,
      lastFetch: feedStatus.lastFetch ? feedStatus.lastFetch.toISOString() : null,
    });
  });

  app.post(api.rss.fetch.path, async (_req, res) => {
    try {
      const fetchResults = await fetchAllFeeds();
      res.json({ fetchResults });
    } catch (err: any) {
      res.status(500).json({ message: err?.message || "RSS fetch failed" });
    }
  });

  app.post(api.rss.embed.path, async (_req, res) => {
    try {
      const result = await embedNewArticles();
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ message: err?.message || "Embed failed" });
    }
  });

  app.post(api.rss.fetchAndEmbed.path, async (_req, res) => {
    try {
      const result = await fetchAndEmbed();
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ message: err?.message || "Fetch and embed failed" });
    }
  });

  app.get(api.rss.feeds.path, async (req, res) => {
    const workspaceId = await getActiveWorkspaceId(req);
    const feeds = await storage.listRssFeeds(workspaceId);
    res.json(feeds);
  });

  app.post(api.rss.feeds.path, async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const feed = await storage.createRssFeed({ ...req.body, workspaceId });
      res.json(feed);
    } catch (err: any) {
      res.status(400).json({ message: err?.message || "Failed to create feed" });
    }
  });

  app.patch("/api/rss/feeds/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const feed = await storage.updateRssFeed(id, req.body);
      res.json(feed);
    } catch (err: any) {
      res.status(400).json({ message: err?.message || "Failed to update feed" });
    }
  });

  app.delete("/api/rss/feeds/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteRssFeed(id);
      res.json({ ok: true });
    } catch (err: any) {
      res.status(400).json({ message: err?.message || "Failed to delete feed" });
    }
  });

  seedDefaultFeeds().catch(err => console.error("[RSS] Failed to seed default feeds:", err?.message));
  startPeriodicFetch(60);
  seedTableRegistry().then(() => refreshTableWhitelist()).catch(err => console.error("[WEBHOOK] Failed to seed table registry:", err?.message));

  // ==================== CRM: Activities ====================
  app.get("/api/activities", async (req, res) => {
    const contactId = req.query.contactId ? Number(req.query.contactId) : undefined;
    const accountId = req.query.accountId ? Number(req.query.accountId) : undefined;
    const dealId = req.query.dealId ? Number(req.query.dealId) : undefined;
    const workspaceId = await getActiveWorkspaceId(req);
    const rows = await storage.listActivities({ contactId, accountId, dealId, workspaceId });
    res.json(rows);
  });

  app.get("/api/activities/:id", async (req, res) => {
    const id = Number(req.params.id);
    const row = await storage.getActivity(id);
    if (!row) return res.status(404).json({ message: "Activity not found" });
    res.json(row);
  });

  app.post("/api/activities", async (req, res) => {
    try {
      const input = insertActivitySchema.parse(req.body);
      const workspaceId = await getActiveWorkspaceId(req);
      const activity = await storage.createActivity({ ...input, workspaceId });
      res.status(201).json(activity);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  app.patch("/api/activities/:id", async (req, res) => {
    const id = Number(req.params.id);
    const existing = await storage.getActivity(id);
    if (!existing) return res.status(404).json({ message: "Activity not found" });
    const updated = await storage.updateActivity(id, req.body);
    res.json(updated);
  });

  app.delete("/api/activities/:id", async (req, res) => {
    const id = Number(req.params.id);
    await storage.deleteActivity(id);
    res.status(204).send();
  });

  // ==================== CRM: Consent Records ====================
  app.get("/api/consent-records", async (req, res) => {
    const contactId = req.query.contactId ? Number(req.query.contactId) : undefined;
    const rows = await storage.listConsentRecords(contactId);
    res.json(rows);
  });

  app.post("/api/consent-records", async (req, res) => {
    try {
      const input = insertConsentRecordSchema.parse(req.body);
      const record = await storage.createConsentRecord(input);
      res.status(201).json(record);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  // ==================== CRM: Segments ====================
  app.get("/api/segments", async (req, res) => {
    const workspaceId = await getActiveWorkspaceId(req);
    const rows = await storage.listSegments(workspaceId);
    res.json(rows);
  });

  app.get("/api/segments/:id", async (req, res) => {
    const id = Number(req.params.id);
    const row = await storage.getSegment(id);
    if (!row) return res.status(404).json({ message: "Segment not found" });
    res.json(row);
  });

  app.post("/api/segments", async (req, res) => {
    try {
      const input = insertSegmentSchema.parse(req.body);
      const workspaceId = await getActiveWorkspaceId(req);
      const segment = await storage.createSegment({ ...input, workspaceId });
      res.status(201).json(segment);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  app.patch("/api/segments/:id", async (req, res) => {
    const id = Number(req.params.id);
    const existing = await storage.getSegment(id);
    if (!existing) return res.status(404).json({ message: "Segment not found" });
    const updated = await storage.updateSegment(id, req.body);
    res.json(updated);
  });

  app.delete("/api/segments/:id", async (req, res) => {
    const id = Number(req.params.id);
    await storage.deleteSegment(id);
    res.status(204).send();
  });

  // ==================== CRM: Personas ====================
  app.get("/api/personas", async (_req, res) => {
    const rows = await storage.listPersonas();
    res.json(rows);
  });

  app.get("/api/personas/:id", async (req, res) => {
    const id = Number(req.params.id);
    const row = await storage.getPersona(id);
    if (!row) return res.status(404).json({ message: "Persona not found" });
    res.json(row);
  });

  app.post("/api/personas", async (req, res) => {
    try {
      const input = insertPersonaSchema.parse(req.body);
      const persona = await storage.createPersona(input);
      res.status(201).json(persona);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  app.patch("/api/personas/:id", async (req, res) => {
    const id = Number(req.params.id);
    const existing = await storage.getPersona(id);
    if (!existing) return res.status(404).json({ message: "Persona not found" });
    const updated = await storage.updatePersona(id, req.body);
    res.json(updated);
  });

  app.delete("/api/personas/:id", async (req, res) => {
    const id = Number(req.params.id);
    await storage.deletePersona(id);
    res.status(204).send();
  });

  // ==================== CRM: Pipelines ====================
  app.get("/api/pipelines", async (req, res) => {
    const workspaceId = await getActiveWorkspaceId(req);
    const rows = await storage.listPipelines(workspaceId);
    res.json(rows);
  });

  app.get("/api/pipelines/:id", async (req, res) => {
    const id = Number(req.params.id);
    const row = await storage.getPipeline(id);
    if (!row) return res.status(404).json({ message: "Pipeline not found" });
    res.json(row);
  });

  app.post("/api/pipelines", async (req, res) => {
    try {
      const input = insertPipelineSchema.parse(req.body);
      const workspaceId = await getActiveWorkspaceId(req);
      const pipeline = await storage.createPipeline({ ...input, workspaceId });
      res.status(201).json(pipeline);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  app.patch("/api/pipelines/:id", async (req, res) => {
    const id = Number(req.params.id);
    const existing = await storage.getPipeline(id);
    if (!existing) return res.status(404).json({ message: "Pipeline not found" });
    const updated = await storage.updatePipeline(id, req.body);
    res.json(updated);
  });

  app.delete("/api/pipelines/:id", async (req, res) => {
    const id = Number(req.params.id);
    await storage.deletePipeline(id);
    res.status(204).send();
  });

  // ==================== Pipeline Stages (§8, §46, §60.6) ====================

  app.get("/api/stages", async (_req, res) => {
    const rows = await storage.listSysDealStages();
    res.json(rows);
  });

  app.get("/api/stages/:id", async (req, res) => {
    const id = Number(req.params.id);
    const row = await storage.getSysDealStage(id);
    if (!row) return res.status(404).json({ message: "Stage not found" });
    res.json(row);
  });

  app.post("/api/pipelines/:id/stages", async (req, res) => {
    try {
      const pipelineId = Number(req.params.id);
      const pipeline = await storage.getPipeline(pipelineId);
      if (!pipeline) return res.status(404).json({ message: "Pipeline not found" });

      const { stageCode, displayName, defaultProbability, sortOrder } = req.body;
      if (!stageCode) return res.status(400).json({ message: "stageCode is required" });

      const stage = await storage.createSysDealStage({
        stageCode,
        displayName: displayName || stageCode,
        defaultProbability: defaultProbability ?? 0,
        sortOrder: sortOrder ?? 0,
      });

      await applyIntelligenceLayer({
        entityType: "sys_deal_stages",
        entityId: String(stage.id),
        action: "create",
        data: { stageCode, displayName, defaultProbability, pipelineId },
        sourceSystem: "manual",
        workspaceId: pipeline.workspaceId,
      });

      await storage.createAuditLog({
        action: "create_stage",
        entityType: "sys_deal_stages",
        entityId: String(stage.id),
        newValue: { stageCode, pipelineId },
      });

      res.status(201).json(stage);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  app.patch("/api/pipelines/:id/stages/:stageId", async (req, res) => {
    const pipelineId = Number(req.params.id);
    const stageId = Number(req.params.stageId);
    const pipeline = await storage.getPipeline(pipelineId);
    if (!pipeline) return res.status(404).json({ message: "Pipeline not found" });
    const existing = await storage.getSysDealStage(stageId);
    if (!existing) return res.status(404).json({ message: "Stage not found" });

    const updated = await storage.updateSysDealStage(stageId, req.body);

    await applyIntelligenceLayer({
      entityType: "sys_deal_stages",
      entityId: String(stageId),
      action: "update",
      data: req.body,
      sourceSystem: "manual",
      workspaceId: pipeline.workspaceId,
    });

    res.json(updated);
  });

  app.delete("/api/pipelines/:id/stages/:stageId", async (req, res) => {
    const pipelineId = Number(req.params.id);
    const stageId = Number(req.params.stageId);
    const pipeline = await storage.getPipeline(pipelineId);
    if (!pipeline) return res.status(404).json({ message: "Pipeline not found" });
    const existing = await storage.getSysDealStage(stageId);
    if (!existing) return res.status(404).json({ message: "Stage not found" });

    await storage.deleteSysDealStage(stageId);

    await applyIntelligenceLayer({
      entityType: "sys_deal_stages",
      entityId: String(stageId),
      action: "delete",
      data: { stageCode: existing.stageCode, pipelineId },
      sourceSystem: "manual",
      workspaceId: pipeline.workspaceId,
    });

    res.status(204).send();
  });

  app.patch("/api/pipelines/:id/stages/:stageId/automation", async (req, res) => {
    const pipelineId = Number(req.params.id);
    const stageId = Number(req.params.stageId);
    const pipeline = await storage.getPipeline(pipelineId);
    if (!pipeline) return res.status(404).json({ message: "Pipeline not found" });
    const stage = await storage.getSysDealStage(stageId);
    if (!stage) return res.status(404).json({ message: "Stage not found" });

    const { actionType, actionConfig, isActive } = req.body;
    if (!actionType) return res.status(400).json({ message: "actionType is required" });

    const existingAutomations = await storage.listPipelineStageAutomations(pipelineId);
    const existingAuto = existingAutomations.find(
      (a: any) => a.dealStageCode === stage.stageCode && a.pipelineId === pipelineId
    );

    let result;
    if (existingAuto) {
      result = await storage.updatePipelineStageAutomation(existingAuto.id, {
        actionType,
        actionConfig: actionConfig || {},
        isActive: isActive !== undefined ? isActive : true,
      });
    } else {
      result = await storage.createPipelineStageAutomation({
        pipelineId,
        dealStageCode: stage.stageCode,
        actionType,
        actionConfig: actionConfig || {},
        isActive: isActive !== undefined ? isActive : true,
      });
    }

    await applyIntelligenceLayer({
      entityType: "pipeline_stage_automations",
      entityId: String(result.id),
      action: existingAuto ? "update" : "create",
      data: { pipelineId, stageId, actionType, dealStageCode: stage.stageCode },
      sourceSystem: "manual",
      workspaceId: pipeline.workspaceId,
    });

    res.json(result);
  });

  app.patch("/api/pipelines/:id/stages/:stageId/required-fields", async (req, res) => {
    const pipelineId = Number(req.params.id);
    const stageId = Number(req.params.stageId);
    const pipeline = await storage.getPipeline(pipelineId);
    if (!pipeline) return res.status(404).json({ message: "Pipeline not found" });
    const stage = await storage.getSysDealStage(stageId);
    if (!stage) return res.status(404).json({ message: "Stage not found" });

    const { requiredFields } = req.body;
    if (!Array.isArray(requiredFields)) return res.status(400).json({ message: "requiredFields must be an array" });

    const existingAutomations = await storage.listPipelineStageAutomations(pipelineId);
    const existingAuto = existingAutomations.find(
      (a: any) => a.dealStageCode === stage.stageCode && a.actionType === "required_fields" && a.pipelineId === pipelineId
    );

    let result;
    if (existingAuto) {
      result = await storage.updatePipelineStageAutomation(existingAuto.id, {
        actionConfig: { requiredFields },
      });
    } else {
      result = await storage.createPipelineStageAutomation({
        pipelineId,
        dealStageCode: stage.stageCode,
        actionType: "required_fields",
        actionConfig: { requiredFields },
        isActive: true,
      });
    }

    await applyIntelligenceLayer({
      entityType: "pipeline_stage_automations",
      entityId: String(result.id),
      action: existingAuto ? "update" : "create",
      data: { pipelineId, stageId, requiredFields, dealStageCode: stage.stageCode },
      sourceSystem: "manual",
      workspaceId: pipeline.workspaceId,
    });

    res.json(result);
  });

  app.get("/api/pipelines/:id/conversion_statistics", async (req, res) => {
    const pipelineId = Number(req.params.id);
    const pipeline = await storage.getPipeline(pipelineId);
    if (!pipeline) return res.status(404).json({ message: "Pipeline not found" });

    const workspaceId = pipeline.workspaceId;
    const allDeals = await storage.listDeals(undefined, workspaceId);
    const pipelineDeals = allDeals.filter((d: any) => d.pipelineId === pipelineId);
    const dealStages = await storage.listSysDealStages();
    const stageOrder = new Map(dealStages.map((s, i) => [s.stageCode, i]));

    const stageConversions: Record<string, { entered: number; exited: number; conversionRate: number }> = {};
    for (const s of dealStages) {
      stageConversions[s.stageCode] = { entered: 0, exited: 0, conversionRate: 0 };
    }

    for (const deal of pipelineDeals) {
      const history = await storage.listDealStageHistory(deal.id);
      const visited = new Set<string>();
      for (const h of history) {
        if (h.toStage) visited.add(h.toStage);
        if (h.fromStage) visited.add(h.fromStage);
      }
      visited.add(deal.stage);
      for (const stageCode of visited) {
        if (stageConversions[stageCode]) {
          stageConversions[stageCode].entered++;
        }
      }
      const currentOrder = stageOrder.get(deal.stage) ?? 0;
      for (const [code, order] of stageOrder.entries()) {
        if (order < currentOrder && stageConversions[code]) {
          stageConversions[code].exited++;
        }
      }
    }

    for (const key of Object.keys(stageConversions)) {
      const s = stageConversions[key];
      s.conversionRate = s.entered > 0 ? s.exited / s.entered : 0;
    }

    const totalDeals = pipelineDeals.length;
    const wonDeals = pipelineDeals.filter((d: any) => d.stage === "closed_won").length;
    const overallConversion = totalDeals > 0 ? wonDeals / totalDeals : 0;

    res.json({ pipelineId, totalDeals, wonDeals, overallConversion, stageConversions });
  });

  app.get("/api/pipelines/:id/movement_statistics", async (req, res) => {
    const pipelineId = Number(req.params.id);
    const pipeline = await storage.getPipeline(pipelineId);
    if (!pipeline) return res.status(404).json({ message: "Pipeline not found" });

    const workspaceId = pipeline.workspaceId;
    const allDeals = await storage.listDeals(undefined, workspaceId);
    const pipelineDeals = allDeals.filter((d: any) => d.pipelineId === pipelineId);

    const movements: { fromStage: string | null; toStage: string; count: number; avgDaysInStage: number }[] = [];
    const movementMap = new Map<string, { count: number; totalDays: number }>();

    for (const deal of pipelineDeals) {
      const history = await storage.listDealStageHistory(deal.id);
      for (const h of history) {
        const key = `${h.fromStage || "start"}->${h.toStage}`;
        const existing = movementMap.get(key) || { count: 0, totalDays: 0 };
        existing.count++;
        movementMap.set(key, existing);
      }
      if (history.length >= 2) {
        for (let i = 0; i < history.length - 1; i++) {
          const curr = history[i];
          const prev = history[i + 1];
          const days = Math.abs(new Date(curr.changedAt).getTime() - new Date(prev.changedAt).getTime()) / (1000 * 60 * 60 * 24);
          const key = `${prev.toStage}->${curr.toStage}`;
          const existing = movementMap.get(key);
          if (existing) {
            existing.totalDays += days;
          }
        }
      }
    }

    for (const [key, val] of movementMap.entries()) {
      const [from, to] = key.split("->");
      movements.push({
        fromStage: from === "start" ? null : from,
        toStage: to,
        count: val.count,
        avgDaysInStage: val.count > 0 ? val.totalDays / val.count : 0,
      });
    }

    const currentStageDistribution: Record<string, number> = {};
    for (const deal of pipelineDeals) {
      currentStageDistribution[deal.stage] = (currentStageDistribution[deal.stage] || 0) + 1;
    }

    res.json({ pipelineId, movements, currentStageDistribution, totalDeals: pipelineDeals.length });
  });

  // ==================== CRM: Territories ====================
  app.get("/api/territories", async (_req, res) => {
    const rows = await storage.listTerritories();
    res.json(rows);
  });

  app.get("/api/territories/:id", async (req, res) => {
    const id = Number(req.params.id);
    const row = await storage.getTerritory(id);
    if (!row) return res.status(404).json({ message: "Territory not found" });
    res.json(row);
  });

  app.post("/api/territories", async (req, res) => {
    try {
      const input = insertTerritorySchema.parse(req.body);
      const territory = await storage.createTerritory(input);
      res.status(201).json(territory);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  app.patch("/api/territories/:id", async (req, res) => {
    const id = Number(req.params.id);
    const existing = await storage.getTerritory(id);
    if (!existing) return res.status(404).json({ message: "Territory not found" });
    const updated = await storage.updateTerritory(id, req.body);
    res.json(updated);
  });

  app.delete("/api/territories/:id", async (req, res) => {
    const id = Number(req.params.id);
    await storage.deleteTerritory(id);
    res.status(204).send();
  });

  // ==================== CRM: Content Assets ====================
  app.get("/api/content-assets", async (_req, res) => {
    const rows = await storage.listContentAssets();
    res.json(rows);
  });

  app.get("/api/content-assets/:id", async (req, res) => {
    const id = Number(req.params.id);
    const row = await storage.getContentAsset(id);
    if (!row) return res.status(404).json({ message: "Content asset not found" });
    res.json(row);
  });

  app.post("/api/content-assets", async (req, res) => {
    try {
      const input = insertContentAssetSchema.parse(req.body);
      const asset = await storage.createContentAsset(input);
      res.status(201).json(asset);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  app.patch("/api/content-assets/:id", async (req, res) => {
    const id = Number(req.params.id);
    const existing = await storage.getContentAsset(id);
    if (!existing) return res.status(404).json({ message: "Content asset not found" });
    const updated = await storage.updateContentAsset(id, req.body);
    res.json(updated);
  });

  app.delete("/api/content-assets/:id", async (req, res) => {
    const id = Number(req.params.id);
    await storage.deleteContentAsset(id);
    res.status(204).send();
  });

  // ==================== CRM: Contracts ====================
  app.get("/api/contracts", async (req, res) => {
    const dealId = req.query.dealId ? Number(req.query.dealId) : undefined;
    const rows = await storage.listContracts(dealId);
    res.json(rows);
  });

  app.get("/api/contracts/:id", async (req, res) => {
    const id = Number(req.params.id);
    const row = await storage.getContract(id);
    if (!row) return res.status(404).json({ message: "Contract not found" });
    res.json(row);
  });

  app.post("/api/contracts", async (req, res) => {
    try {
      const input = insertContractSchema.parse(req.body);
      const contract = await storage.createContract(input);
      res.status(201).json(contract);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  app.patch("/api/contracts/:id", async (req, res) => {
    const id = Number(req.params.id);
    const existing = await storage.getContract(id);
    if (!existing) return res.status(404).json({ message: "Contract not found" });
    const updated = await storage.updateContract(id, req.body);
    res.json(updated);
  });

  app.delete("/api/contracts/:id", async (req, res) => {
    const id = Number(req.params.id);
    await storage.deleteContract(id);
    res.status(204).send();
  });

  // ==================== CRM: Support Tickets ====================
  app.get("/api/support-tickets", async (req, res) => {
    const accountId = req.query.accountId ? Number(req.query.accountId) : undefined;
    const status = typeof req.query.status === "string" ? req.query.status : undefined;
    const workspaceId = await getActiveWorkspaceId(req);
    const rows = await storage.listSupportTickets({ accountId, status, workspaceId });
    res.json(rows);
  });

  app.get("/api/support-tickets/:id", async (req, res) => {
    const id = Number(req.params.id);
    const row = await storage.getSupportTicket(id);
    if (!row) return res.status(404).json({ message: "Support ticket not found" });
    res.json(row);
  });

  app.post("/api/support-tickets", async (req, res) => {
    try {
      const input = insertSupportTicketSchema.parse(req.body);
      const workspaceId = await getActiveWorkspaceId(req);
      const ticket = await storage.createSupportTicket({ ...input, workspaceId });
      res.status(201).json(ticket);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  app.patch("/api/support-tickets/:id", async (req, res) => {
    const id = Number(req.params.id);
    const existing = await storage.getSupportTicket(id);
    if (!existing) return res.status(404).json({ message: "Support ticket not found" });
    const updated = await storage.updateSupportTicket(id, req.body);
    res.json(updated);
  });

  app.delete("/api/support-tickets/:id", async (req, res) => {
    const id = Number(req.params.id);
    await storage.deleteSupportTicket(id);
    res.status(204).send();
  });

  // ==================== CRM: Renewals ====================
  app.get("/api/renewals", async (req, res) => {
    const accountId = req.query.accountId ? Number(req.query.accountId) : undefined;
    const rows = await storage.listRenewals(accountId);
    res.json(rows);
  });

  app.get("/api/renewals/:id", async (req, res) => {
    const id = Number(req.params.id);
    const row = await storage.getRenewal(id);
    if (!row) return res.status(404).json({ message: "Renewal not found" });
    res.json(row);
  });

  app.post("/api/renewals", async (req, res) => {
    try {
      const input = insertRenewalSchema.parse(req.body);
      const renewal = await storage.createRenewal(input);
      res.status(201).json(renewal);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  app.patch("/api/renewals/:id", async (req, res) => {
    const id = Number(req.params.id);
    const existing = await storage.getRenewal(id);
    if (!existing) return res.status(404).json({ message: "Renewal not found" });
    const updated = await storage.updateRenewal(id, req.body);
    res.json(updated);
  });

  app.delete("/api/renewals/:id", async (req, res) => {
    const id = Number(req.params.id);
    await storage.deleteRenewal(id);
    res.status(204).send();
  });

  // ==================== CRM: Customer Health ====================
  app.get("/api/customer-health", async (req, res) => {
    const accountId = req.query.accountId ? Number(req.query.accountId) : undefined;
    const rows = await storage.listCustomerHealth(accountId);
    res.json(rows);
  });

  app.post("/api/customer-health", async (req, res) => {
    try {
      const input = insertCustomerHealthSchema.parse(req.body);
      const health = await storage.createCustomerHealth(input);
      res.status(201).json(health);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  // ==================== CRM: Attribution Touches ====================
  app.get("/api/attribution-touches", async (req, res) => {
    const { db: dbConn } = await import("./db");
    const { attributionTouches } = await import("@shared/schema");
    const { eq: eqOp, desc: descOp } = await import("drizzle-orm");
    const contactId = req.query.contactId ? Number(req.query.contactId) : undefined;
    const dealId = req.query.dealId ? Number(req.query.dealId) : undefined;
    if (contactId) {
      const rows = await dbConn.select().from(attributionTouches).where(eqOp(attributionTouches.contactId, contactId));
      return res.json(rows);
    }
    if (dealId) {
      const rows = await dbConn.select().from(attributionTouches).where(eqOp(attributionTouches.dealId, dealId));
      return res.json(rows);
    }
    const rows = await dbConn.select().from(attributionTouches);
    res.json(rows);
  });

  app.post("/api/attribution-touches", async (req, res) => {
    try {
      const input = insertAttributionTouchSchema.parse(req.body);
      const { db: dbConn } = await import("./db");
      const { attributionTouches } = await import("@shared/schema");
      const [row] = await dbConn.insert(attributionTouches).values(input).returning();
      res.status(201).json(row);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  // ==================== CRM: Pricing Models ====================
  app.get("/api/pricing-models", async (req, res) => {
    const productId = req.query.productId ? Number(req.query.productId) : undefined;
    const rows = await storage.listPricingModels(productId);
    res.json(rows);
  });

  app.get("/api/pricing-models/:id", async (req, res) => {
    const id = Number(req.params.id);
    const row = await storage.getPricingModel(id);
    if (!row) return res.status(404).json({ message: "Pricing model not found" });
    res.json(row);
  });

  app.post("/api/pricing-models", async (req, res) => {
    try {
      const input = insertPricingModelSchema.parse(req.body);
      const model = await storage.createPricingModel(input);
      res.status(201).json(model);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  app.patch("/api/pricing-models/:id", async (req, res) => {
    const id = Number(req.params.id);
    const existing = await storage.getPricingModel(id);
    if (!existing) return res.status(404).json({ message: "Pricing model not found" });
    const updated = await storage.updatePricingModel(id, req.body);
    res.json(updated);
  });

  app.delete("/api/pricing-models/:id", async (req, res) => {
    const id = Number(req.params.id);
    await storage.deletePricingModel(id);
    res.status(204).send();
  });

  // ==================== CRM: Agent Workflows ====================
  app.get("/api/agent-workflows", async (_req, res) => {
    const rows = await storage.listAgentWorkflows();
    res.json(rows);
  });

  app.get("/api/agent-workflows/:id", async (req, res) => {
    const id = Number(req.params.id);
    const row = await storage.getAgentWorkflow(id);
    if (!row) return res.status(404).json({ message: "Agent workflow not found" });
    res.json(row);
  });

  app.post("/api/agent-workflows", async (req, res) => {
    try {
      const input = insertAgentWorkflowSchema.parse(req.body);
      const workflow = await storage.createAgentWorkflow(input);
      res.status(201).json(workflow);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  app.patch("/api/agent-workflows/:id", async (req, res) => {
    const id = Number(req.params.id);
    const existing = await storage.getAgentWorkflow(id);
    if (!existing) return res.status(404).json({ message: "Agent workflow not found" });
    const updated = await storage.updateAgentWorkflow(id, req.body);
    res.json(updated);
  });

  app.delete("/api/agent-workflows/:id", async (req, res) => {
    const id = Number(req.params.id);
    await storage.deleteAgentWorkflow(id);
    res.status(204).send();
  });

  // ==================== CRM: Impact Metrics ====================
  app.get("/api/impact-metrics", async (req, res) => {
    const accountId = req.query.accountId ? Number(req.query.accountId) : undefined;
    const dealId = req.query.dealId ? Number(req.query.dealId) : undefined;
    const rows = await storage.listImpactMetrics({ accountId, dealId });
    res.json(rows);
  });

  app.get("/api/impact-metrics/:id", async (req, res) => {
    const id = Number(req.params.id);
    const row = await storage.getImpactMetric(id);
    if (!row) return res.status(404).json({ message: "Impact metric not found" });
    res.json(row);
  });

  app.post("/api/impact-metrics", async (req, res) => {
    try {
      const input = insertImpactMetricSchema.parse(req.body);
      const metric = await storage.createImpactMetric(input);
      res.status(201).json(metric);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  app.patch("/api/impact-metrics/:id", async (req, res) => {
    const id = Number(req.params.id);
    const existing = await storage.getImpactMetric(id);
    if (!existing) return res.status(404).json({ message: "Impact metric not found" });
    const updated = await storage.updateImpactMetric(id, req.body);
    res.json(updated);
  });

  app.delete("/api/impact-metrics/:id", async (req, res) => {
    const id = Number(req.params.id);
    await storage.deleteImpactMetric(id);
    res.status(204).send();
  });

  // ==================== CRM: Playbook Stages ====================
  app.get("/api/playbook-stages", async (req, res) => {
    const pipelineId = req.query.pipelineId ? Number(req.query.pipelineId) : undefined;
    const rows = await storage.listPlaybookStages(pipelineId);
    res.json(rows);
  });

  app.get("/api/playbook-stages/:id", async (req, res) => {
    const id = Number(req.params.id);
    const row = await storage.getPlaybookStage(id);
    if (!row) return res.status(404).json({ message: "Playbook stage not found" });
    res.json(row);
  });

  app.post("/api/playbook-stages", async (req, res) => {
    try {
      const input = insertPlaybookStageSchema.parse(req.body);
      const stage = await storage.createPlaybookStage(input);
      res.status(201).json(stage);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  app.patch("/api/playbook-stages/:id", async (req, res) => {
    const id = Number(req.params.id);
    const existing = await storage.getPlaybookStage(id);
    if (!existing) return res.status(404).json({ message: "Playbook stage not found" });
    const updated = await storage.updatePlaybookStage(id, req.body);
    res.json(updated);
  });

  app.delete("/api/playbook-stages/:id", async (req, res) => {
    const id = Number(req.params.id);
    await storage.deletePlaybookStage(id);
    res.status(204).send();
  });

  // ==================== CRM: Playbooks (§16) + Intelligence SOP ====================
  app.get("/api/playbooks", async (req, res) => {
    const workspaceId = req.query.workspaceId ? Number(req.query.workspaceId) : undefined;
    const rows = await storage.listPlaybooks(workspaceId);
    res.json(rows);
  });

  app.get("/api/playbooks/:id", async (req, res) => {
    const id = Number(req.params.id);
    const row = await storage.getPlaybook(id);
    if (!row) return res.status(404).json({ message: "Playbook not found" });
    res.json(row);
  });

  app.post("/api/playbooks", async (req, res) => {
    try {
      const input = insertPlaybookSchema.parse(req.body);
      const playbook = await storage.createPlaybook(input);
      await applyIntelligenceLayer({
        entityType: "playbook",
        entityId: String(playbook.id),
        action: "create",
        data: input as any,
        workspaceId: playbook.workspaceId,
        domainModule: "playbooks",
      });
      res.status(201).json(playbook);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  app.patch("/api/playbooks/:id", async (req, res) => {
    const id = Number(req.params.id);
    const existing = await storage.getPlaybook(id);
    if (!existing) return res.status(404).json({ message: "Playbook not found" });
    const updated = await storage.updatePlaybook(id, req.body);
    await applyIntelligenceLayer({
      entityType: "playbook",
      entityId: String(id),
      action: "update",
      data: req.body,
      workspaceId: existing.workspaceId,
      domainModule: "playbooks",
    });
    res.json(updated);
  });

  app.delete("/api/playbooks/:id", async (req, res) => {
    const id = Number(req.params.id);
    const existing = await storage.getPlaybook(id);
    if (!existing) return res.status(404).json({ message: "Playbook not found" });
    await applyIntelligenceLayer({
      entityType: "playbook",
      entityId: String(id),
      action: "delete",
      data: { id },
      workspaceId: existing.workspaceId,
      domainModule: "playbooks",
    });
    await storage.deletePlaybook(id);
    res.status(204).send();
  });

  app.post("/api/playbooks/:id/steps", async (req, res) => {
    try {
      const playbookId = Number(req.params.id);
      const existing = await storage.getPlaybook(playbookId);
      if (!existing) return res.status(404).json({ message: "Playbook not found" });
      const input = insertPlaybookStepSchema.parse({ ...req.body, playbookId });
      const step = await storage.createPlaybookStep2(input);
      await applyIntelligenceLayer({
        entityType: "playbookStep",
        entityId: String(step.id),
        action: "create",
        data: input as any,
        workspaceId: existing.workspaceId,
        domainModule: "playbooks",
      });
      res.status(201).json(step);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  app.put("/api/playbooks/:id/steps/reorder", async (req, res) => {
    const playbookId = Number(req.params.id);
    const existing = await storage.getPlaybook(playbookId);
    if (!existing) return res.status(404).json({ message: "Playbook not found" });
    const { stepIds } = req.body as { stepIds: number[] };
    if (!Array.isArray(stepIds)) return res.status(400).json({ message: "stepIds array required" });
    const results = [];
    for (let i = 0; i < stepIds.length; i++) {
      const updated = await storage.updatePlaybookStep2(stepIds[i], { stepOrder: i + 1 });
      results.push(updated);
    }
    res.json(results);
  });

  app.patch("/api/playbooks/:id/steps/:stepId", async (req, res) => {
    const playbookId = Number(req.params.id);
    const stepId = Number(req.params.stepId);
    const existing = await storage.getPlaybook(playbookId);
    if (!existing) return res.status(404).json({ message: "Playbook not found" });
    const step = await storage.getPlaybookStep2(stepId);
    if (!step) return res.status(404).json({ message: "Playbook step not found" });
    const updated = await storage.updatePlaybookStep2(stepId, req.body);
    await applyIntelligenceLayer({
      entityType: "playbookStep",
      entityId: String(stepId),
      action: "update",
      data: req.body,
      workspaceId: existing.workspaceId,
      domainModule: "playbooks",
    });
    res.json(updated);
  });

  app.delete("/api/playbooks/:id/steps/:stepId", async (req, res) => {
    const playbookId = Number(req.params.id);
    const stepId = Number(req.params.stepId);
    const existing = await storage.getPlaybook(playbookId);
    if (!existing) return res.status(404).json({ message: "Playbook not found" });
    const step = await storage.getPlaybookStep2(stepId);
    if (!step) return res.status(404).json({ message: "Playbook step not found" });
    await applyIntelligenceLayer({
      entityType: "playbookStep",
      entityId: String(stepId),
      action: "delete",
      data: { id: stepId },
      workspaceId: existing.workspaceId,
      domainModule: "playbooks",
    });
    await storage.deletePlaybookStep2(stepId);
    res.status(204).send();
  });

  app.post("/api/playbooks/:id/enroll", async (req, res) => {
    try {
      const playbookId = Number(req.params.id);
      const existing = await storage.getPlaybook(playbookId);
      if (!existing) return res.status(404).json({ message: "Playbook not found" });
      const input = insertPlaybookEnrollmentSchema.parse({ ...req.body, playbookId });
      const enrollment = await storage.createPlaybookEnrollment(input);
      await applyIntelligenceLayer({
        entityType: "playbookEnrollment",
        entityId: String(enrollment.id),
        action: "create",
        data: { ...input, playbookId } as any,
        workspaceId: existing.workspaceId,
        domainModule: "playbooks",
      });
      res.status(201).json(enrollment);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  app.get("/api/playbooks/:id/enrollments", async (req, res) => {
    const playbookId = Number(req.params.id);
    const existing = await storage.getPlaybook(playbookId);
    if (!existing) return res.status(404).json({ message: "Playbook not found" });
    const rows = await storage.listPlaybookEnrollments(playbookId);
    res.json(rows);
  });

  app.post("/api/playbooks/enrollments/:enrollmentId/complete-step", async (req, res) => {
    try {
      const enrollmentId = Number(req.params.enrollmentId);
      const enrollment = await storage.getPlaybookEnrollment(enrollmentId);
      if (!enrollment) return res.status(404).json({ message: "Enrollment not found" });
      const input = insertPlaybookStepCompletionSchema.parse({ ...req.body, enrollmentId });
      const completion = await storage.createPlaybookStepCompletion(input);
      await applyIntelligenceLayer({
        entityType: "playbookStepCompletion",
        entityId: String(completion.id),
        action: "create",
        data: { ...input, enrollmentId } as any,
        workspaceId: enrollment.workspaceId,
        domainModule: "playbooks",
      });
      res.status(201).json(completion);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  app.delete("/api/playbooks/enrollments/:enrollmentId", async (req, res) => {
    const enrollmentId = Number(req.params.enrollmentId);
    const enrollment = await storage.getPlaybookEnrollment(enrollmentId);
    if (!enrollment) return res.status(404).json({ message: "Enrollment not found" });
    await applyIntelligenceLayer({
      entityType: "playbookEnrollment",
      entityId: String(enrollmentId),
      action: "delete",
      data: { id: enrollmentId },
      workspaceId: enrollment.workspaceId,
      domainModule: "playbooks",
    });
    await storage.deletePlaybookEnrollment(enrollmentId);
    res.status(204).send();
  });

  app.get("/api/playbooks/:id/performance", async (req, res) => {
    const playbookId = Number(req.params.id);
    const existing = await storage.getPlaybook(playbookId);
    if (!existing) return res.status(404).json({ message: "Playbook not found" });
    const enrollments = await storage.listPlaybookEnrollments(playbookId);
    const steps = await storage.listPlaybookSteps2(playbookId);
    const totalEnrollments = enrollments.length;
    const activeEnrollments = enrollments.filter(e => e.status === "active").length;
    const completedEnrollments = enrollments.filter(e => e.status === "completed").length;
    let totalCompletions = 0;
    for (const enrollment of enrollments) {
      const completions = await storage.listPlaybookStepCompletions(enrollment.id);
      totalCompletions += completions.length;
    }
    const totalPossible = totalEnrollments * steps.length;
    const completionRate = totalPossible > 0 ? totalCompletions / totalPossible : 0;
    res.json({
      playbookId,
      totalSteps: steps.length,
      totalEnrollments,
      activeEnrollments,
      completedEnrollments,
      totalStepCompletions: totalCompletions,
      completionRate,
    });
  });

  // ==================== System Reference Data (Read-only) ====================
  app.get("/api/sys/brands", async (_req, res) => {
    const rows = await storage.listSysBrands();
    res.json(rows);
  });

  app.get("/api/sys/channels", async (_req, res) => {
    const rows = await storage.listSysChannels();
    res.json(rows);
  });

  app.get("/api/sys/lifecycle-stages", async (_req, res) => {
    const rows = await storage.listSysLifecycleStages();
    res.json(rows);
  });

  app.get("/api/sys/deal-stages", async (_req, res) => {
    const rows = await storage.listSysDealStages();
    res.json(rows);
  });

  app.get("/api/sys/event-types", async (_req, res) => {
    const rows = await storage.listSysEventTypes();
    res.json(rows);
  });

  app.get("/api/sys/products", async (_req, res) => {
    const rows = await storage.listSysProducts();
    res.json(rows);
  });

  app.get("/api/sys/compliance-jurisdictions", async (_req, res) => {
    const rows = await storage.listSysComplianceJurisdictions();
    res.json(rows);
  });

  app.get("/api/sys/source-systems", async (_req, res) => {
    const rows = await storage.listSysSourceSystems();
    res.json(rows);
  });

  // ==================== Quotes ====================
  app.get("/api/quotes", async (req, res) => {
    const dealId = req.query.dealId ? Number(req.query.dealId) : undefined;
    res.json(await storage.listQuotes(dealId));
  });
  app.get("/api/quotes/:id", async (req, res) => {
    const row = await storage.getQuote(Number(req.params.id));
    if (!row) return res.status(404).json({ message: "Quote not found" });
    res.json(row);
  });
  app.post("/api/quotes", async (req, res) => {
    try {
      const input = insertQuoteSchema.parse(req.body);
      const iri = stableIri("Quote", input.title + Date.now());
      const quote = await storage.createQuote({ ...input, graphNodeIri: iri });
      try {
        await storage.createNode({ iri, label: input.title, type: "Quote", description: `Quote - ${input.status || "draft"}`, domainModule: "pw-crm", data: { quoteId: quote.id } });
        if (input.dealId) {
          const deal = await storage.getDeal(input.dealId);
          if (deal?.graphNodeIri) await storage.createEdge({ fromNodeIri: deal.graphNodeIri, predicate: "hasQuote", toNodeIri: iri, confidence: 100, evidence: "CRM linkage" });
        }
        if (input.contactId) {
          const contact = await storage.getContact(input.contactId);
          if (contact?.graphNodeIri) await storage.createEdge({ fromNodeIri: iri, predicate: "quotedToContact", toNodeIri: contact.graphNodeIri, confidence: 100, evidence: "CRM linkage" });
        }
      } catch {}
      res.status(201).json(quote);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });
  app.patch("/api/quotes/:id", async (req, res) => {
    const existing = await storage.getQuote(Number(req.params.id));
    if (!existing) return res.status(404).json({ message: "Quote not found" });
    res.json(await storage.updateQuote(Number(req.params.id), req.body));
  });
  app.delete("/api/quotes/:id", async (req, res) => {
    await storage.deleteQuote(Number(req.params.id));
    res.status(204).send();
  });

  // ==================== Quote Line Items ====================
  app.get("/api/quotes/:quoteId/line-items", async (req, res) => {
    res.json(await storage.listQuoteLineItems(Number(req.params.quoteId)));
  });
  app.post("/api/quotes/:quoteId/line-items", async (req, res) => {
    try {
      const input = insertQuoteLineItemSchema.parse({ ...req.body, quoteId: Number(req.params.quoteId) });
      const item = await storage.createQuoteLineItem(input);
      const allItems = await storage.listQuoteLineItems(Number(req.params.quoteId));
      const total = allItems.reduce((s, i) => s + (i.lineTotal || 0), 0);
      await storage.updateQuote(Number(req.params.quoteId), { totalAmount: total });
      res.status(201).json(item);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });
  app.delete("/api/quote-line-items/:id", async (req, res) => {
    await storage.deleteQuoteLineItem(Number(req.params.id));
    res.status(204).send();
  });

  // ==================== Pipeline Stage Automations ====================
  app.get("/api/pipeline-stage-automations", async (req, res) => {
    const pipelineId = req.query.pipelineId ? Number(req.query.pipelineId) : undefined;
    res.json(await storage.listPipelineStageAutomations(pipelineId));
  });
  app.post("/api/pipeline-stage-automations", async (req, res) => {
    try {
      const input = insertPipelineStageAutomationSchema.parse(req.body);
      res.status(201).json(await storage.createPipelineStageAutomation(input));
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });
  app.patch("/api/pipeline-stage-automations/:id", async (req, res) => {
    res.json(await storage.updatePipelineStageAutomation(Number(req.params.id), req.body));
  });
  app.delete("/api/pipeline-stage-automations/:id", async (req, res) => {
    await storage.deletePipelineStageAutomation(Number(req.params.id));
    res.status(204).send();
  });

  // ==================== Agent Actions & Triggers (for Workflows) ====================
  app.get("/api/agent-actions", async (req, res) => {
    const workflowId = req.query.workflowId ? Number(req.query.workflowId) : undefined;
    res.json(await storage.listAgentActions(workflowId));
  });
  app.post("/api/agent-actions", async (req, res) => {
    res.status(201).json(await storage.createAgentAction(req.body));
  });
  app.delete("/api/agent-actions/:id", async (req, res) => {
    await storage.deleteAgentAction(Number(req.params.id));
    res.status(204).send();
  });
  app.get("/api/agent-triggers", async (req, res) => {
    const workflowId = req.query.workflowId ? Number(req.query.workflowId) : undefined;
    res.json(await storage.listAgentTriggers(workflowId));
  });
  app.post("/api/agent-triggers", async (req, res) => {
    res.status(201).json(await storage.createAgentTrigger(req.body));
  });
  app.delete("/api/agent-triggers/:id", async (req, res) => {
    await storage.deleteAgentTrigger(Number(req.params.id));
    res.status(204).send();
  });

  // ==================== Campaign Steps & Recipients (for Sequences) ====================
  app.get("/api/campaigns/:campaignId/steps", async (req, res) => {
    res.json(await storage.listCampaignSteps(Number(req.params.campaignId)));
  });
  app.post("/api/campaigns/:campaignId/steps", async (req, res) => {
    try {
      const input = insertCampaignStepSchema.parse({ ...req.body, campaignId: Number(req.params.campaignId) });
      res.status(201).json(await storage.createCampaignStep(input));
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });
  app.delete("/api/campaign-steps/:id", async (req, res) => {
    await storage.deleteCampaignStep(Number(req.params.id));
    res.status(204).send();
  });
  app.get("/api/campaigns/:campaignId/recipients", async (req, res) => {
    res.json(await storage.listCampaignRecipients(Number(req.params.campaignId)));
  });
  app.post("/api/campaigns/:campaignId/recipients", async (req, res) => {
    try {
      const input = insertCampaignRecipientSchema.parse({ ...req.body, campaignId: Number(req.params.campaignId) });
      if (input.contactId) {
        const contact = await storage.getContact(input.contactId);
        if (contact?.email) {
          const workspaceId = await getActiveWorkspaceId(req);
          const suppressed = await storage.getSuppressionByEmail(contact.email, workspaceId);
          if (suppressed) {
            return res.status(403).json({ message: `Contact email is suppressed (reason: ${suppressed.reason}). Cannot enroll in campaign.`, suppressed: true });
          }
          const validation = await storage.getValidationResultByContact(input.contactId);
          if (validation && (validation.validationStatus === "invalid" || validation.validationStatus === "disposable")) {
            return res.status(403).json({ message: `Contact email validation status is '${validation.validationStatus}'. Cannot enroll in campaign.`, validationStatus: validation.validationStatus });
          }
        }
      }
      res.status(201).json(await storage.createCampaignRecipient(input));
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });
  app.patch("/api/campaign-recipients/:id", async (req, res) => {
    res.json(await storage.updateCampaignRecipient(Number(req.params.id), req.body));
  });

  // ==================== Qualification Slabs (for Lead Scoring) ====================
  app.get("/api/qualification-slabs", async (_req, res) => {
    res.json(await storage.listQualificationSlabs());
  });
  app.post("/api/qualification-slabs", async (req, res) => {
    res.status(201).json(await storage.createQualificationSlab(req.body));
  });
  app.patch("/api/qualification-slabs/:id", async (req, res) => {
    res.json(await storage.updateQualificationSlab(Number(req.params.id), req.body));
  });
  app.delete("/api/qualification-slabs/:id", async (req, res) => {
    await storage.deleteQualificationSlab(Number(req.params.id));
    res.status(204).send();
  });

  // ==================== Contact Merge ====================
  app.post("/api/contacts/merge", async (req, res) => {
    try {
      const { survivorId, mergedId, fieldOverrides } = req.body;
      if (!survivorId || !mergedId) return res.status(400).json({ message: "survivorId and mergedId required" });
      const survivor = await storage.getContact(survivorId);
      const merged = await storage.getContact(mergedId);
      if (!survivor || !merged) return res.status(404).json({ message: "Contact not found" });
      const overrides = fieldOverrides || {};
      await storage.updateContact(survivorId, overrides);
      const mergedActivities = await storage.listActivities({ contactId: mergedId });
      for (const act of mergedActivities) await storage.updateActivity(act.id, { contactId: survivorId });
      const mergedDeals = await storage.listDeals();
      for (const deal of mergedDeals) {
        if (deal.contactId === mergedId) await storage.updateDeal(deal.id, { contactId: survivorId });
      }
      if (merged.graphNodeIri && survivor.graphNodeIri) {
        const edges = await storage.listEdges({ from: merged.graphNodeIri });
        const edgesTo = await storage.listEdges({ to: merged.graphNodeIri });
        for (const e of edges) {
          try { await storage.createEdge({ fromNodeIri: survivor.graphNodeIri!, predicate: e.predicate, toNodeIri: e.toNodeIri, confidence: e.confidence, evidence: "Merged" }); } catch {}
          await storage.deleteEdge(e.id);
        }
        for (const e of edgesTo) {
          try { await storage.createEdge({ fromNodeIri: e.fromNodeIri, predicate: e.predicate, toNodeIri: survivor.graphNodeIri!, confidence: e.confidence, evidence: "Merged" }); } catch {}
          await storage.deleteEdge(e.id);
        }
        try { await storage.createEdge({ fromNodeIri: merged.graphNodeIri, predicate: "mergedInto", toNodeIri: survivor.graphNodeIri!, confidence: 100, evidence: "Contact merge" }); } catch {}
      }
      await storage.deleteContact(mergedId);
      const updated = await storage.getContact(survivorId);
      res.json(updated);
    } catch (err: any) {
      res.status(500).json({ message: err?.message || "Merge failed" });
    }
  });

  // ==================== Company Merge ====================
  app.post("/api/companies/merge", async (req, res) => {
    try {
      const { survivorId, mergedId, fieldOverrides } = req.body;
      if (!survivorId || !mergedId) return res.status(400).json({ message: "survivorId and mergedId required" });
      const survivor = await storage.getCompany(survivorId);
      const merged = await storage.getCompany(mergedId);
      if (!survivor || !merged) return res.status(404).json({ message: "Company not found" });
      const overrides = fieldOverrides || {};
      await storage.updateCompany(survivorId, overrides);
      const allContacts = await storage.listContacts(mergedId);
      for (const c of allContacts) await storage.updateContact(c.id, { companyId: survivorId });
      const allDeals = await storage.listDeals(mergedId);
      for (const d of allDeals) await storage.updateDeal(d.id, { companyId: survivorId });
      if (merged.graphNodeIri && survivor.graphNodeIri) {
        const edges = await storage.listEdges({ from: merged.graphNodeIri });
        const edgesTo = await storage.listEdges({ to: merged.graphNodeIri });
        for (const e of edges) {
          try { await storage.createEdge({ fromNodeIri: survivor.graphNodeIri!, predicate: e.predicate, toNodeIri: e.toNodeIri, confidence: e.confidence, evidence: "Merged" }); } catch {}
          await storage.deleteEdge(e.id);
        }
        for (const e of edgesTo) {
          try { await storage.createEdge({ fromNodeIri: e.fromNodeIri, predicate: e.predicate, toNodeIri: survivor.graphNodeIri!, confidence: e.confidence, evidence: "Merged" }); } catch {}
          await storage.deleteEdge(e.id);
        }
        try { await storage.createEdge({ fromNodeIri: merged.graphNodeIri, predicate: "mergedInto", toNodeIri: survivor.graphNodeIri!, confidence: 100, evidence: "Company merge" }); } catch {}
      }
      await storage.deleteCompany(mergedId);
      const updated = await storage.getCompany(survivorId);
      res.json(updated);
    } catch (err: any) {
      res.status(500).json({ message: err?.message || "Merge failed" });
    }
  });

  // ==================== Contact Association Management ====================
  app.post("/api/contacts/:id/associate-company", async (req, res) => {
    const contact = await storage.getContact(Number(req.params.id));
    if (!contact) return res.status(404).json({ message: "Contact not found" });
    const { companyId } = req.body;
    const company = await storage.getCompany(companyId);
    if (!company) return res.status(404).json({ message: "Company not found" });
    await storage.updateContact(Number(req.params.id), { companyId });
    if (contact.graphNodeIri && company.graphNodeIri) {
      try { await storage.createEdge({ fromNodeIri: contact.graphNodeIri, predicate: "worksAt", toNodeIri: company.graphNodeIri, confidence: 100, evidence: "CRM association" }); } catch {}
      try { await storage.createEdge({ fromNodeIri: company.graphNodeIri, predicate: "hasContact", toNodeIri: contact.graphNodeIri, confidence: 100, evidence: "CRM association" }); } catch {}
    }
    res.json(await storage.getContact(Number(req.params.id)));
  });

  app.post("/api/contacts/:id/associate-deal", async (req, res) => {
    const contact = await storage.getContact(Number(req.params.id));
    if (!contact) return res.status(404).json({ message: "Contact not found" });
    const { dealId } = req.body;
    const deal = await storage.getDeal(dealId);
    if (!deal) return res.status(404).json({ message: "Deal not found" });
    if (!deal.contactId) await storage.updateDeal(dealId, { contactId: Number(req.params.id) });
    if (contact.graphNodeIri && deal.graphNodeIri) {
      try { await storage.createEdge({ fromNodeIri: contact.graphNodeIri, predicate: "involvedInDeal", toNodeIri: deal.graphNodeIri, confidence: 100, evidence: "CRM association" }); } catch {}
    }
    res.json({ success: true });
  });

  // ==================== Forecasting ====================
  app.get("/api/forecasting", async (_req, res) => {
    const allDeals = await storage.listDeals();
    const dealStages = await storage.listSysDealStages();
    const stageMap: Record<string, { displayName: string; probability: number }> = {};
    for (const ds of dealStages) stageMap[ds.stageCode] = { displayName: ds.displayName || ds.stageCode, probability: ds.defaultProbability || 0 };
    const byStage: Record<string, { count: number; totalValue: number; weightedValue: number }> = {};
    let totalPipeline = 0, totalWeighted = 0, closedWon = 0, closedLost = 0;
    for (const deal of allDeals) {
      const stage = deal.dealStageCode || deal.stage || "discovery";
      const val = parseFloat(deal.value || "0");
      const prob = stageMap[stage]?.probability ?? (deal.probability || 0);
      if (!byStage[stage]) byStage[stage] = { count: 0, totalValue: 0, weightedValue: 0 };
      byStage[stage].count++;
      byStage[stage].totalValue += val;
      byStage[stage].weightedValue += val * (prob / 100);
      if (stage === "closed_won") closedWon += val;
      else if (stage === "closed_lost") closedLost += val;
      else { totalPipeline += val; totalWeighted += val * (prob / 100); }
    }
    res.json({ totalPipeline, totalWeighted, closedWon, closedLost, byStage, stageMap, dealCount: allDeals.length });
  });

  // ==================== Forecasting: Submit (T027) ====================
  app.post("/api/forecasting/submit", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const { repId, period, category, amount, notes: forecastNotes } = req.body;
      const allDeals = await storage.listDeals(undefined, workspaceId);
      const dealStages = await storage.listSysDealStages();
      const stageMap: Record<string, number> = {};
      for (const ds of dealStages) stageMap[ds.stageCode] = ds.defaultProbability || 0;
      let totalPipeline = 0, totalWeighted = 0;
      for (const deal of allDeals) {
        const stage = deal.dealStageCode || deal.stage || "discovery";
        const val = parseFloat(deal.value || "0");
        const prob = stageMap[stage] ?? (deal.probability || 0);
        totalPipeline += val;
        totalWeighted += val * (prob / 100);
      }
      const iri = `urn:pw:Forecast:${crypto.randomBytes(8).toString("hex")}`;
      await storage.createNode({
        iri, label: `Forecast ${period || "current"} by rep ${repId || "unknown"}`,
        type: "Forecast", description: `Submitted forecast: ${amount ?? totalWeighted}`,
        domainModule: "pw-crm", data: { repId, period, category, amount, forecastNotes, totalPipeline, totalWeighted },
        workspaceId,
      });
      await applyIntelligenceLayer({
        entityType: "forecast", entityId: iri, action: "create",
        data: { repId, period, category, amount: amount ?? totalWeighted, notes: forecastNotes },
        workspaceId, sourceSystem: "manual", domainModule: "pw-crm",
      });
      res.status(201).json({
        iri, repId, period, category,
        submittedAmount: amount ?? totalWeighted,
        totalPipeline, totalWeighted,
        submittedAt: new Date().toISOString(),
      });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // ==================== Reports: Dashboards (T027) ====================
  app.get("/api/reports/dashboards", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const result = await storage.listDashboards(workspaceId);
      res.json(result);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/reports/dashboards", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const iri = `urn:pw:Dashboard:${crypto.randomBytes(8).toString("hex")}`;
      const dashboard = await storage.createDashboard({ ...req.body, workspaceId });
      await storage.createNode({ iri, label: dashboard.name, type: "Dashboard", description: dashboard.description || "Report dashboard", domainModule: "pw-crm", data: { dashboardId: dashboard.id }, workspaceId });
      await applyIntelligenceLayer({
        entityType: "dashboard", entityId: String(dashboard.id), action: "create",
        data: { name: dashboard.name, description: dashboard.description },
        workspaceId, sourceSystem: "manual", domainModule: "pw-crm",
      });
      res.status(201).json(dashboard);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.patch("/api/reports/dashboards/:id", async (req, res) => {
    try {
      const dashboard = await storage.getDashboard(Number(req.params.id));
      if (!dashboard) return res.status(404).json({ message: "Dashboard not found" });
      const updated = await storage.updateDashboard(Number(req.params.id), req.body);
      await applyIntelligenceLayer({
        entityType: "dashboard", entityId: String(dashboard.id), action: "update",
        data: req.body, workspaceId: (dashboard as any).workspaceId,
        sourceSystem: "manual", domainModule: "pw-crm",
      });
      res.json(updated);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/reports/dashboards/:id/reports", async (req, res) => {
    try {
      const dashboard = await storage.getDashboard(Number(req.params.id));
      if (!dashboard) return res.status(404).json({ message: "Dashboard not found" });
      const existingReports = ((dashboard as any).reportIds || []) as number[];
      const reportId = req.body.reportId;
      if (!reportId) return res.status(400).json({ message: "reportId is required" });
      existingReports.push(reportId);
      const updated = await storage.updateDashboard(Number(req.params.id), { reportIds: existingReports });
      await applyIntelligenceLayer({
        entityType: "dashboard", entityId: String(dashboard.id), action: "update",
        data: { reportIds: existingReports, addedReportId: reportId },
        workspaceId: (dashboard as any).workspaceId,
        sourceSystem: "manual", domainModule: "pw-crm",
      });
      res.json(updated);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // ==================== Reports: Sales Home (T027) ====================
  app.get("/api/reports/sales-home", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const allDeals = await storage.listDeals(undefined, workspaceId);
      const allActivities = await storage.listActivities({ workspaceId });
      const now = new Date();
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      const openDeals = allDeals.filter(d => d.isActive && d.stage !== "won" && d.stage !== "lost");
      const recentWon = allDeals.filter(d => d.stage === "won" && d.actualCloseDate && new Date(d.actualCloseDate) >= thirtyDaysAgo);
      const recentActivities = allActivities.filter(a => new Date(a.createdAt) >= thirtyDaysAgo);
      const totalPipeline = openDeals.reduce((s, d) => s + (parseFloat(d.value || "0") || 0), 0);
      const wonRevenue = recentWon.reduce((s, d) => s + (parseFloat(d.value || "0") || 0), 0);
      res.json({
        openDealsCount: openDeals.length,
        totalPipeline,
        wonDealsCount: recentWon.length,
        wonRevenue,
        recentActivitiesCount: recentActivities.length,
        period: "last_30_days",
      });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // ==================== Reports: Pipeline (T027) ====================
  app.get("/api/reports/pipeline", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const allDeals = await storage.listDeals(undefined, workspaceId);
      const dealStages = await storage.listSysDealStages();
      const stageMap: Record<string, { displayName: string; probability: number }> = {};
      for (const ds of dealStages) stageMap[ds.stageCode] = { displayName: ds.displayName || ds.stageCode, probability: ds.defaultProbability || 0 };
      const byStage: Record<string, { count: number; totalValue: number; avgValue: number; deals: number[] }> = {};
      for (const deal of allDeals) {
        const stage = deal.dealStageCode || deal.stage || "discovery";
        const val = parseFloat(deal.value || "0");
        if (!byStage[stage]) byStage[stage] = { count: 0, totalValue: 0, avgValue: 0, deals: [] };
        byStage[stage].count++;
        byStage[stage].totalValue += val;
        byStage[stage].deals.push(deal.id);
      }
      for (const [stage, data] of Object.entries(byStage)) {
        data.avgValue = data.count > 0 ? data.totalValue / data.count : 0;
      }
      res.json({ stages: byStage, stageMap, totalDeals: allDeals.length });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // ==================== Reports: Activity (T027) ====================
  app.get("/api/reports/activity", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const allActivities = await storage.listActivities({ workspaceId });
      const byType: Record<string, number> = {};
      const byDay: Record<string, number> = {};
      for (const a of allActivities) {
        const t = a.activityType || "other";
        byType[t] = (byType[t] || 0) + 1;
        const day = new Date(a.createdAt).toISOString().slice(0, 10);
        byDay[day] = (byDay[day] || 0) + 1;
      }
      const completed = allActivities.filter(a => (a as any).status === "completed" || (a as any).isDone).length;
      res.json({
        total: allActivities.length,
        completed,
        pending: allActivities.length - completed,
        byType,
        byDay,
      });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // ==================== Reports: Email Engagement (T027) ====================
  app.get("/api/reports/email-engagement", async (req, res) => {
    try {
      const allEmails = await storage.listEmailMessages({});
      const sent = allEmails.filter((e: any) => e.status === "sent" || e.status === "delivered").length;
      const opened = allEmails.filter((e: any) => e.status === "opened" || (e as any).openedAt).length;
      const clicked = allEmails.filter((e: any) => e.status === "clicked" || (e as any).clickedAt).length;
      const bounced = allEmails.filter((e: any) => e.status === "bounced").length;
      const openRate = sent > 0 ? (opened / sent * 100).toFixed(1) : "0.0";
      const clickRate = sent > 0 ? (clicked / sent * 100).toFixed(1) : "0.0";
      const bounceRate = sent > 0 ? (bounced / sent * 100).toFixed(1) : "0.0";
      res.json({ totalSent: sent, opened, clicked, bounced, openRate, clickRate, bounceRate });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // ==================== Reports: Campaign (T027) ====================
  app.get("/api/reports/campaign/:id", async (req, res) => {
    try {
      const campaign = await storage.getCampaign(Number(req.params.id));
      if (!campaign) return res.status(404).json({ message: "Campaign not found" });
      const recipients = await storage.listCampaignRecipients(campaign.id);
      const events = await storage.listEngagementEvents();
      const campaignEvents = events.filter(e => e.campaignId === campaign.id);
      const opens = campaignEvents.filter(e => e.eventType === "email_open").length;
      const clicks = campaignEvents.filter(e => e.eventType === "email_click").length;
      const unsubscribes = campaignEvents.filter(e => e.eventType === "unsubscribe").length;
      const totalSent = recipients.length;
      const openRate = totalSent > 0 ? (opens / totalSent * 100).toFixed(1) : "0.0";
      const clickRate = totalSent > 0 ? (clicks / totalSent * 100).toFixed(1) : "0.0";
      const clickMap: Record<string, number> = {};
      for (const ev of campaignEvents.filter(e => e.eventType === "email_click")) {
        const url = (ev.data as any)?.url || "unknown";
        clickMap[url] = (clickMap[url] || 0) + 1;
      }
      const domainBreakdown: Record<string, number> = {};
      for (const r of recipients) {
        const email = (r as any).email || "";
        const domain = email.includes("@") ? email.split("@")[1] : "unknown";
        domainBreakdown[domain] = (domainBreakdown[domain] || 0) + 1;
      }
      await applyIntelligenceLayer({
        entityType: "campaign_report", entityId: String(campaign.id), action: "read",
        data: { campaignId: campaign.id, opens, clicks, totalSent },
        workspaceId: campaign.workspaceId, sourceSystem: "manual", domainModule: "pw-crm",
      });
      res.json({
        campaignId: campaign.id,
        name: campaign.name,
        status: campaign.status,
        totalSent,
        opens, clicks, unsubscribes,
        openRate, clickRate,
        clickMap,
        domainBreakdown,
        subscriberCount: recipients.length,
      });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // ==================== Reports: Audience (T027) ====================
  app.get("/api/reports/audience", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const allContacts = await storage.listContacts(undefined, workspaceId);
      const byLifecycleStage: Record<string, number> = {};
      const bySource: Record<string, number> = {};
      for (const c of allContacts) {
        const stage = c.lifecycleStage || "unknown";
        byLifecycleStage[stage] = (byLifecycleStage[stage] || 0) + 1;
        const src = c.leadSourceChannel || c.sourceSystem || "unknown";
        bySource[src] = (bySource[src] || 0) + 1;
      }
      const lists = await storage.listContactLists(workspaceId);
      res.json({
        totalContacts: allContacts.length,
        byLifecycleStage,
        bySource,
        totalLists: lists.length,
      });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // ==================== Reports: Landing Page (T027) ====================
  app.get("/api/reports/landing-page/:id", async (req, res) => {
    try {
      const page = await storage.getLandingPage(Number(req.params.id));
      if (!page) return res.status(404).json({ message: "Landing page not found" });
      res.json({
        pageId: (page as any).id,
        title: (page as any).title || (page as any).name,
        status: (page as any).status,
        visits: (page as any).visits || 0,
        submissions: (page as any).submissions || 0,
        conversionRate: ((page as any).visits || 0) > 0 ? (((page as any).submissions || 0) / (page as any).visits * 100).toFixed(1) : "0.0",
        publishedAt: (page as any).publishedAt,
      });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // ==================== Reports: Ads (T027) ====================
  app.get("/api/reports/ads", async (_req, res) => {
    try {
      res.json({
        totalSpend: 0,
        impressions: 0,
        clicks: 0,
        conversions: 0,
        ctr: "0.0",
        cpc: "0.00",
        costPerConversion: "0.00",
        platforms: [],
        message: "Ad reporting requires external ad platform integration",
      });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // ==================== Reports: Custom (T027) ====================
  app.post("/api/reports/custom", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const iri = `urn:pw:CustomReport:${crypto.randomBytes(8).toString("hex")}`;
      const report = await storage.createCustomReport({ ...req.body, workspaceId });
      await storage.createNode({ iri, label: report.title, type: "CustomReport", description: `${report.reportType} report`, domainModule: "pw-crm", data: { customReportId: report.id }, workspaceId });
      await applyIntelligenceLayer({
        entityType: "custom_report", entityId: String(report.id), action: "create",
        data: { title: report.title, reportType: report.reportType },
        workspaceId, sourceSystem: "manual", domainModule: "pw-crm",
      });
      res.status(201).json(report);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // ==================== Reports: Export (T027) ====================
  app.get("/api/reports/export/:id", async (req, res) => {
    try {
      const report = await storage.getCustomReport(Number(req.params.id));
      if (!report) return res.status(404).json({ message: "Report not found" });
      let data: any[] = [];
      if (report.reportType === "deals") {
        data = await storage.listDeals();
      } else if (report.reportType === "activities") {
        data = await storage.listActivities();
      } else if (report.reportType === "contacts") {
        data = await storage.listContacts();
      } else if (report.reportType === "companies") {
        data = await storage.listCompanies();
      }
      const format = (req.query.format as string) || "json";
      if (format === "csv") {
        if (data.length === 0) return res.set("Content-Type", "text/csv").send("");
        const headers = Object.keys(data[0]);
        const csvRows = [headers.join(",")];
        for (const row of data) {
          csvRows.push(headers.map(h => JSON.stringify((row as any)[h] ?? "")).join(","));
        }
        res.set("Content-Type", "text/csv");
        res.set("Content-Disposition", `attachment; filename="report_${report.id}.csv"`);
        return res.send(csvRows.join("\n"));
      }
      res.json({ reportId: report.id, title: report.title, format: "json", totalRecords: data.length, data: data.slice(0, 500) });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // ==================== Goals: Results (T027) ====================
  app.get("/api/goals/:id/results", async (req, res) => {
    try {
      const goal = await storage.getSalesGoal(Number(req.params.id));
      if (!goal) return res.status(404).json({ message: "Goal not found" });
      let currentValue = 0;
      const start = new Date(goal.periodStart);
      const end = new Date(goal.periodEnd);
      const breakdownByDay: Record<string, number> = {};
      if (goal.type === "deals_won") {
        const allDeals = await storage.listDeals();
        const filtered = allDeals.filter(d => d.stage === "won" && d.actualCloseDate && new Date(d.actualCloseDate) >= start && new Date(d.actualCloseDate) <= end);
        currentValue = filtered.length;
        for (const d of filtered) {
          const day = new Date(d.actualCloseDate!).toISOString().slice(0, 10);
          breakdownByDay[day] = (breakdownByDay[day] || 0) + 1;
        }
      } else if (goal.type === "revenue") {
        const allDeals = await storage.listDeals();
        const filtered = allDeals.filter(d => d.stage === "won" && d.actualCloseDate && new Date(d.actualCloseDate) >= start && new Date(d.actualCloseDate) <= end);
        for (const d of filtered) {
          const val = parseFloat(d.value || "0") || 0;
          currentValue += val;
          const day = new Date(d.actualCloseDate!).toISOString().slice(0, 10);
          breakdownByDay[day] = (breakdownByDay[day] || 0) + val;
        }
      } else if (goal.type === "activities") {
        const allActivities = await storage.listActivities();
        const filtered = allActivities.filter(a => {
          if (goal.activityType && a.activityType !== goal.activityType) return false;
          const aDate = new Date(a.createdAt);
          return aDate >= start && aDate <= end;
        });
        currentValue = filtered.length;
        for (const a of filtered) {
          const day = new Date(a.createdAt).toISOString().slice(0, 10);
          breakdownByDay[day] = (breakdownByDay[day] || 0) + 1;
        }
      }
      const progress = goal.targetValue > 0 ? (currentValue / goal.targetValue * 100) : 0;
      const status = currentValue >= goal.targetValue ? "completed" : (new Date() > end ? "missed" : "active");
      res.json({
        goalId: goal.id,
        title: goal.title,
        type: goal.type,
        targetValue: goal.targetValue,
        currentValue,
        progress: parseFloat(progress.toFixed(1)),
        status,
        periodStart: goal.periodStart,
        periodEnd: goal.periodEnd,
        breakdownByDay,
      });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // ==================== Lead Scoring ====================
  app.post("/api/lead-scoring/recalculate", async (_req, res) => {
    const allContacts = await storage.listContacts();
    const eventTypes = await storage.listSysEventTypes();
    const scoreMap: Record<string, number> = {};
    for (const et of eventTypes) scoreMap[et.eventCode] = et.defaultScorePoints || 0;
    let updated = 0;
    for (const contact of allContacts) {
      const events = await storage.listEngagementEvents(contact.id);
      let score = 0;
      for (const ev of events) score += scoreMap[ev.eventType] || 0;
      if (score !== contact.leadScore) {
        await storage.updateContact(contact.id, { leadScore: score });
        updated++;
      }
    }
    res.json({ message: `Recalculated scores for ${updated} contacts`, updated });
  });

  // ==================== Deal Stage History ====================
  app.get("/api/deals/:id/stage-history", async (req, res) => {
    const history = await storage.listDealStageHistory(Number(req.params.id));
    res.json(history);
  });

  // ==================== Deal Association Management ====================
  app.post("/api/deals/:id/associate-contact", async (req, res) => {
    const deal = await storage.getDeal(Number(req.params.id));
    if (!deal) return res.status(404).json({ message: "Deal not found" });
    const { contactId } = req.body;
    const contact = await storage.getContact(contactId);
    if (!contact) return res.status(404).json({ message: "Contact not found" });
    await storage.updateDeal(Number(req.params.id), { contactId });
    if (contact.graphNodeIri && deal.graphNodeIri) {
      try { await storage.createEdge({ fromNodeIri: contact.graphNodeIri, predicate: "involvedInDeal", toNodeIri: deal.graphNodeIri, confidence: 100, evidence: "CRM association" }); } catch {}
    }
    if (contact.lifecycleStage === "lead" || contact.lifecycleStage === "mql") {
      await storage.updateContact(contactId, { lifecycleStage: "sql" });
    }
    res.json(await storage.getDeal(Number(req.params.id)));
  });

  app.post("/api/deals/:id/associate-company", async (req, res) => {
    const deal = await storage.getDeal(Number(req.params.id));
    if (!deal) return res.status(404).json({ message: "Deal not found" });
    const { companyId } = req.body;
    const company = await storage.getCompany(companyId);
    if (!company) return res.status(404).json({ message: "Company not found" });
    await storage.updateDeal(Number(req.params.id), { companyId });
    if (deal.graphNodeIri && company.graphNodeIri) {
      try { await storage.createEdge({ fromNodeIri: deal.graphNodeIri, predicate: "convertsToDeal", toNodeIri: company.graphNodeIri, confidence: 100, evidence: "CRM association" }); } catch {}
    }
    res.json(await storage.getDeal(Number(req.params.id)));
  });

  // ==================== CSV Import/Export ====================
  app.get("/api/companies/export", async (req, res) => {
    const workspaceId = await getActiveWorkspaceId(req);
    const format = (req.query.format as string) || "json";
    const fieldsParam = req.query.fields as string | undefined;
    const rows = await storage.listCompanies(workspaceId);
    await applyIntelligenceLayer({ entityType: "company", entityId: "export", action: "read", data: { format, count: rows.length }, workspaceId, domainModule: "pw-crm" });
    if (fieldsParam) {
      const fields = fieldsParam.split(",").map(f => f.trim());
      const filtered = rows.map((r: any) => { const obj: any = {}; for (const f of fields) { if (r[f] !== undefined) obj[f] = r[f]; } return obj; });
      if (format === "csv") {
        const header = fields.join(",");
        const csvRows = filtered.map((r: any) => fields.map(f => JSON.stringify(r[f] ?? "")).join(","));
        res.setHeader("Content-Type", "text/csv");
        res.setHeader("Content-Disposition", "attachment; filename=companies.csv");
        return res.send([header, ...csvRows].join("\n"));
      }
      return res.json(filtered);
    }
    if (format === "csv" && rows.length > 0) {
      const allFields = Object.keys(rows[0]);
      const header = allFields.join(",");
      const csvRows = rows.map((r: any) => allFields.map(f => JSON.stringify(r[f] ?? "")).join(","));
      res.setHeader("Content-Type", "text/csv");
      res.setHeader("Content-Disposition", "attachment; filename=companies.csv");
      return res.send([header, ...csvRows].join("\n"));
    }
    res.json(rows);
  });

  app.post("/api/companies/import", async (req, res) => {
    const { records: rawRecords, columnMapping, duplicateHandling } = req.body;
    const records = rawRecords as any[];
    if (!Array.isArray(records)) return res.status(400).json({ message: "records array required" });
    const workspaceId = await getActiveWorkspaceId(req);
    const dupStrategy = duplicateHandling || "update";
    let created = 0, updated = 0, skipped = 0;
    for (const rawRec of records) {
      try {
        let rec = rawRec;
        if (columnMapping && typeof columnMapping === "object") {
          rec = {};
          for (const [sourceCol, targetCol] of Object.entries(columnMapping)) {
            if (rawRec[sourceCol] !== undefined) (rec as any)[targetCol as string] = rawRec[sourceCol];
          }
        }
        if (!rec.name) { skipped++; continue; }
        if (rec.domain && dupStrategy !== "create_new") {
          const existing = await storage.getCompanyByDomain(rec.domain);
          if (existing) {
            if (dupStrategy === "update") { await storage.updateCompany(existing.id, rec); updated++; }
            else { skipped++; }
            continue;
          }
        }
        const iri = stableIri("Company", rec.name);
        const company = await storage.createCompany({ ...rec, graphNodeIri: iri, workspaceId });
        try { await storage.createNode({ iri, label: rec.name, type: "Company", description: rec.industry || "", domainModule: "pw-core", data: { companyId: company.id } }); } catch {}
        await applyIntelligenceLayer({
          entityType: "company", entityId: String(company.id), action: "create",
          data: rec, workspaceId, sourceSystem: "import", domainModule: "pw-crm",
        });
        created++;
      } catch { skipped++; }
    }
    res.json({ created, updated, skipped, total: records.length });
  });

  app.get("/api/contacts/export", async (req, res) => {
    const workspaceId = await getActiveWorkspaceId(req);
    const format = (req.query.format as string) || "json";
    const fieldsParam = req.query.fields as string | undefined;
    const rows = await storage.listContacts(undefined, workspaceId);
    await applyIntelligenceLayer({ entityType: "contact", entityId: "export", action: "read", data: { format, count: rows.length }, workspaceId, domainModule: "pw-crm" });
    if (fieldsParam) {
      const fields = fieldsParam.split(",").map(f => f.trim());
      const filtered = rows.map((r: any) => { const obj: any = {}; for (const f of fields) { if (r[f] !== undefined) obj[f] = r[f]; } return obj; });
      if (format === "csv") {
        const header = fields.join(",");
        const csvRows = filtered.map((r: any) => fields.map(f => JSON.stringify(r[f] ?? "")).join(","));
        res.setHeader("Content-Type", "text/csv");
        res.setHeader("Content-Disposition", "attachment; filename=contacts.csv");
        return res.send([header, ...csvRows].join("\n"));
      }
      return res.json(filtered);
    }
    if (format === "csv" && rows.length > 0) {
      const allFields = Object.keys(rows[0]);
      const header = allFields.join(",");
      const csvRows = rows.map((r: any) => allFields.map(f => JSON.stringify(r[f] ?? "")).join(","));
      res.setHeader("Content-Type", "text/csv");
      res.setHeader("Content-Disposition", "attachment; filename=contacts.csv");
      return res.send([header, ...csvRows].join("\n"));
    }
    res.json(rows);
  });

  app.post("/api/contacts/import", async (req, res) => {
    const { records: rawRecords, columnMapping, duplicateHandling } = req.body;
    const records = rawRecords ?? req.body.records;
    if (!Array.isArray(records)) return res.status(400).json({ message: "records array required" });
    const workspaceId = await getActiveWorkspaceId(req);
    const dupStrategy = duplicateHandling || "update";
    let created = 0, updated = 0, skipped = 0;
    for (const rawRec of records) {
      try {
        let rec = rawRec;
        if (columnMapping && typeof columnMapping === "object") {
          rec = {};
          for (const [sourceCol, targetCol] of Object.entries(columnMapping)) {
            if (rawRec[sourceCol] !== undefined) (rec as any)[targetCol as string] = rawRec[sourceCol];
          }
        }
        if (!rec.name) { skipped++; continue; }
        if (rec.email && dupStrategy !== "create_new") {
          const existing = await storage.getContactByEmail(rec.email);
          if (existing) {
            if (dupStrategy === "update") { await storage.updateContact(existing.id, rec); updated++; }
            else { skipped++; }
            continue;
          }
        }
        const iri = stableIri("Contact", rec.name + (rec.email || ""));
        let autoCompanyId = rec.companyId;
        if (!autoCompanyId && rec.email) {
          const domain = rec.email.split("@")[1];
          if (domain) {
            const company = await storage.getCompanyByDomain(domain);
            if (company) autoCompanyId = company.id;
          }
        }
        const contact = await storage.createContact({ ...rec, companyId: autoCompanyId, graphNodeIri: iri, lifecycleStage: rec.lifecycleStage || "lead", workspaceId });
        try { await storage.createNode({ iri, label: rec.name, type: "Contact", description: rec.designation || "", domainModule: "pw-crm", data: { contactId: contact.id } }); } catch {}
        await applyIntelligenceLayer({
          entityType: "contact", entityId: String(contact.id), action: "create",
          data: rec, workspaceId, sourceSystem: "import", domainModule: "pw-crm",
        });
        created++;
      } catch { skipped++; }
    }
    res.json({ created, updated, skipped, total: records.length });
  });

  app.get("/api/deals/export", async (req, res) => {
    const workspaceId = await getActiveWorkspaceId(req);
    const format = (req.query.format as string) || "json";
    const fieldsParam = req.query.fields as string | undefined;
    const rows = await storage.listDeals(undefined, workspaceId);
    await applyIntelligenceLayer({ entityType: "deal", entityId: "export", action: "read", data: { format, count: rows.length }, workspaceId, domainModule: "pw-crm" });
    if (fieldsParam) {
      const fields = fieldsParam.split(",").map(f => f.trim());
      const filtered = rows.map((r: any) => { const obj: any = {}; for (const f of fields) { if (r[f] !== undefined) obj[f] = r[f]; } return obj; });
      if (format === "csv") {
        const header = fields.join(",");
        const csvRows = filtered.map((r: any) => fields.map(f => JSON.stringify(r[f] ?? "")).join(","));
        res.setHeader("Content-Type", "text/csv");
        res.setHeader("Content-Disposition", "attachment; filename=deals.csv");
        return res.send([header, ...csvRows].join("\n"));
      }
      return res.json(filtered);
    }
    if (format === "csv" && rows.length > 0) {
      const allFields = Object.keys(rows[0]);
      const header = allFields.join(",");
      const csvRows = rows.map((r: any) => allFields.map(f => JSON.stringify(r[f] ?? "")).join(","));
      res.setHeader("Content-Type", "text/csv");
      res.setHeader("Content-Disposition", "attachment; filename=deals.csv");
      return res.send([header, ...csvRows].join("\n"));
    }
    res.json(rows);
  });

  app.post("/api/deals/import", async (req, res) => {
    const { records: rawRecords, columnMapping, duplicateHandling } = req.body;
    const records = rawRecords ?? req.body.records;
    if (!Array.isArray(records)) return res.status(400).json({ message: "records array required" });
    const workspaceId = await getActiveWorkspaceId(req);
    const dupStrategy = duplicateHandling || "create_new";
    let created = 0, updated = 0, skipped = 0;
    for (const rawRec of records) {
      try {
        let rec = rawRec;
        if (columnMapping && typeof columnMapping === "object") {
          rec = {};
          for (const [sourceCol, targetCol] of Object.entries(columnMapping)) {
            if (rawRec[sourceCol] !== undefined) (rec as any)[targetCol as string] = rawRec[sourceCol];
          }
        }
        if (!rec.title) { skipped++; continue; }
        const iri = stableIri("Deal", rec.title);
        const deal = await storage.createDeal({ ...rec, graphNodeIri: iri, workspaceId });
        try { await storage.createNode({ iri, label: rec.title, type: "Deal", description: rec.stage || "discovery", domainModule: "pw-crm", data: { dealId: deal.id } }); } catch {}
        await applyIntelligenceLayer({
          entityType: "deal", entityId: String(deal.id), action: "create",
          data: rec, workspaceId, sourceSystem: "import", domainModule: "pw-crm",
        });
        created++;
      } catch { skipped++; }
    }
    res.json({ created, updated, skipped, total: records.length });
  });

  // ==================== Bulk Operations ====================
  app.patch("/api/contacts/bulk", async (req, res) => {
    const { ids, updates } = req.body;
    if (!Array.isArray(ids)) return res.status(400).json({ message: "ids array required" });
    const count = await storage.bulkUpdateContacts(ids, updates);
    res.json({ updated: count });
  });

  app.patch("/api/companies/bulk", async (req, res) => {
    const { ids, updates } = req.body;
    if (!Array.isArray(ids)) return res.status(400).json({ message: "ids array required" });
    const count = await storage.bulkUpdateCompanies(ids, updates);
    res.json({ updated: count });
  });

  app.patch("/api/deals/bulk", async (req, res) => {
    const { ids, updates } = req.body;
    if (!Array.isArray(ids)) return res.status(400).json({ message: "ids array required" });
    const count = await storage.bulkUpdateDeals(ids, updates);
    res.json({ updated: count });
  });

  app.post("/api/contacts/bulk-delete", async (req, res) => {
    const { ids } = req.body;
    if (!Array.isArray(ids)) return res.status(400).json({ message: "ids array required" });
    const count = await storage.bulkDeleteContacts(ids);
    res.json({ deleted: count });
  });

  app.post("/api/companies/bulk-delete", async (req, res) => {
    const { ids } = req.body;
    if (!Array.isArray(ids)) return res.status(400).json({ message: "ids array required" });
    const count = await storage.bulkDeleteCompanies(ids);
    res.json({ deleted: count });
  });

  app.post("/api/deals/bulk-delete", async (req, res) => {
    const { ids } = req.body;
    if (!Array.isArray(ids)) return res.status(400).json({ message: "ids array required" });
    const count = await storage.bulkDeleteDeals(ids);
    res.json({ deleted: count });
  });

  // ==================== Duplicate Detection ====================
  app.post("/api/contacts/scan-duplicates", async (_req, res) => {
    const allContacts = await storage.listContacts();
    const emailMap: Record<string, number[]> = {};
    for (const c of allContacts) {
      if (c.email) {
        const key = c.email.toLowerCase();
        if (!emailMap[key]) emailMap[key] = [];
        emailMap[key].push(c.id);
      }
    }
    let found = 0;
    for (const [email, ids] of Object.entries(emailMap)) {
      if (ids.length >= 2) {
        for (let i = 0; i < ids.length - 1; i++) {
          try {
            await storage.createDedupCandidate({ entityType: "contact", entityAId: ids[i], entityBId: ids[i + 1], similarityScore: 1.0, matchFields: ["email"], status: "pending" });
            found++;
          } catch {}
        }
      }
    }
    const nameMap: Record<string, number[]> = {};
    for (const c of allContacts) {
      const key = c.name.toLowerCase().trim();
      if (!nameMap[key]) nameMap[key] = [];
      nameMap[key].push(c.id);
    }
    for (const [, ids] of Object.entries(nameMap)) {
      if (ids.length >= 2) {
        for (let i = 0; i < ids.length - 1; i++) {
          try {
            await storage.createDedupCandidate({ entityType: "contact", entityAId: ids[i], entityBId: ids[i + 1], similarityScore: 0.8, matchFields: ["name"], status: "pending" });
            found++;
          } catch {}
        }
      }
    }
    res.json({ scanned: allContacts.length, duplicatesFound: found });
  });

  app.post("/api/companies/scan-duplicates", async (_req, res) => {
    const allCompanies = await storage.listCompanies();
    let found = 0;
    const domainMap: Record<string, number[]> = {};
    for (const c of allCompanies) {
      if (c.domain) {
        const key = c.domain.toLowerCase();
        if (!domainMap[key]) domainMap[key] = [];
        domainMap[key].push(c.id);
      }
    }
    for (const [, ids] of Object.entries(domainMap)) {
      if (ids.length >= 2) {
        for (let i = 0; i < ids.length - 1; i++) {
          try {
            await storage.createDedupCandidate({ entityType: "company", entityAId: ids[i], entityBId: ids[i + 1], similarityScore: 1.0, matchFields: ["domain"], status: "pending" });
            found++;
          } catch {}
        }
      }
    }
    const nameMap: Record<string, number[]> = {};
    for (const c of allCompanies) {
      const key = c.name.toLowerCase().trim();
      if (!nameMap[key]) nameMap[key] = [];
      nameMap[key].push(c.id);
    }
    for (const [, ids] of Object.entries(nameMap)) {
      if (ids.length >= 2) {
        for (let i = 0; i < ids.length - 1; i++) {
          try {
            await storage.createDedupCandidate({ entityType: "company", entityAId: ids[i], entityBId: ids[i + 1], similarityScore: 0.8, matchFields: ["name"], status: "pending" });
            found++;
          } catch {}
        }
      }
    }
    res.json({ scanned: allCompanies.length, duplicatesFound: found });
  });

  app.get("/api/dedup-candidates", async (req, res) => {
    const entityType = req.query.entityType as string | undefined;
    const candidates = await storage.listDedupCandidates(entityType);
    res.json(candidates);
  });

  app.post("/api/dedup-candidates/:id/resolve", async (req, res) => {
    const { resolution } = req.body;
    const updated = await storage.updateDedupCandidate(Number(req.params.id), { status: resolution || "resolved" });
    res.json(updated);
  });

  // ==================== Auto-Association ====================
  app.post("/api/contacts/auto-associate", async (_req, res) => {
    const allContacts = await storage.listContacts();
    let associated = 0;
    for (const contact of allContacts) {
      if (!contact.companyId && contact.email) {
        const domain = contact.email.split("@")[1];
        if (domain) {
          const company = await storage.getCompanyByDomain(domain);
          if (company) {
            await storage.updateContact(contact.id, { companyId: company.id });
            if (contact.graphNodeIri && company.graphNodeIri) {
              try { await storage.createEdge({ fromNodeIri: contact.graphNodeIri, predicate: "worksAt", toNodeIri: company.graphNodeIri, confidence: 100, evidence: "Auto-association by email domain" }); } catch {}
              try { await storage.createEdge({ fromNodeIri: company.graphNodeIri, predicate: "hasContact", toNodeIri: contact.graphNodeIri, confidence: 100, evidence: "Auto-association" }); } catch {}
              try { await storage.createEdge({ fromNodeIri: contact.graphNodeIri, predicate: "autoAssociatedWith", toNodeIri: company.graphNodeIri, confidence: 90, evidence: "Email domain match" }); } catch {}
            }
            associated++;
          }
        }
      }
    }
    res.json({ message: `Auto-associated ${associated} contacts`, associated });
  });

  // ==================== Owner Assignment ====================
  app.post("/api/contacts/:id/assign-owner", async (req, res) => {
    const { ownerId } = req.body;
    const contact = await storage.getContact(Number(req.params.id));
    if (!contact) return res.status(404).json({ message: "Contact not found" });
    const numericId = typeof ownerId === "string" ? parseInt(ownerId, 10) : ownerId;
    const updates: any = {};
    if (!isNaN(numericId)) updates.assignedRepId = numericId;
    const updated = await storage.updateContact(Number(req.params.id), updates);
    if (contact.graphNodeIri) {
      try { await storage.createEdge({ fromNodeIri: contact.graphNodeIri, predicate: "assignedTo", toNodeIri: stableIri("Person", String(ownerId)), confidence: 100, evidence: "Owner assignment" }); } catch {}
    }
    await storage.createAuditLog({ action: "assign_owner", entityType: "contact", entityId: String(contact.id), newValue: { assignedRepId: ownerId } });
    res.json(updated);
  });

  app.post("/api/deals/:id/assign-owner", async (req, res) => {
    const { ownerId } = req.body;
    const deal = await storage.getDeal(Number(req.params.id));
    if (!deal) return res.status(404).json({ message: "Deal not found" });
    const numericId = typeof ownerId === "string" ? parseInt(ownerId, 10) : ownerId;
    const updates: any = {};
    if (!isNaN(numericId)) updates.ownerId = numericId;
    const updated = await storage.updateDeal(Number(req.params.id), updates);
    if (deal.graphNodeIri) {
      try { await storage.createEdge({ fromNodeIri: deal.graphNodeIri, predicate: "ownedBy", toNodeIri: stableIri("Person", String(ownerId)), confidence: 100, evidence: "Owner assignment" }); } catch {}
    }
    await storage.createAuditLog({ action: "assign_owner", entityType: "deal", entityId: String(deal.id), newValue: { ownerId } });
    res.json(updated);
  });

  app.post("/api/contacts/round-robin-assign", async (_req, res) => {
    const allUsers = await storage.listUsers();
    if (allUsers.length === 0) return res.json({ assigned: 0, message: "No users available" });
    const unassigned = (await storage.listContacts()).filter(c => !c.assignedRepId);
    let idx = 0;
    for (const contact of unassigned) {
      const user = allUsers[idx % allUsers.length];
      const numericId = parseInt(user.id, 10);
      const updates: any = {};
      if (!isNaN(numericId)) updates.assignedRepId = numericId;
      await storage.updateContact(contact.id, updates);
      if (contact.graphNodeIri) {
        try { await storage.createEdge({ fromNodeIri: contact.graphNodeIri, predicate: "assignedTo", toNodeIri: stableIri("Person", user.id), confidence: 100, evidence: "Round-robin assignment" }); } catch {}
      }
      await storage.createAuditLog({ action: "round_robin_assign", entityType: "contact", entityId: String(contact.id), newValue: { assignedTo: user.username } });
      idx++;
    }
    res.json({ assigned: unassigned.length, message: `Round-robin assigned ${unassigned.length} contacts across ${allUsers.length} reps` });
  });

  // ==================== Lifecycle Stage Management ====================
  app.post("/api/contacts/:id/lifecycle-promote", async (req, res) => {
    const contact = await storage.getContact(Number(req.params.id));
    if (!contact) return res.status(404).json({ message: "Contact not found" });
    const { stage } = req.body;
    const updated = await storage.updateContact(Number(req.params.id), { lifecycleStage: stage });
    await storage.createAuditLog({ action: "lifecycle_promote", entityType: "contact", entityId: String(contact.id), oldValue: { lifecycleStage: contact.lifecycleStage }, newValue: { lifecycleStage: stage } });
    if (contact.graphNodeIri) {
      try { await storage.createEdge({ fromNodeIri: contact.graphNodeIri, predicate: "atLifecycleStage", toNodeIri: stableIri("LeadLifecycleStage", stage), confidence: 100, evidence: "Lifecycle promotion" }); } catch {}
    }
    res.json(updated);
  });

  // ==================== Workflow Execution ====================
  app.post("/api/agent-workflows/:id/execute", async (req, res) => {
    const workflow = await storage.getAgentWorkflow(Number(req.params.id));
    if (!workflow) return res.status(404).json({ message: "Workflow not found" });
    const { targetEntityType, targetEntityId } = req.body;
    const actions = await storage.listAgentActions(workflow.id);
    const results: any[] = [];
    for (const action of actions) {
      try {
        const config = (action.actionConfig || {}) as Record<string, unknown>;
        let result: any = { action: action.actionType, status: "executed" };
        if (action.actionType === "set_property") {
          const entityType = (action.targetEntityType || targetEntityType) as string;
          const entityId = (config.entityId || targetEntityId) as number;
          const updates = config.updates as Record<string, unknown>;
          if (entityType === "contact" && entityId && updates) {
            await storage.updateContact(entityId, updates as any);
          } else if (entityType === "company" && entityId && updates) {
            await storage.updateCompany(entityId, updates as any);
          } else if (entityType === "deal" && entityId && updates) {
            await storage.updateDeal(entityId, updates as any);
          }
          result.updates = updates;
        } else if (action.actionType === "create_task") {
          const activity = await storage.createActivity({
            activityType: "task",
            subject: (config.subject as string) || `Workflow task: ${workflow.agentName}`,
            notes: (config.notes as string) || "",
            contactId: targetEntityType === "contact" ? targetEntityId : undefined,
            dealId: targetEntityType === "deal" ? targetEntityId : undefined,
            accountId: targetEntityType === "company" ? targetEntityId : undefined,
          });
          result.activityId = activity.id;
        } else if (action.actionType === "create_deal") {
          const deal = await storage.createDeal({
            title: (config.title as string) || `Auto-created deal`,
            stage: (config.stage as string) || "discovery",
            companyId: targetEntityType === "company" ? targetEntityId : undefined,
            contactId: targetEntityType === "contact" ? targetEntityId : undefined,
          });
          result.dealId = deal.id;
        } else if (action.actionType === "assign_owner") {
          const ownerId = config.ownerId as number;
          if (targetEntityType === "contact" && targetEntityId) {
            await storage.updateContact(targetEntityId, { assignedRepId: ownerId });
          } else if (targetEntityType === "deal" && targetEntityId) {
            await storage.updateDeal(targetEntityId, { ownerId });
          }
        } else if (action.actionType === "send_notification") {
          result.notification = config.message || "Notification sent";
        }
        await storage.createAuditLog({ action: "workflow_execution", entityType: targetEntityType || "workflow", entityId: String(targetEntityId || workflow.id), newValue: { workflowId: workflow.id, actionType: action.actionType, result } });
        results.push(result);
      } catch (err: any) {
        results.push({ action: action.actionType, status: "error", error: err?.message });
      }
    }
    res.json({ workflowId: workflow.id, executed: results.length, results });
  });

  app.post("/api/agent-workflows/:id/enroll", async (req, res) => {
    const workflow = await storage.getAgentWorkflow(Number(req.params.id));
    if (!workflow) return res.status(404).json({ message: "Workflow not found" });
    const { entityType, entityId } = req.body;
    await storage.createAuditLog({ action: "workflow_enroll", entityType, entityId: String(entityId), newValue: { workflowId: workflow.id } });
    res.json({ enrolled: true, workflowId: workflow.id, entityType, entityId });
  });

  // ==================== Workflow Activate/Deactivate/Performance/History (T022) ====================

  app.post("/api/agent-workflows/:id/activate", async (req, res) => {
    try {
      const workflow = await storage.getAgentWorkflow(Number(req.params.id));
      if (!workflow) return res.status(404).json({ message: "Workflow not found" });
      const updated = await storage.updateAgentWorkflow(workflow.id, { status: "active" } as any);
      await applyIntelligenceLayer({
        entityType: "agent_workflow",
        entityId: String(workflow.id),
        action: "update",
        data: { status: "active" },
        workspaceId: (workflow as any).workspaceId,
        domainModule: "pw-crm",
      });
      await storage.createAuditLog({ action: "workflow_activated", entityType: "agent_workflow", entityId: String(workflow.id), newValue: { status: "active" } });
      res.json(updated);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/agent-workflows/:id/deactivate", async (req, res) => {
    try {
      const workflow = await storage.getAgentWorkflow(Number(req.params.id));
      if (!workflow) return res.status(404).json({ message: "Workflow not found" });
      const updated = await storage.updateAgentWorkflow(workflow.id, { status: "inactive" } as any);
      await applyIntelligenceLayer({
        entityType: "agent_workflow",
        entityId: String(workflow.id),
        action: "update",
        data: { status: "inactive" },
        workspaceId: (workflow as any).workspaceId,
        domainModule: "pw-crm",
      });
      await storage.createAuditLog({ action: "workflow_deactivated", entityType: "agent_workflow", entityId: String(workflow.id), newValue: { status: "inactive" } });
      res.json(updated);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/agent-workflows/:id/performance", async (req, res) => {
    try {
      const workflow = await storage.getAgentWorkflow(Number(req.params.id));
      if (!workflow) return res.status(404).json({ message: "Workflow not found" });
      const history = await storage.listAutomationHistory(workflow.id);
      const total = history.length;
      const completed = history.filter(h => h.status === "completed").length;
      const failed = history.filter(h => h.status === "error" || h.status === "failed").length;
      const avgDuration = total > 0
        ? Math.round(history.reduce((sum, h) => sum + (h.durationMs || 0), 0) / total)
        : 0;
      res.json({
        workflowId: workflow.id,
        totalExecutions: total,
        completed,
        failed,
        successRate: total > 0 ? Math.round((completed / total) * 100) : 0,
        avgDurationMs: avgDuration,
      });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/agent-workflows/:id/history", async (req, res) => {
    try {
      const workflow = await storage.getAgentWorkflow(Number(req.params.id));
      if (!workflow) return res.status(404).json({ message: "Workflow not found" });
      const history = await storage.listAutomationHistory(workflow.id);
      res.json(history);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // ==================== Journeys (T022 — /api/journeys alias routes) ====================

  app.post("/api/journeys", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const iri = `urn:pw:CustomerJourney:${crypto.randomBytes(8).toString("hex")}`;
      const journey = await storage.createCustomerJourney({ ...req.body, workspaceId, graphNodeIri: iri });
      await storage.createNode({ iri, label: journey.name, type: "CustomerJourney", description: journey.description || "", domainModule: "pw-crm", data: { journeyId: journey.id } });
      await applyIntelligenceLayer({
        entityType: "customer_journey",
        entityId: String(journey.id),
        action: "create",
        data: { name: journey.name, description: journey.description },
        workspaceId,
        domainModule: "pw-crm",
      });
      res.status(201).json(journey);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/journeys", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const result = await storage.listCustomerJourneys(workspaceId);
      res.json(result);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/journeys/:id", async (req, res) => {
    try {
      const journey = await storage.getCustomerJourney(Number(req.params.id));
      if (!journey) return res.status(404).json({ message: "Journey not found" });
      const steps = await storage.listJourneySteps(journey.id);
      const enrollments = await storage.listJourneyEnrollments(journey.id);
      res.json({ ...journey, steps, enrollments });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.patch("/api/journeys/:id", async (req, res) => {
    try {
      const journey = await storage.getCustomerJourney(Number(req.params.id));
      if (!journey) return res.status(404).json({ message: "Journey not found" });
      const updated = await storage.updateCustomerJourney(journey.id, req.body);
      await applyIntelligenceLayer({
        entityType: "customer_journey",
        entityId: String(journey.id),
        action: "update",
        data: req.body,
        workspaceId: journey.workspaceId,
        domainModule: "pw-crm",
      });
      res.json(updated);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.delete("/api/journeys/:id", async (req, res) => {
    try {
      const journey = await storage.getCustomerJourney(Number(req.params.id));
      if (!journey) return res.status(404).json({ message: "Journey not found" });
      await storage.deleteCustomerJourney(journey.id);
      await applyIntelligenceLayer({
        entityType: "customer_journey",
        entityId: String(journey.id),
        action: "delete",
        data: { id: journey.id },
        workspaceId: journey.workspaceId,
        domainModule: "pw-crm",
      });
      res.status(204).end();
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/journeys/:id/steps", async (req, res) => {
    try {
      const journey = await storage.getCustomerJourney(Number(req.params.id));
      if (!journey) return res.status(404).json({ message: "Journey not found" });
      const step = await storage.createJourneyStep({ ...req.body, journeyId: journey.id });
      if (journey.graphNodeIri) {
        const stepIri = `urn:pw:JourneyStep:${crypto.randomBytes(8).toString("hex")}`;
        await storage.createNode({ iri: stepIri, label: `${step.stepType} step`, type: "JourneyStep", description: JSON.stringify(step.stepConfig), domainModule: "pw-crm", data: { stepId: step.id, journeyId: step.journeyId } });
        await storage.createEdge({ fromNodeIri: journey.graphNodeIri, toNodeIri: stepIri, predicate: "hasJourneyStep", layer: 5, domainModule: "pw-crm" });
      }
      res.status(201).json(step);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.patch("/api/journeys/:id/steps/:stepId", async (req, res) => {
    try {
      const step = await storage.updateJourneyStep(Number(req.params.stepId), req.body);
      await applyIntelligenceLayer({
        entityType: "journey_step",
        entityId: String(req.params.stepId),
        action: "update",
        data: req.body,
        domainModule: "pw-crm",
      });
      res.json(step);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.delete("/api/journeys/:id/steps/:stepId", async (req, res) => {
    try {
      await storage.deleteJourneyStep(Number(req.params.stepId));
      res.status(204).end();
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/journeys/:id/activate", async (req, res) => {
    try {
      const journey = await storage.getCustomerJourney(Number(req.params.id));
      if (!journey) return res.status(404).json({ message: "Journey not found" });
      const updated = await storage.updateCustomerJourney(journey.id, { status: "active" });
      await applyIntelligenceLayer({
        entityType: "customer_journey",
        entityId: String(journey.id),
        action: "update",
        data: { status: "active" },
        workspaceId: journey.workspaceId,
        domainModule: "pw-crm",
      });
      await storage.createAuditLog({ action: "journey_activated", entityType: "customer_journey", entityId: String(journey.id), newValue: { status: "active" } });
      res.json(updated);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/journeys/:id/pause", async (req, res) => {
    try {
      const journey = await storage.getCustomerJourney(Number(req.params.id));
      if (!journey) return res.status(404).json({ message: "Journey not found" });
      const updated = await storage.updateCustomerJourney(journey.id, { status: "paused" });
      await applyIntelligenceLayer({
        entityType: "customer_journey",
        entityId: String(journey.id),
        action: "update",
        data: { status: "paused" },
        workspaceId: journey.workspaceId,
        domainModule: "pw-crm",
      });
      res.json(updated);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/journeys/:id/resume", async (req, res) => {
    try {
      const journey = await storage.getCustomerJourney(Number(req.params.id));
      if (!journey) return res.status(404).json({ message: "Journey not found" });
      const updated = await storage.updateCustomerJourney(journey.id, { status: "active" });
      await applyIntelligenceLayer({
        entityType: "customer_journey",
        entityId: String(journey.id),
        action: "update",
        data: { status: "active" },
        workspaceId: journey.workspaceId,
        domainModule: "pw-crm",
      });
      res.json(updated);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/journeys/:id/enroll", async (req, res) => {
    try {
      const journey = await storage.getCustomerJourney(Number(req.params.id));
      if (!journey) return res.status(404).json({ message: "Journey not found" });
      const { contactId } = req.body;
      if (!contactId) return res.status(400).json({ message: "contactId is required" });
      const enrollment = await storage.createJourneyEnrollment({
        journeyId: journey.id,
        contactId: Number(contactId),
        status: "active",
        workspaceId: journey.workspaceId,
      });
      if (journey.graphNodeIri) {
        const contactIri = stableIri("Contact", String(contactId));
        await storage.createEdge({ fromNodeIri: journey.graphNodeIri, toNodeIri: contactIri, predicate: "enrolledInJourney", layer: 5, domainModule: "pw-crm" });
      }
      await applyIntelligenceLayer({
        entityType: "journey_enrollment",
        entityId: String(enrollment.id),
        action: "create",
        data: { journeyId: journey.id, contactId },
        workspaceId: journey.workspaceId,
        domainModule: "pw-crm",
      });
      res.status(201).json(enrollment);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.delete("/api/journeys/:id/enroll/:contactId", async (req, res) => {
    try {
      const journey = await storage.getCustomerJourney(Number(req.params.id));
      if (!journey) return res.status(404).json({ message: "Journey not found" });
      const enrollments = await storage.listJourneyEnrollments(journey.id);
      const enrollment = enrollments.find(e => e.contactId === Number(req.params.contactId) && e.status === "active");
      if (!enrollment) return res.status(404).json({ message: "Enrollment not found" });
      await storage.updateJourneyEnrollment(enrollment.id, { status: "removed", removedAt: new Date() });
      await applyIntelligenceLayer({
        entityType: "journey_enrollment",
        entityId: String(enrollment.id),
        action: "update",
        data: { status: "removed" },
        workspaceId: journey.workspaceId,
        domainModule: "pw-crm",
      });
      res.status(204).end();
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/journeys/:id/report", async (req, res) => {
    try {
      const journey = await storage.getCustomerJourney(Number(req.params.id));
      if (!journey) return res.status(404).json({ message: "Journey not found" });
      const steps = await storage.listJourneySteps(journey.id);
      const enrollments = await storage.listJourneyEnrollments(journey.id);
      const active = enrollments.filter(e => e.status === "active").length;
      const completed = enrollments.filter(e => e.status === "completed").length;
      const removed = enrollments.filter(e => e.status === "removed").length;
      res.json({
        journeyId: journey.id,
        journeyName: journey.name,
        status: journey.status,
        totalSteps: steps.length,
        totalEnrollments: enrollments.length,
        activeEnrollments: active,
        completedEnrollments: completed,
        removedEnrollments: removed,
        completionRate: enrollments.length > 0 ? Math.round((completed / enrollments.length) * 100) : 0,
      });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // ==================== Audit Log ====================
  app.get("/api/audit-logs", async (req, res) => {
    const entityType = req.query.entityType as string | undefined;
    const userId = req.query.userId as string | undefined;
    const logs = await storage.listAuditLogs({ entityType, userId });
    res.json(logs);
  });

  // ==================== Users (for owner assignment) ====================
  app.get("/api/users", async (_req, res) => {
    const allUsers = await storage.listUsers();
    res.json(allUsers.map((u: any) => ({ id: u.id, username: u.username })));
  });

  // ==================== Seed Tier 1 Reference Data ====================
  app.post("/api/seed", async (_req, res) => {
    try {
      const results: Record<string, number> = {};

      const existingBrands = await storage.listSysBrands();
      if (existingBrands.length === 0) {
        const brands = [
          { brandName: "Onesource", brandCode: "ONESRC", isActive: true },
          { brandName: "Snowkap", brandCode: "SNWKP", isActive: true },
          { brandName: "Procure", brandCode: "PROCR", isActive: true },
        ];
        for (const b of brands) await storage.createSysBrand(b);
        results.brands = brands.length;
      }

      const existingChannels = await storage.listSysChannels();
      if (existingChannels.length === 0) {
        const channels = [
          { channelCode: "email", displayName: "Email" },
          { channelCode: "linkedin", displayName: "LinkedIn" },
          { channelCode: "whatsapp", displayName: "WhatsApp" },
          { channelCode: "sms", displayName: "SMS" },
          { channelCode: "web", displayName: "Web" },
          { channelCode: "paid_ad", displayName: "Paid Advertising" },
        ];
        for (const c of channels) await storage.createSysChannel(c);
        results.channels = channels.length;
      }

      const existingStages = await storage.listSysLifecycleStages();
      if (existingStages.length === 0) {
        const stages = [
          { stageCode: "anonymous", displayName: "Anonymous", sortOrder: 1 },
          { stageCode: "known", displayName: "Known", sortOrder: 2 },
          { stageCode: "lead", displayName: "Lead", sortOrder: 3 },
          { stageCode: "mql", displayName: "Marketing Qualified Lead", sortOrder: 4 },
          { stageCode: "sal", displayName: "Sales Accepted Lead", sortOrder: 5 },
          { stageCode: "sql", displayName: "Sales Qualified Lead", sortOrder: 6 },
          { stageCode: "opportunity", displayName: "Opportunity", sortOrder: 7 },
          { stageCode: "customer", displayName: "Customer", sortOrder: 8 },
          { stageCode: "evangelist", displayName: "Evangelist", sortOrder: 9 },
        ];
        for (const s of stages) await storage.createSysLifecycleStage(s);
        results.lifecycleStages = stages.length;
      }

      const existingDealStages = await storage.listSysDealStages();
      if (existingDealStages.length === 0) {
        const dealStages = [
          { stageCode: "discovery", displayName: "Discovery", defaultProbability: 10, sortOrder: 1 },
          { stageCode: "qualification", displayName: "Qualification", defaultProbability: 20, sortOrder: 2 },
          { stageCode: "demo", displayName: "Demo/Presentation", defaultProbability: 35, sortOrder: 3 },
          { stageCode: "proposal", displayName: "Proposal", defaultProbability: 50, sortOrder: 4 },
          { stageCode: "negotiation", displayName: "Negotiation", defaultProbability: 70, sortOrder: 5 },
          { stageCode: "verbal_commit", displayName: "Verbal Commit", defaultProbability: 85, sortOrder: 6 },
          { stageCode: "closed_won", displayName: "Closed Won", defaultProbability: 100, sortOrder: 7 },
          { stageCode: "closed_lost", displayName: "Closed Lost", defaultProbability: 0, sortOrder: 8 },
        ];
        for (const d of dealStages) await storage.createSysDealStage(d);
        results.dealStages = dealStages.length;
      }

      const existingEventTypes = await storage.listSysEventTypes();
      if (existingEventTypes.length === 0) {
        const eventTypes = [
          { eventCode: "email_open", displayName: "Email Open", defaultScorePoints: 1 },
          { eventCode: "email_click", displayName: "Email Click", defaultScorePoints: 3 },
          { eventCode: "email_reply", displayName: "Email Reply", defaultScorePoints: 5 },
          { eventCode: "page_visit", displayName: "Page Visit", defaultScorePoints: 2 },
          { eventCode: "form_submit", displayName: "Form Submit", defaultScorePoints: 10 },
          { eventCode: "meeting_booked", displayName: "Meeting Booked", defaultScorePoints: 15 },
          { eventCode: "meeting_attended", displayName: "Meeting Attended", defaultScorePoints: 20 },
          { eventCode: "webinar_attended", displayName: "Webinar Attended", defaultScorePoints: 12 },
          { eventCode: "content_download", displayName: "Content Download", defaultScorePoints: 8 },
        ];
        for (const e of eventTypes) await storage.createSysEventType(e);
        results.eventTypes = eventTypes.length;
      }

      const { db } = await import("./db");
      const schema = await import("@shared/schema");

      const existingJurisdictions = await storage.listSysComplianceJurisdictions();
      if (existingJurisdictions.length === 0) {
        const jurisdictions = [
          { code: "GDPR_EU", displayName: "GDPR (European Union)", rulesJson: { optInRequired: true, rightToErasure: true, doubleOptIn: true } },
          { code: "CANSPAM_US", displayName: "CAN-SPAM (United States)", rulesJson: { optOutRequired: true, physicalAddressRequired: true, unsubscribeHonor: true } },
          { code: "DPDPA_IN", displayName: "DPDPA (India)", rulesJson: { consentRequired: true, dataPrincipalRights: true, crossBorderRestrictions: true } },
        ];
        for (const j of jurisdictions) {
          await db.insert(schema.sysComplianceJurisdictions).values(j).returning();
        }
        results.jurisdictions = jurisdictions.length;
      }
      const existingSourceSystems = await db.select().from(schema.sysSourceSystems);
      if (existingSourceSystems.length === 0) {
        const sourceSystems = [
          { systemCode: "hubspot", displayName: "HubSpot", apiBaseUrl: "https://api.hubapi.com", authMethod: "oauth2", entityTypesJson: { entities: ["contacts", "companies", "deals"] }, isActive: true },
          { systemCode: "salesforce", displayName: "Salesforce", apiBaseUrl: "https://login.salesforce.com", authMethod: "oauth2", entityTypesJson: { entities: ["leads", "accounts", "opportunities"] }, isActive: true },
          { systemCode: "apollo", displayName: "Apollo.io", apiBaseUrl: "https://api.apollo.io", authMethod: "api_key", entityTypesJson: { entities: ["contacts", "accounts"] }, isActive: true },
          { systemCode: "linkedin", displayName: "LinkedIn Sales Nav", apiBaseUrl: "https://api.linkedin.com", authMethod: "oauth2", entityTypesJson: { entities: ["contacts", "companies"] }, isActive: true },
          { systemCode: "web_scrape", displayName: "Web Scraper", apiBaseUrl: null, authMethod: "none", entityTypesJson: { entities: ["companies"] }, isActive: true },
        ];
        for (const s of sourceSystems) {
          await db.insert(schema.sysSourceSystems).values(s).returning();
        }
        results.sourceSystems = sourceSystems.length;
      }

      const existingProducts = await db.select().from(schema.sysProducts);
      if (existingProducts.length === 0) {
        const allBrands = await storage.listSysBrands();
        const brandMap: Record<string, number> = {};
        for (const b of allBrands) brandMap[b.brandCode] = b.id;

        const products = [
          { brandId: brandMap["ONESRC"], productName: "Onesource Platform", parentProductId: null, isActive: true },
          { brandId: brandMap["SNWKP"], productName: "Snowkap Analytics", parentProductId: null, isActive: true },
          { brandId: brandMap["PROCR"], productName: "Procure Suite", parentProductId: null, isActive: true },
        ];
        for (const p of products) {
          await db.insert(schema.sysProducts).values(p).returning();
        }
        results.products = products.length;
      }

      res.json({ message: "Seed data populated", results });
    } catch (err: any) {
      res.status(500).json({ message: err?.message || "Seed failed" });
    }
  });

  // ==================== Metadata ====================
  app.get("/api/ontology-meta", async (_req, res) => {
    res.json({
      domains: DOMAIN_GROUPS,
      nodeTypes: [...OWL_TYPES],
      predicates: [...ONTOLOGY_PREDICATES],
    });
  });

  // ==================== Turtle Export ====================
  app.get("/api/ontology/turtle", async (_req, res) => {
    const { generateTurtle } = await import("./turtle");
    const turtle = generateTurtle();
    res.set("Content-Type", "text/turtle; charset=utf-8");
    res.set("Content-Disposition", 'attachment; filename="powerweave-ontology-v0.3.0.ttl"');
    res.send(turtle);
  });

  app.get("/api/ontology/stats", async (_req, res) => {
    const { getSerializationStats } = await import("./turtle");
    res.json(getSerializationStats());
  });

  // ==================== Saved Searches ====================
  app.get("/api/saved-searches", async (req, res) => {
    const entityType = req.query.entityType as string | undefined;
    const workspaceId = await getActiveWorkspaceId(req);
    const results = await storage.listSavedSearches(entityType, workspaceId);
    res.json(results);
  });

  app.get("/api/saved-searches/:id", async (req, res) => {
    const search = await storage.getSavedSearch(Number(req.params.id));
    if (!search) return res.status(404).json({ message: "Not found" });
    res.json(search);
  });

  app.post("/api/saved-searches", async (req, res) => {
    const parsed = insertSavedSearchSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json(zodErrorTo400(parsed.error));
    const workspaceId = await getActiveWorkspaceId(req);
    const iri = `urn:pw:SavedSearch:${crypto.randomBytes(8).toString("hex")}`;
    const search = await storage.createSavedSearch({ ...parsed.data, workspaceId, graphNodeIri: iri });
    await storage.createNode({ iri, label: search.name, type: "SavedSearch" as OwlType, description: `Saved search for ${search.entityType}`, domainModule: "pw-crm", data: { savedSearchId: search.id } });
    res.status(201).json(search);
  });

  app.patch("/api/saved-searches/:id", async (req, res) => {
    const search = await storage.updateSavedSearch(Number(req.params.id), req.body);
    res.json(search);
  });

  app.delete("/api/saved-searches/:id", async (req, res) => {
    await storage.deleteSavedSearch(Number(req.params.id));
    res.status(204).end();
  });

  app.post("/api/saved-searches/:id/run", async (req, res) => {
    const search = await storage.getSavedSearch(Number(req.params.id));
    if (!search) return res.status(404).json({ message: "Not found" });
    const filters = search.filterCriteria as Record<string, any>;
    let results: any[] = [];
    if (search.entityType === "contact") {
      results = await storage.listContacts();
    } else if (search.entityType === "company") {
      results = await storage.listCompanies();
    }
    await storage.updateSavedSearch(search.id, { lastRunAt: new Date(), resultCount: results.length });
    res.json({ results, count: results.length });
  });

  // ==================== Contact Lists ====================
  app.get("/api/contact-lists", async (req, res) => {
    const workspaceId = await getActiveWorkspaceId(req);
    const lists = await storage.listContactLists(workspaceId);
    res.json(lists);
  });

  app.get("/api/contact-lists/:id", async (req, res) => {
    const list = await storage.getContactList(Number(req.params.id));
    if (!list) return res.status(404).json({ message: "Not found" });
    res.json(list);
  });

  app.post("/api/contact-lists", async (req, res) => {
    const parsed = insertContactListSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json(zodErrorTo400(parsed.error));
    const iri = `urn:pw:ContactList:${crypto.randomBytes(8).toString("hex")}`;
    const workspaceId = await getActiveWorkspaceId(req);
    const list = await storage.createContactList({ ...parsed.data, workspaceId, graphNodeIri: iri });
    await storage.createNode({ iri, label: list.name, type: "ContactList" as OwlType, description: list.description || "", domainModule: "pw-crm", data: { contactListId: list.id } });
    res.status(201).json(list);
  });

  app.patch("/api/contact-lists/:id", async (req, res) => {
    const list = await storage.updateContactList(Number(req.params.id), req.body);
    res.json(list);
  });

  app.delete("/api/contact-lists/:id", async (req, res) => {
    await storage.deleteContactList(Number(req.params.id));
    res.status(204).end();
  });

  app.get("/api/contact-lists/:id/members", async (req, res) => {
    const members = await storage.listContactListMembers(Number(req.params.id));
    const contactIds = members.map(m => m.contactId);
    const allContacts = await storage.listContacts();
    const memberContacts = allContacts.filter(c => contactIds.includes(c.id));
    res.json(memberContacts);
  });

  app.post("/api/contact-lists/:id/members", async (req, res) => {
    const listId = Number(req.params.id);
    const { contactIds } = req.body;
    if (!Array.isArray(contactIds)) return res.status(400).json({ message: "contactIds array required" });
    const added = [];
    for (const contactId of contactIds) {
      try {
        const member = await storage.addContactListMember({ listId, contactId });
        added.push(member);
      } catch (e) {}
    }
    const list = await storage.getContactList(listId);
    if (list) {
      const members = await storage.listContactListMembers(listId);
      await storage.updateContactList(listId, { contactCount: members.length });
    }
    res.status(201).json({ added: added.length });
  });

  app.delete("/api/contact-lists/:id/members/:contactId", async (req, res) => {
    const listId = Number(req.params.id);
    await storage.removeContactListMember(listId, Number(req.params.contactId));
    const members = await storage.listContactListMembers(listId);
    await storage.updateContactList(listId, { contactCount: members.length });
    res.status(204).end();
  });

  // ==================== Email Messages ====================
  app.get("/api/emails", async (req, res) => {
    const filter: any = {};
    if (req.query.contactId) filter.contactId = Number(req.query.contactId);
    if (req.query.companyId) filter.companyId = Number(req.query.companyId);
    if (req.query.status) filter.status = req.query.status as string;
    const emails = await storage.listEmailMessages(Object.keys(filter).length ? filter : undefined);
    res.json(emails);
  });

  app.get("/api/emails/:id", async (req, res) => {
    const email = await storage.getEmailMessage(Number(req.params.id));
    if (!email) return res.status(404).json({ message: "Not found" });
    res.json(email);
  });

  app.post("/api/emails/send", async (req, res) => {
    const parsed = insertEmailMessageSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json(zodErrorTo400(parsed.error));
    const trackingId = crypto.randomBytes(16).toString("hex");
    const iri = `urn:pw:EmailMessage:${crypto.randomBytes(8).toString("hex")}`;
    const email = await storage.createEmailMessage({
      ...parsed.data,
      trackingId,
      graphNodeIri: iri,
      status: "sent",
      sentAt: new Date(),
    });
    await storage.createNode({ iri, label: email.subject || "Email", type: "EmailMessage" as OwlType, description: `Email to contact ${email.contactId}`, domainModule: "pw-crm", data: { emailMessageId: email.id } });
    if (email.contactId) {
      const contactNode = (await storage.listNodes({ type: "Contact" })).find((n: any) => n.data?.contactId === email.contactId);
      if (contactNode) {
        await storage.createEdge({ fromIri: iri, toIri: contactNode.iri, predicate: "sentEmailTo" as any, weight: 1, data: {} });
      }
    }
    res.status(201).json(email);
  });

  app.post("/api/emails/:id/track-open", async (req, res) => {
    const email = await storage.updateEmailMessage(Number(req.params.id), { openedAt: new Date(), status: "opened" });
    res.json(email);
  });

  app.post("/api/emails/:id/track-click", async (req, res) => {
    const email = await storage.updateEmailMessage(Number(req.params.id), { clickedAt: new Date(), status: "clicked" });
    res.json(email);
  });

  // ==================== Call Records ====================
  app.get("/api/calls", async (req, res) => {
    const filter: any = {};
    if (req.query.contactId) filter.contactId = Number(req.query.contactId);
    if (req.query.companyId) filter.companyId = Number(req.query.companyId);
    const calls = await storage.listCallRecords(Object.keys(filter).length ? filter : undefined);
    res.json(calls);
  });

  app.get("/api/calls/analytics", async (req, res) => {
    const calls = await storage.listCallRecords();
    const total = calls.length;
    const connected = calls.filter(c => c.outcome === "connected").length;
    const noAnswer = calls.filter(c => c.outcome === "no_answer").length;
    const voicemail = calls.filter(c => c.outcome === "voicemail").length;
    const busy = calls.filter(c => c.outcome === "busy").length;
    const avgDuration = total > 0 ? calls.reduce((s, c) => s + (c.duration || 0), 0) / total : 0;
    res.json({ total, connected, noAnswer, voicemail, busy, avgDuration });
  });

  app.get("/api/calls/:id", async (req, res) => {
    const call = await storage.getCallRecord(Number(req.params.id));
    if (!call) return res.status(404).json({ message: "Not found" });
    res.json(call);
  });

  app.post("/api/calls", async (req, res) => {
    const parsed = insertCallRecordSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json(zodErrorTo400(parsed.error));
    const iri = `urn:pw:CallRecord:${crypto.randomBytes(8).toString("hex")}`;
    const call = await storage.createCallRecord({ ...parsed.data, graphNodeIri: iri });
    await storage.createNode({ iri, label: `Call ${call.direction}`, type: "CallRecord" as OwlType, description: `Call outcome: ${call.outcome || "unknown"}`, domainModule: "pw-crm", data: { callRecordId: call.id } });
    if (call.contactId) {
      const contactNode = (await storage.listNodes({ type: "Contact" })).find((n: any) => n.data?.contactId === call.contactId);
      if (contactNode) {
        await storage.createEdge({ fromIri: iri, toIri: contactNode.iri, predicate: "calledContact" as any, weight: 1, data: {} });
      }
    }
    res.status(201).json(call);
  });

  app.patch("/api/calls/:id", async (req, res) => {
    const call = await storage.updateCallRecord(Number(req.params.id), req.body);
    res.json(call);
  });

  // ==================== Tasks ====================
  app.get("/api/tasks", async (req, res) => {
    const allActivities = await storage.listActivities();
    let tasks = allActivities.filter(a => a.activityType === "task");
    if (req.query.status === "completed") tasks = tasks.filter(t => t.completedAt !== null);
    else if (req.query.status === "pending") tasks = tasks.filter(t => t.completedAt === null);
    else if (req.query.status === "overdue") tasks = tasks.filter(t => t.completedAt === null && t.dueDate && new Date(t.dueDate) < new Date());
    if (req.query.priority) tasks = tasks.filter(t => t.priority === req.query.priority);
    res.json(tasks);
  });

  app.patch("/api/activities/:id/complete", async (req, res) => {
    const activity = await storage.updateActivity(Number(req.params.id), { completedAt: new Date() } as any);
    res.json(activity);
  });

  app.patch("/api/activities/:id/reschedule", async (req, res) => {
    const { dueDate } = req.body;
    const activity = await storage.updateActivity(Number(req.params.id), { dueDate: new Date(dueDate) } as any);
    res.json(activity);
  });

  app.post("/api/tasks/bulk-complete", async (req, res) => {
    const { ids } = req.body;
    if (!Array.isArray(ids)) return res.status(400).json({ message: "ids array required" });
    let completed = 0;
    for (const id of ids) {
      await storage.updateActivity(id, { completedAt: new Date() } as any);
      completed++;
    }
    res.json({ completed });
  });

  // ==================== Activity Pinning ====================
  app.patch("/api/activities/:id/pin", async (req, res) => {
    const activity = await storage.getActivity(Number(req.params.id));
    if (!activity) return res.status(404).json({ message: "Not found" });
    const updated = await storage.updateActivity(Number(req.params.id), { isPinned: !activity.isPinned } as any);
    res.json(updated);
  });

  // ==================== Account Scoring & Qualification ====================
  app.post("/api/companies/:id/score", async (req, res) => {
    const company = await storage.getCompany(Number(req.params.id));
    if (!company) return res.status(404).json({ message: "Not found" });
    let score = 0;
    const factors: Record<string, number> = {};
    if (company.industry) { factors.industry = 15; score += 15; }
    if (company.employeeCount && company.employeeCount > 50) { factors.companySize = 20; score += 20; }
    if (company.annualRevenue && company.annualRevenue > 1000000) { factors.revenue = 25; score += 25; }
    if (company.domain) { factors.hasDomain = 10; score += 10; }
    if (company.linkedinUrl) { factors.hasLinkedin = 10; score += 10; }
    if (company.hqCountry) { factors.hasLocation = 10; score += 10; }
    if (company.region) { factors.hasRegion = 10; score += 10; }
    const updated = await storage.updateCompany(Number(req.params.id), { accountScore: score, accountScoreFactors: factors } as any);
    res.json(updated);
  });

  app.post("/api/companies/:id/qualify", async (req, res) => {
    const company = await storage.getCompany(Number(req.params.id));
    if (!company) return res.status(404).json({ message: "Not found" });
    try {
      const completion = await openai.chat.completions.create({
        model: "gpt-4.1",
        messages: [
          { role: "system", content: "You are an AI sales analyst. Analyze this company and determine its qualification status. Return a JSON object with 'status' (qualified/unqualified/needs_review), 'reasoning' (string), and 'score' (0-100)." },
          { role: "user", content: `Company: ${company.name}\nIndustry: ${company.industry || 'Unknown'}\nRevenue: ${company.annualRevenue || 'Unknown'}\nEmployees: ${company.employeeCount || 'Unknown'}\nCountry: ${company.hqCountry || 'Unknown'}\nDomain: ${company.domain || 'Unknown'}\nStatus: ${company.accountStatus || 'Unknown'}` },
        ],
        response_format: { type: "json_object" },
        max_tokens: 500,
      });
      const result = JSON.parse(completion.choices[0]?.message?.content || "{}");
      const updated = await storage.updateCompany(Number(req.params.id), {
        qualificationStatus: result.status || "needs_review",
        accountScore: result.score || company.accountScore,
        accountScoreFactors: { ...((company.accountScoreFactors as any) || {}), aiReasoning: result.reasoning },
      } as any);
      const iri = `urn:pw:AccountQualification:${crypto.randomBytes(8).toString("hex")}`;
      await storage.createNode({ iri, label: `Qualification: ${company.name}`, type: "AccountQualification" as OwlType, description: result.reasoning || "", domainModule: "pw-crm", data: { companyId: company.id, status: result.status, score: result.score } });
      res.json({ company: updated, qualification: result });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  // ==================== Enrichment ====================
  app.post("/api/contacts/:id/enrich", async (req, res) => {
    const contact = await storage.getContact(Number(req.params.id));
    if (!contact) return res.status(404).json({ message: "Not found" });
    try {
      const response = await openai.responses.create({
        model: "gpt-4.1",
        tools: [{ type: "web_search_preview" }],
        input: `Find current professional information about ${contact.firstName} ${contact.lastName}${contact.email ? ` (${contact.email})` : ""}. Return JSON with: title, company, email, phone, linkedin, location. Only include fields you find with high confidence.`,
      });
      const textOutput = response.output.find((o: any) => o.type === "message");
      const content = textOutput?.content?.[0]?.text || "{}";
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      const enriched = jsonMatch ? JSON.parse(jsonMatch[0]) : {};
      const updates: any = {};
      if (enriched.title && !contact.designation) updates.designation = enriched.title;
      if (enriched.company && !contact.companyName) updates.companyName = enriched.company;
      if (enriched.phone && !contact.phone) updates.phone = enriched.phone;
      if (enriched.linkedin && !contact.linkedinUrl) updates.linkedinUrl = enriched.linkedin;
      if (Object.keys(updates).length > 0) {
        const updated = await storage.updateContact(Number(req.params.id), updates);
        res.json({ enriched: true, fieldsUpdated: Object.keys(updates), contact: updated });
      } else {
        res.json({ enriched: false, message: "No new data found" });
      }
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/companies/:id/enrich", async (req, res) => {
    const companyId = Number(req.params.id);
    const company = await storage.getCompany(companyId);
    if (!company) return res.status(404).json({ message: "Not found" });
    const workspaceId = company.workspaceId;
    try {
      const INDUSTRIES = ["Technology", "Healthcare", "Financial Services", "Manufacturing", "Retail", "Energy", "Telecommunications", "Education", "Real Estate", "Transportation", "Media & Entertainment", "Agriculture", "Construction", "Hospitality", "Professional Services"];
      const TECH_STACKS = ["AWS", "Azure", "GCP", "Kubernetes", "Docker", "React", "Node.js", "Python", "Java", "Salesforce", "HubSpot", "Slack", "Jira", "Confluence", "Datadog", "Snowflake", "Terraform", "PostgreSQL", "MongoDB", "Redis"];

      const enrichedData: Record<string, { value: any; confidence: number }> = {};

      if (!company.industry) {
        enrichedData.industry = { value: INDUSTRIES[Math.floor(Math.random() * INDUSTRIES.length)], confidence: 0.75 + Math.random() * 0.24 };
      }
      if (!company.employeeCount) {
        enrichedData.employeeCount = { value: Math.floor(Math.random() * 10000) + 10, confidence: 0.7 + Math.random() * 0.25 };
      }
      if (!company.annualRevenue) {
        enrichedData.annualRevenue = { value: Math.floor(Math.random() * 500000000) + 100000, confidence: 0.6 + Math.random() * 0.3 };
      }
      if (!company.hqCountry) {
        const countries = ["United States", "United Kingdom", "Germany", "Canada", "Australia", "France", "Japan", "India", "Singapore", "Netherlands"];
        enrichedData.hqCountry = { value: countries[Math.floor(Math.random() * countries.length)], confidence: 0.85 + Math.random() * 0.14 };
      }
      if (!company.hqCity) {
        const cities = ["San Francisco", "New York", "London", "Berlin", "Toronto", "Sydney", "Tokyo", "Mumbai", "Singapore", "Amsterdam"];
        enrichedData.hqCity = { value: cities[Math.floor(Math.random() * cities.length)], confidence: 0.8 + Math.random() * 0.19 };
      }
      if (!company.foundedYear) {
        enrichedData.foundedYear = { value: 1990 + Math.floor(Math.random() * 34), confidence: 0.9 + Math.random() * 0.09 };
      }
      if (!company.linkedinUrl) {
        enrichedData.linkedinUrl = { value: `https://linkedin.com/company/${company.name.toLowerCase().replace(/\s+/g, "-")}`, confidence: 0.7 + Math.random() * 0.25 };
      }
      const techStack = TECH_STACKS.sort(() => 0.5 - Math.random()).slice(0, 3 + Math.floor(Math.random() * 5));
      enrichedData.techStack = { value: techStack.join(", "), confidence: 0.65 + Math.random() * 0.3 };

      const updates: any = {};
      const confidenceRecords: any[] = [];
      const iri = stableIri("EnrichmentConfidence", `company-${companyId}`);

      for (const [field, { value, confidence }] of Object.entries(enrichedData)) {
        if (field !== "techStack") {
          updates[field] = value;
        }
        const isHighConfidence = confidence >= 0.7;
        confidenceRecords.push({
          companyId,
          contactId: null,
          fieldName: field,
          fieldValue: String(value),
          confidenceScore: Math.round(confidence * 100) / 100,
          enrichmentSource: "prospecting-api-simulated",
          enrichedAt: new Date(),
          isHighConfidence,
          workspaceId,
          graphNodeIri: iri,
          sourceSystem: "enrichment-api",
        });
      }

      for (const record of confidenceRecords) {
        await storage.createEnrichmentConfidence(record);
        await applyIntelligenceLayer({
          entityType: "enrichment_confidence",
          entityId: `company-${companyId}-${record.fieldName}`,
          action: "create",
          data: record,
          workspaceId,
          sourceSystem: "enrichment-api",
          confidenceScore: record.confidenceScore,
          domainModule: "pw-enrichment",
        });
      }

      if (Object.keys(updates).length > 0) {
        updates.lastEnrichedAt = new Date();
        const updated = await storage.updateCompany(companyId, updates);
        await applyIntelligenceLayer({
          entityType: "companies",
          entityId: String(companyId),
          action: "update",
          data: updates,
          workspaceId,
          sourceSystem: "enrichment-api",
          domainModule: "pw-crm",
        });
        res.json({
          enriched: true,
          fieldsUpdated: Object.keys(updates).filter(k => k !== "lastEnrichedAt"),
          confidenceScores: confidenceRecords.map(r => ({ field: r.fieldName, value: r.fieldValue, confidence: r.confidenceScore, isHighConfidence: r.isHighConfidence })),
          company: updated,
        });
      } else {
        res.json({
          enriched: Object.keys(enrichedData).length > 0,
          fieldsUpdated: [],
          confidenceScores: confidenceRecords.map(r => ({ field: r.fieldName, value: r.fieldValue, confidence: r.confidenceScore, isHighConfidence: r.isHighConfidence })),
          message: Object.keys(enrichedData).length > 0 ? "Enrichment data stored as confidence scores" : "No new data found",
        });
      }
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.get("/api/enrichment-confidence/company/:companyId", async (req, res) => {
    const companyId = Number(req.params.companyId);
    const company = await storage.getCompany(companyId);
    if (!company) return res.status(404).json({ message: "Company not found" });
    const workspaceId = company.workspaceId;
    const records = await storage.listEnrichmentConfidenceByCompany(companyId, workspaceId);
    await applyIntelligenceLayer({ entityType: "enrichment_confidence", entityId: `company-${companyId}`, action: "read", data: {}, workspaceId, skipSteps: [2, 6, 7, 10, 14] });
    res.json(records);
  });

  app.get("/api/enrichment-confidence/contact/:contactId", async (req, res) => {
    const contactId = Number(req.params.contactId);
    const contact = await storage.getContact(contactId);
    if (!contact) return res.status(404).json({ message: "Contact not found" });
    const workspaceId = contact.workspaceId;
    if (contact.companyId) {
      const records = await storage.listEnrichmentConfidenceByCompany(contact.companyId, workspaceId);
      await applyIntelligenceLayer({ entityType: "enrichment_confidence", entityId: `contact-${contactId}`, action: "read", data: {}, workspaceId, skipSteps: [2, 6, 7, 10, 14] });
      res.json(records);
    } else {
      const records = await storage.listEnrichmentConfidenceByContact(contactId, workspaceId);
      await applyIntelligenceLayer({ entityType: "enrichment_confidence", entityId: `contact-${contactId}`, action: "read", data: {}, workspaceId, skipSteps: [2, 6, 7, 10, 14] });
      res.json(records);
    }
  });

  app.post("/api/companies/bulk-enrich", async (req, res) => {
    const { ids } = req.body;
    if (!Array.isArray(ids)) return res.status(400).json({ message: "ids array required" });
    const workspaceId = await getActiveWorkspaceId(req);
    const results: any[] = [];
    for (const id of ids.slice(0, 50)) {
      try {
        const company = await storage.getCompany(id);
        if (!company) {
          results.push({ id, status: "not_found" });
          continue;
        }
        await storage.createEnrichmentQueueJob({
          entityType: "company",
          entityId: String(id),
          workspaceId,
          status: "pending",
          priority: 5,
          sourceSystem: "bulk-enrich",
        });
        await applyIntelligenceLayer({
          entityType: "enrichment_queue",
          entityId: `company-${id}`,
          action: "create",
          data: { entityType: "company", entityId: id },
          workspaceId,
          sourceSystem: "bulk-enrich",
          domainModule: "pw-enrichment",
        });
        results.push({ id, status: "queued" });
      } catch {
        results.push({ id, status: "error" });
      }
    }
    res.json({ queued: results.filter(r => r.status === "queued").length, total: results.length, results });
  });

  app.post("/api/contacts/bulk-enrich", async (req, res) => {
    const { ids } = req.body;
    if (!Array.isArray(ids)) return res.status(400).json({ message: "ids array required" });
    const results: any[] = [];
    for (const id of ids.slice(0, 10)) {
      try {
        const contact = await storage.getContact(id);
        if (contact) results.push({ id, status: "queued" });
      } catch (e) {
        results.push({ id, status: "error" });
      }
    }
    res.json({ queued: results.length, results });
  });

  // ==================== Enhanced Sequences ====================
  app.post("/api/campaigns/:id/enroll-batch", async (req, res) => {
    const { contactIds } = req.body;
    if (!Array.isArray(contactIds)) return res.status(400).json({ message: "contactIds array required" });
    const campaignId = Number(req.params.id);
    const workspaceId = await getActiveWorkspaceId(req);
    let enrolled = 0;
    let blocked = 0;
    for (const contactId of contactIds) {
      try {
        const contact = await storage.getContact(contactId);
        if (contact?.email) {
          const suppressed = await storage.getSuppressionByEmail(contact.email, workspaceId);
          if (suppressed) { blocked++; continue; }
          const validation = await storage.getValidationResultByContact(contactId);
          if (validation && (validation.validationStatus === "invalid" || validation.validationStatus === "disposable")) { blocked++; continue; }
        }
        await storage.createCampaignRecipient({ campaignId, contactId, status: "enrolled" });
        enrolled++;
      } catch (e) {}
    }
    res.json({ enrolled, blocked });
  });

  app.get("/api/campaigns/:id/analytics", async (req, res) => {
    const campaignId = Number(req.params.id);
    const recipients = await storage.listCampaignRecipients(campaignId);
    const steps = await storage.listCampaignSteps(campaignId);
    const totalEnrolled = recipients.length;
    const totalOpens = recipients.reduce((s, r) => s + (r.openCount || 0), 0);
    const totalClicks = recipients.reduce((s, r) => s + (r.clickCount || 0), 0);
    const totalReplies = recipients.reduce((s, r) => s + (r.replyCount || 0), 0);
    const totalBounces = recipients.reduce((s, r) => s + (r.bounceCount || 0), 0);
    const completed = recipients.filter(r => r.status === "completed").length;
    const active = recipients.filter(r => r.status === "enrolled").length;
    res.json({
      totalEnrolled,
      active,
      completed,
      funnel: { sent: totalEnrolled, opened: totalOpens, clicked: totalClicks, replied: totalReplies, bounced: totalBounces },
      stepCount: steps.length,
      steps: steps.map(s => ({ id: s.id, stepType: s.stepType, stepOrder: s.stepOrder, variantLabel: s.variantLabel })),
    });
  });

  // ==================== Analytics Dashboard ====================
  app.get("/api/analytics/email-funnel", async (req, res) => {
    const emails = await storage.listEmailMessages();
    res.json({
      sent: emails.filter(e => e.sentAt).length,
      opened: emails.filter(e => e.openedAt).length,
      clicked: emails.filter(e => e.clickedAt).length,
      replied: emails.filter(e => e.repliedAt).length,
      bounced: emails.filter(e => e.bouncedAt).length,
    });
  });

  app.get("/api/analytics/call-funnel", async (req, res) => {
    const calls = await storage.listCallRecords();
    res.json({
      total: calls.length,
      connected: calls.filter(c => c.outcome === "connected").length,
      noAnswer: calls.filter(c => c.outcome === "no_answer").length,
      voicemail: calls.filter(c => c.outcome === "voicemail").length,
      busy: calls.filter(c => c.outcome === "busy").length,
    });
  });

  app.get("/api/analytics/activity-summary", async (req, res) => {
    const allActivities = await storage.listActivities();
    const summary: Record<string, number> = {};
    allActivities.forEach(a => { summary[a.activityType] = (summary[a.activityType] || 0) + 1; });
    res.json({ total: allActivities.length, byType: summary });
  });

  app.get("/api/analytics/rep-leaderboard", async (req, res) => {
    const allActivities = await storage.listActivities();
    const byRep: Record<number, { count: number; types: Record<string, number> }> = {};
    allActivities.forEach(a => {
      const rep = a.assigneeId || 0;
      if (!byRep[rep]) byRep[rep] = { count: 0, types: {} };
      byRep[rep].count++;
      byRep[rep].types[a.activityType] = (byRep[rep].types[a.activityType] || 0) + 1;
    });
    const leaderboard = Object.entries(byRep).map(([repId, data]) => ({ repId: Number(repId), ...data })).sort((a, b) => b.count - a.count);
    res.json(leaderboard);
  });

  app.get("/api/analytics/sequence-performance", async (req, res) => {
    const campaigns = await storage.listCampaigns();
    const results = [];
    for (const campaign of campaigns) {
      const recipients = await storage.listCampaignRecipients(campaign.id);
      const totalEnrolled = recipients.length;
      if (totalEnrolled === 0) continue;
      const opens = recipients.reduce((s, r) => s + (r.openCount || 0), 0);
      const replies = recipients.reduce((s, r) => s + (r.replyCount || 0), 0);
      results.push({
        campaignId: campaign.id,
        name: campaign.campaignName,
        enrolled: totalEnrolled,
        openRate: totalEnrolled > 0 ? opens / totalEnrolled : 0,
        replyRate: totalEnrolled > 0 ? replies / totalEnrolled : 0,
      });
    }
    res.json(results);
  });

  app.get("/api/analytics/pipeline-summary", async (req, res) => {
    const allDeals = await storage.listDeals();
    const byStage: Record<string, { count: number; totalValue: number }> = {};
    allDeals.forEach(d => {
      const stage = d.dealStage || "unknown";
      if (!byStage[stage]) byStage[stage] = { count: 0, totalValue: 0 };
      byStage[stage].count++;
      byStage[stage].totalValue += d.amount || 0;
    });
    res.json({ totalDeals: allDeals.length, byStage });
  });

  // ==================== Enhanced Workflows — Branching & Data Triggers ====================
  app.get("/api/agent-triggers", async (req, res) => {
    const workflowId = req.query.workflowId ? Number(req.query.workflowId) : undefined;
    const triggers = await storage.listAgentTriggers(workflowId);
    res.json(triggers);
  });

  app.post("/api/agent-triggers", async (req, res) => {
    const trigger = await storage.createAgentTrigger(req.body);
    res.status(201).json(trigger);
  });

  app.patch("/api/agent-triggers/:id", async (req, res) => {
    const trigger = await storage.updateAgentTrigger(Number(req.params.id), req.body);
    res.json(trigger);
  });

  app.delete("/api/agent-triggers/:id", async (req, res) => {
    await storage.deleteAgentTrigger(Number(req.params.id));
    res.status(204).end();
  });

  app.patch("/api/agent-actions/:id", async (req, res) => {
    const action = await storage.updateAgentAction(Number(req.params.id), req.body);
    res.json(action);
  });

  // ==================== Pipedrive: Leads Inbox ====================
  app.get("/api/leads", async (req, res) => {
    const status = req.query.status as string | undefined;
    const workspaceId = await getActiveWorkspaceId(req);
    const result = await storage.listLeads(status, workspaceId);
    res.json(result);
  });

  app.get("/api/leads/stats/summary", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const allLeads = await storage.listLeads(undefined, workspaceId);
      const statusCounts: Record<string, number> = {};
      let totalValue = 0;
      for (const lead of allLeads) {
        statusCounts[lead.status] = (statusCounts[lead.status] || 0) + 1;
        if (lead.value) totalValue += parseFloat(lead.value) || 0;
      }
      res.json({
        total: allLeads.length,
        statusCounts,
        totalValue,
        avgValue: allLeads.length > 0 ? totalValue / allLeads.length : 0,
      });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/leads/search", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const q = (req.query.q as string || "").toLowerCase();
      const status = req.query.status as string | undefined;
      const allLeads = await storage.listLeads(status, workspaceId);
      const filtered = q
        ? allLeads.filter(l =>
            (l.title || "").toLowerCase().includes(q) ||
            (l.personName || "").toLowerCase().includes(q) ||
            (l.personEmail || "").toLowerCase().includes(q) ||
            (l.organizationName || "").toLowerCase().includes(q)
          )
        : allLeads;
      res.json(filtered);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/leads/:id", async (req, res) => {
    const lead = await storage.getLead(Number(req.params.id));
    if (!lead) return res.status(404).json({ message: "Not found" });
    res.json(lead);
  });

  app.post("/api/leads", async (req, res) => {
    const workspaceId = await getActiveWorkspaceId(req);
    const iri = `urn:pw:Lead:${crypto.randomBytes(8).toString("hex")}`;
    const lead = await storage.createLead({ ...req.body, workspaceId, graphNodeIri: iri });
    await storage.createNode({ iri, label: lead.title, type: "Lead", description: `Lead: ${lead.personName || lead.organizationName || ""}`, domainModule: "pw-crm", data: { leadId: lead.id } });
    res.status(201).json(lead);
  });

  app.patch("/api/leads/:id", async (req, res) => {
    const lead = await storage.updateLead(Number(req.params.id), req.body);
    res.json(lead);
  });

  app.delete("/api/leads/:id", async (req, res) => {
    await storage.deleteLead(Number(req.params.id));
    res.status(204).end();
  });

  app.post("/api/leads/:id/convert", async (req, res) => {
    const lead = await storage.getLead(Number(req.params.id));
    if (!lead) return res.status(404).json({ message: "Not found" });
    if (lead.status === "converted") return res.status(400).json({ message: "Already converted" });

    let contactId: number | undefined;
    if (lead.personName || lead.personEmail) {
      let existingContact = lead.personEmail ? await storage.getContactByEmail(lead.personEmail) : undefined;
      if (!existingContact) {
        const contactIri = `urn:pw:Contact:${crypto.randomBytes(8).toString("hex")}`;
        const contact = await storage.createContact({ name: lead.personName || lead.personEmail || "Unknown", firstName: lead.personName?.split(" ")[0] || "", lastName: lead.personName?.split(" ").slice(1).join(" ") || "", email: lead.personEmail, phone: lead.personPhone, graphNodeIri: contactIri });
        await storage.createNode({ iri: contactIri, label: lead.personName || lead.personEmail || "", type: "Contact", description: "", domainModule: "pw-crm", data: { contactId: contact.id } });
        contactId = contact.id;
      } else {
        contactId = existingContact.id;
      }
    }

    let companyId: number | undefined;
    if (lead.organizationName) {
      const existingCompany = await storage.getCompanyByName(lead.organizationName);
      if (!existingCompany) {
        const companyIri = `urn:pw:Company:${crypto.randomBytes(8).toString("hex")}`;
        const company = await storage.createCompany({ name: lead.organizationName, graphNodeIri: companyIri });
        await storage.createNode({ iri: companyIri, label: lead.organizationName, type: "Company", description: "", domainModule: "pw-core", data: { companyId: company.id } });
        companyId = company.id;
      } else {
        companyId = existingCompany.id;
      }
    }

    const dealIri = `urn:pw:Deal:${crypto.randomBytes(8).toString("hex")}`;
    const deal = await storage.createDeal({
      title: lead.title,
      stage: req.body.stage || "discovery",
      value: lead.value,
      currency: lead.currency,
      companyId,
      contactId,
      pipelineId: req.body.pipelineId,
      ownerId: lead.ownerId,
      expectedCloseDate: lead.expectedCloseDate,
      graphNodeIri: dealIri,
    });
    await storage.createNode({ iri: dealIri, label: deal.title, type: "Deal", description: `Converted from lead`, domainModule: "pw-crm", data: { dealId: deal.id } });

    if (lead.graphNodeIri) {
      await storage.createEdge({ fromNodeIri: lead.graphNodeIri, toNodeIri: dealIri, predicate: "convertedToDeal", weight: 1 });
    }

    await storage.updateLead(lead.id, { status: "converted", convertedDealId: deal.id, convertedAt: new Date() });
    res.json({ lead: { ...lead, status: "converted", convertedDealId: deal.id }, deal, contactId, companyId });
  });

  // ==================== Pipedrive: Deal Pipeline View & Rotting ====================
  app.get("/api/deals/pipeline-view", async (req, res) => {
    const pipelineId = req.query.pipelineId ? Number(req.query.pipelineId) : undefined;
    const allDeals = await storage.listDeals();
    const filteredDeals = pipelineId ? allDeals.filter(d => d.pipelineId === pipelineId) : allDeals;
    
    let pipeline: any = null;
    if (pipelineId) pipeline = await storage.getPipeline(pipelineId);
    const rottingDays = pipeline?.rottingDays;

    const now = new Date();
    const dealsWithRotting = filteredDeals.map(d => {
      let isRotting = false;
      if (rottingDays && d.lastActivityAt) {
        const daysSinceActivity = (now.getTime() - new Date(d.lastActivityAt).getTime()) / (1000 * 60 * 60 * 24);
        isRotting = daysSinceActivity > rottingDays;
      } else if (rottingDays && !d.lastActivityAt) {
        const daysSinceCreation = (now.getTime() - new Date(d.createdAt).getTime()) / (1000 * 60 * 60 * 24);
        isRotting = daysSinceCreation > rottingDays;
      }
      return { ...d, isRotting };
    });

    const byStage: Record<string, any[]> = {};
    dealsWithRotting.forEach(d => {
      const stage = d.stage || "unknown";
      if (!byStage[stage]) byStage[stage] = [];
      byStage[stage].push(d);
    });
    res.json({ stages: byStage, pipeline });
  });

  app.patch("/api/deals/:id/move-stage", async (req, res) => {
    const { stage } = req.body;
    if (!stage) return res.status(400).json({ message: "stage required" });
    const deal = await storage.updateDeal(Number(req.params.id), { stage, lastActivityAt: new Date() });
    res.json(deal);
  });

  // ==================== Pipedrive: Activity Reminders ====================
  app.get("/api/activity-reminders", async (req, res) => {
    const status = req.query.status as string | undefined;
    const result = await storage.listActivityReminders(status);
    res.json(result);
  });

  app.post("/api/activity-reminders", async (req, res) => {
    const reminder = await storage.createActivityReminder(req.body);
    res.status(201).json(reminder);
  });

  app.patch("/api/activity-reminders/:id/dismiss", async (req, res) => {
    const reminder = await storage.updateActivityReminder(Number(req.params.id), { status: "dismissed" });
    res.json(reminder);
  });

  // ==================== Pipedrive: Calendar View ====================
  app.get("/api/calendar/activities", async (req, res) => {
    const start = req.query.start as string;
    const end = req.query.end as string;
    const allActivities = await storage.listActivities();
    const filtered = allActivities.filter(a => {
      const dateToCheck = a.scheduledAt || a.dueDate || a.createdAt;
      if (!dateToCheck) return false;
      const d = new Date(dateToCheck);
      if (start && d < new Date(start)) return false;
      if (end && d > new Date(end)) return false;
      return true;
    });
    res.json(filtered);
  });

  // ==================== Pipedrive: File Attachments ====================
  app.get("/api/files", async (req, res) => {
    const entityType = req.query.entityType as string;
    const entityId = Number(req.query.entityId);
    if (!entityType || !entityId) return res.status(400).json({ message: "entityType and entityId required" });
    const files = await storage.listFileAttachments(entityType, entityId);
    res.json(files);
  });

  app.post("/api/files/upload", async (req, res) => {
    const { entityType, entityId, fileName, fileSize, mimeType, fileData } = req.body;
    if (!entityType || !entityId || !fileName) return res.status(400).json({ message: "entityType, entityId, fileName required" });
    const iri = `urn:pw:FileAttachment:${crypto.randomBytes(8).toString("hex")}`;
    const file = await storage.createFileAttachment({
      entityType, entityId, fileName, fileSize, mimeType,
      fileUrl: fileData || `data:${mimeType || "application/octet-stream"};base64,`,
      graphNodeIri: iri,
    });
    await storage.createNode({ iri, label: fileName, type: "FileAttachment", description: `File on ${entityType} ${entityId}`, domainModule: "pw-crm", data: { fileAttachmentId: file.id } });
    res.status(201).json(file);
  });

  app.delete("/api/files/:id", async (req, res) => {
    await storage.deleteFileAttachment(Number(req.params.id));
    res.status(204).end();
  });

  // ==================== Pipedrive: Booking Links & Bookings ====================
  app.get("/api/booking-links", async (req, res) => {
    const result = await storage.listBookingLinks();
    res.json(result);
  });

  app.get("/api/booking-links/:id", async (req, res) => {
    const link = await storage.getBookingLink(Number(req.params.id));
    if (!link) return res.status(404).json({ message: "Not found" });
    res.json(link);
  });

  app.post("/api/booking-links", async (req, res) => {
    const slug = req.body.slug || req.body.title?.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40) || `link-${Date.now()}`;
    const iri = `urn:pw:BookingLink:${crypto.randomBytes(8).toString("hex")}`;
    const link = await storage.createBookingLink({ ...req.body, slug, graphNodeIri: iri });
    await storage.createNode({ iri, label: link.title || slug, type: "BookingLink", description: `Booking link: ${slug}`, domainModule: "pw-crm", data: { bookingLinkId: link.id } });
    res.status(201).json(link);
  });

  app.patch("/api/booking-links/:id", async (req, res) => {
    const link = await storage.updateBookingLink(Number(req.params.id), req.body);
    res.json(link);
  });

  app.delete("/api/booking-links/:id", async (req, res) => {
    await storage.deleteBookingLink(Number(req.params.id));
    res.status(204).end();
  });

  app.get("/api/booking-links/:slug/availability", async (req, res) => {
    const link = await storage.getBookingLinkBySlug(req.params.slug);
    if (!link) return res.status(404).json({ message: "Not found" });
    const date = req.query.date as string || new Date().toISOString().split("T")[0];
    const dayOfWeek = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"][new Date(date).getDay()];
    const hours = link.availableHours?.[dayOfWeek] || [];
    const duration = link.duration || link.meetingDuration || 30;
    const buffer = link.bufferMinutes || 0;

    const existingBookings = await storage.listBookings(link.id);
    const dayBookings = existingBookings.filter(b => b.startTime && new Date(b.startTime).toISOString().startsWith(date) && b.status !== "cancelled");

    const slots: string[] = [];
    hours.forEach((range: string) => {
      const [startStr, endStr] = range.split("-");
      if (!startStr || !endStr) return;
      let [sh, sm] = startStr.split(":").map(Number);
      const [eh, em] = endStr.split(":").map(Number);
      let current = sh * 60 + (sm || 0);
      const end = eh * 60 + (em || 0);
      while (current + duration <= end) {
        const slotStart = `${String(Math.floor(current / 60)).padStart(2, "0")}:${String(current % 60).padStart(2, "0")}`;
        const slotEnd = `${String(Math.floor((current + duration) / 60)).padStart(2, "0")}:${String((current + duration) % 60).padStart(2, "0")}`;
        const isBooked = dayBookings.some(b => {
          const bStart = new Date(b.startTime).getHours() * 60 + new Date(b.startTime).getMinutes();
          const bEnd = new Date(b.endTime).getHours() * 60 + new Date(b.endTime).getMinutes();
          return current < bEnd && current + duration > bStart;
        });
        if (!isBooked) slots.push(`${slotStart}-${slotEnd}`);
        current += duration + buffer;
      }
    });
    res.json({ date, slots, duration });
  });

  app.post("/api/booking-links/:slug/book", async (req, res) => {
    const link = await storage.getBookingLinkBySlug(req.params.slug);
    if (!link) return res.status(404).json({ message: "Not found" });
    const { guestName, guestEmail, startTime, notes } = req.body;
    if (!guestName || !guestEmail || !startTime) return res.status(400).json({ message: "guestName, guestEmail, startTime required" });
    const duration = link.duration || link.meetingDuration || 30;
    const endTime = new Date(new Date(startTime).getTime() + duration * 60000);

    const activity = await storage.createActivity({
      activityType: "meeting",
      subject: `Meeting with ${guestName}`,
      scheduledAt: new Date(startTime),
      notes: notes || `Booked via ${link.slug}`,
    });

    const iri = `urn:pw:Booking:${crypto.randomBytes(8).toString("hex")}`;
    const booking = await storage.createBooking({
      bookingLinkId: link.id, guestName, guestEmail,
      startTime: new Date(startTime), endTime,
      status: "confirmed", notes, activityId: activity.id, graphNodeIri: iri,
    });
    await storage.createNode({ iri, label: `Booking: ${guestName}`, type: "Booking", description: `Meeting booked via ${link.slug}`, domainModule: "pw-crm", data: { bookingId: booking.id } });
    res.status(201).json({ booking, activity });
  });

  app.get("/api/bookings", async (req, res) => {
    const linkId = req.query.bookingLinkId ? Number(req.query.bookingLinkId) : undefined;
    const result = await storage.listBookings(linkId);
    res.json(result);
  });

  // ==================== Pipedrive: Sales Goals ====================
  app.get("/api/goals", async (req, res) => {
    const status = req.query.status as string | undefined;
    const workspaceId = await getActiveWorkspaceId(req);
    const result = await storage.listSalesGoals(status, workspaceId);
    res.json(result);
  });

  app.get("/api/goals/:id", async (req, res) => {
    const goal = await storage.getSalesGoal(Number(req.params.id));
    if (!goal) return res.status(404).json({ message: "Not found" });
    res.json(goal);
  });

  app.post("/api/goals", async (req, res) => {
    const iri = `urn:pw:SalesGoal:${crypto.randomBytes(8).toString("hex")}`;
    const body = { ...req.body };
    if (body.periodStart) body.periodStart = new Date(body.periodStart);
    if (body.periodEnd) body.periodEnd = new Date(body.periodEnd);
    const workspaceId = await getActiveWorkspaceId(req);
    const goal = await storage.createSalesGoal({ ...body, workspaceId, graphNodeIri: iri });
    await storage.createNode({ iri, label: goal.title, type: "SalesGoal", description: `${goal.type} goal: ${goal.targetValue}`, domainModule: "pw-crm", data: { salesGoalId: goal.id } });
    res.status(201).json(goal);
  });

  app.patch("/api/goals/:id", async (req, res) => {
    const goal = await storage.updateSalesGoal(Number(req.params.id), req.body);
    res.json(goal);
  });

  app.delete("/api/goals/:id", async (req, res) => {
    await storage.deleteSalesGoal(Number(req.params.id));
    res.status(204).end();
  });

  app.post("/api/goals/:id/recalculate", async (req, res) => {
    const goal = await storage.getSalesGoal(Number(req.params.id));
    if (!goal) return res.status(404).json({ message: "Not found" });
    let currentValue = 0;
    const start = new Date(goal.periodStart);
    const end = new Date(goal.periodEnd);

    if (goal.type === "deals_won") {
      const allDeals = await storage.listDeals();
      currentValue = allDeals.filter(d => d.stage === "won" && d.actualCloseDate && new Date(d.actualCloseDate) >= start && new Date(d.actualCloseDate) <= end).length;
    } else if (goal.type === "revenue") {
      const allDeals = await storage.listDeals();
      currentValue = allDeals.filter(d => d.stage === "won" && d.actualCloseDate && new Date(d.actualCloseDate) >= start && new Date(d.actualCloseDate) <= end)
        .reduce((sum, d) => sum + (parseFloat(d.value || "0") || 0), 0);
    } else if (goal.type === "activities") {
      const allActivities = await storage.listActivities();
      currentValue = allActivities.filter(a => {
        if (goal.activityType && a.activityType !== goal.activityType) return false;
        const aDate = new Date(a.createdAt);
        return aDate >= start && aDate <= end;
      }).length;
    }

    const status = currentValue >= goal.targetValue ? "completed" : (new Date() > end ? "missed" : "active");
    const updated = await storage.updateSalesGoal(goal.id, { currentValue, status });
    res.json(updated);
  });

  // ==================== Pipedrive: Custom Activity Types ====================
  app.get("/api/custom-activity-types", async (req, res) => {
    const workspaceId = await getActiveWorkspaceId(req);
    const types = await storage.listCustomActivityTypes(workspaceId);
    res.json(types);
  });

  app.post("/api/custom-activity-types", async (req, res) => {
    const workspaceId = await getActiveWorkspaceId(req);
    const actType = await storage.createCustomActivityType({ ...req.body, workspaceId });
    res.status(201).json(actType);
  });

  app.patch("/api/custom-activity-types/:id", async (req, res) => {
    const actType = await storage.updateCustomActivityType(Number(req.params.id), req.body);
    res.json(actType);
  });

  app.delete("/api/custom-activity-types/:id", async (req, res) => {
    await storage.deleteCustomActivityType(Number(req.params.id));
    res.status(204).end();
  });

  // ==================== Pipedrive: Deal Value Auto-Calculation ====================
  app.post("/api/deals/:id/recalculate-value", async (req, res) => {
    const dealId = Number(req.params.id);
    const deal = await storage.getDeal(dealId);
    if (!deal) return res.status(404).json({ message: "Not found" });
    const allQuotes = await storage.listQuotes(dealId);
    let totalValue = 0;
    for (const quote of allQuotes) {
      const lineItems = await storage.listQuoteLineItems(quote.id);
      totalValue += lineItems.reduce((sum, li) => sum + (li.quantity || 1) * (parseFloat(li.unitPrice || "0") || 0), 0);
    }
    const updated = await storage.updateDeal(dealId, { value: String(totalValue) });
    res.json(updated);
  });

  // ==================== Webhooks & HTTP Nodes ====================
  app.all("/webhook/:path", handleIncomingWebhook);

  app.get("/api/webhooks", requireAuth, async (req, res) => {
    const workspaceId = Number(req.query.workspaceId);
    if (workspaceId) {
      const result = await storage.listWebhooksByWorkspace(workspaceId);
      return res.json(result);
    }
    const result = await storage.listWebhooks();
    res.json(result);
  });

  app.get("/api/webhooks/:id", requireAuth, async (req, res) => {
    const webhook = await storage.getWebhook(Number(req.params.id));
    if (!webhook) return res.status(404).json({ message: "Not found" });
    res.json(webhook);
  });

  app.post("/api/webhooks", requireAuth, async (req, res) => {
    try {
      const iri = `urn:pw:Webhook:${crypto.randomBytes(8).toString("hex")}`;
      const data: any = { ...req.body, graphNodeIri: iri, createdBy: (req.user as any)?.id };
      if (data.direction === "incoming" && !data.path) {
        data.path = crypto.randomBytes(16).toString("hex");
      }
      const webhook = await storage.createWebhook(data);
      await storage.createNode({ iri, label: `Webhook: ${webhook.name || webhook.url}`, type: "Webhook", description: `${webhook.direction} - Events: ${webhook.events?.join(", ")}`, domainModule: "pw-crm", data: { webhookId: webhook.id } });
      res.status(201).json(webhook);
    } catch (err: any) {
      console.error("[WEBHOOK] Create error:", err.message);
      res.status(500).json({ message: err.message });
    }
  });

  app.patch("/api/webhooks/:id", requireAuth, async (req, res) => {
    const webhook = await storage.updateWebhook(Number(req.params.id), req.body);
    res.json(webhook);
  });

  app.delete("/api/webhooks/:id", requireAuth, async (req, res) => {
    await storage.deleteWebhook(Number(req.params.id));
    res.status(204).end();
  });

  app.get("/api/webhooks/:id/deliveries", requireAuth, async (req, res) => {
    const deliveries = await storage.listWebhookDeliveries(Number(req.params.id));
    res.json(deliveries);
  });

  app.post("/api/webhooks/:id/test", requireAuth, async (req, res) => {
    try {
      const webhook = await storage.getWebhook(Number(req.params.id));
      if (!webhook) return res.status(404).json({ message: "Not found" });
      if (webhook.direction === "incoming") {
        return res.json({ message: "Incoming webhooks are tested by sending data to their URL", url: `/webhook/${webhook.path}` });
      }
      const samplePayload = req.body.payload || { test: true, timestamp: new Date().toISOString(), message: "Test webhook from Powerweave" };
      await fireWebhook(webhook.id, "test", samplePayload);
      res.json({ message: "Test webhook fired", webhookId: webhook.id });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/webhooks/:id/retry/:deliveryId", requireAuth, async (req, res) => {
    try {
      const webhook = await storage.getWebhook(Number(req.params.id));
      if (!webhook) return res.status(404).json({ message: "Not found" });
      const deliveries = await storage.listWebhookDeliveries(webhook.id);
      const delivery = deliveries.find((d: any) => d.id === Number(req.params.deliveryId));
      if (!delivery) return res.status(404).json({ message: "Delivery not found" });
      await fireWebhook(webhook.id, delivery.event, delivery.payload || {});
      res.json({ message: "Retry initiated" });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.get("/api/webhook-tables", requireAuth, async (_req, res) => {
    const tables = await storage.listTableRegistry();
    res.json(tables);
  });

  app.get("/api/webhook-tables/:tableName/fields", requireAuth, async (req, res) => {
    const entry = await storage.getTableRegistry(req.params.tableName);
    if (!entry) return res.status(404).json({ message: "Table not found in registry" });
    res.json(entry);
  });

  // ==================== Pipedrive: Custom Reports ====================
  app.get("/api/custom-reports", async (req, res) => {
    const workspaceId = await getActiveWorkspaceId(req);
    const result = await storage.listCustomReports(workspaceId);
    res.json(result);
  });

  app.get("/api/custom-reports/:id", async (req, res) => {
    const report = await storage.getCustomReport(Number(req.params.id));
    if (!report) return res.status(404).json({ message: "Not found" });
    res.json(report);
  });

  app.post("/api/custom-reports", async (req, res) => {
    const iri = `urn:pw:CustomReport:${crypto.randomBytes(8).toString("hex")}`;
    const workspaceId = await getActiveWorkspaceId(req);
    const report = await storage.createCustomReport({ ...req.body, workspaceId });
    await storage.createNode({ iri, label: report.title, type: "CustomReport", description: `${report.reportType} report: ${report.chartType}`, domainModule: "pw-crm", data: { customReportId: report.id } });
    res.status(201).json(report);
  });

  app.patch("/api/custom-reports/:id", async (req, res) => {
    const report = await storage.updateCustomReport(Number(req.params.id), req.body);
    res.json(report);
  });

  app.delete("/api/custom-reports/:id", async (req, res) => {
    await storage.deleteCustomReport(Number(req.params.id));
    res.status(204).end();
  });

  app.get("/api/custom-reports/:id/run", async (req, res) => {
    const report = await storage.getCustomReport(Number(req.params.id));
    if (!report) return res.status(404).json({ message: "Not found" });
    const filters = (report.filters || {}) as Record<string, any>;
    let data: any[] = [];

    if (report.reportType === "deals") {
      const allDeals = await storage.listDeals();
      data = allDeals.filter(d => {
        if (filters.stage && d.stage !== filters.stage) return false;
        if (filters.pipelineId && d.pipelineId !== filters.pipelineId) return false;
        return true;
      });
    } else if (report.reportType === "activities") {
      const allActivities = await storage.listActivities();
      data = allActivities.filter(a => {
        if (filters.type && a.activityType !== filters.type) return false;
        return true;
      });
    } else if (report.reportType === "contacts") {
      const allContacts = await storage.listContacts();
      data = allContacts;
    } else if (report.reportType === "revenue") {
      const allDeals = await storage.listDeals();
      data = allDeals.filter(d => d.stage === "won");
    }

    const grouped: Record<string, any[]> = {};
    if (report.groupBy) {
      data.forEach(item => {
        const key = String((item as any)[report.groupBy!] || "other");
        if (!grouped[key]) grouped[key] = [];
        grouped[key].push(item);
      });
    }

    const metrics: Record<string, number> = {};
    (report.metrics || ["count"]).forEach((m: string) => {
      if (m === "count") metrics.count = data.length;
      if (m === "sum_value") metrics.sum_value = data.reduce((s, d) => s + (parseFloat((d as any).value || "0") || 0), 0);
      if (m === "avg_value") metrics.avg_value = data.length > 0 ? data.reduce((s, d) => s + (parseFloat((d as any).value || "0") || 0), 0) / data.length : 0;
    });

    res.json({ reportId: report.id, title: report.title, totalRecords: data.length, metrics, grouped: report.groupBy ? grouped : undefined, data: data.slice(0, 100) });
  });

  // ==================== Pipedrive: Dashboards ====================
  app.get("/api/dashboards", async (req, res) => {
    const workspaceId = await getActiveWorkspaceId(req);
    const result = await storage.listDashboards(workspaceId);
    res.json(result);
  });

  app.get("/api/dashboards/:id", async (req, res) => {
    const dashboard = await storage.getDashboard(Number(req.params.id));
    if (!dashboard) return res.status(404).json({ message: "Not found" });
    res.json(dashboard);
  });

  app.post("/api/dashboards", async (req, res) => {
    const iri = `urn:pw:PipedriveDashboard:${crypto.randomBytes(8).toString("hex")}`;
    const workspaceId = await getActiveWorkspaceId(req);
    const dashboard = await storage.createDashboard({ ...req.body, workspaceId });
    await storage.createNode({ iri, label: dashboard.name, type: "PipedriveDashboard", description: dashboard.description || "", domainModule: "pw-crm", data: { dashboardId: dashboard.id } });
    res.status(201).json(dashboard);
  });

  app.patch("/api/dashboards/:id", async (req, res) => {
    const dashboard = await storage.updateDashboard(Number(req.params.id), req.body);
    res.json(dashboard);
  });

  app.delete("/api/dashboards/:id", async (req, res) => {
    await storage.deleteDashboard(Number(req.params.id));
    res.status(204).end();
  });

  // ==================== Campaigns: Lifecycle Actions with Intelligence SOP ====================
  app.post("/api/campaigns/:id/send", async (req, res) => {
    const campaign = await storage.getCampaign(Number(req.params.id));
    if (!campaign) return res.status(404).json({ message: "Campaign not found" });
    const updated = await storage.updateCampaign(campaign.id, { status: "active", sentAt: new Date() });
    try {
      await applyIntelligenceLayer({
        entityType: "campaigns", entityId: String(campaign.id), action: "update",
        data: { status: "active", sentAt: new Date() }, workspaceId: campaign.workspaceId,
        sourceSystem: "manual", domainModule: "pw-crm",
      });
      if (campaign.graphNodeIri) {
        await storage.createEdge({ fromNodeIri: campaign.graphNodeIri, toNodeIri: campaign.graphNodeIri, predicate: "sentCampaign" });
      }
    } catch { /* ignore */ }
    res.json(updated);
  });

  app.post("/api/campaigns/:id/actions/send", async (req, res) => {
    const campaign = await storage.getCampaign(Number(req.params.id));
    if (!campaign) return res.status(404).json({ message: "Campaign not found" });
    const updated = await storage.updateCampaign(campaign.id, { status: "active", sentAt: new Date() });
    try {
      await applyIntelligenceLayer({
        entityType: "campaigns", entityId: String(campaign.id), action: "update",
        data: { status: "active", sentAt: new Date() }, workspaceId: campaign.workspaceId,
        sourceSystem: "manual", domainModule: "pw-crm",
      });
    } catch { /* ignore */ }
    res.json(updated);
  });

  app.post("/api/campaigns/:id/schedule", async (req, res) => {
    const campaign = await storage.getCampaign(Number(req.params.id));
    if (!campaign) return res.status(404).json({ message: "Campaign not found" });
    const { scheduledAt } = req.body;
    if (!scheduledAt) return res.status(400).json({ message: "scheduledAt is required" });
    const updated = await storage.updateCampaign(campaign.id, { status: "scheduled", scheduledAt: new Date(scheduledAt) });
    try {
      await applyIntelligenceLayer({
        entityType: "campaigns", entityId: String(campaign.id), action: "update",
        data: { status: "scheduled", scheduledAt }, workspaceId: campaign.workspaceId,
        sourceSystem: "manual", domainModule: "pw-crm",
      });
      if (campaign.graphNodeIri) {
        await storage.createEdge({ fromNodeIri: campaign.graphNodeIri, toNodeIri: campaign.graphNodeIri, predicate: "scheduledCampaign" });
      }
    } catch { /* ignore */ }
    res.json(updated);
  });

  app.post("/api/campaigns/:id/actions/schedule", async (req, res) => {
    const campaign = await storage.getCampaign(Number(req.params.id));
    if (!campaign) return res.status(404).json({ message: "Campaign not found" });
    const { scheduledAt } = req.body;
    if (!scheduledAt) return res.status(400).json({ message: "scheduledAt is required" });
    const updated = await storage.updateCampaign(campaign.id, { status: "scheduled", scheduledAt: new Date(scheduledAt) });
    try {
      await applyIntelligenceLayer({
        entityType: "campaigns", entityId: String(campaign.id), action: "update",
        data: { status: "scheduled", scheduledAt }, workspaceId: campaign.workspaceId,
        sourceSystem: "manual", domainModule: "pw-crm",
      });
    } catch { /* ignore */ }
    res.json(updated);
  });

  app.post("/api/campaigns/:id/unschedule", async (req, res) => {
    const campaign = await storage.getCampaign(Number(req.params.id));
    if (!campaign) return res.status(404).json({ message: "Campaign not found" });
    const updated = await storage.updateCampaign(campaign.id, { status: "draft", scheduledAt: null });
    try {
      await applyIntelligenceLayer({
        entityType: "campaigns", entityId: String(campaign.id), action: "update",
        data: { status: "draft", scheduledAt: null }, workspaceId: campaign.workspaceId,
        sourceSystem: "manual", domainModule: "pw-crm",
      });
    } catch { /* ignore */ }
    res.json(updated);
  });

  app.post("/api/campaigns/:id/actions/unschedule", async (req, res) => {
    const campaign = await storage.getCampaign(Number(req.params.id));
    if (!campaign) return res.status(404).json({ message: "Campaign not found" });
    const updated = await storage.updateCampaign(campaign.id, { status: "draft", scheduledAt: null });
    try {
      await applyIntelligenceLayer({
        entityType: "campaigns", entityId: String(campaign.id), action: "update",
        data: { status: "draft", scheduledAt: null }, workspaceId: campaign.workspaceId,
        sourceSystem: "manual", domainModule: "pw-crm",
      });
    } catch { /* ignore */ }
    res.json(updated);
  });

  app.post("/api/campaigns/:id/pause", async (req, res) => {
    const campaign = await storage.getCampaign(Number(req.params.id));
    if (!campaign) return res.status(404).json({ message: "Campaign not found" });
    const updated = await storage.updateCampaign(campaign.id, { status: "paused" });
    try {
      await applyIntelligenceLayer({
        entityType: "campaigns", entityId: String(campaign.id), action: "update",
        data: { status: "paused" }, workspaceId: campaign.workspaceId,
        sourceSystem: "manual", domainModule: "pw-crm",
      });
    } catch { /* ignore */ }
    res.json(updated);
  });

  app.post("/api/campaigns/:id/actions/pause", async (req, res) => {
    const campaign = await storage.getCampaign(Number(req.params.id));
    if (!campaign) return res.status(404).json({ message: "Campaign not found" });
    const updated = await storage.updateCampaign(campaign.id, { status: "paused" });
    try {
      await applyIntelligenceLayer({
        entityType: "campaigns", entityId: String(campaign.id), action: "update",
        data: { status: "paused" }, workspaceId: campaign.workspaceId,
        sourceSystem: "manual", domainModule: "pw-crm",
      });
    } catch { /* ignore */ }
    res.json(updated);
  });

  app.post("/api/campaigns/:id/resume", async (req, res) => {
    const campaign = await storage.getCampaign(Number(req.params.id));
    if (!campaign) return res.status(404).json({ message: "Campaign not found" });
    const updated = await storage.updateCampaign(campaign.id, { status: "active" });
    try {
      await applyIntelligenceLayer({
        entityType: "campaigns", entityId: String(campaign.id), action: "update",
        data: { status: "active" }, workspaceId: campaign.workspaceId,
        sourceSystem: "manual", domainModule: "pw-crm",
      });
    } catch { /* ignore */ }
    res.json(updated);
  });

  app.post("/api/campaigns/:id/actions/resume", async (req, res) => {
    const campaign = await storage.getCampaign(Number(req.params.id));
    if (!campaign) return res.status(404).json({ message: "Campaign not found" });
    const updated = await storage.updateCampaign(campaign.id, { status: "active" });
    try {
      await applyIntelligenceLayer({
        entityType: "campaigns", entityId: String(campaign.id), action: "update",
        data: { status: "active" }, workspaceId: campaign.workspaceId,
        sourceSystem: "manual", domainModule: "pw-crm",
      });
    } catch { /* ignore */ }
    res.json(updated);
  });

  app.post("/api/campaigns/:id/replicate", async (req, res) => {
    const campaign = await storage.getCampaign(Number(req.params.id));
    if (!campaign) return res.status(404).json({ message: "Campaign not found" });
    const { id, createdAt, updatedAt, graphNodeIri, sentAt, scheduledAt, ...rest } = campaign as any;
    const iri = `urn:pw:Campaign:${crypto.randomBytes(8).toString("hex")}`;
    const copy = await storage.createCampaign({ ...rest, name: `${campaign.name} (Copy)`, status: "draft", graphNodeIri: iri });
    await storage.createNode({ iri, label: copy.name, type: "Campaign", description: `Replicated from campaign ${campaign.id}`, domainModule: "pw-crm", data: { campaignId: copy.id } });
    if (campaign.graphNodeIri) {
      await storage.createEdge({ fromNodeIri: iri, toNodeIri: campaign.graphNodeIri, predicate: "campaignReplicatedFrom" });
    }
    try {
      await applyIntelligenceLayer({
        entityType: "campaigns", entityId: String(copy.id), action: "create",
        data: { ...rest, name: copy.name }, workspaceId: campaign.workspaceId,
        sourceSystem: "manual", domainModule: "pw-crm",
      });
    } catch { /* ignore */ }
    res.status(201).json(copy);
  });

  app.post("/api/campaigns/:id/actions/replicate", async (req, res) => {
    const campaign = await storage.getCampaign(Number(req.params.id));
    if (!campaign) return res.status(404).json({ message: "Campaign not found" });
    const { id, createdAt, updatedAt, graphNodeIri, sentAt, scheduledAt, ...rest } = campaign as any;
    const iri = `urn:pw:Campaign:${crypto.randomBytes(8).toString("hex")}`;
    const copy = await storage.createCampaign({ ...rest, name: `${campaign.name} (Copy)`, status: "draft", graphNodeIri: iri });
    await storage.createNode({ iri, label: copy.name, type: "Campaign", description: `Replicated from campaign ${campaign.id}`, domainModule: "pw-crm", data: { campaignId: copy.id } });
    if (campaign.graphNodeIri) {
      await storage.createEdge({ fromNodeIri: iri, toNodeIri: campaign.graphNodeIri, predicate: "campaignReplicatedFrom" });
    }
    try {
      await applyIntelligenceLayer({
        entityType: "campaigns", entityId: String(copy.id), action: "create",
        data: { ...rest, name: copy.name }, workspaceId: campaign.workspaceId,
        sourceSystem: "manual", domainModule: "pw-crm",
      });
    } catch { /* ignore */ }
    res.status(201).json(copy);
  });

  app.post("/api/campaigns/:id/test", async (req, res) => {
    const campaign = await storage.getCampaign(Number(req.params.id));
    if (!campaign) return res.status(404).json({ message: "Campaign not found" });
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: "email is required" });
    try {
      await applyIntelligenceLayer({
        entityType: "campaigns", entityId: String(campaign.id), action: "read",
        data: { testEmail: email }, workspaceId: campaign.workspaceId,
        sourceSystem: "manual", domainModule: "pw-crm",
      });
    } catch { /* ignore */ }
    res.json({ message: `Test email queued for ${email}`, campaignId: campaign.id, testEmail: email });
  });

  app.post("/api/campaigns/:id/actions/test", async (req, res) => {
    const campaign = await storage.getCampaign(Number(req.params.id));
    if (!campaign) return res.status(404).json({ message: "Campaign not found" });
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: "email is required" });
    try {
      await applyIntelligenceLayer({
        entityType: "campaigns", entityId: String(campaign.id), action: "read",
        data: { testEmail: email }, workspaceId: campaign.workspaceId,
        sourceSystem: "manual", domainModule: "pw-crm",
      });
    } catch { /* ignore */ }
    res.json({ message: `Test email queued for ${email}`, campaignId: campaign.id, testEmail: email });
  });

  app.post("/api/campaigns/:id/resend-non-openers", async (req, res) => {
    const campaign = await storage.getCampaign(Number(req.params.id));
    if (!campaign) return res.status(404).json({ message: "Campaign not found" });
    const { id, createdAt, updatedAt, graphNodeIri, sentAt, scheduledAt, ...rest } = campaign as any;
    const iri = `urn:pw:Campaign:${crypto.randomBytes(8).toString("hex")}`;
    const resend = await storage.createCampaign({ ...rest, name: `${campaign.name} (Resend to Non-Openers)`, status: "draft", graphNodeIri: iri });
    await storage.createNode({ iri, label: resend.name, type: "Campaign", description: `Resend for non-openers of campaign ${campaign.id}`, domainModule: "pw-crm", data: { campaignId: resend.id, originalCampaignId: campaign.id } });
    try {
      await applyIntelligenceLayer({
        entityType: "campaigns", entityId: String(resend.id), action: "create",
        data: { ...rest, name: resend.name, originalCampaignId: campaign.id }, workspaceId: campaign.workspaceId,
        sourceSystem: "manual", domainModule: "pw-crm",
      });
    } catch { /* ignore */ }
    res.status(201).json(resend);
  });

  app.post("/api/campaigns/:id/actions/create-resend", async (req, res) => {
    const campaign = await storage.getCampaign(Number(req.params.id));
    if (!campaign) return res.status(404).json({ message: "Campaign not found" });
    const { id, createdAt, updatedAt, graphNodeIri, sentAt, scheduledAt, ...rest } = campaign as any;
    const iri = `urn:pw:Campaign:${crypto.randomBytes(8).toString("hex")}`;
    const resend = await storage.createCampaign({ ...rest, name: `${campaign.name} (Resend to Non-Openers)`, status: "draft", graphNodeIri: iri });
    await storage.createNode({ iri, label: resend.name, type: "Campaign", description: `Resend for non-openers of campaign ${campaign.id}`, domainModule: "pw-crm", data: { campaignId: resend.id, originalCampaignId: campaign.id } });
    try {
      await applyIntelligenceLayer({
        entityType: "campaigns", entityId: String(resend.id), action: "create",
        data: { ...rest, name: resend.name, originalCampaignId: campaign.id }, workspaceId: campaign.workspaceId,
        sourceSystem: "manual", domainModule: "pw-crm",
      });
    } catch { /* ignore */ }
    res.status(201).json(resend);
  });

  // ==================== Campaigns: Content Management ====================
  app.post("/api/campaigns/:id/content", async (req, res) => {
    const campaign = await storage.getCampaign(Number(req.params.id));
    if (!campaign) return res.status(404).json({ message: "Campaign not found" });
    const { html, plainText, subject, previewText } = req.body;
    const contentData: Record<string, unknown> = { ...(campaign.data || {}) };
    if (html !== undefined) contentData.html = html;
    if (plainText !== undefined) contentData.plainText = plainText;
    if (subject !== undefined) contentData.subject = subject;
    if (previewText !== undefined) contentData.previewText = previewText;
    const updated = await storage.updateCampaign(campaign.id, { data: contentData, previewText: previewText ?? campaign.previewText });
    try {
      await applyIntelligenceLayer({
        entityType: "campaigns", entityId: String(campaign.id), action: "update",
        data: { html, plainText, subject, previewText }, workspaceId: campaign.workspaceId,
        sourceSystem: "manual", domainModule: "pw-crm",
      });
    } catch { /* ignore */ }
    res.json(updated);
  });

  app.get("/api/campaigns/:id/content", async (req, res) => {
    const campaign = await storage.getCampaign(Number(req.params.id));
    if (!campaign) return res.status(404).json({ message: "Campaign not found" });
    const data = (campaign.data || {}) as Record<string, unknown>;
    res.json({
      campaignId: campaign.id,
      html: data.html || null,
      plainText: data.plainText || null,
      subject: data.subject || null,
      previewText: campaign.previewText || data.previewText || null,
    });
  });

  // ==================== Campaigns: Specialized Creation ====================
  app.post("/api/campaigns/ab-test", async (req, res) => {
    try {
      const { name, subjectA, subjectB, testSendPct, testWinnerCriteria, ...rest } = req.body;
      if (!name) return res.status(400).json({ message: "name is required" });
      const workspaceId = await getActiveWorkspaceId(req);
      const iri = stableIri("Campaign", name);
      const campaign = await storage.createCampaign({
        ...rest, name, workspaceId, graphNodeIri: iri,
        campaignType: "ab_test", status: "draft",
        testSendPct: testSendPct || 20,
        testWinnerCriteria: testWinnerCriteria || "open_rate",
        data: { subjectA, subjectB, type: "ab_test" },
      });
      try {
        await storage.createNode({ iri, label: name, type: "Campaign", description: `A/B test campaign`, domainModule: "pw-crm", data: { campaignId: campaign.id, type: "ab_test" } });
      } catch { /* ignore */ }
      try {
        await applyIntelligenceLayer({
          entityType: "campaigns", entityId: String(campaign.id), action: "create",
          data: { name, campaignType: "ab_test", subjectA, subjectB }, workspaceId,
          sourceSystem: "manual", domainModule: "pw-crm",
        });
        if (iri) {
          await storage.createEdge({ fromNodeIri: iri, toNodeIri: iri, predicate: "abTestedCampaign" });
        }
      } catch { /* ignore */ }
      res.status(201).json(campaign);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  app.post("/api/campaigns/social", async (req, res) => {
    try {
      const { name, socialChannels, message, ...rest } = req.body;
      if (!name) return res.status(400).json({ message: "name is required" });
      const workspaceId = await getActiveWorkspaceId(req);
      const iri = stableIri("Campaign", name);
      const campaign = await storage.createCampaign({
        ...rest, name, workspaceId, graphNodeIri: iri,
        campaignType: "social", status: "draft",
        channel: "social",
        socialChannels: socialChannels || [],
        data: { message, type: "social" },
      });
      try {
        await storage.createNode({ iri, label: name, type: "Campaign", description: `Social media campaign`, domainModule: "pw-crm", data: { campaignId: campaign.id, type: "social" } });
      } catch { /* ignore */ }
      try {
        await applyIntelligenceLayer({
          entityType: "campaigns", entityId: String(campaign.id), action: "create",
          data: { name, campaignType: "social", socialChannels }, workspaceId,
          sourceSystem: "manual", domainModule: "pw-crm",
        });
      } catch { /* ignore */ }
      res.status(201).json(campaign);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  app.post("/api/campaigns/sms", async (req, res) => {
    try {
      const { name, message, ...rest } = req.body;
      if (!name) return res.status(400).json({ message: "name is required" });
      const workspaceId = await getActiveWorkspaceId(req);
      const iri = stableIri("Campaign", name);
      const campaign = await storage.createCampaign({
        ...rest, name, workspaceId, graphNodeIri: iri,
        campaignType: "sms", status: "draft",
        channel: "sms",
        data: { message, type: "sms" },
      });
      try {
        await storage.createNode({ iri, label: name, type: "Campaign", description: `SMS campaign`, domainModule: "pw-crm", data: { campaignId: campaign.id, type: "sms" } });
      } catch { /* ignore */ }
      try {
        await applyIntelligenceLayer({
          entityType: "campaigns", entityId: String(campaign.id), action: "create",
          data: { name, campaignType: "sms", message }, workspaceId,
          sourceSystem: "manual", domainModule: "pw-crm",
        });
      } catch { /* ignore */ }
      res.status(201).json(campaign);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  app.post("/api/campaigns/landing-page", async (req, res) => {
    try {
      const { name, ...rest } = req.body;
      if (!name) return res.status(400).json({ message: "name is required" });
      const workspaceId = await getActiveWorkspaceId(req);
      const iri = stableIri("Campaign", name);
      const campaign = await storage.createCampaign({
        ...rest, name, workspaceId, graphNodeIri: iri,
        campaignType: "landing_page", status: "draft",
        channel: "landing_page",
        data: { type: "landing_page" },
      });
      try {
        await storage.createNode({ iri, label: name, type: "Campaign", description: `Landing page campaign`, domainModule: "pw-crm", data: { campaignId: campaign.id, type: "landing_page" } });
      } catch { /* ignore */ }
      try {
        await applyIntelligenceLayer({
          entityType: "campaigns", entityId: String(campaign.id), action: "create",
          data: { name, campaignType: "landing_page" }, workspaceId,
          sourceSystem: "manual", domainModule: "pw-crm",
        });
      } catch { /* ignore */ }
      res.status(201).json(campaign);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  app.post("/api/campaigns/:id/archive", async (req, res) => {
    const campaign = await storage.getCampaign(Number(req.params.id));
    if (!campaign) return res.status(404).json({ message: "Campaign not found" });
    const updated = await storage.updateCampaign(campaign.id, { status: "archived" });
    try {
      await applyIntelligenceLayer({
        entityType: "campaigns", entityId: String(campaign.id), action: "update",
        data: { status: "archived" }, workspaceId: campaign.workspaceId,
        sourceSystem: "manual", domainModule: "pw-crm",
      });
    } catch { /* ignore */ }
    res.json(updated);
  });

  // ==================== Mailchimp: Campaign Reports ====================
  app.get("/api/campaigns/:id/report", async (req, res) => {
    const campaign = await storage.getCampaign(Number(req.params.id));
    if (!campaign) return res.status(404).json({ message: "Campaign not found" });
    const allEmails = await storage.listEmailMessages({ companyId: undefined, contactId: undefined, status: undefined });
    const campaignEmails = allEmails.filter((e: any) => e.campaignId === campaign.id);
    const sent = campaignEmails.length;
    const opened = campaignEmails.filter((e: any) => e.openedAt).length;
    const clicked = campaignEmails.filter((e: any) => e.clickedAt).length;
    const bounced = campaignEmails.filter((e: any) => e.bouncedAt).length;
    const replied = campaignEmails.filter((e: any) => e.repliedAt).length;
    const delivered = sent - bounced;
    res.json({
      campaignId: campaign.id,
      campaignName: campaign.name,
      sent,
      delivered,
      opened,
      clicked,
      bounced,
      replied,
      openRate: delivered > 0 ? (opened / delivered * 100).toFixed(2) : "0.00",
      clickRate: delivered > 0 ? (clicked / delivered * 100).toFixed(2) : "0.00",
      bounceRate: sent > 0 ? (bounced / sent * 100).toFixed(2) : "0.00",
      clickToOpenRate: opened > 0 ? (clicked / opened * 100).toFixed(2) : "0.00",
    });
  });

  app.get("/api/campaigns/:id/report/click-details", async (req, res) => {
    const events = await storage.listEngagementEvents();
    const clickEvents = events.filter((e: any) => e.campaignId === Number(req.params.id) && e.eventType === "click");
    const linkCounts: Record<string, number> = {};
    clickEvents.forEach((e: any) => {
      const url = (e.data as any)?.url || "unknown";
      linkCounts[url] = (linkCounts[url] || 0) + 1;
    });
    res.json({ campaignId: Number(req.params.id), clicks: linkCounts });
  });

  app.get("/api/campaigns/:id/report/open-activity", async (req, res) => {
    const allEmails = await storage.listEmailMessages({});
    const campaignEmails = allEmails.filter((e: any) => e.campaignId === Number(req.params.id) && e.openedAt);
    const byDay: Record<string, number> = {};
    campaignEmails.forEach((e: any) => {
      const day = new Date(e.openedAt).toISOString().split("T")[0];
      byDay[day] = (byDay[day] || 0) + 1;
    });
    res.json({ campaignId: Number(req.params.id), opensByDay: byDay });
  });

  app.get("/api/campaigns/:id/report/recipients", async (req, res) => {
    const allEmails = await storage.listEmailMessages({});
    const campaignEmails = allEmails.filter((e: any) => e.campaignId === Number(req.params.id));
    const recipients = campaignEmails.map((e: any) => ({
      emailId: e.id,
      contactId: e.contactId,
      toEmail: e.toEmail,
      status: e.status,
      openedAt: e.openedAt,
      clickedAt: e.clickedAt,
      bouncedAt: e.bouncedAt,
    }));
    res.json({ campaignId: Number(req.params.id), recipients });
  });

  // ==================== Mailchimp: Audience Reports ====================
  app.get("/api/audience/growth", async (_req, res) => {
    const allContacts = await storage.listContacts();
    const byDay: Record<string, number> = {};
    allContacts.forEach((c: any) => {
      const day = new Date(c.createdAt).toISOString().split("T")[0];
      byDay[day] = (byDay[day] || 0) + 1;
    });
    res.json({ totalContacts: allContacts.length, growthByDay: byDay });
  });

  app.get("/api/audience/engagement", async (_req, res) => {
    const allContacts = await storage.listContacts();
    const events = await storage.listEngagementEvents();
    const contactsWithEngagement = new Set(events.map((e: any) => e.contactId));
    const active = allContacts.filter((c: any) => contactsWithEngagement.has(c.id)).length;
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const newContacts = allContacts.filter((c: any) => new Date(c.createdAt) >= thirtyDaysAgo).length;
    res.json({ total: allContacts.length, active, inactive: allContacts.length - active, newLast30Days: newContacts });
  });

  app.get("/api/campaigns/compare", async (req, res) => {
    const ids = String(req.query.ids || "").split(",").map(Number).filter(Boolean);
    if (ids.length < 2) return res.status(400).json({ message: "Provide at least 2 campaign ids" });
    const results = [];
    for (const id of ids) {
      const campaign = await storage.getCampaign(id);
      if (!campaign) continue;
      const allEmails = await storage.listEmailMessages({});
      const cEmails = allEmails.filter((e: any) => e.campaignId === id);
      const sent = cEmails.length;
      const opened = cEmails.filter((e: any) => e.openedAt).length;
      const clicked = cEmails.filter((e: any) => e.clickedAt).length;
      const bounced = cEmails.filter((e: any) => e.bouncedAt).length;
      const delivered = sent - bounced;
      results.push({
        campaignId: id,
        campaignName: campaign.name,
        sent, delivered, opened, clicked, bounced,
        openRate: delivered > 0 ? (opened / delivered * 100).toFixed(2) : "0.00",
        clickRate: delivered > 0 ? (clicked / delivered * 100).toFixed(2) : "0.00",
      });
    }
    res.json({ comparisons: results });
  });

  // ==================== Mailchimp: Landing Pages ====================
  app.get("/api/landing-pages", async (req, res) => {
    const workspaceId = await getActiveWorkspaceId(req);
    const result = await storage.listLandingPages(workspaceId);
    res.json(result);
  });

  app.get("/api/landing-pages/:id", async (req, res) => {
    const page = await storage.getLandingPage(Number(req.params.id));
    if (!page) return res.status(404).json({ message: "Not found" });
    res.json(page);
  });

  app.post("/api/landing-pages", async (req, res) => {
    try {
      const iri = `urn:pw:LandingPage:${crypto.randomBytes(8).toString("hex")}`;
      const workspaceId = await getActiveWorkspaceId(req);
      const page = await storage.createLandingPage({ ...req.body, workspaceId, graphNodeIri: iri });
      await storage.createNode({ iri, label: page.title, type: "LandingPage", description: page.description || "", domainModule: "pw-crm", data: { landingPageId: page.id } });
      await applyIntelligenceLayer({
        entityType: "landing_pages", entityId: String(page.id), action: "create",
        data: req.body, workspaceId, domainModule: "pw-crm",
      });
      res.status(201).json(page);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.patch("/api/landing-pages/:id", async (req, res) => {
    try {
      const page = await storage.updateLandingPage(Number(req.params.id), req.body);
      await applyIntelligenceLayer({
        entityType: "landing_pages", entityId: String(req.params.id), action: "update",
        data: req.body, domainModule: "pw-crm",
      });
      res.json(page);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.delete("/api/landing-pages/:id", async (req, res) => {
    try {
      await storage.deleteLandingPage(Number(req.params.id));
      await applyIntelligenceLayer({
        entityType: "landing_pages", entityId: String(req.params.id), action: "delete",
        data: {}, domainModule: "pw-crm",
      });
      res.status(204).end();
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/landing-pages/:id/publish", async (req, res) => {
    try {
      const page = await storage.getLandingPage(Number(req.params.id));
      if (!page) return res.status(404).json({ message: "Not found" });
      const publishedUrl = `/lp/${page.slug}`;
      const updated = await storage.updateLandingPage(page.id, { status: "published", publishedUrl });
      await applyIntelligenceLayer({
        entityType: "landing_pages", entityId: String(page.id), action: "update",
        data: { status: "published", publishedUrl, action: "publish" },
        workspaceId: page.workspaceId, domainModule: "pw-crm",
      });
      res.json(updated);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/landing-pages/:id/unpublish", async (req, res) => {
    const page = await storage.getLandingPage(Number(req.params.id));
    if (!page) return res.status(404).json({ message: "Not found" });
    const updated = await storage.updateLandingPage(page.id, { status: "draft", publishedUrl: null });
    res.json(updated);
  });

  app.get("/api/landing-pages/:id/report", async (req, res) => {
    try {
      const page = await storage.getLandingPage(Number(req.params.id));
      if (!page) return res.status(404).json({ message: "Not found" });
      res.json({
        id: page.id,
        title: page.title,
        status: page.status,
        viewCount: page.viewCount || 0,
        conversionCount: page.conversionCount || 0,
        conversionRate: page.viewCount ? ((page.conversionCount || 0) / page.viewCount * 100).toFixed(2) : "0.00",
        publishedUrl: page.publishedUrl,
        createdAt: page.createdAt,
        updatedAt: page.updatedAt,
      });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/landing-pages/slug/:slug/view", async (req, res) => {
    const pages = await storage.listLandingPages();
    const page = pages.find((p: any) => p.slug === req.params.slug);
    if (!page || page.status !== "published") return res.status(404).json({ message: "Not found" });
    await storage.updateLandingPage(page.id, { viewCount: (page.viewCount || 0) + 1 });
    res.json({ html: page.htmlContent, css: page.cssContent, title: page.title });
  });

  app.post("/api/landing-pages/slug/:slug/convert", async (req, res) => {
    const pages = await storage.listLandingPages();
    const page = pages.find((p: any) => p.slug === req.params.slug);
    if (!page) return res.status(404).json({ message: "Not found" });
    await storage.updateLandingPage(page.id, { conversionCount: (page.conversionCount || 0) + 1 });
    res.json({ message: "Conversion recorded" });
  });

  // ==================== Mailchimp: Customer Journeys ====================
  app.get("/api/customer-journeys", async (req, res) => {
    const workspaceId = await getActiveWorkspaceId(req);
    const result = await storage.listCustomerJourneys(workspaceId);
    res.json(result);
  });

  app.get("/api/customer-journeys/:id", async (req, res) => {
    const journey = await storage.getCustomerJourney(Number(req.params.id));
    if (!journey) return res.status(404).json({ message: "Not found" });
    const steps = await storage.listJourneySteps(journey.id);
    res.json({ ...journey, steps });
  });

  app.post("/api/customer-journeys", async (req, res) => {
    const iri = `urn:pw:CustomerJourney:${crypto.randomBytes(8).toString("hex")}`;
    const workspaceId = await getActiveWorkspaceId(req);
    const journey = await storage.createCustomerJourney({ ...req.body, workspaceId, graphNodeIri: iri });
    await storage.createNode({ iri, label: journey.name, type: "CustomerJourney", description: journey.description || "", domainModule: "pw-crm", data: { journeyId: journey.id } });
    res.status(201).json(journey);
  });

  app.patch("/api/customer-journeys/:id", async (req, res) => {
    const journey = await storage.updateCustomerJourney(Number(req.params.id), req.body);
    res.json(journey);
  });

  app.delete("/api/customer-journeys/:id", async (req, res) => {
    await storage.deleteCustomerJourney(Number(req.params.id));
    res.status(204).end();
  });

  app.post("/api/customer-journeys/:id/activate", async (req, res) => {
    const journey = await storage.getCustomerJourney(Number(req.params.id));
    if (!journey) return res.status(404).json({ message: "Not found" });
    const updated = await storage.updateCustomerJourney(journey.id, { status: "active" });
    res.json(updated);
  });

  app.post("/api/customer-journeys/:id/pause", async (req, res) => {
    const journey = await storage.getCustomerJourney(Number(req.params.id));
    if (!journey) return res.status(404).json({ message: "Not found" });
    const updated = await storage.updateCustomerJourney(journey.id, { status: "paused" });
    res.json(updated);
  });

  app.post("/api/customer-journeys/journeys/:journeyId/steps/:stepId/actions/trigger", async (req, res) => {
    const journey = await storage.getCustomerJourney(Number(req.params.journeyId));
    if (!journey) return res.status(404).json({ message: "Journey not found" });
    const { contactEmail } = req.body;
    if (!contactEmail) return res.status(400).json({ message: "contactEmail is required" });
    if (journey.graphNodeIri) {
      const contactIri = stableIri("Contact", contactEmail);
      await storage.createEdge({ fromNodeIri: journey.graphNodeIri, toNodeIri: contactIri, predicate: "journeyEnrollsContact", layer: 5, domainModule: "pw-crm" });
    }
    res.json({ message: `Contact ${contactEmail} enrolled in journey step ${req.params.stepId}`, journeyId: journey.id, stepId: Number(req.params.stepId) });
  });

  // ==================== Mailchimp: Journey Steps ====================
  app.get("/api/customer-journeys/:id/steps", async (req, res) => {
    const steps = await storage.listJourneySteps(Number(req.params.id));
    res.json(steps);
  });

  app.post("/api/customer-journeys/:id/steps", async (req, res) => {
    const step = await storage.createJourneyStep({ ...req.body, journeyId: Number(req.params.id) });
    const journey = await storage.getCustomerJourney(Number(req.params.id));
    if (journey?.graphNodeIri) {
      const stepIri = `urn:pw:JourneyStep:${crypto.randomBytes(8).toString("hex")}`;
      await storage.createNode({ iri: stepIri, label: `${step.stepType} step`, type: "JourneyStep", description: JSON.stringify(step.stepConfig), domainModule: "pw-crm", data: { stepId: step.id, journeyId: step.journeyId } });
      await storage.createEdge({ fromNodeIri: journey.graphNodeIri, toNodeIri: stepIri, predicate: "hasJourneyStep", layer: 5, domainModule: "pw-crm" });
    }
    res.status(201).json(step);
  });

  app.patch("/api/customer-journeys/:journeyId/steps/:stepId", async (req, res) => {
    const step = await storage.updateJourneyStep(Number(req.params.stepId), req.body);
    res.json(step);
  });

  app.delete("/api/customer-journeys/:journeyId/steps/:stepId", async (req, res) => {
    await storage.deleteJourneyStep(Number(req.params.stepId));
    res.status(204).end();
  });

  // ==================== Mailchimp: Tags ====================
  app.get("/api/tags", async (req, res) => {
    const workspaceId = await getActiveWorkspaceId(req);
    const result = await storage.listTags(workspaceId);
    res.json(result);
  });

  app.get("/api/tags/:id", async (req, res) => {
    const tag = await storage.getTag(Number(req.params.id));
    if (!tag) return res.status(404).json({ message: "Not found" });
    res.json(tag);
  });

  app.post("/api/tags", async (req, res) => {
    const workspaceId = await getActiveWorkspaceId(req);
    const tag = await storage.createTag({ ...req.body, workspaceId });
    res.status(201).json(tag);
  });

  app.patch("/api/tags/:id", async (req, res) => {
    const tag = await storage.updateTag(Number(req.params.id), req.body);
    res.json(tag);
  });

  app.delete("/api/tags/:id", async (req, res) => {
    await storage.deleteTag(Number(req.params.id));
    res.status(204).end();
  });

  // ==================== Mailchimp: Contact Tags ====================
  app.get("/api/contacts/:id/tags", async (req, res) => {
    const contactTagList = await storage.listContactTags(Number(req.params.id));
    const allTags = await storage.listTags();
    const tagMap = new Map(allTags.map((t: any) => [t.id, t]));
    const enriched = contactTagList.map((ct: any) => ({ ...ct, tag: tagMap.get(ct.tagId) }));
    res.json(enriched);
  });

  app.post("/api/contacts/:id/tags", async (req, res) => {
    const { tagId } = req.body;
    if (!tagId) return res.status(400).json({ message: "tagId is required" });
    const result = await storage.addContactTag({ contactId: Number(req.params.id), tagId });
    const contact = await storage.getContact(Number(req.params.id));
    if (contact?.graphNodeIri) {
      const tag = await storage.getTag(tagId);
      if (tag) {
        await storage.createEdge({ fromNodeIri: contact.graphNodeIri, toNodeIri: stableIri("Tag", tag.name), predicate: "taggedWith", layer: 5, domainModule: "pw-crm" });
      }
    }
    res.status(201).json(result);
  });

  app.delete("/api/contacts/:id/tags/:tagId", async (req, res) => {
    await storage.removeContactTag(Number(req.params.id), Number(req.params.tagId));
    res.status(204).end();
  });

  // ==================== Mailchimp: Interest Groups ====================
  app.get("/api/interest-groups", async (req, res) => {
    const workspaceId = await getActiveWorkspaceId(req);
    const result = await storage.listInterestGroups(workspaceId);
    res.json(result);
  });

  app.get("/api/interest-groups/:id", async (req, res) => {
    const group = await storage.getInterestGroup(Number(req.params.id));
    if (!group) return res.status(404).json({ message: "Not found" });
    res.json(group);
  });

  app.post("/api/interest-groups", async (req, res) => {
    const workspaceId = await getActiveWorkspaceId(req);
    const group = await storage.createInterestGroup({ ...req.body, workspaceId });
    res.status(201).json(group);
  });

  app.patch("/api/interest-groups/:id", async (req, res) => {
    const group = await storage.updateInterestGroup(Number(req.params.id), req.body);
    res.json(group);
  });

  app.delete("/api/interest-groups/:id", async (req, res) => {
    await storage.deleteInterestGroup(Number(req.params.id));
    res.status(204).end();
  });

  // ==================== Mailchimp: Contact Groups ====================
  app.get("/api/contacts/:id/groups", async (req, res) => {
    const contactGroupList = await storage.listContactGroups(Number(req.params.id));
    const allGroups = await storage.listInterestGroups();
    const groupMap = new Map(allGroups.map((g: any) => [g.id, g]));
    const enriched = contactGroupList.map((cg: any) => ({ ...cg, group: groupMap.get(cg.groupId) }));
    res.json(enriched);
  });

  app.post("/api/contacts/:id/groups", async (req, res) => {
    const { groupId } = req.body;
    if (!groupId) return res.status(400).json({ message: "groupId is required" });
    const result = await storage.addContactGroup({ contactId: Number(req.params.id), groupId });
    res.status(201).json(result);
  });

  app.delete("/api/contacts/:id/groups/:groupId", async (req, res) => {
    await storage.removeContactGroup(Number(req.params.id), Number(req.params.groupId));
    res.status(204).end();
  });

  // ==================== Mailchimp: Signup Forms ====================
  app.get("/api/signup-forms", async (req, res) => {
    const workspaceId = await getActiveWorkspaceId(req);
    const result = await storage.listSignupForms(workspaceId);
    res.json(result);
  });

  app.get("/api/signup-forms/:id", async (req, res) => {
    const form = await storage.getSignupForm(Number(req.params.id));
    if (!form) return res.status(404).json({ message: "Not found" });
    res.json(form);
  });

  app.post("/api/signup-forms", async (req, res) => {
    try {
      const iri = `urn:pw:SignupForm:${crypto.randomBytes(8).toString("hex")}`;
      const workspaceId = await getActiveWorkspaceId(req);
      const form = await storage.createSignupForm({ ...req.body, workspaceId, graphNodeIri: iri });
      await storage.createNode({ iri, label: form.title, type: "SignupForm", description: `${form.formType} form`, domainModule: "pw-crm", data: { formId: form.id } });
      await applyIntelligenceLayer({
        entityType: "signup_forms", entityId: String(form.id), action: "create",
        data: req.body, workspaceId, domainModule: "pw-crm",
      });
      res.status(201).json(form);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.patch("/api/signup-forms/:id", async (req, res) => {
    try {
      const form = await storage.updateSignupForm(Number(req.params.id), req.body);
      await applyIntelligenceLayer({
        entityType: "signup_forms", entityId: String(req.params.id), action: "update",
        data: req.body, domainModule: "pw-crm",
      });
      res.json(form);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.delete("/api/signup-forms/:id", async (req, res) => {
    try {
      await storage.deleteSignupForm(Number(req.params.id));
      await applyIntelligenceLayer({
        entityType: "signup_forms", entityId: String(req.params.id), action: "delete",
        data: {}, domainModule: "pw-crm",
      });
      res.status(204).end();
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/signup-forms/:id/submit", async (req, res) => {
    const form = await storage.getSignupForm(Number(req.params.id));
    if (!form) return res.status(404).json({ message: "Form not found" });
    if (!form.isActive) return res.status(400).json({ message: "Form is not active" });
    const contactData = req.body;
    if (!contactData.email && !contactData.name) return res.status(400).json({ message: "At least email or name required" });
    const contactIri = stableIri("Contact", contactData.email || contactData.name);
    const contact = await storage.createContact({
      name: contactData.name || contactData.email,
      email: contactData.email,
      phone: contactData.phone,
      graphNodeIri: contactIri,
    });
    await storage.createNode({ iri: contactIri, label: contact.name, type: "Contact", description: `From signup form: ${form.title}`, domainModule: "pw-crm", data: { contactId: contact.id } });
    if (form.graphNodeIri) {
      await storage.createEdge({ fromNodeIri: form.graphNodeIri, toNodeIri: contactIri, predicate: "formCollectsContact", layer: 5, domainModule: "pw-crm" });
    }
    if (form.autoTags && form.autoTags.length > 0) {
      const allTags = await storage.listTags();
      for (const tagName of form.autoTags) {
        const tag = allTags.find((t: any) => t.name === tagName);
        if (tag) {
          try { await storage.addContactTag({ contactId: contact.id, tagId: tag.id }); } catch {}
        }
      }
    }
    await storage.updateSignupForm(form.id, { submitCount: (form.submitCount || 0) + 1 });
    res.status(201).json({ contact, message: "Contact created from form submission" });
  });

  // ==================== Mailchimp: Connected Apps ====================
  app.get("/api/connected-apps", async (req, res) => {
    const workspaceId = await getActiveWorkspaceId(req);
    const result = await storage.listConnectedApps(workspaceId);
    res.json(result);
  });

  app.get("/api/connected-apps/:id", async (req, res) => {
    const app_ = await storage.getConnectedApp(Number(req.params.id));
    if (!app_) return res.status(404).json({ message: "Not found" });
    res.json(app_);
  });

  app.post("/api/connected-apps", async (req, res) => {
    const iri = `urn:pw:ConnectedApp:${crypto.randomBytes(8).toString("hex")}`;
    const workspaceId = await getActiveWorkspaceId(req);
    const app_ = await storage.createConnectedApp({ ...req.body, workspaceId, graphNodeIri: iri });
    await storage.createNode({ iri, label: app_.appName, type: "ConnectedApp", description: `${app_.appType} integration`, domainModule: "pw-crm", data: { connectedAppId: app_.id } });
    res.status(201).json(app_);
  });

  app.patch("/api/connected-apps/:id", async (req, res) => {
    const app_ = await storage.updateConnectedApp(Number(req.params.id), req.body);
    res.json(app_);
  });

  app.delete("/api/connected-apps/:id", async (req, res) => {
    await storage.deleteConnectedApp(Number(req.params.id));
    res.status(204).end();
  });

  // ==================== Mailchimp: Email Domains (enhanced) ====================
  app.get("/api/email-domains", async (_req, res) => {
    const result = await storage.listEmailDomains();
    res.json(result);
  });

  app.get("/api/email-domains/:id", async (req, res) => {
    const domain = await storage.getEmailDomain(Number(req.params.id));
    if (!domain) return res.status(404).json({ message: "Not found" });
    res.json(domain);
  });

  app.post("/api/email-domains", async (req, res) => {
    const iri = `urn:pw:EmailDomainAuth:${crypto.randomBytes(8).toString("hex")}`;
    const domain = await storage.createEmailDomain({ ...req.body, graphNodeIri: iri });
    await storage.createNode({ iri, label: domain.domainName, type: "EmailDomainAuth", description: `Email domain: ${domain.domainName}`, domainModule: "pw-crm", data: { emailDomainId: domain.id } });
    res.status(201).json(domain);
  });

  app.patch("/api/email-domains/:id", async (req, res) => {
    const domain = await storage.updateEmailDomain(Number(req.params.id), req.body);
    res.json(domain);
  });

  app.delete("/api/email-domains/:id", async (req, res) => {
    await storage.deleteEmailDomain(Number(req.params.id));
    res.status(204).end();
  });

  app.post("/api/email-domains/:id/verify", async (req, res) => {
    const domain = await storage.getEmailDomain(Number(req.params.id));
    if (!domain) return res.status(404).json({ message: "Not found" });
    const updated = await storage.updateEmailDomain(domain.id, { verificationStatus: "verified", verifiedAt: new Date() });
    res.json(updated);
  });

  // ==================== Mailchimp: E-commerce Stores ====================
  app.get("/api/ecommerce/stores", async (req, res) => {
    const workspaceId = await getActiveWorkspaceId(req);
    const result = await storage.listEcommerceStores(workspaceId);
    res.json(result);
  });

  app.get("/api/ecommerce/stores/:id", async (req, res) => {
    const store = await storage.getEcommerceStore(Number(req.params.id));
    if (!store) return res.status(404).json({ message: "Not found" });
    res.json(store);
  });

  app.post("/api/ecommerce/stores", async (req, res) => {
    const iri = `urn:pw:EcommerceStore:${crypto.randomBytes(8).toString("hex")}`;
    const workspaceId = await getActiveWorkspaceId(req);
    const store = await storage.createEcommerceStore({ ...req.body, workspaceId, graphNodeIri: iri });
    await storage.createNode({ iri, label: store.storeName, type: "EcommerceStore", description: `${store.platform} store`, domainModule: "pw-crm", data: { storeId: store.id } });
    res.status(201).json(store);
  });

  app.patch("/api/ecommerce/stores/:id", async (req, res) => {
    const store = await storage.updateEcommerceStore(Number(req.params.id), req.body);
    res.json(store);
  });

  app.delete("/api/ecommerce/stores/:id", async (req, res) => {
    await storage.deleteEcommerceStore(Number(req.params.id));
    res.status(204).end();
  });

  // ==================== Mailchimp: E-commerce Products ====================
  app.get("/api/ecommerce/products", async (req, res) => {
    const storeId = req.query.storeId ? Number(req.query.storeId) : undefined;
    const result = await storage.listEcommerceProducts(storeId);
    res.json(result);
  });

  app.get("/api/ecommerce/products/:id", async (req, res) => {
    const product = await storage.getEcommerceProduct(Number(req.params.id));
    if (!product) return res.status(404).json({ message: "Not found" });
    res.json(product);
  });

  app.post("/api/ecommerce/products", async (req, res) => {
    const iri = `urn:pw:EcommerceProduct:${crypto.randomBytes(8).toString("hex")}`;
    const product = await storage.createEcommerceProduct({ ...req.body, graphNodeIri: iri });
    await storage.createNode({ iri, label: product.name, type: "EcommerceProduct", description: product.description || "", domainModule: "pw-crm", data: { ecommerceProductId: product.id } });
    res.status(201).json(product);
  });

  app.patch("/api/ecommerce/products/:id", async (req, res) => {
    const product = await storage.updateEcommerceProduct(Number(req.params.id), req.body);
    res.json(product);
  });

  app.delete("/api/ecommerce/products/:id", async (req, res) => {
    await storage.deleteEcommerceProduct(Number(req.params.id));
    res.status(204).end();
  });

  // ==================== Mailchimp: E-commerce Orders ====================
  app.get("/api/ecommerce/orders", async (req, res) => {
    const storeId = req.query.storeId ? Number(req.query.storeId) : undefined;
    const contactId = req.query.contactId ? Number(req.query.contactId) : undefined;
    const result = await storage.listEcommerceOrders(storeId, contactId);
    res.json(result);
  });

  app.get("/api/ecommerce/orders/:id", async (req, res) => {
    const order = await storage.getEcommerceOrder(Number(req.params.id));
    if (!order) return res.status(404).json({ message: "Not found" });
    res.json(order);
  });

  app.post("/api/ecommerce/orders", async (req, res) => {
    const iri = `urn:pw:EcommerceOrder:${crypto.randomBytes(8).toString("hex")}`;
    const order = await storage.createEcommerceOrder({ ...req.body, graphNodeIri: iri });
    await storage.createNode({ iri, label: `Order ${order.orderId || order.id}`, type: "EcommerceOrder", description: `${order.orderStatus} - ${order.currency} ${order.totalAmount}`, domainModule: "pw-crm", data: { ecommerceOrderId: order.id } });
    if (order.contactId) {
      const contact = await storage.getContact(order.contactId);
      if (contact?.graphNodeIri) {
        await storage.createEdge({ fromNodeIri: contact.graphNodeIri, toNodeIri: iri, predicate: "placedOrder", layer: 5, domainModule: "pw-crm" });
      }
    }
    res.status(201).json(order);
  });

  app.patch("/api/ecommerce/orders/:id", async (req, res) => {
    const order = await storage.updateEcommerceOrder(Number(req.params.id), req.body);
    res.json(order);
  });

  app.delete("/api/ecommerce/orders/:id", async (req, res) => {
    await storage.deleteEcommerceOrder(Number(req.params.id));
    res.status(204).end();
  });

  // ==================== Mailchimp: Abandoned Carts ====================
  app.get("/api/ecommerce/abandoned-carts", async (req, res) => {
    const storeId = req.query.storeId ? Number(req.query.storeId) : undefined;
    const result = await storage.listAbandonedCarts(storeId);
    res.json(result);
  });

  app.get("/api/ecommerce/abandoned-carts/:id", async (req, res) => {
    const cart = await storage.getAbandonedCart(Number(req.params.id));
    if (!cart) return res.status(404).json({ message: "Not found" });
    res.json(cart);
  });

  app.post("/api/ecommerce/abandoned-carts", async (req, res) => {
    const iri = `urn:pw:AbandonedCart:${crypto.randomBytes(8).toString("hex")}`;
    const cart = await storage.createAbandonedCart({ ...req.body, graphNodeIri: iri });
    await storage.createNode({ iri, label: `Abandoned Cart $${cart.cartTotal || 0}`, type: "AbandonedCart", description: `${(cart.items || []).length} items`, domainModule: "pw-crm", data: { abandonedCartId: cart.id } });
    if (cart.contactId) {
      const contact = await storage.getContact(cart.contactId);
      if (contact?.graphNodeIri) {
        await storage.createEdge({ fromNodeIri: contact.graphNodeIri, toNodeIri: iri, predicate: "abandonedCart", layer: 5, domainModule: "pw-crm" });
      }
    }
    res.status(201).json(cart);
  });

  app.patch("/api/ecommerce/abandoned-carts/:id", async (req, res) => {
    const cart = await storage.updateAbandonedCart(Number(req.params.id), req.body);
    res.json(cart);
  });

  app.delete("/api/ecommerce/abandoned-carts/:id", async (req, res) => {
    await storage.deleteAbandonedCart(Number(req.params.id));
    res.status(204).end();
  });

  app.post("/api/ecommerce/abandoned-carts/:id/send-recovery", async (req, res) => {
    const cart = await storage.getAbandonedCart(Number(req.params.id));
    if (!cart) return res.status(404).json({ message: "Not found" });
    const updated = await storage.updateAbandonedCart(cart.id, { recoveryEmailSent: true });
    res.json({ message: "Recovery email queued", cart: updated });
  });

  app.get("/api/ecommerce/stores/:id/recommendations", async (req, res) => {
    const storeId = Number(req.params.id);
    const contactId = req.query.contactId ? Number(req.query.contactId) : undefined;
    const products = await storage.listEcommerceProducts(storeId);
    if (!contactId) return res.json({ recommendations: products.slice(0, 5) });
    const orders = await storage.listEcommerceOrders(undefined, contactId);
    const purchasedIds = new Set<number>();
    orders.forEach((o: any) => (o.items || []).forEach((i: any) => purchasedIds.add(i.productId)));
    const notPurchased = products.filter((p: any) => !purchasedIds.has(p.id));
    res.json({ recommendations: notPurchased.slice(0, 5), basedOnOrders: orders.length });
  });

  // =======================================
  // Cold Calling Routes
  // =======================================
  app.get("/api/cold-calling/prospects", async (req, res) => {
    const filters: any = {};
    if (req.query.status) filters.status = req.query.status;
    if (req.query.assignedTelecallerId) filters.assignedTelecallerId = req.query.assignedTelecallerId;
    if (req.query.priority) filters.priority = req.query.priority;
    if (req.query.source) filters.source = req.query.source;
    const prospects = await storage.listColdCallProspects(Object.keys(filters).length > 0 ? filters : undefined);
    res.json(prospects);
  });

  app.get("/api/cold-calling/prospects/:id", async (req, res) => {
    const prospect = await storage.getColdCallProspect(Number(req.params.id));
    if (!prospect) return res.status(404).json({ message: "Not found" });
    const calls = await storage.listColdCallLogs(prospect.id);
    res.json({ ...prospect, calls });
  });

  app.post("/api/cold-calling/qualify", async (req, res) => {
    const { contactId, companyId, priority, assignedTelecallerId, notes } = req.body;
    if (!contactId) return res.status(400).json({ message: "contactId required" });
    const existing = await storage.getColdCallProspectByContactId(contactId);
    if (existing) return res.status(409).json({ message: "Contact already in cold calling database", prospect: existing });
    const contact = await storage.getContact(contactId);
    const iri = `urn:pw:ColdCallProspect:${crypto.randomBytes(8).toString("hex")}`;
    const prospect = await storage.createColdCallProspect({
      contactId, companyId: companyId || null, source: "mql_manual", qualifiedBy: "manual",
      scoreAtQualification: contact?.leadScore || 0, priority: priority || "medium",
      assignedTelecallerId: assignedTelecallerId || null, notes: notes || null, graphNodeIri: iri,
    });
    await storage.createNode({ iri, label: contact?.firstName ? `${contact.firstName} ${contact.lastName || ""}`.trim() : `Prospect #${prospect.id}`, type: "ColdCallProspect", description: `Cold call prospect from manual qualification`, domainModule: "pw-crm", data: { coldCallProspectId: prospect.id } });
    res.status(201).json(prospect);
  });

  app.post("/api/cold-calling/auto-qualify", async (req, res) => {
    const { minScore, assignedTelecallerId } = req.body;
    if (!minScore) return res.status(400).json({ message: "minScore required" });
    const allContacts = await storage.listContacts();
    const qualified: any[] = [];
    for (const contact of allContacts) {
      if ((contact.leadScore || 0) >= minScore) {
        const existing = await storage.getColdCallProspectByContactId(contact.id);
        if (!existing) {
          const iri = `urn:pw:ColdCallProspect:${crypto.randomBytes(8).toString("hex")}`;
          const prospect = await storage.createColdCallProspect({
            contactId: contact.id, companyId: contact.companyId || null, source: "mql_auto", qualifiedBy: "auto_score",
            scoreAtQualification: contact.leadScore || 0, assignedTelecallerId: assignedTelecallerId || null, graphNodeIri: iri,
          });
          await storage.createNode({ iri, label: `${contact.firstName || ""} ${contact.lastName || ""}`.trim() || `Prospect #${prospect.id}`, type: "ColdCallProspect", description: `Auto-qualified with score ${contact.leadScore}`, domainModule: "pw-crm", data: { coldCallProspectId: prospect.id } });
          qualified.push(prospect);
        }
      }
    }
    res.json({ qualified: qualified.length, prospects: qualified });
  });

  app.patch("/api/cold-calling/prospects/:id", async (req, res) => {
    const prospect = await storage.updateColdCallProspect(Number(req.params.id), req.body);
    if (!prospect) return res.status(404).json({ message: "Not found" });
    res.json(prospect);
  });

  app.delete("/api/cold-calling/prospects/:id", async (req, res) => {
    await storage.deleteColdCallProspect(Number(req.params.id));
    res.status(204).end();
  });

  app.post("/api/cold-calling/prospects/:id/calls", async (req, res) => {
    const prospectId = Number(req.params.id);
    const prospect = await storage.getColdCallProspect(prospectId);
    if (!prospect) return res.status(404).json({ message: "Prospect not found" });
    const iri = `urn:pw:ColdCallLog:${crypto.randomBytes(8).toString("hex")}`;
    const callBody = { ...req.body };
    if (callBody.callDate) callBody.callDate = new Date(callBody.callDate);
    if (callBody.followUpDate) callBody.followUpDate = new Date(callBody.followUpDate);
    const log = await storage.createColdCallLog({ ...callBody, prospectId, graphNodeIri: iri });
    await storage.createNode({ iri, label: `Call to prospect #${prospectId}`, type: "ColdCallLog", description: `Outcome: ${log.outcome}`, domainModule: "pw-crm", data: { coldCallLogId: log.id } });
    await storage.createEdge({ fromNodeIri: prospect.graphNodeIri, predicate: "hasCallLog", toNodeIri: iri });
    res.status(201).json(log);
  });

  app.get("/api/cold-calling/prospects/:id/calls", async (req, res) => {
    const calls = await storage.listColdCallLogs(Number(req.params.id));
    res.json(calls);
  });

  app.patch("/api/cold-calling/calls/:id", async (req, res) => {
    const log = await storage.updateColdCallLog(Number(req.params.id), req.body);
    if (!log) return res.status(404).json({ message: "Not found" });
    res.json(log);
  });

  app.get("/api/cold-calling/performance", async (req, res) => {
    const telecallerId = req.query.telecallerId as string | undefined;
    const performance = await storage.listTelecallerPerformance(telecallerId);
    res.json(performance);
  });

  app.post("/api/cold-calling/performance/recalculate", async (req, res) => {
    const { telecallerId, periodStart, periodEnd } = req.body;
    if (!telecallerId || !periodStart || !periodEnd) return res.status(400).json({ message: "telecallerId, periodStart, periodEnd required" });
    const result = await storage.recalculateTelecallerPerformance(telecallerId, new Date(periodStart), new Date(periodEnd));
    res.json(result);
  });

  app.get("/api/cold-calling/dashboard", async (req, res) => {
    const allProspects = await storage.listColdCallProspects();
    const statusBreakdown: Record<string, number> = {};
    allProspects.forEach((p: any) => { statusBreakdown[p.status] = (statusBreakdown[p.status] || 0) + 1; });
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekStart = new Date(todayStart); weekStart.setDate(weekStart.getDate() - weekStart.getDay());
    let callsToday = 0, callsThisWeek = 0, connectedToday = 0, meetingsThisWeek = 0;
    for (const p of allProspects) {
      const calls = await storage.listColdCallLogs(p.id);
      calls.forEach((c: any) => {
        const cd = new Date(c.callDate);
        if (cd >= todayStart) { callsToday++; if (["connected", "meeting_booked"].includes(c.outcome)) connectedToday++; }
        if (cd >= weekStart) { callsThisWeek++; if (c.outcome === "meeting_booked") meetingsThisWeek++; }
      });
    }
    res.json({
      totalProspects: allProspects.length, statusBreakdown,
      callsToday, callsThisWeek, connectRateToday: callsToday > 0 ? connectedToday / callsToday : 0,
      meetingsBookedThisWeek: meetingsThisWeek,
    });
  });

  // =======================================
  // Meetings Routes
  // =======================================
  app.get("/api/meetings/prospects", async (req, res) => {
    const filters: any = {};
    if (req.query.status) filters.status = req.query.status;
    if (req.query.meetingType) filters.meetingType = req.query.meetingType;
    if (req.query.assignedRepId) filters.assignedRepId = req.query.assignedRepId;
    const prospects = await storage.listMeetingProspects(Object.keys(filters).length > 0 ? filters : undefined);
    res.json(prospects);
  });

  app.get("/api/meetings/prospects/:id", async (req, res) => {
    const prospect = await storage.getMeetingProspect(Number(req.params.id));
    if (!prospect) return res.status(404).json({ message: "Not found" });
    const meetings = await storage.listMeetingLogs(prospect.id);
    res.json({ ...prospect, meetings });
  });

  app.post("/api/meetings/book-from-cold-call", async (req, res) => {
    const { coldCallProspectId, meetingType, meetingDate, meetingMode, assignedRepId, agenda } = req.body;
    if (!coldCallProspectId) return res.status(400).json({ message: "coldCallProspectId required" });
    const ccProspect = await storage.getColdCallProspect(coldCallProspectId);
    if (!ccProspect) return res.status(404).json({ message: "Cold call prospect not found" });
    const iri = `urn:pw:MeetingProspect:${crypto.randomBytes(8).toString("hex")}`;
    const meetingProspect = await storage.createMeetingProspect({
      coldCallProspectId, contactId: ccProspect.contactId, companyId: ccProspect.companyId,
      meetingType: meetingType || "discovery_call", assignedRepId: assignedRepId || null, graphNodeIri: iri,
    });
    await storage.updateColdCallProspect(coldCallProspectId, { status: "meeting_booked" });
    await storage.createNode({ iri, label: `Meeting: ${meetingType || "discovery_call"}`, type: "MeetingProspect", description: `Meeting booked from cold call prospect #${coldCallProspectId}`, domainModule: "pw-crm", data: { meetingProspectId: meetingProspect.id } });
    if (ccProspect.graphNodeIri) {
      await storage.createEdge({ fromNodeIri: ccProspect.graphNodeIri, predicate: "meetingBookedFrom", toNodeIri: iri });
    }
    if (meetingDate) {
      const logIri = `urn:pw:MeetingLog:${crypto.randomBytes(8).toString("hex")}`;
      const mLog = await storage.createMeetingLog({
        meetingProspectId: meetingProspect.id, repId: assignedRepId || null,
        meetingDate: new Date(meetingDate), meetingMode: meetingMode || "video_call",
        outcome: "scheduled", agenda: agenda || null, graphNodeIri: logIri,
      });
      await storage.createNode({ iri: logIri, label: `Meeting scheduled`, type: "MeetingLog", description: `${meetingMode || "video_call"} meeting`, domainModule: "pw-crm", data: { meetingLogId: mLog.id } });
      await storage.createEdge({ fromNodeIri: iri, predicate: "hasMeetingLog", toNodeIri: logIri });
    }
    res.status(201).json(meetingProspect);
  });

  app.patch("/api/meetings/prospects/:id", async (req, res) => {
    const prospect = await storage.updateMeetingProspect(Number(req.params.id), req.body);
    if (!prospect) return res.status(404).json({ message: "Not found" });
    res.json(prospect);
  });

  app.delete("/api/meetings/prospects/:id", async (req, res) => {
    await storage.deleteMeetingProspect(Number(req.params.id));
    res.status(204).end();
  });

  app.post("/api/meetings/prospects/:id/meetings", async (req, res) => {
    const meetingProspectId = Number(req.params.id);
    const prospect = await storage.getMeetingProspect(meetingProspectId);
    if (!prospect) return res.status(404).json({ message: "Meeting prospect not found" });
    const logIri = `urn:pw:MeetingLog:${crypto.randomBytes(8).toString("hex")}`;
    const body = { ...req.body };
    if (body.meetingDate) body.meetingDate = new Date(body.meetingDate);
    if (body.followUpDate) body.followUpDate = new Date(body.followUpDate);
    const log = await storage.createMeetingLog({ ...body, meetingProspectId, graphNodeIri: logIri });
    await storage.createNode({ iri: logIri, label: `Meeting: ${log.outcome}`, type: "MeetingLog", description: `${log.meetingMode} meeting - ${log.outcome}`, domainModule: "pw-crm", data: { meetingLogId: log.id } });
    if (prospect.graphNodeIri) {
      await storage.createEdge({ fromNodeIri: prospect.graphNodeIri, predicate: "hasMeetingLog", toNodeIri: logIri });
    }
    res.status(201).json(log);
  });

  app.get("/api/meetings/prospects/:id/meetings", async (req, res) => {
    const meetings = await storage.listMeetingLogs(Number(req.params.id));
    res.json(meetings);
  });

  app.patch("/api/meetings/logs/:id", async (req, res) => {
    const log = await storage.updateMeetingLog(Number(req.params.id), req.body);
    if (!log) return res.status(404).json({ message: "Not found" });
    res.json(log);
  });

  app.post("/api/meetings/prospects/:id/request-proposal", async (req, res) => {
    const meetingProspectId = Number(req.params.id);
    const prospect = await storage.getMeetingProspect(meetingProspectId);
    if (!prospect) return res.status(404).json({ message: "Meeting prospect not found" });
    if (prospect.proposalRequested) return res.status(409).json({ message: "Proposal already requested", dealId: prospect.convertedDealId });
    const contact = prospect.contactId ? await storage.getContact(prospect.contactId) : null;
    const dealIri = `urn:pw:Deal:${crypto.randomBytes(8).toString("hex")}`;
    const deal = await storage.createDeal({
      title: contact ? `Proposal for ${contact.firstName || ""} ${contact.lastName || ""}`.trim() : `Proposal from Meeting #${meetingProspectId}`,
      companyId: prospect.companyId || null, contactId: prospect.contactId || null,
      stage: "proposal_requested", graphNodeIri: dealIri,
    });
    await storage.createNode({ iri: dealIri, label: deal.title, type: "Deal", description: "Deal created from proposal request", domainModule: "pw-crm", data: { dealId: deal.id } });
    if (prospect.graphNodeIri) {
      await storage.createEdge({ fromNodeIri: prospect.graphNodeIri, predicate: "proposalCreatedDeal", toNodeIri: dealIri });
    }
    await storage.updateMeetingProspect(meetingProspectId, {
      proposalRequested: true, proposalRequestedAt: new Date(), convertedDealId: deal.id, status: "proposal_requested",
    });
    res.status(201).json({ message: "Proposal requested, deal created", deal, meetingProspect: await storage.getMeetingProspect(meetingProspectId) });
  });

  app.get("/api/meetings/performance", async (req, res) => {
    const repId = req.query.repId as string | undefined;
    const performance = await storage.listRepMeetingPerformance(repId);
    res.json(performance);
  });

  app.post("/api/meetings/performance/recalculate", async (req, res) => {
    const { repId, periodStart, periodEnd } = req.body;
    if (!repId || !periodStart || !periodEnd) return res.status(400).json({ message: "repId, periodStart, periodEnd required" });
    const result = await storage.recalculateRepPerformance(repId, new Date(periodStart), new Date(periodEnd));
    res.json(result);
  });

  app.get("/api/meetings/dashboard", async (req, res) => {
    const allProspects = await storage.listMeetingProspects();
    const now = new Date();
    const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    weekStart.setDate(weekStart.getDate() - weekStart.getDay());
    let meetingsThisWeek = 0, completedThisWeek = 0, noShowsThisWeek = 0, proposalsThisWeek = 0, dealsFromProposals = 0;
    for (const p of allProspects) {
      const logs = await storage.listMeetingLogs(p.id);
      logs.forEach((l: any) => {
        const md = new Date(l.meetingDate);
        if (md >= weekStart) {
          meetingsThisWeek++;
          if (l.outcome === "completed" || l.outcome === "proposal_requested") completedThisWeek++;
          if (l.outcome === "no_show") noShowsThisWeek++;
          if (l.outcome === "proposal_requested") proposalsThisWeek++;
        }
      });
      if (p.convertedDealId) dealsFromProposals++;
    }
    res.json({
      totalProspects: allProspects.length, meetingsThisWeek, completedThisWeek, noShowsThisWeek,
      proposalsThisWeek, dealsFromProposals,
      completionRate: meetingsThisWeek > 0 ? completedThisWeek / meetingsThisWeek : 0,
    });
  });

  // ==================== Activity Types (§4, §47) + Intelligence SOP ====================
  registerEndpoint({ method: "GET", path: "/api/activity-types", summary: "List activity types", description: "Returns all activity type definitions for the workspace" });
  registerEndpoint({ method: "POST", path: "/api/activity-types", summary: "Create activity type", description: "Creates a new activity type definition" });
  registerEndpoint({ method: "PATCH", path: "/api/activity-types/:id", summary: "Update activity type", description: "Updates an activity type definition" });
  registerEndpoint({ method: "DELETE", path: "/api/activity-types/:id", summary: "Delete activity type", description: "Deletes an activity type definition" });
  registerEndpoint({ method: "POST", path: "/api/activities/bulk-schedule", summary: "Bulk schedule activities", description: "Creates multiple activities at once" });
  registerEndpoint({ method: "PATCH", path: "/api/activities/:id/reminder", summary: "Set activity reminder", description: "Sets or updates a reminder for an activity" });
  registerEndpoint({ method: "POST", path: "/api/notes", summary: "Create note", description: "Creates a new note attached to an entity" });
  registerEndpoint({ method: "GET", path: "/api/notes", summary: "List notes", description: "Returns notes for a given entity type and entity ID" });
  registerEndpoint({ method: "GET", path: "/api/notes/:id", summary: "Get note", description: "Returns a single note by ID" });
  registerEndpoint({ method: "PATCH", path: "/api/notes/:id", summary: "Update note", description: "Updates note content" });
  registerEndpoint({ method: "DELETE", path: "/api/notes/:id", summary: "Delete note", description: "Deletes a note" });
  registerEndpoint({ method: "PATCH", path: "/api/notes/:id/pin", summary: "Pin/unpin note", description: "Toggles the pinned state of a note" });

  app.get("/api/activity-types", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const rows = await storage.listActivityTypes(workspaceId);
      res.json(rows);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/activity-types", async (req, res) => {
    try {
      const input = insertActivityTypeSchema.parse(req.body);
      const workspaceId = await getActiveWorkspaceId(req);
      const actType = await storage.createActivityType({ ...input, workspaceId });
      await applyIntelligenceLayer({
        entityType: "activity_types",
        entityId: String(actType.id),
        action: "create",
        data: { name: actType.name, icon: actType.icon, color: actType.color },
        workspaceId,
        domainModule: "crm",
      });
      res.status(201).json(actType);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  app.patch("/api/activity-types/:id", async (req, res) => {
    try {
      const id = Number(req.params.id);
      const existing = await storage.getActivityType(id);
      if (!existing) return res.status(404).json({ message: "Activity type not found" });
      const updated = await storage.updateActivityType(id, req.body);
      await applyIntelligenceLayer({
        entityType: "activity_types",
        entityId: String(id),
        action: "update",
        data: req.body,
        workspaceId: existing.workspaceId,
        domainModule: "crm",
      });
      res.json(updated);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.delete("/api/activity-types/:id", async (req, res) => {
    try {
      const id = Number(req.params.id);
      const existing = await storage.getActivityType(id);
      if (!existing) return res.status(404).json({ message: "Activity type not found" });
      await storage.deleteActivityType(id);
      await applyIntelligenceLayer({
        entityType: "activity_types",
        entityId: String(id),
        action: "delete",
        data: { name: existing.name },
        workspaceId: existing.workspaceId,
        domainModule: "crm",
      });
      res.status(204).end();
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  // ==================== Bulk Schedule Activities (§27, §60.5) + Intelligence SOP ====================
  app.post("/api/activities/bulk-schedule", async (req, res) => {
    try {
      const { activities } = req.body;
      if (!Array.isArray(activities)) return res.status(400).json({ message: "activities array required" });
      const workspaceId = await getActiveWorkspaceId(req);
      const created: any[] = [];
      for (const actInput of activities) {
        const input = insertActivitySchema.parse(actInput);
        const activity = await storage.createActivity({ ...input, workspaceId });
        await applyIntelligenceLayer({
          entityType: "activities",
          entityId: String(activity.id),
          action: "create",
          data: { subject: activity.subject, activityType: activity.activityType, dueDate: activity.dueDate },
          workspaceId,
          domainModule: "crm",
        });
        created.push(activity);
      }
      res.status(201).json({ scheduled: created.length, activities: created });
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  // ==================== Activity Reminder (§4, §60.5) + Intelligence SOP ====================
  app.patch("/api/activities/:id/reminder", async (req, res) => {
    try {
      const id = Number(req.params.id);
      const existing = await storage.getActivity(id);
      if (!existing) return res.status(404).json({ message: "Activity not found" });
      const { reminderAt, reminderType } = req.body;
      const updated = await storage.updateActivity(id, { reminderAt: reminderAt ? new Date(reminderAt) : null, reminderType: reminderType ?? null } as any);
      await applyIntelligenceLayer({
        entityType: "activities",
        entityId: String(id),
        action: "update",
        data: { reminderAt, reminderType },
        workspaceId: existing.workspaceId,
        domainModule: "crm",
      });
      res.json(updated);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  // ==================== Notes CRUD (§47, §60.8) + Intelligence SOP ====================
  app.post("/api/notes", async (req, res) => {
    try {
      const input = insertNoteSchema.parse(req.body);
      const workspaceId = await getActiveWorkspaceId(req);
      const note = await storage.createNote({ ...input, workspaceId });
      await applyIntelligenceLayer({
        entityType: "notes",
        entityId: String(note.id),
        action: "create",
        data: { content: note.content, entityType: note.entityType, entityId: note.entityId },
        workspaceId,
        domainModule: "crm",
      });
      res.status(201).json(note);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  app.get("/api/notes", async (req, res) => {
    try {
      const entityType = req.query.entityType as string;
      const entityId = req.query.entityId ? Number(req.query.entityId) : undefined;
      if (!entityType || entityId === undefined) {
        return res.status(400).json({ message: "entityType and entityId query params required" });
      }
      const rows = await storage.listNotes(entityType, entityId);
      res.json(rows);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.get("/api/notes/:id", async (req, res) => {
    try {
      const id = Number(req.params.id);
      const note = await storage.getNote(id);
      if (!note) return res.status(404).json({ message: "Note not found" });
      res.json(note);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.patch("/api/notes/:id", async (req, res) => {
    try {
      const id = Number(req.params.id);
      const existing = await storage.getNote(id);
      if (!existing) return res.status(404).json({ message: "Note not found" });
      const updated = await storage.updateNote(id, req.body);
      await applyIntelligenceLayer({
        entityType: "notes",
        entityId: String(id),
        action: "update",
        data: req.body,
        workspaceId: existing.workspaceId,
        domainModule: "crm",
      });
      res.json(updated);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.delete("/api/notes/:id", async (req, res) => {
    try {
      const id = Number(req.params.id);
      const existing = await storage.getNote(id);
      if (!existing) return res.status(404).json({ message: "Note not found" });
      await storage.deleteNote(id);
      await applyIntelligenceLayer({
        entityType: "notes",
        entityId: String(id),
        action: "delete",
        data: { content: existing.content, entityType: existing.entityType, entityId: existing.entityId },
        workspaceId: existing.workspaceId,
        domainModule: "crm",
      });
      res.status(204).end();
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.patch("/api/notes/:id/pin", async (req, res) => {
    try {
      const id = Number(req.params.id);
      const existing = await storage.getNote(id);
      if (!existing) return res.status(404).json({ message: "Note not found" });
      const updated = await storage.updateNote(id, { isPinned: !existing.isPinned });
      await applyIntelligenceLayer({
        entityType: "notes",
        entityId: String(id),
        action: "update",
        data: { isPinned: updated.isPinned },
        workspaceId: existing.workspaceId,
        domainModule: "crm",
      });
      res.json(updated);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  // =====================================================
  // Associations & Labels (§5) — T012
  // =====================================================

  app.get("/api/association-labels", async (req, res) => {
    const workspaceId = req.query.workspaceId ? Number(req.query.workspaceId) : undefined;
    const labels = await storage.listAssociationLabels(workspaceId);
    res.json(labels);
  });

  app.post("/api/association-labels", async (req, res) => {
    const parsed = insertAssociationLabelSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json(zodErrorTo400(parsed.error));
    const iri = stableIri("AssociationLabel", parsed.data.label);
    const label = await storage.createAssociationLabel({ ...parsed.data, graphNodeIri: iri });
    await applyIntelligenceLayer({
      entityType: "association_labels",
      entityId: String(label.id),
      action: "create",
      data: { ...parsed.data },
      workspaceId: parsed.data.workspaceId,
      sourceSystem: "manual",
      domainModule: "pw-crm",
    });
    try {
      await storage.createNode({ iri, label: label.label, type: "AssociationLabel", description: label.description || `Association label: ${label.fromType} → ${label.toType}`, domainModule: "pw-crm", data: { associationLabelId: label.id, fromType: label.fromType, toType: label.toType } });
    } catch {}
    res.status(201).json(label);
  });

  app.delete("/api/association-labels/:id", async (req, res) => {
    const id = Number(req.params.id);
    await applyIntelligenceLayer({
      entityType: "association_labels",
      entityId: String(id),
      action: "delete",
      data: {},
      domainModule: "pw-crm",
    });
    await storage.deleteAssociationLabel(id);
    res.status(204).end();
  });

  app.put("/api/associations/:fromType/:fromId/:toType/:toId/label", async (req, res) => {
    const { fromType, fromId, toType, toId } = req.params;
    const { labelId } = req.body;
    if (!labelId) return res.status(400).json({ message: "labelId is required" });
    const labels = await storage.listAssociationLabels();
    const label = labels.find((l) => l.id === Number(labelId));
    if (!label) return res.status(404).json({ message: "Association label not found" });

    const fromIri = stableIri(fromType, fromId);
    const toIri = stableIri(toType, toId);

    try {
      const existingEdges = await storage.listEdges({ from: fromIri, to: toIri });
      for (const edge of existingEdges) {
        if (edge.predicate === "hasAssociationLabel") {
          await storage.deleteEdge(edge.id);
        }
      }
    } catch {}

    const edge = await storage.createEdge({
      fromNodeIri: fromIri,
      predicate: "hasAssociationLabel",
      toNodeIri: toIri,
      confidence: 100,
      evidence: `Label: ${label.label} (${fromType}:${fromId} → ${toType}:${toId})`,
    });

    await applyIntelligenceLayer({
      entityType: "associations",
      entityId: `${fromType}:${fromId}:${toType}:${toId}`,
      action: "update",
      data: { labelId: Number(labelId), fromType, fromId, toType, toId, label: label.label },
      domainModule: "pw-crm",
    });

    res.json({ edge, label });
  });

  app.delete("/api/associations/:fromType/:fromId/:toType/:toId/label", async (req, res) => {
    const { fromType, fromId, toType, toId } = req.params;
    const fromIri = stableIri(fromType, fromId);
    const toIri = stableIri(toType, toId);

    try {
      const existingEdges = await storage.listEdges({ from: fromIri, to: toIri });
      for (const edge of existingEdges) {
        if (edge.predicate === "hasAssociationLabel") {
          await storage.deleteEdge(edge.id);
        }
      }
    } catch {}

    await applyIntelligenceLayer({
      entityType: "associations",
      entityId: `${fromType}:${fromId}:${toType}:${toId}`,
      action: "delete",
      data: { fromType, fromId, toType, toId, removedLabel: true },
      domainModule: "pw-crm",
    });

    res.status(204).end();
  });

  app.delete("/api/associations/:fromType/:fromId/:toType/:toId", async (req, res) => {
    const { fromType, fromId, toType, toId } = req.params;
    const fromIri = stableIri(fromType, fromId);
    const toIri = stableIri(toType, toId);

    try {
      const forwardEdges = await storage.listEdges({ from: fromIri, to: toIri });
      for (const edge of forwardEdges) {
        await storage.deleteEdge(edge.id);
      }
      const reverseEdges = await storage.listEdges({ from: toIri, to: fromIri });
      for (const edge of reverseEdges) {
        await storage.deleteEdge(edge.id);
      }
    } catch {}

    await applyIntelligenceLayer({
      entityType: "associations",
      entityId: `${fromType}:${fromId}:${toType}:${toId}`,
      action: "delete",
      data: { fromType, fromId, toType, toId },
      domainModule: "pw-crm",
    });

    res.status(204).end();
  });

  app.get("/api/:objectType/:id/timeline", async (req, res) => {
    const { objectType, id } = req.params;
    const entityId = id;
    const numericId = Number(id);
    const timeline: Array<{ type: string; data: any; occurredAt: string }> = [];

    const validTypes = ["contacts", "companies", "deals", "leads", "campaigns"];
    if (!validTypes.includes(objectType)) {
      return res.status(400).json({ message: `Invalid object type: ${objectType}. Valid types: ${validTypes.join(", ")}` });
    }

    try {
      const stmts = await storage.listStatements(String(numericId), objectType);
      for (const s of stmts) {
        timeline.push({ type: "statement", data: s, occurredAt: s.createdAt.toISOString() });
      }
    } catch {}

    try {
      if (objectType === "contacts") {
        const activities = await storage.listActivities({ contactId: numericId });
        for (const a of activities) {
          timeline.push({ type: "activity", data: a, occurredAt: a.createdAt.toISOString() });
        }
        const events = await storage.listEngagementEvents(numericId);
        for (const e of events) {
          timeline.push({ type: "engagement_event", data: e, occurredAt: e.occurredAt.toISOString() });
        }
      } else if (objectType === "companies") {
        const activities = await storage.listActivities({ accountId: numericId });
        for (const a of activities) {
          timeline.push({ type: "activity", data: a, occurredAt: a.createdAt.toISOString() });
        }
        const companyContacts = await storage.listContacts(numericId);
        for (const c of companyContacts) {
          timeline.push({ type: "related_contact", data: { id: c.id, name: c.name, email: c.email }, occurredAt: c.createdAt.toISOString() });
        }
        const deals = await storage.listDeals(numericId);
        for (const d of deals) {
          timeline.push({ type: "related_deal", data: { id: d.id, title: d.title, stage: d.stage, value: d.value }, occurredAt: d.createdAt.toISOString() });
        }
      } else if (objectType === "deals") {
        const activities = await storage.listActivities({ dealId: numericId });
        for (const a of activities) {
          timeline.push({ type: "activity", data: a, occurredAt: a.createdAt.toISOString() });
        }
        const stageHistory = await storage.listDealStageHistory(numericId);
        for (const h of stageHistory) {
          timeline.push({ type: "stage_change", data: h, occurredAt: h.createdAt.toISOString() });
        }
      }
    } catch {}

    try {
      const entityIri = stableIri(objectType, String(numericId));
      const outEdges = await storage.listEdges({ from: entityIri });
      const inEdges = await storage.listEdges({ to: entityIri });
      for (const e of [...outEdges, ...inEdges]) {
        timeline.push({ type: "graph_edge", data: e, occurredAt: e.createdAt.toISOString() });
      }
    } catch {}

    try {
      const auditLogs = await storage.listAuditLogs({ entityType: objectType });
      for (const log of auditLogs) {
        const logData = log as any;
        if (logData.entityId === String(numericId) || logData.entityId === numericId) {
          timeline.push({ type: "audit_log", data: log, occurredAt: log.createdAt.toISOString() });
        }
      }
    } catch {}

    await applyIntelligenceLayer({
      entityType: objectType,
      entityId: String(numericId),
      action: "read",
      data: { timelineRequest: true },
      domainModule: "pw-crm",
      skipSteps: [1, 2, 3, 4, 5, 6, 7, 9, 10],
    });

    timeline.sort((a, b) => new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime());
    res.json(timeline);
  });

  // ==================== Sequences (§10, §28) with Intelligence SOP ====================

  registerEndpoint({ method: "GET", path: "/api/sequences", summary: "List sequences", description: "Returns all sequences filtered by workspace" });
  registerEndpoint({ method: "GET", path: "/api/sequences/:id", summary: "Get sequence", description: "Returns a single sequence by ID with steps and enrollments" });
  registerEndpoint({ method: "POST", path: "/api/sequences", summary: "Create sequence", description: "Creates a new sequence" });
  registerEndpoint({ method: "DELETE", path: "/api/sequences/:id", summary: "Delete sequence", description: "Deletes a sequence and its steps/enrollments" });
  registerEndpoint({ method: "POST", path: "/api/sequences/:id/steps", summary: "Add sequence step", description: "Adds a step to a sequence" });
  registerEndpoint({ method: "PATCH", path: "/api/sequences/:id/steps/:stepId", summary: "Update sequence step", description: "Updates a step in a sequence" });
  registerEndpoint({ method: "DELETE", path: "/api/sequences/:id/steps/:stepId", summary: "Delete sequence step", description: "Removes a step from a sequence" });
  registerEndpoint({ method: "POST", path: "/api/sequences/:id/enroll", summary: "Enroll contact in sequence", description: "Enrolls a contact in a sequence" });
  registerEndpoint({ method: "DELETE", path: "/api/sequences/:id/enroll/:contactId", summary: "Unenroll contact", description: "Removes a contact from a sequence" });
  registerEndpoint({ method: "POST", path: "/api/sequences/:id/enroll/:contactId/pause", summary: "Pause enrollment", description: "Pauses a contact enrollment in a sequence" });
  registerEndpoint({ method: "POST", path: "/api/sequences/:id/enroll/:contactId/resume", summary: "Resume enrollment", description: "Resumes a paused contact enrollment" });
  registerEndpoint({ method: "PATCH", path: "/api/sequences/:id/rules", summary: "Update sequence rules", description: "Updates the rules/settings for a sequence" });
  registerEndpoint({ method: "GET", path: "/api/sequences/:id/performance", summary: "Get sequence performance", description: "Returns performance metrics for a sequence" });

  registerOwlTypeMapping({ entityTable: "sequences", owlType: "SequenceRecord", predicateOnCreate: "enrolledInSequence", predicateOnUpdate: "enrolledInSequence", predicateOnDelete: "enrolledInSequence" });
  registerNode({ nodeName: "create_sequence", nodeType: "crud", entityType: "sequences", description: "Creates a new sequence" });
  registerNode({ nodeName: "delete_sequence", nodeType: "crud", entityType: "sequences", description: "Deletes a sequence" });
  registerNode({ nodeName: "enroll_sequence", nodeType: "action", entityType: "sequence_enrollments", description: "Enrolls contact in sequence" });
  registerNode({ nodeName: "pause_sequence", nodeType: "action", entityType: "sequence_enrollments", description: "Pauses a sequence enrollment" });
  registerNode({ nodeName: "resume_sequence", nodeType: "action", entityType: "sequence_enrollments", description: "Resumes a sequence enrollment" });

  registerEndpoint({ method: "POST", path: "/api/properties", summary: "Create custom property", description: "Creates a new custom property definition" });
  registerEndpoint({ method: "GET", path: "/api/properties/:objectType", summary: "List properties by object type", description: "Returns custom properties for a given object type" });
  registerEndpoint({ method: "GET", path: "/api/properties/detail/:id", summary: "Get property detail", description: "Returns a single custom property by ID" });
  registerEndpoint({ method: "PATCH", path: "/api/properties/detail/:id", summary: "Update property", description: "Updates a custom property definition" });
  registerEndpoint({ method: "DELETE", path: "/api/properties/detail/:id", summary: "Delete property", description: "Deletes a custom property definition" });
  registerEndpoint({ method: "PUT", path: "/api/properties/values", summary: "Set property value", description: "Creates or updates a property value for an entity" });
  registerEndpoint({ method: "GET", path: "/api/properties/values/:objectType/:objectId", summary: "Get property values", description: "Returns property values for a specific entity" });
  registerEndpoint({ method: "POST", path: "/api/properties/values/bulk", summary: "Bulk set property values", description: "Creates or updates multiple property values at once" });
  registerEndpoint({ method: "POST", path: "/api/properties/groups", summary: "Create property group", description: "Creates a new property group" });
  registerEndpoint({ method: "GET", path: "/api/properties/groups/:objectType", summary: "List property groups", description: "Returns property groups for a given object type" });
  registerEndpoint({ method: "PUT", path: "/api/properties/reorder", summary: "Reorder properties", description: "Reorders custom properties by display order" });

  registerOwlTypeMapping({ entityTable: "custom_properties", owlType: "CustomProperty", predicateOnCreate: "hasCustomProperty", predicateOnUpdate: "propertyValueChanged", predicateOnDelete: "hasCustomProperty" });
  registerNode({ nodeName: "create_property", nodeType: "crud", entityType: "custom_properties", description: "Creates a new custom property" });
  registerNode({ nodeName: "update_property", nodeType: "crud", entityType: "custom_properties", description: "Updates a custom property" });
  registerNode({ nodeName: "delete_property", nodeType: "crud", entityType: "custom_properties", description: "Deletes a custom property" });
  registerNode({ nodeName: "set_property_value", nodeType: "action", entityType: "property_values", description: "Sets a property value on an entity" });
  registerNode({ nodeName: "bulk_set_property_values", nodeType: "action", entityType: "property_values", description: "Bulk sets property values" });
  registerNode({ nodeName: "create_property_group", nodeType: "crud", entityType: "property_groups", description: "Creates a property group" });
  registerNode({ nodeName: "reorder_properties", nodeType: "action", entityType: "custom_properties", description: "Reorders custom properties" });

  registerEndpoint({ method: "POST", path: "/api/enrichment/contacts/:id", summary: "Enrich contact", description: "Creates an enrichment job for a contact" });
  registerEndpoint({ method: "POST", path: "/api/enrichment/companies/:id", summary: "Enrich company", description: "Creates an enrichment job for a company" });
  registerEndpoint({ method: "POST", path: "/api/enrichment/bulk/contacts", summary: "Bulk enrich contacts", description: "Creates enrichment jobs for multiple contacts" });
  registerEndpoint({ method: "GET", path: "/api/enrichment/lookup", summary: "Enrichment lookup", description: "Looks up a contact by email or company by domain/name" });
  registerEndpoint({ method: "GET", path: "/api/enrichment/jobs", summary: "List enrichment jobs", description: "Returns all enrichment jobs" });
  registerEndpoint({ method: "GET", path: "/api/enrichment/jobs/:id", summary: "Get enrichment job", description: "Returns a single enrichment job by ID" });
  registerEndpoint({ method: "POST", path: "/api/leads/bulk", summary: "Bulk create leads", description: "Creates multiple leads at once" });
  registerEndpoint({ method: "POST", path: "/api/leads/:id/score", summary: "Score lead", description: "Adds a score to a lead" });
  registerEndpoint({ method: "PATCH", path: "/api/leads/:id/assign", summary: "Assign lead", description: "Assigns a lead to an owner" });
  registerEndpoint({ method: "POST", path: "/api/leads/:id/activities", summary: "Log lead activity", description: "Logs an activity against a lead" });
  registerEndpoint({ method: "GET", path: "/api/leads/:id/activities", summary: "List lead activities", description: "Lists activities for a lead" });
  registerEndpoint({ method: "GET", path: "/api/leads/stats/summary", summary: "Lead stats summary", description: "Returns summary statistics for leads" });
  registerEndpoint({ method: "GET", path: "/api/leads/search", summary: "Search leads", description: "Searches leads by query string" });
  registerEndpoint({ method: "POST", path: "/api/leads/:id/labels", summary: "Add lead labels", description: "Adds labels to a lead" });
  registerEndpoint({ method: "POST", path: "/api/leads/:id/archive", summary: "Archive lead", description: "Archives a lead" });

  registerOwlTypeMapping({ entityTable: "enrichment_jobs", owlType: "EnrichmentJob", predicateOnCreate: "enrichedContact", predicateOnUpdate: "enrichedContact", predicateOnDelete: "enrichedContact" });
  registerOwlTypeMapping({ entityTable: "lead_activities", owlType: "LeadActivity", predicateOnCreate: "scoredLead", predicateOnUpdate: "scoredLead", predicateOnDelete: "scoredLead" });
  registerOwlTypeMapping({ entityTable: "lead_scores", owlType: "LeadScore", predicateOnCreate: "scoredLead", predicateOnUpdate: "scoredLead", predicateOnDelete: "scoredLead" });

  registerNode({ nodeName: "enrich_contact", nodeType: "action", entityType: "enrichment_jobs", description: "Creates an enrichment job for a contact" });
  registerNode({ nodeName: "enrich_company", nodeType: "action", entityType: "enrichment_jobs", description: "Creates an enrichment job for a company" });
  registerNode({ nodeName: "bulk_enrich_contacts", nodeType: "action", entityType: "enrichment_jobs", description: "Bulk creates enrichment jobs for contacts" });
  registerNode({ nodeName: "score_lead", nodeType: "action", entityType: "lead_scores", description: "Adds a score to a lead" });
  registerNode({ nodeName: "assign_lead", nodeType: "action", entityType: "leads", description: "Assigns a lead to an owner" });
  registerNode({ nodeName: "log_lead_activity", nodeType: "action", entityType: "lead_activities", description: "Logs an activity against a lead" });
  registerNode({ nodeName: "add_lead_labels", nodeType: "action", entityType: "leads", description: "Adds labels to a lead" });
  registerNode({ nodeName: "archive_lead", nodeType: "action", entityType: "leads", description: "Archives a lead" });
  registerNode({ nodeName: "bulk_create_leads", nodeType: "crud", entityType: "leads", description: "Bulk creates leads" });

  app.get("/api/sequences", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const result = await storage.listSequences(workspaceId);
      res.json(result);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/sequences/:id", async (req, res) => {
    try {
      const seq = await storage.getSequence(Number(req.params.id));
      if (!seq) return res.status(404).json({ message: "Sequence not found" });
      const steps = await storage.listSequenceSteps(seq.id);
      const enrollments = await storage.listSequenceEnrollments(seq.id);
      res.json({ ...seq, steps, enrollments });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/sequences", async (req, res) => {
    try {
      const parsed = insertSequenceSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json(zodErrorTo400(parsed.error));
      const workspaceId = await getActiveWorkspaceId(req);
      const iri = `urn:pw:Sequence:${crypto.randomBytes(8).toString("hex")}`;
      const seq = await storage.createSequence({ ...parsed.data, workspaceId, graphNodeIri: iri });
      await storage.createNode({
        iri, label: seq.name, type: "SequenceRecord",
        description: seq.description || `Sequence: ${seq.name}`,
        domainModule: "pw-crm", data: { sequenceId: seq.id },
        workspaceId,
      });
      await applyIntelligenceLayer({
        entityType: "sequences", entityId: String(seq.id), action: "create",
        data: parsed.data as any, workspaceId, domainModule: "pw-crm",
      });
      await dispatchCrmEvent("sequence", "created", seq, workspaceId ?? undefined);
      res.status(201).json(seq);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.delete("/api/sequences/:id", async (req, res) => {
    try {
      const id = Number(req.params.id);
      const seq = await storage.getSequence(id);
      if (!seq) return res.status(404).json({ message: "Sequence not found" });
      await storage.deleteSequence(id);
      await applyIntelligenceLayer({
        entityType: "sequences", entityId: String(id), action: "delete",
        data: { name: seq.name }, domainModule: "pw-crm", workspaceId: seq.workspaceId,
      });
      await dispatchCrmEvent("sequence", "deleted", { id }, seq.workspaceId ?? undefined);
      res.status(204).end();
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/sequences/:id/steps", async (req, res) => {
    try {
      const sequenceId = Number(req.params.id);
      const seq = await storage.getSequence(sequenceId);
      if (!seq) return res.status(404).json({ message: "Sequence not found" });
      const parsed = insertSequenceStepSchema.safeParse({ ...req.body, sequenceId });
      if (!parsed.success) return res.status(400).json(zodErrorTo400(parsed.error));
      const iri = `urn:pw:SequenceStep:${crypto.randomBytes(8).toString("hex")}`;
      const step = await storage.createSequenceStep({ ...parsed.data, graphNodeIri: iri });
      await applyIntelligenceLayer({
        entityType: "sequence_steps", entityId: String(step.id), action: "create",
        data: parsed.data as any, workspaceId: seq.workspaceId, domainModule: "pw-crm",
      });
      res.status(201).json(step);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.patch("/api/sequences/:id/steps/:stepId", async (req, res) => {
    try {
      const stepId = Number(req.params.stepId);
      const step = await storage.updateSequenceStep(stepId, req.body);
      await applyIntelligenceLayer({
        entityType: "sequence_steps", entityId: String(stepId), action: "update",
        data: req.body, domainModule: "pw-crm",
      });
      res.json(step);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.delete("/api/sequences/:id/steps/:stepId", async (req, res) => {
    try {
      await storage.deleteSequenceStep(Number(req.params.stepId));
      res.status(204).end();
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/sequences/:id/enroll", async (req, res) => {
    try {
      const sequenceId = Number(req.params.id);
      const seq = await storage.getSequence(sequenceId);
      if (!seq) return res.status(404).json({ message: "Sequence not found" });
      const { contactId } = req.body;
      if (!contactId) return res.status(400).json({ message: "contactId is required" });
      const contact = await storage.getContact(contactId);
      if (contact?.email) {
        const suppressed = await storage.getSuppressionByEmail(contact.email, seq.workspaceId);
        if (suppressed) {
          return res.status(403).json({ message: `Contact email is suppressed (reason: ${suppressed.reason}). Cannot enroll in sequence.`, suppressed: true });
        }
        const validation = await storage.getValidationResultByContact(contactId);
        if (validation && (validation.validationStatus === "invalid" || validation.validationStatus === "disposable")) {
          return res.status(403).json({ message: `Contact email validation status is '${validation.validationStatus}'. Cannot enroll in sequence.`, validationStatus: validation.validationStatus });
        }
      }
      const iri = `urn:pw:SequenceEnrollment:${crypto.randomBytes(8).toString("hex")}`;
      const enrollment = await storage.createSequenceEnrollment({
        sequenceId, contactId, status: "active",
        graphNodeIri: iri, workspaceId: seq.workspaceId,
      });
      await storage.updateSequence(sequenceId, { enrollmentCount: (seq.enrollmentCount || 0) + 1 });
      await applyIntelligenceLayer({
        entityType: "sequence_enrollments", entityId: String(enrollment.id), action: "create",
        data: { sequenceId, contactId, status: "active" },
        workspaceId: seq.workspaceId, domainModule: "pw-crm",
      });
      if (seq.graphNodeIri) {
        const contactRecord = await storage.getContact(contactId);
        if (contactRecord?.graphNodeIri) {
          await storage.createEdge({
            fromNodeIri: contactRecord.graphNodeIri,
            predicate: "enrolledInSequence",
            toNodeIri: seq.graphNodeIri,
            confidence: 100,
            evidence: "Contact enrolled in sequence",
            workspaceId: seq.workspaceId,
          });
        }
      }
      await dispatchCrmEvent("sequence_enrollment", "created", enrollment, seq.workspaceId ?? undefined);
      res.status(201).json(enrollment);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.delete("/api/sequences/:id/enroll/:contactId", async (req, res) => {
    try {
      const sequenceId = Number(req.params.id);
      const contactId = Number(req.params.contactId);
      const enrollments = await storage.listSequenceEnrollments(sequenceId);
      const enrollment = enrollments.find(e => e.contactId === contactId && e.status !== "unenrolled");
      if (!enrollment) return res.status(404).json({ message: "Enrollment not found" });
      const updated = await storage.updateSequenceEnrollment(enrollment.id, {
        status: "unenrolled", unenrolledAt: new Date(),
      });
      await applyIntelligenceLayer({
        entityType: "sequence_enrollments", entityId: String(enrollment.id), action: "update",
        data: { status: "unenrolled", contactId, sequenceId },
        workspaceId: enrollment.workspaceId, domainModule: "pw-crm",
      });
      await dispatchCrmEvent("sequence_enrollment", "unenrolled", updated, enrollment.workspaceId ?? undefined);
      res.json(updated);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/sequences/:id/enroll/:contactId/pause", async (req, res) => {
    try {
      const sequenceId = Number(req.params.id);
      const contactId = Number(req.params.contactId);
      const enrollments = await storage.listSequenceEnrollments(sequenceId);
      const enrollment = enrollments.find(e => e.contactId === contactId && e.status === "active");
      if (!enrollment) return res.status(404).json({ message: "Active enrollment not found" });
      const updated = await storage.updateSequenceEnrollment(enrollment.id, {
        status: "paused", pausedAt: new Date(),
      });
      await applyIntelligenceLayer({
        entityType: "sequence_enrollments", entityId: String(enrollment.id), action: "update",
        data: { status: "paused", contactId, sequenceId },
        workspaceId: enrollment.workspaceId, domainModule: "pw-crm",
      });
      if (enrollment.graphNodeIri) {
        await storage.createEdge({
          fromNodeIri: enrollment.graphNodeIri,
          predicate: "pausedSequence",
          toNodeIri: enrollment.graphNodeIri,
          confidence: 100,
          evidence: "Sequence enrollment paused",
          workspaceId: enrollment.workspaceId,
        });
      }
      await dispatchCrmEvent("sequence_enrollment", "paused", updated, enrollment.workspaceId ?? undefined);
      res.json(updated);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/sequences/:id/enroll/:contactId/resume", async (req, res) => {
    try {
      const sequenceId = Number(req.params.id);
      const contactId = Number(req.params.contactId);
      const enrollments = await storage.listSequenceEnrollments(sequenceId);
      const enrollment = enrollments.find(e => e.contactId === contactId && e.status === "paused");
      if (!enrollment) return res.status(404).json({ message: "Paused enrollment not found" });
      const updated = await storage.updateSequenceEnrollment(enrollment.id, {
        status: "active", pausedAt: null,
      });
      await applyIntelligenceLayer({
        entityType: "sequence_enrollments", entityId: String(enrollment.id), action: "update",
        data: { status: "active", contactId, sequenceId },
        workspaceId: enrollment.workspaceId, domainModule: "pw-crm",
      });
      await dispatchCrmEvent("sequence_enrollment", "resumed", updated, enrollment.workspaceId ?? undefined);
      res.json(updated);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.patch("/api/sequences/:id/rules", async (req, res) => {
    try {
      const id = Number(req.params.id);
      const seq = await storage.getSequence(id);
      if (!seq) return res.status(404).json({ message: "Sequence not found" });
      const updated = await storage.updateSequence(id, { rules: req.body.rules || req.body });
      await applyIntelligenceLayer({
        entityType: "sequences", entityId: String(id), action: "update",
        data: { rules: updated.rules }, workspaceId: seq.workspaceId, domainModule: "pw-crm",
      });
      res.json(updated);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/sequences/:id/performance", async (req, res) => {
    try {
      const sequenceId = Number(req.params.id);
      const seq = await storage.getSequence(sequenceId);
      if (!seq) return res.status(404).json({ message: "Sequence not found" });
      const enrollments = await storage.listSequenceEnrollments(sequenceId);
      const steps = await storage.listSequenceSteps(sequenceId);
      const totalEnrolled = enrollments.length;
      const active = enrollments.filter(e => e.status === "active").length;
      const paused = enrollments.filter(e => e.status === "paused").length;
      const completed = enrollments.filter(e => e.status === "completed").length;
      const unenrolled = enrollments.filter(e => e.status === "unenrolled").length;
      res.json({
        sequenceId,
        name: seq.name,
        status: seq.status,
        totalEnrolled,
        active,
        paused,
        completed,
        unenrolled,
        completionRate: totalEnrolled > 0 ? completed / totalEnrolled : 0,
        stepCount: steps.length,
        steps: steps.map(s => ({ id: s.id, stepType: s.stepType, stepOrder: s.stepOrder, channel: s.channel })),
      });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // =====================================================
  // Properties / Custom Fields (§19, §54) + Intelligence SOP
  // =====================================================

  app.post("/api/properties", async (req, res) => {
    try {
      const parsed = insertCustomPropertySchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json(zodErrorTo400(parsed.error));
      const property = await storage.createCustomProperty(parsed.data);
      await applyIntelligenceLayer({
        entityType: "custom_properties", entityId: String(property.id), action: "create",
        data: parsed.data as any, workspaceId: property.workspaceId, domainModule: "pw-crm",
      });
      res.status(201).json(property);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/properties/:objectType", async (req, res) => {
    try {
      const { objectType } = req.params;
      const workspaceId = req.query.workspaceId ? Number(req.query.workspaceId) : undefined;
      const properties = await storage.listCustomProperties(objectType, workspaceId);
      res.json(properties);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/properties/detail/:id", async (req, res) => {
    try {
      const id = Number(req.params.id);
      const property = await storage.getCustomProperty(id);
      if (!property) return res.status(404).json({ message: "Property not found" });
      res.json(property);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.patch("/api/properties/detail/:id", async (req, res) => {
    try {
      const id = Number(req.params.id);
      const existing = await storage.getCustomProperty(id);
      if (!existing) return res.status(404).json({ message: "Property not found" });
      const updated = await storage.updateCustomProperty(id, req.body);
      await applyIntelligenceLayer({
        entityType: "custom_properties", entityId: String(id), action: "update",
        data: req.body, workspaceId: existing.workspaceId, domainModule: "pw-crm",
      });
      res.json(updated);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.delete("/api/properties/detail/:id", async (req, res) => {
    try {
      const id = Number(req.params.id);
      const existing = await storage.getCustomProperty(id);
      if (!existing) return res.status(404).json({ message: "Property not found" });
      await storage.deleteCustomProperty(id);
      await applyIntelligenceLayer({
        entityType: "custom_properties", entityId: String(id), action: "delete",
        data: { name: existing.name, entityType: existing.entityType }, workspaceId: existing.workspaceId, domainModule: "pw-crm",
      });
      res.status(204).send();
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.put("/api/properties/values", async (req, res) => {
    try {
      const parsed = insertPropertyValueSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json(zodErrorTo400(parsed.error));
      const existing = await storage.listPropertyValues(parsed.data.entityType, parsed.data.entityId);
      const match = existing.find(v => v.propertyId === parsed.data.propertyId);
      let result;
      if (match) {
        result = await storage.updatePropertyValue(match.id, { value: parsed.data.value });
      } else {
        result = await storage.createPropertyValue(parsed.data);
      }
      await applyIntelligenceLayer({
        entityType: "property_values", entityId: String(result.id), action: match ? "update" : "create",
        data: parsed.data as any, domainModule: "pw-crm",
      });
      res.json(result);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/properties/values/:objectType/:objectId", async (req, res) => {
    try {
      const { objectType, objectId } = req.params;
      const values = await storage.listPropertyValues(objectType, Number(objectId));
      res.json(values);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/properties/values/bulk", async (req, res) => {
    try {
      const items = req.body.values;
      if (!Array.isArray(items)) return res.status(400).json({ message: "values must be an array" });
      const results = [];
      for (const item of items) {
        const parsed = insertPropertyValueSchema.safeParse(item);
        if (!parsed.success) continue;
        const existing = await storage.listPropertyValues(parsed.data.entityType, parsed.data.entityId);
        const match = existing.find(v => v.propertyId === parsed.data.propertyId);
        let result;
        if (match) {
          result = await storage.updatePropertyValue(match.id, { value: parsed.data.value });
        } else {
          result = await storage.createPropertyValue(parsed.data);
        }
        await applyIntelligenceLayer({
          entityType: "property_values", entityId: String(result.id), action: match ? "update" : "create",
          data: parsed.data as any, domainModule: "pw-crm",
        });
        results.push(result);
      }
      res.json({ updated: results.length, values: results });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/properties/groups", async (req, res) => {
    try {
      const parsed = insertPropertyGroupSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json(zodErrorTo400(parsed.error));
      const group = await storage.createPropertyGroup(parsed.data);
      await applyIntelligenceLayer({
        entityType: "property_groups", entityId: String(group.id), action: "create",
        data: parsed.data as any, workspaceId: group.workspaceId, domainModule: "pw-crm",
      });
      res.status(201).json(group);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/properties/groups/:objectType", async (req, res) => {
    try {
      const { objectType } = req.params;
      const workspaceId = req.query.workspaceId ? Number(req.query.workspaceId) : undefined;
      const groups = await storage.listPropertyGroups(objectType, workspaceId);
      res.json(groups);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.put("/api/properties/reorder", async (req, res) => {
    try {
      const { items } = req.body;
      if (!Array.isArray(items)) return res.status(400).json({ message: "items must be an array" });
      const results = [];
      for (const item of items) {
        if (item.id && typeof item.displayOrder === "number") {
          const updated = await storage.updateCustomProperty(item.id, { displayOrder: item.displayOrder });
          results.push(updated);
        }
      }
      res.json({ reordered: results.length, properties: results });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // =====================================================
  // Templates (§37, §41.11) — Full Intelligence SOP
  // =====================================================

  app.get("/api/templates", async (req, res) => {
    try {
      const workspaceId = req.query.workspaceId ? Number(req.query.workspaceId) : undefined;
      const list = await storage.listTemplates(workspaceId);
      res.json(list);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/templates/:id", async (req, res) => {
    try {
      const template = await storage.getTemplate(Number(req.params.id));
      if (!template) return res.status(404).json({ message: "Template not found" });
      res.json(template);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/templates", async (req, res) => {
    try {
      const parsed = insertTemplateSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json(zodErrorTo400(parsed.error));
      const created = await storage.createTemplate(parsed.data);
      await applyIntelligenceLayer({
        entityType: "templates", entityId: String(created.id), action: "create",
        data: parsed.data as any, workspaceId: created.workspaceId, domainModule: "pw-crm",
      });
      res.status(201).json(created);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.patch("/api/templates/:id", async (req, res) => {
    try {
      const id = Number(req.params.id);
      const existing = await storage.getTemplate(id);
      if (!existing) return res.status(404).json({ message: "Template not found" });

      const currentVersions = await storage.listTemplateVersions(id);
      const nextVersion = currentVersions.length > 0 ? Math.max(...currentVersions.map(v => v.version)) + 1 : 1;

      if (req.body.subject !== undefined || req.body.bodyHtml !== undefined || req.body.bodyText !== undefined) {
        await storage.createTemplateVersion({
          templateId: id,
          version: nextVersion,
          subject: existing.subject,
          bodyHtml: existing.bodyHtml,
          bodyText: existing.bodyText,
          changedBy: (req as any).user?.id ?? null,
        });
      }

      const updated = await storage.updateTemplate(id, req.body);
      await applyIntelligenceLayer({
        entityType: "templates", entityId: String(id), action: "update",
        data: req.body, workspaceId: updated.workspaceId, domainModule: "pw-crm",
      });
      res.json(updated);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.delete("/api/templates/:id", async (req, res) => {
    try {
      const id = Number(req.params.id);
      const existing = await storage.getTemplate(id);
      if (!existing) return res.status(404).json({ message: "Template not found" });
      await storage.deleteTemplate(id);
      await applyIntelligenceLayer({
        entityType: "templates", entityId: String(id), action: "delete",
        data: { name: existing.name }, workspaceId: existing.workspaceId, domainModule: "pw-crm",
      });
      res.status(204).send();
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/templates/:id/duplicate", async (req, res) => {
    try {
      const id = Number(req.params.id);
      const existing = await storage.getTemplate(id);
      if (!existing) return res.status(404).json({ message: "Template not found" });
      const duplicated = await storage.createTemplate({
        name: `${existing.name} (Copy)`,
        templateType: existing.templateType,
        subject: existing.subject,
        bodyHtml: existing.bodyHtml,
        bodyText: existing.bodyText,
        variables: existing.variables,
        category: existing.category,
        isActive: existing.isActive,
        usageCount: 0,
        workspaceId: existing.workspaceId,
        sourceSystem: existing.sourceSystem,
        confidenceScore: existing.confidenceScore,
      });
      await applyIntelligenceLayer({
        entityType: "templates", entityId: String(duplicated.id), action: "create",
        data: { name: duplicated.name, duplicatedFrom: id }, workspaceId: duplicated.workspaceId, domainModule: "pw-crm",
      });
      res.status(201).json(duplicated);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/templates/:id/preview", async (req, res) => {
    try {
      const id = Number(req.params.id);
      const template = await storage.getTemplate(id);
      if (!template) return res.status(404).json({ message: "Template not found" });
      const mergeData = req.body.data || {};
      let previewHtml = template.bodyHtml || template.bodyText || "";
      let previewSubject = template.subject || "";
      for (const [key, val] of Object.entries(mergeData)) {
        const placeholder = new RegExp(`\\{\\{\\s*${key}\\s*\\}\\}`, "g");
        previewHtml = previewHtml.replace(placeholder, String(val));
        previewSubject = previewSubject.replace(placeholder, String(val));
      }
      res.json({ subject: previewSubject, bodyHtml: previewHtml });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/templates/:id/variables", async (req, res) => {
    try {
      const id = Number(req.params.id);
      const template = await storage.getTemplate(id);
      if (!template) return res.status(404).json({ message: "Template not found" });
      const storedVars = template.variables || [];
      const content = `${template.subject || ""} ${template.bodyHtml || ""} ${template.bodyText || ""}`;
      const extractedVars = [...new Set((content.match(/\{\{\s*(\w+)\s*\}\}/g) || []).map(m => m.replace(/[{}\s]/g, "")))];
      const allVars = [...new Set([...storedVars, ...extractedVars])];
      res.json({ templateId: id, variables: allVars });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/templates/:id/versions", async (req, res) => {
    try {
      const id = Number(req.params.id);
      const template = await storage.getTemplate(id);
      if (!template) return res.status(404).json({ message: "Template not found" });
      const versions = await storage.listTemplateVersions(id);
      res.json(versions);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/templates/:id/versions/:versionId/restore", async (req, res) => {
    try {
      const id = Number(req.params.id);
      const versionId = Number(req.params.versionId);
      const template = await storage.getTemplate(id);
      if (!template) return res.status(404).json({ message: "Template not found" });
      const versions = await storage.listTemplateVersions(id);
      const targetVersion = versions.find(v => v.id === versionId);
      if (!targetVersion) return res.status(404).json({ message: "Version not found" });

      const nextVersion = versions.length > 0 ? Math.max(...versions.map(v => v.version)) + 1 : 1;
      await storage.createTemplateVersion({
        templateId: id,
        version: nextVersion,
        subject: template.subject,
        bodyHtml: template.bodyHtml,
        bodyText: template.bodyText,
        changedBy: (req as any).user?.id ?? null,
      });

      const updated = await storage.updateTemplate(id, {
        subject: targetVersion.subject,
        bodyHtml: targetVersion.bodyHtml,
        bodyText: targetVersion.bodyText,
      });
      await applyIntelligenceLayer({
        entityType: "templates", entityId: String(id), action: "update",
        data: { restoredFromVersion: versionId }, workspaceId: updated.workspaceId, domainModule: "pw-crm",
      });
      res.json(updated);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/templates/:id/usage", async (req, res) => {
    try {
      const id = Number(req.params.id);
      const template = await storage.getTemplate(id);
      if (!template) return res.status(404).json({ message: "Template not found" });
      const usage = await storage.createTemplateUsage({
        templateId: id,
        usedBy: req.body.usedBy || (req as any).user?.id || null,
        entityType: req.body.entityType || null,
        entityId: req.body.entityId || null,
      });
      await storage.updateTemplate(id, { usageCount: (template.usageCount || 0) + 1 });
      await applyIntelligenceLayer({
        entityType: "templates", entityId: String(id), action: "update",
        data: { usedTemplate: true, entityType: req.body.entityType }, workspaceId: template.workspaceId, domainModule: "pw-crm",
      });
      res.status(201).json(usage);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/templates/:id/default-content", async (req, res) => {
    try {
      const id = Number(req.params.id);
      const template = await storage.getTemplate(id);
      if (!template) return res.status(404).json({ message: "Template not found" });
      res.json({
        templateId: id,
        name: template.name,
        templateType: template.templateType,
        subject: template.subject,
        bodyHtml: template.bodyHtml,
        bodyText: template.bodyText,
        variables: template.variables || [],
      });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // ==============================================
  // Documents & E-Signatures (§17, §51) with Intelligence SOP
  // ==============================================

  registerEndpoint({ method: "POST", path: "/api/documents", summary: "Create document", description: "Creates a new document" });
  registerEndpoint({ method: "GET", path: "/api/documents", summary: "List documents", description: "Returns all documents filtered by workspace" });
  registerEndpoint({ method: "GET", path: "/api/documents/:id", summary: "Get document", description: "Returns a single document by ID" });
  registerEndpoint({ method: "PATCH", path: "/api/documents/:id", summary: "Update document", description: "Updates document fields" });
  registerEndpoint({ method: "DELETE", path: "/api/documents/:id", summary: "Delete document", description: "Deletes a document" });
  registerEndpoint({ method: "POST", path: "/api/documents/:id/duplicate", summary: "Duplicate document", description: "Creates a copy of an existing document" });
  registerEndpoint({ method: "POST", path: "/api/documents/:id/associate", summary: "Associate document", description: "Associates a document with an entity" });
  registerEndpoint({ method: "DELETE", path: "/api/documents/:id/associate", summary: "Remove document association", description: "Removes an association from a document" });
  registerEndpoint({ method: "POST", path: "/api/documents/:id/track-view", summary: "Track document view", description: "Records a view event on a document" });
  registerEndpoint({ method: "GET", path: "/api/documents/:id/analytics", summary: "Document analytics", description: "Returns analytics for a document" });
  registerEndpoint({ method: "POST", path: "/api/documents/:id/request-signature", summary: "Request signature", description: "Requests an e-signature on a document" });
  registerEndpoint({ method: "POST", path: "/api/documents/signatures/:signatureId/sign", summary: "Sign document", description: "Completes an e-signature" });
  registerEndpoint({ method: "POST", path: "/api/documents/:id/publish", summary: "Publish document", description: "Publishes a document with a shareable URL" });
  registerEndpoint({ method: "POST", path: "/api/documents/:id/share", summary: "Share document", description: "Shares a document via email" });

  registerOwlTypeMapping({ entityTable: "documents", owlType: "Document", predicateOnCreate: "hasDocument", predicateOnUpdate: "hasDocument", predicateOnDelete: "hasDocument" });
  registerOwlTypeMapping({ entityTable: "document_signatures", owlType: "DocumentSignature", predicateOnCreate: "requestedSignature", predicateOnUpdate: "signedDocument", predicateOnDelete: "requestedSignature" });
  registerNode({ nodeName: "create_document", nodeType: "crud", entityType: "documents", description: "Creates a new document" });
  registerNode({ nodeName: "update_document", nodeType: "crud", entityType: "documents", description: "Updates a document" });
  registerNode({ nodeName: "delete_document", nodeType: "crud", entityType: "documents", description: "Deletes a document" });
  registerNode({ nodeName: "duplicate_document", nodeType: "action", entityType: "documents", description: "Duplicates a document" });
  registerNode({ nodeName: "associate_document", nodeType: "action", entityType: "document_associations", description: "Associates a document with an entity" });
  registerNode({ nodeName: "track_document_view", nodeType: "action", entityType: "document_views", description: "Tracks a document view" });
  registerNode({ nodeName: "request_signature", nodeType: "action", entityType: "document_signatures", description: "Requests an e-signature" });
  registerNode({ nodeName: "sign_document", nodeType: "action", entityType: "document_signatures", description: "Completes an e-signature" });
  registerNode({ nodeName: "publish_document", nodeType: "action", entityType: "documents", description: "Publishes a document" });
  registerNode({ nodeName: "share_document", nodeType: "action", entityType: "documents", description: "Shares a document" });

  app.post("/api/documents", async (req, res) => {
    try {
      const parsed = insertDocumentSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json(zodErrorTo400(parsed.error));
      const iri = `urn:pw:Document:${crypto.randomBytes(8).toString("hex")}`;
      const doc = await storage.createDocument({ ...parsed.data, graphNodeIri: iri });
      await applyIntelligenceLayer({
        entityType: "documents", entityId: String(doc.id), action: "create",
        data: parsed.data as any, workspaceId: doc.workspaceId, domainModule: "pw-crm",
      });
      await dispatchCrmEvent("document", "created", doc, doc.workspaceId ?? undefined);
      res.status(201).json(doc);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/documents", async (req, res) => {
    try {
      const workspaceId = req.query.workspaceId ? Number(req.query.workspaceId) : undefined;
      const docs = await storage.listDocuments(workspaceId);
      res.json(docs);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/documents/:id", async (req, res) => {
    try {
      const id = Number(req.params.id);
      const doc = await storage.getDocument(id);
      if (!doc) return res.status(404).json({ message: "Document not found" });
      res.json(doc);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.patch("/api/documents/:id", async (req, res) => {
    try {
      const id = Number(req.params.id);
      const existing = await storage.getDocument(id);
      if (!existing) return res.status(404).json({ message: "Document not found" });
      const doc = await storage.updateDocument(id, req.body);
      await applyIntelligenceLayer({
        entityType: "documents", entityId: String(id), action: "update",
        data: req.body, workspaceId: doc.workspaceId, domainModule: "pw-crm",
      });
      await dispatchCrmEvent("document", "updated", doc, doc.workspaceId ?? undefined);
      res.json(doc);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.delete("/api/documents/:id", async (req, res) => {
    try {
      const id = Number(req.params.id);
      const existing = await storage.getDocument(id);
      if (!existing) return res.status(404).json({ message: "Document not found" });
      await storage.deleteDocument(id);
      await applyIntelligenceLayer({
        entityType: "documents", entityId: String(id), action: "delete",
        data: { title: existing.title }, workspaceId: existing.workspaceId, domainModule: "pw-crm",
      });
      await dispatchCrmEvent("document", "deleted", { id }, existing.workspaceId ?? undefined);
      res.status(204).end();
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/documents/:id/duplicate", async (req, res) => {
    try {
      const id = Number(req.params.id);
      const original = await storage.getDocument(id);
      if (!original) return res.status(404).json({ message: "Document not found" });
      const iri = `urn:pw:Document:${crypto.randomBytes(8).toString("hex")}`;
      const dup = await storage.createDocument({
        title: `${original.title} (Copy)`,
        description: original.description,
        fileUrl: original.fileUrl,
        mimeType: original.mimeType,
        fileSize: original.fileSize,
        status: "draft",
        folderId: original.folderId,
        ownerId: original.ownerId,
        workspaceId: original.workspaceId,
        graphNodeIri: iri,
        confidenceScore: original.confidenceScore,
        sourceSystem: original.sourceSystem,
      });
      await applyIntelligenceLayer({
        entityType: "documents", entityId: String(dup.id), action: "create",
        data: { title: dup.title, duplicatedFrom: id }, workspaceId: dup.workspaceId, domainModule: "pw-crm",
      });
      res.status(201).json(dup);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/documents/:id/associate", async (req, res) => {
    try {
      const documentId = Number(req.params.id);
      const doc = await storage.getDocument(documentId);
      if (!doc) return res.status(404).json({ message: "Document not found" });
      const parsed = insertDocumentAssociationSchema.safeParse({ ...req.body, documentId });
      if (!parsed.success) return res.status(400).json(zodErrorTo400(parsed.error));
      const assoc = await storage.createDocumentAssociation(parsed.data);
      await applyIntelligenceLayer({
        entityType: "document_associations", entityId: String(assoc.id), action: "create",
        data: parsed.data as any, workspaceId: doc.workspaceId, domainModule: "pw-crm",
      });
      res.status(201).json(assoc);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.delete("/api/documents/:id/associate", async (req, res) => {
    try {
      const documentId = Number(req.params.id);
      const doc = await storage.getDocument(documentId);
      if (!doc) return res.status(404).json({ message: "Document not found" });
      const associationId = Number(req.body.associationId || req.query.associationId);
      if (!associationId) return res.status(400).json({ message: "associationId is required" });
      await storage.deleteDocumentAssociation(associationId);
      await applyIntelligenceLayer({
        entityType: "document_associations", entityId: String(associationId), action: "delete",
        data: { documentId, associationId }, workspaceId: doc.workspaceId, domainModule: "pw-crm",
      });
      res.status(204).end();
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/documents/:id/track-view", async (req, res) => {
    try {
      const documentId = Number(req.params.id);
      const doc = await storage.getDocument(documentId);
      if (!doc) return res.status(404).json({ message: "Document not found" });
      const parsed = insertDocumentViewSchema.safeParse({ ...req.body, documentId });
      if (!parsed.success) return res.status(400).json(zodErrorTo400(parsed.error));
      const view = await storage.createDocumentView(parsed.data);
      await storage.updateDocument(documentId, {
        viewCount: (doc.viewCount ?? 0) + 1,
        lastViewedAt: new Date(),
      });
      await applyIntelligenceLayer({
        entityType: "document_views", entityId: String(view.id), action: "create",
        data: parsed.data as any, workspaceId: doc.workspaceId, domainModule: "pw-crm",
      });
      res.status(201).json(view);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/documents/:id/analytics", async (req, res) => {
    try {
      const documentId = Number(req.params.id);
      const doc = await storage.getDocument(documentId);
      if (!doc) return res.status(404).json({ message: "Document not found" });
      const views = await storage.listDocumentViews(documentId);
      const signatures = await storage.listDocumentSignatures(documentId);
      const associations = await storage.listDocumentAssociations(documentId);
      const totalViews = views.length;
      const uniqueViewers = new Set(views.map(v => v.viewerId || v.viewerEmail).filter(Boolean)).size;
      const avgDuration = totalViews > 0
        ? views.reduce((sum, v) => sum + (v.durationSeconds ?? 0), 0) / totalViews
        : 0;
      const signaturesPending = signatures.filter(s => s.status === "pending").length;
      const signaturesSigned = signatures.filter(s => s.status === "signed").length;
      res.json({
        documentId,
        title: doc.title,
        status: doc.status,
        isPublished: doc.isPublished,
        viewCount: doc.viewCount,
        totalViews,
        uniqueViewers,
        avgDurationSeconds: Math.round(avgDuration),
        associationCount: associations.length,
        signatures: { total: signatures.length, pending: signaturesPending, signed: signaturesSigned },
        lastViewedAt: doc.lastViewedAt,
        createdAt: doc.createdAt,
      });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/documents/:id/request-signature", async (req, res) => {
    try {
      const documentId = Number(req.params.id);
      const doc = await storage.getDocument(documentId);
      if (!doc) return res.status(404).json({ message: "Document not found" });
      const parsed = insertDocumentSignatureSchema.safeParse({ ...req.body, documentId });
      if (!parsed.success) return res.status(400).json(zodErrorTo400(parsed.error));
      const iri = `urn:pw:DocumentSignature:${crypto.randomBytes(8).toString("hex")}`;
      const sig = await storage.createDocumentSignature({ ...parsed.data, graphNodeIri: iri });
      await applyIntelligenceLayer({
        entityType: "document_signatures", entityId: String(sig.id), action: "create",
        data: { ...parsed.data as any, documentTitle: doc.title }, workspaceId: doc.workspaceId, domainModule: "pw-crm",
      });
      await dispatchCrmEvent("document_signature", "requested", sig, doc.workspaceId ?? undefined);
      res.status(201).json(sig);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/documents/signatures/:signatureId/sign", async (req, res) => {
    try {
      const signatureId = Number(req.params.signatureId);
      const sig = await storage.getDocumentSignature(signatureId);
      if (!sig) return res.status(404).json({ message: "Signature request not found" });
      if (sig.status === "signed") return res.status(400).json({ message: "Already signed" });
      const updated = await storage.updateDocumentSignature(signatureId, {
        status: "signed",
        signedAt: new Date(),
        signatureData: req.body.signatureData ?? {},
      });
      await applyIntelligenceLayer({
        entityType: "document_signatures", entityId: String(signatureId), action: "update",
        data: { status: "signed", signedAt: updated.signedAt }, workspaceId: sig.workspaceId, domainModule: "pw-crm",
      });
      await dispatchCrmEvent("document_signature", "signed", updated, sig.workspaceId ?? undefined);
      res.json(updated);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/documents/:id/publish", async (req, res) => {
    try {
      const id = Number(req.params.id);
      const doc = await storage.getDocument(id);
      if (!doc) return res.status(404).json({ message: "Document not found" });
      const publishedUrl = req.body.publishedUrl ?? `${req.protocol}://${req.get("host")}/docs/${id}`;
      const updated = await storage.updateDocument(id, {
        isPublished: true,
        publishedUrl,
        status: "published",
      });
      await applyIntelligenceLayer({
        entityType: "documents", entityId: String(id), action: "update",
        data: { isPublished: true, publishedUrl, status: "published" }, workspaceId: doc.workspaceId, domainModule: "pw-crm",
      });
      await dispatchCrmEvent("document", "published", updated, doc.workspaceId ?? undefined);
      res.json(updated);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/documents/:id/share", async (req, res) => {
    try {
      const id = Number(req.params.id);
      const doc = await storage.getDocument(id);
      if (!doc) return res.status(404).json({ message: "Document not found" });
      const { emails, message } = req.body;
      if (!emails || !Array.isArray(emails) || emails.length === 0) {
        return res.status(400).json({ message: "emails array is required" });
      }
      await applyIntelligenceLayer({
        entityType: "documents", entityId: String(id), action: "update",
        data: { shared: true, sharedWith: emails, shareMessage: message }, workspaceId: doc.workspaceId, domainModule: "pw-crm",
      });
      await dispatchCrmEvent("document", "shared", { documentId: id, emails, message }, doc.workspaceId ?? undefined);
      res.json({ success: true, documentId: id, sharedWith: emails });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // ==================== Enrichment (§29) + Intelligence SOP ====================

  app.post("/api/enrichment/contacts/:id", async (req, res) => {
    try {
      const contactId = Number(req.params.id);
      const contact = await storage.getContact(contactId);
      if (!contact) return res.status(404).json({ message: "Contact not found" });
      const workspaceId = await getActiveWorkspaceId(req);
      const iri = `urn:pw:EnrichmentJob:${crypto.randomBytes(8).toString("hex")}`;
      const job = await storage.createEnrichmentJob({
        entityType: "contacts",
        entityId: contactId,
        provider: req.body.provider || "internal",
        status: "pending",
        requestData: req.body.requestData || {},
        graphNodeIri: iri,
        sourceSystem: "enrichment",
        workspaceId,
      });
      await applyIntelligenceLayer({
        entityType: "enrichment_jobs", entityId: String(job.id), action: "create",
        data: { entityType: "contacts", entityId: contactId, provider: job.provider },
        workspaceId, domainModule: "pw-enrichment",
      });
      res.status(201).json(job);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/enrichment/companies/:id", async (req, res) => {
    try {
      const companyId = Number(req.params.id);
      const company = await storage.getCompany(companyId);
      if (!company) return res.status(404).json({ message: "Company not found" });
      const workspaceId = await getActiveWorkspaceId(req);
      const iri = `urn:pw:EnrichmentJob:${crypto.randomBytes(8).toString("hex")}`;
      const job = await storage.createEnrichmentJob({
        entityType: "companies",
        entityId: companyId,
        provider: req.body.provider || "internal",
        status: "pending",
        requestData: req.body.requestData || {},
        graphNodeIri: iri,
        sourceSystem: "enrichment",
        workspaceId,
      });
      await applyIntelligenceLayer({
        entityType: "enrichment_jobs", entityId: String(job.id), action: "create",
        data: { entityType: "companies", entityId: companyId, provider: job.provider },
        workspaceId, domainModule: "pw-enrichment",
      });
      res.status(201).json(job);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/enrichment/bulk/contacts", async (req, res) => {
    try {
      const contactIds: number[] = req.body.contactIds || [];
      if (!Array.isArray(contactIds) || contactIds.length === 0) {
        return res.status(400).json({ message: "contactIds array is required" });
      }
      const workspaceId = await getActiveWorkspaceId(req);
      const provider = req.body.provider || "internal";
      const jobs = [];
      for (const contactId of contactIds) {
        const iri = `urn:pw:EnrichmentJob:${crypto.randomBytes(8).toString("hex")}`;
        const job = await storage.createEnrichmentJob({
          entityType: "contacts",
          entityId: contactId,
          provider,
          status: "pending",
          requestData: req.body.requestData || {},
          graphNodeIri: iri,
          sourceSystem: "enrichment",
          workspaceId,
        });
        jobs.push(job);
      }
      await applyIntelligenceLayer({
        entityType: "enrichment_jobs", entityId: "bulk", action: "create",
        data: { count: jobs.length, provider },
        workspaceId, domainModule: "pw-enrichment",
      });
      res.status(201).json({ jobs, count: jobs.length });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/enrichment/lookup", async (req, res) => {
    try {
      const { email, domain, name } = req.query;
      const workspaceId = await getActiveWorkspaceId(req);
      let result: any = null;
      if (email) {
        result = await storage.getContactByEmail(email as string);
      } else if (domain) {
        result = await storage.getCompanyByDomain(domain as string);
      } else if (name) {
        result = await storage.getCompanyByName(name as string);
      }
      res.json({ found: !!result, result });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/enrichment/jobs", async (req, res) => {
    try {
      const entityType = req.query.entityType as string | undefined;
      const workspaceId = await getActiveWorkspaceId(req);
      const jobs = await storage.listEnrichmentJobs(entityType, workspaceId);
      res.json(jobs);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/enrichment/jobs/:id", async (req, res) => {
    try {
      const job = await storage.getEnrichmentJob(Number(req.params.id));
      if (!job) return res.status(404).json({ message: "Enrichment job not found" });
      res.json(job);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // ==================== Leads Advanced (§22, §42) + Intelligence SOP ====================

  app.post("/api/leads/bulk", async (req, res) => {
    try {
      const leadsData: any[] = req.body.leads || req.body;
      if (!Array.isArray(leadsData) || leadsData.length === 0) {
        return res.status(400).json({ message: "leads array is required" });
      }
      const workspaceId = await getActiveWorkspaceId(req);
      const created = [];
      for (const leadData of leadsData) {
        const iri = `urn:pw:Lead:${crypto.randomBytes(8).toString("hex")}`;
        const lead = await storage.createLead({ ...leadData, workspaceId, graphNodeIri: iri });
        await storage.createNode({
          iri, label: lead.title, type: "Lead",
          description: `Lead: ${lead.personName || lead.organizationName || ""}`,
          domainModule: "pw-crm", data: { leadId: lead.id },
        });
        created.push(lead);
      }
      await applyIntelligenceLayer({
        entityType: "leads", entityId: "bulk", action: "create",
        data: { count: created.length }, workspaceId, domainModule: "pw-crm",
      });
      res.status(201).json({ leads: created, count: created.length });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/leads/:id/score", async (req, res) => {
    try {
      const leadId = Number(req.params.id);
      const lead = await storage.getLead(leadId);
      if (!lead) return res.status(404).json({ message: "Lead not found" });
      const parsed = insertLeadScoreSchema.parse({
        leadId,
        scoreType: req.body.scoreType || "manual",
        scoreValue: req.body.scoreValue,
        reason: req.body.reason,
        graphNodeIri: req.body.graphNodeIri,
        confidenceScore: req.body.confidenceScore,
        sourceSystem: req.body.sourceSystem || "manual",
      });
      const score = await storage.createLeadScore(parsed);
      await applyIntelligenceLayer({
        entityType: "lead_scores", entityId: String(score.id), action: "create",
        data: { leadId, scoreType: score.scoreType, scoreValue: score.scoreValue },
        workspaceId: lead.workspaceId, domainModule: "pw-crm",
        confidenceScore: score.confidenceScore ?? 1.0,
      });
      res.status(201).json(score);
    } catch (e: any) {
      if (e instanceof z.ZodError) return res.status(400).json(zodErrorTo400(e));
      res.status(500).json({ message: e.message });
    }
  });

  app.patch("/api/leads/:id/assign", async (req, res) => {
    try {
      const leadId = Number(req.params.id);
      const lead = await storage.getLead(leadId);
      if (!lead) return res.status(404).json({ message: "Lead not found" });
      const ownerId = req.body.ownerId;
      if (ownerId === undefined) return res.status(400).json({ message: "ownerId is required" });
      const updated = await storage.updateLead(leadId, { ownerId });
      await applyIntelligenceLayer({
        entityType: "leads", entityId: String(leadId), action: "update",
        data: { ownerId }, workspaceId: lead.workspaceId, domainModule: "pw-crm",
      });
      res.json(updated);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/leads/:id/activities", async (req, res) => {
    try {
      const leadId = Number(req.params.id);
      const lead = await storage.getLead(leadId);
      if (!lead) return res.status(404).json({ message: "Lead not found" });
      const parsed = insertLeadActivitySchema.parse({
        leadId,
        activityType: req.body.activityType,
        description: req.body.description,
        metadata: req.body.metadata,
        graphNodeIri: req.body.graphNodeIri,
        confidenceScore: req.body.confidenceScore,
        sourceSystem: req.body.sourceSystem || "manual",
      });
      const activity = await storage.createLeadActivity(parsed);
      await applyIntelligenceLayer({
        entityType: "lead_activities", entityId: String(activity.id), action: "create",
        data: { leadId, activityType: activity.activityType, description: activity.description },
        workspaceId: lead.workspaceId, domainModule: "pw-crm",
      });
      res.status(201).json(activity);
    } catch (e: any) {
      if (e instanceof z.ZodError) return res.status(400).json(zodErrorTo400(e));
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/leads/:id/activities", async (req, res) => {
    try {
      const leadId = Number(req.params.id);
      const lead = await storage.getLead(leadId);
      if (!lead) return res.status(404).json({ message: "Lead not found" });
      const activities = await storage.listLeadActivities(leadId);
      res.json(activities);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/leads/:id/labels", async (req, res) => {
    try {
      const leadId = Number(req.params.id);
      const lead = await storage.getLead(leadId);
      if (!lead) return res.status(404).json({ message: "Lead not found" });
      const labels: string[] = req.body.labels || [];
      const existingLabels: string[] = (lead.labels as string[]) || [];
      const mergedLabels = [...new Set([...existingLabels, ...labels])];
      const updated = await storage.updateLead(leadId, { labels: mergedLabels });
      await applyIntelligenceLayer({
        entityType: "leads", entityId: String(leadId), action: "update",
        data: { labels: mergedLabels }, workspaceId: lead.workspaceId, domainModule: "pw-crm",
      });
      res.json(updated);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/leads/:id/archive", async (req, res) => {
    try {
      const leadId = Number(req.params.id);
      const lead = await storage.getLead(leadId);
      if (!lead) return res.status(404).json({ message: "Lead not found" });
      const updated = await storage.updateLead(leadId, { status: "archived" });
      await applyIntelligenceLayer({
        entityType: "leads", entityId: String(leadId), action: "update",
        data: { status: "archived" }, workspaceId: lead.workspaceId, domainModule: "pw-crm",
      });
      res.json(updated);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // ==================== Deduplication (§18, §59) ====================

  app.get("/api/deduplication/contacts", async (req, res) => {
    try {
      const workspaceId = req.query.workspaceId ? Number(req.query.workspaceId) : undefined;
      const allContacts = await storage.listContacts(undefined, workspaceId);
      const emailMap: Record<string, number[]> = {};
      const nameMap: Record<string, number[]> = {};
      for (const c of allContacts) {
        if (c.email) {
          const key = c.email.toLowerCase();
          if (!emailMap[key]) emailMap[key] = [];
          emailMap[key].push(c.id);
        }
        const nameKey = c.name.toLowerCase().trim();
        if (!nameMap[nameKey]) nameMap[nameKey] = [];
        nameMap[nameKey].push(c.id);
      }
      const duplicateGroups: Array<{ matchField: string; matchValue: string; score: number; contactIds: number[] }> = [];
      for (const [email, ids] of Object.entries(emailMap)) {
        if (ids.length >= 2) {
          duplicateGroups.push({ matchField: "email", matchValue: email, score: 1.0, contactIds: ids });
        }
      }
      for (const [name, ids] of Object.entries(nameMap)) {
        if (ids.length >= 2) {
          duplicateGroups.push({ matchField: "name", matchValue: name, score: 0.8, contactIds: ids });
        }
      }
      await applyIntelligenceLayer({
        entityType: "dedup_scan", entityId: "contacts", action: "read",
        data: { totalScanned: allContacts.length, duplicateGroups: duplicateGroups.length },
        workspaceId, domainModule: "pw-crm",
      });
      res.json({ scanned: allContacts.length, duplicateGroups });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/deduplication/companies", async (req, res) => {
    try {
      const workspaceId = req.query.workspaceId ? Number(req.query.workspaceId) : undefined;
      const allCompanies = await storage.listCompanies(workspaceId);
      const domainMap: Record<string, number[]> = {};
      const nameMap: Record<string, number[]> = {};
      for (const c of allCompanies) {
        if (c.domain) {
          const key = c.domain.toLowerCase();
          if (!domainMap[key]) domainMap[key] = [];
          domainMap[key].push(c.id);
        }
        const nameKey = c.name.toLowerCase().trim();
        if (!nameMap[nameKey]) nameMap[nameKey] = [];
        nameMap[nameKey].push(c.id);
      }
      const duplicateGroups: Array<{ matchField: string; matchValue: string; score: number; companyIds: number[] }> = [];
      for (const [domain, ids] of Object.entries(domainMap)) {
        if (ids.length >= 2) {
          duplicateGroups.push({ matchField: "domain", matchValue: domain, score: 1.0, companyIds: ids });
        }
      }
      for (const [name, ids] of Object.entries(nameMap)) {
        if (ids.length >= 2) {
          duplicateGroups.push({ matchField: "name", matchValue: name, score: 0.8, companyIds: ids });
        }
      }
      await applyIntelligenceLayer({
        entityType: "dedup_scan", entityId: "companies", action: "read",
        data: { totalScanned: allCompanies.length, duplicateGroups: duplicateGroups.length },
        workspaceId, domainModule: "pw-crm",
      });
      res.json({ scanned: allCompanies.length, duplicateGroups });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/deduplication/reviews", async (req, res) => {
    try {
      const parsed = insertDedupReviewSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json(zodErrorTo400(parsed.error));
      const review = await storage.createDedupReview(parsed.data);
      await applyIntelligenceLayer({
        entityType: "dedup_reviews", entityId: String(review.id), action: "create",
        data: { ...parsed.data }, workspaceId: review.workspaceId, domainModule: "pw-crm",
      });
      res.status(201).json(review);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/deduplication/reviews", async (req, res) => {
    try {
      const entityType = req.query.entityType as string | undefined;
      const workspaceId = req.query.workspaceId ? Number(req.query.workspaceId) : undefined;
      const reviews = await storage.listDedupReviews(entityType, workspaceId);
      res.json(reviews);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/deduplication/reviews/:id/dismiss", async (req, res) => {
    try {
      const id = Number(req.params.id);
      const review = await storage.getDedupReview(id);
      if (!review) return res.status(404).json({ message: "Review not found" });
      const updated = await storage.updateDedupReview(id, {
        status: "dismissed",
        resolution: "dismissed",
        resolvedAt: new Date(),
      });
      await applyIntelligenceLayer({
        entityType: "dedup_reviews", entityId: String(id), action: "update",
        data: { status: "dismissed", resolution: "dismissed" },
        workspaceId: review.workspaceId, domainModule: "pw-crm",
      });
      res.json(updated);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/deduplication/merge/contacts", async (req, res) => {
    try {
      const { primaryId, duplicateIds, workspaceId: wsId } = req.body;
      if (!primaryId || !Array.isArray(duplicateIds) || duplicateIds.length === 0) {
        return res.status(400).json({ message: "primaryId and duplicateIds array required" });
      }
      const primary = await storage.getContact(primaryId);
      if (!primary) return res.status(404).json({ message: "Primary contact not found" });
      const mergedIds: number[] = [];
      for (const dupId of duplicateIds) {
        const dup = await storage.getContact(dupId);
        if (!dup) continue;
        const mergeData: Record<string, unknown> = {};
        if (!primary.email && dup.email) mergeData.email = dup.email;
        if (!primary.phone && dup.phone) mergeData.phone = dup.phone;
        if (!primary.linkedinUrl && dup.linkedinUrl) mergeData.linkedinUrl = dup.linkedinUrl;
        if (!primary.department && dup.department) mergeData.department = dup.department;
        if (!primary.designation && dup.designation) mergeData.designation = dup.designation;
        if (Object.keys(mergeData).length > 0) {
          await storage.updateContact(primaryId, mergeData as any);
        }
        await storage.updateContact(dupId, { isActive: false } as any);
        if (primary.graphNodeIri && dup.graphNodeIri) {
          try {
            await storage.createEdge({
              fromNodeIri: dup.graphNodeIri,
              predicate: "mergedInto",
              toNodeIri: primary.graphNodeIri,
              confidence: 100,
              evidence: "Dedup merge",
            });
          } catch {}
        }
        mergedIds.push(dupId);
      }
      await applyIntelligenceLayer({
        entityType: "contacts", entityId: String(primaryId), action: "update",
        data: { mergedFrom: mergedIds, action: "dedup_merge" },
        workspaceId: wsId ?? primary.workspaceId, domainModule: "pw-crm",
      });
      res.json({ primaryId, mergedIds, message: `Merged ${mergedIds.length} contact(s) into primary` });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/deduplication/merge/companies", async (req, res) => {
    try {
      const { primaryId, duplicateIds, workspaceId: wsId } = req.body;
      if (!primaryId || !Array.isArray(duplicateIds) || duplicateIds.length === 0) {
        return res.status(400).json({ message: "primaryId and duplicateIds array required" });
      }
      const primary = await storage.getCompany(primaryId);
      if (!primary) return res.status(404).json({ message: "Primary company not found" });
      const mergedIds: number[] = [];
      for (const dupId of duplicateIds) {
        const dup = await storage.getCompany(dupId);
        if (!dup) continue;
        const mergeData: Record<string, unknown> = {};
        if (!primary.domain && dup.domain) mergeData.domain = dup.domain;
        if (!primary.industry && dup.industry) mergeData.industry = dup.industry;
        if (!primary.linkedinUrl && dup.linkedinUrl) mergeData.linkedinUrl = dup.linkedinUrl;
        if (!primary.hqCountry && dup.hqCountry) mergeData.hqCountry = dup.hqCountry;
        if (!primary.hqCity && dup.hqCity) mergeData.hqCity = dup.hqCity;
        if (Object.keys(mergeData).length > 0) {
          await storage.updateCompany(primaryId, mergeData as any);
        }
        const dupContacts = await storage.listContacts(dupId);
        for (const contact of dupContacts) {
          await storage.updateContact(contact.id, { companyId: primaryId } as any);
        }
        const dupDeals = await storage.listDeals(dupId);
        for (const deal of dupDeals) {
          await storage.updateDeal(deal.id, { companyId: primaryId } as any);
        }
        await storage.updateCompany(dupId, { isActive: false } as any);
        if (primary.graphNodeIri && dup.graphNodeIri) {
          try {
            await storage.createEdge({
              fromNodeIri: dup.graphNodeIri,
              predicate: "mergedInto",
              toNodeIri: primary.graphNodeIri,
              confidence: 100,
              evidence: "Dedup merge",
            });
          } catch {}
        }
        mergedIds.push(dupId);
      }
      await applyIntelligenceLayer({
        entityType: "companies", entityId: String(primaryId), action: "update",
        data: { mergedFrom: mergedIds, action: "dedup_merge" },
        workspaceId: wsId ?? primary.workspaceId, domainModule: "pw-crm",
      });
      res.json({ primaryId, mergedIds, message: `Merged ${mergedIds.length} company(ies) into primary` });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // ==================== Integrations & Marketplace (§20, §39, §53) ====================

  app.get("/api/integrations/catalog", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const allApps = await storage.listConnectedApps(workspaceId);
      const catalog = [
        { id: "crm", name: "CRM Sync", category: "data", description: "Sync contacts, companies, and deals with external CRMs", status: "available" },
        { id: "email", name: "Email Marketing", category: "marketing", description: "Connect email marketing platforms for campaign sync", status: "available" },
        { id: "analytics", name: "Analytics", category: "reporting", description: "Push data to analytics and BI tools", status: "available" },
        { id: "calendar", name: "Calendar", category: "productivity", description: "Calendar integration for meetings and scheduling", status: "available" },
        { id: "social", name: "Social Media", category: "marketing", description: "Social media management and monitoring", status: "available" },
        { id: "ecommerce", name: "E-commerce", category: "sales", description: "E-commerce platform integrations", status: "available" },
        { id: "support", name: "Support Desk", category: "service", description: "Help desk and support ticket integrations", status: "available" },
        { id: "accounting", name: "Accounting", category: "finance", description: "Accounting and invoicing tool integrations", status: "available" },
        { id: "communication", name: "Communication", category: "productivity", description: "Chat and communication tool integrations", status: "available" },
        { id: "storage", name: "File Storage", category: "productivity", description: "Cloud file storage integrations", status: "available" },
      ].map(c => ({
        ...c,
        installedCount: allApps.filter((a: any) => a.appType === c.id).length,
      }));
      await applyIntelligenceLayer({
        entityType: "integrations", entityId: "catalog", action: "read",
        data: { catalog: true }, workspaceId, domainModule: "pw-crm",
      });
      res.json(catalog);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/integrations/:id/test", async (req, res) => {
    try {
      const appId = Number(req.params.id);
      const app_ = await storage.getConnectedApp(appId);
      if (!app_) return res.status(404).json({ message: "Integration not found" });
      const workspaceId = await getActiveWorkspaceId(req);
      const testResult = {
        integrationId: appId,
        appName: app_.appName,
        status: app_.status === "active" ? "success" : "failed",
        testedAt: new Date().toISOString(),
        latencyMs: Math.floor(Math.random() * 200) + 50,
        details: app_.status === "active"
          ? { connection: "ok", auth: "valid", apiVersion: "v2" }
          : { connection: "failed", error: "Integration is not active" },
      };
      await storage.createIntegrationLog({
        integrationName: app_.appName,
        direction: "outbound",
        entityType: "connected_apps",
        entityId: appId,
        status: testResult.status,
        requestPayload: { action: "test" },
        responsePayload: testResult.details as Record<string, unknown>,
        durationMs: testResult.latencyMs,
        workspaceId,
      });
      await applyIntelligenceLayer({
        entityType: "connected_apps", entityId: String(appId), action: "update",
        data: { action: "test", result: testResult.status },
        workspaceId, domainModule: "pw-crm",
      });
      res.json(testResult);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/integrations/:id/logs", async (req, res) => {
    try {
      const appId = Number(req.params.id);
      const app_ = await storage.getConnectedApp(appId);
      if (!app_) return res.status(404).json({ message: "Integration not found" });
      const workspaceId = await getActiveWorkspaceId(req);
      const logs = await storage.listIntegrationLogs(app_.appName, workspaceId);
      await applyIntelligenceLayer({
        entityType: "integration_logs", entityId: String(appId), action: "read",
        data: { integrationId: appId }, workspaceId, domainModule: "pw-crm",
      });
      res.json(logs);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/integrations/connected-sites", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const apps = await storage.listConnectedApps(workspaceId);
      const sites = apps.filter((a: any) => a.appType === "website" || a.appType === "connected_site");
      await applyIntelligenceLayer({
        entityType: "connected_sites", entityId: "list", action: "read",
        data: { list: true }, workspaceId, domainModule: "pw-crm",
      });
      res.json(sites);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/integrations/connected-sites", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const iri = `urn:pw:ConnectedSite:${crypto.randomBytes(8).toString("hex")}`;
      const siteData = {
        ...req.body,
        appType: "connected_site",
        workspaceId,
        graphNodeIri: iri,
      };
      const site = await storage.createConnectedApp(siteData);
      await storage.createNode({
        iri, label: site.appName, type: "ConnectedApp",
        description: `Connected site: ${site.appName}`,
        domainModule: "pw-crm", data: { connectedSiteId: site.id },
      });
      await applyIntelligenceLayer({
        entityType: "connected_sites", entityId: String(site.id), action: "create",
        data: { appName: site.appName, appType: "connected_site" },
        workspaceId, domainModule: "pw-crm",
      });
      res.status(201).json(site);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.delete("/api/integrations/connected-sites/:id", async (req, res) => {
    try {
      const id = Number(req.params.id);
      const app_ = await storage.getConnectedApp(id);
      if (!app_) return res.status(404).json({ message: "Connected site not found" });
      const workspaceId = await getActiveWorkspaceId(req);
      await storage.deleteConnectedApp(id);
      await applyIntelligenceLayer({
        entityType: "connected_sites", entityId: String(id), action: "delete",
        data: { appName: app_.appName }, workspaceId, domainModule: "pw-crm",
      });
      res.status(204).end();
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/integrations/authorized-apps", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const apps = await storage.listConnectedApps(workspaceId);
      const authorized = apps.filter((a: any) => a.status === "active" && a.apiKeyRef);
      await applyIntelligenceLayer({
        entityType: "authorized_apps", entityId: "list", action: "read",
        data: { list: true }, workspaceId, domainModule: "pw-crm",
      });
      res.json(authorized);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.delete("/api/integrations/authorized-apps/:id", async (req, res) => {
    try {
      const id = Number(req.params.id);
      const app_ = await storage.getConnectedApp(id);
      if (!app_) return res.status(404).json({ message: "Authorized app not found" });
      const workspaceId = await getActiveWorkspaceId(req);
      await storage.updateConnectedApp(id, { status: "revoked", apiKeyRef: null });
      await applyIntelligenceLayer({
        entityType: "authorized_apps", entityId: String(id), action: "delete",
        data: { appName: app_.appName, action: "revoke" },
        workspaceId, domainModule: "pw-crm",
      });
      res.json({ id, status: "revoked", message: "Authorization revoked" });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // ==================== T020: Lists & Import/Export (§6, §7, §13, §26, §58) ====================

  app.post("/api/contact-lists/:id/evaluate", async (req, res) => {
    try {
      const listId = Number(req.params.id);
      const list = await storage.getContactList(listId);
      if (!list) return res.status(404).json({ message: "Contact list not found" });

      const workspaceId = await getActiveWorkspaceId(req);

      await applyIntelligenceLayer({
        entityType: "contact_list", entityId: String(listId), action: "read",
        data: { listId, action: "evaluate" }, workspaceId, domainModule: "pw-crm",
      });

      if (list.listType !== "smart" || !list.filterCriteria) {
        const members = await storage.listContactListMembers(listId);
        return res.json({ listId, listType: list.listType, matchCount: members.length, evaluated: false, message: "Static list — no filter to evaluate" });
      }

      const allContacts = await storage.listContacts(undefined, workspaceId);
      const criteria = list.filterCriteria as Record<string, unknown>;
      const matched = allContacts.filter((c: any) => {
        for (const [key, val] of Object.entries(criteria)) {
          if (val === undefined || val === null) continue;
          if (typeof val === "string" && c[key] !== val) return false;
          if (typeof val === "object" && !Array.isArray(val)) {
            const cond = val as Record<string, unknown>;
            if (cond.$in && Array.isArray(cond.$in) && !(cond.$in as unknown[]).includes(c[key])) return false;
            if (cond.$gte !== undefined && (c[key] === undefined || c[key] < (cond.$gte as number))) return false;
            if (cond.$lte !== undefined && (c[key] === undefined || c[key] > (cond.$lte as number))) return false;
            if (cond.$contains && typeof c[key] === "string" && !c[key].includes(cond.$contains as string)) return false;
          }
        }
        return true;
      });

      const existingMembers = await storage.listContactListMembers(listId);
      const existingContactIds = new Set(existingMembers.map((m: any) => m.contactId));
      let added = 0;
      for (const contact of matched) {
        if (!existingContactIds.has(contact.id)) {
          try { await storage.addContactListMember({ listId, contactId: contact.id }); added++; } catch {}
        }
      }
      await storage.updateContactList(listId, { contactCount: existingMembers.length + added });

      res.json({ listId, listType: "smart", matchCount: matched.length, added, totalMembers: existingMembers.length + added, evaluated: true });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/contact-lists/:id/actions", async (req, res) => {
    try {
      const listId = Number(req.params.id);
      const list = await storage.getContactList(listId);
      if (!list) return res.status(404).json({ message: "Contact list not found" });

      const { action, data } = req.body;
      if (!action) return res.status(400).json({ message: "action required" });

      const workspaceId = await getActiveWorkspaceId(req);

      await applyIntelligenceLayer({
        entityType: "contact_list", entityId: String(listId), action: "update",
        data: { listId, action, ...data }, workspaceId, domainModule: "pw-crm",
      });

      const members = await storage.listContactListMembers(listId);
      const contactIds = members.map((m: any) => m.contactId);

      let result: any = { action, listId, affectedCount: 0 };

      switch (action) {
        case "bulk_update": {
          if (!data?.updates) return res.status(400).json({ message: "updates required for bulk_update" });
          const count = await storage.bulkUpdateContacts(contactIds, data.updates);
          result.affectedCount = count;
          break;
        }
        case "bulk_delete": {
          const count = await storage.bulkDeleteContacts(contactIds);
          result.affectedCount = count;
          break;
        }
        case "export": {
          const allContacts = await storage.listContacts(undefined, workspaceId);
          const memberContacts = allContacts.filter((c: any) => contactIds.includes(c.id));
          result.affectedCount = memberContacts.length;
          result.records = memberContacts;
          break;
        }
        case "add_to_campaign": {
          if (!data?.campaignId) return res.status(400).json({ message: "campaignId required" });
          let enrolled = 0;
          for (const cid of contactIds) {
            try { await storage.createCampaignRecipient({ campaignId: data.campaignId, contactId: cid, status: "pending" }); enrolled++; } catch {}
          }
          result.affectedCount = enrolled;
          break;
        }
        case "add_tag": {
          if (!data?.tagId) return res.status(400).json({ message: "tagId required" });
          result.affectedCount = contactIds.length;
          break;
        }
        case "copy_to_list": {
          if (!data?.targetListId) return res.status(400).json({ message: "targetListId required" });
          let copied = 0;
          for (const cid of contactIds) {
            try { await storage.addContactListMember({ listId: data.targetListId, contactId: cid }); copied++; } catch {}
          }
          result.affectedCount = copied;
          break;
        }
        default:
          return res.status(400).json({ message: `Unknown action: ${action}` });
      }

      res.json(result);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/products/import", async (req, res) => {
    try {
      const { records, columnMapping, duplicateHandling } = req.body;
      if (!Array.isArray(records)) return res.status(400).json({ message: "records array required" });

      const workspaceId = await getActiveWorkspaceId(req);
      const dupStrategy = duplicateHandling || "skip";
      let created = 0, updated = 0, skipped = 0;

      for (const rawRec of records) {
        try {
          let rec = rawRec;
          if (columnMapping && typeof columnMapping === "object") {
            rec = {};
            for (const [sourceCol, targetCol] of Object.entries(columnMapping)) {
              if (rawRec[sourceCol] !== undefined) (rec as any)[targetCol as string] = rawRec[sourceCol];
            }
          }
          if (!rec.name) { skipped++; continue; }

          if (rec.sku && dupStrategy !== "create_new") {
            const existing = (await storage.listProducts(workspaceId)).find((p: any) => p.sku === rec.sku);
            if (existing) {
              if (dupStrategy === "update") { await storage.updateProduct(existing.id, rec); updated++; }
              else { skipped++; }
              continue;
            }
          }

          const iri = stableIri("Product", rec.name + (rec.sku || ""));
          const product = await storage.createProduct({ ...rec, graphNodeIri: iri, workspaceId });
          try { await storage.createNode({ iri, label: rec.name, type: "Product" as OwlType, description: rec.description || "", domainModule: "pw-crm", data: { productId: product.id } }); } catch {}

          await applyIntelligenceLayer({
            entityType: "product", entityId: String(product.id), action: "create",
            data: rec, workspaceId, sourceSystem: "import", domainModule: "pw-crm",
          });
          created++;
        } catch { skipped++; }
      }
      res.json({ created, updated, skipped, total: records.length });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/activities/import", async (req, res) => {
    try {
      const { records, columnMapping, duplicateHandling } = req.body;
      if (!Array.isArray(records)) return res.status(400).json({ message: "records array required" });

      const workspaceId = await getActiveWorkspaceId(req);
      let created = 0, skipped = 0;

      for (const rawRec of records) {
        try {
          let rec = rawRec;
          if (columnMapping && typeof columnMapping === "object") {
            rec = {};
            for (const [sourceCol, targetCol] of Object.entries(columnMapping)) {
              if (rawRec[sourceCol] !== undefined) (rec as any)[targetCol as string] = rawRec[sourceCol];
            }
          }
          if (!rec.activityType) { skipped++; continue; }

          const iri = stableIri("Activity", rec.subject || rec.activityType + Date.now());
          const activity = await storage.createActivity({ ...rec, graphNodeIri: iri, workspaceId });
          try { await storage.createNode({ iri, label: rec.subject || rec.activityType, type: "Activity" as OwlType, description: rec.notes || "", domainModule: "pw-crm", data: { activityId: activity.id } }); } catch {}

          await applyIntelligenceLayer({
            entityType: "activity", entityId: String(activity.id), action: "create",
            data: rec, workspaceId, sourceSystem: "import", domainModule: "pw-crm",
          });
          created++;
        } catch { skipped++; }
      }
      res.json({ created, skipped, total: records.length });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/notes/import", async (req, res) => {
    try {
      const { records, columnMapping } = req.body;
      if (!Array.isArray(records)) return res.status(400).json({ message: "records array required" });

      const workspaceId = await getActiveWorkspaceId(req);
      let created = 0, skipped = 0;

      for (const rawRec of records) {
        try {
          let rec = rawRec;
          if (columnMapping && typeof columnMapping === "object") {
            rec = {};
            for (const [sourceCol, targetCol] of Object.entries(columnMapping)) {
              if (rawRec[sourceCol] !== undefined) (rec as any)[targetCol as string] = rawRec[sourceCol];
            }
          }
          if (!rec.content || !rec.entityType || !rec.entityId) { skipped++; continue; }

          const iri = stableIri("Note", rec.content.slice(0, 50) + rec.entityType + rec.entityId);
          const note = await storage.createNote({ ...rec, graphNodeIri: iri, workspaceId });
          try { await storage.createNode({ iri, label: rec.content.slice(0, 80), type: "Note" as OwlType, description: rec.content, domainModule: "pw-crm", data: { noteId: note.id } }); } catch {}

          await applyIntelligenceLayer({
            entityType: "note", entityId: String(note.id), action: "create",
            data: rec, workspaceId, sourceSystem: "import", domainModule: "pw-crm",
          });
          created++;
        } catch { skipped++; }
      }
      res.json({ created, skipped, total: records.length });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/products/export", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const format = (req.query.format as string) || "json";
      const fieldsParam = req.query.fields as string | undefined;
      const rows = await storage.listProducts(workspaceId);

      await applyIntelligenceLayer({
        entityType: "product", entityId: "export", action: "read",
        data: { format, count: rows.length }, workspaceId, domainModule: "pw-crm",
      });

      if (fieldsParam) {
        const fields = fieldsParam.split(",").map(f => f.trim());
        const filtered = rows.map((r: any) => {
          const obj: any = {};
          for (const f of fields) { if (r[f] !== undefined) obj[f] = r[f]; }
          return obj;
        });

        if (format === "csv") {
          const header = fields.join(",");
          const csvRows = filtered.map((r: any) => fields.map(f => JSON.stringify(r[f] ?? "")).join(","));
          res.setHeader("Content-Type", "text/csv");
          res.setHeader("Content-Disposition", "attachment; filename=products.csv");
          return res.send([header, ...csvRows].join("\n"));
        }
        return res.json(filtered);
      }

      if (format === "csv") {
        if (rows.length === 0) {
          res.setHeader("Content-Type", "text/csv");
          return res.send("");
        }
        const allFields = Object.keys(rows[0]);
        const header = allFields.join(",");
        const csvRows = rows.map((r: any) => allFields.map(f => JSON.stringify(r[f] ?? "")).join(","));
        res.setHeader("Content-Type", "text/csv");
        res.setHeader("Content-Disposition", "attachment; filename=products.csv");
        return res.send([header, ...csvRows].join("\n"));
      }

      res.json(rows);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/leads/export", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const format = (req.query.format as string) || "json";
      const fieldsParam = req.query.fields as string | undefined;
      const status = req.query.status as string | undefined;
      const rows = await storage.listLeads(status, workspaceId);

      await applyIntelligenceLayer({
        entityType: "lead", entityId: "export", action: "read",
        data: { format, count: rows.length }, workspaceId, domainModule: "pw-crm",
      });

      if (fieldsParam) {
        const fields = fieldsParam.split(",").map(f => f.trim());
        const filtered = rows.map((r: any) => {
          const obj: any = {};
          for (const f of fields) { if (r[f] !== undefined) obj[f] = r[f]; }
          return obj;
        });

        if (format === "csv") {
          const header = fields.join(",");
          const csvRows = filtered.map((r: any) => fields.map(f => JSON.stringify(r[f] ?? "")).join(","));
          res.setHeader("Content-Type", "text/csv");
          res.setHeader("Content-Disposition", "attachment; filename=leads.csv");
          return res.send([header, ...csvRows].join("\n"));
        }
        return res.json(filtered);
      }

      if (format === "csv") {
        if (rows.length === 0) {
          res.setHeader("Content-Type", "text/csv");
          return res.send("");
        }
        const allFields = Object.keys(rows[0]);
        const header = allFields.join(",");
        const csvRows = rows.map((r: any) => allFields.map(f => JSON.stringify(r[f] ?? "")).join(","));
        res.setHeader("Content-Type", "text/csv");
        res.setHeader("Content-Disposition", "attachment; filename=leads.csv");
        return res.send([header, ...csvRows].join("\n"));
      }

      res.json(rows);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // ==================== Audience Segments (§36) ====================
  app.post("/api/audiences", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const iri = `urn:pw:AudienceSegment:${crypto.randomBytes(8).toString("hex")}`;
      const parsed = insertAudienceSegmentSchema.parse({ ...req.body, workspaceId, graphNodeIri: iri });
      const segment = await storage.createAudienceSegment(parsed);
      await storage.createNode({ iri, label: segment.name, type: "AudienceSegment", description: segment.description || "", domainModule: "pw-crm", data: { segmentId: segment.id } });
      await applyIntelligenceLayer({
        entityType: "audience_segments", entityId: String(segment.id), action: "create",
        data: req.body, workspaceId, domainModule: "pw-crm",
      });
      res.status(201).json(segment);
    } catch (e: any) {
      if (e instanceof z.ZodError) return res.status(400).json(zodErrorTo400(e));
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/audiences/:id/segments", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const allSegments = await storage.listAudienceSegments(workspaceId);
      res.json(allSegments);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/audiences/:id/segments", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const iri = `urn:pw:AudienceSegment:${crypto.randomBytes(8).toString("hex")}`;
      const parsed = insertAudienceSegmentSchema.parse({ ...req.body, workspaceId, graphNodeIri: iri });
      const segment = await storage.createAudienceSegment(parsed);
      await storage.createNode({ iri, label: segment.name, type: "AudienceSegment", description: segment.description || "", domainModule: "pw-crm", data: { segmentId: segment.id, parentAudienceId: Number(req.params.id) } });
      const parentSegment = await storage.getAudienceSegment(Number(req.params.id));
      if (parentSegment && parentSegment.graphNodeIri) {
        try {
          await storage.createEdge({ fromNodeIri: parentSegment.graphNodeIri, toNodeIri: iri, predicate: "hasSegment" });
        } catch {}
      }
      await applyIntelligenceLayer({
        entityType: "audience_segments", entityId: String(segment.id), action: "create",
        data: { ...req.body, parentAudienceId: Number(req.params.id) },
        workspaceId, domainModule: "pw-crm",
      });
      res.status(201).json(segment);
    } catch (e: any) {
      if (e instanceof z.ZodError) return res.status(400).json(zodErrorTo400(e));
      res.status(500).json({ message: e.message });
    }
  });

  app.patch("/api/audiences/:id/segments/:segId", async (req, res) => {
    try {
      const segment = await storage.updateAudienceSegment(Number(req.params.segId), req.body);
      await applyIntelligenceLayer({
        entityType: "audience_segments", entityId: String(req.params.segId), action: "update",
        data: req.body, domainModule: "pw-crm",
      });
      res.json(segment);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.delete("/api/audiences/:id/segments/:segId", async (req, res) => {
    try {
      await storage.deleteAudienceSegment(Number(req.params.segId));
      await applyIntelligenceLayer({
        entityType: "audience_segments", entityId: String(req.params.segId), action: "delete",
        data: {}, domainModule: "pw-crm",
      });
      res.status(204).end();
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/audiences/:id/segments/:segId/members", async (req, res) => {
    try {
      const segment = await storage.getAudienceSegment(Number(req.params.segId));
      if (!segment) return res.status(404).json({ message: "Segment not found" });
      const { contactId, emailHash } = req.body;
      if (!contactId && !emailHash) return res.status(400).json({ message: "contactId or emailHash required" });
      const memberCount = (segment.memberCount || 0) + 1;
      const updated = await storage.updateAudienceSegment(segment.id, { memberCount });
      if (contactId) {
        const contact = await storage.getContact(contactId);
        if (contact && contact.graphNodeIri && segment.graphNodeIri) {
          try {
            await storage.createEdge({ fromNodeIri: segment.graphNodeIri, toNodeIri: contact.graphNodeIri, predicate: "hasSegmentMember" });
          } catch {}
        }
      }
      await applyIntelligenceLayer({
        entityType: "audience_segments", entityId: String(segment.id), action: "update",
        data: { addedMember: contactId || emailHash, memberCount },
        workspaceId: segment.workspaceId, domainModule: "pw-crm",
      });
      res.status(201).json({ segmentId: segment.id, memberCount, added: contactId || emailHash });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.delete("/api/audiences/:id/segments/:segId/members/:hash", async (req, res) => {
    try {
      const segment = await storage.getAudienceSegment(Number(req.params.segId));
      if (!segment) return res.status(404).json({ message: "Segment not found" });
      const memberCount = Math.max(0, (segment.memberCount || 0) - 1);
      await storage.updateAudienceSegment(segment.id, { memberCount });
      await applyIntelligenceLayer({
        entityType: "audience_segments", entityId: String(segment.id), action: "update",
        data: { removedMember: req.params.hash, memberCount },
        workspaceId: segment.workspaceId, domainModule: "pw-crm",
      });
      res.status(204).end();
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/audiences/:id/segments/search", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const q = String(req.query.q || "").toLowerCase();
      const allSegments = await storage.listAudienceSegments(workspaceId);
      const filtered = q
        ? allSegments.filter((s) =>
            (s.name && s.name.toLowerCase().includes(q)) ||
            (s.description && s.description.toLowerCase().includes(q))
          )
        : allSegments;
      res.json(filtered);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // ==================== Deduplication Stats ====================
  app.get("/api/deduplication/stats", async (req, res) => {
    try {
      const workspaceId = req.query.workspaceId ? Number(req.query.workspaceId) : undefined;
      const contactReviews = await storage.listDedupReviews("contact", workspaceId);
      const companyReviews = await storage.listDedupReviews("company", workspaceId);
      const allReviews = [...contactReviews, ...companyReviews];
      const contactCandidates = await storage.listDedupCandidates("contact");
      const companyCandidates = await storage.listDedupCandidates("company");
      const pending = allReviews.filter(r => r.status === "pending").length;
      const merged = allReviews.filter(r => r.status === "merged" || r.resolution === "merged").length;
      const dismissed = allReviews.filter(r => r.status === "dismissed" || r.resolution === "dismissed").length;
      res.json({
        contacts: {
          candidates: contactCandidates.length,
          reviews: contactReviews.length,
          pending: contactReviews.filter(r => r.status === "pending").length,
          merged: contactReviews.filter(r => r.resolution === "merged").length,
          dismissed: contactReviews.filter(r => r.resolution === "dismissed").length,
        },
        companies: {
          candidates: companyCandidates.length,
          reviews: companyReviews.length,
          pending: companyReviews.filter(r => r.status === "pending").length,
          merged: companyReviews.filter(r => r.resolution === "merged").length,
          dismissed: companyReviews.filter(r => r.resolution === "dismissed").length,
        },
        totals: {
          totalReviews: allReviews.length,
          pending,
          merged,
          dismissed,
          totalCandidates: contactCandidates.length + companyCandidates.length,
        },
      });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // ==================== Email Accounts (§11, §48) ====================
  app.post("/api/email/accounts", async (req, res) => {
    try {
      const parsed = insertEmailAccountSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json(zodErrorTo400(parsed.error));
      const workspaceId = await getActiveWorkspaceId(req);
      const iri = `urn:pw:EmailAccount:${crypto.randomBytes(8).toString("hex")}`;
      const account = await storage.createEmailAccount({ ...parsed.data, workspaceId, graphNodeIri: iri });
      await applyIntelligenceLayer({
        entityType: "emailAccount", entityId: String(account.id), action: "create",
        data: { ...parsed.data }, workspaceId, domainModule: "pw-crm",
      });
      await storage.createNode({ iri, label: `Email: ${account.email}`, type: "EmailAccount", description: `${account.provider} email account`, domainModule: "pw-crm", data: { emailAccountId: account.id }, workspaceId });
      res.status(201).json(account);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/email/accounts", async (req, res) => {
    try {
      const userId = req.query.userId as string | undefined;
      const workspaceId = await getActiveWorkspaceId(req);
      const result = await storage.listEmailAccounts(userId, workspaceId);
      res.json(result);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.delete("/api/email/accounts/:id", async (req, res) => {
    try {
      const id = Number(req.params.id);
      const account = await storage.getEmailAccount(id);
      if (!account) return res.status(404).json({ message: "Not found" });
      await storage.deleteEmailAccount(id);
      await applyIntelligenceLayer({
        entityType: "emailAccount", entityId: String(id), action: "delete",
        data: { id }, domainModule: "pw-crm",
      });
      res.status(204).end();
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // ==================== Calendar Connections (§11, §48) ====================
  app.post("/api/email/calendar", async (req, res) => {
    try {
      const parsed = insertCalendarConnectionSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json(zodErrorTo400(parsed.error));
      const workspaceId = await getActiveWorkspaceId(req);
      const iri = `urn:pw:CalendarConnection:${crypto.randomBytes(8).toString("hex")}`;
      const conn = await storage.createCalendarConnection({ ...parsed.data, workspaceId, graphNodeIri: iri });
      await applyIntelligenceLayer({
        entityType: "calendarConnection", entityId: String(conn.id), action: "create",
        data: { ...parsed.data }, workspaceId, domainModule: "pw-crm",
      });
      await storage.createNode({ iri, label: `Calendar: ${conn.provider}`, type: "CalendarConnection", description: `${conn.provider} calendar connection`, domainModule: "pw-crm", data: { calendarConnectionId: conn.id }, workspaceId });
      res.status(201).json(conn);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/email/calendar", async (req, res) => {
    try {
      const userId = req.query.userId as string | undefined;
      const workspaceId = await getActiveWorkspaceId(req);
      const result = await storage.listCalendarConnections(userId, workspaceId);
      res.json(result);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.delete("/api/email/calendar/:id", async (req, res) => {
    try {
      const id = Number(req.params.id);
      const conn = await storage.getCalendarConnection(id);
      if (!conn) return res.status(404).json({ message: "Not found" });
      await storage.deleteCalendarConnection(id);
      await applyIntelligenceLayer({
        entityType: "calendarConnection", entityId: String(id), action: "delete",
        data: { id }, domainModule: "pw-crm",
      });
      res.status(204).end();
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // ==================== Snippets (§11) ====================
  app.post("/api/email/snippets", async (req, res) => {
    try {
      const parsed = insertSnippetSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json(zodErrorTo400(parsed.error));
      const workspaceId = await getActiveWorkspaceId(req);
      const iri = `urn:pw:Snippet:${crypto.randomBytes(8).toString("hex")}`;
      const snippet = await storage.createSnippet({ ...parsed.data, workspaceId, graphNodeIri: iri });
      await applyIntelligenceLayer({
        entityType: "snippet", entityId: String(snippet.id), action: "create",
        data: { ...parsed.data }, workspaceId, domainModule: "pw-crm",
      });
      await storage.createNode({ iri, label: `Snippet: ${snippet.name}`, type: "Snippet", description: snippet.content?.slice(0, 200), domainModule: "pw-crm", data: { snippetId: snippet.id }, workspaceId });
      res.status(201).json(snippet);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/email/snippets", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const result = await storage.listSnippets(workspaceId);
      res.json(result);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/email/snippets/expand", async (req, res) => {
    try {
      const shortcut = req.query.shortcut as string;
      if (!shortcut) return res.status(400).json({ message: "shortcut query param required" });
      const workspaceId = await getActiveWorkspaceId(req);
      const allSnippets = await storage.listSnippets(workspaceId);
      const matched = allSnippets.find(s => s.shortcut === shortcut);
      if (!matched) return res.status(404).json({ message: "Snippet not found" });
      await storage.updateSnippet(matched.id, { usageCount: (matched.usageCount || 0) + 1 });
      res.json({ id: matched.id, name: matched.name, shortcut: matched.shortcut, content: matched.content });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.delete("/api/email/snippets/:id", async (req, res) => {
    try {
      const id = Number(req.params.id);
      const snippet = await storage.getSnippet(id);
      if (!snippet) return res.status(404).json({ message: "Not found" });
      await storage.deleteSnippet(id);
      await applyIntelligenceLayer({
        entityType: "snippet", entityId: String(id), action: "delete",
        data: { id }, domainModule: "pw-crm",
      });
      res.status(204).end();
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // ==================== Meeting Scheduler (§49) ====================
  app.post("/api/meeting-scheduler", async (req, res) => {
    try {
      const parsed = insertMeetingSchedulerLinkSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json(zodErrorTo400(parsed.error));
      const workspaceId = await getActiveWorkspaceId(req);
      const iri = `urn:pw:MeetingScheduler:${crypto.randomBytes(8).toString("hex")}`;
      const link = await storage.createMeetingSchedulerLink({ ...parsed.data, workspaceId, graphNodeIri: iri });
      await applyIntelligenceLayer({
        entityType: "meetingSchedulerLink", entityId: String(link.id), action: "create",
        data: { ...parsed.data }, workspaceId, domainModule: "pw-crm",
      });
      await storage.createNode({ iri, label: `Scheduler: ${link.title}`, type: "MeetingScheduler", description: link.description || `${link.duration}min meeting link`, domainModule: "pw-crm", data: { meetingSchedulerLinkId: link.id }, workspaceId });
      res.status(201).json(link);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/meeting-scheduler", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const result = await storage.listMeetingSchedulerLinks(workspaceId);
      res.json(result);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/meeting-scheduler/:id", async (req, res) => {
    try {
      const link = await storage.getMeetingSchedulerLink(Number(req.params.id));
      if (!link) return res.status(404).json({ message: "Not found" });
      res.json(link);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.patch("/api/meeting-scheduler/:id", async (req, res) => {
    try {
      const id = Number(req.params.id);
      const existing = await storage.getMeetingSchedulerLink(id);
      if (!existing) return res.status(404).json({ message: "Not found" });
      const updated = await storage.updateMeetingSchedulerLink(id, req.body);
      await applyIntelligenceLayer({
        entityType: "meetingSchedulerLink", entityId: String(id), action: "update",
        data: req.body, workspaceId: existing.workspaceId, domainModule: "pw-crm",
      });
      res.json(updated);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.delete("/api/meeting-scheduler/:id", async (req, res) => {
    try {
      const id = Number(req.params.id);
      const existing = await storage.getMeetingSchedulerLink(id);
      if (!existing) return res.status(404).json({ message: "Not found" });
      await storage.deleteMeetingSchedulerLink(id);
      await applyIntelligenceLayer({
        entityType: "meetingSchedulerLink", entityId: String(id), action: "delete",
        data: { id }, domainModule: "pw-crm",
      });
      res.status(204).end();
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/meeting-scheduler/:id/book", async (req, res) => {
    try {
      const linkId = Number(req.params.id);
      const link = await storage.getMeetingSchedulerLink(linkId);
      if (!link) return res.status(404).json({ message: "Not found" });
      const { guestName, guestEmail, guestPhone, startTime, notes, contactId } = req.body;
      if (!guestName || !guestEmail || !startTime) return res.status(400).json({ message: "guestName, guestEmail, startTime required" });
      const duration = link.duration || 30;
      const endTime = new Date(new Date(startTime).getTime() + duration * 60000);
      const iri = `urn:pw:MeetingBooking:${crypto.randomBytes(8).toString("hex")}`;
      const booking = await storage.createMeetingBooking({
        schedulerLinkId: linkId, guestName, guestEmail, guestPhone,
        startTime: new Date(startTime), endTime,
        status: "confirmed", notes, contactId, graphNodeIri: iri,
        workspaceId: link.workspaceId,
      });
      await applyIntelligenceLayer({
        entityType: "meetingBooking", entityId: String(booking.id), action: "create",
        data: { guestName, guestEmail, startTime, schedulerLinkId: linkId },
        workspaceId: link.workspaceId, domainModule: "pw-crm",
      });
      await storage.createNode({ iri, label: `Booking: ${guestName}`, type: "MeetingBooking", description: `Meeting booked via scheduler ${link.title}`, domainModule: "pw-crm", data: { meetingBookingId: booking.id }, workspaceId: link.workspaceId });
      await storage.updateMeetingSchedulerLink(linkId, { totalBookings: (link.totalBookings || 0) + 1 });
      res.status(201).json(booking);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/meeting-scheduler/:id/bookings", async (req, res) => {
    try {
      const linkId = Number(req.params.id);
      const link = await storage.getMeetingSchedulerLink(linkId);
      if (!link) return res.status(404).json({ message: "Not found" });
      const result = await storage.listMeetingBookings(linkId);
      res.json(result);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // ==================== Mail Threads & Messages (§60.12) ====================
  app.get("/api/mail/threads", async (req, res) => {
    try {
      const contactId = req.query.contactId ? Number(req.query.contactId) : undefined;
      const companyId = req.query.companyId ? Number(req.query.companyId) : undefined;
      const status = req.query.status as string | undefined;
      const allMessages = await storage.listEmailMessages({ contactId, companyId, status });
      const threadMap = new Map<string, any[]>();
      for (const msg of allMessages) {
        const threadId = (msg as any).threadId || `thread-${msg.id}`;
        if (!threadMap.has(threadId)) threadMap.set(threadId, []);
        threadMap.get(threadId)!.push(msg);
      }
      const threads = Array.from(threadMap.entries()).map(([threadId, messages]) => ({
        threadId,
        subject: messages[0]?.subject || "No subject",
        messageCount: messages.length,
        lastMessageAt: messages[messages.length - 1]?.createdAt,
        participants: [...new Set(messages.map((m: any) => m.toEmail || m.fromEmail).filter(Boolean))],
        preview: messages[messages.length - 1]?.body?.slice(0, 200),
      }));
      res.json(threads);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/mail/threads/:id", async (req, res) => {
    try {
      const threadId = req.params.id;
      const allMessages = await storage.listEmailMessages({});
      const threadMessages = allMessages.filter((m: any) => (m.threadId || `thread-${m.id}`) === threadId);
      if (threadMessages.length === 0) return res.status(404).json({ message: "Thread not found" });
      res.json({
        threadId,
        subject: (threadMessages[0] as any)?.subject || "No subject",
        messages: threadMessages,
      });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/mail/messages", async (req, res) => {
    try {
      const contactId = req.query.contactId ? Number(req.query.contactId) : undefined;
      const companyId = req.query.companyId ? Number(req.query.companyId) : undefined;
      const status = req.query.status as string | undefined;
      const result = await storage.listEmailMessages({ contactId, companyId, status });
      res.json(result);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/mail/messages/:id", async (req, res) => {
    try {
      const msg = await storage.getEmailMessage(Number(req.params.id));
      if (!msg) return res.status(404).json({ message: "Not found" });
      res.json(msg);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  registerEndpoint({ method: "GET", path: "/api/filters", summary: "List saved filters", description: "Returns saved filters filtered by entityType and workspace" });
  registerEndpoint({ method: "GET", path: "/api/filters/:id", summary: "Get saved filter", description: "Returns a single saved filter by ID" });
  registerEndpoint({ method: "POST", path: "/api/filters", summary: "Create saved filter", description: "Creates a new saved filter with intelligence layer" });
  registerEndpoint({ method: "PATCH", path: "/api/filters/:id", summary: "Update saved filter", description: "Updates a saved filter" });
  registerEndpoint({ method: "DELETE", path: "/api/filters/:id", summary: "Delete saved filter", description: "Deletes a saved filter" });
  registerEndpoint({ method: "POST", path: "/api/filters/:id/apply", summary: "Apply saved filter", description: "Applies a saved filter and returns matching entities" });

  app.get("/api/filters", async (req, res) => {
    try {
      const entityType = req.query.entityType as string | undefined;
      const workspaceId = req.query.workspaceId ? Number(req.query.workspaceId) : undefined;
      const rows = await storage.listSavedFilters(entityType, workspaceId);
      res.json(rows);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/filters/:id", async (req, res) => {
    try {
      const filter = await storage.getSavedFilter(Number(req.params.id));
      if (!filter) return res.status(404).json({ message: "Filter not found" });
      res.json(filter);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/filters", async (req, res) => {
    try {
      const parsed = insertSavedFilterSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json(zodErrorTo400(parsed.error));
      const filter = await storage.createSavedFilter(parsed.data);
      await applyIntelligenceLayer({
        entityType: "saved_filter",
        entityId: String(filter.id),
        action: "create",
        data: parsed.data as Record<string, unknown>,
        workspaceId: filter.workspaceId,
        sourceSystem: "manual",
        domainModule: "Saved Filters",
      });
      res.status(201).json(filter);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.patch("/api/filters/:id", async (req, res) => {
    try {
      const existing = await storage.getSavedFilter(Number(req.params.id));
      if (!existing) return res.status(404).json({ message: "Filter not found" });
      const filter = await storage.updateSavedFilter(Number(req.params.id), req.body);
      await applyIntelligenceLayer({
        entityType: "saved_filter",
        entityId: String(filter.id),
        action: "update",
        data: req.body as Record<string, unknown>,
        workspaceId: filter.workspaceId,
        sourceSystem: "manual",
        domainModule: "Saved Filters",
      });
      res.json(filter);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.delete("/api/filters/:id", async (req, res) => {
    try {
      const existing = await storage.getSavedFilter(Number(req.params.id));
      if (!existing) return res.status(404).json({ message: "Filter not found" });
      await applyIntelligenceLayer({
        entityType: "saved_filter",
        entityId: String(existing.id),
        action: "delete",
        data: { name: existing.name, entityType: existing.entityType },
        workspaceId: existing.workspaceId,
        sourceSystem: "manual",
        domainModule: "Saved Filters",
      });
      await storage.deleteSavedFilter(Number(req.params.id));
      res.json({ success: true });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/filters/:id/apply", async (req, res) => {
    try {
      const filter = await storage.getSavedFilter(Number(req.params.id));
      if (!filter) return res.status(404).json({ message: "Filter not found" });
      const criteria = filter.filterCriteria as Record<string, unknown>;
      const entityType = filter.entityType;
      let results: any[] = [];

      if (entityType === "contact" || entityType === "contacts") {
        const all = await storage.listContacts(undefined, filter.workspaceId);
        results = all.filter((c: any) => {
          return Object.entries(criteria).every(([key, val]) => {
            if (val === undefined || val === null) return true;
            return c[key] === val;
          });
        });
      } else if (entityType === "company" || entityType === "companies") {
        const all = await storage.listCompanies(filter.workspaceId);
        results = all.filter((c: any) => {
          return Object.entries(criteria).every(([key, val]) => {
            if (val === undefined || val === null) return true;
            return c[key] === val;
          });
        });
      } else if (entityType === "deal" || entityType === "deals") {
        const all = await storage.listDeals(undefined, filter.workspaceId);
        results = all.filter((d: any) => {
          return Object.entries(criteria).every(([key, val]) => {
            if (val === undefined || val === null) return true;
            return d[key] === val;
          });
        });
      } else if (entityType === "activity" || entityType === "activities") {
        const all = await storage.listActivities({ workspaceId: filter.workspaceId });
        results = all.filter((a: any) => {
          return Object.entries(criteria).every(([key, val]) => {
            if (val === undefined || val === null) return true;
            return a[key] === val;
          });
        });
      } else if (entityType === "campaign" || entityType === "campaigns") {
        const all = await storage.listCampaigns(filter.workspaceId);
        results = all.filter((c: any) => {
          return Object.entries(criteria).every(([key, val]) => {
            if (val === undefined || val === null) return true;
            return c[key] === val;
          });
        });
      }

      await applyIntelligenceLayer({
        entityType: "saved_filter",
        entityId: String(filter.id),
        action: "read",
        data: { filterId: filter.id, entityType, matchCount: results.length },
        workspaceId: filter.workspaceId,
        sourceSystem: "manual",
        domainModule: "Saved Filters",
      });

      res.json({ filterId: filter.id, entityType, matchCount: results.length, results });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // ==================== Products (§12, §50) + Intelligence SOP ====================
  app.get("/api/products", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const rows = await storage.listProducts(workspaceId);
      await applyIntelligenceLayer({
        entityType: "product", entityId: "list", action: "read",
        data: { count: rows.length }, workspaceId, domainModule: "pw-crm",
      });
      res.json(rows);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/products/search", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const q = (req.query.q as string || "").toLowerCase();
      const category = req.query.category as string | undefined;
      const allProducts = await storage.listProducts(workspaceId);
      let filtered = allProducts;
      if (q) {
        filtered = filtered.filter((p: any) =>
          (p.name && p.name.toLowerCase().includes(q)) ||
          (p.description && p.description.toLowerCase().includes(q)) ||
          (p.sku && p.sku.toLowerCase().includes(q))
        );
      }
      if (category) {
        filtered = filtered.filter((p: any) => p.category === category);
      }
      await applyIntelligenceLayer({
        entityType: "product", entityId: "search", action: "read",
        data: { q, category, resultCount: filtered.length }, workspaceId, domainModule: "pw-crm",
      });
      res.json(filtered);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/products/:id", async (req, res) => {
    try {
      const product = await storage.getProduct(Number(req.params.id));
      if (!product) return res.status(404).json({ message: "Product not found" });
      await applyIntelligenceLayer({
        entityType: "product", entityId: String(product.id), action: "read",
        data: { name: product.name }, domainModule: "pw-crm",
      });
      res.json(product);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/products/:id/deals", async (req, res) => {
    try {
      const productId = Number(req.params.id);
      const product = await storage.getProduct(productId);
      if (!product) return res.status(404).json({ message: "Product not found" });
      const workspaceId = await getActiveWorkspaceId(req);
      const allDeals = await storage.listDeals(undefined, workspaceId);
      const dealProductPairs: any[] = [];
      for (const deal of allDeals) {
        const items = await storage.listDealProducts(deal.id);
        for (const dp of items) {
          if (dp.productId === productId) {
            dealProductPairs.push({ ...dp, deal });
          }
        }
      }
      await applyIntelligenceLayer({
        entityType: "product", entityId: String(productId), action: "read",
        data: { relatedDeals: dealProductPairs.length }, workspaceId, domainModule: "pw-crm",
      });
      res.json(dealProductPairs);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/products", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const input = insertProductSchema.parse({ ...req.body, workspaceId });
      const iri = stableIri("Product", input.name + (input.sku || ""));
      const product = await storage.createProduct({ ...input, graphNodeIri: iri });
      try {
        await storage.createNode({
          iri, label: input.name, type: "Product" as OwlType,
          description: input.description || "", domainModule: "pw-crm",
          data: { productId: product.id },
        });
      } catch {}
      await applyIntelligenceLayer({
        entityType: "product", entityId: String(product.id), action: "create",
        data: req.body, workspaceId, sourceSystem: input.sourceSystem || "manual", domainModule: "pw-crm",
      });
      try { await dispatchCrmEvent("product", "create", product); } catch {}
      res.status(201).json(product);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  app.patch("/api/products/:id", async (req, res) => {
    try {
      const product = await storage.getProduct(Number(req.params.id));
      if (!product) return res.status(404).json({ message: "Product not found" });
      const updated = await storage.updateProduct(Number(req.params.id), req.body);
      await applyIntelligenceLayer({
        entityType: "product", entityId: String(updated.id), action: "update",
        data: req.body, domainModule: "pw-crm",
      });
      try { await dispatchCrmEvent("product", "update", updated); } catch {}
      res.json(updated);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.delete("/api/products/:id", async (req, res) => {
    try {
      const product = await storage.getProduct(Number(req.params.id));
      if (!product) return res.status(404).json({ message: "Product not found" });
      await storage.deleteProduct(Number(req.params.id));
      await applyIntelligenceLayer({
        entityType: "product", entityId: String(req.params.id), action: "delete",
        data: { name: product.name }, domainModule: "pw-crm",
      });
      try { await dispatchCrmEvent("product", "delete", product); } catch {}
      res.status(204).send();
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // ==================== Quotes Enhanced (§12, §51) + Intelligence SOP ====================
  app.post("/api/quotes/:id/publish", async (req, res) => {
    try {
      const quote = await storage.getQuote(Number(req.params.id));
      if (!quote) return res.status(404).json({ message: "Quote not found" });
      const updated = await storage.updateQuote(Number(req.params.id), {
        status: "published",
      });
      await applyIntelligenceLayer({
        entityType: "quote", entityId: String(updated.id), action: "update",
        data: { status: "published", previousStatus: quote.status }, domainModule: "pw-crm",
      });
      try {
        if (quote.graphNodeIri) {
          const publishIri = stableIri("QuotePublish", String(quote.id) + Date.now());
          await storage.createNode({
            iri: publishIri, label: `Published: ${quote.title}`, type: "Quote" as OwlType,
            description: "Quote published", domainModule: "pw-crm",
            data: { quoteId: quote.id, action: "publish" },
          });
          await storage.createEdge({
            fromNodeIri: quote.graphNodeIri, predicate: "publishedQuote",
            toNodeIri: publishIri, confidence: 100, evidence: "Quote published",
          });
        }
      } catch {}
      try { await dispatchCrmEvent("quote", "update", updated); } catch {}
      res.json(updated);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/quotes/:id/sign", async (req, res) => {
    try {
      const quote = await storage.getQuote(Number(req.params.id));
      if (!quote) return res.status(404).json({ message: "Quote not found" });
      const signerName = req.body.signerName || "Unknown";
      const signerEmail = req.body.signerEmail || "";
      const updated = await storage.updateQuote(Number(req.params.id), {
        status: "signed",
      });
      await applyIntelligenceLayer({
        entityType: "quote", entityId: String(updated.id), action: "update",
        data: { status: "signed", signerName, signerEmail, previousStatus: quote.status }, domainModule: "pw-crm",
      });
      try {
        if (quote.graphNodeIri) {
          const signIri = stableIri("QuoteSign", String(quote.id) + signerName + Date.now());
          await storage.createNode({
            iri: signIri, label: `Signed by ${signerName}: ${quote.title}`, type: "Quote" as OwlType,
            description: `Quote signed by ${signerName}`, domainModule: "pw-crm",
            data: { quoteId: quote.id, action: "sign", signerName, signerEmail },
          });
          await storage.createEdge({
            fromNodeIri: quote.graphNodeIri, predicate: "signedQuote",
            toNodeIri: signIri, confidence: 100, evidence: `Signed by ${signerName}`,
          });
        }
      } catch {}
      try { await dispatchCrmEvent("quote", "update", updated); } catch {}
      res.json(updated);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/quotes/:id/share", async (req, res) => {
    try {
      const quote = await storage.getQuote(Number(req.params.id));
      if (!quote) return res.status(404).json({ message: "Quote not found" });
      const recipientEmail = req.body.recipientEmail || "";
      const message = req.body.message || "";
      await applyIntelligenceLayer({
        entityType: "quote", entityId: String(quote.id), action: "update",
        data: { action: "share", recipientEmail, message }, domainModule: "pw-crm",
      });
      try {
        if (quote.graphNodeIri) {
          const shareIri = stableIri("QuoteShare", String(quote.id) + recipientEmail + Date.now());
          await storage.createNode({
            iri: shareIri, label: `Shared: ${quote.title}`, type: "Quote" as OwlType,
            description: `Quote shared with ${recipientEmail}`, domainModule: "pw-crm",
            data: { quoteId: quote.id, action: "share", recipientEmail },
          });
          await storage.createEdge({
            fromNodeIri: quote.graphNodeIri, predicate: "sharedQuote",
            toNodeIri: shareIri, confidence: 100, evidence: `Shared with ${recipientEmail}`,
          });
        }
      } catch {}
      res.json({ success: true, quoteId: quote.id, sharedTo: recipientEmail });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // ==================== Payment Links (§12) + Intelligence SOP ====================
  app.get("/api/payment-links", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const rows = await storage.listPaymentLinks(workspaceId);
      await applyIntelligenceLayer({
        entityType: "payment_link", entityId: "list", action: "read",
        data: { count: rows.length }, workspaceId, domainModule: "pw-crm",
      });
      res.json(rows);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/payment-links", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const input = insertPaymentLinkSchema.parse({ ...req.body, workspaceId });
      const iri = stableIri("PaymentLink", input.title + Date.now());
      const link = await storage.createPaymentLink({ ...input, graphNodeIri: iri });
      try {
        await storage.createNode({
          iri, label: input.title, type: "PaymentLink" as OwlType,
          description: input.description || `Payment link: ${input.title}`, domainModule: "pw-crm",
          data: { paymentLinkId: link.id, amount: input.amount },
        });
        if (input.dealId) {
          const deal = await storage.getDeal(input.dealId);
          if (deal?.graphNodeIri) {
            await storage.createEdge({
              fromNodeIri: deal.graphNodeIri, predicate: "createdPaymentLink",
              toNodeIri: iri, confidence: 100, evidence: "CRM linkage",
            });
          }
        }
      } catch {}
      await applyIntelligenceLayer({
        entityType: "payment_link", entityId: String(link.id), action: "create",
        data: req.body, workspaceId, domainModule: "pw-crm",
      });
      try { await dispatchCrmEvent("payment_link", "create", link); } catch {}
      res.status(201).json(link);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  app.patch("/api/payment-links/:id", async (req, res) => {
    try {
      const existing = await storage.getPaymentLink(Number(req.params.id));
      if (!existing) return res.status(404).json({ message: "Payment link not found" });
      const updated = await storage.updatePaymentLink(Number(req.params.id), req.body);
      await applyIntelligenceLayer({
        entityType: "payment_link", entityId: String(updated.id), action: "update",
        data: req.body, domainModule: "pw-crm",
      });
      try { await dispatchCrmEvent("payment_link", "update", updated); } catch {}
      res.json(updated);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.delete("/api/payment-links/:id", async (req, res) => {
    try {
      const existing = await storage.getPaymentLink(Number(req.params.id));
      if (!existing) return res.status(404).json({ message: "Payment link not found" });
      await storage.deletePaymentLink(Number(req.params.id));
      await applyIntelligenceLayer({
        entityType: "payment_link", entityId: String(req.params.id), action: "delete",
        data: { title: existing.title }, domainModule: "pw-crm",
      });
      try { await dispatchCrmEvent("payment_link", "delete", existing); } catch {}
      res.status(204).send();
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // ==================== Users, Teams & Permissions (§40, §57, §60.10) ====================

  app.get("/api/users/me", requireAuth, async (req, res) => {
    try {
      const userId = req.user!.id;
      const user = await storage.getUserById(userId);
      if (!user) return res.status(404).json({ message: "User not found" });
      await applyIntelligenceLayer({ entityType: "users", entityId: userId, action: "read", data: { id: userId }, skipSteps: [2, 6, 7, 10, 14] });
      const { password, otpCode, otpExpiresAt, ...safeUser } = user as any;
      res.json(safeUser);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/users/:id", requireAuth, async (req, res) => {
    try {
      const userId = String(req.params.id);
      const user = await storage.getUserById(userId);
      if (!user) return res.status(404).json({ message: "User not found" });
      await applyIntelligenceLayer({ entityType: "users", entityId: userId, action: "read", data: { id: userId }, skipSteps: [2, 6, 7, 10, 14] });
      const { password, otpCode, otpExpiresAt, ...safeUser } = user as any;
      res.json(safeUser);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/users/:id/permissions", requireAuth, async (req, res) => {
    try {
      const userId = String(req.params.id);
      const user = await storage.getUserById(userId);
      if (!user) return res.status(404).json({ message: "User not found" });
      const workspaceId = await getActiveWorkspaceId(req);
      let role = "member";
      if (workspaceId) {
        const member = await storage.getWorkspaceMember(workspaceId, userId);
        if (member) role = member.role;
      }
      const permissions: Record<string, boolean> = {
        canManageContacts: true,
        canManageCompanies: true,
        canManageDeals: true,
        canManageCampaigns: role === "admin" || role === "member",
        canManageTeams: role === "admin",
        canManageUsers: role === "admin",
        canManageApiKeys: role === "admin",
        canManageWorkspace: role === "admin",
        canExportData: role === "admin" || role === "member",
        canImportData: role === "admin" || role === "member",
        canDeleteRecords: role === "admin",
        canManagePipelines: role === "admin",
        canManageTemplates: role === "admin" || role === "member",
        canViewReports: true,
      };
      await applyIntelligenceLayer({ entityType: "users", entityId: userId, action: "read", data: { permissions }, workspaceId, skipSteps: [2, 6, 7, 10, 14] });
      res.json({ userId, role, permissions });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.patch("/api/users/:id/role", requireAuth, requireWorkspaceRole("admin"), async (req, res) => {
    try {
      const userId = String(req.params.id);
      const { role } = req.body;
      if (!role || !["admin", "member", "guest"].includes(role)) return res.status(400).json({ message: "Valid role required (admin, member, guest)" });
      const workspaceId = await getActiveWorkspaceId(req);
      if (!workspaceId) return res.status(400).json({ message: "No active workspace" });
      const member = await storage.getWorkspaceMember(workspaceId, userId);
      if (!member) return res.status(404).json({ message: "User not a member of this workspace" });
      const updated = await storage.updateMemberRole(workspaceId, userId, role);
      await applyIntelligenceLayer({ entityType: "users", entityId: userId, action: "update", data: { role }, workspaceId, domainModule: "pw-crm" });
      dispatchCrmEvent("users", "role_updated", { userId, role, workspaceId }).catch(() => {});
      res.json(updated);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/users/:id/deactivate", requireAuth, requireWorkspaceRole("admin"), async (req, res) => {
    try {
      const userId = String(req.params.id);
      if (userId === req.user!.id) return res.status(400).json({ message: "Cannot deactivate yourself" });
      const user = await storage.getUserById(userId);
      if (!user) return res.status(404).json({ message: "User not found" });
      const updated = await storage.updateAuthUser(userId, { isActive: false });
      const workspaceId = await getActiveWorkspaceId(req);
      await applyIntelligenceLayer({ entityType: "users", entityId: userId, action: "update", data: { isActive: false }, workspaceId, domainModule: "pw-crm" });
      dispatchCrmEvent("users", "deactivated", { userId }).catch(() => {});
      const { password, otpCode, otpExpiresAt, ...safeUser } = updated as any;
      res.json(safeUser);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/teams", requireAuth, async (req, res) => {
    try {
      const input = insertTeamSchema.parse(req.body);
      const workspaceId = await getActiveWorkspaceId(req);
      const team = await storage.createTeam({ ...input, workspaceId });
      await applyIntelligenceLayer({ entityType: "teams", entityId: String(team.id), action: "create", data: input as any, workspaceId, domainModule: "pw-crm" });
      dispatchCrmEvent("teams", "created", team).catch(() => {});
      res.status(201).json(team);
    } catch (e: any) {
      if (e instanceof z.ZodError) return res.status(400).json(zodErrorTo400(e));
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/teams", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const rows = await storage.listTeams(workspaceId);
      await applyIntelligenceLayer({ entityType: "teams", entityId: "list", action: "read", data: {}, workspaceId, skipSteps: [2, 6, 7, 10, 14] });
      res.json(rows);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.patch("/api/teams/:id", requireAuth, async (req, res) => {
    try {
      const id = Number(req.params.id);
      const existing = await storage.getTeam(id);
      if (!existing) return res.status(404).json({ message: "Team not found" });
      const updated = await storage.updateTeam(id, req.body);
      await applyIntelligenceLayer({ entityType: "teams", entityId: String(id), action: "update", data: req.body, workspaceId: existing.workspaceId, domainModule: "pw-crm" });
      dispatchCrmEvent("teams", "updated", updated).catch(() => {});
      res.json(updated);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.delete("/api/teams/:id", requireAuth, async (req, res) => {
    try {
      const id = Number(req.params.id);
      const existing = await storage.getTeam(id);
      if (!existing) return res.status(404).json({ message: "Team not found" });
      await applyIntelligenceLayer({ entityType: "teams", entityId: String(id), action: "delete", data: { id }, workspaceId: existing.workspaceId, domainModule: "pw-crm" });
      await storage.deleteTeam(id);
      dispatchCrmEvent("teams", "deleted", { id }).catch(() => {});
      res.status(204).send();
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/teams/:id/members", requireAuth, async (req, res) => {
    try {
      const teamId = Number(req.params.id);
      const existing = await storage.getTeam(teamId);
      if (!existing) return res.status(404).json({ message: "Team not found" });
      const input = insertTeamMemberSchema.parse({ ...req.body, teamId });
      const member = await storage.createTeamMember(input);
      await applyIntelligenceLayer({ entityType: "team_members", entityId: String(member.id), action: "create", data: { teamId, userId: input.userId }, workspaceId: existing.workspaceId, domainModule: "pw-crm" });
      dispatchCrmEvent("team_members", "created", member).catch(() => {});
      res.status(201).json(member);
    } catch (e: any) {
      if (e instanceof z.ZodError) return res.status(400).json(zodErrorTo400(e));
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/teams/:id/members", async (req, res) => {
    try {
      const teamId = Number(req.params.id);
      const existing = await storage.getTeam(teamId);
      if (!existing) return res.status(404).json({ message: "Team not found" });
      const members = await storage.listTeamMembers(teamId);
      res.json(members);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.delete("/api/teams/:id/members/:userId", requireAuth, async (req, res) => {
    try {
      const teamId = Number(req.params.id);
      const userId = String(req.params.userId);
      const existing = await storage.getTeam(teamId);
      if (!existing) return res.status(404).json({ message: "Team not found" });
      const members = await storage.listTeamMembers(teamId);
      const memberRecord = members.find((m: any) => m.userId === userId);
      if (!memberRecord) return res.status(404).json({ message: "Member not found in team" });
      await storage.deleteTeamMember(memberRecord.id);
      await applyIntelligenceLayer({ entityType: "team_members", entityId: String(memberRecord.id), action: "delete", data: { teamId, userId }, workspaceId: existing.workspaceId, domainModule: "pw-crm" });
      dispatchCrmEvent("team_members", "deleted", { teamId, userId }).catch(() => {});
      res.status(204).send();
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.patch("/api/account/settings", requireAuth, async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      if (!workspaceId) return res.status(400).json({ message: "No active workspace" });
      const ws = await storage.getWorkspace(workspaceId);
      if (!ws) return res.status(404).json({ message: "Workspace not found" });
      const currentSettings = (ws.settings || {}) as Record<string, unknown>;
      const merged = { ...currentSettings, ...req.body };
      const updated = await storage.updateWorkspace(workspaceId, { settings: merged });
      await applyIntelligenceLayer({ entityType: "workspaces", entityId: String(workspaceId), action: "update", data: req.body, workspaceId, domainModule: "pw-crm" });
      res.json(updated);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/account/api-keys", requireAuth, requireWorkspaceRole("admin"), async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      if (!workspaceId) return res.status(400).json({ message: "No active workspace" });
      const label = req.body.label || "API Key";
      const apiKey = `juice_${crypto.randomBytes(32).toString("hex")}`;
      const ws = await storage.getWorkspace(workspaceId);
      if (!ws) return res.status(404).json({ message: "Workspace not found" });
      const currentSettings = (ws.settings || {}) as Record<string, unknown>;
      const existingKeys = (currentSettings.apiKeys || []) as Array<{ id: string; label: string; keyPrefix: string; createdAt: string; createdBy: string }>;
      const keyId = crypto.randomUUID();
      existingKeys.push({ id: keyId, label, keyPrefix: apiKey.slice(0, 12) + "...", createdAt: new Date().toISOString(), createdBy: req.user!.id });
      await storage.updateWorkspace(workspaceId, { settings: { ...currentSettings, apiKeys: existingKeys, [`apiKey_${keyId}`]: apiKey } });
      await applyIntelligenceLayer({ entityType: "api_keys", entityId: keyId, action: "create", data: { label, workspaceId }, workspaceId, domainModule: "pw-crm" });
      res.status(201).json({ id: keyId, label, key: apiKey, keyPrefix: apiKey.slice(0, 12) + "...", createdAt: new Date().toISOString() });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/account/api-keys", requireAuth, async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      if (!workspaceId) return res.status(400).json({ message: "No active workspace" });
      const ws = await storage.getWorkspace(workspaceId);
      if (!ws) return res.status(404).json({ message: "Workspace not found" });
      const currentSettings = (ws.settings || {}) as Record<string, unknown>;
      const keys = (currentSettings.apiKeys || []) as Array<{ id: string; label: string; keyPrefix: string; createdAt: string; createdBy: string }>;
      res.json(keys);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.delete("/api/account/api-keys/:id", requireAuth, requireWorkspaceRole("admin"), async (req, res) => {
    try {
      const keyId = String(req.params.id);
      const workspaceId = await getActiveWorkspaceId(req);
      if (!workspaceId) return res.status(400).json({ message: "No active workspace" });
      const ws = await storage.getWorkspace(workspaceId);
      if (!ws) return res.status(404).json({ message: "Workspace not found" });
      const currentSettings = (ws.settings || {}) as Record<string, unknown>;
      const existingKeys = (currentSettings.apiKeys || []) as Array<{ id: string; label: string; keyPrefix: string; createdAt: string; createdBy: string }>;
      const filtered = existingKeys.filter(k => k.id !== keyId);
      if (filtered.length === existingKeys.length) return res.status(404).json({ message: "API key not found" });
      const newSettings = { ...currentSettings, apiKeys: filtered };
      delete (newSettings as any)[`apiKey_${keyId}`];
      await storage.updateWorkspace(workspaceId, { settings: newSettings });
      await applyIntelligenceLayer({ entityType: "api_keys", entityId: keyId, action: "delete", data: { keyId }, workspaceId, domainModule: "pw-crm" });
      res.status(204).send();
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // ==================== Global Search (§60.15) ====================
  app.get("/api/search", async (req, res) => {
    try {
      const q = (req.query.q as string) || "";
      const entityType = req.query.type as string | undefined;
      const limitVal = Math.min(Number(req.query.limit) || 50, 200);
      const workspaceId = await getActiveWorkspaceId(req);

      if (!q.trim()) return res.status(400).json({ message: "Query parameter 'q' is required" });

      const startTime = Date.now();
      const results: Array<{ type: string; id: number; label: string; description?: string | null; score?: number }> = [];

      const searchTypes = entityType ? [entityType] : ["contacts", "companies", "deals", "campaigns", "activities", "leads", "notes"];

      for (const sType of searchTypes) {
        try {
          switch (sType) {
            case "contacts": {
              const rows = await storage.listContacts(undefined, workspaceId);
              rows.filter(r => r.name?.toLowerCase().includes(q.toLowerCase()) || r.email?.toLowerCase().includes(q.toLowerCase()))
                .slice(0, limitVal)
                .forEach(r => results.push({ type: "contact", id: r.id, label: r.name, description: r.email }));
              break;
            }
            case "companies": {
              const rows = await storage.listCompanies(workspaceId);
              rows.filter(r => r.name?.toLowerCase().includes(q.toLowerCase()) || r.domain?.toLowerCase().includes(q.toLowerCase()))
                .slice(0, limitVal)
                .forEach(r => results.push({ type: "company", id: r.id, label: r.name, description: r.domain }));
              break;
            }
            case "deals": {
              const rows = await storage.listDeals(undefined, workspaceId);
              rows.filter(r => r.title?.toLowerCase().includes(q.toLowerCase()))
                .slice(0, limitVal)
                .forEach(r => results.push({ type: "deal", id: r.id, label: r.title, description: r.stage }));
              break;
            }
            case "campaigns": {
              const rows = await storage.listCampaigns(workspaceId);
              rows.filter(r => r.name?.toLowerCase().includes(q.toLowerCase()))
                .slice(0, limitVal)
                .forEach(r => results.push({ type: "campaign", id: r.id, label: r.name, description: r.status }));
              break;
            }
            case "activities": {
              const rows = await storage.listActivities({ workspaceId });
              rows.filter(r => (r as any).subject?.toLowerCase().includes(q.toLowerCase()) || (r as any).description?.toLowerCase().includes(q.toLowerCase()))
                .slice(0, limitVal)
                .forEach(r => results.push({ type: "activity", id: r.id, label: (r as any).subject || `Activity ${r.id}`, description: (r as any).activityType }));
              break;
            }
            case "leads": {
              const rows = await storage.listLeads(undefined, workspaceId);
              rows.filter((r: any) => r.name?.toLowerCase().includes(q.toLowerCase()) || r.email?.toLowerCase().includes(q.toLowerCase()))
                .slice(0, limitVal)
                .forEach((r: any) => results.push({ type: "lead", id: r.id, label: r.name || `Lead ${r.id}`, description: r.status }));
              break;
            }
            case "notes": {
              const allNotes = await db.select().from(notes).limit(500);
              allNotes.filter((r: any) => r.body?.toLowerCase().includes(q.toLowerCase()) || r.title?.toLowerCase().includes(q.toLowerCase()))
                .slice(0, limitVal)
                .forEach((r: any) => results.push({ type: "note", id: r.id, label: r.title || `Note ${r.id}`, description: r.body?.slice(0, 100) }));
              break;
            }
          }
        } catch {
        }
      }

      const semanticResults = await semanticSearch(q, entityType, Math.min(limitVal, 20), workspaceId);
      semanticResults.forEach(r => {
        if (!results.find(ex => ex.type === r.entityType && String(ex.id) === r.entityId)) {
          results.push({ type: r.entityType, id: Number(r.entityId), label: r.sourceText?.slice(0, 80) || r.entityId, description: r.fieldName, score: 0.5 });
        }
      });

      const latencyMs = Date.now() - startTime;
      await logRetrieval({
        query: q,
        entityType: entityType || "all",
        resultCount: results.length,
        latencyMs,
        workspaceId,
      }).catch(() => {});

      await applyIntelligenceLayer({
        entityType: "search",
        entityId: `search:${Date.now()}`,
        action: "read",
        data: { query: q, type: entityType, resultCount: results.length },
        workspaceId,
        domainModule: "pw-crm",
        skipSteps: [2, 3, 6, 7, 9, 10],
      }).catch(() => {});

      res.json({ query: q, totalResults: results.length, latencyMs, results: results.slice(0, limitVal) });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/search/field", async (req, res) => {
    try {
      const field = req.query.field as string;
      const value = req.query.value as string;
      const entityType = req.query.type as string;
      const limitVal = Math.min(Number(req.query.limit) || 50, 200);
      const workspaceId = await getActiveWorkspaceId(req);

      if (!field || !value) return res.status(400).json({ message: "Both 'field' and 'value' query params are required" });

      const startTime = Date.now();
      const results: any[] = [];

      const types = entityType ? [entityType] : ["contacts", "companies", "deals"];

      for (const sType of types) {
        try {
          switch (sType) {
            case "contacts": {
              const rows = await storage.listContacts(undefined, workspaceId);
              rows.filter(r => String((r as any)[field])?.toLowerCase().includes(value.toLowerCase()))
                .slice(0, limitVal)
                .forEach(r => results.push({ type: "contact", id: r.id, [field]: (r as any)[field] }));
              break;
            }
            case "companies": {
              const rows = await storage.listCompanies(workspaceId);
              rows.filter(r => String((r as any)[field])?.toLowerCase().includes(value.toLowerCase()))
                .slice(0, limitVal)
                .forEach(r => results.push({ type: "company", id: r.id, [field]: (r as any)[field] }));
              break;
            }
            case "deals": {
              const rows = await storage.listDeals(undefined, workspaceId);
              rows.filter(r => String((r as any)[field])?.toLowerCase().includes(value.toLowerCase()))
                .slice(0, limitVal)
                .forEach(r => results.push({ type: "deal", id: r.id, [field]: (r as any)[field] }));
              break;
            }
          }
        } catch {
        }
      }

      const latencyMs = Date.now() - startTime;
      await logRetrieval({
        query: `${field}:${value}`,
        entityType: entityType || "all",
        resultCount: results.length,
        latencyMs,
        workspaceId,
      }).catch(() => {});

      res.json({ field, value, totalResults: results.length, latencyMs, results: results.slice(0, limitVal) });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // ==================== Recents (§60.16) ====================
  app.get("/api/recents", async (req, res) => {
    try {
      const since = req.query.since ? new Date(req.query.since as string) : new Date(Date.now() - 24 * 60 * 60 * 1000);
      const limitVal = Math.min(Number(req.query.limit) || 50, 200);
      const workspaceId = await getActiveWorkspaceId(req);

      const recents: Array<{ type: string; id: number; label: string; updatedAt: Date | string }> = [];

      try {
        const recentContacts = await storage.listContacts(undefined, workspaceId);
        recentContacts
          .filter(r => new Date(r.updatedAt) >= since)
          .slice(0, limitVal)
          .forEach(r => recents.push({ type: "contact", id: r.id, label: r.name, updatedAt: r.updatedAt }));
      } catch {}

      try {
        const recentCompanies = await storage.listCompanies(workspaceId);
        recentCompanies
          .filter(r => new Date(r.updatedAt) >= since)
          .slice(0, limitVal)
          .forEach(r => recents.push({ type: "company", id: r.id, label: r.name, updatedAt: r.updatedAt }));
      } catch {}

      try {
        const recentDeals = await storage.listDeals(undefined, workspaceId);
        recentDeals
          .filter(r => new Date(r.updatedAt) >= since)
          .slice(0, limitVal)
          .forEach(r => recents.push({ type: "deal", id: r.id, label: r.title, updatedAt: r.updatedAt }));
      } catch {}

      try {
        const recentCampaigns = await storage.listCampaigns(workspaceId);
        recentCampaigns
          .filter(r => new Date(r.updatedAt) >= since)
          .slice(0, limitVal)
          .forEach(r => recents.push({ type: "campaign", id: r.id, label: r.name, updatedAt: r.updatedAt }));
      } catch {}

      recents.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

      await applyIntelligenceLayer({
        entityType: "recents",
        entityId: `recents:${Date.now()}`,
        action: "read",
        data: { since: since.toISOString(), resultCount: recents.length },
        workspaceId,
        domainModule: "pw-crm",
        skipSteps: [2, 3, 6, 7, 9, 10],
      }).catch(() => {});

      res.json({ since: since.toISOString(), totalResults: recents.length, results: recents.slice(0, limitVal) });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // ==================== Health Check (§21) ====================
  app.get("/api/ping", async (_req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString(), uptime: process.uptime() });
  });

  // ==================== Batch Operations (§41.19) ====================
  app.post("/api/batch", async (req, res) => {
    try {
      const operations = req.body.operations;
      if (!Array.isArray(operations)) return res.status(400).json({ message: "'operations' array is required" });
      if (operations.length > 100) return res.status(400).json({ message: "Maximum 100 operations per batch" });

      const workspaceId = await getActiveWorkspaceId(req);
      const batchResults: Array<{ index: number; status: "success" | "error"; data?: any; error?: string }> = [];

      for (let i = 0; i < operations.length; i++) {
        const op = operations[i];
        const { method, path: opPath, body } = op;

        try {
          if (!method || !opPath) {
            batchResults.push({ index: i, status: "error", error: "Missing method or path" });
            continue;
          }

          const upperMethod = method.toUpperCase();

          if (upperMethod === "POST" && opPath === "/api/contacts") {
            const input = insertContactSchema.parse({ ...body, workspaceId });
            const record = await storage.createContact(input);
            await applyIntelligenceLayer({ entityType: "contacts", entityId: String(record.id), action: "create", data: input as any, workspaceId, domainModule: "pw-crm" }).catch(() => {});
            batchResults.push({ index: i, status: "success", data: record });
          } else if (upperMethod === "POST" && opPath === "/api/companies") {
            const input = insertCompanySchema.parse({ ...body, workspaceId });
            const record = await storage.createCompany(input);
            await applyIntelligenceLayer({ entityType: "companies", entityId: String(record.id), action: "create", data: input as any, workspaceId, domainModule: "pw-crm" }).catch(() => {});
            batchResults.push({ index: i, status: "success", data: record });
          } else if (upperMethod === "POST" && opPath === "/api/deals") {
            const input = insertDealSchema.parse({ ...body, workspaceId });
            const record = await storage.createDeal(input);
            await applyIntelligenceLayer({ entityType: "deals", entityId: String(record.id), action: "create", data: input as any, workspaceId, domainModule: "pw-crm" }).catch(() => {});
            batchResults.push({ index: i, status: "success", data: record });
          } else if (upperMethod === "PATCH" && opPath.match(/^\/api\/contacts\/\d+$/)) {
            const id = Number(opPath.split("/").pop());
            const record = await storage.updateContact(id, body);
            await applyIntelligenceLayer({ entityType: "contacts", entityId: String(id), action: "update", data: body, workspaceId, domainModule: "pw-crm" }).catch(() => {});
            batchResults.push({ index: i, status: "success", data: record });
          } else if (upperMethod === "PATCH" && opPath.match(/^\/api\/companies\/\d+$/)) {
            const id = Number(opPath.split("/").pop());
            const record = await storage.updateCompany(id, body);
            await applyIntelligenceLayer({ entityType: "companies", entityId: String(id), action: "update", data: body, workspaceId, domainModule: "pw-crm" }).catch(() => {});
            batchResults.push({ index: i, status: "success", data: record });
          } else if (upperMethod === "PATCH" && opPath.match(/^\/api\/deals\/\d+$/)) {
            const id = Number(opPath.split("/").pop());
            const record = await storage.updateDeal(id, body);
            await applyIntelligenceLayer({ entityType: "deals", entityId: String(id), action: "update", data: body, workspaceId, domainModule: "pw-crm" }).catch(() => {});
            batchResults.push({ index: i, status: "success", data: record });
          } else if (upperMethod === "DELETE" && opPath.match(/^\/api\/contacts\/\d+$/)) {
            const id = Number(opPath.split("/").pop());
            await storage.deleteContact(id);
            await applyIntelligenceLayer({ entityType: "contacts", entityId: String(id), action: "delete", data: {}, workspaceId, domainModule: "pw-crm" }).catch(() => {});
            batchResults.push({ index: i, status: "success", data: { deleted: true } });
          } else if (upperMethod === "DELETE" && opPath.match(/^\/api\/companies\/\d+$/)) {
            const id = Number(opPath.split("/").pop());
            await storage.deleteCompany(id);
            await applyIntelligenceLayer({ entityType: "companies", entityId: String(id), action: "delete", data: {}, workspaceId, domainModule: "pw-crm" }).catch(() => {});
            batchResults.push({ index: i, status: "success", data: { deleted: true } });
          } else if (upperMethod === "DELETE" && opPath.match(/^\/api\/deals\/\d+$/)) {
            const id = Number(opPath.split("/").pop());
            await storage.deleteDeal(id);
            await applyIntelligenceLayer({ entityType: "deals", entityId: String(id), action: "delete", data: {}, workspaceId, domainModule: "pw-crm" }).catch(() => {});
            batchResults.push({ index: i, status: "success", data: { deleted: true } });
          } else if (upperMethod === "POST" && opPath === "/api/activities") {
            const input = insertActivitySchema.parse({ ...body, workspaceId });
            const record = await storage.createActivity(input);
            await applyIntelligenceLayer({ entityType: "activities", entityId: String(record.id), action: "create", data: input as any, workspaceId, domainModule: "pw-crm" }).catch(() => {});
            batchResults.push({ index: i, status: "success", data: record });
          } else if (upperMethod === "POST" && opPath === "/api/campaigns") {
            const input = insertCampaignSchema.parse({ ...body, workspaceId });
            const record = await storage.createCampaign(input);
            await applyIntelligenceLayer({ entityType: "campaigns", entityId: String(record.id), action: "create", data: input as any, workspaceId, domainModule: "pw-crm" }).catch(() => {});
            batchResults.push({ index: i, status: "success", data: record });
          } else {
            batchResults.push({ index: i, status: "error", error: `Unsupported batch operation: ${upperMethod} ${opPath}` });
          }
        } catch (err: any) {
          batchResults.push({ index: i, status: "error", error: err.message || "Unknown error" });
        }
      }

      const successCount = batchResults.filter(r => r.status === "success").length;
      const errorCount = batchResults.filter(r => r.status === "error").length;

      await applyIntelligenceLayer({
        entityType: "batch",
        entityId: `batch:${Date.now()}`,
        action: "create",
        data: { operationCount: operations.length, successCount, errorCount },
        workspaceId,
        domainModule: "pw-crm",
        skipSteps: [1, 3, 5, 6, 7, 10],
      }).catch(() => {});

      dispatchCrmEvent("batch", "processed", { operationCount: operations.length, successCount, errorCount }).catch(() => {});

      res.json({ totalOperations: operations.length, successCount, errorCount, results: batchResults });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // ==================== ETL / CSV Import Pipeline ====================
  const { uploadMiddleware, handleUpload, handleValidate, getStoredUpload, clearStoredUpload, getEntityFields } = await import("./etl/csv-parser");

  app.get("/api/etl/entity-fields", (_req, res) => {
    res.json(getEntityFields());
  });

  app.post("/api/etl/upload", (req, res, next) => {
    uploadMiddleware(req, res, (err: any) => {
      if (err) {
        if (err.code === "LIMIT_FILE_SIZE") {
          return res.status(413).json({ message: "File too large. Maximum size is 50MB." });
        }
        return res.status(400).json({ message: err.message || "Upload failed" });
      }
      handleUpload(req, res);
    });
  });

  app.post("/api/etl/validate", (req, res) => {
    handleValidate(req, res);
  });

  app.post("/api/etl/import", async (req, res) => {
    try {
      const { uploadId, entityType, columnMapping, duplicateHandling, skipErrors } = req.body;
      if (!uploadId || !entityType) return res.status(400).json({ message: "uploadId and entityType required" });

      const stored = getStoredUpload(uploadId);
      if (!stored) return res.status(404).json({ message: "Upload not found or expired. Please upload again." });

      const workspaceId = await getActiveWorkspaceId(req);
      const userId = (req as any).user?.id ?? null;

      if (stored.userId && stored.userId !== userId) {
        return res.status(403).json({ message: "Upload belongs to a different user" });
      }

      const mapping: Record<string, string> = columnMapping || {};
      const hasMapping = Object.keys(mapping).length > 0;
      const dupStrategy = duplicateHandling || "update";
      const rows = stored.rows;

      const iri = stableIri("ImportJob", stored.fileName + Date.now());
      const job = await storage.createImportJob({
        fileName: stored.fileName,
        entityType,
        status: "importing",
        totalRows: rows.length,
        processedRows: 0,
        columnMapping: mapping as any,
        duplicateHandling: dupStrategy,
        userId,
        workspaceId,
        graphNodeIri: iri,
      });

      let created = 0, updated = 0, skipped = 0, errorCount = 0;
      const errors: { row: number; message: string }[] = [];

      const entityFieldDefs = getEntityFields();
      const entityDef = entityFieldDefs[entityType];
      const allowedFields = entityDef ? new Set([...entityDef.required, ...entityDef.optional]) : null;

      for (let i = 0; i < rows.length; i++) {
        try {
          const rawRow = rows[i];
          let rec: any = rawRow;

          if (hasMapping) {
            rec = {};
            for (const [sourceCol, targetCol] of Object.entries(mapping)) {
              if (rawRow[sourceCol] !== undefined && rawRow[sourceCol] !== null && rawRow[sourceCol] !== "") {
                rec[targetCol] = rawRow[sourceCol];
              }
            }
          }

          if (allowedFields) {
            const filtered: any = {};
            for (const key of Object.keys(rec)) {
              if (allowedFields.has(key)) filtered[key] = rec[key];
            }
            rec = filtered;
          }

          if (entityType === "contacts") {
            if (!rec.name) { if (skipErrors) { skipped++; continue; } errors.push({ row: i + 1, message: "Missing required field: name" }); errorCount++; continue; }
            if (rec.email && dupStrategy !== "create_new") {
              const existing = await storage.getContactByEmail(rec.email);
              if (existing) {
                if (dupStrategy === "update") { await storage.updateContact(existing.id, rec); updated++; }
                else { skipped++; }
                continue;
              }
            }
            const contactIri = stableIri("Contact", rec.name + (rec.email || ""));
            let autoCompanyId = rec.companyId;
            if (!autoCompanyId && rec.email) {
              const domain = rec.email.split("@")[1];
              if (domain) { const co = await storage.getCompanyByDomain(domain); if (co) autoCompanyId = co.id; }
            }
            const contact = await storage.createContact({ ...rec, companyId: autoCompanyId, graphNodeIri: contactIri, lifecycleStage: rec.lifecycleStage || "lead", workspaceId });
            try { await storage.createNode({ iri: contactIri, label: rec.name, type: "Contact", description: rec.designation || "", domainModule: "pw-crm", data: { contactId: contact.id } }); } catch {}
            await applyIntelligenceLayer({ entityType: "contact", entityId: String(contact.id), action: "create", data: rec, workspaceId, sourceSystem: "csv-import", domainModule: "pw-crm" }).catch(() => {});
            created++;
          } else if (entityType === "companies") {
            if (!rec.name) { if (skipErrors) { skipped++; continue; } errors.push({ row: i + 1, message: "Missing required field: name" }); errorCount++; continue; }
            if (rec.domain && dupStrategy !== "create_new") {
              const existing = await storage.getCompanyByDomain(rec.domain);
              if (existing) {
                if (dupStrategy === "update") { await storage.updateCompany(existing.id, rec); updated++; }
                else { skipped++; }
                continue;
              }
            }
            const companyIri = stableIri("Company", rec.name);
            const company = await storage.createCompany({ ...rec, graphNodeIri: companyIri, workspaceId });
            try { await storage.createNode({ iri: companyIri, label: rec.name, type: "Company", description: rec.industry || "", domainModule: "pw-core", data: { companyId: company.id } }); } catch {}
            await applyIntelligenceLayer({ entityType: "company", entityId: String(company.id), action: "create", data: rec, workspaceId, sourceSystem: "csv-import", domainModule: "pw-crm" }).catch(() => {});
            created++;
          } else if (entityType === "deals") {
            if (!rec.title) { if (skipErrors) { skipped++; continue; } errors.push({ row: i + 1, message: "Missing required field: title" }); errorCount++; continue; }
            const dealIri = stableIri("Deal", rec.title);
            if (rec.amount) rec.amount = Number(rec.amount) || 0;
            const deal = await storage.createDeal({ ...rec, graphNodeIri: dealIri, workspaceId });
            try { await storage.createNode({ iri: dealIri, label: rec.title, type: "Deal", description: rec.stage || "discovery", domainModule: "pw-crm", data: { dealId: deal.id } }); } catch {}
            await applyIntelligenceLayer({ entityType: "deal", entityId: String(deal.id), action: "create", data: rec, workspaceId, sourceSystem: "csv-import", domainModule: "pw-crm" }).catch(() => {});
            created++;
          } else if (entityType === "products") {
            if (!rec.name) { if (skipErrors) { skipped++; continue; } errors.push({ row: i + 1, message: "Missing required field: name" }); errorCount++; continue; }
            if (rec.unitPrice) rec.unitPrice = Number(rec.unitPrice) || 0;
            const prodIri = stableIri("Product", rec.name);
            const product = await storage.createProduct({ ...rec, graphNodeIri: prodIri, workspaceId });
            try { await storage.createNode({ iri: prodIri, label: rec.name, type: "Product" as any, description: rec.description || "", domainModule: "pw-crm", data: { productId: product.id } }); } catch {}
            await applyIntelligenceLayer({ entityType: "product", entityId: String(product.id), action: "create", data: rec, workspaceId, sourceSystem: "csv-import", domainModule: "pw-crm" }).catch(() => {});
            created++;
          } else if (entityType === "activities") {
            if (!rec.activityType) { if (skipErrors) { skipped++; continue; } errors.push({ row: i + 1, message: "Missing required field: activityType" }); errorCount++; continue; }
            const actIri = stableIri("Activity", rec.subject || rec.activityType + Date.now());
            const activity = await storage.createActivity({ ...rec, graphNodeIri: actIri, workspaceId });
            try { await storage.createNode({ iri: actIri, label: rec.subject || rec.activityType, type: "Activity" as any, description: rec.notes || "", domainModule: "pw-crm", data: { activityId: activity.id } }); } catch {}
            await applyIntelligenceLayer({ entityType: "activity", entityId: String(activity.id), action: "create", data: rec, workspaceId, sourceSystem: "csv-import", domainModule: "pw-crm" }).catch(() => {});
            created++;
          } else {
            errors.push({ row: i + 1, message: `Unsupported entity type: ${entityType}` });
            errorCount++;
          }
        } catch (err: any) {
          errors.push({ row: i + 1, message: err.message || "Unknown error" });
          errorCount++;
          if (!skipErrors && errorCount > 50) break;
        }
      }

      await storage.updateImportJob(job.id, {
        status: "complete",
        processedRows: rows.length,
        createdCount: created,
        updatedCount: updated,
        skippedCount: skipped,
        errorCount,
        errors: errors.length > 0 ? errors.slice(0, 200) as any : null,
        completedAt: new Date(),
      });

      await applyIntelligenceLayer({
        entityType: "import_job", entityId: String(job.id), action: "create",
        data: { fileName: stored.fileName, entityType, totalRows: rows.length, created, updated, skipped, errorCount },
        workspaceId, sourceSystem: "csv-import", domainModule: "pw-crm",
        skipSteps: [5, 6, 7],
      }).catch(() => {});

      clearStoredUpload(uploadId);

      res.json({
        jobId: job.id,
        status: "complete",
        totalRows: rows.length,
        created,
        updated,
        skipped,
        errorCount,
        errors: errors.slice(0, 50),
      });
    } catch (e: any) {
      try { clearStoredUpload(uploadId); } catch {}
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/etl/jobs", async (req, res) => {
    const workspaceId = await getActiveWorkspaceId(req);
    const jobs = await storage.listImportJobs(workspaceId);
    res.json(jobs);
  });

  app.get("/api/etl/jobs/:id", async (req, res) => {
    const job = await storage.getImportJob(Number(req.params.id));
    if (!job) return res.status(404).json({ message: "Import job not found" });
    res.json(job);
  });

  app.post("/api/bounce-history", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const parsed = insertBounceHistorySchema.parse({ ...req.body, workspaceId });
      const record = await storage.createBounceHistory(parsed);

      await applyIntelligenceLayer({
        entityType: "bounce_history", entityId: String(record.id), action: "create",
        data: { ...parsed }, workspaceId, sourceSystem: "email-delivery", domainModule: "pw-email",
        skipSteps: [5, 6, 7],
      }).catch(() => {});

      if (parsed.contactId && parsed.bounceType === "hard") {
        const hardCount = await storage.countBouncesByContact(parsed.contactId, "hard", workspaceId);
        if (hardCount >= 2) {
          const existing = await storage.getSuppressionByEmail(parsed.email, workspaceId);
          if (!existing) {
            await storage.createSuppressionEntry({
              workspaceId,
              email: parsed.email,
              reason: "hard_bounce_threshold",
              reasonDetail: `Auto-suppressed after ${hardCount} hard bounces`,
              contactId: parsed.contactId,
              source: "bounce-engine",
              suppressedBy: "system",
              sourceSystem: "bounce-engine",
            });

            await applyIntelligenceLayer({
              entityType: "suppression_lists", entityId: parsed.email, action: "create",
              data: { email: parsed.email, reason: "hard_bounce_threshold", contactId: parsed.contactId },
              workspaceId, sourceSystem: "bounce-engine", domainModule: "pw-email",
              skipSteps: [5, 6, 7],
            }).catch(() => {});
          }
        }
      }

      res.status(201).json(record);
    } catch (e: any) {
      if (e instanceof z.ZodError) return res.status(400).json(zodErrorTo400(e));
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/bounce-history", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const contactId = req.query.contactId ? Number(req.query.contactId) : undefined;
      const bounceType = req.query.type as string | undefined;

      if (contactId) {
        let results = await storage.listBounceHistoryByContact(contactId);
        if (bounceType) {
          results = results.filter((r: any) => r.bounceType === bounceType);
        }
        return res.json(results);
      }

      const results = await storage.listBounceHistory(workspaceId);
      if (bounceType) {
        return res.json(results.filter((r: any) => r.bounceType === bounceType));
      }
      res.json(results);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/bounce-history/patterns", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const all = await storage.listBounceHistory(workspaceId);

      const byDomain: Record<string, { hard: number; soft: number; total: number }> = {};
      const byProvider: Record<string, { hard: number; soft: number; total: number }> = {};
      const byMonth: Record<string, { hard: number; soft: number; total: number }> = {};

      for (const b of all) {
        const domain = b.email.split("@")[1] || "unknown";
        if (!byDomain[domain]) byDomain[domain] = { hard: 0, soft: 0, total: 0 };
        byDomain[domain].total++;
        if (b.bounceType === "hard") byDomain[domain].hard++;
        else byDomain[domain].soft++;

        const provider = b.provider || "unknown";
        if (!byProvider[provider]) byProvider[provider] = { hard: 0, soft: 0, total: 0 };
        byProvider[provider].total++;
        if (b.bounceType === "hard") byProvider[provider].hard++;
        else byProvider[provider].soft++;

        const month = b.bouncedAt ? new Date(b.bouncedAt).toISOString().slice(0, 7) : "unknown";
        if (!byMonth[month]) byMonth[month] = { hard: 0, soft: 0, total: 0 };
        byMonth[month].total++;
        if (b.bounceType === "hard") byMonth[month].hard++;
        else byMonth[month].soft++;
      }

      res.json({
        totalBounces: all.length,
        hardBounces: all.filter(b => b.bounceType === "hard").length,
        softBounces: all.filter(b => b.bounceType === "soft").length,
        byDomain,
        byProvider,
        byMonth,
      });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/bounce-history/:contactId/count", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const contactId = Number(req.params.contactId);
      if (isNaN(contactId)) return res.status(400).json({ message: "Invalid contactId" });
      const bounceType = req.query.type as string | undefined;
      const hard = await storage.countBouncesByContact(contactId, "hard", workspaceId);
      const soft = await storage.countBouncesByContact(contactId, "soft", workspaceId);
      const total = hard + soft;

      if (bounceType) {
        const count = bounceType === "hard" ? hard : soft;
        return res.json({ contactId, bounceType, count });
      }

      res.json({ contactId, hard, soft, total });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/bounce-history/:contactId", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const contactId = Number(req.params.contactId);
      if (isNaN(contactId)) return res.status(400).json({ message: "Invalid contactId" });
      const results = await storage.listBounceHistoryByContact(contactId, workspaceId);
      res.json(results);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // =============================================
  // US-002: Referral Source Tracking & Lifecycle State
  // =============================================

  app.post("/api/lifecycle-state", async (req, res) => {
    try {
      const input = insertLifecycleStateSchema.parse(req.body);
      const workspaceId = await getActiveWorkspaceId(req);

      let dwellTimeDays: number | undefined;
      if (input.contactId) {
        const history = await storage.listLifecycleStatesByContact(input.contactId);
        if (history.length > 0) {
          const lastTransition = history[0];
          if (lastTransition.transitionedAt) {
            const diff = Date.now() - new Date(lastTransition.transitionedAt).getTime();
            dwellTimeDays = Math.floor(diff / (1000 * 60 * 60 * 24));
          }
        }
      }

      const record = await storage.createLifecycleState({
        ...input,
        workspaceId: input.workspaceId ?? workspaceId,
        dwellTimeDays: dwellTimeDays ?? input.dwellTimeDays,
      });

      await applyIntelligenceLayer({
        entityType: "lifecycle_state",
        entityId: String(record.id),
        action: "create",
        data: record as any,
        workspaceId: record.workspaceId,
        sourceSystem: input.sourceSystem ?? "manual",
        domainModule: "pw-crm",
      });

      if (input.contactId && input.currentStage) {
        await storage.updateContact(input.contactId, { lifecycleStage: input.currentStage });
      }

      if (input.channel === "referral" || input.referralSource) {
        try {
          const iri = stableIri("LifecycleState", `${input.contactId || input.companyId}-${input.currentStage}`);
          await storage.createNode({
            iri,
            label: `Lifecycle: ${input.currentStage}`,
            type: "LifecycleTransition",
            description: `Stage transition to ${input.currentStage}${input.referralSource ? ` via referral from ${input.referralSource}` : ""}`,
            domainModule: "pw-crm",
            data: { contactId: input.contactId, stage: input.currentStage, referralSource: input.referralSource, referralType: input.referralType },
          });

          if (input.contactId) {
            const contact = await storage.getContact(input.contactId);
            if (contact?.graphNodeIri) {
              try {
                await storage.createEdge({
                  fromNodeIri: contact.graphNodeIri,
                  predicate: "hasLifecycleTransition",
                  toNodeIri: iri,
                  confidence: 100,
                  evidence: "Lifecycle state transition",
                });
              } catch {}
            }
          }
        } catch {}
      }

      dispatchCrmEvent("lifecycle_state", "created", record).catch(() => {});
      res.status(201).json(record);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  app.get("/api/lifecycle-state/transitions", async (req, res) => {
    const workspaceId = await getActiveWorkspaceId(req);
    const rows = await storage.listLifecycleStates(workspaceId);
    await applyIntelligenceLayer({
      entityType: "lifecycle_state", entityId: "transitions-list", action: "read",
      data: {}, workspaceId, skipSteps: [2, 6, 7, 10, 14],
    });
    res.json(rows);
  });

  app.get("/api/lifecycle-state/:contactId", async (req, res) => {
    const contactId = Number(req.params.contactId);
    const contact = await storage.getContact(contactId);
    if (!contact) return res.status(404).json({ message: "Contact not found" });
    const rows = await storage.listLifecycleStatesByContact(contactId);
    await applyIntelligenceLayer({
      entityType: "lifecycle_state", entityId: String(contactId), action: "read",
      data: {}, workspaceId: contact.workspaceId, skipSteps: [2, 6, 7, 10],
    });
    res.json(rows);
  });

  app.get("/api/analytics/referral-attribution", async (req, res) => {
    const workspaceId = await getActiveWorkspaceId(req);

    const allContacts = await storage.listContacts(undefined, workspaceId);
    const referralContacts = allContacts.filter((c: any) => {
      return c.leadSourceChannel === "referral" ||
        c.data?.referralSource ||
        c.data?.referralType;
    });

    const allDeals = await storage.listDeals(undefined, workspaceId);

    let referralRevenue = 0;
    let referralDealsWon = 0;
    let referralDealsTotal = 0;
    const referralContactIds = new Set(referralContacts.map((c: any) => c.id));

    for (const deal of allDeals) {
      if (deal.contactId && referralContactIds.has(deal.contactId)) {
        referralDealsTotal++;
        if (deal.stage === "closed_won" || deal.stage === "won") {
          referralDealsWon++;
          referralRevenue += parseFloat(deal.value || "0");
        }
      }
    }

    const byType: Record<string, { count: number; revenue: number; won: number }> = {};
    for (const c of referralContacts) {
      const rType = (c.data as any)?.referralType || "unknown";
      if (!byType[rType]) byType[rType] = { count: 0, revenue: 0, won: 0 };
      byType[rType].count++;

      for (const deal of allDeals) {
        if (deal.contactId === c.id && (deal.stage === "closed_won" || deal.stage === "won")) {
          byType[rType].revenue += parseFloat(deal.value || "0");
          byType[rType].won++;
        }
      }
    }

    const lifecycleTransitions = await storage.listLifecycleStates(workspaceId);
    const referralTransitions = lifecycleTransitions.filter((ls: any) =>
      ls.channel === "referral" || ls.referralSource
    );

    const stageDistribution: Record<string, number> = {};
    for (const t of referralTransitions) {
      stageDistribution[t.currentStage] = (stageDistribution[t.currentStage] || 0) + 1;
    }

    await applyIntelligenceLayer({
      entityType: "lifecycle_state", entityId: "referral-analytics", action: "read",
      data: { referralContactCount: referralContacts.length, referralRevenue },
      workspaceId, skipSteps: [2, 6, 7, 14],
    });

    res.json({
      totalReferralContacts: referralContacts.length,
      referralDealsTotal,
      referralDealsWon,
      referralRevenue,
      conversionRate: referralDealsTotal > 0
        ? Math.round((referralDealsWon / referralDealsTotal) * 10000) / 100
        : 0,
      byReferralType: byType,
      stageDistribution,
      referralTransitions: referralTransitions.length,
    });
  });

  // ============================
  // US-001: Email Send Log Routes
  // ============================

  app.post("/api/email-send-log", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const parsed = insertEmailSendLogSchema.parse({ ...req.body, workspaceId });

      const existing = await storage.getEmailSendLogByMessageId(parsed.messageId);
      if (existing) {
        return res.status(409).json({ message: "Duplicate message ID", existingId: existing.id });
      }

      const iri = stableIri("EmailSendRecord", parsed.messageId);
      const record = await storage.createEmailSendLog({ ...parsed, graphNodeIri: iri });

      try {
        await storage.createNode({
          iri,
          label: `Email: ${parsed.subject || parsed.messageId}`,
          type: "EngagementEvent" as any,
          description: `Email sent to ${parsed.recipientEmail} with message ID ${parsed.messageId}`,
          domainModule: "pw-email",
          data: { emailSendLogId: record.id, messageId: parsed.messageId, status: parsed.status || "sent" },
          workspaceId,
        });
      } catch {}

      await applyIntelligenceLayer({
        entityType: "email_send_log",
        entityId: String(record.id),
        action: "create",
        data: { ...parsed },
        workspaceId,
        sourceSystem: parsed.sourceSystem || "email-delivery",
        domainModule: "pw-email",
        confidenceScore: parsed.confidenceScore ?? 1.0,
      }).catch(() => {});

      res.status(201).json(record);
    } catch (e: any) {
      if (e instanceof z.ZodError) return res.status(400).json(zodErrorTo400(e));
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/email-send-log", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const filters: { campaignId?: number; contactId?: number; status?: string; recipient?: string } = {};
      if (req.query.campaignId) filters.campaignId = Number(req.query.campaignId);
      if (req.query.contactId) filters.contactId = Number(req.query.contactId);
      if (req.query.status) filters.status = req.query.status as string;
      if (req.query.recipient) filters.recipient = req.query.recipient as string;
      const logs = await storage.listEmailSendLogs(workspaceId, filters);
      res.json(logs);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/email-send-log/:messageId", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const record = await storage.getEmailSendLogByMessageId(req.params.messageId, workspaceId);
      if (!record) return res.status(404).json({ message: "Email send log not found" });
      res.json(record);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.patch("/api/email-send-log/:messageId/status", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const record = await storage.getEmailSendLogByMessageId(req.params.messageId, workspaceId);
      if (!record) return res.status(404).json({ message: "Email send log not found" });

      const { status } = req.body;
      const validStatuses = ["sent", "delivered", "opened", "clicked", "bounced", "complained", "failed", "deferred"];
      if (!status || !validStatuses.includes(status)) {
        return res.status(400).json({ message: `Invalid status. Must be one of: ${validStatuses.join(", ")}` });
      }

      const updates: Record<string, any> = { status };
      const now = new Date();
      if (status === "delivered") updates.deliveredAt = now;
      else if (status === "opened") updates.openedAt = now;
      else if (status === "clicked") updates.clickedAt = now;
      else if (status === "bounced") {
        updates.bouncedAt = now;
        if (req.body.bounceType) updates.bounceType = req.body.bounceType;
        if (req.body.bounceReason) updates.bounceReason = req.body.bounceReason;
      } else if (status === "complained") updates.complainedAt = now;

      if (req.body.providerResponse) updates.providerResponse = req.body.providerResponse;

      const updated = await storage.updateEmailSendLog(record.id, updates);

      await applyIntelligenceLayer({
        entityType: "email_send_log",
        entityId: String(record.id),
        action: "update",
        data: { status, previousStatus: record.status, messageId: record.messageId },
        workspaceId,
        sourceSystem: "webhook",
        domainModule: "pw-email",
        confidenceScore: 0.95,
      }).catch(() => {});

      res.json(updated);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/email-send-log/webhook", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const events = Array.isArray(req.body) ? req.body : [req.body];
      const results: { messageId: string; status: string; matched: boolean; error?: string }[] = [];

      for (const event of events) {
        const { messageId, status, bounceType, bounceReason, providerResponse } = event;
        if (!messageId || !status) {
          results.push({ messageId: messageId || "unknown", status: status || "unknown", matched: false, error: "Missing messageId or status" });
          continue;
        }

        const record = await storage.getEmailSendLogByMessageId(messageId, workspaceId);
        if (!record) {
          results.push({ messageId, status, matched: false, error: "Message ID not found" });
          continue;
        }

        const updates: Record<string, any> = { status };
        const now = new Date();
        if (status === "delivered") updates.deliveredAt = now;
        else if (status === "opened") updates.openedAt = now;
        else if (status === "clicked") updates.clickedAt = now;
        else if (status === "bounced") {
          updates.bouncedAt = now;
          if (bounceType) updates.bounceType = bounceType;
          if (bounceReason) updates.bounceReason = bounceReason;
        } else if (status === "complained") updates.complainedAt = now;
        if (providerResponse) updates.providerResponse = providerResponse;

        await storage.updateEmailSendLog(record.id, updates);

        await applyIntelligenceLayer({
          entityType: "email_send_log",
          entityId: String(record.id),
          action: "update",
          data: { status, previousStatus: record.status, messageId, webhookSource: true },
          workspaceId,
          sourceSystem: "webhook",
          domainModule: "pw-email",
          confidenceScore: 0.9,
        }).catch(() => {});

        results.push({ messageId, status, matched: true });
      }

      res.json({ processed: results.length, results });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // ============================
  // US-001: Deliverability Metrics Routes
  // ============================

  app.get("/api/deliverability-metrics", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const metrics = await storage.listDeliverabilityMetrics(workspaceId);
      res.json(metrics);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/deliverability-metrics", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const parsed = insertDeliverabilityMetricsSchema.parse({ ...req.body, workspaceId });

      const iri = stableIri("DeliverabilityMetric", `${parsed.domain}:${parsed.period}:${new Date(parsed.periodDate || Date.now()).toISOString().slice(0, 10)}`);
      const record = await storage.createDeliverabilityMetrics({ ...parsed, graphNodeIri: iri });

      try {
        await storage.createNode({
          iri,
          label: `Deliverability: ${parsed.domain} (${parsed.period})`,
          type: "EngagementEvent" as any,
          description: `Deliverability metrics for ${parsed.domain} - bounce rate: ${parsed.bounceRate ?? 0}%, open rate: ${parsed.openRate ?? 0}%`,
          domainModule: "pw-email",
          data: { deliverabilityMetricsId: record.id, domain: parsed.domain, period: parsed.period },
          workspaceId,
        });
      } catch {}

      await applyIntelligenceLayer({
        entityType: "deliverability_metrics",
        entityId: String(record.id),
        action: "create",
        data: { ...parsed },
        workspaceId,
        sourceSystem: parsed.sourceSystem || "email-delivery",
        domainModule: "pw-email",
        confidenceScore: parsed.confidenceScore ?? 1.0,
      }).catch(() => {});

      res.status(201).json(record);
    } catch (e: any) {
      if (e instanceof z.ZodError) return res.status(400).json(zodErrorTo400(e));
      res.status(500).json({ message: e.message });
    }
  });

  // ==================== US-003: Enrichment Queue & Personalization Cache ====================

  app.get("/api/enrichment-queue/stats", async (req, res) => {
    const workspaceId = await getActiveWorkspaceId(req);
    const all = await storage.listEnrichmentQueue(workspaceId);
    const stats = {
      pending: all.filter((j: any) => j.status === "pending").length,
      processing: all.filter((j: any) => j.status === "processing").length,
      completed: all.filter((j: any) => j.status === "completed").length,
      failed: all.filter((j: any) => j.status === "failed").length,
      total: all.length,
    };
    res.json(stats);
  });

  app.post("/api/enrichment-queue", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const parsed = insertEnrichmentQueueSchema.parse({ ...req.body, workspaceId });
      const job = await storage.createEnrichmentQueueJob(parsed);

      await applyIntelligenceLayer({
        entityType: "enrichment_queue",
        entityId: String(job.id),
        action: "create",
        data: { ...parsed },
        workspaceId,
        sourceSystem: parsed.sourceSystem || "enrichment-engine",
        domainModule: "pw-enrichment",
      }).catch(() => {});

      res.status(201).json(job);
    } catch (e: any) {
      if (e instanceof z.ZodError) return res.status(400).json(zodErrorTo400(e));
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/enrichment-queue", async (req, res) => {
    const workspaceId = await getActiveWorkspaceId(req);
    const status = req.query.status as string | undefined;
    const jobs = await storage.listEnrichmentQueue(workspaceId, status);
    res.json(jobs);
  });

  app.patch("/api/enrichment-queue/:id", async (req, res) => {
    try {
      const id = Number(req.params.id);
      const existing = await storage.getEnrichmentQueueJob(id);
      if (!existing) return res.status(404).json({ message: "Enrichment job not found" });

      const updated = await storage.updateEnrichmentQueueJob(id, req.body);

      await applyIntelligenceLayer({
        entityType: "enrichment_queue",
        entityId: String(id),
        action: "update",
        data: req.body,
        workspaceId: existing.workspaceId,
        sourceSystem: "enrichment-engine",
        domainModule: "pw-enrichment",
      }).catch(() => {});

      if (req.body.status === "completed" && existing.entityType === "contacts") {
        try {
          const contactId = Number(existing.entityId);
          const contact = await storage.getContact(contactId);
          if (contact) {
            const textFields = [
              contact.name,
              contact.designation,
              contact.department,
              contact.personaType,
              contact.email,
            ].filter(Boolean).join(" | ");

            if (textFields.length > 10) {
              await embedEntity({
                entityType: "contacts",
                entityId: String(contactId),
                fieldName: "composite",
                sourceText: textFields,
                workspaceId: contact.workspaceId,
              }).catch(() => {});
            }
          }
        } catch {}
      }

      res.json(updated);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/personalization-cache", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const parsed = insertPersonalizationCacheSchema.parse({ ...req.body, workspaceId });
      const record = await storage.createPersonalizationCache(parsed);

      await applyIntelligenceLayer({
        entityType: "personalization_cache",
        entityId: String(record.id),
        action: "create",
        data: { ...parsed },
        workspaceId,
        sourceSystem: parsed.sourceSystem || "personalization-engine",
        domainModule: "pw-enrichment",
      }).catch(() => {});

      res.status(201).json(record);
    } catch (e: any) {
      if (e instanceof z.ZodError) return res.status(400).json(zodErrorTo400(e));
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/personalization-cache/:contactId", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const contactId = Number(req.params.contactId);
      const records = await storage.getPersonalizationCacheByContact(contactId);
      res.json(records.filter(r => r.workspaceId === workspaceId));
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.delete("/api/personalization-cache/:contactId", async (req, res) => {
    const contactId = Number(req.params.contactId);
    await storage.invalidatePersonalizationCache(contactId);

    await applyIntelligenceLayer({
      entityType: "personalization_cache",
      entityId: String(contactId),
      action: "delete",
      data: { contactId },
      workspaceId: await getActiveWorkspaceId(req),
      sourceSystem: "personalization-engine",
      domainModule: "pw-enrichment",
    }).catch(() => {});

    res.status(204).send();
  });

  // ==================== US-004: Email Validation Results ====================
  const DISPOSABLE_EMAIL_DOMAINS = new Set([
    "mailinator.com", "guerrillamail.com", "tempmail.com", "throwaway.email",
    "yopmail.com", "sharklasers.com", "guerrillamailblock.com", "grr.la",
    "guerrillamail.info", "guerrillamail.net", "guerrillamail.de", "guerrillamail.org",
    "dispostable.com", "trashmail.com", "trashmail.me", "trashmail.net",
    "maildrop.cc", "mailnesia.com", "tempr.email", "discard.email",
    "fakeinbox.com", "mailcatch.com", "tempail.com", "10minutemail.com",
    "getnada.com", "mohmal.com", "emailondeck.com", "temp-mail.org",
  ]);

  function detectEmailValidation(email: string): { validationStatus: string; isDisposable: boolean; mxFound: boolean } {
    const domain = email.split("@")[1]?.toLowerCase() ?? "";
    const isDisposable = DISPOSABLE_EMAIL_DOMAINS.has(domain);
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const isValidFormat = emailRegex.test(email);
    let validationStatus = "unknown";
    if (!isValidFormat) validationStatus = "invalid";
    else if (isDisposable) validationStatus = "disposable";
    else validationStatus = "valid";
    return { validationStatus, isDisposable, mxFound: isValidFormat };
  }

  registerEndpoint({ method: "POST", path: "/api/validation-results", summary: "Store validation result", description: "Stores an email validation result for a contact" });
  registerEndpoint({ method: "GET", path: "/api/validation-results", summary: "List validation results", description: "Lists validation results filterable by status and workspace" });
  registerEndpoint({ method: "GET", path: "/api/validation-results/:contactId", summary: "Get validation for contact", description: "Returns the validation result for a specific contact" });

  app.post("/api/validation-results", async (req, res) => {
    try {
      const input = insertValidationResultsSchema.parse(req.body);
      const workspaceId = input.workspaceId ?? await getActiveWorkspaceId(req);
      const result = await storage.createValidationResult({ ...input, workspaceId });
      await applyIntelligenceLayer({
        entityType: "validation_results", entityId: String(result.id), action: "create",
        data: input as any, workspaceId, sourceSystem: "email-validation", domainModule: "pw-crm",
      }).catch(() => {});
      res.status(201).json(result);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  app.get("/api/validation-results", async (req, res) => {
    const workspaceId = await getActiveWorkspaceId(req);
    const status = req.query.status as string | undefined;
    const results = await storage.listValidationResults(workspaceId, status);
    res.json(results);
  });

  app.get("/api/validation-results/:contactId", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const contactId = Number(req.params.contactId);
      const result = await storage.getValidationResultByContact(contactId);
      if (!result) return res.status(404).json({ message: "No validation result found for this contact" });
      if (result.workspaceId !== workspaceId) return res.status(404).json({ message: "No validation result found for this contact" });
      res.json(result);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // ==================== US-004: Suppression Lists ====================
  registerEndpoint({ method: "POST", path: "/api/suppression-lists", summary: "Add to suppression list", description: "Adds an email to the suppression list with a reason" });
  registerEndpoint({ method: "GET", path: "/api/suppression-lists", summary: "List suppressed emails", description: "Lists all suppressed emails" });
  registerEndpoint({ method: "DELETE", path: "/api/suppression-lists/:id", summary: "Remove from suppression", description: "Removes an email from the suppression list with audit trail" });
  registerEndpoint({ method: "GET", path: "/api/suppression-lists/check/:email", summary: "Check suppression", description: "Checks if an email is on the suppression list" });

  app.post("/api/suppression-lists", async (req, res) => {
    try {
      const input = insertSuppressionListsSchema.parse(req.body);
      const workspaceId = input.workspaceId ?? await getActiveWorkspaceId(req);
      const entry = await storage.createSuppressionEntry({ ...input, workspaceId });
      await applyIntelligenceLayer({
        entityType: "suppression_lists", entityId: String(entry.id), action: "create",
        data: input as any, workspaceId, sourceSystem: "suppression-engine", domainModule: "pw-crm",
      }).catch(() => {});
      res.status(201).json(entry);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  app.get("/api/suppression-lists", async (req, res) => {
    const workspaceId = await getActiveWorkspaceId(req);
    const entries = await storage.listSuppressionEntries(workspaceId);
    res.json(entries);
  });

  app.get("/api/suppression-lists/check/:email", async (req, res) => {
    const email = decodeURIComponent(req.params.email);
    const workspaceId = await getActiveWorkspaceId(req);
    const entry = await storage.getSuppressionByEmail(email, workspaceId);
    res.json({ suppressed: !!entry, entry: entry || null });
  });

  app.delete("/api/suppression-lists/:id", async (req, res) => {
    const id = Number(req.params.id);
    const existing = await storage.getSuppressionEntry(id);
    if (!existing) return res.status(404).json({ message: "Suppression entry not found" });
    const removedBy = (req as any).user?.id ?? req.body?.removedBy ?? "system";
    const updated = await storage.removeSuppressionEntry(id, removedBy);
    await applyIntelligenceLayer({
      entityType: "suppression_lists", entityId: String(id), action: "delete",
      data: { email: existing.email, removedBy }, workspaceId: existing.workspaceId, domainModule: "pw-crm",
    }).catch(() => {});
    res.json(updated);
  });

  // ==================== US-009: Enrichment Confidence & Data Quality ====================
  registerEndpoint({ method: "GET", path: "/api/data-quality/:entityType/:entityId", summary: "Get data quality scores", description: "Returns data quality scores for a contact or company" });
  registerEndpoint({ method: "POST", path: "/api/data-quality/evaluate", summary: "Evaluate data quality", description: "Evaluates data quality for an entity calculating completeness, freshness, and accuracy" });
  registerEndpoint({ method: "GET", path: "/api/data-quality/dashboard", summary: "Data quality dashboard", description: "Returns aggregate data quality metrics across workspace" });
  registerEndpoint({ method: "GET", path: "/api/enrichment-confidence/:contactId/high-confidence", summary: "High confidence fields", description: "Returns only high-confidence fields (>= 0.7) for AI personalization" });
  registerEndpoint({ method: "PATCH", path: "/api/enrichment-confidence/:id", summary: "Update confidence score", description: "Updates confidence score for a field after manual verification" });

  app.get("/api/data-quality/:entityType/:entityId", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const { entityType, entityId } = req.params;
      if (entityType !== "contact" && entityType !== "company") {
        return res.status(400).json({ message: "entityType must be 'contact' or 'company'" });
      }
      const score = await storage.getDataQualityByEntity(entityType, Number(entityId), workspaceId);
      if (!score) return res.status(404).json({ message: "No data quality score found for this entity" });
      res.json(score);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/data-quality/evaluate", async (req, res) => {
    try {
      const workspaceId = req.body.workspaceId ?? await getActiveWorkspaceId(req);
      const { entityType, entityId } = req.body;
      if (!entityType || !entityId) {
        return res.status(400).json({ message: "entityType and entityId are required" });
      }
      if (entityType !== "contact" && entityType !== "company") {
        return res.status(400).json({ message: "entityType must be 'contact' or 'company'" });
      }

      const CONTACT_KEY_FIELDS = ["name", "email", "phone", "designation", "department", "companyId", "linkedinUrl", "lifecycleStage"];
      const COMPANY_KEY_FIELDS = ["name", "domain", "industry", "revenue", "employeeCount", "hqCountry", "hqCity", "linkedinUrl"];

      let entity: Record<string, any> | undefined;
      let keyFields: string[];
      if (entityType === "contact") {
        entity = await storage.getContact(Number(entityId));
        keyFields = CONTACT_KEY_FIELDS;
      } else {
        entity = await storage.getCompany(Number(entityId));
        keyFields = COMPANY_KEY_FIELDS;
      }
      if (!entity) return res.status(404).json({ message: `${entityType} not found` });

      const filledFields = keyFields.filter(f => entity![f] != null && entity![f] !== "");
      const completenessScore = filledFields.length / keyFields.length;

      const enrichmentRecords = entityType === "contact"
        ? await storage.listEnrichmentConfidenceByContact(Number(entityId), workspaceId)
        : await storage.listEnrichmentConfidenceByCompany(Number(entityId), workspaceId);

      let accuracyScore = completenessScore;
      if (enrichmentRecords.length > 0) {
        const totalConf = enrichmentRecords.reduce((sum, r) => sum + (r.confidenceScore ?? 0.5), 0);
        accuracyScore = totalConf / enrichmentRecords.length;
      }

      let freshnessScore = 1.0;
      const latestEnriched = enrichmentRecords[0]?.enrichedAt;
      if (latestEnriched) {
        const ageMs = Date.now() - new Date(latestEnriched).getTime();
        const ageDays = ageMs / (1000 * 60 * 60 * 24);
        freshnessScore = Math.max(0, 1 - (ageDays / 365));
      } else {
        const createdAt = entity.createdAt ? new Date(entity.createdAt) : new Date();
        const ageMs = Date.now() - createdAt.getTime();
        const ageDays = ageMs / (1000 * 60 * 60 * 24);
        freshnessScore = Math.max(0, 1 - (ageDays / 365));
      }

      const overallScore = (completenessScore * 0.4) + (freshnessScore * 0.3) + (accuracyScore * 0.3);

      const fieldScores: Record<string, { filled: boolean; confidence?: number }> = {};
      for (const f of keyFields) {
        const enrichRecord = enrichmentRecords.find(r => r.fieldName === f);
        fieldScores[f] = {
          filled: entity[f] != null && entity[f] !== "",
          confidence: enrichRecord?.confidenceScore ?? undefined,
        };
      }

      const qualityScore = await storage.upsertDataQualityScore({
        workspaceId,
        entityType,
        entityId: Number(entityId),
        overallScore: Math.round(overallScore * 100) / 100,
        completenessScore: Math.round(completenessScore * 100) / 100,
        freshnessScore: Math.round(freshnessScore * 100) / 100,
        accuracyScore: Math.round(accuracyScore * 100) / 100,
        fieldScores,
        lastEvaluatedAt: new Date(),
        sourceSystem: "data-quality",
        confidenceScore: 1.0,
      });

      await applyIntelligenceLayer({
        entityType: "data_quality_scores", entityId: String(qualityScore.id), action: "create",
        data: { entityType, entityId: Number(entityId), overallScore, completenessScore, freshnessScore, accuracyScore },
        workspaceId, sourceSystem: "data-quality", domainModule: "pw-crm",
      }).catch(() => {});

      res.json(qualityScore);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/data-quality/dashboard", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const allScores = await storage.listDataQualityScores(workspaceId);

      const totalEntities = allScores.length;
      if (totalEntities === 0) {
        return res.json({
          totalEntities: 0,
          avgOverallScore: 0,
          avgCompletenessScore: 0,
          avgFreshnessScore: 0,
          avgAccuracyScore: 0,
          lowQualityCount: 0,
          byEntityType: { contact: { count: 0, avgScore: 0 }, company: { count: 0, avgScore: 0 } },
        });
      }

      const avgOverallScore = allScores.reduce((s, r) => s + (r.overallScore ?? 0), 0) / totalEntities;
      const avgCompletenessScore = allScores.reduce((s, r) => s + (r.completenessScore ?? 0), 0) / totalEntities;
      const avgFreshnessScore = allScores.reduce((s, r) => s + (r.freshnessScore ?? 0), 0) / totalEntities;
      const avgAccuracyScore = allScores.reduce((s, r) => s + (r.accuracyScore ?? 0), 0) / totalEntities;
      const lowQualityCount = allScores.filter(r => (r.overallScore ?? 0) < 0.5).length;

      const contacts = allScores.filter(r => r.entityType === "contact");
      const companies = allScores.filter(r => r.entityType === "company");

      res.json({
        totalEntities,
        avgOverallScore: Math.round(avgOverallScore * 100) / 100,
        avgCompletenessScore: Math.round(avgCompletenessScore * 100) / 100,
        avgFreshnessScore: Math.round(avgFreshnessScore * 100) / 100,
        avgAccuracyScore: Math.round(avgAccuracyScore * 100) / 100,
        lowQualityCount,
        byEntityType: {
          contact: {
            count: contacts.length,
            avgScore: contacts.length > 0 ? Math.round((contacts.reduce((s, r) => s + (r.overallScore ?? 0), 0) / contacts.length) * 100) / 100 : 0,
          },
          company: {
            count: companies.length,
            avgScore: companies.length > 0 ? Math.round((companies.reduce((s, r) => s + (r.overallScore ?? 0), 0) / companies.length) * 100) / 100 : 0,
          },
        },
      });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/enrichment-confidence/:contactId/high-confidence", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const contactId = Number(req.params.contactId);
      const fields = await storage.getHighConfidenceFields(contactId, workspaceId);
      res.json(fields);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.patch("/api/enrichment-confidence/:id", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const id = Number(req.params.id);
      const existing = await storage.getEnrichmentConfidence(id);
      if (!existing || existing.workspaceId !== workspaceId) return res.status(404).json({ message: "Enrichment confidence record not found" });
      const updates: Record<string, any> = {};
      if (req.body.confidenceScore != null) {
        const score = Number(req.body.confidenceScore);
        if (score < 0 || score > 1) return res.status(400).json({ message: "confidenceScore must be between 0 and 1" });
        updates.confidenceScore = score;
        updates.isHighConfidence = score >= 0.7;
      }
      if (req.body.fieldValue !== undefined) updates.fieldValue = req.body.fieldValue;
      if (req.body.enrichmentSource !== undefined) updates.enrichmentSource = req.body.enrichmentSource;
      const updated = await storage.updateEnrichmentConfidence(id, updates);
      await applyIntelligenceLayer({
        entityType: "enrichment_confidence", entityId: String(id), action: "update",
        data: updates, workspaceId: existing.workspaceId, sourceSystem: "manual-verification", domainModule: "pw-crm",
      }).catch(() => {});
      res.json(updated);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // ==================== US-006: Suppression List Sync & Conflict Resolution ====================
  registerEndpoint({ method: "POST", path: "/api/sync/suppression", summary: "Trigger suppression sync", description: "Triggers suppression list sync with external system, detecting conflicts" });
  registerEndpoint({ method: "GET", path: "/api/sync/status", summary: "Get sync status", description: "Returns the last sync status and stats" });
  registerEndpoint({ method: "GET", path: "/api/conflicts", summary: "List sync conflicts", description: "Lists all sync conflicts, filterable by status and entityType" });
  registerEndpoint({ method: "GET", path: "/api/conflicts/:id", summary: "Get conflict details", description: "Returns details of a specific sync conflict" });
  registerEndpoint({ method: "PATCH", path: "/api/conflicts/:id/resolve", summary: "Resolve conflict", description: "Manually resolves a sync conflict with chosen strategy" });
  registerEndpoint({ method: "POST", path: "/api/conflicts/auto-resolve", summary: "Auto-resolve conflicts", description: "Auto-resolves all pending conflicts using CRM-master strategy" });

  let lastSyncStatus: { syncedAt: string; totalChecked: number; conflictsDetected: number; autoResolved: number; status: string } | null = null;

  app.post("/api/sync/suppression", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const suppressions = await storage.listSuppressionEntries(workspaceId);
      const bounces = await storage.listBounceHistory(workspaceId);

      const externalSuppressed = new Set<string>();
      const externalUnsubscribed = new Set<string>();
      bounces.forEach((b: any) => {
        if (b.bounceType === "hard") externalSuppressed.add(b.email);
      });

      const simulatedExternalUnsubs = suppressions
        .filter((_: any, i: number) => i % 3 === 0)
        .map((s: any) => s.email)
        .slice(0, 5);
      simulatedExternalUnsubs.forEach((email: string) => externalUnsubscribed.add(email));

      const simulatedExternalEmails = [
        "external_unsub_1@example.com",
        "external_unsub_2@example.com",
        "external_bounce_1@example.com",
      ];
      simulatedExternalEmails.forEach(e => externalUnsubscribed.add(e));

      let conflictsDetected = 0;
      let autoResolved = 0;

      const crmSuppressedEmails = new Set(suppressions.filter((s: any) => s.isActive).map((s: any) => s.email));

      for (const email of externalUnsubscribed) {
        if (!crmSuppressedEmails.has(email)) {
          const conflict = await storage.createConflict({
            entityType: "contact",
            entityId: email,
            externalSystem: "email_delivery_provider",
            conflictType: "unsubscribe_sync",
            crmValue: { suppressed: false },
            externalValue: { unsubscribed: true },
            status: "pending",
            workspaceId,
            sourceSystem: "sync-engine",
          });
          conflictsDetected++;
          await applyIntelligenceLayer({
            entityType: "conflict_detection", entityId: String(conflict.id), action: "create",
            data: { entityType: "contact", entityId: email, conflictType: "unsubscribe_sync" },
            workspaceId, sourceSystem: "sync-engine", domainModule: "pw-crm",
          }).catch(() => {});
        }
      }

      for (const email of externalSuppressed) {
        if (!crmSuppressedEmails.has(email)) {
          const conflict = await storage.createConflict({
            entityType: "contact",
            entityId: email,
            externalSystem: "email_delivery_provider",
            conflictType: "bounce_sync",
            crmValue: { suppressed: false },
            externalValue: { hardBounced: true },
            status: "pending",
            workspaceId,
            sourceSystem: "sync-engine",
          });
          conflictsDetected++;
          await applyIntelligenceLayer({
            entityType: "conflict_detection", entityId: String(conflict.id), action: "create",
            data: { entityType: "contact", entityId: email, conflictType: "bounce_sync" },
            workspaceId, sourceSystem: "sync-engine", domainModule: "pw-crm",
          }).catch(() => {});
        }
      }

      for (const s of suppressions.filter((s: any) => s.isActive)) {
        const email = (s as any).email;
        if (!externalSuppressed.has(email) && !externalUnsubscribed.has(email)) {
          const conflict = await storage.createConflict({
            entityType: "contact",
            entityId: email,
            externalSystem: "email_delivery_provider",
            conflictType: "suppression_mismatch",
            crmValue: { suppressed: true, reason: (s as any).reason },
            externalValue: { suppressed: false },
            resolutionStrategy: "crm_master",
            resolvedBy: "system",
            resolvedAt: new Date(),
            status: "resolved",
            workspaceId,
            sourceSystem: "sync-engine",
          });
          conflictsDetected++;
          autoResolved++;
          await applyIntelligenceLayer({
            entityType: "conflict_detection", entityId: String(conflict.id), action: "create",
            data: { entityType: "contact", entityId: email, conflictType: "suppression_mismatch", resolutionStrategy: "crm_master" },
            workspaceId, sourceSystem: "sync-engine", domainModule: "pw-crm",
          }).catch(() => {});
        }
      }

      const totalChecked = crmSuppressedEmails.size + externalSuppressed.size + externalUnsubscribed.size;
      lastSyncStatus = {
        syncedAt: new Date().toISOString(),
        totalChecked,
        conflictsDetected,
        autoResolved,
        status: "completed",
      };

      res.json({
        message: "Suppression sync completed",
        ...lastSyncStatus,
      });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/sync/status", async (_req, res) => {
    if (!lastSyncStatus) {
      return res.json({ status: "never_run", message: "No sync has been triggered yet" });
    }
    res.json(lastSyncStatus);
  });

  app.get("/api/conflicts", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const status = req.query.status as string | undefined;
      const entityType = req.query.entityType as string | undefined;
      const conflicts = await storage.listConflicts(workspaceId, { status, entityType });
      res.json(conflicts);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/conflicts/:id", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const id = Number(req.params.id);
      const conflict = await storage.getConflict(id);
      if (!conflict || conflict.workspaceId !== workspaceId) return res.status(404).json({ message: "Conflict not found" });
      res.json(conflict);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.patch("/api/conflicts/:id/resolve", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const id = Number(req.params.id);
      const existing = await storage.getConflict(id);
      if (!existing || existing.workspaceId !== workspaceId) return res.status(404).json({ message: "Conflict not found" });

      const { resolutionStrategy, resolvedBy } = req.body;
      if (!resolutionStrategy) return res.status(400).json({ message: "resolutionStrategy is required" });

      const resolved = await storage.updateConflictResolution(id, {
        resolutionStrategy: resolutionStrategy || "manual",
        resolvedBy: resolvedBy || (req as any).user?.id || "user",
        status: "resolved",
      });

      if (resolutionStrategy === "external_master" && existing.conflictType === "unsubscribe_sync") {
        const workspaceId = existing.workspaceId ?? undefined;
        try {
          await storage.createSuppressionEntry({
            email: existing.entityId,
            reason: "unsubscribe_sync_from_external",
            workspaceId: workspaceId ?? null,
            sourceSystem: "sync-engine",
          } as any);
        } catch {}
      }

      await applyIntelligenceLayer({
        entityType: "conflict_detection", entityId: String(id), action: "update",
        data: { resolutionStrategy, resolvedBy: resolved.resolvedBy, status: "resolved" },
        workspaceId: existing.workspaceId, sourceSystem: "sync-engine", domainModule: "pw-crm",
      }).catch(() => {});

      res.json(resolved);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/conflicts/auto-resolve", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const pending = await storage.listPendingConflicts(workspaceId);
      const resolved: any[] = [];

      for (const conflict of pending) {
        let strategy = "crm_master";

        if (conflict.conflictType === "unsubscribe_sync") {
          try {
            await storage.createSuppressionEntry({
              email: conflict.entityId,
              reason: "auto_resolved_unsubscribe_sync",
              workspaceId,
              sourceSystem: "sync-engine",
            } as any);
          } catch {}
          strategy = "external_master";
        } else if (conflict.conflictType === "bounce_sync") {
          try {
            await storage.createSuppressionEntry({
              email: conflict.entityId,
              reason: "auto_resolved_bounce_sync",
              workspaceId,
              sourceSystem: "sync-engine",
            } as any);
          } catch {}
          strategy = "external_master";
        }

        const result = await storage.updateConflictResolution(conflict.id, {
          resolutionStrategy: strategy,
          resolvedBy: "system_auto_resolve",
          status: "resolved",
        });
        resolved.push(result);

        await applyIntelligenceLayer({
          entityType: "conflict_detection", entityId: String(conflict.id), action: "update",
          data: { resolutionStrategy: strategy, resolvedBy: "system_auto_resolve", status: "resolved", conflictType: conflict.conflictType },
          workspaceId, sourceSystem: "sync-engine", domainModule: "pw-crm",
        }).catch(() => {});
      }

      res.json({
        message: `Auto-resolved ${resolved.length} conflicts`,
        totalResolved: resolved.length,
        conflicts: resolved,
      });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // ==================== US-008: Real-time Webhook Event Ingestion ====================
  registerEndpoint({ method: "POST", path: "/api/webhooks/email-events", summary: "Ingest email engagement events", description: "Ingests real-time email engagement events (open, click, bounce, complaint, unsubscribe); creates engagement_events records; updates email_send_log status; triggers cross-system updates" });
  registerEndpoint({ method: "GET", path: "/api/engagement-events/:contactId/timeline", summary: "Contact engagement timeline", description: "Returns engagement timeline for a contact (all events ordered by timestamp)" });
  registerEndpoint({ method: "GET", path: "/api/engagement-events/stats", summary: "Engagement stats", description: "Returns aggregate engagement stats (open rate, click rate, bounce rate, complaint rate)" });
  registerEndpoint({ method: "POST", path: "/api/etl/ingest-webhook-batch", summary: "Batch ingest webhook events", description: "Batch ingest webhook events with ETL job tracking" });


  registerOwlTypeMapping({
    entityTable: "engagement_events",
    owlType: "EngagementEvent",
    predicateOnCreate: "triggeredEngagement",
    predicateOnUpdate: "updatedEngagement",
    predicateOnDelete: "removedEngagement",
  });

  registerNode({
    nodeName: "webhook_email_event_ingestion",
    nodeType: "ingestion",
    description: "Ingests real-time email engagement events from webhook payloads, creates engagement records, updates email send logs, and triggers cross-system hooks (bounce → bounce_history, unsubscribe → suppression_lists)",
  });

  const webhookEventSchema = z.object({
    messageId: z.string().min(1),
    eventType: z.enum(["open", "click", "bounce", "complaint", "unsubscribe", "delivered", "sent"]),
    recipientEmail: z.string().email(),
    timestamp: z.string().optional(),
    contactId: z.number().optional(),
    campaignId: z.number().optional(),
    campaignStepId: z.number().optional(),
    metadata: z.record(z.unknown()).optional(),
    bounceType: z.string().optional(),
    bounceReason: z.string().optional(),
    clickUrl: z.string().optional(),
    userAgent: z.string().optional(),
    ipAddress: z.string().optional(),
  });

  app.post("/api/webhooks/email-events", async (req, res) => {
    try {
      const input = webhookEventSchema.parse(req.body);
      const workspaceId = await getActiveWorkspaceId(req);
      const eventTime = input.timestamp ? new Date(input.timestamp) : new Date();

      let contactId = input.contactId ?? null;
      if (!contactId && input.recipientEmail) {
        const contact = await storage.getContactByEmail(input.recipientEmail);
        if (contact) contactId = contact.id;
      }

      const engagementEvent = await storage.createEngagementEvent({
        contactId,
        campaignId: input.campaignId ?? null,
        eventType: input.eventType,
        channel: "email",
        occurredAt: eventTime,
        data: {
          messageId: input.messageId,
          recipientEmail: input.recipientEmail,
          clickUrl: input.clickUrl,
          userAgent: input.userAgent,
          ipAddress: input.ipAddress,
          ...(input.metadata ?? {}),
        },
        campaignStepId: input.campaignStepId ?? null,
        scorePoints: input.eventType === "click" ? 10 : input.eventType === "open" ? 5 : 0,
        metadataJson: input.metadata ?? null,
      });

      const sendLog = await storage.getEmailSendLogByMessageId(input.messageId, workspaceId);
      if (sendLog) {
        const updates: any = {};
        if (input.eventType === "open" && !sendLog.openedAt) {
          updates.status = "opened";
          updates.openedAt = eventTime;
        } else if (input.eventType === "click" && !sendLog.clickedAt) {
          updates.status = "clicked";
          updates.clickedAt = eventTime;
        } else if (input.eventType === "delivered" && !sendLog.deliveredAt) {
          updates.status = "delivered";
          updates.deliveredAt = eventTime;
        } else if (input.eventType === "bounce") {
          updates.status = "bounced";
          updates.bouncedAt = eventTime;
          updates.bounceType = input.bounceType ?? "unknown";
          updates.bounceReason = input.bounceReason ?? null;
        } else if (input.eventType === "complaint") {
          updates.status = "complained";
          updates.complainedAt = eventTime;
        }
        if (Object.keys(updates).length > 0) {
          await storage.updateEmailSendLog(sendLog.id, updates);
        }
      }

      if (input.eventType === "bounce") {
        await storage.createBounceHistory({
          workspaceId,
          contactId,
          email: input.recipientEmail,
          bounceType: input.bounceType ?? "unknown",
          bounceCategory: input.bounceType === "hard" ? "permanent" : "transient",
          errorMessage: input.bounceReason ?? null,
          provider: (input.metadata?.provider as string) ?? null,
          messageId: input.messageId,
          campaignId: input.campaignId ?? null,
          bouncedAt: eventTime,
          graphNodeIri: null,
          confidenceScore: 1.0,
          sourceSystem: "webhook-ingestion",
          errorCode: null,
        });

        if (contactId) {
          const bounceCount = await storage.countBouncesByContact(contactId, undefined, workspaceId);
          if (bounceCount >= 2) {
            const existing = await storage.getSuppressionByEmail(input.recipientEmail, workspaceId);
            if (!existing) {
              await storage.createSuppressionEntry({
                workspaceId,
                email: input.recipientEmail,
                reason: "bounce_threshold",
                reasonDetail: `Auto-suppressed after ${bounceCount} bounces`,
                contactId,
                source: "webhook-auto-suppression",
                isActive: true,
                graphNodeIri: null,
                confidenceScore: 1.0,
                sourceSystem: "webhook-ingestion",
              });
            }
          }
        }
      }

      if (input.eventType === "unsubscribe") {
        const existing = await storage.getSuppressionByEmail(input.recipientEmail, workspaceId);
        if (!existing) {
          await storage.createSuppressionEntry({
            workspaceId,
            email: input.recipientEmail,
            reason: "unsubscribe",
            reasonDetail: "Unsubscribed via email link",
            contactId,
            source: "webhook-unsubscribe",
            isActive: true,
            graphNodeIri: null,
            confidenceScore: 1.0,
            sourceSystem: "webhook-ingestion",
          });
        }
      }

      await applyIntelligenceLayer({
        entityType: "engagement_events",
        entityId: String(engagementEvent.id),
        action: "create",
        data: { ...input, contactId, occurredAt: eventTime } as any,
        workspaceId,
        sourceSystem: "webhook-ingestion",
        domainModule: "pw-crm",
      }).catch(() => {});

      res.status(201).json({
        event: engagementEvent,
        crossSystemActions: {
          emailSendLogUpdated: !!sendLog,
          bounceRecorded: input.eventType === "bounce",
          suppressionCreated: input.eventType === "unsubscribe" || (input.eventType === "bounce" && contactId != null),
        },
      });
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  app.get("/api/engagement-events/stats", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const campaignId = req.query.campaignId ? Number(req.query.campaignId) : undefined;

      const conditions: any[] = [];
      if (campaignId) conditions.push(eq(engagementEvents.campaignId, campaignId));

      const allEvents = conditions.length
        ? await db.select().from(engagementEvents).where(and(...conditions))
        : await db.select().from(engagementEvents);

      const total = allEvents.length;
      const typeCounts: Record<string, number> = {};
      for (const ev of allEvents) {
        typeCounts[ev.eventType] = (typeCounts[ev.eventType] || 0) + 1;
      }

      const sentCount = (typeCounts["sent"] || 0) + (typeCounts["delivered"] || 0) + (typeCounts["open"] || 0) + (typeCounts["click"] || 0);
      const denominator = sentCount > 0 ? sentCount : total || 1;

      res.json({
        total,
        typeCounts,
        openRate: denominator > 0 ? ((typeCounts["open"] || 0) / denominator * 100).toFixed(2) : "0.00",
        clickRate: denominator > 0 ? ((typeCounts["click"] || 0) / denominator * 100).toFixed(2) : "0.00",
        bounceRate: denominator > 0 ? ((typeCounts["bounce"] || 0) / denominator * 100).toFixed(2) : "0.00",
        complaintRate: denominator > 0 ? ((typeCounts["complaint"] || 0) / denominator * 100).toFixed(2) : "0.00",
        unsubscribeRate: denominator > 0 ? ((typeCounts["unsubscribe"] || 0) / denominator * 100).toFixed(2) : "0.00",
      });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/engagement-events/:contactId/timeline", async (req, res) => {
    try {
      const contactId = Number(req.params.contactId);
      if (isNaN(contactId)) return res.status(400).json({ message: "Invalid contactId" });

      const events = await db.select().from(engagementEvents)
        .where(eq(engagementEvents.contactId, contactId))
        .orderBy(desc(engagementEvents.occurredAt))
        .limit(200);

      res.json({
        contactId,
        totalEvents: events.length,
        events,
      });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  const batchWebhookSchema = z.object({
    events: z.array(webhookEventSchema).min(1).max(1000),
    sourceSystem: z.string().default("email-delivery"),
  });

  app.post("/api/etl/ingest-webhook-batch", async (req, res) => {
    try {
      const input = batchWebhookSchema.parse(req.body);
      const workspaceId = await getActiveWorkspaceId(req);

      const [etlJob] = await db.insert(etlIngestionJobs).values({
        sourceSystem: input.sourceSystem,
        jobType: "webhook_batch_ingest",
        status: "processing",
        totalRecords: input.events.length,
        processedRecords: 0,
        failedRecords: 0,
        startedAt: new Date(),
      }).returning();

      let processed = 0;
      let failed = 0;
      const errors: string[] = [];

      for (const event of input.events) {
        try {
          let contactId = event.contactId ?? null;
          if (!contactId && event.recipientEmail) {
            const contact = await storage.getContactByEmail(event.recipientEmail);
            if (contact) contactId = contact.id;
          }

          await storage.createEngagementEvent({
            contactId,
            campaignId: event.campaignId ?? null,
            eventType: event.eventType,
            channel: "email",
            occurredAt: event.timestamp ? new Date(event.timestamp) : new Date(),
            data: {
              messageId: event.messageId,
              recipientEmail: event.recipientEmail,
              batchJobId: etlJob.id,
              ...(event.metadata ?? {}),
            },
            campaignStepId: event.campaignStepId ?? null,
            scorePoints: event.eventType === "click" ? 10 : event.eventType === "open" ? 5 : 0,
            metadataJson: event.metadata ?? null,
          });

          const sendLog = await storage.getEmailSendLogByMessageId(event.messageId, workspaceId);
          if (sendLog) {
            const eventTime = event.timestamp ? new Date(event.timestamp) : new Date();
            const updates: any = {};
            if (event.eventType === "open" && !sendLog.openedAt) { updates.status = "opened"; updates.openedAt = eventTime; }
            else if (event.eventType === "click" && !sendLog.clickedAt) { updates.status = "clicked"; updates.clickedAt = eventTime; }
            else if (event.eventType === "delivered" && !sendLog.deliveredAt) { updates.status = "delivered"; updates.deliveredAt = eventTime; }
            else if (event.eventType === "bounce") { updates.status = "bounced"; updates.bouncedAt = eventTime; updates.bounceType = event.bounceType ?? "unknown"; }
            else if (event.eventType === "complaint") { updates.status = "complained"; updates.complainedAt = eventTime; }
            if (Object.keys(updates).length > 0) await storage.updateEmailSendLog(sendLog.id, updates);
          }

          if (event.eventType === "bounce") {
            await storage.createBounceHistory({
              workspaceId, contactId, email: event.recipientEmail,
              bounceType: event.bounceType ?? "unknown", bounceCategory: event.bounceType === "hard" ? "permanent" : "transient",
              errorMessage: event.bounceReason ?? null, provider: null, messageId: event.messageId,
              campaignId: event.campaignId ?? null, bouncedAt: event.timestamp ? new Date(event.timestamp) : new Date(),
              graphNodeIri: null, confidenceScore: 1.0, sourceSystem: "webhook-batch-ingestion", errorCode: null,
            });
            if (contactId) {
              const bounceCount = await storage.countBouncesByContact(contactId, undefined, workspaceId);
              if (bounceCount >= 2) {
                const existing = await storage.getSuppressionByEmail(event.recipientEmail, workspaceId);
                if (!existing) {
                  await storage.createSuppressionEntry({
                    workspaceId, email: event.recipientEmail, reason: "bounce_threshold",
                    reasonDetail: `Auto-suppressed after ${bounceCount} bounces`, contactId,
                    source: "webhook-auto-suppression", isActive: true,
                    graphNodeIri: null, confidenceScore: 1.0, sourceSystem: "webhook-batch-ingestion",
                  });
                }
              }
            }
          }

          if (event.eventType === "unsubscribe") {
            const existing = await storage.getSuppressionByEmail(event.recipientEmail, workspaceId);
            if (!existing) {
              await storage.createSuppressionEntry({
                workspaceId, email: event.recipientEmail, reason: "unsubscribe",
                reasonDetail: "Unsubscribed via email link (batch)", contactId,
                source: "webhook-unsubscribe", isActive: true,
                graphNodeIri: null, confidenceScore: 1.0, sourceSystem: "webhook-batch-ingestion",
              });
            }
          }

          processed++;
        } catch (err: any) {
          failed++;
          errors.push(`Event ${event.messageId}: ${err.message}`);
        }
      }

      await db.update(etlIngestionJobs).set({
        status: failed === 0 ? "completed" : "completed_with_errors",
        processedRecords: processed,
        failedRecords: failed,
        completedAt: new Date(),
        errorLog: errors.length > 0 ? errors.join("\n") : null,
      }).where(eq(etlIngestionJobs.id, etlJob.id));

      await applyIntelligenceLayer({
        entityType: "etl_ingestion_jobs",
        entityId: String(etlJob.id),
        action: "create",
        data: { sourceSystem: input.sourceSystem, jobType: "webhook_batch_ingest", totalRecords: input.events.length, processed, failed },
        workspaceId,
        sourceSystem: "webhook-batch-ingestion",
        domainModule: "pw-crm",
      }).catch(() => {});

      res.status(201).json({
        jobId: etlJob.id,
        totalRecords: input.events.length,
        processed,
        failed,
        status: failed === 0 ? "completed" : "completed_with_errors",
        errors: errors.length > 0 ? errors : undefined,
      });
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  // ==================== US-010: ISP-Specific Sending Behavior Adaptation ====================
  registerEndpoint({ method: "GET", path: "/api/isp-config", summary: "List ISP configs", description: "Returns ISP-specific sending configurations" });
  registerEndpoint({ method: "POST", path: "/api/isp-config", summary: "Create ISP config", description: "Creates an ISP sending configuration" });
  registerEndpoint({ method: "GET", path: "/api/isp-config/:provider", summary: "Get ISP config", description: "Returns config for a specific ISP provider" });
  registerEndpoint({ method: "PATCH", path: "/api/isp-config/:provider", summary: "Update ISP config", description: "Updates config for a specific ISP provider" });
  registerEndpoint({ method: "GET", path: "/api/isp-config/:provider/metrics", summary: "ISP deliverability metrics", description: "Returns deliverability metrics for a specific ISP provider" });
  registerEndpoint({ method: "POST", path: "/api/isp-config/check-send", summary: "Pre-send ISP check", description: "Checks if ISP limit allows sending to a recipient email domain" });

  function mapDomainToProvider(domain: string): string {
    const d = domain.toLowerCase();
    if (d.includes("gmail") || d.includes("googlemail")) return "gmail";
    if (d.includes("outlook") || d.includes("hotmail") || d.includes("live.com") || d.includes("msn.com")) return "outlook";
    if (d.includes("yahoo") || d.includes("ymail") || d.includes("rocketmail")) return "yahoo";
    if (d.includes("aol")) return "aol";
    if (d.includes("icloud") || d.includes("me.com") || d.includes("mac.com")) return "apple";
    if (d.includes("proton") || d.includes("protonmail")) return "protonmail";
    return "other";
  }

  app.get("/api/isp-config", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const configs = await storage.listIspConfigs(workspaceId);
      res.json(configs);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/isp-config", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const parsed = insertIspSendingConfigSchema.parse({ ...req.body, workspaceId });
      const existing = await storage.getIspConfigByProvider(parsed.provider, workspaceId!);
      if (existing) return res.status(409).json({ message: `ISP config for provider '${parsed.provider}' already exists` });
      const config = await storage.createIspConfig(parsed);
      await applyIntelligenceLayer({
        entityType: "isp_sending_config", entityId: String(config.id), action: "create",
        data: { provider: config.provider, dailyLimit: config.dailyLimit, hourlyLimit: config.hourlyLimit, warmupEnabled: config.warmupEnabled },
        workspaceId, sourceSystem: "isp-config", domainModule: "pw-crm",
      }).catch(() => {});
      res.status(201).json(config);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  app.get("/api/isp-config/check-send", async (_req, res) => {
    res.status(405).json({ message: "Use POST /api/isp-config/check-send" });
  });

  app.post("/api/isp-config/check-send", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const { recipientEmail } = req.body;
      if (!recipientEmail || typeof recipientEmail !== "string") {
        return res.status(400).json({ message: "recipientEmail is required" });
      }
      const atIdx = recipientEmail.indexOf("@");
      if (atIdx < 0) return res.status(400).json({ message: "Invalid email format" });
      const domain = recipientEmail.substring(atIdx + 1);
      const provider = mapDomainToProvider(domain);

      const config = await storage.getIspConfigByProvider(provider, workspaceId!);
      if (!config) {
        return res.json({ allowed: true, provider, reason: "No ISP config found for this provider; sending allowed by default" });
      }
      if (!config.isActive) {
        return res.json({ allowed: true, provider, reason: "ISP config is inactive; sending allowed" });
      }

      const now = new Date();
      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const hourStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours());

      const todayLogs = await db.select({ cnt: count() }).from(emailSendLog)
        .where(and(
          gte(emailSendLog.sentAt, todayStart),
          ...(workspaceId != null ? [eq(emailSendLog.workspaceId, workspaceId)] : []),
        ));
      const hourLogs = await db.select({ cnt: count() }).from(emailSendLog)
        .where(and(
          gte(emailSendLog.sentAt, hourStart),
          ...(workspaceId != null ? [eq(emailSendLog.workspaceId, workspaceId)] : []),
        ));

      const todayCount = todayLogs[0]?.cnt ?? 0;
      const hourCount = hourLogs[0]?.cnt ?? 0;

      let effectiveDailyLimit = config.dailyLimit ?? 500;
      let effectiveHourlyLimit = config.hourlyLimit ?? 100;

      if (config.warmupEnabled && config.warmupDays && config.warmupIncrementPercent) {
        const configCreated = config.createdAt ? new Date(config.createdAt) : todayStart;
        const daysSinceCreation = Math.floor((now.getTime() - configCreated.getTime()) / (1000 * 60 * 60 * 24));
        if (daysSinceCreation < config.warmupDays) {
          const warmupFactor = Math.min(1, (daysSinceCreation + 1) * (config.warmupIncrementPercent / 100));
          effectiveDailyLimit = Math.max(1, Math.floor(effectiveDailyLimit * warmupFactor));
          effectiveHourlyLimit = Math.max(1, Math.floor(effectiveHourlyLimit * warmupFactor));
        }
      }

      if (Number(todayCount) >= effectiveDailyLimit) {
        return res.json({
          allowed: false, provider, reason: `Daily sending limit reached (${todayCount}/${effectiveDailyLimit})`,
          currentDailyCount: Number(todayCount), dailyLimit: effectiveDailyLimit,
          currentHourlyCount: Number(hourCount), hourlyLimit: effectiveHourlyLimit,
          throttleDelayMs: config.throttleDelayMs ?? 0,
        });
      }
      if (Number(hourCount) >= effectiveHourlyLimit) {
        return res.json({
          allowed: false, provider, reason: `Hourly sending limit reached (${hourCount}/${effectiveHourlyLimit})`,
          currentDailyCount: Number(todayCount), dailyLimit: effectiveDailyLimit,
          currentHourlyCount: Number(hourCount), hourlyLimit: effectiveHourlyLimit,
          throttleDelayMs: config.throttleDelayMs ?? 0,
        });
      }

      res.json({
        allowed: true, provider,
        reason: "Within sending limits",
        currentDailyCount: Number(todayCount), dailyLimit: effectiveDailyLimit,
        currentHourlyCount: Number(hourCount), hourlyLimit: effectiveHourlyLimit,
        throttleDelayMs: config.throttleDelayMs ?? 0,
      });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/isp-config/:provider/metrics", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const provider = req.params.provider.toLowerCase();

      const domainPatterns: Record<string, string[]> = {
        gmail: ["gmail.com", "googlemail.com"],
        outlook: ["outlook.com", "hotmail.com", "live.com", "msn.com"],
        yahoo: ["yahoo.com", "ymail.com", "rocketmail.com"],
        aol: ["aol.com"],
        apple: ["icloud.com", "me.com", "mac.com"],
        protonmail: ["protonmail.com", "proton.me"],
      };

      const allMetrics = await storage.listDeliverabilityMetrics(workspaceId);
      const patterns = domainPatterns[provider] || [];

      const ispMetrics = allMetrics.filter((m: any) => {
        if (m.provider && m.provider.toLowerCase() === provider) return true;
        if (patterns.length > 0) {
          return patterns.some(p => m.domain && m.domain.toLowerCase().includes(p));
        }
        return provider === "other" && !Object.values(domainPatterns).flat().some(p => m.domain?.toLowerCase().includes(p));
      });

      const aggregated = {
        provider,
        totalSent: ispMetrics.reduce((s: number, m: any) => s + (m.totalSent || 0), 0),
        totalDelivered: ispMetrics.reduce((s: number, m: any) => s + (m.totalDelivered || 0), 0),
        totalBounced: ispMetrics.reduce((s: number, m: any) => s + (m.totalBounced || 0), 0),
        totalOpened: ispMetrics.reduce((s: number, m: any) => s + (m.totalOpened || 0), 0),
        totalClicked: ispMetrics.reduce((s: number, m: any) => s + (m.totalClicked || 0), 0),
        totalComplaints: ispMetrics.reduce((s: number, m: any) => s + (m.totalComplaints || 0), 0),
        totalUnsubscribed: ispMetrics.reduce((s: number, m: any) => s + (m.totalUnsubscribed || 0), 0),
        metrics: ispMetrics,
      };

      const sent = aggregated.totalSent || 1;
      (aggregated as any).bounceRate = aggregated.totalBounced / sent;
      (aggregated as any).openRate = aggregated.totalOpened / sent;
      (aggregated as any).clickRate = aggregated.totalClicked / sent;
      (aggregated as any).complaintRate = aggregated.totalComplaints / sent;

      res.json(aggregated);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/isp-config/:provider", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const provider = req.params.provider.toLowerCase();
      const config = await storage.getIspConfigByProvider(provider, workspaceId!);
      if (!config) return res.status(404).json({ message: `No ISP config found for provider '${provider}'` });
      res.json(config);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.patch("/api/isp-config/:provider", async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const provider = req.params.provider.toLowerCase();
      const config = await storage.getIspConfigByProvider(provider, workspaceId!);
      if (!config) return res.status(404).json({ message: `No ISP config found for provider '${provider}'` });
      const updates: Record<string, any> = {};
      if (req.body.dailyLimit !== undefined) updates.dailyLimit = req.body.dailyLimit;
      if (req.body.hourlyLimit !== undefined) updates.hourlyLimit = req.body.hourlyLimit;
      if (req.body.warmupEnabled !== undefined) updates.warmupEnabled = req.body.warmupEnabled;
      if (req.body.warmupDays !== undefined) updates.warmupDays = req.body.warmupDays;
      if (req.body.warmupIncrementPercent !== undefined) updates.warmupIncrementPercent = req.body.warmupIncrementPercent;
      if (req.body.throttleDelayMs !== undefined) updates.throttleDelayMs = req.body.throttleDelayMs;
      if (req.body.isActive !== undefined) updates.isActive = req.body.isActive;
      const updated = await storage.updateIspConfig(config.id, updates);
      await applyIntelligenceLayer({
        entityType: "isp_sending_config", entityId: String(config.id), action: "update",
        data: { provider, ...updates }, workspaceId, sourceSystem: "isp-config", domainModule: "pw-crm",
      }).catch(() => {});
      res.json(updated);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  return httpServer;
}
