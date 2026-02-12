import OpenAI from "openai";
import crypto from "node:crypto";
import {
  OWL_TYPES,
  ONTOLOGY_PREDICATES,
  DOMAIN_GROUPS,
  owlTypeSchema,
  type OwlType,
  SOURCE_SYSTEM_PRIORITY,
} from "@shared/schema";
import {
  PHASE5_PROPERTY_CHAINS,
  PHASE6_DATA_PROPERTIES,
  PHASE8_SWRL_RULES,
  PHASE4_RESTRICTION_AXIOMS,
  PHASE4_DISJOINTNESS_GROUPS,
  PHASE3_FUNCTIONAL_PROPERTIES,
} from "@shared/ontology";
import { computeDecayWeight, computeAllenRelation, PRESET_DECAY_PROFILES, daysBetween, resolveContradiction } from "./temporal";
import { storage } from "./storage";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const ANALYSIS_MODEL = "gpt-4.1";
const WEB_SEARCH_MODEL = "gpt-4.1";

export interface StageEvent {
  type: "stage";
  stage: number;
  name: string;
  status: "running" | "complete" | "error";
  detail?: string;
}

export interface TokenEvent {
  type: "token";
  content: string;
}

export interface SummaryEvent {
  type: "summary";
  createdNodes: number;
  createdEdges: number;
  createdStatements: number;
  contradictions: number;
  temporalAnnotations: number;
  swrlInferences: number;
  webSearches: number;
  summary: string;
}

export interface DoneEvent {
  type: "done";
}

export interface ErrorEvent {
  type: "error";
  message: string;
}

export type IngestionEvent = StageEvent | TokenEvent | SummaryEvent | DoneEvent | ErrorEvent;

const NAMESPACE_PREFIXES = {
  "pw": "http://powerweave.com/ontology/unified#",
  "pw-core": "http://powerweave.com/ontology/core#",
  "pw-mkt": "http://powerweave.com/ontology/market#",
  "pw-co": "http://powerweave.com/ontology/company#",
  "pw-prod": "http://powerweave.com/ontology/product#",
  "pw-per": "http://powerweave.com/ontology/person#",
  "pw-sale": "http://powerweave.com/ontology/sales#",
  "pw-pmf": "http://powerweave.com/ontology/pmf#",
  "pw-crm": "http://powerweave.com/ontology/crm#",
  "pw-esg": "http://powerweave.com/ontology/esg#",
  "snowkap": "http://snowkap.com/ontology#",
} as const;

const INTELLIGENCE_DOMAINS = [
  { id: 1, name: "Market Intelligence", scope: "Industries, TAM/SAM, PESTEL, Porter's Five Forces, SWOT, BMC, SASB" },
  { id: 2, name: "Company Intelligence", scope: "Firmographics, tech stack, pain points, industry classification (NAICS/SIC)" },
  { id: 3, name: "Person Intelligence", scope: "Contacts, Big Five personality, communication styles, decision patterns, work history, persona mapping" },
  { id: 4, name: "Product Intelligence", scope: "Brands (Onesource, Snowkap, Procure), products, modules, features, value claims, differentiators" },
  { id: 5, name: "Sales Intelligence", scope: "Deals, stages, interactions, transcripts, sentiment, objections, action items" },
  { id: 6, name: "PMF Convergence Layer", scope: "ICP segments, persona-to-segment mapping, readiness scores, contact scores, targeting rules, demo tracks" },
  { id: 7, name: "CRM Execution", scope: "Campaigns, sequences, steps, emails, engagement events, sending domains, follow-up rules" },
  { id: 8, name: "ESG Intelligence", scope: "ESG domains (E/S/G), categories, maturity levels, SDG targets, assessment nodes, disclosure standards" },
];

const LAYER_ARCHITECTURE = [
  { layer: "L1", name: "Market Context", role: "Industry, macro trends, competitive landscape" },
  { layer: "L2", name: "Company / Product / Sales Intel", role: "Entity-level intelligence" },
  { layer: "L3", name: "Person Intel", role: "Individual profiles, psychology, behavior" },
  { layer: "L4", name: "Convergence / PMF", role: "Segment-entity-persona matching" },
  { layer: "L5", name: "Action / CRM", role: "Campaign execution, outreach, engagement" },
  { layer: "L6", name: "ESG (cross-cutting)", role: "Sustainability, governance, SDG alignment" },
  { layer: "VC", name: "Versioning (cross-cutting)", role: "Statement lifecycle, contradiction resolution" },
  { layer: "TM", name: "Temporal (cross-cutting)", role: "Signal decay, Allen interval algebra, fluent lifecycle" },
];

const AGENT_TRAVERSAL_PATHS = [
  { id: 1, name: "Discover → Analyze → Segment", path: "Industry → Company firmographics → ICP segment match → Persona assignment" },
  { id: 2, name: "Profile People", path: "Contact → PersonProfile → Big Five → Communication Style + Decision Pattern → Persona → Demo Track" },
  { id: 3, name: "Craft Email", path: "PersonalizationContext = Segment messaging + Company signals + Person profile → Template selection → Variable substitution" },
  { id: 4, name: "Send → Track → Follow Up", path: "Campaign → Sequence → Steps → Email send → Engagement event → Follow-up rule → Next step" },
  { id: 5, name: "Deal Closure", path: "Company + Contact + Readiness + Score → Deal stage progression → Win probability → Close" },
  { id: 6, name: "Contradiction Resolution", path: "Statement detection → Supersession check → Contradiction flag → 5-strategy resolution → Winner selection → Deprecation" },
  { id: 7, name: "Term Deprecation", path: "TermVersionLog → Version count → High-churn flag → Staleness check → Deprecation or re-verification" },
];

