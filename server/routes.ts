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

    // Create default conversations for both modes
    const convoList = await storage.listConversations();
    if (convoList.length === 0) {
      const queryConvo = await storage.createConversation({ title: "Query Session", type: "query" });
      await storage.createMessage({
        conversationId: queryConvo.id,
        role: "assistant",
        content:
          "Ask me questions about the NeuralPrinciples knowledge graph. I can help you explore entities, relationships, and patterns in the ontology.",
      });

      const analyzeConvo = await storage.createConversation({ title: "Embed Session", type: "analyze" });
      await storage.createMessage({
        conversationId: analyzeConvo.id,
        role: "assistant",
        content:
          "Paste text, upload files, images, or voice recordings. I will analyze the content, extract OWL-aligned nodes/edges (Sensing/Perceiving/Feeling/Thinking/Actions/Plasticity), and update the knowledge graph.",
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
            data: { 
              type: "object",
              properties: {},
              additionalProperties: false
            },
          },
          required: ["iri", "label", "type", "description", "data"],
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

  const prompt = `NeuralPrinciples ontology context (do not output it):\n\n${ontologyText}\n\nINPUT TEXT:\n${text}\n\nTask:\n- Create a small set of graph nodes/edges aligned to the ontology.\n- Prefer the six principle types when applicable: Sensing, Perceiving, Feeling, Thinking, Actions, Plasticity.\n- Use stable IRIs. If none given, create urn:np:<kind>:<hash> style IRIs derived from label.\n- Add edges using ontology-like predicates such as producesPerception, appraises, inspiresThinking, generatesAction, triggersLearning, aboutEntity, mentionsEntity, derivedFromSignal, hasSupportingSignal.\n- Keep it concise: under ~25 nodes unless the text truly requires more.\n- In "summary", provide a brief analysis of what was extracted and key relationships discovered.\n\nReturn JSON only.`;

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
    summary?: string;
  };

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
            await storage.createNode({
              iri: n.iri || stableIri("node", n.label),
              label: n.label,
              type: n.type,
              description: n.description ?? null,
              data: n.data ?? {},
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
      // Query mode: answer questions about the graph
      const graphSnapshot = await storage.getGraphSnapshot();
      const graphContext = `Current graph has ${graphSnapshot.nodes.length} nodes and ${graphSnapshot.edges.length} edges.\nNode types: ${[...new Set(graphSnapshot.nodes.map((n) => n.type))].join(", ")}\nSample nodes: ${graphSnapshot.nodes.slice(0, 10).map((n) => `${n.label} (${n.type})`).join(", ")}`;

      const system = `You are an AI assistant helping users explore and query a NeuralPrinciples knowledge graph. The graph follows an OWL ontology with six core principles: Sensing, Perceiving, Feeling, Thinking, Actions, and Plasticity. Answer questions about the graph structure, relationships, and content. Be helpful and informative.\n\n${graphContext}`;

      const messagesForModel = [
        { role: "system" as const, content: system },
        {
          role: "system" as const,
          content: `Ontology reference:\n${ontologyText.slice(0, 8000)}`,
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
      summary: extracted.summary || "Extraction complete.",
    });
  });

  return httpServer;
}
