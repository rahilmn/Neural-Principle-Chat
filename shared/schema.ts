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

export const pgSession = pgTable("session", {
  sid: varchar("sid").primaryKey(),
  sess: jsonb("sess").notNull(),
  expire: timestamp("expire", { precision: 6 }).notNull(),
}, (t) => ({
  expireIdx: index("IDX_session_expire").on(t.expire),
}));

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

// =====================================================
// CRM: Documents & E-Signatures
// =====================================================

export const documents = pgTable("documents", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  fileUrl: text("file_url"),
  mimeType: text("mime_type"),
  fileSize: integer("file_size"),
  status: text("status").default("draft").notNull(),
  version: integer("version").default(1).notNull(),
  folderId: integer("folder_id"),
  ownerId: varchar("owner_id"),
  isPublished: boolean("is_published").default(false),
  publishedUrl: text("published_url"),
  viewCount: integer("view_count").default(0).notNull(),
  lastViewedAt: timestamp("last_viewed_at"),
  graphNodeIri: text("graph_node_iri"),
  confidenceScore: real("confidence_score").default(1.0),
  sourceSystem: text("source_system").default("manual"),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  updatedAt: timestamp("updated_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  statusIdx: index("documents_status_idx").on(t.status),
  ownerIdx: index("documents_owner_idx").on(t.ownerId),
  workspaceIdx: index("documents_workspace_idx").on(t.workspaceId),
}));
export const insertDocumentSchema = createInsertSchema(documents).omit({ id: true, createdAt: true, updatedAt: true });
export type Document = typeof documents.$inferSelect;
export type InsertDocument = z.infer<typeof insertDocumentSchema>;

export const documentAssociations = pgTable("document_associations", {
  id: serial("id").primaryKey(),
  documentId: integer("document_id").references(() => documents.id, { onDelete: "cascade" }).notNull(),
  entityType: text("entity_type").notNull(),
  entityId: integer("entity_id").notNull(),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  documentIdx: index("doc_assoc_document_idx").on(t.documentId),
  entityIdx: index("doc_assoc_entity_idx").on(t.entityType, t.entityId),
}));
export const insertDocumentAssociationSchema = createInsertSchema(documentAssociations).omit({ id: true, createdAt: true });
export type DocumentAssociation = typeof documentAssociations.$inferSelect;
export type InsertDocumentAssociation = z.infer<typeof insertDocumentAssociationSchema>;

export const documentViews = pgTable("document_views", {
  id: serial("id").primaryKey(),
  documentId: integer("document_id").references(() => documents.id, { onDelete: "cascade" }).notNull(),
  viewerId: varchar("viewer_id"),
  viewerEmail: text("viewer_email"),
  viewedAt: timestamp("viewed_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  durationSeconds: integer("duration_seconds"),
  pageCount: integer("page_count"),
}, (t) => ({
  documentIdx: index("doc_views_document_idx").on(t.documentId),
}));
export const insertDocumentViewSchema = createInsertSchema(documentViews).omit({ id: true, viewedAt: true });
export type DocumentView = typeof documentViews.$inferSelect;
export type InsertDocumentView = z.infer<typeof insertDocumentViewSchema>;

export const documentSignatures = pgTable("document_signatures", {
  id: serial("id").primaryKey(),
  documentId: integer("document_id").references(() => documents.id, { onDelete: "cascade" }).notNull(),
  signerEmail: text("signer_email").notNull(),
  signerName: text("signer_name"),
  status: text("status").default("pending").notNull(),
  requestedAt: timestamp("requested_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  signedAt: timestamp("signed_at"),
  signatureData: jsonb("signature_data").$type<Record<string, unknown>>(),
  graphNodeIri: text("graph_node_iri"),
  confidenceScore: real("confidence_score").default(1.0),
  sourceSystem: text("source_system").default("manual"),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  documentIdx: index("doc_sig_document_idx").on(t.documentId),
  statusIdx: index("doc_sig_status_idx").on(t.status),
}));
export const insertDocumentSignatureSchema = createInsertSchema(documentSignatures).omit({ id: true, createdAt: true, requestedAt: true });
export type DocumentSignature = typeof documentSignatures.$inferSelect;
export type InsertDocumentSignature = z.infer<typeof insertDocumentSignatureSchema>;

// =====================================================
// CRM: Custom Properties
// =====================================================

export const propertyGroups = pgTable("property_groups", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  displayOrder: integer("display_order").default(0).notNull(),
  entityType: text("entity_type").notNull(),
  graphNodeIri: text("graph_node_iri"),
  confidenceScore: real("confidence_score").default(1.0),
  sourceSystem: text("source_system").default("manual"),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  entityTypeIdx: index("property_groups_entity_type_idx").on(t.entityType),
  workspaceIdx: index("property_groups_workspace_idx").on(t.workspaceId),
}));
export const insertPropertyGroupSchema = createInsertSchema(propertyGroups).omit({ id: true, createdAt: true });
export type PropertyGroup = typeof propertyGroups.$inferSelect;
export type InsertPropertyGroup = z.infer<typeof insertPropertyGroupSchema>;

export const customProperties = pgTable("custom_properties", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  label: text("label").notNull(),
  entityType: text("entity_type").notNull(),
  fieldType: text("field_type").notNull(),
  description: text("description"),
  isRequired: boolean("is_required").default(false),
  defaultValue: text("default_value"),
  options: jsonb("options").$type<string[]>(),
  groupId: integer("group_id").references(() => propertyGroups.id),
  displayOrder: integer("display_order").default(0).notNull(),
  graphNodeIri: text("graph_node_iri"),
  confidenceScore: real("confidence_score").default(1.0),
  sourceSystem: text("source_system").default("manual"),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  updatedAt: timestamp("updated_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  entityTypeIdx: index("custom_properties_entity_type_idx").on(t.entityType),
  workspaceIdx: index("custom_properties_workspace_idx").on(t.workspaceId),
}));
export const insertCustomPropertySchema = createInsertSchema(customProperties).omit({ id: true, createdAt: true, updatedAt: true });
export type CustomProperty = typeof customProperties.$inferSelect;
export type InsertCustomProperty = z.infer<typeof insertCustomPropertySchema>;

export const propertyValues = pgTable("property_values", {
  id: serial("id").primaryKey(),
  propertyId: integer("property_id").references(() => customProperties.id, { onDelete: "cascade" }).notNull(),
  entityType: text("entity_type").notNull(),
  entityId: integer("entity_id").notNull(),
  value: text("value"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  updatedAt: timestamp("updated_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  propertyIdx: index("property_values_property_idx").on(t.propertyId),
  entityIdx: index("property_values_entity_idx").on(t.entityType, t.entityId),
}));
export const insertPropertyValueSchema = createInsertSchema(propertyValues).omit({ id: true, createdAt: true, updatedAt: true });
export type PropertyValue = typeof propertyValues.$inferSelect;
export type InsertPropertyValue = z.infer<typeof insertPropertyValueSchema>;

// =====================================================
// CRM: Templates
// =====================================================

export const templates = pgTable("templates", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  templateType: text("template_type").notNull(),
  subject: text("subject"),
  bodyHtml: text("body_html"),
  bodyText: text("body_text"),
  variables: jsonb("variables").$type<string[]>(),
  category: text("category"),
  isActive: boolean("is_active").default(true).notNull(),
  usageCount: integer("usage_count").default(0).notNull(),
  graphNodeIri: text("graph_node_iri"),
  confidenceScore: real("confidence_score").default(1.0),
  sourceSystem: text("source_system").default("manual"),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  updatedAt: timestamp("updated_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  typeIdx: index("templates_type_idx").on(t.templateType),
  workspaceIdx: index("templates_workspace_idx").on(t.workspaceId),
}));
export const insertTemplateSchema = createInsertSchema(templates).omit({ id: true, createdAt: true, updatedAt: true });
export type Template = typeof templates.$inferSelect;
export type InsertTemplate = z.infer<typeof insertTemplateSchema>;

export const templateVersions = pgTable("template_versions", {
  id: serial("id").primaryKey(),
  templateId: integer("template_id").references(() => templates.id, { onDelete: "cascade" }).notNull(),
  version: integer("version").notNull(),
  subject: text("subject"),
  bodyHtml: text("body_html"),
  bodyText: text("body_text"),
  changedBy: varchar("changed_by"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  templateIdx: index("template_versions_template_idx").on(t.templateId),
}));
export const insertTemplateVersionSchema = createInsertSchema(templateVersions).omit({ id: true, createdAt: true });
export type TemplateVersion = typeof templateVersions.$inferSelect;
export type InsertTemplateVersion = z.infer<typeof insertTemplateVersionSchema>;

export const templateUsage = pgTable("template_usage", {
  id: serial("id").primaryKey(),
  templateId: integer("template_id").references(() => templates.id, { onDelete: "cascade" }).notNull(),
  usedBy: varchar("used_by"),
  usedAt: timestamp("used_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  entityType: text("entity_type"),
  entityId: integer("entity_id"),
}, (t) => ({
  templateIdx: index("template_usage_template_idx").on(t.templateId),
}));
export const insertTemplateUsageSchema = createInsertSchema(templateUsage).omit({ id: true, usedAt: true });
export type TemplateUsage = typeof templateUsage.$inferSelect;
export type InsertTemplateUsage = z.infer<typeof insertTemplateUsageSchema>;

// =====================================================
// CRM: Playbooks
// =====================================================

export const playbooks = pgTable("playbooks", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  status: text("status").default("draft").notNull(),
  triggerType: text("trigger_type"),
  triggerConfig: jsonb("trigger_config").$type<Record<string, unknown>>(),
  goalMetric: text("goal_metric"),
  enrollmentCount: integer("enrollment_count").default(0).notNull(),
  completionRate: doublePrecision("completion_rate"),
  graphNodeIri: text("graph_node_iri"),
  confidenceScore: real("confidence_score").default(1.0),
  sourceSystem: text("source_system").default("manual"),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  updatedAt: timestamp("updated_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  statusIdx: index("playbooks_status_idx").on(t.status),
  workspaceIdx: index("playbooks_workspace_idx").on(t.workspaceId),
}));
export const insertPlaybookSchema = createInsertSchema(playbooks).omit({ id: true, createdAt: true, updatedAt: true });
export type Playbook = typeof playbooks.$inferSelect;
export type InsertPlaybook = z.infer<typeof insertPlaybookSchema>;

export const playbookSteps = pgTable("playbook_steps", {
  id: serial("id").primaryKey(),
  playbookId: integer("playbook_id").references(() => playbooks.id, { onDelete: "cascade" }).notNull(),
  stepOrder: integer("step_order").notNull(),
  title: text("title").notNull(),
  description: text("description"),
  stepType: text("step_type").notNull(),
  config: jsonb("config").$type<Record<string, unknown>>(),
  isRequired: boolean("is_required").default(false),
  graphNodeIri: text("graph_node_iri"),
  confidenceScore: real("confidence_score").default(1.0),
  sourceSystem: text("source_system").default("manual"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  playbookIdx: index("playbook_steps_playbook_idx").on(t.playbookId),
}));
export const insertPlaybookStepSchema = createInsertSchema(playbookSteps).omit({ id: true, createdAt: true });
export type PlaybookStep = typeof playbookSteps.$inferSelect;
export type InsertPlaybookStep = z.infer<typeof insertPlaybookStepSchema>;

export const playbookEnrollments = pgTable("playbook_enrollments", {
  id: serial("id").primaryKey(),
  playbookId: integer("playbook_id").references(() => playbooks.id, { onDelete: "cascade" }).notNull(),
  entityType: text("entity_type").notNull(),
  entityId: integer("entity_id").notNull(),
  status: text("status").default("active").notNull(),
  enrolledAt: timestamp("enrolled_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  completedAt: timestamp("completed_at"),
  unenrolledAt: timestamp("unenrolled_at"),
  currentStepId: integer("current_step_id"),
  graphNodeIri: text("graph_node_iri"),
  confidenceScore: real("confidence_score").default(1.0),
  sourceSystem: text("source_system").default("manual"),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  playbookIdx: index("playbook_enrollments_playbook_idx").on(t.playbookId),
  entityIdx: index("playbook_enrollments_entity_idx").on(t.entityType, t.entityId),
}));
export const insertPlaybookEnrollmentSchema = createInsertSchema(playbookEnrollments).omit({ id: true, createdAt: true, enrolledAt: true });
export type PlaybookEnrollment = typeof playbookEnrollments.$inferSelect;
export type InsertPlaybookEnrollment = z.infer<typeof insertPlaybookEnrollmentSchema>;

export const playbookStepCompletions = pgTable("playbook_step_completions", {
  id: serial("id").primaryKey(),
  enrollmentId: integer("enrollment_id").references(() => playbookEnrollments.id, { onDelete: "cascade" }).notNull(),
  stepId: integer("step_id").references(() => playbookSteps.id).notNull(),
  completedAt: timestamp("completed_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  completedBy: varchar("completed_by"),
  notes: text("notes"),
}, (t) => ({
  enrollmentIdx: index("playbook_step_comp_enrollment_idx").on(t.enrollmentId),
  stepIdx: index("playbook_step_comp_step_idx").on(t.stepId),
}));
export const insertPlaybookStepCompletionSchema = createInsertSchema(playbookStepCompletions).omit({ id: true, completedAt: true });
export type PlaybookStepCompletion = typeof playbookStepCompletions.$inferSelect;
export type InsertPlaybookStepCompletion = z.infer<typeof insertPlaybookStepCompletionSchema>;

// =====================================================
// CRM: Sequences
// =====================================================

export const sequences = pgTable("sequences", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  status: text("status").default("draft").notNull(),
  triggerType: text("trigger_type"),
  rules: jsonb("rules").$type<Record<string, unknown>>(),
  enrollmentCount: integer("enrollment_count").default(0).notNull(),
  graphNodeIri: text("graph_node_iri"),
  confidenceScore: real("confidence_score").default(1.0),
  sourceSystem: text("source_system").default("manual"),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  updatedAt: timestamp("updated_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  statusIdx: index("sequences_status_idx").on(t.status),
  workspaceIdx: index("sequences_workspace_idx").on(t.workspaceId),
}));
export const insertSequenceSchema = createInsertSchema(sequences).omit({ id: true, createdAt: true, updatedAt: true });
export type Sequence = typeof sequences.$inferSelect;
export type InsertSequence = z.infer<typeof insertSequenceSchema>;