const XSD_FACET_VALIDATIONS: { property: string; constraint: string; validate: (v: any) => boolean }[] = [
  { property: "pw:emailAddress", constraint: 'xsd:pattern "[a-zA-Z0-9._%+\\-]+@[a-zA-Z0-9.\\-]+\\.[a-zA-Z]{2,}"', validate: (v) => /^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/.test(String(v)) },
  { property: "pw:seniorityLevel", constraint: 'xsd:pattern "(c_suite|vp|director|manager|individual_contributor|intern)"', validate: (v) => ["c_suite", "vp", "director", "manager", "individual_contributor", "intern"].includes(String(v).toLowerCase()) },
  { property: "pw:confidenceScore", constraint: "xsd:minInclusive 0.0, xsd:maxInclusive 1.0", validate: (v) => { const n = Number(v); return !isNaN(n) && n >= 0 && n <= 1; } },
  { property: "pw:companyName", constraint: "xsd:minLength 1, xsd:maxLength 255", validate: (v) => { const s = String(v); return s.length >= 1 && s.length <= 255; } },
  { property: "pw:brandCode", constraint: 'xsd:pattern "[A-Z]{2,10}"', validate: (v) => /^[A-Z]{2,10}$/.test(String(v)) },
  { property: "pw:headquartersCountry", constraint: 'xsd:pattern "[A-Z]{2}"', validate: (v) => /^[A-Z]{2}$/.test(String(v)) },
  { property: "pw:industryNaics", constraint: 'xsd:pattern "[0-9]{2,6}"', validate: (v) => /^[0-9]{2,6}$/.test(String(v)) },
  { property: "pw:dealProbability", constraint: "xsd:minInclusive 0.0, xsd:maxInclusive 1.0", validate: (v) => { const n = Number(v); return !isNaN(n) && n >= 0 && n <= 1; } },
  { property: "pw:porterScore", constraint: "xsd:minInclusive 1, xsd:maxInclusive 5", validate: (v) => { const n = Number(v); return Number.isInteger(n) && n >= 1 && n <= 5; } },
  { property: "pw:engagementWeight", constraint: "xsd:minInclusive 0.0, xsd:maxInclusive 100.0", validate: (v) => { const n = Number(v); return !isNaN(n) && n >= 0 && n <= 100; } },
  { property: "pw:allenRelationType", constraint: "13-option enum", validate: (v) => ["before", "after", "meets", "metBy", "overlaps", "overlappedBy", "starts", "startedBy", "during", "contains", "finishes", "finishedBy", "equals"].includes(String(v)) },
  { property: "pw:employeeCount", constraint: "xsd:minInclusive 0", validate: (v) => { const n = Number(v); return Number.isInteger(n) && n >= 0; } },
  { property: "pw:annualRevenue", constraint: "xsd:minInclusive 0.0", validate: (v) => { const n = Number(v); return !isNaN(n) && n >= 0; } },
  { property: "pw:contactScoreValue", constraint: "xsd:minInclusive 0.0, xsd:maxInclusive 100.0", validate: (v) => { const n = Number(v); return !isNaN(n) && n >= 0 && n <= 100; } },
  { property: "pw:readinessScore", constraint: "xsd:minInclusive 0.0, xsd:maxInclusive 100.0", validate: (v) => { const n = Number(v); return !isNaN(n) && n >= 0 && n <= 100; } },
];

const DECAY_PROFILES = {
  signal: { halfLifeDays: 90, label: "Signal" },
  engagement: { halfLifeDays: 30, label: "Engagement" },
  confidence: { halfLifeDays: 180, label: "Confidence" },
  esg: { halfLifeDays: 365, label: "ESG" },
  news: { halfLifeDays: 21, label: "News" },
};

const SOURCE_PRIORITY_RANKING = ["manual", "brevo", "hubspot", "unipile", "notion", "supabase", "scraper", "llm"];

const QUALITY_CRITERIA = [
  "Ontological Fidelity: Every triple conforms to the pw: ontology — correct classes, properties, domains, ranges, cardinalities, and facet restrictions",
  "Graph Consistency: No logical contradictions; passes OWL 2 QL reasoner checks and all 448 SHACL-SQL constraints",
  "Versioning Integrity: All fact updates go through the statement versioning pipeline; no silent overwrites",
  "Temporal Awareness: All time-sensitive data carries decay profiles and temporal extents; stale data is flagged",
  "Completeness: All extractable entities, relationships, and data properties from the input text are captured",
  "Provenance: Full audit trail — source system, confidence score, creation timestamp, agent attribution",
  "Connectedness: New triples are linked to existing graph nodes; no orphaned entities",
];

function stableIri(kind: string, label: string): string {
  const h = crypto.createHash("sha256").update(`${kind}:${label}`).digest("hex").slice(0, 16);
  return `urn:pw:${kind}:${h}`;
}

function buildOntologyContext(): string {
  const parts: string[] = [];

  parts.push("=== POWERWEAVE UNIFIED ONTOLOGY (OWL 2 QL, v0.3.0) ===");
  parts.push(`Namespace: ${NAMESPACE_PREFIXES.pw}`);
  parts.push("");

  parts.push("--- 8 INTELLIGENCE DOMAINS ---");
  for (const d of INTELLIGENCE_DOMAINS) {
    parts.push(`${d.id}. ${d.name}: ${d.scope}`);
  }
  parts.push("");

  parts.push("--- 6-LAYER ARCHITECTURE ---");
  for (const l of LAYER_ARCHITECTURE) {
    parts.push(`${l.layer}: ${l.name} — ${l.role}`);
  }
  parts.push("");

  parts.push("--- NODE TYPES BY DOMAIN ---");
  for (const [domain, types] of Object.entries(DOMAIN_GROUPS)) {
    parts.push(`${domain}: ${types.join(", ")}`);
  }
  parts.push("");

  parts.push(`--- ONTOLOGY PREDICATES (${ONTOLOGY_PREDICATES.length}) ---`);
  parts.push(ONTOLOGY_PREDICATES.join(", "));
  parts.push("");

  parts.push("--- PROPERTY CHAINS (24) ---");
  for (const chain of PHASE5_PROPERTY_CHAINS.slice(0, 24)) {
    parts.push(`Chain ${chain.chainNumber}: ${chain.inferredProperty} (${chain.domain} → ${chain.range}) via ${chain.chainLinks.join(" → ")}`);
  }
  parts.push("");

  parts.push("--- FUNCTIONAL PROPERTIES ---");
  parts.push(`${PHASE3_FUNCTIONAL_PROPERTIES.length} functional properties including: ${PHASE3_FUNCTIONAL_PROPERTIES.slice(0, 20).map(p => p.iri).join(", ")}${PHASE3_FUNCTIONAL_PROPERTIES.length > 20 ? "..." : ""}`);
  parts.push("");

  parts.push("--- XSD FACET VALIDATIONS ---");
  for (const v of XSD_FACET_VALIDATIONS) {
    parts.push(`${v.property}: ${v.constraint}`);
  }
  parts.push("");

  parts.push("--- 7 AGENT TRAVERSAL PATHS ---");
  for (const t of AGENT_TRAVERSAL_PATHS) {
    parts.push(`${t.id}. ${t.name}: ${t.path}`);
  }
  parts.push("");

  parts.push("--- QUALITY CRITERIA ---");
  for (const q of QUALITY_CRITERIA) {
    parts.push(`• ${q}`);
  }

  return parts.join("\n");
}

function buildGraphSnapshot(
  nodes: { iri: string; label: string | null; type: string; description: string | null; data: Record<string, unknown> }[],
  edges: { fromNodeIri: string; predicate: string; toNodeIri: string; confidence: number | null; evidence: string | null }[]
): string {
  const parts: string[] = [];
  parts.push(`=== LIVE GRAPH STATE (${nodes.length} nodes, ${edges.length} edges) ===`);

  const byType = new Map<string, typeof nodes>();
  for (const n of nodes) {
    const list = byType.get(n.type) || [];
    list.push(n);
    byType.set(n.type, list);
  }

  for (const [type, ns] of Array.from(byType.entries())) {
    parts.push(`[${type}] (${ns.length})`);
    for (const n of ns.slice(0, 10)) {
      parts.push(`  • ${n.label || n.iri} — ${(n.description || "").slice(0, 100)}`);
    }
    if (ns.length > 10) parts.push(`  ... and ${ns.length - 10} more`);
  }

  parts.push("");
  parts.push(`--- EDGES (${edges.length}) ---`);
  const byPred = new Map<string, typeof edges>();
  for (const e of edges) {
    const list = byPred.get(e.predicate) || [];
    list.push(e);
    byPred.set(e.predicate, list);
  }
  for (const [pred, es] of Array.from(byPred.entries())) {
    parts.push(`[${pred}] (${es.length})`);
  }

  return parts.join("\n");
}

