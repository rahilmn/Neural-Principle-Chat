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
// Users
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
    type: text("type").default("query").notNull(), // 'query' | 'analyze'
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
    analysisSummary: text("analysis_summary"), // For assistant responses in analyze mode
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
// Graph Storage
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
    type: text("type").notNull(),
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
    confidence: integer("confidence"),
    evidence: text("evidence"),
    createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  },
  (t) => ({
    fromIdx: index("graph_edges_from_idx").on(t.fromNodeIri),
    toIdx: index("graph_edges_to_idx").on(t.toNodeIri),
    predIdx: index("graph_edges_predicate_idx").on(t.predicate),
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

export type OntologyDocument = typeof ontologyDocuments.$inferSelect;
export type GraphNode = typeof graphNodes.$inferSelect;
export type GraphEdge = typeof graphEdges.$inferSelect;

export type CreateOntologyDocumentRequest = z.infer<typeof insertOntologyDocumentSchema>;
export type CreateGraphNodeRequest = z.infer<typeof insertGraphNodeSchema>;
export type CreateGraphEdgeRequest = z.infer<typeof insertGraphEdgeSchema>;

export type UpdateGraphNodeRequest = Partial<z.infer<typeof insertGraphNodeSchema>>;

export interface GraphSnapshotResponse {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export interface ParseIntoOwlRequest {
  text?: string;
  sourceLabel?: string;
  multimedia?: {
    type: "image" | "voice" | "file";
    data: string; // base64
    filename?: string;
  };
}

export interface ParseIntoOwlResponse {
  createdNodes: number;
  createdEdges: number;
  summary: string;
}

export const OWL_TYPES = [
  "ProductMarketFit",
  "PMFEvidence",
  "PMFScore",
  "Product",
  "ProductVersion",
  "Feature",
  "UserStory",
  "PainPoint",
  "Benefit",
  "Experiment",
  "UsabilityTest",
  "Prototype",
  "Actor",
  "Person",
  "Organization",
  "Role",
  "Process",
  "Activity",
  "Artifact",
  "Metric",
  "State",
  "Event",
  "Lead",
  "Contact",
  "Account",
  "Opportunity",
  "SalesRep",
  "Interaction",
  "GTMStrategy",
  "SalesPlay",
  "ChannelPartner",
  "Budget",
  "Channel",
  "Campaign",
  "Touchpoint",
  "CreativeAsset",
  "AttributionModel",
  "Geography",
  "Industry",
  "CompanyProfile",
  "PersonProfile",
  "Survey",
  "Dataset",
  "DataSource",
] as const;

export type OwlType = (typeof OWL_TYPES)[number];
export const owlTypeSchema = z.enum(OWL_TYPES);

export const parseIntoOwlRequestSchema = z.object({
  text: z.string().optional(),
  sourceLabel: z.string().optional(),
  multimedia: z.object({
    type: z.enum(["image", "voice", "file"]),
    data: z.string(),
    filename: z.string().optional(),
  }).optional(),
});
