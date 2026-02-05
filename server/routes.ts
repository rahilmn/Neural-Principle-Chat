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
import { readFile } from "node:fs/promises";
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
  return `urn:np:${kind}:${h}`;
}

async function seedIfEmpty() {
  const existingOntology = await storage.getOntology();
  if (!existingOntology) {
    const rawText = await readFile(
      "attached_assets/Pasted--NeuralPrinciples-Ontology-Full-Cascade-A-complete-casc_1770270244159.txt",
      "utf8",
    );
    await storage.upsertOntology({
      title: "NeuralPrinciples Ontology — Full Cascade",
      sourceFilename:
        "Pasted--NeuralPrinciples-Ontology-Full-Cascade-A-complete-casc_1770270244159.txt",
      rawText,
    });
  }

  const graph = await storage.getGraphSnapshot();
  if (graph.nodes.length === 0) {
    const top: Array<{ label: string; type: OwlType; description: string }> = [
      {
        label: "Agent",
        type: "Agent",
        description: "Cognitive agent (automated or human-in-the-loop).",
      },
      { label: "Sensing", type: "Sensing", description: "Raw input events." },
      { label: "Perceiving", type: "Perceiving", description: "Structured extractions." },
      { label: "Feeling", type: "Feeling", description: "Appraisals (salience/valence/risk)." },
      { label: "Thinking", type: "Thinking", description: "Beliefs, plans, hypotheses." },
      { label: "Actions", type: "Actions", description: "Executed/planned outputs." },
      { label: "Plasticity", type: "Plasticity", description: "Learning events/model updates." },
      { label: "Entity", type: "Entity", description: "Superclass for domain entities." },
      { label: "Signal", type: "Signal", description: "External informational artifact." },
      { label: "Artifact", type: "Artifact", description: "Raw or processed documents." },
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
      ["Agent", "senses", "Sensing"],
      ["Sensing", "producesPerception", "Perceiving"],
      ["Perceiving", "appraises", "Feeling"],
      ["Feeling", "inspiresThinking", "Thinking"],
      ["Thinking", "generatesAction", "Actions"],
      ["Actions", "triggersLearning", "Plasticity"],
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
        evidence: "Seeded from NeuralPrinciples cascade.",
      });
    }

    const convoList = await storage.listConversations();
    if (convoList.length === 0) {
      const convo = await storage.createConversation({ title: "NeuralPrinciples Session" });
      await storage.createMessage({
        conversationId: convo.id,
        role: "assistant",
        content:
          "Paste text or upload files in the left panel. I will extract OWL-like nodes/edges aligned to Sensing/Perceiving/Feeling/Thinking/Actions/Plasticity and update the graph.",
      });
    }
  }
}

async function llmExtractTriples(text: string, ontologyText: string) {
  const system =
    "You extract a small, useful OWL-aligned graph from text. Output STRICT JSON only.";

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
              enum: [
                "Agent",
                "Sensing",
                "Perceiving",
                "Feeling",
                "Thinking",
                "Actions",
                "Plasticity",
                "Entity",
                "Artifact",
                "Signal",
                "BeliefState",
                "Hypothesis",
                "LearningEvent",
                "ModelVersion",
              ],
            },
            description: { type: "string" },
            data: { type: "object" },
          },
          required: ["iri", "label", "type"],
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
          required: ["fromNodeIri", "predicate", "toNodeIri"],
        },
      },
      notes: { type: "string" },
    },
    required: ["nodes", "edges"],
  } as const;

  const prompt = `NeuralPrinciples ontology context (do not output it):\n\n${ontologyText}\n\nINPUT TEXT:\n${text}\n\nTask:\n- Create a small set of graph nodes/edges aligned to the ontology.\n- Prefer the six principle types when applicable: Sensing, Perceiving, Feeling, Thinking, Actions, Plasticity.\n- Use stable IRIs. If none given, create urn:np:<kind>:<hash> style IRIs derived from label.\n- Add edges using ontology-like predicates such as producesPerception, appraises, inspiresThinking, generatesAction, triggersLearning, aboutEntity, mentionsEntity, derivedFromSignal, hasSupportingSignal.\n- Keep it concise: under ~25 nodes unless the text truly requires more.\n\nReturn JSON only.`;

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
    max_completion_tokens: 2500,
  });

  const content = resp.choices[0]?.message?.content ?? "{}";
  const parsed = JSON.parse(content) as {
    nodes: Array<{
      iri: string;
      label: string;
      type: OwlType;
      description?: string;
      data?: Record<string, unknown>;
    }>;
    edges: Array<{
      fromNodeIri: string;
      predicate: string;
      toNodeIri: string;
      confidence?: number;
      evidence?: string;
    }>;
    notes?: string;
  };

  return parsed;
}