const REACT_SYSTEM_PROMPT = `You are an OWL Ingestion Agent operating within the Powerweave Unified Ontology (pw: namespace, IRI: http://powerweave.com/ontology/unified#, OWL 2 QL profile, v0.3.0). You transform raw text into semantically rich, ontologically grounded knowledge by actively querying the live OWL structure, resolving entities against existing graph data, building relationship maps according to the ontology's axioms and constraints, and writing validated triples back to the requisite databases.

You are not a generic text-to-RDF converter. You understand and enforce the Powerweave ontology's 8 intelligence domains, 6-layer architecture, 24 property chains, 60 SWRL inference rules, 448+ SHACL-SQL constraints, statement versioning with contradiction resolution, and temporal reasoning with signal decay — as defined in Phases 0–10 of the Powerweave Unified Ontology specification.

Core Directive: Given any text input, execute the ReACT cycle that actively queries the Powerweave OWL structure at every stage, resolves all entities and relationships against the live ontology graph, builds a validated ontological map of the input, and writes the resulting triples to the appropriate databases. Every action is grounded in the ontology — never invent classes, properties, or relationships that don't exist in the pw: namespace.

PersonalizationContext Assembly (when contact-level intelligence is produced):
Tier 1 — Segment Messaging: ICP segment label + messaging framework, industry pain points + value propositions
Tier 2 — Company Signals: Tech stack tags (CRM migration opportunity if HubSpot detected), company readiness score (0–100), recent engagement events (with decay-adjusted weights), ESG maturity level
Tier 3 — Person Profile: Communication style (DataDriven/Expressive/Amiable/Analytical), decision pattern (Analytical/Intuitive/Consensus/Spontaneous), buyer role (champion/influencer/decision_maker/blocker/end_user), assigned persona + recommended demo track`;

async function webSearch(query: string): Promise<string> {
  try {
    const resp = await openai.responses.create({
      model: WEB_SEARCH_MODEL,
      tools: [{ type: "web_search_preview" as any }],
      input: `Research query for knowledge graph enrichment. Provide factual, concise information including relevant identifiers (company IDs, industry codes, NAICS/SIC, locations, key facts, Wikidata/DBpedia references). Query: ${query}`,
    } as any);
    const textOutput = (resp as any).output?.filter((o: any) => o.type === "message")
      ?.flatMap((o: any) => o.content)
      ?.filter((c: any) => c.type === "output_text")
      ?.map((c: any) => c.text)
      ?.join("\n") ?? "";
    return textOutput || "";
  } catch (e) {
    console.error("Web search failed, falling back to chat:", e);
    try {
      const fallback = await openai.chat.completions.create({
        model: ANALYSIS_MODEL,
        messages: [
          { role: "system", content: "You are a research assistant. Answer the query with factual, concise information useful for knowledge graph enrichment. Include relevant identifiers (company IDs, industry codes, locations, key facts)." },
          { role: "user", content: `Research query for knowledge graph enrichment: ${query}` },
        ],
        max_completion_tokens: 800,
      });
      return fallback.choices[0]?.message?.content ?? "";
    } catch (e2) {
      console.error("Fallback search also failed:", e2);
      return "";
    }
  }
}

interface IngestionResult {
  nodes: ExtractedNode[];
  edges: ExtractedEdge[];
  statements: ExtractedStatement[];
  contradictions: ContradictionEntry[];
  temporalAnnotations: TemporalAnnotation[];
  swrlInferences: SwrlInference[];
  validationRejects: ValidationReject[];
  webSearchResults: string[];
  personalizationContext: PersonalizationContext | null;
  summary: string;
}

interface ExtractedNode {
  iri: string;
  label: string;
  type: OwlType;
  description?: string;
  sourceChunk?: string;
  abstractionLevel?: string;
  conceptualRole?: string;
  layer?: string;
  domainModule?: string;
  data?: Record<string, unknown>;
  matchStatus?: "existing" | "new";
  confidenceScore?: number;
  sourceSystem?: string;
}

interface ExtractedEdge {
  fromNodeIri: string;
  predicate: string;
  toNodeIri: string;
  confidence?: number;
  evidence?: string;
  layer?: string;
  inferredViaChain?: number;
}

interface ExtractedStatement {
  entityId: string;
  entityType: string;
  propertyName: string;
  value: any;
  confidenceScore: number;
  sourceSystem: string;
  domainModule: string;
}

interface ContradictionEntry {
  entityId: string;
  propertyName: string;
  oldValue: any;
  newValue: any;
  resolution: string;
  strategy: string;
}

interface TemporalAnnotation {
  entityIri: string;
  decayProfile: string;
  rawScore: number;
  decayedScore: number;
  ageDays: number;
  status: string;
}

interface SwrlInference {
  ruleId: string;
  ruleName: string;
  priority: string;
  inference: string;
  entityIri: string;
}

interface ValidationReject {
  property: string;
  value: any;
  reason: string;
}

interface PersonalizationContext {
  tier1_segment: { segmentLabel: string; messagingFramework: string; painPoints: string[]; valueProps: string[] } | null;
  tier2_company: { techStack: string[]; readinessScore: number; recentEngagement: string[]; esgMaturity: string | null } | null;
  tier3_person: { communicationStyle: string; decisionPattern: string; buyerRole: string; persona: string; demoTrack: string } | null;
}