export const sequenceSteps = pgTable("sequence_steps", {
  id: serial("id").primaryKey(),
  sequenceId: integer("sequence_id").references(() => sequences.id, { onDelete: "cascade" }).notNull(),
  stepOrder: integer("step_order").notNull(),
  stepType: text("step_type").notNull(),
  channel: text("channel"),
  templateId: integer("template_id"),
  delayMinutes: integer("delay_minutes").default(0),
  subject: text("subject"),
  body: text("body"),
  config: jsonb("config").$type<Record<string, unknown>>(),
  graphNodeIri: text("graph_node_iri"),
  confidenceScore: real("confidence_score").default(1.0),
  sourceSystem: text("source_system").default("manual"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  sequenceIdx: index("sequence_steps_sequence_idx").on(t.sequenceId),
}));
export const insertSequenceStepSchema = createInsertSchema(sequenceSteps).omit({ id: true, createdAt: true });
export type SequenceStep = typeof sequenceSteps.$inferSelect;
export type InsertSequenceStep = z.infer<typeof insertSequenceStepSchema>;

export const sequenceEnrollments = pgTable("sequence_enrollments", {
  id: serial("id").primaryKey(),
  sequenceId: integer("sequence_id").references(() => sequences.id, { onDelete: "cascade" }).notNull(),
  contactId: integer("contact_id").references(() => contacts.id).notNull(),
  status: text("status").default("active").notNull(),
  currentStepId: integer("current_step_id"),
  enrolledAt: timestamp("enrolled_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  pausedAt: timestamp("paused_at"),
  completedAt: timestamp("completed_at"),
  unenrolledAt: timestamp("unenrolled_at"),
  graphNodeIri: text("graph_node_iri"),
  confidenceScore: real("confidence_score").default(1.0),
  sourceSystem: text("source_system").default("manual"),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  sequenceIdx: index("sequence_enrollments_sequence_idx").on(t.sequenceId),
  contactIdx: index("sequence_enrollments_contact_idx").on(t.contactId),
  statusIdx: index("sequence_enrollments_status_idx").on(t.status),
}));
export const insertSequenceEnrollmentSchema = createInsertSchema(sequenceEnrollments).omit({ id: true, createdAt: true, enrolledAt: true });
export type SequenceEnrollment = typeof sequenceEnrollments.$inferSelect;
export type InsertSequenceEnrollment = z.infer<typeof insertSequenceEnrollmentSchema>;

// =====================================================
// CRM: Dedup Reviews
// =====================================================

export const dedupReviews = pgTable("dedup_reviews", {
  id: serial("id").primaryKey(),
  entityType: text("entity_type").notNull(),
  entityIdA: integer("entity_id_a").notNull(),
  entityIdB: integer("entity_id_b").notNull(),
  matchScore: doublePrecision("match_score"),
  matchFields: jsonb("match_fields").$type<string[]>(),
  status: text("status").default("pending").notNull(),
  resolution: text("resolution"),
  resolvedBy: varchar("resolved_by"),
  resolvedAt: timestamp("resolved_at"),
  graphNodeIri: text("graph_node_iri"),
  confidenceScore: real("confidence_score").default(1.0),
  sourceSystem: text("source_system").default("manual"),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  entityTypeIdx: index("dedup_reviews_entity_type_idx").on(t.entityType),
  statusIdx: index("dedup_reviews_status_idx").on(t.status),
  workspaceIdx: index("dedup_reviews_workspace_idx").on(t.workspaceId),
}));
export const insertDedupReviewSchema = createInsertSchema(dedupReviews).omit({ id: true, createdAt: true });
export type DedupReview = typeof dedupReviews.$inferSelect;
export type InsertDedupReview = z.infer<typeof insertDedupReviewSchema>;

// =====================================================
// CRM: Lead Activities & Scores
// =====================================================

export const leadActivities = pgTable("lead_activities", {
  id: serial("id").primaryKey(),
  leadId: integer("lead_id").references(() => leads.id, { onDelete: "cascade" }).notNull(),
  activityType: text("activity_type").notNull(),
  description: text("description"),
  metadata: jsonb("metadata").$type<Record<string, unknown>>(),
  graphNodeIri: text("graph_node_iri"),
  confidenceScore: real("confidence_score").default(1.0),
  sourceSystem: text("source_system").default("manual"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  leadIdx: index("lead_activities_lead_idx").on(t.leadId),
  typeIdx: index("lead_activities_type_idx").on(t.activityType),
}));
export const insertLeadActivitySchema = createInsertSchema(leadActivities).omit({ id: true, createdAt: true });
export type LeadActivity = typeof leadActivities.$inferSelect;
export type InsertLeadActivity = z.infer<typeof insertLeadActivitySchema>;

export const leadScores = pgTable("lead_scores", {
  id: serial("id").primaryKey(),
  leadId: integer("lead_id").references(() => leads.id, { onDelete: "cascade" }).notNull(),
  scoreType: text("score_type").notNull(),
  scoreValue: integer("score_value").notNull(),
  reason: text("reason"),
  scoredAt: timestamp("scored_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  graphNodeIri: text("graph_node_iri"),
  confidenceScore: real("confidence_score").default(1.0),
  sourceSystem: text("source_system").default("manual"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  leadIdx: index("lead_scores_lead_idx").on(t.leadId),
}));
export const insertLeadScoreSchema = createInsertSchema(leadScores).omit({ id: true, createdAt: true, scoredAt: true });
export type LeadScore = typeof leadScores.$inferSelect;
export type InsertLeadScore = z.infer<typeof insertLeadScoreSchema>;

// =====================================================
// CRM: Enrichment Jobs
// =====================================================

export const enrichmentJobs = pgTable("enrichment_jobs", {
  id: serial("id").primaryKey(),
  entityType: text("entity_type").notNull(),
  entityId: integer("entity_id").notNull(),
  provider: text("provider").notNull(),
  status: text("status").default("pending").notNull(),
  requestData: jsonb("request_data").$type<Record<string, unknown>>(),
  responseData: jsonb("response_data").$type<Record<string, unknown>>(),
  fieldsUpdated: jsonb("fields_updated").$type<string[]>(),
  startedAt: timestamp("started_at"),
  completedAt: timestamp("completed_at"),
  error: text("error"),
  graphNodeIri: text("graph_node_iri"),
  confidenceScore: real("confidence_score").default(1.0),
  sourceSystem: text("source_system").default("manual"),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  entityIdx: index("enrichment_jobs_entity_idx").on(t.entityType, t.entityId),
  statusIdx: index("enrichment_jobs_status_idx").on(t.status),
  workspaceIdx: index("enrichment_jobs_workspace_idx").on(t.workspaceId),
}));
export const insertEnrichmentJobSchema = createInsertSchema(enrichmentJobs).omit({ id: true, createdAt: true });
export type EnrichmentJob = typeof enrichmentJobs.$inferSelect;
export type InsertEnrichmentJob = z.infer<typeof insertEnrichmentJobSchema>;

// =====================================================
// CRM: Integration Logs
// =====================================================

export const integrationLogs = pgTable("integration_logs", {
  id: serial("id").primaryKey(),
  integrationName: text("integration_name").notNull(),
  direction: text("direction").default("inbound").notNull(),
  entityType: text("entity_type"),
  entityId: integer("entity_id"),
  status: text("status").default("success").notNull(),
  requestPayload: jsonb("request_payload").$type<Record<string, unknown>>(),
  responsePayload: jsonb("response_payload").$type<Record<string, unknown>>(),
  error: text("error"),
  durationMs: integer("duration_ms"),
  graphNodeIri: text("graph_node_iri"),
  confidenceScore: real("confidence_score").default(1.0),
  sourceSystem: text("source_system").default("manual"),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  integrationIdx: index("integration_logs_name_idx").on(t.integrationName),
  statusIdx: index("integration_logs_status_idx").on(t.status),
  workspaceIdx: index("integration_logs_workspace_idx").on(t.workspaceId),
}));
export const insertIntegrationLogSchema = createInsertSchema(integrationLogs).omit({ id: true, createdAt: true });
export type IntegrationLog = typeof integrationLogs.$inferSelect;
export type InsertIntegrationLog = z.infer<typeof insertIntegrationLogSchema>;

// =====================================================
// CRM: Email Accounts & Calendar Connections
// =====================================================

export const emailAccounts = pgTable("email_accounts", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").references(() => users.id).notNull(),
  email: text("email").notNull(),
  provider: text("provider").notNull(),
  status: text("status").default("active").notNull(),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  tokenExpiresAt: timestamp("token_expires_at"),
  syncStatus: text("sync_status").default("idle"),
  lastSyncAt: timestamp("last_sync_at"),
  graphNodeIri: text("graph_node_iri"),
  confidenceScore: real("confidence_score").default(1.0),
  sourceSystem: text("source_system").default("manual"),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  userIdx: index("email_accounts_user_idx").on(t.userId),
  workspaceIdx: index("email_accounts_workspace_idx").on(t.workspaceId),
}));
export const insertEmailAccountSchema = createInsertSchema(emailAccounts).omit({ id: true, createdAt: true });
export type EmailAccount = typeof emailAccounts.$inferSelect;
export type InsertEmailAccount = z.infer<typeof insertEmailAccountSchema>;

export const calendarConnections = pgTable("calendar_connections", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").references(() => users.id).notNull(),
  provider: text("provider").notNull(),
  calendarId: text("calendar_id"),
  status: text("status").default("active").notNull(),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  tokenExpiresAt: timestamp("token_expires_at"),
  syncStatus: text("sync_status").default("idle"),
  lastSyncAt: timestamp("last_sync_at"),
  graphNodeIri: text("graph_node_iri"),
  confidenceScore: real("confidence_score").default(1.0),
  sourceSystem: text("source_system").default("manual"),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  userIdx: index("calendar_connections_user_idx").on(t.userId),
  workspaceIdx: index("calendar_connections_workspace_idx").on(t.workspaceId),
}));
export const insertCalendarConnectionSchema = createInsertSchema(calendarConnections).omit({ id: true, createdAt: true });
export type CalendarConnection = typeof calendarConnections.$inferSelect;
export type InsertCalendarConnection = z.infer<typeof insertCalendarConnectionSchema>;

export const snippets = pgTable("snippets", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  shortcut: text("shortcut"),
  content: text("content").notNull(),
  category: text("category"),
  usageCount: integer("usage_count").default(0).notNull(),
  graphNodeIri: text("graph_node_iri"),
  confidenceScore: real("confidence_score").default(1.0),
  sourceSystem: text("source_system").default("manual"),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  updatedAt: timestamp("updated_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  workspaceIdx: index("snippets_workspace_idx").on(t.workspaceId),
}));
export const insertSnippetSchema = createInsertSchema(snippets).omit({ id: true, createdAt: true, updatedAt: true });
export type SnippetRecord = typeof snippets.$inferSelect;
export type InsertSnippet = z.infer<typeof insertSnippetSchema>;

// =====================================================
// CRM: Meeting Scheduler
// =====================================================

export const meetingSchedulerLinks = pgTable("meeting_scheduler_links", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  slug: text("slug").unique(),
  description: text("description"),
  duration: integer("duration").default(30).notNull(),
  location: text("location"),
  availableHours: jsonb("available_hours").$type<Record<string, string[]>>(),
  bufferMinutes: integer("buffer_minutes").default(0),
  maxBookingsPerDay: integer("max_bookings_per_day"),
  ownerId: varchar("owner_id"),
  isActive: boolean("is_active").default(true).notNull(),
  totalBookings: integer("total_bookings").default(0).notNull(),
  graphNodeIri: text("graph_node_iri"),
  confidenceScore: real("confidence_score").default(1.0),
  sourceSystem: text("source_system").default("manual"),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  updatedAt: timestamp("updated_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  workspaceIdx: index("meeting_scheduler_links_workspace_idx").on(t.workspaceId),
}));
export const insertMeetingSchedulerLinkSchema = createInsertSchema(meetingSchedulerLinks).omit({ id: true, createdAt: true, updatedAt: true });
export type MeetingSchedulerLink = typeof meetingSchedulerLinks.$inferSelect;
export type InsertMeetingSchedulerLink = z.infer<typeof insertMeetingSchedulerLinkSchema>;

export const meetingBookings = pgTable("meeting_bookings", {
  id: serial("id").primaryKey(),
  schedulerLinkId: integer("scheduler_link_id").references(() => meetingSchedulerLinks.id).notNull(),
  guestName: text("guest_name").notNull(),
  guestEmail: text("guest_email").notNull(),
  guestPhone: text("guest_phone"),
  startTime: timestamp("start_time").notNull(),
  endTime: timestamp("end_time").notNull(),
  status: text("status").default("confirmed").notNull(),
  notes: text("notes"),
  contactId: integer("contact_id").references(() => contacts.id),
  graphNodeIri: text("graph_node_iri"),
  confidenceScore: real("confidence_score").default(1.0),
  sourceSystem: text("source_system").default("manual"),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  linkIdx: index("meeting_bookings_link_idx").on(t.schedulerLinkId),
  statusIdx: index("meeting_bookings_status_idx").on(t.status),
}));
export const insertMeetingBookingSchema = createInsertSchema(meetingBookings).omit({ id: true, createdAt: true });
export type MeetingBooking = typeof meetingBookings.$inferSelect;
export type InsertMeetingBooking = z.infer<typeof insertMeetingBookingSchema>;

// =====================================================
// CRM: Products & Deal Products
// =====================================================

export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  sku: text("sku"),
  unitPrice: doublePrecision("unit_price"),
  currency: text("currency").default("USD"),
  category: text("category"),
  isActive: boolean("is_active").default(true).notNull(),
  taxRate: doublePrecision("tax_rate"),
  imageUrl: text("image_url"),
  graphNodeIri: text("graph_node_iri"),
  confidenceScore: real("confidence_score").default(1.0),
  sourceSystem: text("source_system").default("manual"),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  updatedAt: timestamp("updated_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  nameIdx: index("products_name_idx").on(t.name),
  workspaceIdx: index("products_workspace_idx").on(t.workspaceId),
}));
export const insertProductSchema = createInsertSchema(products).omit({ id: true, createdAt: true, updatedAt: true });
export type ProductRecord = typeof products.$inferSelect;
export type InsertProduct = z.infer<typeof insertProductSchema>;

