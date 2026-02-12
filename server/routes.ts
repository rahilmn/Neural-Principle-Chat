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
  parseIntoOwlRequestSchema,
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
import { runIngestionAgent } from "./ingestion-agent";
import { fetchAllFeeds, embedNewArticles, fetchAndEmbed, getFeedStatus, startPeriodicFetch, seedDefaultFeeds } from "./rss-feed";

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

export async function registerRoutes(httpServer: Server, app: Express): Promise<Server> {
  await seedIfEmpty();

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
  app.get(api.graph.snapshot.path, async (_req, res) => {
    const snap = await storage.getGraphSnapshot();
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
  app.get("/api/companies", async (_req, res) => {
    const rows = await storage.listCompanies();
    res.json(rows);
  });

  app.get("/api/companies/:id", async (req, res) => {
    const id = Number(req.params.id);
    const row = await storage.getCompany(id);
    if (!row) return res.status(404).json({ message: "Company not found" });
    res.json(row);
  });

  app.post("/api/companies", async (req, res) => {
    try {
      const input = insertCompanySchema.parse(req.body);
      const iri = stableIri("Company", input.name);
      const company = await storage.createCompany({ ...input, graphNodeIri: iri });
      try {
        await storage.createNode({ iri, label: input.name, type: "Company", description: `${input.industry || ""} company${input.hqCountry ? ` in ${input.hqCountry}` : ""}`.trim(), domainModule: "pw-core", data: { companyId: company.id } });
      } catch { /* graph node may already exist */ }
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
    res.json(updated);
  });

  app.delete("/api/companies/:id", async (req, res) => {
    const id = Number(req.params.id);
    await storage.deleteCompany(id);
    res.status(204).send();
  });

  // ==================== CRM: Contacts ====================
  app.get("/api/contacts", async (req, res) => {
    const companyId = req.query.companyId ? Number(req.query.companyId) : undefined;
    const rows = await storage.listContacts(companyId);
    res.json(rows);
  });

  app.get("/api/contacts/:id", async (req, res) => {
    const id = Number(req.params.id);
    const row = await storage.getContact(id);
    if (!row) return res.status(404).json({ message: "Contact not found" });
    res.json(row);
  });

  app.post("/api/contacts", async (req, res) => {
    try {
      const input = insertContactSchema.parse(req.body);
      const iri = stableIri("Contact", input.name + (input.email || ""));
      const contact = await storage.createContact({ ...input, graphNodeIri: iri });
      try {
        await storage.createNode({ iri, label: input.name, type: "Contact", description: `${input.designation || ""} ${input.department ? `(${input.department})` : ""}`.trim(), domainModule: "pw-crm", data: { contactId: contact.id } });
        if (input.companyId) {
          const company = await storage.getCompany(input.companyId);
          if (company?.graphNodeIri) {
            await storage.createEdge({ fromNodeIri: company.graphNodeIri, predicate: "hasContact", toNodeIri: iri, confidence: 100, evidence: "CRM linkage" });
          }
        }
      } catch { /* ignore */ }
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
    const updated = await storage.updateContact(id, req.body);
    res.json(updated);
  });

  app.delete("/api/contacts/:id", async (req, res) => {
    const id = Number(req.params.id);
    await storage.deleteContact(id);
    res.status(204).send();
  });

  // ==================== CRM: Deals ====================
  app.get("/api/deals", async (req, res) => {
    const companyId = req.query.companyId ? Number(req.query.companyId) : undefined;
    const rows = await storage.listDeals(companyId);
    res.json(rows);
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
      const deal = await storage.createDeal({ ...input, graphNodeIri: iri });
      try {
        await storage.createNode({ iri, label: input.title, type: "Deal", description: `${input.stage} deal${input.brand ? ` for ${input.brand}` : ""}`, domainModule: "pw-crm", data: { dealId: deal.id } });
        if (input.companyId) {
          const company = await storage.getCompany(input.companyId);
          if (company?.graphNodeIri) {
            await storage.createEdge({ fromNodeIri: iri, predicate: "convertsToDeal", toNodeIri: company.graphNodeIri, confidence: 100, evidence: "CRM deal linkage" });
          }
        }
      } catch { /* ignore */ }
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
    res.json(updated);
  });

  app.delete("/api/deals/:id", async (req, res) => {
    const id = Number(req.params.id);
    await storage.deleteDeal(id);
    res.status(204).send();
  });

  // ==================== CRM: Campaigns ====================
  app.get("/api/campaigns", async (_req, res) => {
    const rows = await storage.listCampaigns();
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
      const campaign = await storage.createCampaign({ ...input, graphNodeIri: iri });
      try {
        await storage.createNode({ iri, label: input.name, type: "Campaign", description: `${input.channel || ""} campaign${input.brand ? ` for ${input.brand}` : ""}`.trim(), domainModule: "pw-crm", data: { campaignId: campaign.id } });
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
    res.json(updated);
  });

  app.delete("/api/campaigns/:id", async (req, res) => {
    const id = Number(req.params.id);
    await storage.deleteCampaign(id);
    res.status(204).send();
  });

  // ==================== CRM: Engagement Events ====================
  app.get("/api/engagement-events", async (req, res) => {
    const contactId = req.query.contactId ? Number(req.query.contactId) : undefined;
    const rows = await storage.listEngagementEvents(contactId);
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
    const rows = await storage.listStatements(entityId, entityType);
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
    const articles = await storage.listRssArticles({ status, topic });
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

  app.get(api.rss.feeds.path, async (_req, res) => {
    const feeds = await storage.listRssFeeds();
    res.json(feeds);
  });

  app.post(api.rss.feeds.path, async (req, res) => {
    try {
      const feed = await storage.createRssFeed(req.body);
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

  return httpServer;
}