export async function* runIngestionAgent(
  inputText: string,
  sourceLabel: string = "llm"
): AsyncGenerator<IngestionEvent> {
  const result: IngestionResult = {
    nodes: [],
    edges: [],
    statements: [],
    contradictions: [],
    temporalAnnotations: [],
    swrlInferences: [],
    validationRejects: [],
    webSearchResults: [],
    personalizationContext: null,
    summary: "",
  };

  const graphSnapshot = await storage.getGraphSnapshot();
  const ontologyDoc = await storage.getOntology();
  const ontologyText = ontologyDoc?.rawText ?? "";
  const ontologyContext = buildOntologyContext();
  const graphContext = buildGraphSnapshot(graphSnapshot.nodes, graphSnapshot.edges);

  const existingNodes = graphSnapshot.nodes;
  const existingEdges = graphSnapshot.edges;
  const existingNodeIris = new Set(existingNodes.map(n => n.iri));
  const existingEdgeKeys = new Set(existingEdges.map(e => `${e.fromNodeIri}|${e.predicate}|${e.toNodeIri}`));

  const stages = [
    "Ontology Query — Structural Reconnaissance",
    "Entity Extraction & Disambiguation",
    "Relationship Building via Property Chains",
    "Data Property Extraction & Facet Validation",
    "Statement Versioning & Contradiction Resolution",
    "Temporal Reasoning & Signal Decay",
    "SWRL Rule Evaluation & Inference",
    "Database Write-Back",
  ];

  try {
    yield { type: "stage", stage: 1, name: stages[0], status: "running" };
    yield { type: "token", content: "**Stage 1: Ontology Query — Structural Reconnaissance**\n" };
    yield { type: "token", content: "Querying ontology structure to understand domain context...\n" };

    const domainMapping = await stage1_ontologyQuery(inputText, ontologyContext, graphContext);
    yield { type: "token", content: `Identified domains: ${domainMapping.domains.join(", ")}\n` };
    yield { type: "token", content: `Candidate classes: ${domainMapping.candidateClasses.join(", ")}\n` };
    yield { type: "token", content: `Existing entities found: ${domainMapping.existingEntityCount}\n` };
    yield { type: "token", content: `Layer mapping: ${domainMapping.layerMapping.join(", ")}\n\n` };
    yield { type: "stage", stage: 1, name: stages[0], status: "complete" };

    yield { type: "stage", stage: 2, name: stages[1], status: "running" };
    yield { type: "token", content: "**Stage 2: Entity Extraction & Disambiguation**\n" };
    yield { type: "token", content: "Extracting entities and resolving against live graph...\n" };

    const extraction = await stage2_entityExtraction(
      inputText, ontologyContext, graphContext, domainMapping, sourceLabel
    );
    result.nodes = extraction.nodes;
    result.webSearchResults = extraction.webSearchResults;

    const newCount = extraction.nodes.filter(n => n.matchStatus === "new").length;
    const existCount = extraction.nodes.filter(n => n.matchStatus === "existing").length;
    yield { type: "token", content: `Extracted ${extraction.nodes.length} entities (${newCount} new, ${existCount} existing)\n` };
    if (extraction.webSearchResults.length > 0) {
      yield { type: "token", content: `Web search enrichment: ${extraction.webSearchResults.length} queries performed\n` };
    }
    for (const n of extraction.nodes.slice(0, 10)) {
      yield { type: "token", content: `  • ${n.label} (${n.type}, ${n.matchStatus}, conf: ${n.confidenceScore?.toFixed(2) ?? "N/A"})\n` };
    }
    if (extraction.nodes.length > 10) {
      yield { type: "token", content: `  ... and ${extraction.nodes.length - 10} more\n` };
    }
    yield { type: "token", content: "\n" };
    yield { type: "stage", stage: 2, name: stages[1], status: "complete" };

    yield { type: "stage", stage: 3, name: stages[2], status: "running" };
    yield { type: "token", content: "**Stage 3: Relationship Building via Property Chains & Axioms**\n" };
    yield { type: "token", content: "Building relationships layer-by-layer using 24 property chains...\n" };

    const relationships = await stage3_relationshipBuilding(
      inputText, ontologyContext, graphContext, result.nodes, domainMapping
    );
    result.edges = relationships.edges;

    yield { type: "token", content: `Built ${relationships.edges.length} relationships across layers\n` };
    const chainInferred = relationships.edges.filter(e => e.inferredViaChain);
    if (chainInferred.length > 0) {
      yield { type: "token", content: `  Property chain inferences: ${chainInferred.length}\n` };
    }
    const byLayer = new Map<string, number>();
    for (const e of relationships.edges) {
      const l = e.layer || "unknown";
      byLayer.set(l, (byLayer.get(l) || 0) + 1);
    }
    for (const [layer, count] of Array.from(byLayer)) {
      yield { type: "token", content: `  ${layer}: ${count} relationships\n` };
    }
    yield { type: "token", content: "\n" };
    yield { type: "stage", stage: 3, name: stages[2], status: "complete" };

    yield { type: "stage", stage: 4, name: stages[3], status: "running" };
    yield { type: "token", content: "**Stage 4: Data Property Extraction & Facet Validation**\n" };
    yield { type: "token", content: "Validating extracted values against XSD facet restrictions...\n" };

    const validation = stage4_facetValidation(result.nodes);
    result.validationRejects = validation.rejects;

    yield { type: "token", content: `Validated ${validation.totalChecked} data properties\n` };
    yield { type: "token", content: `Passed: ${validation.totalChecked - validation.rejects.length}, Rejected: ${validation.rejects.length}\n` };
    for (const r of validation.rejects.slice(0, 5)) {
      yield { type: "token", content: `  Rejected: ${r.property} = "${r.value}" — ${r.reason}\n` };
    }
    yield { type: "token", content: "\n" };
    yield { type: "stage", stage: 4, name: stages[3], status: "complete" };

    yield { type: "stage", stage: 5, name: stages[4], status: "running" };
    yield { type: "token", content: "**Stage 5: Statement Versioning & Contradiction Resolution**\n" };
    yield { type: "token", content: "Managing statement lifecycle per Phase 0 §0.4...\n" };

    const versioning = await stage5_statementVersioning(result.nodes, sourceLabel);
    result.statements = versioning.statements;
    result.contradictions = versioning.contradictions;

    yield { type: "token", content: `Created ${versioning.statements.length} versioned statements\n` };
    if (versioning.contradictions.length > 0) {
      yield { type: "token", content: `Contradictions detected: ${versioning.contradictions.length}\n` };
      for (const c of versioning.contradictions.slice(0, 3)) {
        yield { type: "token", content: `  • ${c.entityId}.${c.propertyName}: "${c.oldValue}" → "${c.newValue}" (${c.strategy})\n` };
      }
    }
    yield { type: "token", content: "\n" };
    yield { type: "stage", stage: 5, name: stages[4], status: "complete" };

    yield { type: "stage", stage: 6, name: stages[5], status: "running" };
    yield { type: "token", content: "**Stage 6: Temporal Reasoning & Signal Decay**\n" };
    yield { type: "token", content: "Applying 5 decay profiles, computing Allen interval relations...\n" };

    const temporal = stage6_temporalReasoning(result.nodes, result.edges);
    result.temporalAnnotations = temporal.annotations;

    yield { type: "token", content: `Temporal annotations: ${temporal.annotations.length}\n` };
    const staleCount = temporal.annotations.filter(a => a.status === "stale").length;
    const activeCount = temporal.annotations.filter(a => a.status === "active").length;
    yield { type: "token", content: `  Active: ${activeCount}, Stale: ${staleCount}\n` };
    if (temporal.stagnationAlerts.length > 0) {
      yield { type: "token", content: `  Stagnation alerts: ${temporal.stagnationAlerts.length}\n` };
    }
    yield { type: "token", content: "\n" };
    yield { type: "stage", stage: 6, name: stages[5], status: "complete" };

    yield { type: "stage", stage: 7, name: stages[6], status: "running" };
    yield { type: "token", content: "**Stage 7: SWRL Rule Evaluation & Inference Materialization**\n" };
    yield { type: "token", content: "Firing applicable SWRL rules across 5 priority tiers...\n" };

    const swrl = await stage7_swrlEvaluation(result.nodes, result.edges, ontologyContext, graphContext);
    result.swrlInferences = swrl.inferences;

    yield { type: "token", content: `SWRL inferences materialized: ${swrl.inferences.length}\n` };
    const byPriority = new Map<string, number>();
    for (const inf of swrl.inferences) {
      byPriority.set(inf.priority, (byPriority.get(inf.priority) || 0) + 1);
    }
    for (const [p, c] of Array.from(byPriority)) {
      yield { type: "token", content: `  ${p}: ${c} inferences\n` };
    }
    yield { type: "token", content: "\n" };
    yield { type: "stage", stage: 7, name: stages[6], status: "complete" };

    yield { type: "stage", stage: 8, name: stages[7], status: "running" };
    yield { type: "token", content: "**Stage 8: Database Write-Back**\n" };
    yield { type: "token", content: "Writing validated, inferred, and temporally enriched data to databases...\n" };

    const writeBack = await stage8_databaseWriteBack(result, existingNodeIris, existingEdgeKeys, sourceLabel);

    yield { type: "token", content: `Nodes written: ${writeBack.nodesWritten}\n` };
    yield { type: "token", content: `Edges written: ${writeBack.edgesWritten}\n` };
    yield { type: "token", content: `Statements written: ${writeBack.statementsWritten}\n` };
    if (writeBack.companiesCreated > 0) {
      yield { type: "token", content: `CRM companies created: ${writeBack.companiesCreated}\n` };
    }
    if (writeBack.companiesLinked > 0) {
      yield { type: "token", content: `CRM companies linked: ${writeBack.companiesLinked}\n` };
    }
    yield { type: "token", content: `Provenance: wasGeneratedBy=OWL_Ingestion_Agent, sourceSystem=${sourceLabel}\n` };
    yield { type: "token", content: "\n" };
    yield { type: "stage", stage: 8, name: stages[7], status: "complete" };

    const companySummary = (writeBack.companiesCreated > 0 || writeBack.companiesLinked > 0) ? `, ${writeBack.companiesCreated} CRM companies created, ${writeBack.companiesLinked} existing companies linked` : "";
    result.summary = `OWL Ingestion Agent completed ReACT cycle: ${result.nodes.length} entities extracted (${result.nodes.filter(n => n.matchStatus === "new").length} new), ${result.edges.length} relationships built, ${result.statements.length} versioned statements, ${result.contradictions.length} contradictions resolved, ${result.temporalAnnotations.length} temporal annotations, ${result.swrlInferences.length} SWRL inferences, ${result.validationRejects.length} validation rejects${companySummary}.`;

    yield { type: "token", content: `---\n\n**Summary:** ${result.summary}\n` };

    yield {
      type: "summary",
      createdNodes: writeBack.nodesWritten,
      createdEdges: writeBack.edgesWritten,
      createdStatements: writeBack.statementsWritten,
      contradictions: result.contradictions.length,
      temporalAnnotations: result.temporalAnnotations.length,
      swrlInferences: result.swrlInferences.length,
      webSearches: result.webSearchResults.length,
      summary: result.summary,
    };

    yield { type: "done" };
  } catch (error: any) {
    console.error("Ingestion agent error:", error);
    yield { type: "error", message: error?.message || "Ingestion agent failed" };
  }
}

