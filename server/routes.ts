import type { Express } from "express";
import type { Server } from "http";
import { z } from "zod";
import { api } from "@shared/routes";
import {
  insertConversationSchema,
  insertGraphEdgeSchema,
  insertGraphNodeSchema,
  insertOntologyDocumentSchema,
  parseIntoOwlRequestSchema,
  type OwlType,
  owlTypeSchema,
} from "@shared/schema";
import { storage } from "./storage";
import OpenAI from "openai";
import crypto from "node:crypto";

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

function zodErrorTo400(err: z.ZodError) {
  return {
    message: err.errors[0]?.message ?? "Invalid request",
    field: err.errors[0]?.path?.join(".") || undefined,
  };
}

function stableIri(kind: string, label: string) {
  const h = crypto.createHash("sha256").update(`${kind}:${label}`).digest("hex").slice(0, 16);
  return `urn:pmf:${kind}:${h}`;
}

const DOMAIN_GROUPS: Record<string, string[]> = {
  "PMF Central": ["ProductMarketFit", "PMFEvidence", "PMFScore"],
  "Product": ["Product", "ProductVersion", "Feature", "UserStory", "PainPoint", "Benefit", "Experiment", "UsabilityTest", "Prototype"],
  "Core": ["Actor", "Person", "Organization", "Role", "Process", "Activity", "Artifact", "Metric", "State", "Event"],
  "CRM & Sales": ["Lead", "Contact", "Account", "Opportunity", "SalesRep", "Interaction"],
  "GTM & Ops": ["GTMStrategy", "SalesPlay", "ChannelPartner", "Budget"],
  "Multi-Channel Marketing": ["Channel", "Campaign", "Touchpoint", "CreativeAsset", "AttributionModel"],
  "Research": ["Geography", "Industry", "CompanyProfile", "PersonProfile", "Survey", "Dataset", "DataSource"],
};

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
  const existingOntology = await storage.getOntology();
  if (!existingOntology) {
    const rawText = `@prefix rdf:  <http://www.w3.org/1999/02/22-rdf-syntax-ns#> .
@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .
@prefix owl:  <http://www.w3.org/2002/07/owl#> .
@prefix xsd:  <http://www.w3.org/2001/XMLSchema#> .
@prefix ex:   <http://example.org/pmf-ontology#> .

ex:PMF_Ontology rdf:type owl:Ontology ;
    rdfs:label "Product-Market-Fit centered Marketing & GTM ontology"@en ;
    rdfs:comment "Ontology that centers ProductMarketFit nodes while keeping actors, actions, processes and measurement artifacts."@en .

##### Classes
# Core / Cross-cutting
ex:Actor rdf:type owl:Class ; rdfs:label "Actor"@en ; rdfs:comment "Any intentional agent: Person, Organization, System"@en .
ex:Person rdf:type owl:Class ; rdfs:subClassOf ex:Actor ; rdfs:label "Person"@en .
ex:Organization rdf:type owl:Class ; rdfs:subClassOf ex:Actor ; rdfs:label "Organization"@en .
ex:Role rdf:type owl:Class ; rdfs:label "Role"@en .
ex:Process rdf:type owl:Class ; rdfs:label "Process"@en .
ex:Activity rdf:type owl:Class ; rdfs:subClassOf ex:Process ; rdfs:label "Activity"@en .
ex:Artifact rdf:type owl:Class ; rdfs:label "Artifact"@en .
ex:Metric rdf:type owl:Class ; rdfs:label "Metric / KPI"@en .
ex:State rdf:type owl:Class ; rdfs:label "State"@en .
ex:Event rdf:type owl:Class ; rdfs:label "Event"@en .

# Domain: CRM & Sales
ex:Lead rdf:type owl:Class ; rdfs:subClassOf ex:Artifact ; rdfs:label "Lead"@en .
ex:Contact rdf:type owl:Class ; rdfs:subClassOf ex:Actor ; rdfs:label "Contact"@en .
ex:Account rdf:type owl:Class ; rdfs:subClassOf ex:Organization ; rdfs:label "Account (Company)"@en .
ex:Opportunity rdf:type owl:Class ; rdfs:label "Opportunity"@en .
ex:SalesRep rdf:type owl:Class ; rdfs:subClassOf ex:Person ; rdfs:label "SalesRep"@en .
ex:Interaction rdf:type owl:Class ; rdfs:subClassOf ex:Activity ; rdfs:label "Interaction"@en .

# Domain: GTM & Ops
ex:GTMStrategy rdf:type owl:Class ; rdfs:label "GTM Strategy"@en .
ex:SalesPlay rdf:type owl:Class ; rdfs:label "Sales Play"@en .
ex:ChannelPartner rdf:type owl:Class ; rdfs:label "Channel Partner"@en .
ex:Budget rdf:type owl:Class ; rdfs:label "Budget"@en .

# Domain: Multi-Channel Marketing
ex:Channel rdf:type owl:Class ; rdfs:label "Channel"@en .
ex:Campaign rdf:type owl:Class ; rdfs:label "Campaign"@en .
ex:Touchpoint rdf:type owl:Class ; rdfs:label "Touchpoint"@en .
ex:CreativeAsset rdf:type owl:Class ; rdfs:label "Creative Asset"@en .
ex:AttributionModel rdf:type owl:Class ; rdfs:label "Attribution Model"@en .

# Domain: Research
ex:Geography rdf:type owl:Class ; rdfs:label "Geography"@en .
ex:Industry rdf:type owl:Class ; rdfs:label "Industry"@en .
ex:CompanyProfile rdf:type owl:Class ; rdfs:label "Company Profile"@en .
ex:PersonProfile rdf:type owl:Class ; rdfs:label "Person Profile"@en .
ex:Survey rdf:type owl:Class ; rdfs:label "Survey"@en .
ex:Dataset rdf:type owl:Class ; rdfs:label "Dataset"@en .
ex:DataSource rdf:type owl:Class ; rdfs:label "Data Source"@en .

# Domain: Product & PMF
ex:Product rdf:type owl:Class ; rdfs:label "Product"@en .
ex:ProductVersion rdf:type owl:Class ; rdfs:subClassOf ex:Artifact ; rdfs:label "Product Version"@en .
ex:Feature rdf:type owl:Class ; rdfs:label "Feature"@en .
ex:UserStory rdf:type owl:Class ; rdfs:label "User Story"@en .
ex:PainPoint rdf:type owl:Class ; rdfs:label "Pain Point"@en .
ex:Benefit rdf:type owl:Class ; rdfs:label "Benefit"@en .
ex:Experiment rdf:type owl:Class ; rdfs:label "Experiment / A-B Test"@en .
ex:UsabilityTest rdf:type owl:Class ; rdfs:label "Usability Test"@en .
ex:Prototype rdf:type owl:Class ; rdfs:label "Prototype"@en .

# Central PMF classes: dominant nodes
ex:ProductMarketFit rdf:type owl:Class ; rdfs:label "ProductMarketFit"@en ;
    rdfs:comment "Central concept: an evidence-backed relationship showing product meets market needs."@en .
ex:PMFEvidence rdf:type owl:Class ; rdfs:label "PMF Evidence"@en ;
    rdfs:comment "Any artifact (survey results, retention curve, usage signal) that supports PMF claims."@en .
ex:PMFScore rdf:type owl:Class ; rdfs:label "PMF Score"@en ;
    rdfs:comment "Quantified measurement indicating level of PMF for a (Product/Feature/Segment)"@en .

##### Object properties
ex:playsRole rdf:type owl:ObjectProperty ; rdfs:domain ex:Actor ; rdfs:range ex:Role ; rdfs:label "plays role"@en .
ex:reportsTo rdf:type owl:ObjectProperty ; rdfs:domain ex:Person ; rdfs:range ex:Person ; rdfs:label "reports to"@en .
ex:worksAt rdf:type owl:ObjectProperty ; rdfs:domain ex:Contact ; rdfs:range ex:Account ; rdfs:label "works at"@en .
ex:ownsOpportunity rdf:type owl:ObjectProperty ; rdfs:domain ex:Account ; rdfs:range ex:Opportunity ; rdfs:label "owns opportunity"@en .
ex:assignedTo rdf:type owl:ObjectProperty ; rdfs:domain ex:Opportunity ; rdfs:range ex:SalesRep ; rdfs:label "assigned to"@en .
ex:hasInteraction rdf:type owl:ObjectProperty ; rdfs:domain ex:Account ; rdfs:range ex:Interaction ; rdfs:label "has interaction"@en .
ex:definesPlay rdf:type owl:ObjectProperty ; rdfs:domain ex:GTMStrategy ; rdfs:range ex:SalesPlay ; rdfs:label "defines play"@en .
ex:ownedBy rdf:type owl:ObjectProperty ; rdfs:domain ex:SalesPlay ; rdfs:range ex:Role ; rdfs:label "owned by"@en .
ex:allocatesBudget rdf:type owl:ObjectProperty ; rdfs:domain ex:GTMStrategy ; rdfs:range ex:Budget ; rdfs:label "allocates budget"@en .
ex:runsCampaign rdf:type owl:ObjectProperty ; rdfs:domain ex:Channel ; rdfs:range ex:Campaign ; rdfs:label "runs campaign"@en .
ex:occursOn rdf:type owl:ObjectProperty ; rdfs:domain ex:Touchpoint ; rdfs:range ex:Channel ; rdfs:label "occurs on"@en .
ex:usedIn rdf:type owl:ObjectProperty ; rdfs:domain ex:CreativeAsset ; rdfs:range ex:Campaign ; rdfs:label "used in"@en .
ex:locatedIn rdf:type owl:ObjectProperty ; rdfs:domain ex:CompanyProfile ; rdfs:range ex:Geography ; rdfs:label "located in"@en .
ex:operatesIn rdf:type owl:ObjectProperty ; rdfs:domain ex:CompanyProfile ; rdfs:range ex:Industry ; rdfs:label "operates in"@en .
ex:hasRespondent rdf:type owl:ObjectProperty ; rdfs:domain ex:Survey ; rdfs:range ex:PersonProfile ; rdfs:label "has respondent"@en .
ex:providedBy rdf:type owl:ObjectProperty ; rdfs:domain ex:Dataset ; rdfs:range ex:DataSource ; rdfs:label "provided by"@en .
ex:addresses rdf:type owl:ObjectProperty ; rdfs:domain ex:Feature ; rdfs:range ex:PainPoint ; rdfs:label "addresses"@en .
ex:testedBy rdf:type owl:ObjectProperty ; rdfs:domain ex:Feature ; rdfs:range ex:Experiment ; rdfs:label "tested by"@en .
ex:hasEvidence rdf:type owl:ObjectProperty ; rdfs:domain ex:ProductMarketFit ; rdfs:range ex:PMFEvidence ; rdfs:label "has evidence"@en .
ex:evidenceSupports rdf:type owl:ObjectProperty ; rdfs:domain ex:PMFEvidence ; rdfs:range ex:ProductMarketFit ; rdfs:label "evidence supports"@en .
ex:contributesToPMF rdf:type owl:ObjectProperty ; rdfs:range ex:ProductMarketFit ; rdfs:label "contributes to PMF"@en .
ex:hasPMFScore rdf:type owl:ObjectProperty ; rdfs:range ex:PMFScore ; rdfs:label "has PMF score"@en .
ex:measuredBy rdf:type owl:ObjectProperty ; rdfs:domain ex:PMFScore ; rdfs:range ex:Metric ; rdfs:label "measured by"@en .
ex:elicitedFrom rdf:type owl:ObjectProperty ; rdfs:domain ex:PMFEvidence ; rdfs:label "elicited from"@en .
ex:performedBy rdf:type owl:ObjectProperty ; rdfs:domain ex:Activity ; rdfs:range ex:Actor ; rdfs:label "performed by"@en .
ex:hasOutcome rdf:type owl:ObjectProperty ; rdfs:domain ex:Activity ; rdfs:range ex:Event ; rdfs:label "has outcome"@en .
ex:records rdf:type owl:ObjectProperty ; rdfs:domain ex:Artifact ; rdfs:range ex:Dataset ; rdfs:label "records"@en .

##### Datatype properties
ex:hasValue rdf:type owl:DatatypeProperty ; rdfs:domain ex:Metric ; rdfs:range xsd:decimal ; rdfs:label "has value"@en .
ex:asOfDate rdf:type owl:DatatypeProperty ; rdfs:domain ex:Metric ; rdfs:range xsd:dateTime ; rdfs:label "as of date"@en .
ex:confidenceScore rdf:type owl:DatatypeProperty ; rdfs:domain ex:PMFEvidence ; rdfs:range xsd:decimal ; rdfs:label "confidence score"@en .
ex:pmfScoreValue rdf:type owl:DatatypeProperty ; rdfs:domain ex:PMFScore ; rdfs:range xsd:decimal ; rdfs:label "PMF score value"@en .`;
    await storage.upsertOntology({
      title: "PMF-centered Marketing & GTM Ontology",
      sourceFilename: "PMF_ontology_1770354110141.docx",
      rawText,
    });
  }

  const graph = await storage.getGraphSnapshot();
  if (graph.nodes.length === 0) {
    const top: Array<{ label: string; type: OwlType; description: string }> = [
      { label: "ProductMarketFit", type: "ProductMarketFit", description: "Central nexus: evidence-backed relationship showing product meets market needs." },
      { label: "PMF Evidence", type: "PMFEvidence", description: "Any artifact (survey results, retention curve, usage signal) that supports PMF claims." },
      { label: "PMF Score", type: "PMFScore", description: "Quantified measurement indicating level of PMF for a Product/Feature/Segment." },
      { label: "Product", type: "Product", description: "A product or service offering." },
      { label: "Feature", type: "Feature", description: "A specific capability or characteristic of a product." },
      { label: "Actor", type: "Actor", description: "Any intentional agent: Person, Organization, System." },
      { label: "Campaign", type: "Campaign", description: "A marketing or sales campaign." },
      { label: "GTM Strategy", type: "GTMStrategy", description: "Go-to-market strategy and planning." },
      { label: "Channel", type: "Channel", description: "A marketing or distribution channel." },
      { label: "Metric", type: "Metric", description: "A KPI or measurement artifact." },
      { label: "PainPoint", type: "PainPoint", description: "A customer pain point or unmet need." },
      { label: "Experiment", type: "Experiment", description: "An experiment or A/B test to validate assumptions." },
    ];

    for (const n of top) {
      await storage.createNode({
        iri: stableIri("class", n.label),
        label: n.label,
        type: n.type,
        description: n.description,
        data: {},
      });
    }

    const nodesNow = await storage.listNodes();
    const byLabel = new Map(nodesNow.map((n) => [n.label ?? n.iri, n]));

    const edgePairs: Array<[string, string, string]> = [
      ["Feature", "contributesToPMF", "ProductMarketFit"],
      ["Product", "contributesToPMF", "ProductMarketFit"],
      ["Campaign", "contributesToPMF", "ProductMarketFit"],
      ["ProductMarketFit", "hasEvidence", "PMF Evidence"],
      ["ProductMarketFit", "hasPMFScore", "PMF Score"],
      ["PMF Score", "measuredBy", "Metric"],
      ["Feature", "addresses", "PainPoint"],
      ["Experiment", "contributesToPMF", "ProductMarketFit"],
      ["GTM Strategy", "definesPlay", "Channel"],
    ];

    for (const [from, pred, to] of edgePairs) {
      const f = byLabel.get(from);
      const t = byLabel.get(to);
      if (!f || !t) continue;
      await storage.createEdge({
        fromNodeIri: f.iri,
        predicate: pred,
        toNodeIri: t.iri,
        confidence: 100,
        evidence: "Seeded from PMF ontology structure.",
      });
    }

    const convoList = await storage.listConversations();
    if (convoList.length === 0) {
      const queryConvo = await storage.createConversation({ title: "Query Session", type: "query" });
      await storage.createMessage({
        conversationId: queryConvo.id,
        role: "assistant",
        content:
          "Ask me questions about the PMF (Product-Market Fit) knowledge graph. I can help you explore products, features, campaigns, metrics, evidence, and relationships in the ontology.",
      });

      const analyzeConvo = await storage.createConversation({ title: "Embed Session", type: "analyze" });
      await storage.createMessage({
        conversationId: analyzeConvo.id,
        role: "assistant",
        content:
          "Paste text, upload files, images, or voice recordings. I will analyze the content, extract PMF-aligned nodes/edges (Products, Features, PainPoints, Experiments, Metrics, Evidence, Campaigns, etc.), and update the knowledge graph.",
      });
    }
  }
}