export const dealProducts = pgTable("deal_products", {
  id: serial("id").primaryKey(),
  dealId: integer("deal_id").references(() => deals.id, { onDelete: "cascade" }).notNull(),
  productId: integer("product_id").references(() => products.id).notNull(),
  quantity: integer("quantity").default(1).notNull(),
  unitPrice: doublePrecision("unit_price").notNull(),
  discountPct: doublePrecision("discount_pct").default(0),
  lineTotal: doublePrecision("line_total").notNull(),
  notes: text("notes"),
  graphNodeIri: text("graph_node_iri"),
  confidenceScore: real("confidence_score").default(1.0),
  sourceSystem: text("source_system").default("manual"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  dealIdx: index("deal_products_deal_idx").on(t.dealId),
  productIdx: index("deal_products_product_idx").on(t.productId),
}));
export const insertDealProductSchema = createInsertSchema(dealProducts).omit({ id: true, createdAt: true });
export type DealProduct = typeof dealProducts.$inferSelect;
export type InsertDealProduct = z.infer<typeof insertDealProductSchema>;

// =====================================================
// CRM: Saved Filters
// =====================================================

export const savedFilters = pgTable("saved_filters", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  entityType: text("entity_type").notNull(),
  filterCriteria: jsonb("filter_criteria").$type<Record<string, unknown>>().notNull(),
  isDefault: boolean("is_default").default(false),
  isShared: boolean("is_shared").default(false),
  ownerId: varchar("owner_id"),
  graphNodeIri: text("graph_node_iri"),
  confidenceScore: real("confidence_score").default(1.0),
  sourceSystem: text("source_system").default("manual"),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  updatedAt: timestamp("updated_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  entityTypeIdx: index("saved_filters_entity_type_idx").on(t.entityType),
  workspaceIdx: index("saved_filters_workspace_idx").on(t.workspaceId),
}));
export const insertSavedFilterSchema = createInsertSchema(savedFilters).omit({ id: true, createdAt: true, updatedAt: true });
export type SavedFilter = typeof savedFilters.$inferSelect;
export type InsertSavedFilter = z.infer<typeof insertSavedFilterSchema>;

// =====================================================
// CRM: Teams
// =====================================================

export const teams = pgTable("teams", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  leaderId: varchar("leader_id"),
  graphNodeIri: text("graph_node_iri"),
  confidenceScore: real("confidence_score").default(1.0),
  sourceSystem: text("source_system").default("manual"),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  updatedAt: timestamp("updated_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  workspaceIdx: index("teams_workspace_idx").on(t.workspaceId),
}));
export const insertTeamSchema = createInsertSchema(teams).omit({ id: true, createdAt: true, updatedAt: true });
export type Team = typeof teams.$inferSelect;
export type InsertTeam = z.infer<typeof insertTeamSchema>;

export const teamMembers = pgTable("team_members", {
  id: serial("id").primaryKey(),
  teamId: integer("team_id").references(() => teams.id, { onDelete: "cascade" }).notNull(),
  userId: varchar("user_id").references(() => users.id).notNull(),
  role: text("role").default("member").notNull(),
  joinedAt: timestamp("joined_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  teamIdx: index("team_members_team_idx").on(t.teamId),
  userIdx: index("team_members_user_idx").on(t.userId),
}));
export const insertTeamMemberSchema = createInsertSchema(teamMembers).omit({ id: true, joinedAt: true });
export type TeamMember = typeof teamMembers.$inferSelect;
export type InsertTeamMember = z.infer<typeof insertTeamMemberSchema>;

// =====================================================
// CRM: Activity Types
// =====================================================

export const activityTypes = pgTable("crm_activity_types", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  icon: text("icon"),
  color: text("color"),
  isDefault: boolean("is_default").default(false),
  isActive: boolean("is_active").default(true).notNull(),
  graphNodeIri: text("graph_node_iri"),
  confidenceScore: real("confidence_score").default(1.0),
  sourceSystem: text("source_system").default("manual"),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  workspaceIdx: index("crm_activity_types_workspace_idx").on(t.workspaceId),
}));
export const insertActivityTypeSchema = createInsertSchema(activityTypes).omit({ id: true, createdAt: true });
export type ActivityType = typeof activityTypes.$inferSelect;
export type InsertActivityType = z.infer<typeof insertActivityTypeSchema>;

// =====================================================
// CRM: Notes
// =====================================================

export const notes = pgTable("notes", {
  id: serial("id").primaryKey(),
  content: text("content").notNull(),
  entityType: text("entity_type").notNull(),
  entityId: integer("entity_id").notNull(),
  isPinned: boolean("is_pinned").default(false),
  authorId: varchar("author_id"),
  graphNodeIri: text("graph_node_iri"),
  confidenceScore: real("confidence_score").default(1.0),
  sourceSystem: text("source_system").default("manual"),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  updatedAt: timestamp("updated_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  entityIdx: index("notes_entity_idx").on(t.entityType, t.entityId),
  workspaceIdx: index("notes_workspace_idx").on(t.workspaceId),
}));
export const insertNoteSchema = createInsertSchema(notes).omit({ id: true, createdAt: true, updatedAt: true });
export type NoteRecord = typeof notes.$inferSelect;
export type InsertNote = z.infer<typeof insertNoteSchema>;

// =====================================================
// CRM: Automation History
// =====================================================

export const automationHistory = pgTable("automation_history", {
  id: serial("id").primaryKey(),
  workflowId: integer("workflow_id").references(() => agentWorkflows.id),
  entityType: text("entity_type"),
  entityId: integer("entity_id"),
  actionType: text("action_type").notNull(),
  status: text("status").default("completed").notNull(),
  input: jsonb("input").$type<Record<string, unknown>>(),
  output: jsonb("output").$type<Record<string, unknown>>(),
  error: text("error"),
  durationMs: integer("duration_ms"),
  graphNodeIri: text("graph_node_iri"),
  confidenceScore: real("confidence_score").default(1.0),
  sourceSystem: text("source_system").default("manual"),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  workflowIdx: index("automation_history_workflow_idx").on(t.workflowId),
  entityIdx: index("automation_history_entity_idx").on(t.entityType, t.entityId),
  workspaceIdx: index("automation_history_workspace_idx").on(t.workspaceId),
}));
export const insertAutomationHistorySchema = createInsertSchema(automationHistory).omit({ id: true, createdAt: true });
export type AutomationHistory = typeof automationHistory.$inferSelect;
export type InsertAutomationHistory = z.infer<typeof insertAutomationHistorySchema>;

// =====================================================
// CRM: Journey Enrollments
// =====================================================

export const journeyEnrollments = pgTable("journey_enrollments", {
  id: serial("id").primaryKey(),
  journeyId: integer("journey_id").references(() => customerJourneys.id, { onDelete: "cascade" }).notNull(),
  contactId: integer("contact_id").references(() => contacts.id).notNull(),
  status: text("status").default("active").notNull(),
  currentStepId: integer("current_step_id"),
  enrolledAt: timestamp("enrolled_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  completedAt: timestamp("completed_at"),
  removedAt: timestamp("removed_at"),
  graphNodeIri: text("graph_node_iri"),
  confidenceScore: real("confidence_score").default(1.0),
  sourceSystem: text("source_system").default("manual"),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  journeyIdx: index("journey_enrollments_journey_idx").on(t.journeyId),
  contactIdx: index("journey_enrollments_contact_idx").on(t.contactId),
  statusIdx: index("journey_enrollments_status_idx").on(t.status),
}));
export const insertJourneyEnrollmentSchema = createInsertSchema(journeyEnrollments).omit({ id: true, createdAt: true, enrolledAt: true });
export type JourneyEnrollment = typeof journeyEnrollments.$inferSelect;
export type InsertJourneyEnrollment = z.infer<typeof insertJourneyEnrollmentSchema>;

// =====================================================
// CRM: Audience Segments
// =====================================================

export const audienceSegments = pgTable("audience_segments", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  segmentType: text("segment_type").default("static").notNull(),
  filterCriteria: jsonb("filter_criteria").$type<Record<string, unknown>>(),
  memberCount: integer("member_count").default(0).notNull(),
  lastEvaluatedAt: timestamp("last_evaluated_at"),
  graphNodeIri: text("graph_node_iri"),
  confidenceScore: real("confidence_score").default(1.0),
  sourceSystem: text("source_system").default("manual"),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  updatedAt: timestamp("updated_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  workspaceIdx: index("audience_segments_workspace_idx").on(t.workspaceId),
}));
export const insertAudienceSegmentSchema = createInsertSchema(audienceSegments).omit({ id: true, createdAt: true, updatedAt: true });
export type AudienceSegment = typeof audienceSegments.$inferSelect;
export type InsertAudienceSegment = z.infer<typeof insertAudienceSegmentSchema>;

// =====================================================
// CRM: Payment Links
// =====================================================

export const paymentLinks = pgTable("payment_links", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  amount: doublePrecision("amount"),
  currency: text("currency").default("USD"),
  description: text("description"),
  paymentUrl: text("payment_url"),
  status: text("status").default("active").notNull(),
  expiresAt: timestamp("expires_at"),
  quoteId: integer("quote_id"),
  dealId: integer("deal_id").references(() => deals.id),
  paymentCount: integer("payment_count").default(0).notNull(),
  totalCollected: doublePrecision("total_collected").default(0),
  graphNodeIri: text("graph_node_iri"),
  confidenceScore: real("confidence_score").default(1.0),
  sourceSystem: text("source_system").default("manual"),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  updatedAt: timestamp("updated_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  statusIdx: index("payment_links_status_idx").on(t.status),
  workspaceIdx: index("payment_links_workspace_idx").on(t.workspaceId),
}));
export const insertPaymentLinkSchema = createInsertSchema(paymentLinks).omit({ id: true, createdAt: true, updatedAt: true });
export type PaymentLink = typeof paymentLinks.$inferSelect;
export type InsertPaymentLink = z.infer<typeof insertPaymentLinkSchema>;

// =====================================================
// CRM: Association Labels & Record Followers
// =====================================================

export const associationLabels = pgTable("association_labels", {
  id: serial("id").primaryKey(),
  label: text("label").notNull(),
  fromType: text("from_type").notNull(),
  toType: text("to_type").notNull(),
  description: text("description"),
  graphNodeIri: text("graph_node_iri"),
  confidenceScore: real("confidence_score").default(1.0),
  sourceSystem: text("source_system").default("manual"),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  labelIdx: index("association_labels_label_idx").on(t.label),
  workspaceIdx: index("association_labels_workspace_idx").on(t.workspaceId),
}));
export const insertAssociationLabelSchema = createInsertSchema(associationLabels).omit({ id: true, createdAt: true });
export type AssociationLabel = typeof associationLabels.$inferSelect;
export type InsertAssociationLabel = z.infer<typeof insertAssociationLabelSchema>;

export const recordFollowers = pgTable("record_followers", {
  id: serial("id").primaryKey(),
  entityType: text("entity_type").notNull(),
  entityId: integer("entity_id").notNull(),
  userId: varchar("user_id").references(() => users.id).notNull(),
  followedAt: timestamp("followed_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  entityIdx: index("record_followers_entity_idx").on(t.entityType, t.entityId),
  userIdx: index("record_followers_user_idx").on(t.userId),
}));
export const insertRecordFollowerSchema = createInsertSchema(recordFollowers).omit({ id: true, followedAt: true });
export type RecordFollower = typeof recordFollowers.$inferSelect;
export type InsertRecordFollower = z.infer<typeof insertRecordFollowerSchema>;

// =====================================================
// CRM: Subscription Preferences & Marketing Status
// =====================================================

export const subscriptionPreferences = pgTable("subscription_preferences", {
  id: serial("id").primaryKey(),
  contactId: integer("contact_id").references(() => contacts.id, { onDelete: "cascade" }).notNull(),
  channel: text("channel").notNull(),
  isOptedIn: boolean("is_opted_in").default(true).notNull(),
  optedInAt: timestamp("opted_in_at"),
  optedOutAt: timestamp("opted_out_at"),
  reason: text("reason"),
  graphNodeIri: text("graph_node_iri"),
  confidenceScore: real("confidence_score").default(1.0),
  sourceSystem: text("source_system").default("manual"),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  updatedAt: timestamp("updated_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  contactIdx: index("subscription_prefs_contact_idx").on(t.contactId),
  channelIdx: index("subscription_prefs_channel_idx").on(t.channel),
}));
export const insertSubscriptionPreferenceSchema = createInsertSchema(subscriptionPreferences).omit({ id: true, createdAt: true, updatedAt: true });
export type SubscriptionPreference = typeof subscriptionPreferences.$inferSelect;
export type InsertSubscriptionPreference = z.infer<typeof insertSubscriptionPreferenceSchema>;