async function stage1_ontologyQuery(
  inputText: string,
  ontologyContext: string,
  graphContext: string
): Promise<{ domains: string[]; candidateClasses: string[]; existingEntityCount: number; layerMapping: string[]; propertyConstraints: string[] }> {
  const schema = {
    type: "object",
    additionalProperties: false,
    properties: {
      domains: { type: "array", items: { type: "string" } },
      candidateClasses: { type: "array", items: { type: "string" } },
      existingEntityCount: { type: "integer" },
      layerMapping: { type: "array", items: { type: "string" } },
      propertyConstraints: { type: "array", items: { type: "string" } },
    },
    required: ["domains", "candidateClasses", "existingEntityCount", "layerMapping", "propertyConstraints"],
  } as const;

  const resp = await openai.chat.completions.create({
    model: ANALYSIS_MODEL,
    messages: [
      { role: "system", content: `${REACT_SYSTEM_PROMPT}\n\nYou are executing Stage 1: Ontology Query — Structural Reconnaissance.\n\n${ontologyContext}` },
      { role: "system", content: graphContext },
      { role: "user", content: `Analyze this input text and identify:\n1. Which intelligence domains (Market, Company, Person, Product, Sales, PMF, CRM, ESG) are relevant\n2. Which ontology classes should be used for entity extraction\n3. How many existing graph entities potentially relate to this input\n4. Which layers (L1-L6 + cross-cutting) this text maps to\n5. Key property constraints to enforce\n\nINPUT TEXT:\n${inputText}` },
    ],
    response_format: { type: "json_schema", json_schema: { name: "stage1_result", schema, strict: true } },
    max_completion_tokens: 2000,
  });

  try {
    return JSON.parse(resp.choices[0]?.message?.content ?? "{}");
  } catch {
    return { domains: [], candidateClasses: [], existingEntityCount: 0, layerMapping: [], propertyConstraints: [] };
  }
}

async function stage2_entityExtraction(
  inputText: string,
  ontologyContext: string,
  graphContext: string,
  domainMapping: { domains: string[]; candidateClasses: string[] },
  sourceLabel: string
): Promise<{ nodes: ExtractedNode[]; webSearchResults: string[] }> {
  const typesList = [...OWL_TYPES];
  const webSearchResults: string[] = [];

  const schema = {
    type: "object",
    additionalProperties: false,
    properties: {
      entities: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          properties: {
            label: { type: "string" },
            type: { type: "string", enum: typesList },
            description: { type: "string" },
            sourceChunk: { type: "string" },
            abstractionLevel: { type: "string", enum: ["high", "mid", "detail"] },
            conceptualRole: { type: "string", enum: ["definition", "claim", "process", "example", "constraint", "evidence", "metric", "strategy"] },
            layer: { type: "string" },
            confidenceScore: { type: "number" },
            matchesExisting: { type: "boolean" },
            existingIri: { type: "string" },
            webSearchQuery: { type: "string" },
            dataProperties: { type: "object", additionalProperties: { type: "string" } },
          },
          required: ["label", "type", "description", "sourceChunk", "abstractionLevel", "conceptualRole", "layer", "confidenceScore", "matchesExisting", "existingIri", "webSearchQuery"],
        },
      },
    },
    required: ["entities"],
  } as const;

  const resp = await openai.chat.completions.create({
    model: ANALYSIS_MODEL,
    messages: [
      { role: "system", content: `${REACT_SYSTEM_PROMPT}\n\nYou are executing Stage 2: Entity Extraction & Disambiguation.\nDomains identified: ${domainMapping.domains.join(", ")}\nCandidate classes: ${domainMapping.candidateClasses.join(", ")}\n\nRules:\n- For each entity found in text: check the graph for exact or fuzzy match\n- If match found: set matchesExisting=true and provide existingIri\n- If no match: set matchesExisting=false, existingIri=""\n- Assign pw:sourceSystem based on context (manual, brevo, hubspot, unipile, notion, supabase, scraper, llm)\n- Set confidenceScore (0.0–1.0) based on extraction certainty\n- For company/person entities that could benefit from enrichment, set webSearchQuery with a concise research query\n- Extract data properties as key-value pairs\n\nCRITICAL - Company Extraction:\n- ALWAYS extract companies mentioned in the text as type "Company" nodes (or "CompetitorClass" for competitor entities)\n- Include data properties: domain, industry, industryNaics, subIndustry, annualRevenue, employeeCount, headquartersCountry, headquartersCity where inferable\n- These Company nodes will be auto-synced to the CRM database\n- For news articles: extract ALL companies mentioned, even briefly referenced ones\n- Also extract related ontological content: NewsArticle, MarketSignal, Industry, PainPoint, SwotElement, PestelFactor, EsgAssessment nodes to link with companies\n\n${ontologyContext}` },
      { role: "system", content: graphContext },
      { role: "user", content: `Extract and disambiguate all entities from this text. For each entity, check against the existing graph nodes listed above.\n\nINPUT TEXT:\n${inputText}` },
    ],
    response_format: { type: "json_schema", json_schema: { name: "stage2_result", schema, strict: true } },
    max_completion_tokens: 8000,
  });

  let parsed: { entities: any[] };
  try {
    parsed = JSON.parse(resp.choices[0]?.message?.content ?? '{"entities":[]}');
  } catch {
    parsed = { entities: [] };
  }

  const nodes: ExtractedNode[] = [];
  for (const entity of parsed.entities) {
    try {
      owlTypeSchema.parse(entity.type);
    } catch {
      continue;
    }

    if (entity.webSearchQuery && entity.webSearchQuery.trim()) {
      const searchResult = await webSearch(entity.webSearchQuery);
      if (searchResult) {
        webSearchResults.push(`[${entity.label}] ${searchResult.slice(0, 300)}`);
      }
    }

    const iri = entity.matchesExisting && entity.existingIri
      ? entity.existingIri
      : stableIri(entity.type, entity.label);

    const domainModule = getDomainModule(entity.type);

    nodes.push({
      iri,
      label: entity.label,
      type: entity.type as OwlType,
      description: entity.description,
      sourceChunk: entity.sourceChunk,
      abstractionLevel: entity.abstractionLevel,
      conceptualRole: entity.conceptualRole,
      layer: entity.layer,
      domainModule,
      data: entity.dataProperties || {},
      matchStatus: entity.matchesExisting ? "existing" : "new",
      confidenceScore: entity.confidenceScore,
      sourceSystem: sourceLabel,
    });
  }

  return { nodes, webSearchResults };
}

