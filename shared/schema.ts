import { sql } from "drizzle-orm";
import {
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  real,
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
  username: text("username"),
  password: text("password"),
  email: text("email").notNull().unique(),
  displayName: text("display_name"),
  avatarUrl: text("avatar_url"),
  emailVerified: boolean("email_verified").default(false).notNull(),
  authProvider: text("auth_provider").default("local").notNull(),
  googleId: text("google_id").unique(),
  otpCode: text("otp_code"),
  otpExpiresAt: timestamp("otp_expires_at"),
  lastLoginAt: timestamp("last_login_at"),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  updatedAt: timestamp("updated_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  emailIdx: index("users_email_idx").on(t.email),
  googleIdIdx: index("users_google_id_idx").on(t.googleId),
}));

export const insertUserSchema = createInsertSchema(users).omit({
  id: true, createdAt: true, updatedAt: true, otpCode: true, otpExpiresAt: true, lastLoginAt: true,
});
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

// =========================
// Workspaces
// =========================
export const workspaces = pgTable("workspaces", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  logoUrl: text("logo_url"),
  ownerId: varchar("owner_id").references(() => users.id).notNull(),
  settings: jsonb("settings").$type<Record<string, unknown>>().default({}).notNull(),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  updatedAt: timestamp("updated_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertWorkspaceSchema = createInsertSchema(workspaces).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertWorkspace = z.infer<typeof insertWorkspaceSchema>;
export type Workspace = typeof workspaces.$inferSelect;

export const workspaceMembers = pgTable("workspace_members", {
  id: serial("id").primaryKey(),
  workspaceId: integer("workspace_id").references(() => workspaces.id, { onDelete: "cascade" }).notNull(),
  userId: varchar("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  role: text("role").notNull().default("member"),
  invitedBy: varchar("invited_by"),
  invitedAt: timestamp("invited_at"),
  joinedAt: timestamp("joined_at").default(sql`CURRENT_TIMESTAMP`),
  status: text("status").notNull().default("active"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  wsUserIdx: index("ws_members_ws_user_idx").on(t.workspaceId, t.userId),
}));
export const insertWorkspaceMemberSchema = createInsertSchema(workspaceMembers).omit({ id: true, createdAt: true });
export type InsertWorkspaceMember = z.infer<typeof insertWorkspaceMemberSchema>;
export type WorkspaceMember = typeof workspaceMembers.$inferSelect;

export const workspaceInvites = pgTable("workspace_invites", {
  id: serial("id").primaryKey(),
  workspaceId: integer("workspace_id").references(() => workspaces.id, { onDelete: "cascade" }).notNull(),
  email: text("email").notNull(),
  role: text("role").notNull().default("member"),
  invitedBy: varchar("invited_by").references(() => users.id).notNull(),
  token: text("token").notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
  acceptedAt: timestamp("accepted_at"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertWorkspaceInviteSchema = createInsertSchema(workspaceInvites).omit({ id: true, createdAt: true, acceptedAt: true });
export type InsertWorkspaceInvite = z.infer<typeof insertWorkspaceInviteSchema>;
export type WorkspaceInvite = typeof workspaceInvites.$inferSelect;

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
    workspaceId: integer("workspace_id").references(() => workspaces.id),
    createdBy: varchar("created_by"),
    createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  },
  (t) => ({
    createdAtIdx: index("ontology_documents_created_at_idx").on(t.createdAt),
    workspaceIdx: index("ontology_documents_workspace_id_idx").on(t.workspaceId),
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
    workspaceId: integer("workspace_id").references(() => workspaces.id),
    createdBy: varchar("created_by"),
    createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  },
  (t) => ({
    typeIdx: index("graph_nodes_type_idx").on(t.type),
    labelIdx: index("graph_nodes_label_idx").on(t.label),
    domainIdx: index("graph_nodes_domain_module_idx").on(t.domainModule),
    workspaceIdx: index("graph_nodes_workspace_id_idx").on(t.workspaceId),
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
    workspaceId: integer("workspace_id").references(() => workspaces.id),
    createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  },
  (t) => ({
    fromIdx: index("graph_edges_from_idx").on(t.fromNodeIri),
    toIdx: index("graph_edges_to_idx").on(t.toNodeIri),
    predIdx: index("graph_edges_predicate_idx").on(t.predicate),
    workspaceIdx: index("graph_edges_workspace_id_idx").on(t.workspaceId),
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
    parentAccountId: integer("parent_account_id"),
    accountStatus: text("account_status").default("prospect"),
    annualRevenue: doublePrecision("annual_revenue"),
    linkedinUrl: text("linkedin_url"),
    dedupHash: text("dedup_hash"),
    lastEnrichedAt: timestamp("last_enriched_at"),
    region: text("region"),
    foundedYear: integer("founded_year"),
    accountScore: integer("account_score"),
    accountScoreFactors: jsonb("account_score_factors").$type<Record<string, unknown>>(),
    qualificationStatus: text("qualification_status"),
    workspaceId: integer("workspace_id").references(() => workspaces.id),
    createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
    updatedAt: timestamp("updated_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  },
  (t) => ({
    nameIdx: index("companies_name_idx").on(t.name),
    industryIdx: index("companies_industry_idx").on(t.industry),
    dedupHashIdx: index("companies_dedup_hash_idx").on(t.dedupHash),
    workspaceIdx: index("companies_workspace_id_idx").on(t.workspaceId),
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
    firstName: text("first_name"),
    lastName: text("last_name"),
    emailVerified: boolean("email_verified").default(false),
    emailVerifiedAt: timestamp("email_verified_at"),
    buyerRole: text("buyer_role"),
    lifecycleStage: text("lifecycle_stage").default("lead"),
    leadScore: integer("lead_score").default(0),
    leadSourceChannel: text("lead_source_channel"),
    assignedRepId: integer("assigned_rep_id"),
    lastContactedAt: timestamp("last_contacted_at"),
    recycleCount: integer("recycle_count").default(0),
    coolingUntil: timestamp("cooling_until"),
    dedupHash: text("dedup_hash"),
    workspaceId: integer("workspace_id").references(() => workspaces.id),
    createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
    updatedAt: timestamp("updated_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  },
  (t) => ({
    emailIdx: index("contacts_email_idx").on(t.email),
    companyIdx: index("contacts_company_id_idx").on(t.companyId),
    lifecycleIdx: index("contacts_lifecycle_stage_idx").on(t.lifecycleStage),
    dedupHashIdx: index("contacts_dedup_hash_idx").on(t.dedupHash),
    workspaceIdx: index("contacts_workspace_id_idx").on(t.workspaceId),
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
    pipelineId: integer("pipeline_id"),
    dealStageCode: text("deal_stage_code"),
    winProbability: doublePrecision("win_probability"),
    actualCloseDate: timestamp("actual_close_date"),
    ownerId: integer("owner_id"),
    territoryId: integer("territory_id"),
    dealType: text("deal_type"),
    lossReason: text("loss_reason"),
    competitorAccountId: integer("competitor_account_id"),
    lastActivityAt: timestamp("last_activity_at"),
    workspaceId: integer("workspace_id").references(() => workspaces.id),
    createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
    updatedAt: timestamp("updated_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  },
  (t) => ({
    stageIdx: index("deals_stage_idx").on(t.stage),
    companyIdx: index("deals_company_id_idx").on(t.companyId),
    pipelineIdx: index("deals_pipeline_id_idx").on(t.pipelineId),
    workspaceIdx: index("deals_workspace_id_idx").on(t.workspaceId),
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
    campaignType: text("campaign_type"),
    budget: doublePrecision("budget"),
    segmentId: integer("segment_id"),
    emailDomainId: integer("email_domain_id"),
    brandId: integer("brand_id"),
    scheduledAt: timestamp("scheduled_at"),
    sentAt: timestamp("sent_at"),
    sendTimeOptimize: boolean("send_time_optimize").default(false),
    rssUrl: text("rss_url"),
    socialChannels: text("social_channels").array(),
    testWinnerCriteria: text("test_winner_criteria"),
    testSendPct: integer("test_send_pct"),
    replyToEmail: text("reply_to_email"),
    previewText: text("preview_text"),
    workspaceId: integer("workspace_id").references(() => workspaces.id),
    createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
    updatedAt: timestamp("updated_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  },
  (t) => ({
    statusIdx: index("campaigns_status_idx").on(t.status),
    brandIdx: index("campaigns_brand_idx").on(t.brand),
    workspaceIdx: index("campaigns_workspace_id_idx").on(t.workspaceId),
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
    campaignStepId: integer("campaign_step_id"),
    scorePoints: integer("score_points"),
    metadataJson: jsonb("metadata_json").$type<Record<string, unknown>>(),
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
    workspaceId: integer("workspace_id").references(() => workspaces.id),
    createdBy: varchar("created_by"),
    createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  },
  (t) => ({
    entityIdx: index("statements_entity_idx").on(t.entityId, t.entityType),
    statusIdx: index("statements_status_idx").on(t.status),
    propertyIdx: index("statements_property_idx").on(t.propertyName),
    workspaceIdx: index("statements_workspace_id_idx").on(t.workspaceId),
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
    workspaceId: integer("workspace_id").references(() => workspaces.id),
    detectedAt: timestamp("detected_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
    resolvedAt: timestamp("resolved_at"),
  },
  (t) => ({
    entityIdx: index("contradiction_logs_entity_idx").on(t.entityId),
    statusIdx: index("contradiction_logs_status_idx").on(t.resolutionStatus),
    workspaceIdx: index("contradiction_logs_workspace_id_idx").on(t.workspaceId),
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
    workspaceId: integer("workspace_id").references(() => workspaces.id),
    createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  },
  (t) => ({
    eventTypeIdx: index("state_transition_rules_event_type_idx").on(t.eventType),
    workspaceIdx: index("state_transition_rules_workspace_id_idx").on(t.workspaceId),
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
    workspaceId: integer("workspace_id").references(() => workspaces.id),
    createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  },
  (t) => ({
    entityIdx: index("state_logs_entity_idx").on(t.entityId, t.entityType),
    fluentIdx: index("state_logs_fluent_idx").on(t.fluent),
    workspaceIdx: index("state_logs_workspace_id_idx").on(t.workspaceId),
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
    workspaceId: integer("workspace_id").references(() => workspaces.id),
    createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  },
  (t) => ({
    nameIdx: index("decay_profiles_name_idx").on(t.name),
    workspaceIdx: index("decay_profiles_workspace_id_idx").on(t.workspaceId),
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
  workspaceId: integer("workspace_id").references(() => workspaces.id),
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
    workspaceId: integer("workspace_id").references(() => workspaces.id),
    createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  },
  (t) => ({
    guidIdx: index("rss_articles_guid_idx").on(t.guid),
    linkHashIdx: index("rss_articles_link_hash_idx").on(t.linkHash),
    statusIdx: index("rss_articles_status_idx").on(t.status),
    topicIdx: index("rss_articles_topic_idx").on(t.topic),
    workspaceIdx: index("rss_articles_workspace_id_idx").on(t.workspaceId),
  })
);

export const insertRssArticleSchema = createInsertSchema(rssArticles).omit({
  id: true,
  createdAt: true,
});
export type RssArticle = typeof rssArticles.$inferSelect;
export type CreateRssArticleRequest = z.infer<typeof insertRssArticleSchema>;

// =====================================================
// TIER 1 — System Core (Reference Tables)
// =====================================================

export const sysBrands = pgTable("sys_brands", {
  id: serial("id").primaryKey(),
  brandName: varchar("brand_name", { length: 100 }).notNull().unique(),
  brandCode: varchar("brand_code", { length: 20 }).notNull().unique(),
  isActive: boolean("is_active").default(true).notNull(),
});
export const insertSysBrandSchema = createInsertSchema(sysBrands).omit({ id: true });
export type SysBrand = typeof sysBrands.$inferSelect;

export const sysProducts = pgTable("sys_products", {
  id: serial("id").primaryKey(),
  brandId: integer("brand_id").references(() => sysBrands.id),
  productName: varchar("product_name", { length: 200 }).notNull(),
  parentProductId: integer("parent_product_id"),
  isActive: boolean("is_active").default(true).notNull(),
});
export const insertSysProductSchema = createInsertSchema(sysProducts).omit({ id: true });
export type SysProduct = typeof sysProducts.$inferSelect;

export const sysChannels = pgTable("sys_channels", {
  id: serial("id").primaryKey(),
  channelCode: varchar("channel_code", { length: 30 }).notNull().unique(),
  displayName: varchar("display_name", { length: 100 }),
});
export const insertSysChannelSchema = createInsertSchema(sysChannels).omit({ id: true });
export type SysChannel = typeof sysChannels.$inferSelect;

export const sysComplianceJurisdictions = pgTable("sys_compliance_jurisdictions", {
  id: serial("id").primaryKey(),
  code: varchar("code", { length: 30 }).notNull().unique(),
  displayName: varchar("display_name", { length: 200 }),
  rulesJson: jsonb("rules_json").$type<Record<string, unknown>>(),
});
export const insertSysComplianceJurisdictionSchema = createInsertSchema(sysComplianceJurisdictions).omit({ id: true });
export type SysComplianceJurisdiction = typeof sysComplianceJurisdictions.$inferSelect;

export const sysLifecycleStages = pgTable("sys_lifecycle_stages", {
  id: serial("id").primaryKey(),
  stageCode: varchar("stage_code", { length: 30 }).notNull().unique(),
  displayName: varchar("display_name", { length: 100 }),
  sortOrder: integer("sort_order"),
});
export const insertSysLifecycleStageSchema = createInsertSchema(sysLifecycleStages).omit({ id: true });
export type SysLifecycleStage = typeof sysLifecycleStages.$inferSelect;

export const sysDealStages = pgTable("sys_deal_stages", {
  id: serial("id").primaryKey(),
  stageCode: varchar("stage_code", { length: 40 }).notNull().unique(),
  displayName: varchar("display_name", { length: 100 }),
  defaultProbability: doublePrecision("default_probability"),
  sortOrder: integer("sort_order"),
});
export const insertSysDealStageSchema = createInsertSchema(sysDealStages).omit({ id: true });
export type SysDealStage = typeof sysDealStages.$inferSelect;

export const sysEventTypes = pgTable("sys_event_types", {
  id: serial("id").primaryKey(),
  eventCode: varchar("event_code", { length: 40 }).notNull().unique(),
  displayName: varchar("display_name", { length: 100 }),
  defaultScorePoints: integer("default_score_points"),
});
export const insertSysEventTypeSchema = createInsertSchema(sysEventTypes).omit({ id: true });
export type SysEventType = typeof sysEventTypes.$inferSelect;

export const sysSourceSystems = pgTable("sys_source_systems", {
  id: serial("id").primaryKey(),
  systemCode: varchar("system_code", { length: 50 }).notNull().unique(),
  displayName: varchar("display_name", { length: 200 }),
  apiBaseUrl: text("api_base_url"),
  authMethod: text("auth_method"),
  entityTypesJson: jsonb("entity_types_json").$type<string[]>(),
  isActive: boolean("is_active").default(true).notNull(),
});
export const insertSysSourceSystemSchema = createInsertSchema(sysSourceSystems).omit({ id: true });
export type SysSourceSystem = typeof sysSourceSystems.$inferSelect;

// =====================================================
// TIER 2 — New Core Tables (Activities, Consent)
// =====================================================

export const activities = pgTable("activities", {
  id: serial("id").primaryKey(),
  activityType: text("activity_type").notNull(),
  contactId: integer("contact_id").references(() => contacts.id),
  accountId: integer("account_id").references(() => companies.id),
  dealId: integer("deal_id").references(() => deals.id),
  subject: text("subject"),
  notes: text("notes"),
  scheduledAt: timestamp("scheduled_at"),
  completedAt: timestamp("completed_at"),
  dueDate: timestamp("due_date"),
  outcome: text("outcome"),
  durationSeconds: integer("duration_seconds"),
  activityDetails: jsonb("activity_details").$type<Record<string, unknown>>(),
  graphNodeIri: text("graph_node_iri"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  isPinned: boolean("is_pinned").default(false),
  priority: text("priority"),
  assigneeId: integer("assignee_id"),
  reminderMinutesBefore: integer("reminder_minutes_before"),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  updatedAt: timestamp("updated_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  contactIdx: index("activities_contact_id_idx").on(t.contactId),
  accountIdx: index("activities_account_id_idx").on(t.accountId),
  dealIdx: index("activities_deal_id_idx").on(t.dealId),
  typeIdx: index("activities_type_idx").on(t.activityType),
  workspaceIdx: index("activities_workspace_id_idx").on(t.workspaceId),
}));
export const insertActivitySchema = createInsertSchema(activities).omit({ id: true, createdAt: true, updatedAt: true });
export type Activity = typeof activities.$inferSelect;
export type CreateActivityRequest = z.infer<typeof insertActivitySchema>;

export const consentRecords = pgTable("consent_records", {
  id: serial("id").primaryKey(),
  contactId: integer("contact_id").references(() => contacts.id),
  channel: text("channel").notNull(),
  jurisdiction: text("jurisdiction"),
  consentStatus: text("consent_status").default("pending").notNull(),
  consentGivenAt: timestamp("consent_given_at"),
  consentExpiresAt: timestamp("consent_expires_at"),
  consentMethod: text("consent_method"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  contactIdx: index("consent_records_contact_id_idx").on(t.contactId),
}));
export const insertConsentRecordSchema = createInsertSchema(consentRecords).omit({ id: true, createdAt: true });
export type ConsentRecord = typeof consentRecords.$inferSelect;
export type CreateConsentRecordRequest = z.infer<typeof insertConsentRecordSchema>;

export const etlTokenMap = pgTable("etl_token_map", {
  id: serial("id").primaryKey(),
  sourceSystem: text("source_system").notNull(),
  sourceEntityType: text("source_entity_type").notNull(),
  sourceEntityId: text("source_entity_id").notNull(),
  targetTable: text("target_table").notNull(),
  targetId: integer("target_id").notNull(),
  lastSyncedAt: timestamp("last_synced_at"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  sourceIdx: index("etl_token_map_source_idx").on(t.sourceSystem, t.sourceEntityType, t.sourceEntityId),
}));
export const insertEtlTokenMapSchema = createInsertSchema(etlTokenMap).omit({ id: true, createdAt: true });
export type EtlTokenMap = typeof etlTokenMap.$inferSelect;

// =====================================================
// TIER 3 — Campaign, Segmentation & Market Tables
// =====================================================

export const campaignSteps = pgTable("campaign_steps", {
  id: serial("id").primaryKey(),
  campaignId: integer("campaign_id").references(() => campaigns.id, { onDelete: "cascade" }),
  stepOrder: integer("step_order").notNull(),
  stepType: text("step_type").notNull(),
  delayHours: integer("delay_hours").default(0),
  contentAssetId: integer("content_asset_id"),
  abVariantLabel: text("ab_variant_label"),
  abSplitPct: doublePrecision("ab_split_pct"),
  variantLabel: text("variant_label"),
  isControl: boolean("is_control").default(false),
  subject: text("subject"),
  bodyTemplate: text("body_template"),
  taskDescription: text("task_description"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertCampaignStepSchema = createInsertSchema(campaignSteps).omit({ id: true, createdAt: true });
export type CampaignStep = typeof campaignSteps.$inferSelect;

export const campaignRecipients = pgTable("campaign_recipients", {
  id: serial("id").primaryKey(),
  campaignId: integer("campaign_id").references(() => campaigns.id, { onDelete: "cascade" }),
  contactId: integer("contact_id").references(() => contacts.id),
  currentStepId: integer("current_step_id"),
  status: text("status").default("enrolled").notNull(),
  openCount: integer("open_count").default(0),
  clickCount: integer("click_count").default(0),
  replyCount: integer("reply_count").default(0),
  bounceCount: integer("bounce_count").default(0),
  enrolledAt: timestamp("enrolled_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  campaignIdx: index("campaign_recipients_campaign_idx").on(t.campaignId),
  contactIdx: index("campaign_recipients_contact_idx").on(t.contactId),
}));
export const insertCampaignRecipientSchema = createInsertSchema(campaignRecipients).omit({ id: true, enrolledAt: true });
export type CampaignRecipient = typeof campaignRecipients.$inferSelect;

export const segments = pgTable("segments", {
  id: serial("id").primaryKey(),
  segmentName: text("segment_name").notNull(),
  segmentType: text("segment_type").default("static"),
  filterRulesJson: jsonb("filter_rules_json").$type<Record<string, unknown>>(),
  brandId: integer("brand_id"),
  isDynamic: boolean("is_dynamic").default(false),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  updatedAt: timestamp("updated_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertSegmentSchema = createInsertSchema(segments).omit({ id: true, createdAt: true, updatedAt: true });
export type Segment = typeof segments.$inferSelect;
export type CreateSegmentRequest = z.infer<typeof insertSegmentSchema>;

export const personas = pgTable("personas", {
  id: serial("id").primaryKey(),
  personaName: text("persona_name").notNull(),
  buyerRole: text("buyer_role"),
  intentTriggersJson: jsonb("intent_triggers_json").$type<string[]>(),
  objectionsJson: jsonb("objections_json").$type<string[]>(),
  brandId: integer("brand_id"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  updatedAt: timestamp("updated_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertPersonaSchema = createInsertSchema(personas).omit({ id: true, createdAt: true, updatedAt: true });
export type PersonaRecord = typeof personas.$inferSelect;
export type CreatePersonaRequest = z.infer<typeof insertPersonaSchema>;

export const pmfMatrix = pgTable("pmf_matrix", {
  id: serial("id").primaryKey(),
  brandId: integer("brand_id"),
  productId: integer("product_id"),
  moduleId: integer("module_id"),
  valueClaim: text("value_claim"),
  segmentId: integer("segment_id"),
  personaId: integer("persona_id"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertPmfMatrixSchema = createInsertSchema(pmfMatrix).omit({ id: true, createdAt: true });
export type PmfMatrix = typeof pmfMatrix.$inferSelect;

export const pipelines = pgTable("pipelines", {
  id: serial("id").primaryKey(),
  pipelineName: text("pipeline_name").notNull(),
  pipelineType: text("pipeline_type").default("sales"),
  brandId: integer("brand_id"),
  isDefault: boolean("is_default").default(false),
  rottingDays: integer("rotting_days"),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertPipelineSchema = createInsertSchema(pipelines).omit({ id: true, createdAt: true });
export type Pipeline = typeof pipelines.$inferSelect;
export type CreatePipelineRequest = z.infer<typeof insertPipelineSchema>;

export const territories = pgTable("territories", {
  id: serial("id").primaryKey(),
  territoryName: text("territory_name").notNull(),
  region: text("region"),
  countriesJson: jsonb("countries_json").$type<string[]>(),
  assignedRepId: integer("assigned_rep_id"),
  quota: doublePrecision("quota"),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertTerritorySchema = createInsertSchema(territories).omit({ id: true, createdAt: true });
export type Territory = typeof territories.$inferSelect;
export type CreateTerritoryRequest = z.infer<typeof insertTerritorySchema>;

export const emailDomains = pgTable("email_domains", {
  id: serial("id").primaryKey(),
  domainName: text("domain_name").notNull(),
  funnelStage: text("funnel_stage"),
  warmupStatus: text("warmup_status").default("cold"),
  dailySendLimit: integer("daily_send_limit"),
  deliverabilityScore: doublePrecision("deliverability_score"),
  verificationStatus: text("verification_status").default("pending"),
  dkimRecord: text("dkim_record"),
  spfRecord: text("spf_record"),
  dmarcRecord: text("dmarc_record"),
  verifiedAt: timestamp("verified_at"),
  graphNodeIri: text("graph_node_iri"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertEmailDomainSchema = createInsertSchema(emailDomains).omit({ id: true, createdAt: true });
export type EmailDomain = typeof emailDomains.$inferSelect;

export const contentAssets = pgTable("content_assets", {
  id: serial("id").primaryKey(),
  assetType: text("asset_type").notNull(),
  title: text("title").notNull(),
  contentUrl: text("content_url"),
  storageRef: text("storage_ref"),
  version: integer("version").default(1),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  updatedAt: timestamp("updated_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertContentAssetSchema = createInsertSchema(contentAssets).omit({ id: true, createdAt: true, updatedAt: true });
export type ContentAsset = typeof contentAssets.$inferSelect;
export type CreateContentAssetRequest = z.infer<typeof insertContentAssetSchema>;

export const contracts = pgTable("contracts", {
  id: serial("id").primaryKey(),
  dealId: integer("deal_id").references(() => deals.id),
  contractName: text("contract_name").notNull(),
  status: text("status").default("draft").notNull(),
  signedAt: timestamp("signed_at"),
  expiresAt: timestamp("expires_at"),
  documentUrl: text("document_url"),
  version: integer("version").default(1),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  dealIdx: index("contracts_deal_id_idx").on(t.dealId),
}));
export const insertContractSchema = createInsertSchema(contracts).omit({ id: true, createdAt: true });
export type Contract = typeof contracts.$inferSelect;
export type CreateContractRequest = z.infer<typeof insertContractSchema>;

export const customerHealth = pgTable("customer_health", {
  id: serial("id").primaryKey(),
  accountId: integer("account_id").references(() => companies.id),
  healthScore: doublePrecision("health_score"),
  churnRiskScore: doublePrecision("churn_risk_score"),
  onboardingProgress: doublePrecision("onboarding_progress"),
  lastNpsScore: integer("last_nps_score"),
  lastCsatScore: doublePrecision("last_csat_score"),
  computedAt: timestamp("computed_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  accountIdx: index("customer_health_account_id_idx").on(t.accountId),
}));
export const insertCustomerHealthSchema = createInsertSchema(customerHealth).omit({ id: true, createdAt: true, computedAt: true });
export type CustomerHealth = typeof customerHealth.$inferSelect;
export type CreateCustomerHealthRequest = z.infer<typeof insertCustomerHealthSchema>;

export const renewals = pgTable("renewals", {
  id: serial("id").primaryKey(),
  accountId: integer("account_id").references(() => companies.id),
  dealId: integer("deal_id").references(() => deals.id),
  renewalDate: timestamp("renewal_date"),
  contractValue: doublePrecision("contract_value"),
  status: text("status").default("upcoming").notNull(),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  accountIdx: index("renewals_account_id_idx").on(t.accountId),
}));
export const insertRenewalSchema = createInsertSchema(renewals).omit({ id: true, createdAt: true });
export type Renewal = typeof renewals.$inferSelect;
export type CreateRenewalRequest = z.infer<typeof insertRenewalSchema>;

export const supportTickets = pgTable("support_tickets", {
  id: serial("id").primaryKey(),
  accountId: integer("account_id").references(() => companies.id),
  contactId: integer("contact_id").references(() => contacts.id),
  subject: text("subject").notNull(),
  description: text("description"),
  status: text("status").default("open").notNull(),
  priority: text("priority").default("medium"),
  assignedTo: integer("assigned_to"),
  sourceChannel: text("source_channel"),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  updatedAt: timestamp("updated_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  accountIdx: index("support_tickets_account_id_idx").on(t.accountId),
  statusIdx: index("support_tickets_status_idx").on(t.status),
}));
export const insertSupportTicketSchema = createInsertSchema(supportTickets).omit({ id: true, createdAt: true, updatedAt: true });
export type SupportTicket = typeof supportTickets.$inferSelect;
export type CreateSupportTicketRequest = z.infer<typeof insertSupportTicketSchema>;

export const attributionTouches = pgTable("attribution_touches", {
  id: serial("id").primaryKey(),
  contactId: integer("contact_id").references(() => contacts.id),
  dealId: integer("deal_id").references(() => deals.id),
  campaignId: integer("campaign_id").references(() => campaigns.id),
  channel: text("channel"),
  touchType: text("touch_type"),
  touchTimestamp: timestamp("touch_timestamp").default(sql`CURRENT_TIMESTAMP`).notNull(),
  attributionWeight: doublePrecision("attribution_weight"),
});
export const insertAttributionTouchSchema = createInsertSchema(attributionTouches).omit({ id: true });
export type AttributionTouch = typeof attributionTouches.$inferSelect;

export const slaDefinitions = pgTable("sla_definitions", {
  id: serial("id").primaryKey(),
  slaName: text("sla_name").notNull(),
  entityType: text("entity_type").notNull(),
  metric: text("metric").notNull(),
  thresholdHours: doublePrecision("threshold_hours"),
  escalationUserId: integer("escalation_user_id"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertSlaDefinitionSchema = createInsertSchema(slaDefinitions).omit({ id: true, createdAt: true });
export type SlaDefinition = typeof slaDefinitions.$inferSelect;

export const sysSchemaFieldMap = pgTable("sys_schema_field_map", {
  id: serial("id").primaryKey(),
  sourceSystemId: integer("source_system_id"),
  sourceEntityType: text("source_entity_type").notNull(),
  sourceFieldName: text("source_field_name").notNull(),
  targetTable: text("target_table").notNull(),
  targetFieldName: text("target_field_name").notNull(),
  fieldType: text("field_type"),
  transformRule: text("transform_rule"),
});
export const insertSysSchemaFieldMapSchema = createInsertSchema(sysSchemaFieldMap).omit({ id: true });
export type SysSchemaFieldMap = typeof sysSchemaFieldMap.$inferSelect;

// =====================================================
// TIER 3 — Extended Business Tables
// =====================================================

export const pricingModels = pgTable("pricing_models", {
  id: serial("id").primaryKey(),
  productId: integer("product_id"),
  pricingType: text("pricing_type").notNull(),
  modelName: text("model_name").notNull(),
  basePrice: doublePrecision("base_price"),
  currency: text("currency").default("USD"),
  billingCadence: text("billing_cadence"),
  outcomeMetric: text("outcome_metric"),
  seatMin: integer("seat_min"),
  seatMax: integer("seat_max"),
  pricePerSeat: doublePrecision("price_per_seat"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertPricingModelSchema = createInsertSchema(pricingModels).omit({ id: true, createdAt: true });
export type PricingModel = typeof pricingModels.$inferSelect;
export type CreatePricingModelRequest = z.infer<typeof insertPricingModelSchema>;

export const pmfVariants = pgTable("pmf_variants", {
  id: serial("id").primaryKey(),
  pmfMatrixId: integer("pmf_matrix_id").references(() => pmfMatrix.id),
  variantName: text("variant_name").notNull(),
  variantType: text("variant_type"),
  industryVertical: text("industry_vertical"),
  personaArchetype: text("persona_archetype"),
  painPointsJson: jsonb("pain_points_json").$type<string[]>(),
  valuePropsJson: jsonb("value_props_json").$type<string[]>(),
  winRate: doublePrecision("win_rate"),
  avgDealSize: doublePrecision("avg_deal_size"),
  confidenceScore: doublePrecision("confidence_score"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertPmfVariantSchema = createInsertSchema(pmfVariants).omit({ id: true, createdAt: true });
export type PmfVariant = typeof pmfVariants.$inferSelect;

export const valueClaims = pgTable("value_claims", {
  id: serial("id").primaryKey(),
  moduleId: integer("module_id"),
  claimStatement: text("claim_statement").notNull(),
  claimCategory: text("claim_category"),
  quantifiable: boolean("quantifiable").default(false),
  metricName: text("metric_name"),
  metricValue: text("metric_value"),
  evidenceUrl: text("evidence_url"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertValueClaimSchema = createInsertSchema(valueClaims).omit({ id: true, createdAt: true });
export type ValueClaimRecord = typeof valueClaims.$inferSelect;
export type CreateValueClaimRequest = z.infer<typeof insertValueClaimSchema>;

export const qualificationSlabs = pgTable("qualification_slabs", {
  id: serial("id").primaryKey(),
  lifecycleStage: text("lifecycle_stage").notNull(),
  slabName: text("slab_name").notNull(),
  minScore: integer("min_score"),
  maxScore: integer("max_score"),
  requiredEventsJson: jsonb("required_events_json").$type<string[]>(),
  autoPromote: boolean("auto_promote").default(false),
  autoDemote: boolean("auto_demote").default(false),
});
export const insertQualificationSlabSchema = createInsertSchema(qualificationSlabs).omit({ id: true });
export type QualificationSlab = typeof qualificationSlabs.$inferSelect;

export const contentVariants = pgTable("content_variants", {
  id: serial("id").primaryKey(),
  contentAssetId: integer("content_asset_id").references(() => contentAssets.id),
  variantLabel: text("variant_label"),
  variantLevel: text("variant_level"),
  segmentId: integer("segment_id"),
  personaId: integer("persona_id"),
  subjectLine: text("subject_line"),
  bodySnippet: text("body_snippet"),
  ctaText: text("cta_text"),
  toneProfile: text("tone_profile"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertContentVariantSchema = createInsertSchema(contentVariants).omit({ id: true, createdAt: true });
export type ContentVariant = typeof contentVariants.$inferSelect;

export const externalSignals = pgTable("external_signals", {
  id: serial("id").primaryKey(),
  signalType: text("signal_type").notNull(),
  signalSource: text("signal_source"),
  signalTitle: text("signal_title"),
  signalBody: text("signal_body"),
  sentimentScore: doublePrecision("sentiment_score"),
  relevanceScore: doublePrecision("relevance_score"),
  isActionable: boolean("is_actionable").default(false),
  accountId: integer("account_id"),
  contactId: integer("contact_id"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  typeIdx: index("external_signals_type_idx").on(t.signalType),
}));
export const insertExternalSignalSchema = createInsertSchema(externalSignals).omit({ id: true, createdAt: true });
export type ExternalSignal = typeof externalSignals.$inferSelect;

export const vectorStores = pgTable("vector_stores", {
  id: serial("id").primaryKey(),
  storeName: text("store_name").notNull(),
  provider: text("provider").notNull(),
  indexName: text("index_name"),
  dimensions: integer("dimensions"),
  distanceMetric: text("distance_metric").default("cosine"),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertVectorStoreSchema = createInsertSchema(vectorStores).omit({ id: true, createdAt: true });
export type VectorStore = typeof vectorStores.$inferSelect;

export const vectorEmbeddings = pgTable("vector_embeddings", {
  id: serial("id").primaryKey(),
  entityType: text("entity_type").notNull(),
  entityId: integer("entity_id").notNull(),
  embeddingModel: text("embedding_model"),
  embeddingDimension: integer("embedding_dimension"),
  sourceText: text("source_text"),
  isStale: boolean("is_stale").default(false),
  storeId: integer("store_id"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  entityIdx: index("vector_embeddings_entity_idx").on(t.entityType, t.entityId),
}));
export const insertVectorEmbeddingSchema = createInsertSchema(vectorEmbeddings).omit({ id: true, createdAt: true });
export type VectorEmbedding = typeof vectorEmbeddings.$inferSelect;

export const agentWorkflows = pgTable("agent_workflows", {
  id: serial("id").primaryKey(),
  agentName: text("agent_name").notNull(),
  agentType: text("agent_type").notNull(),
  agentVersion: text("agent_version").default("1.0"),
  triggerType: text("trigger_type"),
  triggerConfigJson: jsonb("trigger_config_json").$type<Record<string, unknown>>(),
  llmModel: text("llm_model"),
  isActive: boolean("is_active").default(true).notNull(),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdBy: varchar("created_by"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  updatedAt: timestamp("updated_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertAgentWorkflowSchema = createInsertSchema(agentWorkflows).omit({ id: true, createdAt: true, updatedAt: true });
export type AgentWorkflow = typeof agentWorkflows.$inferSelect;
export type CreateAgentWorkflowRequest = z.infer<typeof insertAgentWorkflowSchema>;

export const agentActions = pgTable("agent_actions", {
  id: serial("id").primaryKey(),
  workflowId: integer("workflow_id").references(() => agentWorkflows.id),
  actionName: text("action_name").notNull(),
  actionType: text("action_type").notNull(),
  targetEntityType: text("target_entity_type"),
  status: text("status").default("pending").notNull(),
  tokenUsage: integer("token_usage"),
  costUsd: doublePrecision("cost_usd"),
  resultJson: jsonb("result_json").$type<Record<string, unknown>>(),
  parentActionId: integer("parent_action_id"),
  branchCondition: jsonb("branch_condition").$type<Record<string, unknown>>(),
  branchType: text("branch_type"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  workflowIdx: index("agent_actions_workflow_id_idx").on(t.workflowId),
}));
export const insertAgentActionSchema = createInsertSchema(agentActions).omit({ id: true, createdAt: true });
export type AgentAction = typeof agentActions.$inferSelect;

export const agentTriggers = pgTable("agent_triggers", {
  id: serial("id").primaryKey(),
  triggerName: text("trigger_name").notNull(),
  triggerSource: text("trigger_source"),
  triggerCondition: text("trigger_condition"),
  workflowId: integer("workflow_id"),
  isEnabled: boolean("is_enabled").default(true),
  triggerField: text("trigger_field"),
  triggerOldValue: text("trigger_old_value"),
  triggerNewValue: text("trigger_new_value"),
  triggerEntityType: text("trigger_entity_type"),
  triggerOperator: text("trigger_operator"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertAgentTriggerSchema = createInsertSchema(agentTriggers).omit({ id: true, createdAt: true });
export type AgentTrigger = typeof agentTriggers.$inferSelect;

export const bookingLinks = pgTable("booking_links", {
  id: serial("id").primaryKey(),
  title: text("title"),
  slug: text("slug").unique(),
  description: text("description"),
  assignedRepId: integer("assigned_rep_id"),
  provider: text("provider"),
  bookingUrl: text("booking_url"),
  meetingDuration: integer("meeting_duration"),
  duration: integer("duration").default(30),
  availableHours: jsonb("available_hours").$type<Record<string, string[]>>(),
  bufferMinutes: integer("buffer_minutes").default(0),
  isActive: boolean("is_active").default(true),
  totalBookings: integer("total_bookings").default(0),
  graphNodeIri: text("graph_node_iri"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertBookingLinkSchema = createInsertSchema(bookingLinks).omit({ id: true, createdAt: true });
export type BookingLink = typeof bookingLinks.$inferSelect;
export type CreateBookingLinkRequest = z.infer<typeof insertBookingLinkSchema>;

export const eventsWebinars = pgTable("events_webinars", {
  id: serial("id").primaryKey(),
  campaignId: integer("campaign_id"),
  webinarTitle: text("webinar_title").notNull(),
  platform: text("platform"),
  scheduledAt: timestamp("scheduled_at"),
  registrationCount: integer("registration_count").default(0),
  attendeeCount: integer("attendee_count").default(0),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertEventsWebinarSchema = createInsertSchema(eventsWebinars).omit({ id: true, createdAt: true });
export type EventsWebinar = typeof eventsWebinars.$inferSelect;

export const eventsTradeShows = pgTable("events_trade_shows", {
  id: serial("id").primaryKey(),
  brandId: integer("brand_id"),
  showName: text("show_name").notNull(),
  location: text("location"),
  startDate: timestamp("start_date"),
  endDate: timestamp("end_date"),
  leadsCollected: integer("leads_collected").default(0),
  totalCost: doublePrecision("total_cost"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertEventsTradeShowSchema = createInsertSchema(eventsTradeShows).omit({ id: true, createdAt: true });
export type EventsTradeShow = typeof eventsTradeShows.$inferSelect;

export const referralPrograms = pgTable("referral_programs", {
  id: serial("id").primaryKey(),
  brandId: integer("brand_id"),
  programName: text("program_name").notNull(),
  programType: text("program_type"),
  rewardType: text("reward_type"),
  rewardValue: doublePrecision("reward_value"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertReferralProgramSchema = createInsertSchema(referralPrograms).omit({ id: true, createdAt: true });
export type ReferralProgram = typeof referralPrograms.$inferSelect;

export const dataQualityRules = pgTable("data_quality_rules", {
  id: serial("id").primaryKey(),
  ruleName: text("rule_name").notNull(),
  ruleType: text("rule_type").notNull(),
  cadence: text("cadence"),
  targetEntityType: text("target_entity_type"),
  actionOnFail: text("action_on_fail"),
  lastRunResult: text("last_run_result"),
  lastRunAt: timestamp("last_run_at"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertDataQualityRuleSchema = createInsertSchema(dataQualityRules).omit({ id: true, createdAt: true });
export type DataQualityRule = typeof dataQualityRules.$inferSelect;

export const seoKeywords = pgTable("seo_keywords", {
  id: serial("id").primaryKey(),
  keywordText: text("keyword_text").notNull(),
  searchVolume: integer("search_volume"),
  difficulty: doublePrecision("difficulty"),
  currentRank: integer("current_rank"),
  contentAssetId: integer("content_asset_id"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertSeoKeywordSchema = createInsertSchema(seoKeywords).omit({ id: true, createdAt: true });
export type SeoKeyword = typeof seoKeywords.$inferSelect;

export const segmentDriftLog = pgTable("segment_drift_log", {
  id: serial("id").primaryKey(),
  segmentId: integer("segment_id").references(() => segments.id),
  snapshotDate: timestamp("snapshot_date").notNull(),
  memberCountBefore: integer("member_count_before"),
  memberCountAfter: integer("member_count_after"),
  driftPct: doublePrecision("drift_pct"),
  driftDirection: text("drift_direction"),
  alertTriggered: boolean("alert_triggered").default(false),
});
export const insertSegmentDriftLogSchema = createInsertSchema(segmentDriftLog).omit({ id: true });
export type SegmentDriftLog = typeof segmentDriftLog.$inferSelect;

export const suppressionEntries = pgTable("suppression_entries", {
  id: serial("id").primaryKey(),
  suppressionReason: text("suppression_reason").notNull(),
  suppressedEntity: text("suppressed_entity").notNull(),
  suppressionScope: text("suppression_scope"),
  contactId: integer("contact_id"),
  expiresAt: timestamp("expires_at"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertSuppressionEntrySchema = createInsertSchema(suppressionEntries).omit({ id: true, createdAt: true });
export type SuppressionEntry = typeof suppressionEntries.$inferSelect;

export const notificationRules = pgTable("notification_rules", {
  id: serial("id").primaryKey(),
  ruleName: text("rule_name").notNull(),
  triggerEventType: text("trigger_event_type"),
  conditionExpr: text("condition_expr"),
  notifyChannel: text("notify_channel"),
  notifyRecipient: text("notify_recipient"),
  isEnabled: boolean("is_enabled").default(true),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertNotificationRuleSchema = createInsertSchema(notificationRules).omit({ id: true, createdAt: true });
export type NotificationRule = typeof notificationRules.$inferSelect;

export const linkedinMessages = pgTable("linkedin_messages", {
  id: serial("id").primaryKey(),
  contactId: integer("contact_id").references(() => contacts.id),
  msgType: text("msg_type").notNull(),
  messageBody: text("message_body"),
  sentAt: timestamp("sent_at"),
  deliveredAt: timestamp("delivered_at"),
  readAt: timestamp("read_at"),
  campaignStepRef: integer("campaign_step_ref"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  contactIdx: index("linkedin_messages_contact_id_idx").on(t.contactId),
}));
export const insertLinkedinMessageSchema = createInsertSchema(linkedinMessages).omit({ id: true, createdAt: true });
export type LinkedinMessage = typeof linkedinMessages.$inferSelect;

export const whatsappMessages = pgTable("whatsapp_messages", {
  id: serial("id").primaryKey(),
  contactId: integer("contact_id").references(() => contacts.id),
  msgType: text("msg_type").notNull(),
  templateName: text("template_name"),
  messageBody: text("message_body"),
  sentAt: timestamp("sent_at"),
  deliveredAt: timestamp("delivered_at"),
  mediaUrl: text("media_url"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  contactIdx: index("whatsapp_messages_contact_id_idx").on(t.contactId),
}));
export const insertWhatsappMessageSchema = createInsertSchema(whatsappMessages).omit({ id: true, createdAt: true });
export type WhatsappMessage = typeof whatsappMessages.$inferSelect;

// =====================================================
// TIER 3 — Domain Extension Tables
// =====================================================

export const impactMetrics = pgTable("impact_metrics", {
  id: serial("id").primaryKey(),
  metricName: text("metric_name").notNull(),
  metricCategory: text("metric_category"),
  targetValue: doublePrecision("target_value"),
  currentValue: doublePrecision("current_value"),
  unit: text("unit"),
  accountId: integer("account_id"),
  dealId: integer("deal_id"),
  measuredAt: timestamp("measured_at"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertImpactMetricSchema = createInsertSchema(impactMetrics).omit({ id: true, createdAt: true });
export type ImpactMetric = typeof impactMetrics.$inferSelect;
export type CreateImpactMetricRequest = z.infer<typeof insertImpactMetricSchema>;

export const financialOutcomes = pgTable("financial_outcomes", {
  id: serial("id").primaryKey(),
  accountId: integer("account_id"),
  dealId: integer("deal_id"),
  outcomeType: text("outcome_type").notNull(),
  revenueImpact: doublePrecision("revenue_impact"),
  costSavings: doublePrecision("cost_savings"),
  roiPct: doublePrecision("roi_pct"),
  timeToValueDays: integer("time_to_value_days"),
  measuredAt: timestamp("measured_at"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertFinancialOutcomeSchema = createInsertSchema(financialOutcomes).omit({ id: true, createdAt: true });
export type FinancialOutcome = typeof financialOutcomes.$inferSelect;

export const nonFinancialOutcomes = pgTable("non_financial_outcomes", {
  id: serial("id").primaryKey(),
  accountId: integer("account_id"),
  dealId: integer("deal_id"),
  outcomeType: text("outcome_type").notNull(),
  description: text("description"),
  qualitativeScore: doublePrecision("qualitative_score"),
  measuredAt: timestamp("measured_at"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertNonFinancialOutcomeSchema = createInsertSchema(nonFinancialOutcomes).omit({ id: true, createdAt: true });
export type NonFinancialOutcome = typeof nonFinancialOutcomes.$inferSelect;

export const playbookStages = pgTable("playbook_stages", {
  id: serial("id").primaryKey(),
  stageName: text("stage_name").notNull(),
  stageOrder: integer("stage_order").notNull(),
  description: text("description"),
  entryCondition: text("entry_condition"),
  exitCondition: text("exit_condition"),
  pipelineId: integer("pipeline_id"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertPlaybookStageSchema = createInsertSchema(playbookStages).omit({ id: true, createdAt: true });
export type PlaybookStage = typeof playbookStages.$inferSelect;
export type CreatePlaybookStageRequest = z.infer<typeof insertPlaybookStageSchema>;

export const stageTransitions = pgTable("stage_transitions", {
  id: serial("id").primaryKey(),
  fromStageId: integer("from_stage_id").references(() => playbookStages.id),
  toStageId: integer("to_stage_id").references(() => playbookStages.id),
  transitionCondition: text("transition_condition"),
  isAutomatic: boolean("is_automatic").default(false),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertStageTransitionSchema = createInsertSchema(stageTransitions).omit({ id: true, createdAt: true });
export type StageTransition = typeof stageTransitions.$inferSelect;

export const stageDependencies = pgTable("stage_dependencies", {
  id: serial("id").primaryKey(),
  stageId: integer("stage_id").references(() => playbookStages.id),
  dependsOnStageId: integer("depends_on_stage_id").references(() => playbookStages.id),
  dependencyType: text("dependency_type"),
});
export const insertStageDependencySchema = createInsertSchema(stageDependencies).omit({ id: true });
export type StageDependency = typeof stageDependencies.$inferSelect;

export const feedbackSignals = pgTable("feedback_signals", {
  id: serial("id").primaryKey(),
  signalType: text("signal_type").notNull(),
  source: text("source"),
  entityType: text("entity_type"),
  entityId: integer("entity_id"),
  signalValue: text("signal_value"),
  confidence: doublePrecision("confidence"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertFeedbackSignalSchema = createInsertSchema(feedbackSignals).omit({ id: true, createdAt: true });
export type FeedbackSignal = typeof feedbackSignals.$inferSelect;
export type CreateFeedbackSignalRequest = z.infer<typeof insertFeedbackSignalSchema>;

export const refinementActions = pgTable("refinement_actions", {
  id: serial("id").primaryKey(),
  feedbackSignalId: integer("feedback_signal_id").references(() => feedbackSignals.id),
  actionType: text("action_type").notNull(),
  description: text("description"),
  status: text("status").default("pending"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertRefinementActionSchema = createInsertSchema(refinementActions).omit({ id: true, createdAt: true });
export type RefinementAction = typeof refinementActions.$inferSelect;

export const eightQuestionResponses = pgTable("eight_question_responses", {
  id: serial("id").primaryKey(),
  accountId: integer("account_id"),
  dealId: integer("deal_id"),
  questionNumber: integer("question_number").notNull(),
  questionText: text("question_text").notNull(),
  responseText: text("response_text"),
  score: integer("score"),
  respondedAt: timestamp("responded_at"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertEightQuestionResponseSchema = createInsertSchema(eightQuestionResponses).omit({ id: true, createdAt: true });
export type EightQuestionResponse = typeof eightQuestionResponses.$inferSelect;

export const customerMeetingNotes = pgTable("customer_meeting_notes", {
  id: serial("id").primaryKey(),
  accountId: integer("account_id"),
  contactId: integer("contact_id"),
  dealId: integer("deal_id"),
  meetingDate: timestamp("meeting_date"),
  attendeesJson: jsonb("attendees_json").$type<string[]>(),
  notesText: text("notes_text"),
  actionItemsJson: jsonb("action_items_json").$type<string[]>(),
  sentiment: text("sentiment"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertCustomerMeetingNoteSchema = createInsertSchema(customerMeetingNotes).omit({ id: true, createdAt: true });
export type CustomerMeetingNote = typeof customerMeetingNotes.$inferSelect;

export const customerRecordings = pgTable("customer_recordings", {
  id: serial("id").primaryKey(),
  meetingNoteId: integer("meeting_note_id"),
  recordingUrl: text("recording_url"),
  durationSeconds: integer("duration_seconds"),
  transcriptStatus: text("transcript_status").default("pending"),
  transcriptText: text("transcript_text"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertCustomerRecordingSchema = createInsertSchema(customerRecordings).omit({ id: true, createdAt: true });
export type CustomerRecording = typeof customerRecordings.$inferSelect;

export const customerFeedbackCaptures = pgTable("customer_feedback_captures", {
  id: serial("id").primaryKey(),
  accountId: integer("account_id"),
  contactId: integer("contact_id"),
  feedbackType: text("feedback_type").notNull(),
  feedbackText: text("feedback_text"),
  rating: integer("rating"),
  source: text("source"),
  capturedAt: timestamp("captured_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertCustomerFeedbackCaptureSchema = createInsertSchema(customerFeedbackCaptures).omit({ id: true, createdAt: true });
export type CustomerFeedbackCapture = typeof customerFeedbackCaptures.$inferSelect;

export const featureRequirements = pgTable("feature_requirements", {
  id: serial("id").primaryKey(),
  productId: integer("product_id"),
  requirementTitle: text("requirement_title").notNull(),
  description: text("description"),
  priority: text("priority").default("medium"),
  status: text("status").default("proposed"),
  requestedBy: integer("requested_by"),
  sourceType: text("source_type"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  updatedAt: timestamp("updated_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertFeatureRequirementSchema = createInsertSchema(featureRequirements).omit({ id: true, createdAt: true, updatedAt: true });
export type FeatureRequirement = typeof featureRequirements.$inferSelect;

export const backlogItems = pgTable("backlog_items", {
  id: serial("id").primaryKey(),
  productId: integer("product_id"),
  title: text("title").notNull(),
  description: text("description"),
  itemType: text("item_type").default("story"),
  priority: text("priority").default("medium"),
  status: text("status").default("backlog"),
  storyPoints: integer("story_points"),
  sprintId: text("sprint_id"),
  featureRequirementId: integer("feature_requirement_id"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  updatedAt: timestamp("updated_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertBacklogItemSchema = createInsertSchema(backlogItems).omit({ id: true, createdAt: true, updatedAt: true });
export type BacklogItemRecord = typeof backlogItems.$inferSelect;

export const productInsights = pgTable("product_insights", {
  id: serial("id").primaryKey(),
  productId: integer("product_id"),
  insightType: text("insight_type").notNull(),
  insightText: text("insight_text"),
  sourceType: text("source_type"),
  sourceId: integer("source_id"),
  confidence: doublePrecision("confidence"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertProductInsightSchema = createInsertSchema(productInsights).omit({ id: true, createdAt: true });
export type ProductInsight = typeof productInsights.$inferSelect;

export const raciEntries = pgTable("raci_entries", {
  id: serial("id").primaryKey(),
  processName: text("process_name").notNull(),
  taskName: text("task_name").notNull(),
  responsibleId: integer("responsible_id"),
  accountableId: integer("accountable_id"),
  consultedIds: jsonb("consulted_ids").$type<number[]>(),
  informedIds: jsonb("informed_ids").$type<number[]>(),
  isAiAssisted: boolean("is_ai_assisted").default(false),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertRaciEntrySchema = createInsertSchema(raciEntries).omit({ id: true, createdAt: true });
export type RaciEntry = typeof raciEntries.$inferSelect;

export const aiWorkloadAllocations = pgTable("ai_workload_allocations", {
  id: serial("id").primaryKey(),
  taskName: text("task_name").notNull(),
  aiSharePct: doublePrecision("ai_share_pct"),
  humanSharePct: doublePrecision("human_share_pct"),
  llmModel: text("llm_model"),
  estimatedTokens: integer("estimated_tokens"),
  estimatedCostUsd: doublePrecision("estimated_cost_usd"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertAiWorkloadAllocationSchema = createInsertSchema(aiWorkloadAllocations).omit({ id: true, createdAt: true });
export type AiWorkloadAllocation = typeof aiWorkloadAllocations.$inferSelect;

export const humanTimeInvestments = pgTable("human_time_investments", {
  id: serial("id").primaryKey(),
  userId: integer("user_id"),
  taskName: text("task_name").notNull(),
  hoursSpent: doublePrecision("hours_spent"),
  taskDate: timestamp("task_date"),
  category: text("category"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertHumanTimeInvestmentSchema = createInsertSchema(humanTimeInvestments).omit({ id: true, createdAt: true });
export type HumanTimeInvestment = typeof humanTimeInvestments.$inferSelect;

export const multimodalAssets = pgTable("multimodal_assets", {
  id: serial("id").primaryKey(),
  assetType: text("asset_type").notNull(),
  fileName: text("file_name").notNull(),
  fileUrl: text("file_url"),
  mimeType: text("mime_type"),
  fileSizeBytes: integer("file_size_bytes"),
  entityType: text("entity_type"),
  entityId: integer("entity_id"),
  processingStatus: text("processing_status").default("pending"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  entityIdx: index("multimodal_assets_entity_idx").on(t.entityType, t.entityId),
  typeIdx: index("multimodal_assets_type_idx").on(t.assetType),
}));
export const insertMultimodalAssetSchema = createInsertSchema(multimodalAssets).omit({ id: true, createdAt: true });
export type MultimodalAsset = typeof multimodalAssets.$inferSelect;
export type CreateMultimodalAssetRequest = z.infer<typeof insertMultimodalAssetSchema>;

export const transcriptionRecords = pgTable("transcription_records", {
  id: serial("id").primaryKey(),
  multimodalAssetId: integer("multimodal_asset_id").references(() => multimodalAssets.id),
  transcriptText: text("transcript_text"),
  language: text("language").default("en"),
  confidence: doublePrecision("confidence"),
  provider: text("provider"),
  durationSeconds: integer("duration_seconds"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertTranscriptionRecordSchema = createInsertSchema(transcriptionRecords).omit({ id: true, createdAt: true });
export type TranscriptionRecord = typeof transcriptionRecords.$inferSelect;

export const ocrRecords = pgTable("ocr_records", {
  id: serial("id").primaryKey(),
  multimodalAssetId: integer("multimodal_asset_id").references(() => multimodalAssets.id),
  extractedText: text("extracted_text"),
  confidence: doublePrecision("confidence"),
  provider: text("provider"),
  pageCount: integer("page_count"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertOcrRecordSchema = createInsertSchema(ocrRecords).omit({ id: true, createdAt: true });
export type OcrRecord = typeof ocrRecords.$inferSelect;

export const multimodalEmbeddings = pgTable("multimodal_embeddings", {
  id: serial("id").primaryKey(),
  multimodalAssetId: integer("multimodal_asset_id").references(() => multimodalAssets.id),
  embeddingModel: text("embedding_model"),
  embeddingDimension: integer("embedding_dimension"),
  sourceType: text("source_type"),
  isStale: boolean("is_stale").default(false),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertMultimodalEmbeddingSchema = createInsertSchema(multimodalEmbeddings).omit({ id: true, createdAt: true });
export type MultimodalEmbedding = typeof multimodalEmbeddings.$inferSelect;

export const multimodalAnnotations = pgTable("multimodal_annotations", {
  id: serial("id").primaryKey(),
  multimodalAssetId: integer("multimodal_asset_id").references(() => multimodalAssets.id),
  annotationType: text("annotation_type").notNull(),
  annotationText: text("annotation_text"),
  boundingBox: jsonb("bounding_box").$type<Record<string, number>>(),
  timestamp: doublePrecision("timestamp_seconds"),
  createdBy: integer("created_by"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertMultimodalAnnotationSchema = createInsertSchema(multimodalAnnotations).omit({ id: true, createdAt: true });
export type MultimodalAnnotation = typeof multimodalAnnotations.$inferSelect;

export const multimodalProcessingJobs = pgTable("multimodal_processing_jobs", {
  id: serial("id").primaryKey(),
  multimodalAssetId: integer("multimodal_asset_id").references(() => multimodalAssets.id),
  jobType: text("job_type").notNull(),
  status: text("status").default("queued").notNull(),
  provider: text("provider"),
  startedAt: timestamp("started_at"),
  completedAt: timestamp("completed_at"),
  errorMessage: text("error_message"),
  resultJson: jsonb("result_json").$type<Record<string, unknown>>(),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertMultimodalProcessingJobSchema = createInsertSchema(multimodalProcessingJobs).omit({ id: true, createdAt: true });
export type MultimodalProcessingJob = typeof multimodalProcessingJobs.$inferSelect;

// =====================================================
// TIER 4 — Access & Auth (RBAC)
// =====================================================

export const authRoles = pgTable("auth_roles", {
  id: serial("id").primaryKey(),
  roleName: text("role_name").notNull().unique(),
  description: text("description"),
  isSystem: boolean("is_system").default(false),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertAuthRoleSchema = createInsertSchema(authRoles).omit({ id: true, createdAt: true });
export type AuthRole = typeof authRoles.$inferSelect;

export const authPermissions = pgTable("auth_permissions", {
  id: serial("id").primaryKey(),
  permissionCode: text("permission_code").notNull().unique(),
  resourceType: text("resource_type").notNull(),
  action: text("action").notNull(),
  description: text("description"),
});
export const insertAuthPermissionSchema = createInsertSchema(authPermissions).omit({ id: true });
export type AuthPermission = typeof authPermissions.$inferSelect;

export const authRolePermissions = pgTable("auth_role_permissions", {
  id: serial("id").primaryKey(),
  roleId: integer("role_id").references(() => authRoles.id, { onDelete: "cascade" }),
  permissionId: integer("permission_id").references(() => authPermissions.id, { onDelete: "cascade" }),
});
export const insertAuthRolePermissionSchema = createInsertSchema(authRolePermissions).omit({ id: true });
export type AuthRolePermission = typeof authRolePermissions.$inferSelect;

export const authUserRoles = pgTable("auth_user_roles", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull(),
  roleId: integer("role_id").references(() => authRoles.id, { onDelete: "cascade" }),
  assignedAt: timestamp("assigned_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertAuthUserRoleSchema = createInsertSchema(authUserRoles).omit({ id: true, assignedAt: true });
export type AuthUserRole = typeof authUserRoles.$inferSelect;

export const authApiKeys = pgTable("auth_api_keys", {
  id: serial("id").primaryKey(),
  keyHash: text("key_hash").notNull(),
  userId: varchar("user_id"),
  keyName: text("key_name"),
  scopes: jsonb("scopes").$type<string[]>(),
  expiresAt: timestamp("expires_at"),
  lastUsedAt: timestamp("last_used_at"),
  isRevoked: boolean("is_revoked").default(false),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertAuthApiKeySchema = createInsertSchema(authApiKeys).omit({ id: true, createdAt: true });
export type AuthApiKey = typeof authApiKeys.$inferSelect;

export const auditLog = pgTable("audit_log", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id"),
  action: text("action").notNull(),
  entityType: text("entity_type"),
  entityId: text("entity_id"),
  oldValue: jsonb("old_value").$type<Record<string, unknown>>(),
  newValue: jsonb("new_value").$type<Record<string, unknown>>(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  userIdx: index("audit_log_user_id_idx").on(t.userId),
  entityIdx: index("audit_log_entity_idx").on(t.entityType, t.entityId),
  actionIdx: index("audit_log_action_idx").on(t.action),
  workspaceIdx: index("audit_log_workspace_id_idx").on(t.workspaceId),
}));
export const insertAuditLogSchema = createInsertSchema(auditLog).omit({ id: true, createdAt: true });
export type AuditLogEntry = typeof auditLog.$inferSelect;

export const dataSubjectRequests = pgTable("data_subject_requests", {
  id: serial("id").primaryKey(),
  contactId: integer("contact_id"),
  requestType: text("request_type").notNull(),
  status: text("status").default("pending").notNull(),
  jurisdiction: text("jurisdiction"),
  requestedAt: timestamp("requested_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  completedAt: timestamp("completed_at"),
  notes: text("notes"),
});
export const insertDataSubjectRequestSchema = createInsertSchema(dataSubjectRequests).omit({ id: true, requestedAt: true });
export type DataSubjectRequest = typeof dataSubjectRequests.$inferSelect;

// =====================================================
// TIER 5 — Cache Tables
// =====================================================

export const cacheLeadScores = pgTable("cache_lead_scores", {
  id: serial("id").primaryKey(),
  contactId: integer("contact_id").references(() => contacts.id),
  totalScore: integer("total_score"),
  behavioralScore: integer("behavioral_score"),
  demographicScore: integer("demographic_score"),
  computedAt: timestamp("computed_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  expiresAt: timestamp("expires_at"),
});
export type CacheLeadScore = typeof cacheLeadScores.$inferSelect;

export const cacheCampaignMetrics = pgTable("cache_campaign_metrics", {
  id: serial("id").primaryKey(),
  campaignId: integer("campaign_id").references(() => campaigns.id),
  totalSent: integer("total_sent").default(0),
  totalOpened: integer("total_opened").default(0),
  totalClicked: integer("total_clicked").default(0),
  totalReplied: integer("total_replied").default(0),
  totalBounced: integer("total_bounced").default(0),
  openRate: doublePrecision("open_rate"),
  clickRate: doublePrecision("click_rate"),
  computedAt: timestamp("computed_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export type CacheCampaignMetric = typeof cacheCampaignMetrics.$inferSelect;

export const cacheFunnelMetrics = pgTable("cache_funnel_metrics", {
  id: serial("id").primaryKey(),
  stage: text("stage").notNull(),
  totalContacts: integer("total_contacts").default(0),
  conversionRate: doublePrecision("conversion_rate"),
  avgDaysInStage: doublePrecision("avg_days_in_stage"),
  computedAt: timestamp("computed_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export type CacheFunnelMetric = typeof cacheFunnelMetrics.$inferSelect;

export const cachePipelineForecast = pgTable("cache_pipeline_forecast", {
  id: serial("id").primaryKey(),
  pipelineId: integer("pipeline_id"),
  forecastPeriod: text("forecast_period"),
  weightedValue: doublePrecision("weighted_value"),
  bestCaseValue: doublePrecision("best_case_value"),
  worstCaseValue: doublePrecision("worst_case_value"),
  dealCount: integer("deal_count"),
  computedAt: timestamp("computed_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export type CachePipelineForecast = typeof cachePipelineForecast.$inferSelect;

export const cacheRepActivityMetrics = pgTable("cache_rep_activity_metrics", {
  id: serial("id").primaryKey(),
  repId: integer("rep_id"),
  periodStart: timestamp("period_start"),
  periodEnd: timestamp("period_end"),
  callsMade: integer("calls_made").default(0),
  emailsSent: integer("emails_sent").default(0),
  meetingsBooked: integer("meetings_booked").default(0),
  dealsCreated: integer("deals_created").default(0),
  dealsWon: integer("deals_won").default(0),
  computedAt: timestamp("computed_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export type CacheRepActivityMetric = typeof cacheRepActivityMetrics.$inferSelect;

export const cacheCustomerHealth = pgTable("cache_customer_health", {
  id: serial("id").primaryKey(),
  accountId: integer("account_id"),
  overallScore: doublePrecision("overall_score"),
  usageScore: doublePrecision("usage_score"),
  engagementScore: doublePrecision("engagement_score"),
  supportScore: doublePrecision("support_score"),
  computedAt: timestamp("computed_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export type CacheCustomerHealthEntry = typeof cacheCustomerHealth.$inferSelect;

export const cacheCohortAnalysis = pgTable("cache_cohort_analysis", {
  id: serial("id").primaryKey(),
  cohortMonth: text("cohort_month"),
  cohortSize: integer("cohort_size"),
  retentionM1: doublePrecision("retention_m1"),
  retentionM3: doublePrecision("retention_m3"),
  retentionM6: doublePrecision("retention_m6"),
  retentionM12: doublePrecision("retention_m12"),
  avgRevenuePerUser: doublePrecision("avg_revenue_per_user"),
  computedAt: timestamp("computed_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export type CacheCohortAnalysis = typeof cacheCohortAnalysis.$inferSelect;

export const cacheDedupCandidates = pgTable("cache_dedup_candidates", {
  id: serial("id").primaryKey(),
  entityType: text("entity_type").notNull(),
  entityAId: integer("entity_a_id").notNull(),
  entityBId: integer("entity_b_id").notNull(),
  similarityScore: doublePrecision("similarity_score"),
  matchFields: jsonb("match_fields").$type<string[]>(),
  status: text("status").default("pending"),
  computedAt: timestamp("computed_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export type CacheDedupCandidate = typeof cacheDedupCandidates.$inferSelect;

export const cacheTokenLookup = pgTable("cache_token_lookup", {
  id: serial("id").primaryKey(),
  token: text("token").notNull(),
  entityType: text("entity_type").notNull(),
  entityId: integer("entity_id").notNull(),
  sourceSystem: text("source_system"),
  computedAt: timestamp("computed_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  tokenIdx: index("cache_token_lookup_token_idx").on(t.token),
}));
export type CacheTokenLookup = typeof cacheTokenLookup.$inferSelect;

export const etlIngestionJobs = pgTable("etl_ingestion_jobs", {
  id: serial("id").primaryKey(),
  sourceSystem: text("source_system").notNull(),
  jobType: text("job_type").notNull(),
  status: text("status").default("pending").notNull(),
  totalRecords: integer("total_records"),
  processedRecords: integer("processed_records"),
  failedRecords: integer("failed_records"),
  startedAt: timestamp("started_at"),
  completedAt: timestamp("completed_at"),
  errorLog: text("error_log"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertEtlIngestionJobSchema = createInsertSchema(etlIngestionJobs).omit({ id: true, createdAt: true });
export type EtlIngestionJob = typeof etlIngestionJobs.$inferSelect;

export const etlUnresolvedTokens = pgTable("etl_unresolved_tokens", {
  id: serial("id").primaryKey(),
  sourceSystem: text("source_system").notNull(),
  sourceEntityType: text("source_entity_type").notNull(),
  sourceEntityId: text("source_entity_id").notNull(),
  rawPayload: jsonb("raw_payload").$type<Record<string, unknown>>(),
  reason: text("reason"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertEtlUnresolvedTokenSchema = createInsertSchema(etlUnresolvedTokens).omit({ id: true, createdAt: true });
export type EtlUnresolvedToken = typeof etlUnresolvedTokens.$inferSelect;

// =====================================================
// Quotes & Line Items
// =====================================================

export const quotes = pgTable("quotes", {
  id: serial("id").primaryKey(),
  dealId: integer("deal_id").references(() => deals.id),
  contactId: integer("contact_id").references(() => contacts.id),
  quoteNumber: text("quote_number"),
  title: text("title").notNull(),
  status: text("status").default("draft").notNull(),
  totalAmount: doublePrecision("total_amount").default(0),
  currency: text("currency").default("USD"),
  validUntil: timestamp("valid_until"),
  sentAt: timestamp("sent_at"),
  viewedAt: timestamp("viewed_at"),
  signedAt: timestamp("signed_at"),
  paymentStatus: text("payment_status"),
  notes: text("notes"),
  graphNodeIri: text("graph_node_iri"),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  updatedAt: timestamp("updated_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  dealIdx: index("quotes_deal_id_idx").on(t.dealId),
  statusIdx: index("quotes_status_idx").on(t.status),
}));
export const insertQuoteSchema = createInsertSchema(quotes).omit({ id: true, createdAt: true, updatedAt: true });
export type Quote = typeof quotes.$inferSelect;
export type CreateQuoteRequest = z.infer<typeof insertQuoteSchema>;

export const quoteLineItems = pgTable("quote_line_items", {
  id: serial("id").primaryKey(),
  quoteId: integer("quote_id").references(() => quotes.id, { onDelete: "cascade" }),
  productId: integer("product_id"),
  productName: text("product_name").notNull(),
  quantity: integer("quantity").default(1).notNull(),
  unitPrice: doublePrecision("unit_price").default(0).notNull(),
  discountPct: doublePrecision("discount_pct").default(0),
  lineTotal: doublePrecision("line_total").default(0).notNull(),
}, (t) => ({
  quoteIdx: index("quote_line_items_quote_id_idx").on(t.quoteId),
}));
export const insertQuoteLineItemSchema = createInsertSchema(quoteLineItems).omit({ id: true });
export type QuoteLineItem = typeof quoteLineItems.$inferSelect;
export type CreateQuoteLineItemRequest = z.infer<typeof insertQuoteLineItemSchema>;

// =====================================================
// Deal Stage History
// =====================================================

export const dealStageHistory = pgTable("deal_stage_history", {
  id: serial("id").primaryKey(),
  dealId: integer("deal_id").references(() => deals.id, { onDelete: "cascade" }).notNull(),
  fromStage: text("from_stage"),
  toStage: text("to_stage").notNull(),
  changedBy: text("changed_by"),
  changedAt: timestamp("changed_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  dealIdx: index("deal_stage_history_deal_idx").on(t.dealId),
}));
export const insertDealStageHistorySchema = createInsertSchema(dealStageHistory).omit({ id: true, changedAt: true });
export type DealStageHistory = typeof dealStageHistory.$inferSelect;
export type CreateDealStageHistoryRequest = z.infer<typeof insertDealStageHistorySchema>;

// =====================================================
// Pipeline Stage Automations
// =====================================================

export const pipelineStageAutomations = pgTable("pipeline_stage_automations", {
  id: serial("id").primaryKey(),
  pipelineId: integer("pipeline_id").references(() => pipelines.id, { onDelete: "cascade" }),
  dealStageCode: text("deal_stage_code").notNull(),
  actionType: text("action_type").notNull(),
  actionConfig: jsonb("action_config").$type<Record<string, unknown>>(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  pipelineIdx: index("pipeline_stage_auto_pipeline_idx").on(t.pipelineId),
  stageIdx: index("pipeline_stage_auto_stage_idx").on(t.dealStageCode),
}));
export const insertPipelineStageAutomationSchema = createInsertSchema(pipelineStageAutomations).omit({ id: true, createdAt: true });
export type PipelineStageAutomation = typeof pipelineStageAutomations.$inferSelect;
export type CreatePipelineStageAutomationRequest = z.infer<typeof insertPipelineStageAutomationSchema>;

// =========================
// Apollo.io: Saved Searches
// =========================
export const savedSearches = pgTable("saved_searches", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  entityType: text("entity_type").notNull(),
  filterCriteria: jsonb("filter_criteria").$type<Record<string, unknown>>().notNull(),
  notifyOnNew: boolean("notify_on_new").default(false),
  lastRunAt: timestamp("last_run_at"),
  resultCount: integer("result_count").default(0),
  graphNodeIri: text("graph_node_iri"),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertSavedSearchSchema = createInsertSchema(savedSearches).omit({ id: true, createdAt: true });
export type SavedSearch = typeof savedSearches.$inferSelect;
export type CreateSavedSearchRequest = z.infer<typeof insertSavedSearchSchema>;

// =========================
// Apollo.io: Contact Lists
// =========================
export const contactLists = pgTable("contact_lists", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  listType: text("list_type").default("static").notNull(),
  filterCriteria: jsonb("filter_criteria").$type<Record<string, unknown>>(),
  contactCount: integer("contact_count").default(0),
  graphNodeIri: text("graph_node_iri"),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertContactListSchema = createInsertSchema(contactLists).omit({ id: true, createdAt: true });
export type ContactList = typeof contactLists.$inferSelect;
export type CreateContactListRequest = z.infer<typeof insertContactListSchema>;

export const contactListMembers = pgTable("contact_list_members", {
  id: serial("id").primaryKey(),
  listId: integer("list_id").references(() => contactLists.id, { onDelete: "cascade" }).notNull(),
  contactId: integer("contact_id").references(() => contacts.id, { onDelete: "cascade" }).notNull(),
  addedAt: timestamp("added_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  listIdx: index("contact_list_members_list_idx").on(t.listId),
  contactIdx: index("contact_list_members_contact_idx").on(t.contactId),
}));
export const insertContactListMemberSchema = createInsertSchema(contactListMembers).omit({ id: true, addedAt: true });
export type ContactListMember = typeof contactListMembers.$inferSelect;

// =========================
// Apollo.io: Email Messages
// =========================
export const emailMessages = pgTable("email_messages", {
  id: serial("id").primaryKey(),
  contactId: integer("contact_id").references(() => contacts.id),
  companyId: integer("company_id").references(() => companies.id),
  subject: text("subject"),
  bodyHtml: text("body_html"),
  bodyText: text("body_text"),
  sentAt: timestamp("sent_at"),
  openedAt: timestamp("opened_at"),
  clickedAt: timestamp("clicked_at"),
  repliedAt: timestamp("replied_at"),
  bouncedAt: timestamp("bounced_at"),
  status: text("status").default("draft").notNull(),
  trackingId: text("tracking_id"),
  templateId: integer("template_id"),
  sequenceStepId: integer("sequence_step_id"),
  graphNodeIri: text("graph_node_iri"),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  contactIdx: index("email_messages_contact_idx").on(t.contactId),
  companyIdx: index("email_messages_company_idx").on(t.companyId),
  statusIdx: index("email_messages_status_idx").on(t.status),
}));
export const insertEmailMessageSchema = createInsertSchema(emailMessages).omit({ id: true, createdAt: true });
export type EmailMessage = typeof emailMessages.$inferSelect;
export type CreateEmailMessageRequest = z.infer<typeof insertEmailMessageSchema>;

// =========================
// Apollo.io: Call Records
// =========================
export const callRecords = pgTable("call_records", {
  id: serial("id").primaryKey(),
  contactId: integer("contact_id").references(() => contacts.id),
  companyId: integer("company_id").references(() => companies.id),
  direction: text("direction").default("outbound").notNull(),
  duration: integer("duration"),
  outcome: text("outcome"),
  notes: text("notes"),
  recordingUrl: text("recording_url"),
  transcriptText: text("transcript_text"),
  callerNumber: text("caller_number"),
  calleeNumber: text("callee_number"),
  startedAt: timestamp("started_at"),
  endedAt: timestamp("ended_at"),
  graphNodeIri: text("graph_node_iri"),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  contactIdx: index("call_records_contact_idx").on(t.contactId),
  companyIdx: index("call_records_company_idx").on(t.companyId),
}));
export const insertCallRecordSchema = createInsertSchema(callRecords).omit({ id: true, createdAt: true });
export type CallRecord = typeof callRecords.$inferSelect;
export type CreateCallRecordRequest = z.infer<typeof insertCallRecordSchema>;

// =========================
// Pipedrive: Leads Inbox
// =========================
export const leads = pgTable("leads", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  personName: text("person_name"),
  personEmail: text("person_email"),
  personPhone: text("person_phone"),
  organizationName: text("organization_name"),
  source: text("source"),
  sourceDetail: text("source_detail"),
  value: text("value"),
  currency: text("currency").default("USD"),
  expectedCloseDate: timestamp("expected_close_date"),
  labels: text("labels").array(),
  notes: text("notes"),
  ownerId: integer("owner_id"),
  status: text("status").default("new").notNull(),
  convertedDealId: integer("converted_deal_id").references(() => deals.id),
  convertedAt: timestamp("converted_at"),
  graphNodeIri: text("graph_node_iri"),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  updatedAt: timestamp("updated_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  statusIdx: index("leads_status_idx").on(t.status),
  workspaceIdx: index("leads_workspace_id_idx").on(t.workspaceId),
}));
export const insertLeadSchema = createInsertSchema(leads).omit({ id: true, createdAt: true, updatedAt: true });
export type Lead = typeof leads.$inferSelect;
export type CreateLeadRequest = z.infer<typeof insertLeadSchema>;

// =========================
// Pipedrive: Activity Reminders
// =========================
export const activityReminders = pgTable("activity_reminders", {
  id: serial("id").primaryKey(),
  activityId: integer("activity_id").references(() => activities.id).notNull(),
  reminderAt: timestamp("reminder_at").notNull(),
  status: text("status").default("pending").notNull(),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  activityIdx: index("activity_reminders_activity_idx").on(t.activityId),
  statusIdx: index("activity_reminders_status_idx").on(t.status),
}));
export const insertActivityReminderSchema = createInsertSchema(activityReminders).omit({ id: true, createdAt: true });
export type ActivityReminder = typeof activityReminders.$inferSelect;
export type CreateActivityReminderRequest = z.infer<typeof insertActivityReminderSchema>;

// =========================
// Pipedrive: File Attachments
// =========================
export const fileAttachments = pgTable("file_attachments", {
  id: serial("id").primaryKey(),
  entityType: text("entity_type").notNull(),
  entityId: integer("entity_id").notNull(),
  fileName: text("file_name").notNull(),
  fileSize: integer("file_size"),
  mimeType: text("mime_type"),
  fileUrl: text("file_url").notNull(),
  uploadedBy: text("uploaded_by"),
  graphNodeIri: text("graph_node_iri"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  entityIdx: index("file_attachments_entity_idx").on(t.entityType, t.entityId),
}));
export const insertFileAttachmentSchema = createInsertSchema(fileAttachments).omit({ id: true, createdAt: true });
export type FileAttachment = typeof fileAttachments.$inferSelect;
export type CreateFileAttachmentRequest = z.infer<typeof insertFileAttachmentSchema>;

// =========================
// Pipedrive: Bookings (uses existing bookingLinks table)
// =========================
export const bookings = pgTable("bookings", {
  id: serial("id").primaryKey(),
  bookingLinkId: integer("booking_link_id").references(() => bookingLinks.id).notNull(),
  guestName: text("guest_name").notNull(),
  guestEmail: text("guest_email").notNull(),
  startTime: timestamp("start_time").notNull(),
  endTime: timestamp("end_time").notNull(),
  status: text("status").default("confirmed").notNull(),
  notes: text("notes"),
  activityId: integer("activity_id").references(() => activities.id),
  graphNodeIri: text("graph_node_iri"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  linkIdx: index("bookings_link_idx").on(t.bookingLinkId),
}));
export const insertBookingSchema = createInsertSchema(bookings).omit({ id: true, createdAt: true });
export type Booking = typeof bookings.$inferSelect;
export type CreateBookingRequest = z.infer<typeof insertBookingSchema>;

// =========================
// Pipedrive: Sales Goals
// =========================
export const salesGoals = pgTable("sales_goals", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  type: text("type").notNull(),
  targetValue: doublePrecision("target_value").notNull(),
  currentValue: doublePrecision("current_value").default(0).notNull(),
  period: text("period").notNull(),
  periodStart: timestamp("period_start").notNull(),
  periodEnd: timestamp("period_end").notNull(),
  assigneeType: text("assignee_type").default("individual"),
  assigneeId: integer("assignee_id"),
  pipelineId: integer("pipeline_id"),
  activityType: text("activity_type"),
  status: text("status").default("active").notNull(),
  graphNodeIri: text("graph_node_iri"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  updatedAt: timestamp("updated_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertSalesGoalSchema = createInsertSchema(salesGoals).omit({ id: true, createdAt: true, updatedAt: true });
export type SalesGoal = typeof salesGoals.$inferSelect;
export type CreateSalesGoalRequest = z.infer<typeof insertSalesGoalSchema>;

// =========================
// Pipedrive: Custom Activity Types
// =========================
export const customActivityTypes = pgTable("custom_activity_types", {
  id: serial("id").primaryKey(),
  name: text("name").unique().notNull(),
  icon: text("icon"),
  color: text("color"),
  isDefault: boolean("is_default").default(false),
  isActive: boolean("is_active").default(true).notNull(),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertCustomActivityTypeSchema = createInsertSchema(customActivityTypes).omit({ id: true, createdAt: true });
export type CustomActivityType = typeof customActivityTypes.$inferSelect;
export type CreateCustomActivityTypeRequest = z.infer<typeof insertCustomActivityTypeSchema>;

// =========================
// Pipedrive: Webhooks
// =========================
export const webhooks = pgTable("webhooks", {
  id: serial("id").primaryKey(),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  name: text("name").notNull(),
  description: text("description"),
  direction: text("direction").notNull().default("outgoing"),
  url: text("url"),
  path: text("path").unique(),
  httpMethod: text("http_method").default("POST").notNull(),
  events: text("events").array(),
  secret: text("secret"),
  authType: text("auth_type").default("none").notNull(),
  authConfig: jsonb("auth_config").$type<Record<string, unknown>>(),
  responseMode: text("response_mode").default("immediately").notNull(),
  targetTable: text("target_table"),
  fieldMapping: jsonb("field_mapping").$type<Record<string, string>>(),
  headers: jsonb("headers").$type<Record<string, string>>(),
  queryParams: jsonb("query_params").$type<Record<string, string>>(),
  bodyTemplate: text("body_template"),
  retryPolicy: jsonb("retry_policy").$type<{ maxRetries: number; retryInterval: number; backoffMultiplier: number }>(),
  rateLimitPerMinute: integer("rate_limit_per_minute"),
  isActive: boolean("is_active").default(true).notNull(),
  lastTriggeredAt: timestamp("last_triggered_at"),
  failCount: integer("fail_count").default(0).notNull(),
  graphNodeIri: text("graph_node_iri"),
  createdBy: varchar("created_by").references(() => users.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertWebhookSchema = createInsertSchema(webhooks).omit({ id: true, createdAt: true });
export type Webhook = typeof webhooks.$inferSelect;
export type CreateWebhookRequest = z.infer<typeof insertWebhookSchema>;

export const webhookDeliveries = pgTable("webhook_deliveries", {
  id: serial("id").primaryKey(),
  webhookId: integer("webhook_id").references(() => webhooks.id).notNull(),
  direction: text("direction").default("outgoing").notNull(),
  event: text("event").notNull(),
  payload: jsonb("payload").$type<Record<string, unknown>>().notNull(),
  requestHeaders: jsonb("request_headers").$type<Record<string, string>>(),
  requestBody: jsonb("request_body").$type<Record<string, unknown>>(),
  responseStatus: integer("response_status"),
  responseBody: text("response_body"),
  duration: integer("duration"),
  retryCount: integer("retry_count").default(0),
  deliveredAt: timestamp("delivered_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  success: boolean("success").default(false),
});
export const insertWebhookDeliverySchema = createInsertSchema(webhookDeliveries).omit({ id: true });
export type WebhookDelivery = typeof webhookDeliveries.$inferSelect;
export type CreateWebhookDeliveryRequest = z.infer<typeof insertWebhookDeliverySchema>;

export const webhookTableRegistry = pgTable("webhook_table_registry", {
  id: serial("id").primaryKey(),
  tableName: text("table_name").unique().notNull(),
  displayName: text("display_name").notNull(),
  category: text("category").notNull(),
  availableEvents: text("available_events").array().notNull(),
  sampleFields: jsonb("sample_fields").$type<Array<{ name: string; type: string }>>().notNull(),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertWebhookTableRegistrySchema = createInsertSchema(webhookTableRegistry).omit({ id: true, createdAt: true });
export type WebhookTableRegistryEntry = typeof webhookTableRegistry.$inferSelect;

// =========================
// Pipedrive: Custom Reports & Dashboards
// =========================
export const customReports = pgTable("custom_reports", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  reportType: text("report_type").notNull(),
  chartType: text("chart_type").default("bar").notNull(),
  filters: jsonb("filters").$type<Record<string, unknown>>().default({}).notNull(),
  groupBy: text("group_by"),
  metrics: text("metrics").array(),
  isDefault: boolean("is_default").default(false),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  updatedAt: timestamp("updated_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertCustomReportSchema = createInsertSchema(customReports).omit({ id: true, createdAt: true, updatedAt: true });
export type CustomReport = typeof customReports.$inferSelect;
export type CreateCustomReportRequest = z.infer<typeof insertCustomReportSchema>;

export const dashboards = pgTable("dashboards", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  layout: jsonb("layout").$type<Array<{reportId: number; position: number; size: string}>>().default([]).notNull(),
  isDefault: boolean("is_default").default(false),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertDashboardSchema = createInsertSchema(dashboards).omit({ id: true, createdAt: true });
export type Dashboard = typeof dashboards.$inferSelect;
export type CreateDashboardRequest = z.infer<typeof insertDashboardSchema>;

// =========================
// Mailchimp: Landing Pages
// =========================
export const landingPages = pgTable("landing_pages", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  slug: text("slug").notNull().unique(),
  description: text("description"),
  htmlContent: text("html_content"),
  cssContent: text("css_content"),
  status: text("status").default("draft").notNull(),
  publishedUrl: text("published_url"),
  formFields: jsonb("form_fields").$type<Array<{name: string; type: string; label: string; required: boolean}>>().default([]).notNull(),
  viewCount: integer("view_count").default(0).notNull(),
  conversionCount: integer("conversion_count").default(0).notNull(),
  graphNodeIri: text("graph_node_iri"),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  updatedAt: timestamp("updated_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertLandingPageSchema = createInsertSchema(landingPages).omit({ id: true, createdAt: true, updatedAt: true });
export type LandingPage = typeof landingPages.$inferSelect;
export type CreateLandingPageRequest = z.infer<typeof insertLandingPageSchema>;

// =========================
// Mailchimp: Customer Journeys
// =========================
export const customerJourneys = pgTable("customer_journeys", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  audienceSegmentId: integer("audience_segment_id"),
  status: text("status").default("draft").notNull(),
  triggerConfig: jsonb("trigger_config").$type<Record<string, unknown>>().default({}).notNull(),
  graphNodeIri: text("graph_node_iri"),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  updatedAt: timestamp("updated_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertCustomerJourneySchema = createInsertSchema(customerJourneys).omit({ id: true, createdAt: true, updatedAt: true });
export type CustomerJourney = typeof customerJourneys.$inferSelect;
export type CreateCustomerJourneyRequest = z.infer<typeof insertCustomerJourneySchema>;

export const journeySteps = pgTable("journey_steps", {
  id: serial("id").primaryKey(),
  journeyId: integer("journey_id").notNull().references(() => customerJourneys.id, { onDelete: "cascade" }),
  stepType: text("step_type").notNull(),
  stepConfig: jsonb("step_config").$type<Record<string, unknown>>().default({}).notNull(),
  parentStepId: integer("parent_step_id"),
  branchLabel: text("branch_label"),
  position: integer("position").default(0).notNull(),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertJourneyStepSchema = createInsertSchema(journeySteps).omit({ id: true, createdAt: true });
export type JourneyStep = typeof journeySteps.$inferSelect;
export type CreateJourneyStepRequest = z.infer<typeof insertJourneyStepSchema>;

// =========================
// Mailchimp: Tags & Contact Tags
// =========================
export const tags = pgTable("tags", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  color: text("color"),
  description: text("description"),
  contactCount: integer("contact_count").default(0).notNull(),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertTagSchema = createInsertSchema(tags).omit({ id: true, createdAt: true });
export type Tag = typeof tags.$inferSelect;
export type CreateTagRequest = z.infer<typeof insertTagSchema>;

export const contactTags = pgTable("contact_tags", {
  id: serial("id").primaryKey(),
  contactId: integer("contact_id").notNull().references(() => contacts.id, { onDelete: "cascade" }),
  tagId: integer("tag_id").notNull().references(() => tags.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertContactTagSchema = createInsertSchema(contactTags).omit({ id: true, createdAt: true });
export type ContactTag = typeof contactTags.$inferSelect;

// =========================
// Mailchimp: Interest Groups
// =========================
export const interestGroups = pgTable("interest_groups", {
  id: serial("id").primaryKey(),
  categoryName: text("category_name").notNull(),
  groupName: text("group_name").notNull(),
  description: text("description"),
  displayOrder: integer("display_order").default(0).notNull(),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertInterestGroupSchema = createInsertSchema(interestGroups).omit({ id: true, createdAt: true });
export type InterestGroup = typeof interestGroups.$inferSelect;
export type CreateInterestGroupRequest = z.infer<typeof insertInterestGroupSchema>;

export const contactGroups = pgTable("contact_groups", {
  id: serial("id").primaryKey(),
  contactId: integer("contact_id").notNull().references(() => contacts.id, { onDelete: "cascade" }),
  groupId: integer("group_id").notNull().references(() => interestGroups.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertContactGroupSchema = createInsertSchema(contactGroups).omit({ id: true, createdAt: true });
export type ContactGroup = typeof contactGroups.$inferSelect;

// =========================
// Mailchimp: Signup Forms
// =========================
export const signupForms = pgTable("signup_forms", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  formType: text("form_type").default("embedded").notNull(),
  fields: jsonb("fields").$type<Array<{name: string; type: string; label: string; required: boolean}>>().default([]).notNull(),
  targetAudienceId: integer("target_audience_id"),
  autoTags: text("auto_tags").array(),
  autoGroups: integer("auto_groups").array(),
  doubleOptIn: boolean("double_opt_in").default(false),
  redirectUrl: text("redirect_url"),
  submitCount: integer("submit_count").default(0).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  graphNodeIri: text("graph_node_iri"),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertSignupFormSchema = createInsertSchema(signupForms).omit({ id: true, createdAt: true });
export type SignupForm = typeof signupForms.$inferSelect;
export type CreateSignupFormRequest = z.infer<typeof insertSignupFormSchema>;

// =========================
// Mailchimp: Connected Apps
// =========================
export const connectedApps = pgTable("connected_apps", {
  id: serial("id").primaryKey(),
  appName: text("app_name").notNull(),
  appType: text("app_type").default("other").notNull(),
  status: text("status").default("active").notNull(),
  configJson: jsonb("config_json").$type<Record<string, unknown>>().default({}).notNull(),
  apiKeyRef: text("api_key_ref"),
  lastSyncAt: timestamp("last_sync_at"),
  graphNodeIri: text("graph_node_iri"),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertConnectedAppSchema = createInsertSchema(connectedApps).omit({ id: true, createdAt: true });
export type ConnectedApp = typeof connectedApps.$inferSelect;
export type CreateConnectedAppRequest = z.infer<typeof insertConnectedAppSchema>;

// =========================
// Mailchimp: E-commerce
// =========================
export const ecommerceStores = pgTable("ecommerce_stores", {
  id: serial("id").primaryKey(),
  storeName: text("store_name").notNull(),
  platform: text("platform").default("custom").notNull(),
  storeUrl: text("store_url"),
  apiKeyRef: text("api_key_ref"),
  syncStatus: text("sync_status").default("active").notNull(),
  lastSyncAt: timestamp("last_sync_at"),
  graphNodeIri: text("graph_node_iri"),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertEcommerceStoreSchema = createInsertSchema(ecommerceStores).omit({ id: true, createdAt: true });
export type EcommerceStore = typeof ecommerceStores.$inferSelect;
export type CreateEcommerceStoreRequest = z.infer<typeof insertEcommerceStoreSchema>;

export const ecommerceProducts = pgTable("ecommerce_products", {
  id: serial("id").primaryKey(),
  storeId: integer("store_id").notNull().references(() => ecommerceStores.id, { onDelete: "cascade" }),
  externalProductId: text("external_product_id"),
  name: text("name").notNull(),
  description: text("description"),
  price: doublePrecision("price"),
  imageUrl: text("image_url"),
  category: text("category"),
  graphNodeIri: text("graph_node_iri"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertEcommerceProductSchema = createInsertSchema(ecommerceProducts).omit({ id: true, createdAt: true });
export type EcommerceProduct = typeof ecommerceProducts.$inferSelect;
export type CreateEcommerceProductRequest = z.infer<typeof insertEcommerceProductSchema>;

export const ecommerceOrders = pgTable("ecommerce_orders", {
  id: serial("id").primaryKey(),
  storeId: integer("store_id").notNull().references(() => ecommerceStores.id, { onDelete: "cascade" }),
  orderId: text("order_id"),
  contactId: integer("contact_id").references(() => contacts.id),
  totalAmount: doublePrecision("total_amount"),
  currency: text("currency").default("USD"),
  orderStatus: text("order_status").default("pending").notNull(),
  items: jsonb("items").$type<Array<{productId: number; name: string; quantity: number; price: number}>>().default([]).notNull(),
  orderDate: timestamp("order_date"),
  graphNodeIri: text("graph_node_iri"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertEcommerceOrderSchema = createInsertSchema(ecommerceOrders).omit({ id: true, createdAt: true });
export type EcommerceOrder = typeof ecommerceOrders.$inferSelect;
export type CreateEcommerceOrderRequest = z.infer<typeof insertEcommerceOrderSchema>;

export const abandonedCarts = pgTable("abandoned_carts", {
  id: serial("id").primaryKey(),
  storeId: integer("store_id").notNull().references(() => ecommerceStores.id, { onDelete: "cascade" }),
  contactId: integer("contact_id").references(() => contacts.id),
  items: jsonb("items").$type<Array<{productId: number; name: string; quantity: number; price: number}>>().default([]).notNull(),
  cartTotal: doublePrecision("cart_total"),
  abandonedAt: timestamp("abandoned_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  recoveryEmailSent: boolean("recovery_email_sent").default(false),
  recoveredAt: timestamp("recovered_at"),
  graphNodeIri: text("graph_node_iri"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertAbandonedCartSchema = createInsertSchema(abandonedCarts).omit({ id: true, createdAt: true });
export type AbandonedCart = typeof abandonedCarts.$inferSelect;
export type CreateAbandonedCartRequest = z.infer<typeof insertAbandonedCartSchema>;

// =========================
// Cold Calling Database
// =========================
export const coldCallProspects = pgTable("cold_call_prospects", {
  id: serial("id").primaryKey(),
  contactId: integer("contact_id").references(() => contacts.id),
  companyId: integer("company_id").references(() => companies.id),
  source: text("source").default("mql_manual").notNull(),
  qualifiedAt: timestamp("qualified_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  qualifiedBy: text("qualified_by").default("manual").notNull(),
  scoreAtQualification: integer("score_at_qualification").default(0),
  status: text("status").default("new").notNull(),
  assignedTelecallerId: text("assigned_telecaller_id"),
  priority: text("priority").default("medium"),
  notes: text("notes"),
  totalAttempts: integer("total_attempts").default(0).notNull(),
  totalConnected: integer("total_connected").default(0).notNull(),
  lastAttemptAt: timestamp("last_attempt_at"),
  lastOutcome: text("last_outcome"),
  nextFollowUpAt: timestamp("next_follow_up_at"),
  graphNodeIri: text("graph_node_iri"),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  updatedAt: timestamp("updated_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertColdCallProspectSchema = createInsertSchema(coldCallProspects).omit({ id: true, createdAt: true, updatedAt: true });
export type ColdCallProspect = typeof coldCallProspects.$inferSelect;
export type CreateColdCallProspectRequest = z.infer<typeof insertColdCallProspectSchema>;

export const coldCallLogs = pgTable("cold_call_logs", {
  id: serial("id").primaryKey(),
  prospectId: integer("prospect_id").references(() => coldCallProspects.id).notNull(),
  telecallerId: text("telecaller_id"),
  callDate: timestamp("call_date").default(sql`CURRENT_TIMESTAMP`).notNull(),
  duration: integer("duration").default(0),
  outcome: text("outcome").notNull(),
  notes: text("notes"),
  disposition: text("disposition"),
  followUpDate: timestamp("follow_up_date"),
  followUpNotes: text("follow_up_notes"),
  recordingUrl: text("recording_url"),
  graphNodeIri: text("graph_node_iri"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertColdCallLogSchema = createInsertSchema(coldCallLogs).omit({ id: true, createdAt: true });
export type ColdCallLog = typeof coldCallLogs.$inferSelect;
export type CreateColdCallLogRequest = z.infer<typeof insertColdCallLogSchema>;

export const telecallerPerformance = pgTable("telecaller_performance", {
  id: serial("id").primaryKey(),
  telecallerId: text("telecaller_id").notNull(),
  periodStart: timestamp("period_start").notNull(),
  periodEnd: timestamp("period_end").notNull(),
  totalCalls: integer("total_calls").default(0).notNull(),
  totalConnected: integer("total_connected").default(0).notNull(),
  totalMeetingsBooked: integer("total_meetings_booked").default(0).notNull(),
  avgCallDuration: integer("avg_call_duration").default(0).notNull(),
  connectRate: real("connect_rate").default(0).notNull(),
  meetingConversionRate: real("meeting_conversion_rate").default(0).notNull(),
  callsPerDay: real("calls_per_day").default(0).notNull(),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  updatedAt: timestamp("updated_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertTelecallerPerformanceSchema = createInsertSchema(telecallerPerformance).omit({ id: true, createdAt: true, updatedAt: true });
export type TelecallerPerformance = typeof telecallerPerformance.$inferSelect;

// =========================
// Meetings Database
// =========================
export const meetingProspects = pgTable("meeting_prospects", {
  id: serial("id").primaryKey(),
  coldCallProspectId: integer("cold_call_prospect_id").references(() => coldCallProspects.id),
  contactId: integer("contact_id").references(() => contacts.id),
  companyId: integer("company_id").references(() => companies.id),
  meetingType: text("meeting_type").default("discovery_call").notNull(),
  status: text("status").default("scheduled").notNull(),
  assignedRepId: text("assigned_rep_id"),
  totalAttempts: integer("total_attempts").default(0).notNull(),
  completedMeetings: integer("completed_meetings").default(0).notNull(),
  lastMeetingAt: timestamp("last_meeting_at"),
  lastOutcome: text("last_outcome"),
  proposalRequested: boolean("proposal_requested").default(false).notNull(),
  proposalRequestedAt: timestamp("proposal_requested_at"),
  convertedDealId: integer("converted_deal_id"),
  graphNodeIri: text("graph_node_iri"),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  updatedAt: timestamp("updated_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertMeetingProspectSchema = createInsertSchema(meetingProspects).omit({ id: true, createdAt: true, updatedAt: true });
export type MeetingProspect = typeof meetingProspects.$inferSelect;
export type CreateMeetingProspectRequest = z.infer<typeof insertMeetingProspectSchema>;

export const meetingLogs = pgTable("meeting_logs", {
  id: serial("id").primaryKey(),
  meetingProspectId: integer("meeting_prospect_id").references(() => meetingProspects.id).notNull(),
  repId: text("rep_id"),
  meetingDate: timestamp("meeting_date").default(sql`CURRENT_TIMESTAMP`).notNull(),
  meetingMode: text("meeting_mode").default("video_call").notNull(),
  duration: integer("duration").default(0),
  outcome: text("outcome").notNull(),
  attendees: text("attendees"),
  agenda: text("agenda"),
  notes: text("notes"),
  nextSteps: text("next_steps"),
  followUpDate: timestamp("follow_up_date"),
  recordingUrl: text("recording_url"),
  graphNodeIri: text("graph_node_iri"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertMeetingLogSchema = createInsertSchema(meetingLogs).omit({ id: true, createdAt: true });
export type MeetingLog = typeof meetingLogs.$inferSelect;
export type CreateMeetingLogRequest = z.infer<typeof insertMeetingLogSchema>;

export const repMeetingPerformance = pgTable("rep_meeting_performance", {
  id: serial("id").primaryKey(),
  repId: text("rep_id").notNull(),
  periodStart: timestamp("period_start").notNull(),
  periodEnd: timestamp("period_end").notNull(),
  totalMeetings: integer("total_meetings").default(0).notNull(),
  completedMeetings: integer("completed_meetings").default(0).notNull(),
  noShows: integer("no_shows").default(0).notNull(),
  proposalsGenerated: integer("proposals_generated").default(0).notNull(),
  avgMeetingDuration: integer("avg_meeting_duration").default(0).notNull(),
  completionRate: real("completion_rate").default(0).notNull(),
  proposalConversionRate: real("proposal_conversion_rate").default(0).notNull(),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  updatedAt: timestamp("updated_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});
export const insertRepMeetingPerformanceSchema = createInsertSchema(repMeetingPerformance).omit({ id: true, createdAt: true, updatedAt: true });
export type RepMeetingPerformance = typeof repMeetingPerformance.$inferSelect;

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
  // B2B CRM Ontology — System & Reference
  "Tenant",
  "SysBrand",
  "SysProduct",
  "SysChannel",
  "ComplianceJurisdiction",
  "LeadLifecycleStage",
  "DealStageValue",
  "EventType",
  "SourceSystem",
  // B2B CRM Ontology — Account subtypes
  "Account",
  "ProspectAccount",
  "CustomerAccount",
  "PartnerAccount",
  "ChurnedAccount",
  // B2B CRM Ontology — CRM Entities
  "ActivityRecord",
  "ConsentRecord",
  "EtlTokenMapping",
  "CampaignStep",
  "CampaignRecipient",
  "SegmentRecord",
  "PersonaRecord",
  "PmfMatrixEntry",
  "PipelineRecord",
  "TerritoryRecord",
  "EmailDomainRecord",
  "ContentAssetRecord",
  "ContractRecord",
  "CustomerHealthRecord",
  "RenewalRecord",
  "SupportTicketRecord",
  "AttributionTouchRecord",
  "SlaDefinitionRecord",
  // B2B CRM Ontology — Extended Business
  "PricingModelRecord",
  "PmfVariantRecord",
  "ValueClaimRecord",
  "QualificationSlabRecord",
  "ContentVariantRecord",
  "ExternalSignalRecord",
  "VectorStoreRecord",
  "VectorEmbeddingRecord",
  "AgentWorkflowRecord",
  "AgentActionRecord",
  "AgentTriggerRecord",
  "BookingLinkRecord",
  "WebinarRecord",
  "TradeShowRecord",
  "ReferralProgramRecord",
  "DataQualityRuleRecord",
  "SeoKeywordRecord",
  "SegmentDriftRecord",
  "SuppressionRecord",
  "NotificationRuleRecord",
  "LinkedinMessageRecord",
  "WhatsappMessageRecord",
  // B2B CRM Ontology — Domain Extensions
  "ImpactMetricRecord",
  "FinancialOutcomeRecord",
  "NonFinancialOutcomeRecord",
  "PlaybookStageRecord",
  "StageTransitionRecord",
  "StageDependencyRecord",
  "FeedbackSignalRecord",
  "RefinementActionRecord",
  "EightQuestionResponseRecord",
  "CustomerMeetingNoteRecord",
  "CustomerRecordingRecord",
  "CustomerFeedbackRecord",
  "FeatureRequirementRecord",
  "BacklogItemRecord",
  "ProductInsightRecord",
  "RaciEntryRecord",
  "AiWorkloadRecord",
  "HumanTimeRecord",
  // B2B CRM Ontology — Multimodal
  "MultimodalAssetRecord",
  "TranscriptionRecord",
  "OcrRecord",
  "MultimodalEmbeddingRecord",
  "MultimodalAnnotationRecord",
  "MultimodalProcessingJobRecord",
  // B2B CRM Ontology — Auth & Compliance
  "AuthRoleRecord",
  "AuthPermissionRecord",
  "AuditLogRecord",
  "DataSubjectRequestRecord",
  "ApiKeyRecord",
  // B2B CRM Ontology — Cache & Analytics
  "CacheLeadScoreRecord",
  "CacheCampaignMetricRecord",
  "CacheFunnelMetricRecord",
  "CachePipelineForecastRecord",
  "CacheRepMetricRecord",
  "CacheHealthRecord",
  "CacheCohortRecord",
  "CacheDedupRecord",
  "CacheTokenRecord",
  // B2B CRM Ontology — ETL
  "EtlIngestionJobRecord",
  "EtlUnresolvedTokenRecord",
  // B2B CRM Ontology — Quotes & Commerce
  "Quote",
  "QuoteLineItem",
  // B2B CRM Ontology — Sequences & Outreach
  "Sequence",
  "EmailTemplate",
  "Snippet",
  // B2B CRM Ontology — Forecasting & Scoring
  "Forecast",
  "ScoringRule",
  "QualificationSlab",
  // B2B CRM Ontology — Pipeline Automation
  "PipelineStageAutomation",
  "WorkflowExecution",
  // B2B CRM Ontology — Activity Types
  "Note",
  // B2B CRM Ontology — Data Management & Ops
  "DealStageHistoryRecord",
  "DedupCandidate",
  "CsvImportJob",
  "BulkEditJob",
  "OwnerAssignment",
  // Apollo.io — Lead Database & Search
  "SavedSearch",
  "ContactList",
  "TaskQueue",
  // Apollo.io — Email & Calling
  "EmailMessage",
  "CallRecord",
  // Apollo.io — Enrichment
  "EnrichmentRecord",
  "AccountQualification",
  // Apollo.io — Sequences
  "SequenceVariant",
  // Apollo.io — Workflow Automation
  "WorkflowBranch",
  "DataTrigger",
  // Apollo.io — Analytics
  "AnalyticsDashboard",
  "AnalyticsReport",
  // Pipedrive — Leads & Pipeline
  "Lead",
  "CalendarEvent",
  "ActivityReminder",
  "FileAttachment",
  "BookingLink",
  "Booking",
  "SalesGoal",
  "CustomActivityType",
  "Webhook",
  "WebhookDelivery",
  "CustomReport",
  "PipedriveDashboard",
  // Mailchimp — Marketing Automation
  "LandingPage",
  "CustomerJourney",
  "JourneyStep",
  "SignupForm",
  // Mailchimp — Audience Management
  "Tag",
  "InterestGroup",
  // Mailchimp — Reports
  "CampaignReport",
  "AudienceReport",
  // Mailchimp — Integrations
  "ConnectedApp",
  "EmailDomainAuth",
  // Mailchimp — E-commerce
  "EcommerceStore",
  "EcommerceOrder",
  "EcommerceProduct",
  "AbandonedCart",
  // Sales Funnel
  "ColdCallProspect",
  "ColdCallLog",
  "TelecallerPerformance",
  "MeetingProspect",
  "MeetingLog",
  "RepMeetingPerformance",
] as const;

export type OwlType = (typeof OWL_TYPES)[number];
export const owlTypeSchema = z.enum(OWL_TYPES);

export const DOMAIN_GROUPS: Record<string, string[]> = {
  "Market Intelligence": ["Industry", "Geography", "IndustryGeography", "PortersFiveForces", "PorterForce", "PestelAnalysis", "PestelFactor", "PESTELFactor", "SwotAnalysis", "SwotElement", "SWOTItem", "NewsArticle", "CompetitorClass", "MarketSizing", "MarketSignal", "ExternalSignalRecord"],
  "Company Intelligence": ["Company", "Contact", "BusinessModelCanvas", "BmcBlock", "SasbClassification", "BusinessSignal", "SustainabilitySignal", "SupplyChainSignal", "SignalTranche", "CompanyReadinessScore", "ContactScore", "Account", "ProspectAccount", "CustomerAccount", "PartnerAccount", "ChurnedAccount", "CustomerHealthRecord"],
  "Person Intelligence": ["PersonProfile", "WorkHistory", "WorkHistoryEntry", "PersonaMapping", "BigFiveProfile", "BigFiveTrait", "CommunicationStyle", "DomainExpertise", "DecisionPattern"],
  "Product Intelligence": ["Brand", "Product", "Module", "Feature", "PainPoint", "ValueClaim", "ProofPoint", "ProductNarrative", "UserJourney", "UserStory", "Epic", "Deliverable", "Issue", "FeatureDiscovery", "BusinessAnalysis", "BRD", "FSD", "InformationArchitecture", "UIScreen", "PricingModelRecord", "ValueClaimRecord", "FeatureRequirementRecord", "BacklogItemRecord", "ProductInsightRecord"],
  "Sales Intelligence": ["Interaction", "DiscoveryCall", "DemoCall", "Meeting", "CallLog", "Email", "Transcript", "Objection", "Rebuttal", "CompetitorMention", "DemoTrack", "DemoCliffMoment", "SalesMotion", "DiscoveryQuestion", "FeatureRequest", "BookingLinkRecord", "CustomerMeetingNoteRecord", "CustomerRecordingRecord", "CustomerFeedbackRecord"],
  "PMF Layer": ["ICP", "ICPSegment", "Persona", "BuyerRole", "PMFMatrixCell", "TargetingRule", "SegmentationLogic", "MessagingPillar", "AiAgentGuideline", "IntentTrigger", "PmfMatrixEntry", "PmfVariantRecord", "QualificationSlabRecord", "PersonaRecord", "SegmentRecord"],
  "CRM Execution": ["FunnelStage", "Campaign", "Newsletter", "CampaignSequence", "SequenceStep", "PersonalizationContext", "ChannelExecution", "SendingDomain", "Email", "CallLog", "Deal", "DealStage", "EngagementEvent", "Qualification", "DomainDeliverability", "Contact", "FollowUpRule", "ContactScore", "Collateral", "Task", "Agent", "ActivityRecord", "CampaignStep", "CampaignRecipient", "PipelineRecord", "TerritoryRecord", "EmailDomainRecord", "ContentAssetRecord", "ContentVariantRecord", "ContractRecord", "RenewalRecord", "SupportTicketRecord", "AttributionTouchRecord", "SlaDefinitionRecord", "LinkedinMessageRecord", "WhatsappMessageRecord", "WebinarRecord", "TradeShowRecord", "ReferralProgramRecord", "SuppressionRecord", "NotificationRuleRecord", "PlaybookStageRecord", "StageTransitionRecord", "StageDependencyRecord", "CustomActivityType", "FileAttachment"],
  "ESG Intelligence": ["ESGDomain", "EsgCategoryGroup", "ESGCategory", "SDGTarget", "AssessmentNode", "AssessmentScore", "CalculatedValue", "ReportingValue", "EsgPerformanceIndicator", "DisclosureStandard", "CategoryMaturity", "DomainMaturity", "MaturityLevel", "MaturityScore", "MaturityIndicator", "ResourceUnit", "WaterUsage", "WasteOutput", "EsgOperationalUnit", "EsgAction", "CausalRelationship", "EsgWeight", "EsgReadinessScore", "PerformanceIndicator", "ImpactMetricRecord", "FinancialOutcomeRecord", "NonFinancialOutcomeRecord"],
  "Quotes & Commerce": ["Quote", "QuoteLineItem", "PricingModelRecord", "ContractRecord"],
  "Sequences & Outreach": ["Sequence", "SequenceStep", "EmailTemplate", "Snippet", "CampaignStep", "CampaignRecipient", "SequenceVariant"],
  "Forecasting & Scoring": ["Forecast", "ScoringRule", "QualificationSlab", "CachePipelineForecastRecord", "SalesGoal"],
  "Pipeline Automation": ["PipelineStageAutomation", "WorkflowExecution", "PipelineRecord", "WorkflowBranch", "DataTrigger", "Webhook", "WebhookDelivery"],
  "Lead Database": ["SavedSearch", "ContactList", "TaskQueue", "Lead"],
  "Email & Calling": ["EmailMessage", "CallRecord"],
  "Enrichment": ["EnrichmentRecord", "AccountQualification"],
  "Scheduling": ["BookingLink", "Booking", "CalendarEvent", "ActivityReminder"],
  "AI & Agents": ["AgentWorkflowRecord", "AgentActionRecord", "AgentTriggerRecord", "VectorStoreRecord", "VectorEmbeddingRecord", "RaciEntryRecord", "AiWorkloadRecord", "HumanTimeRecord", "DataQualityRuleRecord", "SeoKeywordRecord"],
  "Multimodal": ["MultimodalAssetRecord", "TranscriptionRecord", "OcrRecord", "MultimodalEmbeddingRecord", "MultimodalAnnotationRecord", "MultimodalProcessingJobRecord"],
  "System & Auth": ["Tenant", "SysBrand", "SysProduct", "SysChannel", "ComplianceJurisdiction", "LeadLifecycleStage", "DealStageValue", "EventType", "SourceSystem", "AuthRoleRecord", "AuthPermissionRecord", "AuditLogRecord", "DataSubjectRequestRecord", "ApiKeyRecord", "ConsentRecord", "EtlTokenMapping", "EtlIngestionJobRecord", "EtlUnresolvedTokenRecord"],
  "Analytics & Cache": ["CacheLeadScoreRecord", "CacheCampaignMetricRecord", "CacheFunnelMetricRecord", "CachePipelineForecastRecord", "CacheRepMetricRecord", "CacheHealthRecord", "CacheCohortRecord", "CacheDedupRecord", "CacheTokenRecord", "SegmentDriftRecord", "FeedbackSignalRecord", "RefinementActionRecord", "EightQuestionResponseRecord", "AnalyticsDashboard", "AnalyticsReport", "CustomReport", "PipedriveDashboard", "CampaignReport", "AudienceReport"],
  "Data Management": ["CsvImportJob", "BulkEditJob", "DedupCandidate", "DealStageHistoryRecord"],
  "Owner & Assignment": ["OwnerAssignment"],
  "Marketing Automation": ["CustomerJourney", "JourneyStep", "LandingPage", "SignupForm"],
  "E-commerce": ["EcommerceStore", "EcommerceOrder", "EcommerceProduct", "AbandonedCart"],
  "Audience Management": ["Tag", "InterestGroup"],
  "Integrations": ["ConnectedApp", "EmailDomainAuth"],
  "Sales Funnel": ["ColdCallProspect", "ColdCallLog", "TelecallerPerformance", "MeetingProspect", "MeetingLog", "RepMeetingPerformance"],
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
  // B2B CRM Ontology — System & Account
  "hasBrand",
  "hasProductOffering",
  "hasModuleOffering",
  "operatesInChannel",
  "subjectToJurisdiction",
  "hasLifecycleStage",
  "atLifecycleStage",
  "hasParentAccount",
  "isChildAccountOf",
  // B2B CRM Ontology — Activities & Consent
  "hasActivity",
  "activityForContact",
  "activityForDeal",
  "activityForAccount",
  "hasConsent",
  "consentForChannel",
  // B2B CRM Ontology — Campaign Execution
  "hasCampaignStep",
  "campaignTargetsSegment",
  "enrolledInCampaign",
  "atCampaignStep",
  "hasContentAsset",
  "hasContentVariant",
  "variantTargetsSegment",
  "variantTargetsPersona",
  // B2B CRM Ontology — Segmentation & PMF
  "belongsToSegment",
  "mapsToPersonaRecord",
  "hasPmfMatrixEntry",
  "hasPmfVariant",
  "pmfForProduct",
  "pmfForSegment",
  "pmfForPersona",
  "hasQualificationSlab",
  // B2B CRM Ontology — Pipeline & Territory
  "inPipeline",
  "inTerritory",
  "hasDealStageCode",
  "pipelineHasStage",
  // B2B CRM Ontology — Contracts & Renewals
  "hasContract",
  "hasRenewal",
  "dealHasContract",
  "renewalForAccount",
  // B2B CRM Ontology — Support & Health
  "hasSupportTicket",
  "hasCustomerHealth",
  "healthForAccount",
  "ticketForContact",
  // B2B CRM Ontology — Attribution & Pricing
  "hasAttributionTouch",
  "touchFromCampaign",
  "touchViaChannel",
  "hasPricingModel",
  "pricingForProduct",
  // B2B CRM Ontology — Agents & AI
  "hasAgentWorkflow",
  "triggersWorkflow",
  "hasAgentAction",
  "actionInWorkflow",
  "hasVectorStore",
  "hasVectorEmbedding",
  // B2B CRM Ontology — Events & Referrals
  "hasWebinar",
  "hasTradeShow",
  "hasReferralProgram",
  "hasBookingLink",
  // B2B CRM Ontology — Messaging
  "hasLinkedinMessage",
  "hasWhatsappMessage",
  "messageToContact",
  // B2B CRM Ontology — Impact & Playbook
  "hasImpactMetric",
  "hasFinancialOutcome",
  "hasNonFinancialOutcome",
  "hasPlaybookStage",
  "hasStageTransition",
  "hasStageDependency",
  "hasFeedbackSignal",
  "hasRefinementAction",
  // B2B CRM Ontology — Customer Interaction
  "hasMeetingNote",
  "hasRecording",
  "hasFeedbackCapture",
  "hasEightQuestionResponse",
  // B2B CRM Ontology — Product Development
  "hasFeatureRequirement",
  "hasBacklogItem",
  "hasProductInsight",
  // B2B CRM Ontology — Workload
  "hasRaciEntry",
  "hasAiWorkload",
  "hasHumanTimeInvestment",
  // B2B CRM Ontology — Multimodal
  "hasMultimodalAsset",
  "hasTranscription",
  "hasOcrResult",
  "hasMultimodalEmbedding",
  "hasMultimodalAnnotation",
  "hasProcessingJob",
  // B2B CRM Ontology — External & Quality
  "hasExternalSignal",
  "hasDataQualityRule",
  "hasSeoKeyword",
  "hasSuppressionEntry",
  "hasNotificationRule",
  // B2B CRM Ontology — Auth
  "hasAuthRole",
  "hasPermission",
  "hasAuditEntry",
  "hasDataSubjectRequest",
  // B2B CRM Ontology — Quotes & Commerce
  "hasQuote",
  "quotedForDeal",
  "quotedToContact",
  "hasLineItem",
  "lineItemProduct",
  // B2B CRM Ontology — Sequences & Outreach
  "enrolledInSequence",
  "sequenceHasStep",
  "usesTemplate",
  // B2B CRM Ontology — Automation
  "workflowHasAction",
  "workflowExecutedOn",
  // B2B CRM Ontology — Company Hierarchy & Merge
  "subsidiaryOf",
  "parentCompanyOf",
  "mergedInto",
  // B2B CRM Ontology — Activity Types
  "loggedCall",
  "scheduledMeeting",
  "assignedTask",
  "sentEmail",
  "addedNote",
  // B2B CRM Ontology — Deals & Contacts
  "involvedInDeal",
  "worksAt",
  // B2B CRM Ontology — Forecasting
  "forecastForPipeline",
  "scoredByRule",
  // B2B CRM Ontology — Association & Role
  "primaryContactOf",
  "hasContactRole",
  "autoAssociatedWith",
  // B2B CRM Ontology — Deal Stage History
  "stageChangedFrom",
  "stageChangedTo",
  "hasDealStageHistory",
  // B2B CRM Ontology — Data Management
  "importedFrom",
  "duplicateOf",
  // B2B CRM Ontology — Owner & Assignment
  "assignedTo",
  "ownedBy",
  // Apollo.io — Lead Database & Search
  "hasSavedSearch",
  "savedSearchMatches",
  "belongsToList",
  "hasListMember",
  // Apollo.io — Account Qualification
  "qualifiedAs",
  "hasAccountScore",
  // Apollo.io — Sequences & A/B Testing
  "hasVariant",
  "testedAgainst",
  // Apollo.io — Email & Calling
  "sentEmailTo",
  "emailOpenedBy",
  "emailClickedBy",
  "calledContact",
  "callOutcome",
  "hasCallRecording",
  // Apollo.io — Task Management
  "hasTaskAssignment",
  "taskDueDate",
  "taskCompleted",
  // Apollo.io — Enrichment
  "enrichedFrom",
  "enrichmentSource",
  // Apollo.io — Workflow Automation
  "branchesTo",
  "triggeredByFieldChange",
  // Apollo.io — Analytics
  "measuresMetric",
  "reportsOn",
  // Pipedrive — Leads
  "convertedToDeal",
  "hasLeadSource",
  "leadOwnedBy",
  // Pipedrive — Deal Rotting
  "isRotting",
  "rottingSince",
  "lastActivityDate",
  // Pipedrive — Reminders & Calendar
  "hasReminder",
  "reminderFor",
  // Pipedrive — File Attachments
  "attachedToEntity",
  "hasFileAttachment",
  // Pipedrive — Booking
  "hasBookingLink",
  "bookedMeeting",
  // Pipedrive — Goals
  "hasGoal",
  "goalProgress",
  "goalAssignedTo",
  // Pipedrive — Activity Types
  "hasActivityType",
  // Pipedrive — Webhooks
  "triggersWebhook",
  "webhookEvent",
  // Pipedrive — Reports
  "hasReport",
  "dashboardContains",
  // Mailchimp — Campaign Actions
  "campaignScheduledAt",
  "campaignSentAt",
  "campaignReplicatedFrom",
  "campaignHasRssFeed",
  "campaignTargetsSocial",
  // Mailchimp — Landing Pages
  "hasLandingPage",
  "landingPageConverts",
  // Mailchimp — Customer Journeys
  "hasJourneyStep",
  "journeyTriggers",
  "journeyBranchesTo",
  "journeyEnrollsContact",
  // Mailchimp — Tags & Groups
  "hasTag",
  "taggedWith",
  "belongsToGroup",
  "hasInterestCategory",
  // Mailchimp — Signup Forms
  "hasSignupForm",
  "formCollectsContact",
  // Mailchimp — Reports
  "hasCampaignReport",
  "reportsOnAudience",
  // Mailchimp — Integrations
  "hasConnectedApp",
  "hasDomainAuth",
  "verifiedDomain",
  // Mailchimp — E-commerce
  "hasStore",
  "placedOrder",
  "abandonedCart",
  "recommendsProduct",
  "recoveredCart",
  // Sales Funnel — Cold Calling
  "qualifiedForCalling",
  "assignedTelecaller",
  "hasCallLog",
  "callOutcomeIs",
  "callBookedMeeting",
  "hasCallAttempt",
  "telecallerPerforms",
  // Sales Funnel — Meetings
  "meetingBookedFrom",
  "hasMeetingLog",
  "meetingOutcomeIs",
  "requestedProposal",
  "proposalCreatedDeal",
  "assignedRep",
  "meetingRepPerforms",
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