export const marketingStatus = pgTable("marketing_status", {
  id: serial("id").primaryKey(),
  contactId: integer("contact_id").references(() => contacts.id, { onDelete: "cascade" }).notNull(),
  status: text("status").default("subscribed").notNull(),
  lastChangedAt: timestamp("last_changed_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  changedBy: varchar("changed_by"),
  reason: text("reason"),
  graphNodeIri: text("graph_node_iri"),
  confidenceScore: real("confidence_score").default(1.0),
  sourceSystem: text("source_system").default("manual"),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  contactIdx: index("marketing_status_contact_idx").on(t.contactId),
  statusIdx: index("marketing_status_status_idx").on(t.status),
}));
export const insertMarketingStatusSchema = createInsertSchema(marketingStatus).omit({ id: true, createdAt: true, lastChangedAt: true });
export type MarketingStatusRecord = typeof marketingStatus.$inferSelect;
export type InsertMarketingStatus = z.infer<typeof insertMarketingStatusSchema>;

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
  // T004 CRM Entity Types
  "Document",
  "DocumentAssociation",
  "DocumentView",
  "DocumentSignature",
  "CustomProperty",
  "PropertyValue",
  "PropertyGroup",
  "Template",
  "TemplateVersion",
  "TemplateUsageRecord",
  "Playbook",
  "PlaybookStep",
  "PlaybookEnrollment",
  "PlaybookStepCompletion",
  "SequenceRecord",
  "SequenceStepRecord",
  "SequenceEnrollment",
  "DedupReview",
  "LeadActivity",
  "LeadScoreRecord",
  "EnrichmentJob",
  "IntegrationLog",
  "EmailAccount",
  "CalendarConnection",
  "SnippetRecord",
  "MeetingSchedulerLink",
  "MeetingBooking",
  "ProductRecord",
  "DealProduct",
  "SavedFilter",
  "Team",
  "TeamMember",
  "ActivityType",
  "NoteRecord",
  "AutomationHistoryRecord",
  "CustomerJourneyRecord",
  "JourneyStepRecord",
  "JourneyEnrollment",
  "AudienceSegment",
  "SignupFormRecord",
  "LandingPageRecord",
  "PaymentLink",
  "AssociationLabel",
  "RecordFollower",
  "SubscriptionPreference",
  "MarketingStatusRecord",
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
  "CRM Execution": ["FunnelStage", "Campaign", "Newsletter", "CampaignSequence", "SequenceStep", "PersonalizationContext", "ChannelExecution", "SendingDomain", "Email", "CallLog", "Deal", "DealStage", "EngagementEvent", "Qualification", "DomainDeliverability", "Contact", "FollowUpRule", "ContactScore", "Collateral", "Task", "Agent", "ActivityRecord", "CampaignStep", "CampaignRecipient", "PipelineRecord", "TerritoryRecord", "EmailDomainRecord", "ContentAssetRecord", "ContentVariantRecord", "ContractRecord", "RenewalRecord", "SupportTicketRecord", "AttributionTouchRecord", "SlaDefinitionRecord", "LinkedinMessageRecord", "WhatsappMessageRecord", "WebinarRecord", "TradeShowRecord", "ReferralProgramRecord", "SuppressionRecord", "NotificationRuleRecord", "PlaybookStageRecord", "StageTransitionRecord", "StageDependencyRecord", "CustomActivityType", "FileAttachment", "Playbook", "PlaybookStep", "PlaybookEnrollment", "PlaybookStepCompletion", "SequenceRecord", "SequenceStepRecord", "SequenceEnrollment", "ActivityType", "NoteRecord", "AutomationHistoryRecord", "RecordFollower", "AssociationLabel"],
  "Documents & Templates": ["Document", "DocumentAssociation", "DocumentView", "DocumentSignature", "Template", "TemplateVersion", "TemplateUsageRecord", "SnippetRecord"],
  "Custom Properties": ["CustomProperty", "PropertyValue", "PropertyGroup"],
  "Teams & Users": ["Team", "TeamMember"],
  "Products & Commerce": ["ProductRecord", "DealProduct", "PaymentLink"],
  "Lead Management": ["LeadActivity", "LeadScoreRecord", "DedupReview", "EnrichmentJob"],
  "Email & Calendar": ["EmailAccount", "CalendarConnection", "MeetingSchedulerLink", "MeetingBooking"],
  "Journeys & Segments": ["CustomerJourneyRecord", "JourneyStepRecord", "JourneyEnrollment", "AudienceSegment", "SignupFormRecord", "LandingPageRecord"],
  "Saved Filters": ["SavedFilter"],
  "Subscriptions & Marketing": ["SubscriptionPreference", "MarketingStatusRecord", "IntegrationLog"],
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
  // T004 CRM Predicates — Documents
  "hasDocument",
  "documentAssociatedWith",
  "viewedDocument",
  "signedDocument",
  "requestedSignature",
  "publishedDocument",
  "sharedDocument",
  "duplicatedDocument",
  // T004 CRM Predicates — Custom Properties
  "hasCustomProperty",
  "hasPropertyValue",
  "hasPropertyGroup",
  "propertyBelongsToGroup",
  // T004 CRM Predicates — Templates
  "hasTemplate",
  "hasTemplateVersion",
  "usedTemplate",
  "restoredTemplateVersion",
  "duplicatedTemplate",
  // T004 CRM Predicates — Playbooks
  "hasPlaybook",
  "hasPlaybookStep",
  "enrolledInPlaybook",
  "completedPlaybookStep",
  "unenrolledFromPlaybook",
  // T004 CRM Predicates — Sequences
  "hasSequence",
  "hasSequenceStepRecord",
  "enrolledInSequenceRecord",
  "pausedSequence",
  "resumedSequence",
  "completedSequenceStep",
  // T004 CRM Predicates — Dedup
  "hasDedupReview",
  "mergedDuplicate",
  "rejectedDuplicate",
  // T004 CRM Predicates — Leads
  "hasLeadActivity",
  "hasLeadScore",
  "scoredLead",
  "archivedLead",
  // T004 CRM Predicates — Enrichment
  "hasEnrichmentJob",
  "enrichedEntity",
  "enrichmentCompleted",
  "enrichmentFailed",
  // T004 CRM Predicates — Integrations
  "hasIntegrationLog",
  "integrationSynced",
  "integrationFailed",
  "connectedIntegration",
  "testedIntegration",
  "connectedSite",
  "disconnectedSite",
  "authorizedApp",
  "revokedApp",
  // T004 CRM Predicates — Email/Calendar
  "hasEmailAccount",
  "hasCalendarConnection",
  "hasSnippet",
  "connectedEmail",
  "disconnectedEmail",
  "connectedCalendar",
  "disconnectedCalendar",
  // T004 CRM Predicates — Meetings
  "hasMeetingSchedulerLink",
  "hasMeetingBooking",
  "scheduledMeetingLink",
  "bookedMeetingSlot",
  // T004 CRM Predicates — Products
  "hasProductRecord",
  "hasDealProduct",
  "addedLineItem",
  "removedLineItem",
  "updatedLineItem",
  // T004 CRM Predicates — Saved Filters
  "hasSavedFilter",
  "appliedFilter",
  // T004 CRM Predicates — Teams
  "hasTeam",
  "hasTeamMember",
  "addedTeamMember",
  "removedTeamMember",
  // T004 CRM Predicates — Activity Types
  "hasActivityTypeRecord",
  "createdActivityType",
  // T004 CRM Predicates — Notes
  "hasNote",
  "pinnedNote",
  "unpinnedNote",
  // T004 CRM Predicates — Automation History
  "hasAutomationHistory",
  "automationTriggered",
  "automationCompleted",
  "automationFailed",
  // T004 CRM Predicates — Customer Journeys
  "hasCustomerJourney",
  "hasJourneyStepRecord",
  "hasJourneyEnrollment",
  "activatedJourney",
  "pausedJourney",
  "resumedJourney",
  "completedJourney",
  // T004 CRM Predicates — Audience & Marketing
  "hasAudienceSegment",
  "hasSignupFormRecord",
  "hasLandingPageRecord",
  "addedSegmentMember",
  "removedSegmentMember",
  // T004 CRM Predicates — Payment Links
  "hasPaymentLink",
  "createdPaymentLink",
  // T026 CRM Predicates — Quotes & Products
  "publishedQuote",
  "signedQuote",
  "sharedQuote",
  // T004 CRM Predicates — Association Labels
  "hasAssociationLabel",
  "labeledAssociation",
  "removedAssociationLabel",
  // T004 CRM Predicates — Record Followers
  "followsRecord",
  "unfollowedRecord",
  // T004 CRM Predicates — Subscriptions & Marketing Status
  "hasSubscriptionPreference",
  "hasMarketingStatus",
  "updatedMarketingStatus",
  "updatedSubscriptionPreference",
  // T030 CRM Predicates — Global Search & Batch
  "searchedFor",
  "batchProcessed",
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

// =====================================================
// INTELLIGENCE LAYER INFRASTRUCTURE (14-Step SOP)
// =====================================================

// SOP Step 12: API Endpoint Documentation
export const apiEndpointDocs = pgTable("api_endpoint_docs", {
  id: serial("id").primaryKey(),
  method: text("method").notNull(),
  path: text("path").notNull(),
  summary: text("summary"),
  description: text("description"),
  requestSchema: jsonb("request_schema").$type<Record<string, unknown>>(),
  responseSchema: jsonb("response_schema").$type<Record<string, unknown>>(),
  edgeCases: jsonb("edge_cases").$type<string[]>(),
  version: text("version").default("1.0"),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  pathIdx: index("api_endpoint_docs_path_idx").on(t.method, t.path),
}));
export const insertApiEndpointDocSchema = createInsertSchema(apiEndpointDocs).omit({ id: true, createdAt: true });
export type ApiEndpointDoc = typeof apiEndpointDocs.$inferSelect;
export type InsertApiEndpointDoc = z.infer<typeof insertApiEndpointDocSchema>;

// SOP Step 13: I/O Logging
export const ioLogs = pgTable("io_logs", {
  id: serial("id").primaryKey(),
  method: text("method").notNull(),
  path: text("path").notNull(),
  requestBody: jsonb("request_body").$type<Record<string, unknown>>(),
  responseBody: jsonb("response_body").$type<Record<string, unknown>>(),
  statusCode: integer("status_code"),
  userId: varchar("user_id"),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  durationMs: integer("duration_ms"),
  error: text("error"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  pathIdx: index("io_logs_path_idx").on(t.method, t.path),
  userIdx: index("io_logs_user_idx").on(t.userId),
  workspaceIdx: index("io_logs_workspace_idx").on(t.workspaceId),
  createdAtIdx: index("io_logs_created_at_idx").on(t.createdAt),
}));
export const insertIoLogSchema = createInsertSchema(ioLogs).omit({ id: true, createdAt: true });
export type IoLog = typeof ioLogs.$inferSelect;
export type InsertIoLog = z.infer<typeof insertIoLogSchema>;

// SOP Step 11: Semantic Retrieval Logs
export const semanticRetrievalLogs = pgTable("semantic_retrieval_logs", {
  id: serial("id").primaryKey(),
  query: text("query").notNull(),
  entityType: text("entity_type"),
  entityId: text("entity_id"),
  embeddingModel: text("embedding_model"),
  similarityScore: doublePrecision("similarity_score"),
  retrievedNodeIris: jsonb("retrieved_node_iris").$type<string[]>(),
  resultCount: integer("result_count"),
  latencyMs: integer("latency_ms"),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  entityIdx: index("semantic_retrieval_entity_idx").on(t.entityType, t.entityId),
  workspaceIdx: index("semantic_retrieval_workspace_idx").on(t.workspaceId),
}));
export const insertSemanticRetrievalLogSchema = createInsertSchema(semanticRetrievalLogs).omit({ id: true, createdAt: true });
export type SemanticRetrievalLog = typeof semanticRetrievalLogs.$inferSelect;
export type InsertSemanticRetrievalLog = z.infer<typeof insertSemanticRetrievalLogSchema>;

// SOP Step 1: SHACL-like Constraints
export const shaclConstraints = pgTable("shacl_constraints", {
  id: serial("id").primaryKey(),
  targetTable: text("target_table").notNull(),
  targetColumn: text("target_column"),
  constraintType: text("constraint_type").notNull(),
  constraintValue: jsonb("constraint_value").$type<Record<string, unknown>>(),
  severity: text("severity").default("violation").notNull(),
  message: text("message"),
  enabled: boolean("enabled").default(true).notNull(),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  tableIdx: index("shacl_constraints_table_idx").on(t.targetTable),
}));
export const insertShaclConstraintSchema = createInsertSchema(shaclConstraints).omit({ id: true, createdAt: true });
export type ShaclConstraint = typeof shaclConstraints.$inferSelect;
export type InsertShaclConstraint = z.infer<typeof insertShaclConstraintSchema>;

export const shaclViolations = pgTable("shacl_violations", {
  id: serial("id").primaryKey(),
  constraintId: integer("constraint_id").references(() => shaclConstraints.id),
  entityType: text("entity_type").notNull(),
  entityId: text("entity_id").notNull(),
  violatingValue: jsonb("violating_value").$type<unknown>(),
  severity: text("severity").default("violation").notNull(),
  message: text("message"),
  resolvedAt: timestamp("resolved_at"),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  entityIdx: index("shacl_violations_entity_idx").on(t.entityType, t.entityId),
  constraintIdx: index("shacl_violations_constraint_idx").on(t.constraintId),
}));
export const insertShaclViolationSchema = createInsertSchema(shaclViolations).omit({ id: true, createdAt: true });
export type ShaclViolation = typeof shaclViolations.$inferSelect;
export type InsertShaclViolation = z.infer<typeof insertShaclViolationSchema>;

// SOP Step 5: Inference Gates
export const inferenceGates = pgTable("inference_gates", {
  id: serial("id").primaryKey(),
  gateName: text("gate_name").notNull(),
  entityType: text("entity_type").notNull(),
  inputSchema: jsonb("input_schema").$type<Record<string, unknown>>(),
  outputSchema: jsonb("output_schema").$type<Record<string, unknown>>(),
  confidenceThreshold: doublePrecision("confidence_threshold").default(0.7),
  maxTokens: integer("max_tokens").default(4096),
  requiresHumanReview: boolean("requires_human_review").default(false),
  enabled: boolean("enabled").default(true).notNull(),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  entityTypeIdx: index("inference_gates_entity_type_idx").on(t.entityType),
}));
export const insertInferenceGateSchema = createInsertSchema(inferenceGates).omit({ id: true, createdAt: true });
export type InferenceGate = typeof inferenceGates.$inferSelect;
export type InsertInferenceGate = z.infer<typeof insertInferenceGateSchema>;