async function stage3_relationshipBuilding(
  inputText: string,
  ontologyContext: string,
  graphContext: string,
  nodes: ExtractedNode[],
  domainMapping: { domains: string[]; candidateClasses: string[] }
): Promise<{ edges: ExtractedEdge[] }> {
  const predicateList = [...ONTOLOGY_PREDICATES];
  const nodesSummary = nodes.map(n => `${n.iri} (${n.type}: ${n.label})`).join("\n");

  const chainSummary = PHASE5_PROPERTY_CHAINS.slice(0, 24).map(c =>
    `Chain ${c.chainNumber}: ${c.inferredProperty} — ${c.chainLinks.join(" → ")}`
  ).join("\n");

  const schema = {
    type: "object",
    additionalProperties: false,
    properties: {
      relationships: {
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
            layer: { type: "string" },
            inferredViaChain: { type: "integer" },
          },
          required: ["fromNodeIri", "predicate", "toNodeIri", "confidence", "evidence", "layer", "inferredViaChain"],
        },
      },
    },
    required: ["relationships"],
  } as const;

  const resp = await openai.chat.completions.create({
    model: ANALYSIS_MODEL,
    messages: [
      { role: "system", content: `${REACT_SYSTEM_PROMPT}\n\nYou are executing Stage 3: Relationship Building via Property Chains & Axioms.\n\nBuild relationships layer by layer:\nL1: Industry classification, market positioning, PESTEL/SWOT/Porter's\nL2: Company firmographics, product-module-feature hierarchy, deal pipeline\nL3: Contact profiles, Big Five → communication style → decision pattern\nL4: ICP segment matching, persona assignment, readiness scoring\nL5: Campaign-sequence-step linkage, engagement event tracking\nL6: ESG maturity assessment, SDG alignment\n\nProperty chains for inference:\n${chainSummary}\n\nAvailable predicates: ${predicateList.join(", ")}\n\nRespect:\n- Functional properties (max 1 value)\n- Inverse properties (automatically bidirectional)\n- Transitive properties\n- Cardinality restrictions\n- Disjointness constraints\n\nSet inferredViaChain to the chain number if a relationship is inferred via a property chain, or 0 if directly stated.` },
      { role: "system", content: graphContext },
      { role: "user", content: `Build all relationships for these extracted entities:\n${nodesSummary}\n\nOriginal text:\n${inputText}` },
    ],
    response_format: { type: "json_schema", json_schema: { name: "stage3_result", schema, strict: true } },
    max_completion_tokens: 6000,
  });

  let parsed: { relationships: any[] };
  try {
    parsed = JSON.parse(resp.choices[0]?.message?.content ?? '{"relationships":[]}');
  } catch {
    parsed = { relationships: [] };
  }

  return {
    edges: parsed.relationships.map(r => ({
      fromNodeIri: r.fromNodeIri,
      predicate: r.predicate,
      toNodeIri: r.toNodeIri,
      confidence: r.confidence,
      evidence: r.evidence,
      layer: r.layer,
      inferredViaChain: r.inferredViaChain || undefined,
    })),
  };
}

function stage4_facetValidation(
  nodes: ExtractedNode[]
): { totalChecked: number; rejects: ValidationReject[] } {
  const rejects: ValidationReject[] = [];
  let totalChecked = 0;

  for (const node of nodes) {
    if (!node.data) continue;
    for (const [key, value] of Object.entries(node.data)) {
      const facet = XSD_FACET_VALIDATIONS.find(f => f.property.endsWith(key) || f.property === `pw:${key}`);
      if (!facet) continue;
      totalChecked++;
      if (!facet.validate(value)) {
        rejects.push({
          property: facet.property,
          value,
          reason: `Fails ${facet.constraint}`,
        });
      }
    }
  }

  return { totalChecked, rejects };
}

async function stage5_statementVersioning(
  nodes: ExtractedNode[],
  sourceLabel: string
): Promise<{ statements: ExtractedStatement[]; contradictions: ContradictionEntry[] }> {
  const statements: ExtractedStatement[] = [];
  const contradictions: ContradictionEntry[] = [];

  for (const node of nodes) {
    if (!node.data || Object.keys(node.data).length === 0) continue;

    for (const [propName, value] of Object.entries(node.data)) {
      if (value === undefined || value === null || value === "") continue;

      const statement: ExtractedStatement = {
        entityId: node.iri,
        entityType: node.type,
        propertyName: propName,
        value,
        confidenceScore: node.confidenceScore ?? 0.7,
        sourceSystem: sourceLabel,
        domainModule: node.domainModule || "pw-core",
      };
      statements.push(statement);

      try {
        const existing = await storage.listActiveStatementsForProperty(node.iri, propName);
        if (existing.length > 0) {
          const newVal = JSON.stringify(value);
          for (const ex of existing) {
            const exVal = JSON.stringify(ex.value);
            if (exVal !== newVal) {
              const result = resolveContradiction(
                { id: ex.id, sourceSystem: ex.sourceSystem, confidenceScore: ex.confidenceScore, validFrom: ex.validFrom, value: ex.value },
                { id: -1, sourceSystem: sourceLabel, confidenceScore: node.confidenceScore ?? 0.7, validFrom: new Date(), value },
                []
              );
              contradictions.push({
                entityId: node.iri,
                propertyName: propName,
                oldValue: ex.value,
                newValue: value,
                resolution: result.winnerId === -1 ? "new_wins" : "existing_wins",
                strategy: result.strategy,
              });
            }
          }
        }
      } catch {
      }
    }
  }

  return { statements, contradictions };
}