export async function registerRoutes(httpServer: Server, app: Express): Promise<Server> {
  await seedIfEmpty();

  // Conversations
  app.get(api.conversations.list.path, async (_req, res) => {
    const rows = await storage.listConversations();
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
      const convo = await storage.createConversation({ title: input.title || "New Chat" });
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

  // SSE message send
  app.post(api.conversations.sendMessage.path, async (req, res) => {
    const conversationId = Number(req.params.id);
    const convo = await storage.getConversation(conversationId);
    if (!convo) return res.status(404).json({ message: "Conversation not found" });

    let input: { content: string };
    try {
      input = api.conversations.sendMessage.input.parse(req.body);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json(zodErrorTo400(err));
      }
      throw err;
    }

    await storage.createMessage({ conversationId, role: "user", content: input.content });

    const history = await storage.listMessages(conversationId);
    const ontology = await storage.getOntology();
    const ontologyText = ontology?.rawText ?? "";

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    const system =
      "You are an AI assistant. When the user provides information, you should propose OWL-aligned nodes/edges consistent with the NeuralPrinciples Ontology (Sensing, Perceiving, Feeling, Thinking, Actions, Plasticity) and keep a clear, helpful chat response.";

    const messagesForModel = [
      { role: "system" as const, content: system },
      {
        role: "system" as const,
        content: `Ontology reference (do not quote in full):\n${ontologyText.slice(0, 12000)}`,
      },
      ...history.map((m) => ({
        role: (m.role === "assistant" ? "assistant" : "user") as "user" | "assistant",
        content: m.content,
      })),
    ];

    const stream = await openai.chat.completions.create({
      model: "gpt-5.2",
      messages: messagesForModel,
      stream: true,
      max_completion_tokens: 1500,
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

  app.get(api.graph.nodes.list.path, async (req, res) => {
    const type = typeof req.query.type === "string" ? req.query.type : undefined;
    const q = typeof req.query.q === "string" ? req.query.q : undefined;
    const rows = await storage.listNodes({ type, q });
    res.json(rows);
  });

  app.post(api.graph.nodes.create.path, async (req, res) => {
    try {
      const input = api.graph.nodes.create.input.extend({
        type: owlTypeSchema,
      }).parse(req.body);
      const row = await storage.createNode(input);
      res.status(201).json(row);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  app.patch(api.graph.nodes.update.path, async (req, res) => {
    const id = Number(req.params.id);
    const existing = (await storage.listNodes()).find((n) => n.id === id);
    if (!existing) return res.status(404).json({ message: "Node not found" });

    try {
      const updates = api.graph.nodes.update.input
        .extend({ type: owlTypeSchema.optional() })
        .parse(req.body);
      const row = await storage.updateNode(id, updates);
      res.json(row);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  app.delete(api.graph.nodes.delete.path, async (req, res) => {
    const id = Number(req.params.id);
    const existing = (await storage.listNodes()).find((n) => n.id === id);
    if (!existing) return res.status(404).json({ message: "Node not found" });
    await storage.deleteNode(id);
    res.status(204).send();
  });

  app.get(api.graph.edges.list.path, async (req, res) => {
    const from = typeof req.query.from === "string" ? req.query.from : undefined;
    const to = typeof req.query.to === "string" ? req.query.to : undefined;
    const predicate =
      typeof req.query.predicate === "string" ? req.query.predicate : undefined;
    const rows = await storage.listEdges({ from, to, predicate });
    res.json(rows);
  });

  app.post(api.graph.edges.create.path, async (req, res) => {
    try {
      const input = api.graph.edges.create.input.parse(req.body);
      const row = await storage.createEdge(input);
      res.status(201).json(row);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  app.delete(api.graph.edges.delete.path, async (req, res) => {
    const id = Number(req.params.id);
    const edges = await storage.listEdges();
    if (!edges.find((e) => e.id === id)) {
      return res.status(404).json({ message: "Edge not found" });
    }
    await storage.deleteEdge(id);
    res.status(204).send();
  });

  // Parse text into nodes/edges using ontology
  app.post(api.graph.parse.path, async (req, res) => {
    let input: { text: string; sourceLabel?: string };
    try {
      input = api.graph.parse.input.parse(req.body);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }

    const ontology = await storage.getOntology();
    const ontologyText = ontology?.rawText ?? "";

    const extracted = await llmExtractTriples(input.text, ontologyText);

    // Upsert nodes by iri (unique)
    let createdNodes = 0;
    for (const n of extracted.nodes) {
      try {
        owlTypeSchema.parse(n.type);
        await storage.createNode({
          iri: n.iri || stableIri("node", n.label),
          label: n.label,
          type: n.type,
          description: n.description ?? null,
          data: n.data ?? {},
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
      notes: extracted.notes,
    });
  });

  return httpServer;
}