async function llmExtractTriples(text: string, ontologyText: string) {
  const system =
    "You are a two-phase knowledge extraction agent. Phase 1: Segment the input text into coherent semantic chunks (paragraphs, concepts, claims). Phase 2: Map each chunk to PMF ontology nodes/edges. For each node, include the exact source text excerpt (sourceChunk) it was derived from, enabling traceability. Output STRICT JSON only.";

  const pmfTypes = [
    "ProductMarketFit", "PMFEvidence", "PMFScore",
    "Product", "ProductVersion", "Feature", "UserStory", "PainPoint", "Benefit",
    "Experiment", "UsabilityTest", "Prototype",
    "Actor", "Person", "Organization", "Role",
    "Process", "Activity", "Artifact", "Metric", "State", "Event",
    "Lead", "Contact", "Account", "Opportunity", "SalesRep", "Interaction",
    "GTMStrategy", "SalesPlay", "ChannelPartner", "Budget",
    "Channel", "Campaign", "Touchpoint", "CreativeAsset", "AttributionModel",
    "Geography", "Industry", "CompanyProfile", "PersonProfile",
    "Survey", "Dataset", "DataSource",
  ];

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
            type: {
              type: "string",
              enum: pmfTypes,
            },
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

  const prompt = `PMF (Product-Market Fit) ontology context (do not output it):\n\n${ontologyText}\n\nINPUT TEXT:\n${text}\n\nTask — Two-Phase Extraction:\n\nPHASE 1 — Text Segmentation & Classification (internal, do not output separately):\n- Segment the input text into coherent semantic chunks (headings, paragraphs, concepts, claims, lists).\n- For each chunk, determine:\n  * Conceptual role: definition, claim, process, example, constraint, evidence, metric, or strategy\n  * Abstraction level: high (parent concept), mid (supporting idea), detail (specific point or implication)\n  * Topical gravity: does other text depend on this chunk?\n- Arrange chunks into a discourse hierarchy based on semantic containment, aboutness, and explanation flow.\n\nPHASE 2 — PMF Ontology Mapping (this is what you output):\n- Map each chunk to a PMF ontology node. For each node you MUST include:\n  * sourceChunk: the EXACT original text excerpt (verbatim quote) from the input that this node was derived from. This is critical for traceability.\n  * abstractionLevel: "high", "mid", or "detail"\n  * conceptualRole: the role identified in Phase 1\n- ProductMarketFit is the central/dominant node type. Use it as a nexus connecting Features, Personas, Metrics, Evidence, and Experiments.\n- Preferred node types by domain:\n  * PMF Central: ProductMarketFit, PMFEvidence, PMFScore\n  * Product: Product, Feature, UserStory, PainPoint, Benefit, Experiment, UsabilityTest, Prototype\n  * CRM: Lead, Contact, Account, Opportunity, SalesRep, Interaction\n  * GTM: GTMStrategy, SalesPlay, ChannelPartner, Budget\n  * Marketing: Channel, Campaign, Touchpoint, CreativeAsset, AttributionModel\n  * Research: Geography, Industry, CompanyProfile, PersonProfile, Survey, Dataset, DataSource\n  * Core: Actor, Person, Organization, Role, Process, Activity, Artifact, Metric, State, Event\n- Use stable IRIs: urn:pmf:<kind>:<hash> style derived from label.\n- Use ontology predicates: contributesToPMF, hasEvidence, evidenceSupports, hasPMFScore, measuredBy, addresses, satisfies, testedBy, elicitedFrom, playsRole, worksAt, ownsOpportunity, assignedTo, hasInteraction, definesPlay, allocatesBudget, runsCampaign, occursOn, usedIn, locatedIn, operatesIn, hasRespondent, providedBy, performedBy, hasOutcome, records.\n- Keep it concise: under ~25 nodes unless the text truly requires more.\n- In "summary", describe the discourse structure discovered (hierarchy of concepts) and key PMF relationships.\n\nReturn JSON only.`;

  const resp = await openai.chat.completions.create({
    model: "gpt-5.2",
    messages: [
      { role: "system", content: system },
      { role: "user", content: prompt },
    ],
    response_format: {
      type: "json_schema",
      json_schema: {
        name: "owl_extract",
        schema,
        strict: true,
      },
    },
    max_completion_tokens: 8000,
  });

  const content = resp.choices[0]?.message?.content ?? "{}";
  let parsed: {
    nodes: Array<{
      iri: string;
      label: string;
      type: OwlType;
      description?: string;
      sourceChunk?: string;
      abstractionLevel?: string;
      conceptualRole?: string;
    }>;
    edges: Array<{
      fromNodeIri: string;
      predicate: string;
      toNodeIri: string;
      confidence?: number;
      evidence?: string;
    }>;
    summary?: string;
  };
  try {
    parsed = JSON.parse(content);
  } catch {
    console.error("LLM returned truncated JSON, attempting recovery...");
    const nodesMatch = content.match(/"nodes"\s*:\s*\[([\s\S]*?)(?:\]\s*,|\]$)/);
    if (nodesMatch) {
      try {
        let fixedJson = content;
        if (!fixedJson.trimEnd().endsWith('}')) {
          const lastComplete = fixedJson.lastIndexOf('}');
          if (lastComplete > 0) {
            fixedJson = fixedJson.substring(0, lastComplete + 1);
            if (!fixedJson.includes('"edges"')) {
              fixedJson = fixedJson.replace(/,?\s*$/, '') + ', "edges": [], "summary": "Partial extraction"}';
            }
            if (!fixedJson.trimEnd().endsWith('}')) {
              fixedJson += '}';
            }
          }
        }
        parsed = JSON.parse(fixedJson);
      } catch {
        parsed = { nodes: [], edges: [], summary: "JSON recovery failed" };
      }
    } else {
      parsed = { nodes: [], edges: [], summary: "Empty extraction" };
    }
  }
  return parsed;
}