export const inferenceGateLogs = pgTable("inference_gate_logs", {
  id: serial("id").primaryKey(),
  gateId: integer("gate_id").references(() => inferenceGates.id),
  entityId: text("entity_id"),
  entityType: text("entity_type"),
  input: jsonb("input").$type<Record<string, unknown>>(),
  output: jsonb("output").$type<Record<string, unknown>>(),
  confidenceScore: doublePrecision("confidence_score"),
  passed: boolean("passed").notNull(),
  blockedReason: text("blocked_reason"),
  tokenUsage: integer("token_usage"),
  costUsd: doublePrecision("cost_usd"),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  gateIdx: index("inference_gate_logs_gate_idx").on(t.gateId),
  entityIdx: index("inference_gate_logs_entity_idx").on(t.entityType, t.entityId),
}));
export const insertInferenceGateLogSchema = createInsertSchema(inferenceGateLogs).omit({ id: true, createdAt: true });
export type InferenceGateLog = typeof inferenceGateLogs.$inferSelect;
export type InsertInferenceGateLog = z.infer<typeof insertInferenceGateLogSchema>;

// SOP Steps 6-7: Bayesian Belief States & Updates
export const bayesianBeliefStates = pgTable("bayesian_belief_states", {
  id: serial("id").primaryKey(),
  entityType: text("entity_type").notNull(),
  entityId: text("entity_id").notNull(),
  propertyName: text("property_name").notNull(),
  priorDistribution: jsonb("prior_distribution").$type<Record<string, number>>(),
  posteriorDistribution: jsonb("posterior_distribution").$type<Record<string, number>>(),
  evidenceCount: integer("evidence_count").default(0),
  lastUpdated: timestamp("last_updated").default(sql`CURRENT_TIMESTAMP`).notNull(),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
}, (t) => ({
  entityIdx: index("bayesian_belief_entity_idx").on(t.entityType, t.entityId),
  propertyIdx: index("bayesian_belief_property_idx").on(t.propertyName),
}));
export const insertBayesianBeliefStateSchema = createInsertSchema(bayesianBeliefStates).omit({ id: true });
export type BayesianBeliefState = typeof bayesianBeliefStates.$inferSelect;
export type InsertBayesianBeliefState = z.infer<typeof insertBayesianBeliefStateSchema>;

export const bayesianUpdates = pgTable("bayesian_updates", {
  id: serial("id").primaryKey(),
  beliefStateId: integer("belief_state_id").references(() => bayesianBeliefStates.id),
  evidenceType: text("evidence_type").notNull(),
  evidenceValue: jsonb("evidence_value").$type<unknown>(),
  priorValue: doublePrecision("prior_value"),
  posteriorValue: doublePrecision("posterior_value"),
  likelihoodRatio: doublePrecision("likelihood_ratio"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  beliefIdx: index("bayesian_updates_belief_idx").on(t.beliefStateId),
}));
export const insertBayesianUpdateSchema = createInsertSchema(bayesianUpdates).omit({ id: true, createdAt: true });
export type BayesianUpdate = typeof bayesianUpdates.$inferSelect;
export type InsertBayesianUpdate = z.infer<typeof insertBayesianUpdateSchema>;

// SOP Step 10: Belief Drift Detection
export const beliefDriftEvents = pgTable("belief_drift_events", {
  id: serial("id").primaryKey(),
  entityType: text("entity_type").notNull(),
  propertyName: text("property_name").notNull(),
  driftMagnitude: doublePrecision("drift_magnitude").notNull(),
  driftDirection: text("drift_direction"),
  windowDays: integer("window_days").default(30),
  statementCount: integer("statement_count"),
  significance: doublePrecision("significance"),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  detectedAt: timestamp("detected_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  entityTypeIdx: index("belief_drift_entity_type_idx").on(t.entityType),
  workspaceIdx: index("belief_drift_workspace_idx").on(t.workspaceId),
}));
export const insertBeliefDriftEventSchema = createInsertSchema(beliefDriftEvents).omit({ id: true, detectedAt: true });
export type BeliefDriftEvent = typeof beliefDriftEvents.$inferSelect;
export type InsertBeliefDriftEvent = z.infer<typeof insertBeliefDriftEventSchema>;

// SOP Step 8: RACI Policies
export const raciPolicies = pgTable("raci_policies", {
  id: serial("id").primaryKey(),
  resourceType: text("resource_type").notNull(),
  action: text("action").notNull(),
  responsibleRole: text("responsible_role"),
  accountableRole: text("accountable_role"),
  consultedRoles: jsonb("consulted_roles").$type<string[]>(),
  informedRoles: jsonb("informed_roles").$type<string[]>(),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  resourceIdx: index("raci_policies_resource_idx").on(t.resourceType, t.action),
  workspaceIdx: index("raci_policies_workspace_idx").on(t.workspaceId),
}));
export const insertRaciPolicySchema = createInsertSchema(raciPolicies).omit({ id: true, createdAt: true });
export type RaciPolicy = typeof raciPolicies.$inferSelect;
export type InsertRaciPolicy = z.infer<typeof insertRaciPolicySchema>;

// SOP Step 9: Policy Rules & Violations
export const policyRules = pgTable("policy_rules", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  resourceType: text("resource_type").notNull(),
  condition: jsonb("condition").$type<Record<string, unknown>>().notNull(),
  action: text("action").notNull(),
  severity: text("severity").default("warning").notNull(),
  enabled: boolean("enabled").default(true).notNull(),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  resourceIdx: index("policy_rules_resource_idx").on(t.resourceType),
  workspaceIdx: index("policy_rules_workspace_idx").on(t.workspaceId),
}));
export const insertPolicyRuleSchema = createInsertSchema(policyRules).omit({ id: true, createdAt: true });
export type PolicyRule = typeof policyRules.$inferSelect;
export type InsertPolicyRule = z.infer<typeof insertPolicyRuleSchema>;

export const policyViolations = pgTable("policy_violations", {
  id: serial("id").primaryKey(),
  ruleId: integer("rule_id").references(() => policyRules.id),
  entityType: text("entity_type").notNull(),
  entityId: text("entity_id").notNull(),
  userId: varchar("user_id"),
  action: text("action").notNull(),
  details: jsonb("details").$type<Record<string, unknown>>(),
  resolvedAt: timestamp("resolved_at"),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  entityIdx: index("policy_violations_entity_idx").on(t.entityType, t.entityId),
  ruleIdx: index("policy_violations_rule_idx").on(t.ruleId),
  workspaceIdx: index("policy_violations_workspace_idx").on(t.workspaceId),
}));
export const insertPolicyViolationSchema = createInsertSchema(policyViolations).omit({ id: true, createdAt: true });
export type PolicyViolation = typeof policyViolations.$inferSelect;
export type InsertPolicyViolation = z.infer<typeof insertPolicyViolationSchema>;

// SOP Step 11: LangGraph Nodes & Executions
export const langgraphNodes = pgTable("langgraph_nodes", {
  id: serial("id").primaryKey(),
  nodeName: text("node_name").notNull(),
  nodeType: text("node_type").notNull(),
  entityType: text("entity_type"),
  description: text("description"),
  inputSchema: jsonb("input_schema").$type<Record<string, unknown>>(),
  outputSchema: jsonb("output_schema").$type<Record<string, unknown>>(),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  nodeNameIdx: index("langgraph_nodes_name_idx").on(t.nodeName),
  entityTypeIdx: index("langgraph_nodes_entity_type_idx").on(t.entityType),
}));
export const insertLanggraphNodeSchema = createInsertSchema(langgraphNodes).omit({ id: true, createdAt: true });
export type LanggraphNode = typeof langgraphNodes.$inferSelect;
export type InsertLanggraphNode = z.infer<typeof insertLanggraphNodeSchema>;

export const langgraphExecutions = pgTable("langgraph_executions", {
  id: serial("id").primaryKey(),
  nodeId: integer("node_id").references(() => langgraphNodes.id),
  input: jsonb("input").$type<Record<string, unknown>>(),
  output: jsonb("output").$type<Record<string, unknown>>(),
  status: text("status").default("pending").notNull(),
  durationMs: integer("duration_ms"),
  parentExecutionId: integer("parent_execution_id"),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  nodeIdx: index("langgraph_executions_node_idx").on(t.nodeId),
  statusIdx: index("langgraph_executions_status_idx").on(t.status),
  parentIdx: index("langgraph_executions_parent_idx").on(t.parentExecutionId),
}));
export const insertLanggraphExecutionSchema = createInsertSchema(langgraphExecutions).omit({ id: true, createdAt: true });
export type LanggraphExecution = typeof langgraphExecutions.$inferSelect;
export type InsertLanggraphExecution = z.infer<typeof insertLanggraphExecutionSchema>;

// SOP Step 11: Entity Embeddings (pgvector)
export const entityEmbeddings = pgTable("entity_embeddings", {
  id: serial("id").primaryKey(),
  entityType: text("entity_type").notNull(),
  entityId: text("entity_id").notNull(),
  fieldName: text("field_name").notNull(),
  embeddingModel: text("embedding_model").default("text-embedding-3-small"),
  sourceText: text("source_text"),
  dimensions: integer("dimensions").default(1536),
  embeddingData: jsonb("embedding_data").$type<number[]>(),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  updatedAt: timestamp("updated_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  entityIdx: index("entity_embeddings_entity_idx").on(t.entityType, t.entityId),
  fieldIdx: index("entity_embeddings_field_idx").on(t.fieldName),
  workspaceIdx: index("entity_embeddings_workspace_idx").on(t.workspaceId),
}));
export const insertEntityEmbeddingSchema = createInsertSchema(entityEmbeddings).omit({ id: true, createdAt: true, updatedAt: true });
export type EntityEmbedding = typeof entityEmbeddings.$inferSelect;
export type InsertEntityEmbedding = z.infer<typeof insertEntityEmbeddingSchema>;