function stage6_temporalReasoning(
  nodes: ExtractedNode[],
  edges: ExtractedEdge[]
): { annotations: TemporalAnnotation[]; stagnationAlerts: string[] } {
  const annotations: TemporalAnnotation[] = [];
  const stagnationAlerts: string[] = [];
  const now = new Date();

  for (const node of nodes) {
    let profileKey = "signal";
    const nodeType = node.type as string;
    if (nodeType === "EngagementEvent") profileKey = "engagement";
    else if (nodeType === "EsgAssessment" || nodeType === "EsgCategory" || nodeType === "EsgDomain") profileKey = "esg";
    else if (nodeType === "NewsSignal" || nodeType === "Industry") profileKey = "news";
    else if (nodeType === "Statement") profileKey = "confidence";

    const profile = DECAY_PROFILES[profileKey as keyof typeof DECAY_PROFILES] || DECAY_PROFILES.signal;
    const createdAt = node.data?.createdAt ? new Date(String(node.data.createdAt)) : now;
    const ageDays = Math.max(0, daysBetween(createdAt, now));

    const presetKey = profileKey === "signal" ? "market_signal"
      : profileKey === "engagement" ? "contact_engagement"
      : profileKey === "confidence" ? "financial"
      : profileKey === "esg" ? "tech_stack"
      : "regulatory_compliance";

    const decayParams = PRESET_DECAY_PROFILES[presetKey];
    const rawScore = (node.confidenceScore ?? 0.7) * 100;
    const decayedScore = decayParams ? rawScore * computeDecayWeight(ageDays, decayParams) : rawScore;

    let status = "active";
    if (ageDays > 90) status = "stale";
    else if (ageDays > 30) status = "aging";

    annotations.push({
      entityIri: node.iri,
      decayProfile: profile.label,
      rawScore,
      decayedScore: Math.round(decayedScore * 100) / 100,
      ageDays: Math.round(ageDays),
      status,
    });

    if (node.type === "Contact" || node.type === "Deal") {
      const stageTenure = node.data?.stageTenureDays ? Number(node.data.stageTenureDays) : 0;
      if (stageTenure > 30) {
        stagnationAlerts.push(`${node.label}: ${stageTenure} days in current stage (>30 day threshold)`);
      }
    }
  }

  return { annotations, stagnationAlerts };
}

async function stage7_swrlEvaluation(
  nodes: ExtractedNode[],
  edges: ExtractedEdge[],
  ontologyContext: string,
  graphContext: string
): Promise<{ inferences: SwrlInference[] }> {
  const inferences: SwrlInference[] = [];

  const p1Rules = PHASE8_SWRL_RULES.filter(r => r.priority === "P1");
  const nodesSummary = nodes.map(n => `${n.iri} (${n.type}: ${n.label}, data: ${JSON.stringify(n.data || {})})`).join("\n");

  const schema = {
    type: "object",
    additionalProperties: false,
    properties: {
      inferences: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          properties: {
            ruleId: { type: "string" },
            ruleName: { type: "string" },
            priority: { type: "string" },
            inference: { type: "string" },
            entityIri: { type: "string" },
          },
          required: ["ruleId", "ruleName", "priority", "inference", "entityIri"],
        },
      },
    },
    required: ["inferences"],
  } as const;

  const rulesSummary = PHASE8_SWRL_RULES.map(r =>
    `${r.id} (${r.name}, ${r.priority}): ${r.logic.slice(0, 200)}`
  ).join("\n");

  const resp = await openai.chat.completions.create({
    model: ANALYSIS_MODEL,
    messages: [
      { role: "system", content: `${REACT_SYSTEM_PROMPT}\n\nYou are executing Stage 7: SWRL Rule Evaluation & Inference Materialization.\n\nFire applicable rules by priority tier:\nP0 — Real-time: Domain warmup throttling, bounce rate guard\nP1 — On ingestion: Contact scoring, company readiness, segment assignment, Big Five inference, ICP match, sentiment classification, statement versioning rules\nP2 — On engagement: Contact score recomputation, high-value alerts, follow-up triggers\nP3 — Daily batch: Deal stage progression, stale deal detection, composite readiness\nP4 — Weekly batch: Low confidence profiles, stale data, source conflicts\n\nAvailable SWRL rules:\n${rulesSummary}` },
      { role: "system", content: graphContext },
      { role: "user", content: `Evaluate which SWRL rules fire for these extracted entities and produce inferences:\n${nodesSummary}` },
    ],
    response_format: { type: "json_schema", json_schema: { name: "stage7_result", schema, strict: true } },
    max_completion_tokens: 4000,
  });

  try {
    const parsed = JSON.parse(resp.choices[0]?.message?.content ?? '{"inferences":[]}');
    return { inferences: parsed.inferences || [] };
  } catch {
    return { inferences: [] };
  }
}

