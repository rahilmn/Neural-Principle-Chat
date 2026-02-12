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
    supersededAt: timestamp("superseded_at"),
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
// Phase 0: Contradiction Log (Step 0.4.4)
// =========================
export const contradictionLogs = pgTable(
  "contradiction_logs",
  {
    id: serial("id").primaryKey(),
    statementAId: integer("statement_a_id").notNull().references(() => statements.id),
    statementBId: integer("statement_b_id").notNull().references(() => statements.id),
    propertyName: text("property_name").notNull(),
    entityId: text("entity_id").notNull(),
    resolutionStatus: text("resolution_status").default("unresolved").notNull(),
    resolutionStrategy: text("resolution_strategy"),
    winnerStatementId: integer("winner_statement_id"),
    domainModule: text("domain_module"),
    resolvedBy: text("resolved_by"),
    detectedAt: timestamp("detected_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
    resolvedAt: timestamp("resolved_at"),
  },
  (t) => ({
    entityIdx: index("contradiction_logs_entity_idx").on(t.entityId),
    statusIdx: index("contradiction_logs_status_idx").on(t.resolutionStatus),
  })
);

export const insertContradictionLogSchema = createInsertSchema(contradictionLogs).omit({
  id: true,
  detectedAt: true,
});
export type ContradictionLog = typeof contradictionLogs.$inferSelect;
export type CreateContradictionLogRequest = z.infer<typeof insertContradictionLogSchema>;

// =========================
// Phase 0: State Transition Rules (Step 0.5.5 — Event Calculus)
// =========================
export const stateTransitionRules = pgTable(
  "state_transition_rules",
  {
    id: serial("id").primaryKey(),
    eventType: text("event_type").notNull(),
    initiatesFluent: text("initiates_fluent").notNull(),
    terminatesFluent: text("terminates_fluent"),
    domainModule: text("domain_module"),
    createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  },
  (t) => ({
    eventTypeIdx: index("state_transition_rules_event_type_idx").on(t.eventType),
  })
);

export const insertStateTransitionRuleSchema = createInsertSchema(stateTransitionRules).omit({
  id: true,
  createdAt: true,
});
export type StateTransitionRule = typeof stateTransitionRules.$inferSelect;
export type CreateStateTransitionRuleRequest = z.infer<typeof insertStateTransitionRuleSchema>;

// =========================
// Phase 0: State Log (Event Calculus fluent tracking)
// =========================
export const stateLogs = pgTable(
  "state_logs",
  {
    id: serial("id").primaryKey(),
    entityId: text("entity_id").notNull(),
    entityType: text("entity_type").notNull(),
    fluent: text("fluent").notNull(),
    initiatedAt: timestamp("initiated_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
    terminatedAt: timestamp("terminated_at"),
    initiatedByEvent: text("initiated_by_event"),
    terminatedByEvent: text("terminated_by_event"),
    domainModule: text("domain_module"),
    createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  },
  (t) => ({
    entityIdx: index("state_logs_entity_idx").on(t.entityId, t.entityType),
    fluentIdx: index("state_logs_fluent_idx").on(t.fluent),
  })
);

export const insertStateLogSchema = createInsertSchema(stateLogs).omit({
  id: true,
  createdAt: true,
});
export type StateLog = typeof stateLogs.$inferSelect;
export type CreateStateLogRequest = z.infer<typeof insertStateLogSchema>;

// =========================
// Phase 0: Decay Profiles (Step 0.5.4)
// =========================
export const decayProfiles = pgTable(
  "decay_profiles",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull().unique(),
    decayFunction: text("decay_function").notNull(),
    halfLifeDays: integer("half_life_days").notNull(),
    description: text("description"),
    appliedTo: text("applied_to"),
    createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  },
  (t) => ({
    nameIdx: index("decay_profiles_name_idx").on(t.name),
  })
);

export const insertDecayProfileSchema = createInsertSchema(decayProfiles).omit({
  id: true,
  createdAt: true,
});
export type DecayProfile = typeof decayProfiles.$inferSelect;
export type CreateDecayProfileRequest = z.infer<typeof insertDecayProfileSchema>;

// =========================
// RSS News Feed Articles
// =========================
export const RSS_TOPICS = [
  "economics",
  "industry",
  "manufacturing",
  "supply chains",
  "sustainability",
  "esg",
  "electronics",
  "defence",
  "startup",
  "infra",
  "auto",
  "energy",
  "health",
  "telecom",
  "retail",
  "bfsi",
  "realty",
  "csr",
  "hr",
  "legal",
  "government",
  "general",
] as const;
export type RssTopic = (typeof RSS_TOPICS)[number];

export const RSS_ARTICLE_STATUS = ["new", "embedded", "skipped", "error"] as const;
export type RssArticleStatus = (typeof RSS_ARTICLE_STATUS)[number];

export const rssFeeds = pgTable("rss_feeds", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  url: text("url").notNull(),
  topic: text("topic").notNull().default("general"),
  isActive: boolean("is_active").notNull().default(true),
  lastFetchedAt: timestamp("last_fetched_at"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export const insertRssFeedSchema = createInsertSchema(rssFeeds).omit({
  id: true,
  createdAt: true,
  lastFetchedAt: true,
});
export type RssFeed = typeof rssFeeds.$inferSelect;
export type CreateRssFeedRequest = z.infer<typeof insertRssFeedSchema>;

export const rssArticles = pgTable(
  "rss_articles",
  {
    id: serial("id").primaryKey(),
    guid: text("guid").notNull(),
    linkHash: text("link_hash").notNull(),
    title: text("title").notNull(),
    link: text("link").notNull(),
    summary: text("summary"),
    details: text("details"),
    description: text("description"),
    content: text("content"),
    summarySource: text("summary_source"),
    pubDate: timestamp("pub_date"),
    source: text("source"),
    topic: text("topic"),
    status: text("status").default("new").notNull(),
    embedConversationId: integer("embed_conversation_id"),
    rawXml: text("raw_xml"),
    createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  },
  (t) => ({
    guidIdx: index("rss_articles_guid_idx").on(t.guid),
    linkHashIdx: index("rss_articles_link_hash_idx").on(t.linkHash),
    statusIdx: index("rss_articles_status_idx").on(t.status),
    topicIdx: index("rss_articles_topic_idx").on(t.topic),
  })
);

export const insertRssArticleSchema = createInsertSchema(rssArticles).omit({
  id: true,
  createdAt: true,
});
export type RssArticle = typeof rssArticles.$inferSelect;
export type CreateRssArticleRequest = z.infer<typeof insertRssArticleSchema>;

// =========================
// 8-Domain OWL Node Types
// =========================
export const OWL_TYPES = [
  // Layer 1: Market Context
  "Industry",
  "Geography",
  "IndustryGeography",
  "PortersFiveForces",
  "PorterForce",
  "PestelAnalysis",
  "PestelFactor",
  "PESTELFactor",
  "SwotAnalysis",
  "SwotElement",
  "SWOTItem",
  "NewsArticle",
  "CompetitorClass",
  "MarketSizing",
  "MarketSignal",
  // Layer 2A: Company Intelligence
  "Company",
  "Contact",
  "BusinessModelCanvas",
  "BmcBlock",
  "SasbClassification",
  "Signal",
  "BusinessSignal",
  "SustainabilitySignal",
  "SupplyChainSignal",
  "SignalTranche",
  "CompanyReadinessScore",
  "ContactScore",
  // Layer 2B: Product Intelligence
  "Brand",
  "Product",
  "Module",
  "Feature",
  "PainPoint",
  "ValueClaim",
  "ProofPoint",
  "ProductNarrative",
  "UserJourney",
  "BacklogItem",
  "UserStory",
  "Epic",
  "Deliverable",
  "Issue",
  "FeatureDiscovery",
  "BusinessAnalysis",
  "BRD",
  "FSD",
  "InformationArchitecture",
  "UIScreen",
  // Layer 2C: Sales Intelligence
  "Interaction",
  "DiscoveryCall",
  "DemoCall",
  "Meeting",
  "CallLog",
  "Email",
  "Transcript",
  "Objection",
  "Rebuttal",
  "CompetitorMention",
  "DemoTrack",
  "DemoCliffMoment",
  "SalesMotion",
  "DiscoveryQuestion",
  "FeatureRequest",
  // Layer 3: Person Intelligence
  "PersonProfile",
  "WorkHistory",
  "WorkHistoryEntry",
  "PersonaMapping",
  "BigFiveProfile",
  "BigFiveTrait",
  "PersonalityConstruct",
  "CommunicationStyle",
  "DomainExpertise",
  "DecisionPattern",
  // Layer 4: Convergence & Targeting (PMF)
  "ICP",
  "ICPSegment",
  "Persona",
  "BuyerRole",
  "PMFMatrixCell",
  "TargetingRule",
  "SegmentationLogic",
  "MessagingPillar",
  "AiAgentGuideline",
  "IntentTrigger",
  // Layer 5: Action & Feedback (CRM)
  "FunnelStage",
  "Campaign",
  "Newsletter",
  "CampaignSequence",
  "SequenceStep",
  "PersonalizationContext",
  "ChannelExecution",
  "SendingDomain",
  "Deal",
  "DealStage",
  "EngagementEvent",
  "Qualification",
  "DomainDeliverability",
  "FollowUpRule",
  "Collateral",
  "Task",
  "Agent",
  // Layer 6: ESG & Sustainability Intelligence
  "ESGDomain",
  "EsgCategoryGroup",
  "ESGCategory",
  "SDGTarget",
  "AssessmentNode",
  "AssessmentScore",
  "CalculatedValue",
  "ReportingValue",
  "EsgPerformanceIndicator",
  "DisclosureStandard",
  "CategoryMaturity",
  "DomainMaturity",
  "MaturityLevel",
  "MaturityScore",
  "MaturityIndicator",
  "ResourceUnit",
  "WaterUsage",
  "WasteOutput",
  "EsgOperationalUnit",
  "EsgAction",
  "CausalRelationship",
  "EsgWeight",
  "EsgReadinessScore",
  "PerformanceIndicator",
  // Cross-cutting: Versioning
  "Statement",
  "ContradictionLog",
  "TermVersionLog",
  "SynonymRedirect",
  "StatementStatus",
  "ResolutionStrategy",
  "TermAction",
  // Cross-cutting: Temporal
  "TemporalInstant",
  "TemporalInterval",
  "AllenRelation",
  "DecayProfile",
  "StateTransitionRule",
  "StateLog",
  "FunnelStageTenure",
  // Cross-cutting: General
  "Organization",
  "Person",
  "Role",
  "Process",
  "Activity",
  "Metric",
  "Event",
] as const;

export type OwlType = (typeof OWL_TYPES)[number];
export const owlTypeSchema = z.enum(OWL_TYPES);

export const DOMAIN_GROUPS: Record<string, string[]> = {
  "Market Intelligence": ["Industry", "Geography", "IndustryGeography", "PortersFiveForces", "PorterForce", "PestelAnalysis", "PestelFactor", "PESTELFactor", "SwotAnalysis", "SwotElement", "SWOTItem", "NewsArticle", "CompetitorClass", "MarketSizing", "MarketSignal"],
  "Company Intelligence": ["Company", "Contact", "BusinessModelCanvas", "BmcBlock", "SasbClassification", "BusinessSignal", "SustainabilitySignal", "SupplyChainSignal", "SignalTranche", "CompanyReadinessScore", "ContactScore"],
  "Person Intelligence": ["PersonProfile", "WorkHistory", "WorkHistoryEntry", "PersonaMapping", "BigFiveProfile", "BigFiveTrait", "CommunicationStyle", "DomainExpertise", "DecisionPattern"],
  "Product Intelligence": ["Brand", "Product", "Module", "Feature", "PainPoint", "ValueClaim", "ProofPoint", "ProductNarrative", "UserJourney", "UserStory", "Epic", "Deliverable", "Issue", "FeatureDiscovery", "BusinessAnalysis", "BRD", "FSD", "InformationArchitecture", "UIScreen"],
  "Sales Intelligence": ["Interaction", "DiscoveryCall", "DemoCall", "Meeting", "CallLog", "Email", "Transcript", "Objection", "Rebuttal", "CompetitorMention", "DemoTrack", "DemoCliffMoment", "SalesMotion", "DiscoveryQuestion", "FeatureRequest"],
  "PMF Layer": ["ICP", "ICPSegment", "Persona", "BuyerRole", "PMFMatrixCell", "TargetingRule", "SegmentationLogic", "MessagingPillar", "AiAgentGuideline", "IntentTrigger"],
  "CRM Execution": ["FunnelStage", "Campaign", "Newsletter", "CampaignSequence", "SequenceStep", "PersonalizationContext", "ChannelExecution", "SendingDomain", "Email", "CallLog", "Deal", "DealStage", "EngagementEvent", "Qualification", "DomainDeliverability", "Contact", "FollowUpRule", "ContactScore", "Collateral", "Task", "Agent"],
  "ESG Intelligence": ["ESGDomain", "EsgCategoryGroup", "ESGCategory", "SDGTarget", "AssessmentNode", "AssessmentScore", "CalculatedValue", "ReportingValue", "EsgPerformanceIndicator", "DisclosureStandard", "CategoryMaturity", "DomainMaturity", "MaturityLevel", "MaturityScore", "MaturityIndicator", "ResourceUnit", "WaterUsage", "WasteOutput", "EsgOperationalUnit", "EsgAction", "CausalRelationship", "EsgWeight", "EsgReadinessScore", "PerformanceIndicator"],
  "Cross-cutting": ["Organization", "Person", "Role", "Process", "Activity", "Metric", "Event", "Signal", "BacklogItem", "PersonalityConstruct", "Statement", "ContradictionLog", "TermVersionLog", "SynonymRedirect", "StatementStatus", "ResolutionStrategy", "TermAction", "TemporalInstant", "TemporalInterval", "AllenRelation", "DecayProfile", "StateTransitionRule", "StateLog", "FunnelStageTenure"],
};

export const LAYER_GROUPS: Record<string, { description: string; sublayers?: Record<string, string[]>; types: string[] }> = {
  "L1: Market Context": {
    description: "Macro-level market intelligence that contextualizes every company and person in the graph.",
    types: ["Industry", "Geography", "IndustryGeography", "PortersFiveForces", "PorterForce", "PestelAnalysis", "PestelFactor", "SwotAnalysis", "SwotElement", "NewsArticle", "CompetitorClass", "MarketSizing", "MarketSignal"]
  },
  "L2: Company, Product & Sales Intelligence": {
    description: "Three parallel intelligence sub-layers that analyze companies, products, and sales interactions.",
    sublayers: {
      "L2A: Company Intelligence": ["Company", "Contact", "BusinessModelCanvas", "BmcBlock", "SasbClassification", "BusinessSignal", "SustainabilitySignal", "SupplyChainSignal", "SignalTranche", "CompanyReadinessScore"],
      "L2B: Product Intelligence": ["Brand", "Product", "Module", "Feature", "PainPoint", "ValueClaim", "ProofPoint", "ProductNarrative", "UserJourney", "UserStory", "Epic", "Deliverable", "Issue", "FeatureDiscovery", "BusinessAnalysis", "BRD", "FSD", "InformationArchitecture", "UIScreen"],
      "L2C: Sales Intelligence": ["Interaction", "DiscoveryCall", "DemoCall", "Meeting", "CallLog", "Email", "Transcript", "Objection", "Rebuttal", "CompetitorMention", "DemoTrack", "DemoCliffMoment", "SalesMotion", "DiscoveryQuestion", "FeatureRequest"]
    },
    types: []
  },
  "L3: Person Intelligence": {
    description: "Enriches every Contact with structured intelligence — work history, personality traits, communication preferences, and decision-making style.",
    types: ["PersonProfile", "WorkHistory", "WorkHistoryEntry", "PersonaMapping", "BigFiveProfile", "BigFiveTrait", "CommunicationStyle", "DomainExpertise", "DecisionPattern"]
  },
  "L4: Convergence & Targeting (PMF)": {
    description: "The convergence layer where market intelligence, company signals, person profiles, and product value claims feed into targeting decisions.",
    types: ["ICP", "ICPSegment", "Persona", "BuyerRole", "PMFMatrixCell", "TargetingRule", "SegmentationLogic", "MessagingPillar", "AiAgentGuideline", "IntentTrigger"]
  },
  "L5: Action & Feedback": {
    description: "CRM execution layer — campaigns, sequences, emails, deals, engagement analytics, and feedback loops back to PMF.",
    types: ["FunnelStage", "Campaign", "Newsletter", "CampaignSequence", "SequenceStep", "PersonalizationContext", "ChannelExecution", "SendingDomain", "Deal", "DealStage", "EngagementEvent", "Qualification", "DomainDeliverability", "FollowUpRule", "ContactScore", "Collateral", "Task", "Agent"]
  },
  "L6: ESG & Sustainability Intelligence": {
    description: "Cross-cutting ESG intelligence — taxonomy, SDG targets, maturity assessment, and resource data.",
    types: ["ESGDomain", "EsgCategoryGroup", "ESGCategory", "SDGTarget", "AssessmentNode", "AssessmentScore", "CalculatedValue", "ReportingValue", "EsgPerformanceIndicator", "DisclosureStandard", "CategoryMaturity", "DomainMaturity", "MaturityLevel", "MaturityScore", "MaturityIndicator", "ResourceUnit", "WaterUsage", "WasteOutput", "EsgOperationalUnit", "EsgAction", "CausalRelationship", "EsgWeight", "EsgReadinessScore", "PerformanceIndicator"]
  },
  "Cross-cutting: Versioning": {
    description: "Statement versioning with temporal bounds, confidence scoring, multi-source conflict resolution, and term lifecycle tracking.",
    types: ["Statement", "ContradictionLog", "TermVersionLog", "SynonymRedirect", "StatementStatus", "ResolutionStrategy", "TermAction"]
  },
  "Cross-cutting: Temporal": {
    description: "Time-aware intelligence — decay profiles, state transitions, funnel stage tenure, and temporal interval reasoning.",
    types: ["TemporalInstant", "TemporalInterval", "AllenRelation", "DecayProfile", "StateTransitionRule", "StateLog", "FunnelStageTenure"]
  }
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
  // Phase 2 — Layer 1: Market Context
  "hasPortersFiveForces",
  "hasPestel",
  "hasSwot",
  "hasForce",
  "hasFactor",
  "hasElement",
  "relatedToIndustry",
  "relatedToGeography",
  "operatesInIndustry",
  "locatedInGeography",
  // Phase 2 — Layer 2A: Company Intelligence
  "hasBmc",
  "hasSasbClassification",
  "hasBusinessSignal",
  "hasSustainabilitySignal",
  "hasSupplyChainSignal",
  "derivedFromFramework",
  "hasCompanyReadinessScore",
  // Phase 2 — Layer 2B: Product Intelligence
  "hasProofPoint",
  "discoveredVia",
  "analyzedIn",
  "specifiedIn",
  "detailedIn",
  "differentiatesFrom",
  // Phase 2 — Layer 2C: Sales Intelligence
  "extractsCompetitorMention",
  // Phase 2 — Layer 3: Person Intelligence
  "hasWorkHistoryEntry",
  "hasBigFiveTrait",
  "hasPersonaMapping",
  "worksAtCompany",
  "workedAtCompany",
  "workedInIndustry",
  // Phase 2 — Layer 4: Convergence & Targeting (PMF)
  "matchesSegment",
  "derivedFromPmf",
  "hasMessagingPillar",
  "hasBuyerRole",
  "belongsToIcp",
  // Phase 2 — Layer 5: Action & Feedback
  "hasSequenceStep",
  "assemblesContext",
  "usesMessagingPillar",
  "usesCompanySignals",
  "usesPersonProfile",
  "usesValueClaim",
  "executesOnChannel",
  "usesSendingDomain",
  "hasEngagementEvent",
  "triggersFollowUp",
  "nextStep",
  "updatesScore",
  "atDealStage",
  "feedsBackToPmf",
  "hasContactScore",
  // Phase 2 — Layer 6: ESG & Sustainability Intelligence
  "hasDomain",
  "impactsSdg",
  "hasEsgCategory",
  "hasAssessmentValue",
  "isDerivedFromIndicator",
  "guidesAction",
  "hasRecommendedAction",
  "hasCurrentCM",
  "hasTargetCM",
  "hasMaturityScore",
  "meetsMI",
  "consumesWater",
  "generatesWaste",
  "hasWeight",
  "hasCause",
  "hasEsgAssessment",
  "hasOperationalUnit",
  "esgMaturityFeedsSignal",
  "sdgAlignmentInforms",
  "esgCategoryAligns",
  "contributesToDisclosure",
  // Phase 2 — Cross-cutting: Versioning
  "hasStatement",
  "supersededBy",
  "contradictsStatement",
  "resolvedWithWinner",
  "deprecatedInFavorOf",
  // Phase 2 — Cross-cutting: Temporal
  "hasDecayProfile",
  "initiatesFluent",
  "terminatesFluent",
  "hasFunnelStageTenure",
  "tenureInStage",
  "hasStateLog",
  "hasStateTransitionRule",
  // Phase 3 — Additional Product chain
  "belongsToBrand",
  "hasUserJourney",
  "belongsToEpic",
  "hasDeliverable",
  "hasIssue",
  "hasUiScreen",
  // Phase 3 — Additional Company & Market
  "relatedToCompany",
  // Phase 3 — Additional Sales
  "hasDemoTrack",
  // Phase 3 — Additional CRM Execution
  "hasCampaignSequence",
  "nextStepOnCondition",
  "allocatedToFunnelStage",
  "belongsToCampaign",
  "hasDeal",
  "hasCollateral",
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

export const SOURCE_SYSTEM_PRIORITY: Record<string, number> = {
  manual: 1,
  notion: 2,
  supabase: 3,
  hubspot: 4,
  brevo: 5,
  unipile: 6,
  llm: 7,
  scraper: 8,
};

export const STATEMENT_STATUSES = ["active", "superseded", "contested", "retracted"] as const;

export const RESOLUTION_STRATEGIES = [
  "manual_override",
  "source_priority",
  "confidence",
  "recency",
  "consensus",
] as const;

export const CONTRADICTION_RESOLUTION_STATUSES = [
  "unresolved",
  "auto_resolved",
  "manually_resolved",
] as const;

export const DECAY_FUNCTIONS = ["exponential", "linear", "logarithmic", "step"] as const;

export const DOMAIN_MODULES = [
  "pw-market",
  "pw-core",
  "pw-person",
  "pw-product",
  "pw-sales",
  "pw-pmf",
  "pw-crm",
  "pw-esg",
] as const;

export const STEP_CHANNELS = ["email", "linkedin", "whatsapp", "call", "sms"] as const;

export const PHASE0_CONSTRAINTS = {
  "Internet Research": [
    { id: "CR-0-IR-01", description: "Every researched entity must declare its source system", table: "company", type: "CHECK" },
    { id: "CR-0-IR-02", description: "Scraped companies must have at least a name and website", table: "company", type: "CHECK" },
    { id: "CR-0-IR-03", description: "Internet-sourced signals must belong to exactly one domain module", table: "signal", type: "CHECK" },
    { id: "CR-0-IR-04", description: "News articles require a published_date and source_url", table: "news_article", type: "CHECK" },
    { id: "CR-0-IR-05", description: "Confidence score mandatory for LLM-enriched records", table: "company", type: "CHECK" },
  ],
  "PMF Qualification": [
    { id: "CR-0-PMF-01", description: "PMF constructs must reference one of the 3 declared brands", table: "ideal_customer_profile", type: "FK" },
    { id: "CR-0-PMF-02", description: "Every ICP must declare at least one segment", table: "icp_segment", type: "TRIGGER" },
    { id: "CR-0-PMF-03", description: "PMF matrix cells must sit in the pw-pmf module", table: "pmf_matrix_cell", type: "CHECK" },
    { id: "CR-0-PMF-04", description: "Persona definitions must exist before targeting rules reference them", table: "targeting_rule", type: "FK" },
  ],
  "Segmentation": [
    { id: "CR-0-SEG-01", description: "Segments must have non-overlapping employee ranges within an ICP", table: "icp_segment", type: "TRIGGER" },
    { id: "CR-0-SEG-02", description: "Every segment must belong to exactly one ICP", table: "icp_segment", type: "FK" },
    { id: "CR-0-SEG-03", description: "Geography entities must carry ISO 3166-1 alpha-2 codes", table: "geography", type: "CHECK" },
    { id: "CR-0-SEG-04", description: "Industry must carry a valid NAICS code", table: "industry", type: "CHECK" },
  ],
  "Campaigns": [
    { id: "CR-0-CMP-01", description: "Campaigns must belong to one of the 3 brands", table: "campaign", type: "FK" },
    { id: "CR-0-CMP-02", description: "Campaign dates must be logically ordered", table: "campaign", type: "CHECK" },
    { id: "CR-0-CMP-03", description: "Campaign must sit in the pw-crm module", table: "campaign", type: "CHECK" },
    { id: "CR-0-CMP-04", description: "Sequence steps must have positive order (1-50)", table: "sequence_step", type: "CHECK" },
    { id: "CR-0-CMP-05", description: "Step channel must be from the declared channels", table: "sequence_step", type: "CHECK" },
  ],
  "CRM Activity": [
    { id: "CR-0-CRM-01", description: "All CRM entities must track created_at and updated_at", table: "deal/engagement_event/contact", type: "CHECK" },
    { id: "CR-0-CRM-02", description: "Deals must reference a company", table: "deal", type: "FK" },
    { id: "CR-0-CRM-03", description: "Engagement events must reference a contact", table: "engagement_event", type: "FK" },
    { id: "CR-0-CRM-04", description: "CRM entities must have is_active flag defaulting to true", table: "deal/campaign/contact", type: "DEFAULT" },
    { id: "CR-0-CRM-05", description: "ESG assessments must reference a valid company", table: "esg_assessment_node", type: "FK" },
    { id: "CR-0-CRM-06", description: "Cross-module referential integrity master check", table: "v_orphan_check_phase0", type: "VIEW" },
  ],
  "Statement Versioning & Contradiction": [
    { id: "CR-0-VER-01", description: "Every assertable statement must carry temporal validity bounds", table: "statement", type: "CHECK" },
    { id: "CR-0-VER-02", description: "Statements must declare provenance source and confidence", table: "statement", type: "CHECK" },
    { id: "CR-0-VER-03", description: "Statement status must follow the versioning lifecycle", table: "statement", type: "CHECK" },
    { id: "CR-0-VER-04", description: "Only one active statement per entity per property at any point in time", table: "statement", type: "UNIQUE INDEX" },
    { id: "CR-0-VER-05", description: "Superseded statements must reference the superseding statement", table: "statement", type: "CHECK" },
    { id: "CR-0-VER-06", description: "Contradiction log entries must reference both conflicting statements", table: "contradiction_log", type: "CHECK" },
    { id: "CR-0-VER-07", description: "Contradiction resolution must declare the strategy used", table: "contradiction_log", type: "CHECK" },
  ],
  "Temporal Reasoning": [
    { id: "CR-0-TMP-01", description: "All interval-based entities must have valid temporal ordering", table: "interaction/funnel_stage_tenure/work_history_entry", type: "CHECK" },
    { id: "CR-0-TMP-02", description: "No entity may have overlapping active states of the same fluent type", table: "state_log", type: "UNIQUE INDEX" },
    { id: "CR-0-TMP-03", description: "Engagement events must have non-null occurred_at timestamps", table: "engagement_event", type: "CHECK" },
    { id: "CR-0-TMP-04", description: "State transition rules must reference valid event types and fluents", table: "state_transition_rule", type: "CHECK" },
    { id: "CR-0-TMP-05", description: "Decay profile parameters must be positive and bounded", table: "decay_profile", type: "CHECK" },
    { id: "CR-0-TMP-06", description: "Temporal windows in targeting rules must be positive integers (days)", table: "targeting_rule", type: "CHECK" },
    { id: "CR-0-TMP-07", description: "Bi-temporal columns: superseded_at must be after created_at", table: "statement", type: "CHECK" },
  ],
};

export const CASCADING_INVALIDATION_CHAINS = [
  { superseded: "Company industry changes", cascade: "Domain 1 -> Domain 2 -> Domain 6", impact: "Signal tranche scores, ICP segment assignment, PMF matrix cell, targeting rules" },
  { superseded: "Company revenue or employee_count changes", cascade: "Domain 2 -> Domain 6", impact: "ICP segment boundary, segmentation logic" },
  { superseded: "Contact designation changes", cascade: "Domain 3 -> Domain 6 -> Domain 7", impact: "Persona mapping, buyer role, communication style, personalization context" },
  { superseded: "ESG CategoryMaturity score changes", cascade: "Domain 8 -> Domain 2 -> Domain 6", impact: "Sustainability signal strength, ESG readiness score, Snowkap module targeting" },
  { superseded: "Product Feature added or removed", cascade: "Domain 4 -> Domain 6", impact: "Value claims, PMF matrix cells, targeting rules, messaging pillars" },
  { superseded: "Big 5 trait score revised", cascade: "Domain 3 -> Domain 7", impact: "Communication style, decision pattern, personalization context, email content" },
];

export const parseIntoOwlRequestSchema = z.object({
  text: z.string().optional(),
  sourceLabel: z.string().optional(),
  multimedia: z.object({
    type: z.enum(["image", "voice", "file"]),
    data: z.string(),
    filename: z.string().optional(),
  }).optional(),
});
