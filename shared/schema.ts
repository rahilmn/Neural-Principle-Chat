import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// =========================
// Users (kept from template)
// =========================
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

// =========================
// Chat: Conversations/Messages
// =========================
export const conversations = pgTable(
  "conversations",
  {
    id: serial("id").primaryKey(),
    title: text("title").notNull(),
    createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  },
  (t) => ({
    createdAtIdx: index("conversations_created_at_idx").on(t.createdAt),
  })
);

export const messages = pgTable(
  "messages",
  {
    id: serial("id").primaryKey(),
    conversationId: integer("conversation_id")
      .notNull()
      .references(() => conversations.id, { onDelete: "cascade" }),
    role: text("role").notNull(), // 'user' | 'assistant' | 'system'
    content: text("content").notNull(),
    createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  },
  (t) => ({
    convIdx: index("messages_conversation_id_idx").on(t.conversationId),
    createdAtIdx: index("messages_created_at_idx").on(t.createdAt),
  })
);

export const insertConversationSchema = createInsertSchema(conversations).omit({
  id: true,
  createdAt: true,
});
export const insertMessageSchema = createInsertSchema(messages).omit({
  id: true,
  createdAt: true,
});

export type Conversation = typeof conversations.$inferSelect;
export type Message = typeof messages.$inferSelect;
export type CreateConversationRequest = z.infer<typeof insertConversationSchema>;
export type CreateMessageRequest = z.infer<typeof insertMessageSchema>;

export type ConversationsListResponse = Conversation[];
export type ConversationWithMessagesResponse = Conversation & { messages: Message[] };

// =========================
// OWL/NeuralPrinciples knowledge graph-ish storage
// (kept lightweight: store ontology text + extracted JSON)
// =========================
export const ontologyDocuments = pgTable(
  "ontology_documents",
  {
    id: serial("id").primaryKey(),
    title: text("title").notNull(),
    sourceFilename: text("source_filename"),
    rawText: text("raw_text").notNull(),
    createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  },
  (t) => ({
    createdAtIdx: index("ontology_documents_created_at_idx").on(t.createdAt),
  })
);

export const graphNodes = pgTable(
  "graph_nodes",
  {
    id: serial("id").primaryKey(),
    iri: text("iri").notNull().unique(),
    label: text("label"),
    type: text("type").notNull(), // e.g. Agent, Sensing, Perceiving, Feeling, Thinking, Actions, Plasticity, Entity...
    description: text("description"),
    data: jsonb("data").$type<Record<string, unknown>>().default({}).notNull(),
    createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  },
  (t) => ({
    typeIdx: index("graph_nodes_type_idx").on(t.type),
    labelIdx: index("graph_nodes_label_idx").on(t.label),
  })
);

export const graphEdges = pgTable(
  "graph_edges",
  {
    id: serial("id").primaryKey(),
    fromNodeIri: text("from_node_iri").notNull(),
    predicate: text("predicate").notNull(),
    toNodeIri: text("to_node_iri").notNull(),
    confidence: integer("confidence"), // 0..100 for UI friendliness
    evidence: text("evidence"),
    createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  },
  (t) => ({
    fromIdx: index("graph_edges_from_idx").on(t.fromNodeIri),
    toIdx: index("graph_edges_to_idx").on(t.toNodeIri),
    predIdx: index("graph_edges_predicate_idx").on(t.predicate),
  })
);

export const documents = pgTable(
  "documents",
  {
    id: serial("id").primaryKey(),
    filename: text("filename").notNull(),
    mimeType: text("mime_type").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    sha256: text("sha256").notNull().unique(),
    textContent: text("text_content"),
    createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  },
  (t) => ({
    createdAtIdx: index("documents_created_at_idx").on(t.createdAt),
  })
);

export const ingestions = pgTable(
  "ingestions",
  {
    id: serial("id").primaryKey(),
    documentId: integer("document_id")
      .notNull()
      .references(() => documents.id, { onDelete: "cascade" }),
    status: text("status").notNull(), // 'pending' | 'processing' | 'complete' | 'failed'
    error: text("error"),
    createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
    updatedAt: timestamp("updated_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  },
  (t) => ({
    docIdx: index("ingestions_document_id_idx").on(t.documentId),
    statusIdx: index("ingestions_status_idx").on(t.status),
  })
);

export const insertOntologyDocumentSchema = createInsertSchema(ontologyDocuments).omit({
  id: true,
  createdAt: true,
});
export const insertGraphNodeSchema = createInsertSchema(graphNodes).omit({
  id: true,
  createdAt: true,
});
export const insertGraphEdgeSchema = createInsertSchema(graphEdges).omit({
  id: true,
  createdAt: true,
});
export const insertDocumentSchema = createInsertSchema(documents).omit({
  id: true,
  createdAt: true,
});
export const insertIngestionSchema = createInsertSchema(ingestions).omit({
  id: true,
});

export type OntologyDocument = typeof ontologyDocuments.$inferSelect;
export type GraphNode = typeof graphNodes.$inferSelect;
export type GraphEdge = typeof graphEdges.$inferSelect;
export type Document = typeof documents.$inferSelect;
export type Ingestion = typeof ingestions.$inferSelect;

export type CreateOntologyDocumentRequest = z.infer<typeof insertOntologyDocumentSchema>;
export type CreateGraphNodeRequest = z.infer<typeof insertGraphNodeSchema>;
export type CreateGraphEdgeRequest = z.infer<typeof insertGraphEdgeSchema>;
export type CreateDocumentRequest = z.infer<typeof insertDocumentSchema>;
export type CreateIngestionRequest = z.infer<typeof insertIngestionSchema>;

export type UpdateGraphNodeRequest = Partial<z.infer<typeof insertGraphNodeSchema>>;
export type UpdateIngestionRequest = {
  status?: "pending" | "processing" | "complete" | "failed";
  error?: string | null;
};

export interface GraphSnapshotResponse {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export interface ParseIntoOwlRequest {
  text: string;
  sourceLabel?: string;
}

export interface ParseIntoOwlResponse {
  createdNodes: number;
  createdEdges: number;
  notes?: string;
}

export const OWL_TYPES = [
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
] as const;

export type OwlType = (typeof OWL_TYPES)[number];

export const owlTypeSchema = z.enum(OWL_TYPES);

export const parseIntoOwlRequestSchema = z.object({
  text: z.string().min(1),
  sourceLabel: z.string().optional(),
});