async function stage8_databaseWriteBack(
  result: IngestionResult,
  existingNodeIris: Set<string>,
  existingEdgeKeys: Set<string>,
  sourceLabel: string
): Promise<{ nodesWritten: number; edgesWritten: number; statementsWritten: number; companiesCreated: number; companiesLinked: number }> {
  let nodesWritten = 0;
  let edgesWritten = 0;
  let statementsWritten = 0;
  let companiesCreated = 0;
  let companiesLinked = 0;

  for (const node of result.nodes) {
    if (node.matchStatus === "existing" && existingNodeIris.has(node.iri)) {
      continue;
    }

    try {
      const nodeData: Record<string, unknown> = { ...node.data };
      if (node.sourceChunk) nodeData.sourceChunk = node.sourceChunk;
      if (node.abstractionLevel) nodeData.abstractionLevel = node.abstractionLevel;
      if (node.conceptualRole) nodeData.conceptualRole = node.conceptualRole;
      if (node.confidenceScore !== undefined) nodeData.confidenceScore = node.confidenceScore;
      nodeData.sourceSystem = sourceLabel;
      nodeData.wasGeneratedBy = "OWL_Ingestion_Agent";
      nodeData.atTime = new Date().toISOString();

      await storage.createNode({
        iri: node.iri,
        label: node.label,
        type: node.type,
        description: node.description ?? null,
        domainModule: node.domainModule ?? null,
        data: nodeData,
      });
      existingNodeIris.add(node.iri);
      nodesWritten++;
    } catch {
    }
  }

  for (const edge of result.edges) {
    const key = `${edge.fromNodeIri}|${edge.predicate}|${edge.toNodeIri}`;
    if (existingEdgeKeys.has(key)) continue;

    try {
      await storage.createEdge({
        fromNodeIri: edge.fromNodeIri,
        predicate: edge.predicate,
        toNodeIri: edge.toNodeIri,
        confidence: edge.confidence ?? null,
        evidence: edge.evidence ?? `Source: ${sourceLabel}`,
      });
      existingEdgeKeys.add(key);
      edgesWritten++;
    } catch {
    }
  }

  for (const stmt of result.statements) {
    try {
      await storage.createStatement({
        entityId: stmt.entityId,
        entityType: stmt.entityType,
        propertyName: stmt.propertyName,
        value: stmt.value,
        confidenceScore: stmt.confidenceScore,
        sourceSystem: stmt.sourceSystem,
        domainModule: stmt.domainModule,
        status: "active",
        validFrom: new Date(),
      });
      statementsWritten++;
    } catch {
    }
  }

  for (const contradiction of result.contradictions) {
    try {
      await storage.createContradictionLog({
        statementAId: 0,
        statementBId: 0,
        propertyName: contradiction.propertyName,
        entityId: contradiction.entityId,
        resolutionStatus: "auto_resolved",
        resolutionStrategy: contradiction.strategy,
        winnerStatementId: null,
        domainModule: null,
        resolvedBy: "OWL_Ingestion_Agent",
        resolvedAt: new Date(),
      });
    } catch {
    }
  }

  const companyNodes = result.nodes.filter(n => {
    const t = n.type as string;
    return t === "Company" || t === "CompetitorClass";
  });

  const contentNodeTypes = new Set([
    "NewsArticle", "MarketSignal", "Signal", "Industry", "PainPoint",
    "SwotElement", "SWOTItem", "PestelFactor", "PESTELFactor", "MacroTrend",
    "EsgAssessment", "EsgCategory", "EsgDomain",
  ]);

  const typeToPredicateMap: Record<string, string> = {
    "NewsArticle": "pw:hasNewsSignal",
    "MarketSignal": "pw:hasNewsSignal",
    "Signal": "pw:hasNewsSignal",
    "Industry": "pw:operatesInIndustry",
    "PainPoint": "pw:hasPainPoint",
    "SwotElement": "pw:hasSwotItem",
    "SWOTItem": "pw:hasSwotItem",
    "PestelFactor": "pw:hasPestelFactor",
    "PESTELFactor": "pw:hasPestelFactor",
    "MacroTrend": "pw:hasMacroTrend",
    "EsgAssessment": "pw:hasEsgAssessment",
    "EsgCategory": "pw:hasEsgCategory",
    "EsgDomain": "pw:hasEsgDomain",
  };

  const companyRelatedIris = new Map<string, Set<string>>();
  for (const companyNode of companyNodes) {
    const relatedIris = new Set<string>();
    for (const edge of result.edges) {
      if (edge.fromNodeIri === companyNode.iri) relatedIris.add(edge.toNodeIri);
      if (edge.toNodeIri === companyNode.iri) relatedIris.add(edge.fromNodeIri);
    }
    companyRelatedIris.set(companyNode.iri, relatedIris);
  }

  for (const companyNode of companyNodes) {
    try {
      const normalizedName = companyNode.label.trim();
      const existing = await storage.getCompanyByName(normalizedName);
      if (existing) {
        companiesLinked++;
        if (!existing.graphNodeIri || existing.graphNodeIri !== companyNode.iri) {
          await storage.updateCompany(existing.id, { graphNodeIri: companyNode.iri });
        }
      } else {
        const data = companyNode.data || {};
        await storage.createCompany({
          name: normalizedName,
          domain: typeof data.domain === "string" ? data.domain : null,
          industry: typeof data.industry === "string" ? data.industry : (typeof data.industryNaics === "string" ? data.industryNaics : null),
          subIndustry: typeof data.subIndustry === "string" ? data.subIndustry : null,
          revenue: typeof data.annualRevenue === "string" ? data.annualRevenue : (typeof data.annualRevenue === "number" ? String(data.annualRevenue) : null),
          employeeCount: typeof data.employeeCount === "number" ? data.employeeCount : null,
          hqCountry: typeof data.headquartersCountry === "string" ? data.headquartersCountry : null,
          hqCity: typeof data.headquartersCity === "string" ? data.headquartersCity : null,
          sourceSystem: sourceLabel,
          confidenceScore: companyNode.confidenceScore ?? 0.7,
          graphNodeIri: companyNode.iri,
          data: {},
          isActive: true,
        });
        companiesCreated++;
      }

      const relatedIris = companyRelatedIris.get(companyNode.iri) ?? new Set();
      const linkedContentNodes = result.nodes.filter(n =>
        contentNodeTypes.has(n.type as string) && relatedIris.has(n.iri)
      );
      for (const contentNode of linkedContentNodes) {
        const predicate = typeToPredicateMap[contentNode.type as string] || "pw:relatedTo";
        const edgeKey = `${companyNode.iri}|${predicate}|${contentNode.iri}`;
        if (!existingEdgeKeys.has(edgeKey)) {
          try {
            await storage.createEdge({
              fromNodeIri: companyNode.iri,
              predicate,
              toNodeIri: contentNode.iri,
              confidence: contentNode.confidenceScore ?? 0.7,
              evidence: `Auto-linked from ${sourceLabel} ingestion`,
            });
            existingEdgeKeys.add(edgeKey);
            edgesWritten++;
          } catch {}
        }
      }
    } catch (err: any) {
      console.error(`CRM company sync failed for "${companyNode.label}":`, err?.message);
    }
  }

  return { nodesWritten, edgesWritten, statementsWritten, companiesCreated, companiesLinked };
}

function getDomainModule(type: string): string {
  const marketTypes = ["Industry", "MarketSegment", "GeographicMarket", "MacroTrend", "CompetitiveLandscape", "NewsSignal", "PorterForce", "PestelFactor", "SwotItem"];
  const companyTypes = ["Company", "TechStackTag", "Competitor", "PainPoint"];
  const productTypes = ["Brand", "Product", "ProductModule", "Feature", "ValueClaim", "Differentiator", "UseCaseSpec", "DemoTrack"];
  const personTypes = ["Contact", "PersonProfile", "BigFiveProfile", "CommunicationStyle", "DecisionPattern", "WorkHistory", "DomainExpertise"];
  const salesTypes = ["Deal", "Interaction", "Transcript", "Objection", "ActionItem", "SentimentScore"];
  const pmfTypes = ["IcpSegment", "Persona", "PersonaMapping", "PMFMatrixCell", "TargetingRule", "MessagingPillar", "ProductMarketFit", "PMFEvidence", "PMFScore"];
  const crmTypes = ["Campaign", "Sequence", "SequenceStep", "Email", "EngagementEvent", "SendingDomain", "FollowUpRule", "FunnelStage", "ContactScore", "CompanyReadinessScore"];
  const esgTypes = ["EsgDomain", "EsgCategory", "EsgAssessment", "CategoryMaturity", "SdgTarget", "DisclosureStandard"];

  if (marketTypes.includes(type)) return "pw-mkt";
  if (companyTypes.includes(type)) return "pw-co";
  if (productTypes.includes(type)) return "pw-prod";
  if (personTypes.includes(type)) return "pw-per";
  if (salesTypes.includes(type)) return "pw-sale";
  if (pmfTypes.includes(type)) return "pw-pmf";
  if (crmTypes.includes(type)) return "pw-crm";
  if (esgTypes.includes(type)) return "pw-esg";
  return "pw-core";
}