// SOP Step 14: OWL Type Mappings
export const owlTypeMappings = pgTable("owl_type_mappings", {
  id: serial("id").primaryKey(),
  entityTable: text("entity_table").notNull(),
  owlType: text("owl_type").notNull(),
  predicateOnCreate: text("predicate_on_create"),
  predicateOnUpdate: text("predicate_on_update"),
  predicateOnDelete: text("predicate_on_delete"),
  workspaceId: integer("workspace_id").references(() => workspaces.id),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (t) => ({
  tableIdx: index("owl_type_mappings_table_idx").on(t.entityTable),
  owlTypeIdx: index("owl_type_mappings_owl_type_idx").on(t.owlType),
}));
export const insertOwlTypeMappingSchema = createInsertSchema(owlTypeMappings).omit({ id: true, createdAt: true });
export type OwlTypeMapping = typeof owlTypeMappings.$inferSelect;
export type InsertOwlTypeMapping = z.infer<typeof insertOwlTypeMappingSchema>;

export interface ShaclConstraintSeed {
  targetTable: string;
  targetColumn: string | null;
  constraintType: string;
  constraintValue: Record<string, unknown> | null;
  severity: string;
  message: string;
}

export const DEFAULT_SHACL_CONSTRAINTS: ShaclConstraintSeed[] = [
  { targetTable: "documents", targetColumn: "title", constraintType: "required", constraintValue: null, severity: "violation", message: "Document title is required" },
  { targetTable: "documents", targetColumn: "title", constraintType: "minLength", constraintValue: { minLength: 1 }, severity: "violation", message: "Document title must not be empty" },
  { targetTable: "documents", targetColumn: "status", constraintType: "enum", constraintValue: { values: ["draft", "published", "archived"] }, severity: "violation", message: "Document status must be draft, published, or archived" },
  { targetTable: "documents", targetColumn: "fileType", constraintType: "enum", constraintValue: { values: ["pdf", "docx", "xlsx", "pptx", "html", "md", "txt", "csv", "image", "other"] }, severity: "warning", message: "Document file type should be a recognized format" },

  { targetTable: "document_signatures", targetColumn: "signerEmail", constraintType: "required", constraintValue: null, severity: "violation", message: "Signer email is required for signature requests" },
  { targetTable: "document_signatures", targetColumn: "signerEmail", constraintType: "regex", constraintValue: { pattern: "^[^@]+@[^@]+\\.[^@]+$" }, severity: "violation", message: "Signer email must be a valid email address" },
  { targetTable: "document_signatures", targetColumn: "status", constraintType: "enum", constraintValue: { values: ["pending", "signed", "declined", "expired"] }, severity: "violation", message: "Signature status must be pending, signed, declined, or expired" },

  { targetTable: "custom_properties", targetColumn: "name", constraintType: "required", constraintValue: null, severity: "violation", message: "Property name is required" },
  { targetTable: "custom_properties", targetColumn: "fieldType", constraintType: "required", constraintValue: null, severity: "violation", message: "Property field type is required" },
  { targetTable: "custom_properties", targetColumn: "fieldType", constraintType: "enum", constraintValue: { values: ["text", "number", "date", "boolean", "select", "multiselect", "url", "email", "phone", "currency", "textarea"] }, severity: "violation", message: "Property field type must be a recognized type" },
  { targetTable: "custom_properties", targetColumn: "entityType", constraintType: "required", constraintValue: null, severity: "violation", message: "Property entity type is required" },

  { targetTable: "property_groups", targetColumn: "name", constraintType: "required", constraintValue: null, severity: "violation", message: "Property group name is required" },

  { targetTable: "templates", targetColumn: "name", constraintType: "required", constraintValue: null, severity: "violation", message: "Template name is required" },
  { targetTable: "templates", targetColumn: "type", constraintType: "enum", constraintValue: { values: ["email", "document", "landing_page", "snippet", "workflow", "other"] }, severity: "warning", message: "Template type should be a recognized type" },
  { targetTable: "templates", targetColumn: "status", constraintType: "enum", constraintValue: { values: ["draft", "active", "archived"] }, severity: "violation", message: "Template status must be draft, active, or archived" },

  { targetTable: "playbooks", targetColumn: "name", constraintType: "required", constraintValue: null, severity: "violation", message: "Playbook name is required" },
  { targetTable: "playbooks", targetColumn: "status", constraintType: "enum", constraintValue: { values: ["draft", "active", "archived"] }, severity: "violation", message: "Playbook status must be draft, active, or archived" },

  { targetTable: "playbook_steps", targetColumn: "title", constraintType: "required", constraintValue: null, severity: "violation", message: "Playbook step title is required" },
  { targetTable: "playbook_steps", targetColumn: "stepOrder", constraintType: "min", constraintValue: { min: 1 }, severity: "violation", message: "Step order must be at least 1" },

  { targetTable: "playbook_enrollments", targetColumn: "status", constraintType: "enum", constraintValue: { values: ["active", "completed", "paused", "unenrolled"] }, severity: "violation", message: "Enrollment status must be active, completed, paused, or unenrolled" },

  { targetTable: "sequences", targetColumn: "name", constraintType: "required", constraintValue: null, severity: "violation", message: "Sequence name is required" },
  { targetTable: "sequences", targetColumn: "status", constraintType: "enum", constraintValue: { values: ["draft", "active", "paused", "archived"] }, severity: "violation", message: "Sequence status must be draft, active, paused, or archived" },

  { targetTable: "sequence_steps", targetColumn: "stepOrder", constraintType: "min", constraintValue: { min: 1 }, severity: "violation", message: "Sequence step order must be at least 1" },
  { targetTable: "sequence_steps", targetColumn: "stepOrder", constraintType: "max", constraintValue: { max: 50 }, severity: "warning", message: "Sequence step order should not exceed 50" },
  { targetTable: "sequence_steps", targetColumn: "channel", constraintType: "enum", constraintValue: { values: ["email", "linkedin", "whatsapp", "call", "sms", "task", "delay"] }, severity: "violation", message: "Sequence step channel must be a recognized channel" },

  { targetTable: "sequence_enrollments", targetColumn: "status", constraintType: "enum", constraintValue: { values: ["active", "paused", "completed", "bounced", "unsubscribed", "unenrolled"] }, severity: "violation", message: "Sequence enrollment status must be a valid status" },

  { targetTable: "dedup_reviews", targetColumn: "status", constraintType: "enum", constraintValue: { values: ["pending", "merged", "rejected", "skipped"] }, severity: "violation", message: "Dedup review status must be pending, merged, rejected, or skipped" },
  { targetTable: "dedup_reviews", targetColumn: "entityType", constraintType: "required", constraintValue: null, severity: "violation", message: "Dedup review entity type is required" },

  { targetTable: "lead_scores", targetColumn: "score", constraintType: "min", constraintValue: { min: 0 }, severity: "violation", message: "Lead score must be non-negative" },
  { targetTable: "lead_scores", targetColumn: "score", constraintType: "max", constraintValue: { max: 100 }, severity: "warning", message: "Lead score should not exceed 100" },

  { targetTable: "enrichment_jobs", targetColumn: "status", constraintType: "enum", constraintValue: { values: ["pending", "running", "completed", "failed", "cancelled"] }, severity: "violation", message: "Enrichment job status must be a valid status" },
  { targetTable: "enrichment_jobs", targetColumn: "entityType", constraintType: "required", constraintValue: null, severity: "violation", message: "Enrichment job entity type is required" },

  { targetTable: "integration_logs", targetColumn: "direction", constraintType: "enum", constraintValue: { values: ["inbound", "outbound"] }, severity: "violation", message: "Integration log direction must be inbound or outbound" },
  { targetTable: "integration_logs", targetColumn: "status", constraintType: "enum", constraintValue: { values: ["success", "failed", "partial"] }, severity: "violation", message: "Integration log status must be success, failed, or partial" },

  { targetTable: "email_accounts", targetColumn: "email", constraintType: "required", constraintValue: null, severity: "violation", message: "Email account address is required" },
  { targetTable: "email_accounts", targetColumn: "email", constraintType: "regex", constraintValue: { pattern: "^[^@]+@[^@]+\\.[^@]+$" }, severity: "violation", message: "Email account must have a valid email address" },
  { targetTable: "email_accounts", targetColumn: "provider", constraintType: "enum", constraintValue: { values: ["gmail", "outlook", "imap", "smtp", "other"] }, severity: "warning", message: "Email provider should be a recognized provider" },

  { targetTable: "calendar_connections", targetColumn: "provider", constraintType: "enum", constraintValue: { values: ["google", "outlook", "caldav", "other"] }, severity: "warning", message: "Calendar provider should be a recognized provider" },

  { targetTable: "snippets", targetColumn: "title", constraintType: "required", constraintValue: null, severity: "violation", message: "Snippet title is required" },
  { targetTable: "snippets", targetColumn: "content", constraintType: "required", constraintValue: null, severity: "violation", message: "Snippet content is required" },

  { targetTable: "meeting_scheduler_links", targetColumn: "title", constraintType: "required", constraintValue: null, severity: "violation", message: "Meeting scheduler link title is required" },
  { targetTable: "meeting_scheduler_links", targetColumn: "durationMinutes", constraintType: "min", constraintValue: { min: 5 }, severity: "violation", message: "Meeting duration must be at least 5 minutes" },
  { targetTable: "meeting_scheduler_links", targetColumn: "durationMinutes", constraintType: "max", constraintValue: { max: 480 }, severity: "warning", message: "Meeting duration should not exceed 8 hours" },

  { targetTable: "meeting_bookings", targetColumn: "status", constraintType: "enum", constraintValue: { values: ["confirmed", "cancelled", "completed", "no_show"] }, severity: "violation", message: "Meeting booking status must be a valid status" },
  { targetTable: "meeting_bookings", targetColumn: "attendeeEmail", constraintType: "regex", constraintValue: { pattern: "^[^@]+@[^@]+\\.[^@]+$" }, severity: "violation", message: "Attendee email must be a valid email address" },

  { targetTable: "products", targetColumn: "name", constraintType: "required", constraintValue: null, severity: "violation", message: "Product name is required" },
  { targetTable: "products", targetColumn: "unitPrice", constraintType: "min", constraintValue: { min: 0 }, severity: "violation", message: "Product unit price must be non-negative" },

  { targetTable: "deal_products", targetColumn: "quantity", constraintType: "min", constraintValue: { min: 1 }, severity: "violation", message: "Deal product quantity must be at least 1" },
  { targetTable: "deal_products", targetColumn: "unitPrice", constraintType: "min", constraintValue: { min: 0 }, severity: "violation", message: "Deal product unit price must be non-negative" },

  { targetTable: "saved_filters", targetColumn: "name", constraintType: "required", constraintValue: null, severity: "violation", message: "Saved filter name is required" },
  { targetTable: "saved_filters", targetColumn: "entityType", constraintType: "required", constraintValue: null, severity: "violation", message: "Saved filter entity type is required" },

  { targetTable: "teams", targetColumn: "name", constraintType: "required", constraintValue: null, severity: "violation", message: "Team name is required" },
  { targetTable: "teams", targetColumn: "name", constraintType: "minLength", constraintValue: { minLength: 1 }, severity: "violation", message: "Team name must not be empty" },

  { targetTable: "team_members", targetColumn: "role", constraintType: "enum", constraintValue: { values: ["leader", "member", "viewer"] }, severity: "warning", message: "Team member role should be leader, member, or viewer" },

  { targetTable: "activity_types", targetColumn: "name", constraintType: "required", constraintValue: null, severity: "violation", message: "Activity type name is required" },
  { targetTable: "activity_types", targetColumn: "category", constraintType: "enum", constraintValue: { values: ["call", "email", "meeting", "task", "note", "custom"] }, severity: "warning", message: "Activity type category should be a recognized category" },

  { targetTable: "notes", targetColumn: "content", constraintType: "required", constraintValue: null, severity: "violation", message: "Note content is required" },
  { targetTable: "notes", targetColumn: "entityType", constraintType: "required", constraintValue: null, severity: "violation", message: "Note entity type is required" },

  { targetTable: "automation_history", targetColumn: "status", constraintType: "enum", constraintValue: { values: ["triggered", "running", "completed", "failed", "skipped"] }, severity: "violation", message: "Automation history status must be a valid status" },

  { targetTable: "customer_journeys", targetColumn: "name", constraintType: "required", constraintValue: null, severity: "violation", message: "Customer journey name is required" },
  { targetTable: "customer_journeys", targetColumn: "status", constraintType: "enum", constraintValue: { values: ["draft", "active", "paused", "completed", "archived"] }, severity: "violation", message: "Customer journey status must be a valid status" },

  { targetTable: "journey_steps", targetColumn: "stepType", constraintType: "required", constraintValue: null, severity: "violation", message: "Journey step type is required" },
  { targetTable: "journey_steps", targetColumn: "stepOrder", constraintType: "min", constraintValue: { min: 0 }, severity: "violation", message: "Journey step order must be non-negative" },

  { targetTable: "journey_enrollments", targetColumn: "status", constraintType: "enum", constraintValue: { values: ["active", "completed", "exited", "paused"] }, severity: "violation", message: "Journey enrollment status must be a valid status" },

  { targetTable: "audience_segments", targetColumn: "name", constraintType: "required", constraintValue: null, severity: "violation", message: "Audience segment name is required" },
  { targetTable: "audience_segments", targetColumn: "type", constraintType: "enum", constraintValue: { values: ["static", "dynamic", "smart"] }, severity: "violation", message: "Audience segment type must be static, dynamic, or smart" },

  { targetTable: "signup_forms", targetColumn: "name", constraintType: "required", constraintValue: null, severity: "violation", message: "Signup form name is required" },
  { targetTable: "signup_forms", targetColumn: "status", constraintType: "enum", constraintValue: { values: ["draft", "active", "archived"] }, severity: "violation", message: "Signup form status must be draft, active, or archived" },

  { targetTable: "landing_pages", targetColumn: "title", constraintType: "required", constraintValue: null, severity: "violation", message: "Landing page title is required" },
  { targetTable: "landing_pages", targetColumn: "status", constraintType: "enum", constraintValue: { values: ["draft", "published", "archived"] }, severity: "violation", message: "Landing page status must be draft, published, or archived" },

  { targetTable: "payment_links", targetColumn: "name", constraintType: "required", constraintValue: null, severity: "violation", message: "Payment link name is required" },
  { targetTable: "payment_links", targetColumn: "amount", constraintType: "min", constraintValue: { min: 0 }, severity: "violation", message: "Payment link amount must be non-negative" },
  { targetTable: "payment_links", targetColumn: "status", constraintType: "enum", constraintValue: { values: ["active", "inactive", "expired"] }, severity: "violation", message: "Payment link status must be active, inactive, or expired" },

  { targetTable: "association_labels", targetColumn: "label", constraintType: "required", constraintValue: null, severity: "violation", message: "Association label is required" },
  { targetTable: "association_labels", targetColumn: "label", constraintType: "minLength", constraintValue: { minLength: 1 }, severity: "violation", message: "Association label must not be empty" },

  { targetTable: "subscription_preferences", targetColumn: "contactId", constraintType: "required", constraintValue: null, severity: "violation", message: "Subscription preference must be linked to a contact" },

  { targetTable: "marketing_status", targetColumn: "status", constraintType: "enum", constraintValue: { values: ["subscribed", "unsubscribed", "pending", "cleaned", "transactional"] }, severity: "violation", message: "Marketing status must be a valid status" },
  { targetTable: "marketing_status", targetColumn: "contactId", constraintType: "required", constraintValue: null, severity: "violation", message: "Marketing status must be linked to a contact" },
];

export interface OwlTypeMappingSeed {
  entityTable: string;
  owlType: string;
  predicateOnCreate: string;
  predicateOnUpdate: string;
  predicateOnDelete: string;
}

export const DEFAULT_OWL_TYPE_MAPPINGS: OwlTypeMappingSeed[] = [
  { entityTable: "documents", owlType: "Document", predicateOnCreate: "hasDocument", predicateOnUpdate: "hasDocument", predicateOnDelete: "hasDocument" },
  { entityTable: "document_associations", owlType: "DocumentAssociation", predicateOnCreate: "documentAssociatedWith", predicateOnUpdate: "documentAssociatedWith", predicateOnDelete: "documentAssociatedWith" },
  { entityTable: "document_views", owlType: "DocumentView", predicateOnCreate: "viewedDocument", predicateOnUpdate: "viewedDocument", predicateOnDelete: "viewedDocument" },
  { entityTable: "document_signatures", owlType: "DocumentSignature", predicateOnCreate: "requestedSignature", predicateOnUpdate: "signedDocument", predicateOnDelete: "requestedSignature" },
  { entityTable: "custom_properties", owlType: "CustomProperty", predicateOnCreate: "hasCustomProperty", predicateOnUpdate: "hasCustomProperty", predicateOnDelete: "hasCustomProperty" },
  { entityTable: "property_values", owlType: "PropertyValue", predicateOnCreate: "hasPropertyValue", predicateOnUpdate: "hasPropertyValue", predicateOnDelete: "hasPropertyValue" },
  { entityTable: "property_groups", owlType: "PropertyGroup", predicateOnCreate: "hasPropertyGroup", predicateOnUpdate: "hasPropertyGroup", predicateOnDelete: "hasPropertyGroup" },
  { entityTable: "templates", owlType: "Template", predicateOnCreate: "hasTemplate", predicateOnUpdate: "hasTemplate", predicateOnDelete: "hasTemplate" },
  { entityTable: "template_versions", owlType: "TemplateVersion", predicateOnCreate: "hasTemplateVersion", predicateOnUpdate: "hasTemplateVersion", predicateOnDelete: "hasTemplateVersion" },
  { entityTable: "template_usage", owlType: "TemplateUsageRecord", predicateOnCreate: "usedTemplate", predicateOnUpdate: "usedTemplate", predicateOnDelete: "usedTemplate" },
  { entityTable: "playbooks", owlType: "Playbook", predicateOnCreate: "hasPlaybook", predicateOnUpdate: "hasPlaybook", predicateOnDelete: "hasPlaybook" },
  { entityTable: "playbook_steps", owlType: "PlaybookStep", predicateOnCreate: "hasPlaybookStep", predicateOnUpdate: "hasPlaybookStep", predicateOnDelete: "hasPlaybookStep" },
  { entityTable: "playbook_enrollments", owlType: "PlaybookEnrollment", predicateOnCreate: "enrolledInPlaybook", predicateOnUpdate: "enrolledInPlaybook", predicateOnDelete: "unenrolledFromPlaybook" },
  { entityTable: "playbook_step_completions", owlType: "PlaybookStepCompletion", predicateOnCreate: "completedPlaybookStep", predicateOnUpdate: "completedPlaybookStep", predicateOnDelete: "completedPlaybookStep" },
  { entityTable: "sequences", owlType: "SequenceRecord", predicateOnCreate: "hasSequence", predicateOnUpdate: "hasSequence", predicateOnDelete: "hasSequence" },
  { entityTable: "sequence_steps", owlType: "SequenceStepRecord", predicateOnCreate: "hasSequenceStepRecord", predicateOnUpdate: "hasSequenceStepRecord", predicateOnDelete: "hasSequenceStepRecord" },
  { entityTable: "sequence_enrollments", owlType: "SequenceEnrollment", predicateOnCreate: "enrolledInSequenceRecord", predicateOnUpdate: "enrolledInSequenceRecord", predicateOnDelete: "enrolledInSequenceRecord" },
  { entityTable: "dedup_reviews", owlType: "DedupReview", predicateOnCreate: "hasDedupReview", predicateOnUpdate: "hasDedupReview", predicateOnDelete: "hasDedupReview" },
  { entityTable: "lead_activities", owlType: "LeadActivity", predicateOnCreate: "hasLeadActivity", predicateOnUpdate: "hasLeadActivity", predicateOnDelete: "hasLeadActivity" },
  { entityTable: "lead_scores", owlType: "LeadScoreRecord", predicateOnCreate: "hasLeadScore", predicateOnUpdate: "scoredLead", predicateOnDelete: "hasLeadScore" },
  { entityTable: "enrichment_jobs", owlType: "EnrichmentJob", predicateOnCreate: "hasEnrichmentJob", predicateOnUpdate: "enrichedEntity", predicateOnDelete: "hasEnrichmentJob" },
  { entityTable: "integration_logs", owlType: "IntegrationLog", predicateOnCreate: "hasIntegrationLog", predicateOnUpdate: "hasIntegrationLog", predicateOnDelete: "hasIntegrationLog" },
  { entityTable: "email_accounts", owlType: "EmailAccount", predicateOnCreate: "connectedEmail", predicateOnUpdate: "hasEmailAccount", predicateOnDelete: "disconnectedEmail" },
  { entityTable: "calendar_connections", owlType: "CalendarConnection", predicateOnCreate: "connectedCalendar", predicateOnUpdate: "hasCalendarConnection", predicateOnDelete: "disconnectedCalendar" },
  { entityTable: "snippets", owlType: "SnippetRecord", predicateOnCreate: "hasSnippet", predicateOnUpdate: "hasSnippet", predicateOnDelete: "hasSnippet" },
  { entityTable: "meeting_scheduler_links", owlType: "MeetingSchedulerLink", predicateOnCreate: "hasMeetingSchedulerLink", predicateOnUpdate: "hasMeetingSchedulerLink", predicateOnDelete: "hasMeetingSchedulerLink" },
  { entityTable: "meeting_bookings", owlType: "MeetingBooking", predicateOnCreate: "bookedMeetingSlot", predicateOnUpdate: "hasMeetingBooking", predicateOnDelete: "hasMeetingBooking" },
  { entityTable: "products", owlType: "ProductRecord", predicateOnCreate: "hasProductRecord", predicateOnUpdate: "hasProductRecord", predicateOnDelete: "hasProductRecord" },
  { entityTable: "deal_products", owlType: "DealProduct", predicateOnCreate: "addedLineItem", predicateOnUpdate: "updatedLineItem", predicateOnDelete: "removedLineItem" },
  { entityTable: "saved_filters", owlType: "SavedFilter", predicateOnCreate: "hasSavedFilter", predicateOnUpdate: "hasSavedFilter", predicateOnDelete: "hasSavedFilter" },
  { entityTable: "teams", owlType: "Team", predicateOnCreate: "hasTeam", predicateOnUpdate: "hasTeam", predicateOnDelete: "hasTeam" },
  { entityTable: "team_members", owlType: "TeamMember", predicateOnCreate: "addedTeamMember", predicateOnUpdate: "hasTeamMember", predicateOnDelete: "removedTeamMember" },
  { entityTable: "activity_types", owlType: "ActivityType", predicateOnCreate: "createdActivityType", predicateOnUpdate: "hasActivityTypeRecord", predicateOnDelete: "hasActivityTypeRecord" },
  { entityTable: "notes", owlType: "NoteRecord", predicateOnCreate: "hasNote", predicateOnUpdate: "hasNote", predicateOnDelete: "hasNote" },
  { entityTable: "automation_history", owlType: "AutomationHistoryRecord", predicateOnCreate: "automationTriggered", predicateOnUpdate: "hasAutomationHistory", predicateOnDelete: "hasAutomationHistory" },
  { entityTable: "customer_journeys", owlType: "CustomerJourneyRecord", predicateOnCreate: "hasCustomerJourney", predicateOnUpdate: "hasCustomerJourney", predicateOnDelete: "hasCustomerJourney" },
  { entityTable: "journey_steps", owlType: "JourneyStepRecord", predicateOnCreate: "hasJourneyStepRecord", predicateOnUpdate: "hasJourneyStepRecord", predicateOnDelete: "hasJourneyStepRecord" },
  { entityTable: "journey_enrollments", owlType: "JourneyEnrollment", predicateOnCreate: "hasJourneyEnrollment", predicateOnUpdate: "hasJourneyEnrollment", predicateOnDelete: "hasJourneyEnrollment" },
  { entityTable: "audience_segments", owlType: "AudienceSegment", predicateOnCreate: "hasAudienceSegment", predicateOnUpdate: "hasAudienceSegment", predicateOnDelete: "hasAudienceSegment" },
  { entityTable: "signup_forms", owlType: "SignupFormRecord", predicateOnCreate: "hasSignupFormRecord", predicateOnUpdate: "hasSignupFormRecord", predicateOnDelete: "hasSignupFormRecord" },
  { entityTable: "landing_pages", owlType: "LandingPageRecord", predicateOnCreate: "hasLandingPageRecord", predicateOnUpdate: "hasLandingPageRecord", predicateOnDelete: "hasLandingPageRecord" },
  { entityTable: "payment_links", owlType: "PaymentLink", predicateOnCreate: "hasPaymentLink", predicateOnUpdate: "hasPaymentLink", predicateOnDelete: "hasPaymentLink" },
  { entityTable: "association_labels", owlType: "AssociationLabel", predicateOnCreate: "hasAssociationLabel", predicateOnUpdate: "labeledAssociation", predicateOnDelete: "removedAssociationLabel" },
  { entityTable: "record_followers", owlType: "RecordFollower", predicateOnCreate: "followsRecord", predicateOnUpdate: "followsRecord", predicateOnDelete: "unfollowedRecord" },
  { entityTable: "subscription_preferences", owlType: "SubscriptionPreference", predicateOnCreate: "hasSubscriptionPreference", predicateOnUpdate: "updatedSubscriptionPreference", predicateOnDelete: "hasSubscriptionPreference" },
  { entityTable: "marketing_status", owlType: "MarketingStatusRecord", predicateOnCreate: "hasMarketingStatus", predicateOnUpdate: "updatedMarketingStatus", predicateOnDelete: "hasMarketingStatus" },
  { entityTable: "import_jobs", owlType: "ImportJob", predicateOnCreate: "startedImportJob", predicateOnUpdate: "updatedImportJob", predicateOnDelete: "hasImportJob" },
  { entityTable: "email_send_log", owlType: "EmailSendRecord", predicateOnCreate: "sentEmail", predicateOnUpdate: "updatedEmailStatus", predicateOnDelete: "hasEmailSendRecord" },
  { entityTable: "deliverability_metrics", owlType: "DeliverabilityMetric", predicateOnCreate: "recordedDeliverability", predicateOnUpdate: "updatedDeliverability", predicateOnDelete: "hasDeliverabilityMetric" },
  { entityTable: "lifecycle_state", owlType: "LifecycleTransition", predicateOnCreate: "transitionedLifecycle", predicateOnUpdate: "updatedLifecycleState", predicateOnDelete: "hasLifecycleState" },
  { entityTable: "enrichment_queue", owlType: "EnrichmentJob", predicateOnCreate: "queuedEnrichment", predicateOnUpdate: "updatedEnrichmentJob", predicateOnDelete: "hasEnrichmentJob" },
  { entityTable: "personalization_cache", owlType: "PersonalizationCacheEntry", predicateOnCreate: "cachedPersonalization", predicateOnUpdate: "refreshedCache", predicateOnDelete: "invalidatedCache" },
  { entityTable: "validation_results", owlType: "EmailValidation", predicateOnCreate: "validatedEmail", predicateOnUpdate: "updatedValidation", predicateOnDelete: "hasValidationResult" },
  { entityTable: "suppression_lists", owlType: "SuppressionEntry", predicateOnCreate: "suppressedEmail", predicateOnUpdate: "updatedSuppression", predicateOnDelete: "removedSuppression" },
  { entityTable: "bounce_history", owlType: "BounceEvent", predicateOnCreate: "recordedBounce", predicateOnUpdate: "updatedBounce", predicateOnDelete: "hasBounceRecord" },
  { entityTable: "workflow_execution_logs", owlType: "WorkflowExecution", predicateOnCreate: "executedWorkflow", predicateOnUpdate: "updatedWorkflowExecution", predicateOnDelete: "hasWorkflowExecution" },
];

export const importJobs = pgTable("import_jobs", {
  id: serial("id").primaryKey(),
  fileName: text("file_name").notNull(),
  entityType: text("entity_type").notNull(),
  status: text("status").notNull().default("pending"),
  totalRows: integer("total_rows").default(0),
  processedRows: integer("processed_rows").default(0),
  createdCount: integer("created_count").default(0),
  updatedCount: integer("updated_count").default(0),
  skippedCount: integer("skipped_count").default(0),
  errorCount: integer("error_count").default(0),
  errors: jsonb("errors"),
  columnMapping: jsonb("column_mapping"),
  duplicateHandling: text("duplicate_handling").default("update"),
  userId: text("user_id"),
  workspaceId: integer("workspace_id"),
  graphNodeIri: text("graph_node_iri"),
  confidenceScore: real("confidence_score").default(1.0),
  sourceSystem: text("source_system").default("csv-import"),
  createdAt: timestamp("created_at").defaultNow(),
  completedAt: timestamp("completed_at"),
});

export const insertImportJobSchema = createInsertSchema(importJobs).omit({ id: true, createdAt: true });
export type InsertImportJob = z.infer<typeof insertImportJobSchema>;
export type ImportJob = typeof importJobs.$inferSelect;

// =========================
// Email Send Log (US-001)
// =========================
export const emailSendLog = pgTable("email_send_log", {
  id: serial("id").primaryKey(),
  messageId: text("message_id").notNull(),
  workspaceId: integer("workspace_id"),
  contactId: integer("contact_id"),
  campaignId: integer("campaign_id"),
  templateId: integer("template_id"),
  recipientEmail: text("recipient_email").notNull(),
  senderEmail: text("sender_email"),
  subject: text("subject"),
  status: text("status").notNull().default("sent"),
  providerResponse: jsonb("provider_response"),
  sentAt: timestamp("sent_at").defaultNow(),
  deliveredAt: timestamp("delivered_at"),
  openedAt: timestamp("opened_at"),
  clickedAt: timestamp("clicked_at"),
  bouncedAt: timestamp("bounced_at"),
  complainedAt: timestamp("complained_at"),
  bounceType: text("bounce_type"),
  bounceReason: text("bounce_reason"),
  graphNodeIri: text("graph_node_iri"),
  confidenceScore: real("confidence_score").default(1.0),
  sourceSystem: text("source_system").default("email-delivery"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (t) => ({
  messageIdIdx: index("email_send_log_message_id_idx").on(t.messageId),
  contactIdx: index("email_send_log_contact_id_idx").on(t.contactId),
  statusIdx: index("email_send_log_status_idx").on(t.status),
}));

export const insertEmailSendLogSchema = createInsertSchema(emailSendLog).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertEmailSendLog = z.infer<typeof insertEmailSendLogSchema>;
export type EmailSendLog = typeof emailSendLog.$inferSelect;

// =========================
// Deliverability Metrics (US-001)
// =========================
export const deliverabilityMetrics = pgTable("deliverability_metrics", {
  id: serial("id").primaryKey(),
  workspaceId: integer("workspace_id"),
  domain: text("domain").notNull(),
  provider: text("provider"),
  period: text("period").notNull().default("daily"),
  periodDate: timestamp("period_date").notNull().defaultNow(),
  totalSent: integer("total_sent").default(0),
  totalDelivered: integer("total_delivered").default(0),
  totalBounced: integer("total_bounced").default(0),
  totalOpened: integer("total_opened").default(0),
  totalClicked: integer("total_clicked").default(0),
  totalComplaints: integer("total_complaints").default(0),
  totalUnsubscribed: integer("total_unsubscribed").default(0),
  bounceRate: real("bounce_rate").default(0),
  openRate: real("open_rate").default(0),
  clickRate: real("click_rate").default(0),
  complaintRate: real("complaint_rate").default(0),
  inboxPlacement: real("inbox_placement"),
  graphNodeIri: text("graph_node_iri"),
  confidenceScore: real("confidence_score").default(1.0),
  sourceSystem: text("source_system").default("email-delivery"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (t) => ({
  domainIdx: index("deliverability_metrics_domain_idx").on(t.domain),
  periodIdx: index("deliverability_metrics_period_date_idx").on(t.periodDate),
}));

export const insertDeliverabilityMetricsSchema = createInsertSchema(deliverabilityMetrics).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertDeliverabilityMetrics = z.infer<typeof insertDeliverabilityMetricsSchema>;
export type DeliverabilityMetrics = typeof deliverabilityMetrics.$inferSelect;

// =========================
// Lifecycle State (US-002)
// =========================
export const lifecycleState = pgTable("lifecycle_state", {
  id: serial("id").primaryKey(),
  workspaceId: integer("workspace_id"),
  contactId: integer("contact_id"),
  companyId: integer("company_id"),
  dealId: integer("deal_id"),
  currentStage: text("current_stage").notNull(),
  previousStage: text("previous_stage"),
  channel: text("channel"),
  referralSource: text("referral_source"),
  referralType: text("referral_type"),
  referralPartner: text("referral_partner"),
  transitionReason: text("transition_reason"),
  dwellTimeDays: integer("dwell_time_days"),
  transitionedAt: timestamp("transitioned_at").defaultNow(),
  transitionedBy: text("transitioned_by"),
  metadata: jsonb("metadata"),
  graphNodeIri: text("graph_node_iri"),
  confidenceScore: real("confidence_score").default(1.0),
  sourceSystem: text("source_system").default("manual"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (t) => ({
  contactIdx: index("lifecycle_state_contact_id_idx").on(t.contactId),
  stageIdx: index("lifecycle_state_current_stage_idx").on(t.currentStage),
}));

export const insertLifecycleStateSchema = createInsertSchema(lifecycleState).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertLifecycleState = z.infer<typeof insertLifecycleStateSchema>;
export type LifecycleState = typeof lifecycleState.$inferSelect;

// =========================
// Enrichment Queue (US-003)
// =========================
export const enrichmentQueue = pgTable("enrichment_queue", {
  id: serial("id").primaryKey(),
  workspaceId: integer("workspace_id"),
  entityType: text("entity_type").notNull(),
  entityId: text("entity_id").notNull(),
  jobType: text("job_type").notNull().default("embedding_refresh"),
  status: text("status").notNull().default("pending"),
  priority: integer("priority").default(5),
  triggerField: text("trigger_field"),
  triggerValue: text("trigger_value"),
  processedAt: timestamp("processed_at"),
  errorMessage: text("error_message"),
  retryCount: integer("retry_count").default(0),
  debouncedUntil: timestamp("debounced_until"),
  graphNodeIri: text("graph_node_iri"),
  confidenceScore: real("confidence_score").default(1.0),
  sourceSystem: text("source_system").default("enrichment-engine"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (t) => ({
  entityIdx: index("enrichment_queue_entity_idx").on(t.entityType, t.entityId),
  statusIdx: index("enrichment_queue_status_idx").on(t.status),
}));

export const insertEnrichmentQueueSchema = createInsertSchema(enrichmentQueue).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertEnrichmentQueue = z.infer<typeof insertEnrichmentQueueSchema>;
export type EnrichmentQueue = typeof enrichmentQueue.$inferSelect;

// =========================
// Personalization Cache (US-003)
// =========================
export const personalizationCache = pgTable("personalization_cache", {
  id: serial("id").primaryKey(),
  workspaceId: integer("workspace_id"),
  contactId: integer("contact_id"),
  cacheKey: text("cache_key").notNull(),
  cacheValue: jsonb("cache_value"),
  embeddingsFresh: boolean("embeddings_fresh").default(true),
  lastRefreshedAt: timestamp("last_refreshed_at").defaultNow(),
  expiresAt: timestamp("expires_at"),
  graphNodeIri: text("graph_node_iri"),
  confidenceScore: real("confidence_score").default(1.0),
  sourceSystem: text("source_system").default("personalization-engine"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (t) => ({
  contactIdx: index("personalization_cache_contact_id_idx").on(t.contactId),
  cacheKeyIdx: index("personalization_cache_key_idx").on(t.cacheKey),
}));

export const insertPersonalizationCacheSchema = createInsertSchema(personalizationCache).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertPersonalizationCache = z.infer<typeof insertPersonalizationCacheSchema>;
export type PersonalizationCache = typeof personalizationCache.$inferSelect;

// =========================
// Validation Results (US-004)
// =========================
export const validationResults = pgTable("validation_results", {
  id: serial("id").primaryKey(),
  workspaceId: integer("workspace_id"),
  contactId: integer("contact_id"),
  email: text("email").notNull(),
  validationStatus: text("validation_status").notNull().default("unknown"),
  isDisposable: boolean("is_disposable").default(false),
  isRoleBased: boolean("is_role_based").default(false),
  isCatchAll: boolean("is_catch_all").default(false),
  mxFound: boolean("mx_found"),
  smtpValid: boolean("smtp_valid"),
  validationProvider: text("validation_provider"),
  rawResponse: jsonb("raw_response"),
  validatedAt: timestamp("validated_at").defaultNow(),
  graphNodeIri: text("graph_node_iri"),
  confidenceScore: real("confidence_score").default(1.0),
  sourceSystem: text("source_system").default("email-validation"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (t) => ({
  contactIdx: index("validation_results_contact_id_idx").on(t.contactId),
  emailIdx: index("validation_results_email_idx").on(t.email),
  statusIdx: index("validation_results_status_idx").on(t.validationStatus),
}));

export const insertValidationResultsSchema = createInsertSchema(validationResults).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertValidationResults = z.infer<typeof insertValidationResultsSchema>;
export type ValidationResults = typeof validationResults.$inferSelect;

// =========================
// Suppression Lists (US-004 / US-005)
// =========================
export const suppressionLists = pgTable("suppression_lists", {
  id: serial("id").primaryKey(),
  workspaceId: integer("workspace_id"),
  email: text("email").notNull(),
  reason: text("reason").notNull(),
  reasonDetail: text("reason_detail"),
  contactId: integer("contact_id"),
  source: text("source").default("manual"),
  suppressedAt: timestamp("suppressed_at").defaultNow(),
  suppressedBy: text("suppressed_by"),
  removedAt: timestamp("removed_at"),
  removedBy: text("removed_by"),
  isActive: boolean("is_active").default(true),
  graphNodeIri: text("graph_node_iri"),
  confidenceScore: real("confidence_score").default(1.0),
  sourceSystem: text("source_system").default("suppression-engine"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (t) => ({
  emailIdx: index("suppression_lists_email_idx").on(t.email),
  activeIdx: index("suppression_lists_active_idx").on(t.isActive),
}));

export const insertSuppressionListsSchema = createInsertSchema(suppressionLists).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertSuppressionLists = z.infer<typeof insertSuppressionListsSchema>;
export type SuppressionLists = typeof suppressionLists.$inferSelect;

// =========================
// Bounce History (US-005)
// =========================
export const bounceHistory = pgTable("bounce_history", {
  id: serial("id").primaryKey(),
  workspaceId: integer("workspace_id"),
  contactId: integer("contact_id"),
  email: text("email").notNull(),
  bounceType: text("bounce_type").notNull(),
  bounceCategory: text("bounce_category"),
  errorCode: text("error_code"),
  errorMessage: text("error_message"),
  provider: text("provider"),
  messageId: text("message_id"),
  campaignId: integer("campaign_id"),
  bouncedAt: timestamp("bounced_at").defaultNow(),
  graphNodeIri: text("graph_node_iri"),
  confidenceScore: real("confidence_score").default(1.0),
  sourceSystem: text("source_system").default("email-delivery"),
  createdAt: timestamp("created_at").defaultNow(),
}, (t) => ({
  contactIdx: index("bounce_history_contact_id_idx").on(t.contactId),
  emailIdx: index("bounce_history_email_idx").on(t.email),
  typeIdx: index("bounce_history_type_idx").on(t.bounceType),
}));

export const insertBounceHistorySchema = createInsertSchema(bounceHistory).omit({ id: true, createdAt: true });
export type InsertBounceHistory = z.infer<typeof insertBounceHistorySchema>;
export type BounceHistory = typeof bounceHistory.$inferSelect;

// =========================
// Workflow Execution Logs (shared across US-001..005)
// =========================
export const workflowExecutionLogs = pgTable("workflow_execution_logs", {
  id: serial("id").primaryKey(),
  workspaceId: integer("workspace_id"),
  workflowId: integer("workflow_id"),
  workflowName: text("workflow_name").notNull(),
  triggerType: text("trigger_type").notNull().default("manual"),
  triggerEntityType: text("trigger_entity_type"),
  triggerEntityId: text("trigger_entity_id"),
  status: text("status").notNull().default("started"),
  stepsCompleted: integer("steps_completed").default(0),
  totalSteps: integer("total_steps"),
  inputData: jsonb("input_data"),
  outputData: jsonb("output_data"),
  errorMessage: text("error_message"),
  startedAt: timestamp("started_at").defaultNow(),
  completedAt: timestamp("completed_at"),
  durationMs: integer("duration_ms"),
  graphNodeIri: text("graph_node_iri"),
  confidenceScore: real("confidence_score").default(1.0),
  sourceSystem: text("source_system").default("workflow-engine"),
  createdAt: timestamp("created_at").defaultNow(),
}, (t) => ({
  workflowIdx: index("workflow_exec_logs_workflow_id_idx").on(t.workflowId),
  statusIdx: index("workflow_exec_logs_status_idx").on(t.status),
  triggerIdx: index("workflow_exec_logs_trigger_idx").on(t.triggerEntityType, t.triggerEntityId),
}));

export const insertWorkflowExecutionLogSchema = createInsertSchema(workflowExecutionLogs).omit({ id: true, createdAt: true });
export type InsertWorkflowExecutionLog = z.infer<typeof insertWorkflowExecutionLogSchema>;
export type WorkflowExecutionLog = typeof workflowExecutionLogs.$inferSelect;

// =========================
// Conflict Detection (US-006)
// =========================
export const conflictDetection = pgTable("conflict_detection", {
  id: serial("id").primaryKey(),
  workspaceId: integer("workspace_id"),
  entityType: text("entity_type").notNull(),
  entityId: text("entity_id").notNull(),
  externalSystem: text("external_system").notNull(),
  conflictType: text("conflict_type").notNull(),
  crmValue: jsonb("crm_value"),
  externalValue: jsonb("external_value"),
  resolutionStrategy: text("resolution_strategy"),
  resolvedAt: timestamp("resolved_at"),
  resolvedBy: text("resolved_by"),
  status: text("status").notNull().default("pending"),
  graphNodeIri: text("graph_node_iri"),
  confidenceScore: real("confidence_score").default(1.0),
  sourceSystem: text("source_system").default("sync-engine"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (t) => ({
  statusIdx: index("conflict_detection_status_idx").on(t.status),
  entityIdx: index("conflict_detection_entity_idx").on(t.entityType, t.entityId),
  workspaceIdx: index("conflict_detection_workspace_idx").on(t.workspaceId),
}));

export const insertConflictDetectionSchema = createInsertSchema(conflictDetection).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertConflictDetection = z.infer<typeof insertConflictDetectionSchema>;
export type ConflictDetection = typeof conflictDetection.$inferSelect;

// =========================
// Enrichment Confidence (US-007, US-009)
// =========================
export const enrichmentConfidence = pgTable("enrichment_confidence", {
  id: serial("id").primaryKey(),
  workspaceId: integer("workspace_id"),
  contactId: integer("contact_id"),
  companyId: integer("company_id"),
  fieldName: text("field_name").notNull(),
  fieldValue: text("field_value"),
  confidenceScore: real("confidence_score").default(0.5),
  enrichmentSource: text("enrichment_source").notNull(),
  enrichedAt: timestamp("enriched_at").defaultNow(),
  isHighConfidence: boolean("is_high_confidence").default(false),
  graphNodeIri: text("graph_node_iri"),
  sourceSystem: text("source_system").default("enrichment-api"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (t) => ({
  contactIdx: index("enrichment_confidence_contact_idx").on(t.contactId),
  companyIdx: index("enrichment_confidence_company_idx").on(t.companyId),
  fieldIdx: index("enrichment_confidence_field_idx").on(t.fieldName),
  workspaceIdx: index("enrichment_confidence_workspace_idx").on(t.workspaceId),
}));

export const insertEnrichmentConfidenceSchema = createInsertSchema(enrichmentConfidence).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertEnrichmentConfidence = z.infer<typeof insertEnrichmentConfidenceSchema>;
export type EnrichmentConfidence = typeof enrichmentConfidence.$inferSelect;

// =========================
// Data Quality Scores (US-009)
// =========================
export const dataQualityScores = pgTable("data_quality_scores", {
  id: serial("id").primaryKey(),
  workspaceId: integer("workspace_id"),
  entityType: text("entity_type").notNull(),
  entityId: integer("entity_id").notNull(),
  overallScore: real("overall_score").default(0),
  completenessScore: real("completeness_score").default(0),
  freshnessScore: real("freshness_score").default(0),
  accuracyScore: real("accuracy_score").default(0),
  fieldScores: jsonb("field_scores"),
  lastEvaluatedAt: timestamp("last_evaluated_at").defaultNow(),
  graphNodeIri: text("graph_node_iri"),
  confidenceScore: real("confidence_score").default(1.0),
  sourceSystem: text("source_system").default("data-quality"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (t) => ({
  entityIdx: index("data_quality_scores_entity_idx").on(t.entityType, t.entityId),
  workspaceIdx: index("data_quality_scores_workspace_idx").on(t.workspaceId),
  overallIdx: index("data_quality_scores_overall_idx").on(t.overallScore),
}));

export const insertDataQualityScoresSchema = createInsertSchema(dataQualityScores).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertDataQualityScores = z.infer<typeof insertDataQualityScoresSchema>;
export type DataQualityScores = typeof dataQualityScores.$inferSelect;

// =========================
// ISP Sending Config (US-010)
// =========================
export const ispSendingConfig = pgTable("isp_sending_config", {
  id: serial("id").primaryKey(),
  workspaceId: integer("workspace_id"),
  provider: text("provider").notNull(),
  dailyLimit: integer("daily_limit").default(500),
  hourlyLimit: integer("hourly_limit").default(100),
  warmupEnabled: boolean("warmup_enabled").default(false),
  warmupDays: integer("warmup_days").default(14),
  warmupIncrementPercent: integer("warmup_increment_percent").default(20),
  throttleDelayMs: integer("throttle_delay_ms").default(0),
  isActive: boolean("is_active").default(true),
  graphNodeIri: text("graph_node_iri"),
  confidenceScore: real("confidence_score").default(1.0),
  sourceSystem: text("source_system").default("isp-config"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (t) => ({
  providerIdx: index("isp_sending_config_provider_idx").on(t.provider),
  workspaceIdx: index("isp_sending_config_workspace_idx").on(t.workspaceId),
}));

export const insertIspSendingConfigSchema = createInsertSchema(ispSendingConfig).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertIspSendingConfig = z.infer<typeof insertIspSendingConfigSchema>;
export type IspSendingConfig = typeof ispSendingConfig.$inferSelect;
