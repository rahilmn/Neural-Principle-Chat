import { sql } from "drizzle-orm";
import {
  boolean,
  doublePrecision,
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
    type: text("type").default("query").notNull(),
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
    role: text("role").notNull(),
    content: text("content").notNull(),
    analysisSummary: text("analysis_summary"),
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
// Knowledge Graph (Universal)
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
    domainModule: text("domain_module"),
    data: jsonb("data").$type<Record<string, unknown>>().default({}).notNull(),
    createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  },
  (t) => ({
    typeIdx: index("graph_nodes_type_idx").on(t.type),
    labelIdx: index("graph_nodes_label_idx").on(t.label),
    domainIdx: index("graph_nodes_domain_module_idx").on(t.domainModule),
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
    data: string;
    filename?: string;
  };
}

export interface ParseIntoOwlResponse {
  createdNodes: number;
  createdEdges: number;
  summary: string;
}

// =========================
// CRM: Companies
// =========================
export const companies = pgTable(
  "companies",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    domain: text("domain"),
    industry: text("industry"),
    subIndustry: text("sub_industry"),
    revenue: text("revenue"),
    employeeCount: integer("employee_count"),
    hqCountry: text("hq_country"),
    hqCity: text("hq_city"),
    sourceSystem: text("source_system").default("manual"),
    confidenceScore: doublePrecision("confidence_score"),
    graphNodeIri: text("graph_node_iri"),
    data: jsonb("data").$type<Record<string, unknown>>().default({}).notNull(),
    isActive: boolean("is_active").default(true).notNull(),
    createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
    updatedAt: timestamp("updated_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  },
  (t) => ({
    nameIdx: index("companies_name_idx").on(t.name),
    industryIdx: index("companies_industry_idx").on(t.industry),
  })
);

export const insertCompanySchema = createInsertSchema(companies).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type Company = typeof companies.$inferSelect;
export type CreateCompanyRequest = z.infer<typeof insertCompanySchema>;

// =========================
// CRM: Contacts
// =========================
export const contacts = pgTable(
  "contacts",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    email: text("email"),
    designation: text("designation"),
    department: text("department"),
    personaType: text("persona_type"),
    companyId: integer("company_id").references(() => companies.id),
    linkedinUrl: text("linkedin_url"),
    phone: text("phone"),
    sourceSystem: text("source_system").default("manual"),
    graphNodeIri: text("graph_node_iri"),
    data: jsonb("data").$type<Record<string, unknown>>().default({}).notNull(),
    isActive: boolean("is_active").default(true).notNull(),
    createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
    updatedAt: timestamp("updated_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  },
  (t) => ({
    emailIdx: index("contacts_email_idx").on(t.email),
    companyIdx: index("contacts_company_id_idx").on(t.companyId),
  })
);

export const insertContactSchema = createInsertSchema(contacts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type Contact = typeof contacts.$inferSelect;
export type CreateContactRequest = z.infer<typeof insertContactSchema>;

// =========================
// CRM: Deals
// =========================
export const deals = pgTable(
  "deals",
  {
    id: serial("id").primaryKey(),
    title: text("title").notNull(),
    stage: text("stage").default("discovery").notNull(),
    value: text("value"),
    currency: text("currency").default("USD"),
    companyId: integer("company_id").references(() => companies.id),
    contactId: integer("contact_id").references(() => contacts.id),
    brand: text("brand"),
    probability: integer("probability"),
    expectedCloseDate: timestamp("expected_close_date"),
    graphNodeIri: text("graph_node_iri"),
    data: jsonb("data").$type<Record<string, unknown>>().default({}).notNull(),
    isActive: boolean("is_active").default(true).notNull(),
    createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
    updatedAt: timestamp("updated_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  },
  (t) => ({
    stageIdx: index("deals_stage_idx").on(t.stage),
    companyIdx: index("deals_company_id_idx").on(t.companyId),
  })
);

export const insertDealSchema = createInsertSchema(deals).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type Deal = typeof deals.$inferSelect;
export type CreateDealRequest = z.infer<typeof insertDealSchema>;

// =========================
// CRM: Campaigns
// =========================
export const campaigns = pgTable(
  "campaigns",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    brand: text("brand"),
    channel: text("channel"),
    status: text("status").default("draft").notNull(),
    audience: text("audience"),
    startDate: timestamp("start_date"),
    endDate: timestamp("end_date"),
    graphNodeIri: text("graph_node_iri"),
    data: jsonb("data").$type<Record<string, unknown>>().default({}).notNull(),
    isActive: boolean("is_active").default(true).notNull(),
    createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
    updatedAt: timestamp("updated_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  },
  (t) => ({
    statusIdx: index("campaigns_status_idx").on(t.status),
    brandIdx: index("campaigns_brand_idx").on(t.brand),
  })
);

export const insertCampaignSchema = createInsertSchema(campaigns).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type Campaign = typeof campaigns.$inferSelect;
export type CreateCampaignRequest = z.infer<typeof insertCampaignSchema>;

// =========================
// CRM: Engagement Events
// =========================
export const engagementEvents = pgTable(
  "engagement_events",
  {
    id: serial("id").primaryKey(),
    contactId: integer("contact_id").references(() => contacts.id),
    companyId: integer("company_id").references(() => companies.id),
    campaignId: integer("campaign_id").references(() => campaigns.id),
    eventType: text("event_type").notNull(),
    channel: text("channel"),
    occurredAt: timestamp("occurred_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
    data: jsonb("data").$type<Record<string, unknown>>().default({}).notNull(),
    createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  },
  (t) => ({
    contactIdx: index("engagement_events_contact_id_idx").on(t.contactId),
    eventTypeIdx: index("engagement_events_event_type_idx").on(t.eventType),
  })
);

export const insertEngagementEventSchema = createInsertSchema(engagementEvents).omit({
  id: true,
  createdAt: true,
});
export type EngagementEvent = typeof engagementEvents.$inferSelect;
export type CreateEngagementEventRequest = z.infer<typeof insertEngagementEventSchema>;

// =========================
// Statement Versioning
// =========================
export const statements = pgTable(
  "statements",
  {
    id: serial("id").primaryKey(),
    entityId: text("entity_id").notNull(),
    entityType: text("entity_type").notNull(),
    propertyName: text("property_name").notNull(),
    value: jsonb("value").notNull(),
    sourceSystem: text("source_system").default("manual").notNull(),
    confidenceScore: doublePrecision("confidence_score").default(1.0).notNull(),
    status: text("status").default("active").notNull(),
    validFrom: timestamp("valid_from").default(sql`CURRENT_TIMESTAMP`).notNull(),
    validTo: timestamp("valid_to"),
    supersededById: integer("superseded_by_id"),
    domainModule: text("domain_module"),
    createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  },
  (t) => ({
    entityIdx: index("statements_entity_idx").on(t.entityId, t.entityType),
    statusIdx: index("statements_status_idx").on(t.status),
    propertyIdx: index("statements_property_idx").on(t.propertyName),
  })
);

export const insertStatementSchema = createInsertSchema(statements).omit({
  id: true,
  createdAt: true,
});
export type Statement = typeof statements.$inferSelect;
export type CreateStatementRequest = z.infer<typeof insertStatementSchema>;

// =========================
// 8-Domain OWL Node Types
// =========================
export const OWL_TYPES = [
  // Domain 1: Market Intelligence
  "Industry",
  "Geography",
  "PorterForce",
  "PESTELFactor",
  "SWOTItem",
  "NewsArticle",
  "MarketSignal",
  // Domain 2: Company Intelligence
  "Company",
  "BusinessModelCanvas",
  "BusinessSignal",
  "SustainabilitySignal",
  "SupplyChainSignal",
  "CompanyReadinessScore",
  // Domain 3: Person Intelligence
  "PersonProfile",
  "WorkHistory",
  "WorkHistoryEntry",
  "PersonaMapping",
  "BigFiveProfile",
  "BigFiveTrait",
  "CommunicationStyle",
  "DomainExpertise",
  "DecisionPattern",
  // Domain 4: Product Intelligence
  "Brand",
  "Product",
  "Module",
  "Feature",
  "FeatureDiscovery",
  "BusinessAnalysis",
  "BRD",
  "FSD",
  "UserJourney",
  "UserStory",
  "Epic",
  "Deliverable",
  "Issue",
  "InformationArchitecture",
  "UIScreen",
  "PainPoint",
  "ValueClaim",
  // Domain 5: Sales Intelligence
  "Interaction",
  "DiscoveryCall",
  "DemoCall",
  "Meeting",
  "Transcript",
  "Objection",
  "CompetitorMention",
  "FeatureRequest",
  // Domain 6: PMF Layer
  "ICP",
  "ICPSegment",
  "Persona",
  "PMFMatrixCell",
  "TargetingRule",
  "SegmentationLogic",
  "MessagingPillar",
  // Domain 7: CRM Execution
  "FunnelStage",
  "Campaign",
  "Email",
  "CallLog",
  "Deal",
  "EngagementEvent",
  "Qualification",
  "DomainDeliverability",
  "Contact",
  "SequenceStep",
  "FollowUpRule",
  // Domain 8: ESG Intelligence
  "ESGDomain",
  "ESGCategory",
  "SDGTarget",
  "AssessmentNode",
  "MaturityLevel",
  "PerformanceIndicator",
  "EsgReadinessScore",
  // Cross-cutting
  "Organization",
  "Person",
  "Role",
  "Process",
  "Activity",
  "Metric",
  "Event",
  "Statement",
] as const;

export type OwlType = (typeof OWL_TYPES)[number];
export const owlTypeSchema = z.enum(OWL_TYPES);

export const DOMAIN_GROUPS: Record<string, string[]> = {
  "Market Intelligence": ["Industry", "Geography", "PorterForce", "PESTELFactor", "SWOTItem", "NewsArticle", "MarketSignal"],
  "Company Intelligence": ["Company", "BusinessModelCanvas", "BusinessSignal", "SustainabilitySignal", "SupplyChainSignal", "CompanyReadinessScore"],
  "Person Intelligence": ["PersonProfile", "WorkHistory", "WorkHistoryEntry", "PersonaMapping", "BigFiveProfile", "BigFiveTrait", "CommunicationStyle", "DomainExpertise", "DecisionPattern"],
  "Product Intelligence": ["Brand", "Product", "Module", "Feature", "FeatureDiscovery", "BusinessAnalysis", "BRD", "FSD", "UserJourney", "UserStory", "Epic", "Deliverable", "Issue", "InformationArchitecture", "UIScreen", "PainPoint", "ValueClaim"],
  "Sales Intelligence": ["Interaction", "DiscoveryCall", "DemoCall", "Meeting", "Transcript", "Objection", "CompetitorMention", "FeatureRequest"],
  "PMF Layer": ["ICP", "ICPSegment", "Persona", "PMFMatrixCell", "TargetingRule", "SegmentationLogic", "MessagingPillar"],
  "CRM Execution": ["FunnelStage", "Campaign", "Email", "CallLog", "Deal", "EngagementEvent", "Qualification", "DomainDeliverability", "Contact", "SequenceStep", "FollowUpRule"],
  "ESG Intelligence": ["ESGDomain", "ESGCategory", "SDGTarget", "AssessmentNode", "MaturityLevel", "PerformanceIndicator", "EsgReadinessScore"],
  "Cross-cutting": ["Organization", "Person", "Role", "Process", "Activity", "Metric", "Event", "Statement"],
};

export const ONTOLOGY_PREDICATES = [
  "contextualizesMarketFor",
  "hasIndustry",
  "hasGeography",
  "hasPorterForce",
  "hasPESTELFactor",
  "hasSWOTItem",
  "hasSignal",
  "informsSignal",
  "hasContact",
  "hasPersonProfile",
  "hasWorkHistory",
  "hasBigFiveProfile",
  "infersCommunicationStyle",
  "infersDomainExpertise",
  "infersDecisionPattern",
  "mapsToPersona",
  "hasProduct",
  "hasModule",
  "hasFeature",
  "hasUserStory",
  "hasEpic",
  "solvesPainPoint",
  "enablesValueClaim",
  "resonatesWithPersona",
  "hasTranscript",
  "extractsObjection",
  "extractsFeatureRequest",
  "linksToFeature",
  "aboutCompany",
  "mapsToICPSegment",
  "combinesProduct",
  "combinesSegment",
  "derivedFromPMF",
  "triggersCampaign",
  "sendsEmail",
  "targetsContact",
  "progressesThrough",
  "convertsToDeal",
  "feedsBackToPMF",
  "hasCategoryGroup",
  "contributesToSDG",
  "hasAssessmentNode",
  "meetsPerformanceIndicator",
  "hasCategoryMaturity",
  "enrichedByESG",
  "contributesToPMF",
  "hasEvidence",
  "measuredBy",
  "addresses",
  "performedBy",
  "belongsTo",
  "relatedTo",
] as const;

export type OntologyPredicate = (typeof ONTOLOGY_PREDICATES)[number];

export const DEAL_STAGES = [
  "discovery",
  "proposal_requested",
  "proposal_shared",
  "revision",
  "it_due_diligence",
  "negotiation",
  "won",
  "lost",
  "cold",
] as const;

export const CAMPAIGN_STATUSES = [
  "draft",
  "scheduled",
  "active",
  "paused",
  "completed",
] as const;

export const PERSONA_TYPES = [
  "Economic Buyer",
  "Champion",
  "Power User",
  "Blocker",
  "End User",
  "Influencer",
] as const;

export const BRANDS = ["Onesource", "Snowkap", "Procure"] as const;

export const SOURCE_SYSTEMS = [
  "manual",
  "scraper",
  "llm",
  "brevo",
  "hubspot",
  "unipile",
  "notion",
  "supabase",
] as const;

export const parseIntoOwlRequestSchema = z.object({
  text: z.string().optional(),
  sourceLabel: z.string().optional(),
  multimedia: z.object({
    type: z.enum(["image", "voice", "file"]),
    data: z.string(),
    filename: z.string().optional(),
  }).optional(),
});