async function llmDescribeImage(base64Data: string): Promise<string> {
  const resp = await openai.chat.completions.create({
    model: "gpt-5.2",
    messages: [
      {
        role: "user",
        content: [
          {
            type: "text",
            text: "Describe this image in detail. Extract any text, diagrams, relationships, entities, concepts, or knowledge that could be mapped to a knowledge graph. Be thorough.",
          },
          {
            type: "image_url",
            image_url: { url: `data:image/png;base64,${base64Data}` },
          },
        ],
      },
    ],
    max_completion_tokens: 1500,
  });
  return resp.choices[0]?.message?.content ?? "";
}

async function llmTranscribeVoice(base64Data: string): Promise<string> {
  // For voice, we'll use a text description since OpenAI's audio API requires different handling
  // In production, you'd use Whisper API with proper audio file handling
  return `[Voice input received - ${base64Data.length} characters of base64 data. Please paste the transcript or text content instead for accurate processing.]`;
}

export async function registerRoutes(httpServer: Server, app: Express): Promise<Server> {
  await seedIfEmpty();

  // Conversations - now with type filter
  app.get(api.conversations.list.path, async (req, res) => {
    const typeFilter = typeof req.query.type === "string" ? req.query.type : undefined;
    let rows = await storage.listConversations();
    if (typeFilter) {
      rows = rows.filter((c) => c.type === typeFilter);
    }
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
      const convo = await storage.createConversation({
        title: input.title || "New Chat",
        type: input.type || "query",
      });
      res.status(201).json(convo);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json(zodErrorTo400(err));
      }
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

  // SSE message send - handles both query and analyze modes
  app.post(api.conversations.sendMessage.path, async (req, res) => {
    const conversationId = Number(req.params.id);
    const convo = await storage.getConversation(conversationId);
    if (!convo) return res.status(404).json({ message: "Conversation not found" });

    let input: { content?: string; multimedia?: { type: string; data: string; filename?: string } };
    try {
      input = api.conversations.sendMessage.input.parse(req.body);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json(zodErrorTo400(err));
      }
      throw err;
    }

    // Process multimedia if present
    let contentToProcess = input.content || "";
    let sourceLabel = "user-input";

    if (input.multimedia) {
      if (input.multimedia.type === "image") {
        const imageDesc = await llmDescribeImage(input.multimedia.data);
        contentToProcess += `\n\n[Image Analysis]:\n${imageDesc}`;
        sourceLabel = input.multimedia.filename || "uploaded-image";
      } else if (input.multimedia.type === "voice") {
        const transcript = await llmTranscribeVoice(input.multimedia.data);
        contentToProcess += `\n\n[Voice Transcript]:\n${transcript}`;
        sourceLabel = "voice-recording";
      } else if (input.multimedia.type === "file") {
        // File data is base64, decode it
        const decoded = Buffer.from(input.multimedia.data, "base64").toString("utf8");
        contentToProcess += `\n\n[File Content - ${input.multimedia.filename}]:\n${decoded}`;
        sourceLabel = input.multimedia.filename || "uploaded-file";
      }
    }

    if (!contentToProcess.trim()) {
      return res.status(400).json({ message: "No content provided" });
    }

    await storage.createMessage({ conversationId, role: "user", content: contentToProcess });

    const history = await storage.listMessages(conversationId);
    const ontology = await storage.getOntology();
    const ontologyText = ontology?.rawText ?? "";

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    const isAnalyzeMode = convo.type === "analyze";

    if (isAnalyzeMode) {
      // Analyze mode: extract nodes/edges and provide summary
      res.write(`data: ${JSON.stringify({ type: "token", content: "Analyzing content and extracting knowledge graph elements...\n\n" })}\n\n`);

      try {
        const extracted = await llmExtractTriples(contentToProcess, ontologyText);

        // Upsert nodes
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
          } catch {
            // ignore duplicates
          }
        }

        // Create edges
        const existingEdges = await storage.listEdges();
        const existingKey = new Set(
          existingEdges.map((e) => `${e.fromNodeIri}|${e.predicate}|${e.toNodeIri}`),
        );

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
              evidence: e.evidence ?? `Source: ${sourceLabel}`,
            });
            existingKey.add(key);
            createdEdges++;
          } catch {
            // ignore
          }
        }

        const summary = extracted.summary || "Analysis complete.";
        const fullResponse = `**Embedded ${createdNodes} new nodes and ${createdEdges} new edges into the knowledge graph.**\n\n### Analysis Summary\n${summary}\n\n### Extracted Nodes\n${extracted.nodes.map((n) => `- **${n.label}** (${n.type}): ${n.description || "No description"}`).join("\n")}\n\n### New Relationships\n${extracted.edges.map((e) => `- ${e.fromNodeIri.split(":").pop()} → *${e.predicate}* → ${e.toNodeIri.split(":").pop()}`).join("\n")}`;

        // Stream the response
        const words = fullResponse.split(" ");
        for (const word of words) {
          res.write(`data: ${JSON.stringify({ type: "token", content: word + " " })}\n\n`);
        }

        // Store the message with analysis summary
        await storage.createMessage({
          conversationId,
          role: "assistant",
          content: fullResponse,
          analysisSummary: summary,
        });

        res.write(`data: ${JSON.stringify({ type: "summary", createdNodes, createdEdges, summary })}\n\n`);
        res.write(`data: ${JSON.stringify({ type: "done" })}\n\n`);
      } catch (err: any) {
        res.write(`data: ${JSON.stringify({ type: "error", message: err?.message || "Analysis failed" })}\n\n`);
      }
    } else {
      // Query mode: answer questions using full graph data
      const graphSnapshot = await storage.getGraphSnapshot();
      const graphContext = buildGraphContext(graphSnapshot.nodes, graphSnapshot.edges);

      const system = `You are an AI analyst with direct access to a PMF (Product-Market Fit) knowledge graph. The complete graph data is provided below. You can fetch, filter, analyze, summarize, and cross-reference any data in the graph. When the user asks you to list, count, fetch, or analyze anything, use the graph data below to give precise, data-driven answers with specific node names, relationships, and evidence. Always cite exact node labels and relationship predicates from the data. Be thorough, specific, and analytical.`;

      const messagesForModel = [
        { role: "system" as const, content: system },
        {
          role: "system" as const,
          content: graphContext,
        },
        ...(ontologyText ? [{
          role: "system" as const,
          content: `Ontology reference:\n${ontologyText.slice(0, 4000)}`,
        }] : []),
        ...history.map((m) => ({
          role: (m.role === "assistant" ? "assistant" : "user") as "user" | "assistant",
          content: m.content,
        })),
      ];

      const stream = await openai.chat.completions.create({
        model: "gpt-5.2",
        messages: messagesForModel,
        stream: true,
        max_completion_tokens: 4000,
      });

      let full = "";
      for await (const chunk of stream) {
        const delta = chunk.choices[0]?.delta?.content ?? "";
        if (!delta) continue;
        full += delta;
        res.write(`data: ${JSON.stringify({ type: "token", content: delta })}\n\n`);
      }

      await storage.createMessage({ conversationId, role: "assistant", content: full });
      res.write(`data: ${JSON.stringify({ type: "done" })}\n\n`);
    }

    res.end();
  });

  // Ontology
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
      if (err instanceof z.ZodError) {
        return res.status(400).json(zodErrorTo400(err));
      }
      throw err;
    }
  });

  // Graph
  app.get(api.graph.snapshot.path, async (_req, res) => {
    const snap = await storage.getGraphSnapshot();
    res.json(snap);
  });

  // Parse text into nodes/edges using ontology
  app.post(api.graph.parse.path, async (req, res) => {
    let input: { text?: string; sourceLabel?: string; multimedia?: { type: string; data: string; filename?: string } };
    try {
      input = api.graph.parse.input.parse(req.body);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }

    let textToProcess = input.text || "";

    // Handle multimedia
    if (input.multimedia) {
      if (input.multimedia.type === "image") {
        const imageDesc = await llmDescribeImage(input.multimedia.data);
        textToProcess += `\n\n[Image Analysis]:\n${imageDesc}`;
      } else if (input.multimedia.type === "file") {
        const decoded = Buffer.from(input.multimedia.data, "base64").toString("utf8");
        textToProcess += `\n\n[File Content]:\n${decoded}`;
      }
    }

    if (!textToProcess.trim()) {
      return res.status(400).json({ message: "No content to parse" });
    }

    const ontology = await storage.getOntology();
    const ontologyText = ontology?.rawText ?? "";

    const extracted = await llmExtractTriples(textToProcess, ontologyText);

    // Upsert nodes by iri (unique)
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
      } catch {
        // ignore duplicates or invalid
      }
    }

    // Create edges (no uniqueness constraints; basic de-dupe in memory)
    const existingEdges = await storage.listEdges();
    const existingKey = new Set(
      existingEdges.map((e) => `${e.fromNodeIri}|${e.predicate}|${e.toNodeIri}`),
    );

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
      } catch {
        // ignore
      }
    }

    res.json({
      createdNodes,
      createdEdges,
      summary: extracted.summary || "Extraction complete.",
    });
  });

  return httpServer;
}
