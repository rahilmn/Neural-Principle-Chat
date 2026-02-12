import { eq, ilike, or, desc, and, isNull } from "drizzle-orm";
import { db } from "./db";
import {
  conversations,
  messages,
  ontologyDocuments,
  graphNodes,
  graphEdges,
  companies,
  contacts,
  deals,
  campaigns,
  engagementEvents,
  statements,
  contradictionLogs,
  stateTransitionRules,
  stateLogs,
  decayProfiles,
  rssArticles,
  rssFeeds,
  type Conversation,
  type Message,
  type OntologyDocument,
  type GraphNode,
  type GraphEdge,
  type Company,
  type Contact,
  type Deal,
  type Campaign,
  type EngagementEvent,
  type Statement,
  type ContradictionLog,
  type StateTransitionRule,
  type StateLog,
  type DecayProfile,
  type RssArticle,
  type CreateConversationRequest,
  type CreateMessageRequest,
  type CreateOntologyDocumentRequest,
  type CreateGraphNodeRequest,
  type CreateGraphEdgeRequest,
  type UpdateGraphNodeRequest,
  type CreateCompanyRequest,
  type CreateContactRequest,
  type CreateDealRequest,
  type CreateCampaignRequest,
  type CreateEngagementEventRequest,
  type CreateStatementRequest,
  type CreateContradictionLogRequest,
  type CreateStateTransitionRuleRequest,
  type CreateStateLogRequest,
  type CreateDecayProfileRequest,
  type CreateRssArticleRequest,
  type RssFeed,
  type CreateRssFeedRequest,
} from "@shared/schema";

export interface IStorage {
  listConversations(): Promise<Conversation[]>;
  getConversation(id: number): Promise<Conversation | undefined>;
  createConversation(input: CreateConversationRequest): Promise<Conversation>;
  deleteConversation(id: number): Promise<void>;

  listMessages(conversationId: number): Promise<Message[]>;
  createMessage(input: CreateMessageRequest): Promise<Message>;

  getOntology(): Promise<OntologyDocument | undefined>;
  upsertOntology(input: CreateOntologyDocumentRequest): Promise<OntologyDocument>;

  getGraphSnapshot(): Promise<{ nodes: GraphNode[]; edges: GraphEdge[] }>;
  listNodes(filter?: { type?: string; q?: string }): Promise<GraphNode[]>;
  createNode(input: CreateGraphNodeRequest): Promise<GraphNode>;
  updateNode(id: number, updates: UpdateGraphNodeRequest): Promise<GraphNode>;
  deleteNode(id: number): Promise<void>;

  listEdges(filter?: { from?: string; to?: string; predicate?: string }): Promise<GraphEdge[]>;
  createEdge(input: CreateGraphEdgeRequest): Promise<GraphEdge>;
  deleteEdge(id: number): Promise<void>;

  listCompanies(): Promise<Company[]>;
  getCompany(id: number): Promise<Company | undefined>;
  getCompanyByName(name: string): Promise<Company | undefined>;
  createCompany(input: CreateCompanyRequest): Promise<Company>;
  updateCompany(id: number, updates: Partial<CreateCompanyRequest>): Promise<Company>;
  deleteCompany(id: number): Promise<void>;

  listContacts(companyId?: number): Promise<Contact[]>;
  getContact(id: number): Promise<Contact | undefined>;
  createContact(input: CreateContactRequest): Promise<Contact>;
  updateContact(id: number, updates: Partial<CreateContactRequest>): Promise<Contact>;
  deleteContact(id: number): Promise<void>;

  listDeals(companyId?: number): Promise<Deal[]>;
  getDeal(id: number): Promise<Deal | undefined>;
  createDeal(input: CreateDealRequest): Promise<Deal>;
  updateDeal(id: number, updates: Partial<CreateDealRequest>): Promise<Deal>;
  deleteDeal(id: number): Promise<void>;

  listCampaigns(): Promise<Campaign[]>;
  getCampaign(id: number): Promise<Campaign | undefined>;
  createCampaign(input: CreateCampaignRequest): Promise<Campaign>;
  updateCampaign(id: number, updates: Partial<CreateCampaignRequest>): Promise<Campaign>;
  deleteCampaign(id: number): Promise<void>;

  listEngagementEvents(contactId?: number): Promise<EngagementEvent[]>;
  createEngagementEvent(input: CreateEngagementEventRequest): Promise<EngagementEvent>;

  listStatements(entityId: string, entityType: string): Promise<Statement[]>;
  getStatement(id: number): Promise<Statement | undefined>;
  createStatement(input: CreateStatementRequest): Promise<Statement>;
  updateStatement(id: number, updates: Partial<CreateStatementRequest>): Promise<Statement>;
  listActiveStatementsForProperty(entityId: string, propertyName: string): Promise<Statement[]>;

  listContradictionLogs(entityId?: string): Promise<ContradictionLog[]>;
  createContradictionLog(input: CreateContradictionLogRequest): Promise<ContradictionLog>;
  updateContradictionLog(id: number, updates: Partial<CreateContradictionLogRequest>): Promise<ContradictionLog>;

  listStateTransitionRules(domainModule?: string): Promise<StateTransitionRule[]>;
  createStateTransitionRule(input: CreateStateTransitionRuleRequest): Promise<StateTransitionRule>;

  listStateLogs(entityId: string): Promise<StateLog[]>;
  getCurrentFluent(entityId: string): Promise<StateLog | undefined>;
  createStateLog(input: CreateStateLogRequest): Promise<StateLog>;
  updateStateLog(id: number, updates: Partial<CreateStateLogRequest>): Promise<StateLog>;

  listDecayProfiles(): Promise<DecayProfile[]>;
  createDecayProfile(input: CreateDecayProfileRequest): Promise<DecayProfile>;

  listRssArticles(filter?: { status?: string; topic?: string }): Promise<RssArticle[]>;
  getRssArticleByGuid(guid: string): Promise<RssArticle | undefined>;
  getRssArticleByLinkHash(linkHash: string): Promise<RssArticle | undefined>;
  createRssArticle(input: CreateRssArticleRequest): Promise<RssArticle>;
  updateRssArticleStatus(id: number, status: string, embedConversationId?: number): Promise<RssArticle>;

  listRssFeeds(): Promise<RssFeed[]>;
  getRssFeed(id: number): Promise<RssFeed | undefined>;
  createRssFeed(input: CreateRssFeedRequest): Promise<RssFeed>;
  updateRssFeed(id: number, updates: Partial<CreateRssFeedRequest & { lastFetchedAt: Date }>): Promise<RssFeed>;
  deleteRssFeed(id: number): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async listConversations(): Promise<Conversation[]> {
    return await db.select().from(conversations).orderBy(conversations.createdAt);
  }

  async getConversation(id: number): Promise<Conversation | undefined> {
    const [row] = await db.select().from(conversations).where(eq(conversations.id, id));
    return row;
  }

  async createConversation(input: CreateConversationRequest): Promise<Conversation> {
    const [row] = await db.insert(conversations).values(input).returning();
    return row;
  }

  async deleteConversation(id: number): Promise<void> {
    await db.delete(conversations).where(eq(conversations.id, id));
  }

  async listMessages(conversationId: number): Promise<Message[]> {
    return await db.select().from(messages).where(eq(messages.conversationId, conversationId)).orderBy(messages.createdAt);
  }

  async createMessage(input: CreateMessageRequest): Promise<Message> {
    const [row] = await db.insert(messages).values(input).returning();
    return row;
  }

  async getOntology(): Promise<OntologyDocument | undefined> {
    const [row] = await db.select().from(ontologyDocuments).orderBy(ontologyDocuments.createdAt);
    return row;
  }

  async upsertOntology(input: CreateOntologyDocumentRequest): Promise<OntologyDocument> {
    const existing = await this.getOntology();
    if (existing) {
      const [row] = await db.update(ontologyDocuments).set({ title: input.title, sourceFilename: input.sourceFilename ?? null, rawText: input.rawText }).where(eq(ontologyDocuments.id, existing.id)).returning();
      return row;
    }
    const [row] = await db.insert(ontologyDocuments).values(input).returning();
    return row;
  }

  async getGraphSnapshot(): Promise<{ nodes: GraphNode[]; edges: GraphEdge[] }> {
    const [nodes, edges] = await Promise.all([db.select().from(graphNodes), db.select().from(graphEdges)]);
    return { nodes, edges };
  }

  async listNodes(filter?: { type?: string; q?: string }): Promise<GraphNode[]> {
    if (!filter?.type && !filter?.q) return await db.select().from(graphNodes);
    const conditions: any[] = [];
    if (filter?.type) conditions.push(eq(graphNodes.type, filter.type));
    if (filter?.q) {
      const q = `%${filter.q}%`;
      conditions.push(or(ilike(graphNodes.label, q), ilike(graphNodes.iri, q)));
    }
    const where = conditions.length === 1 ? conditions[0] : (or as any)(...conditions);
    return await db.select().from(graphNodes).where(where);
  }

  async createNode(input: CreateGraphNodeRequest): Promise<GraphNode> {
    const [row] = await db.insert(graphNodes).values(input).returning();
    return row;
  }

  async updateNode(id: number, updates: UpdateGraphNodeRequest): Promise<GraphNode> {
    const [row] = await db.update(graphNodes).set(updates).where(eq(graphNodes.id, id)).returning();
    return row;
  }

  async deleteNode(id: number): Promise<void> {
    await db.delete(graphNodes).where(eq(graphNodes.id, id));
  }

  async listEdges(filter?: { from?: string; to?: string; predicate?: string }): Promise<GraphEdge[]> {
    if (!filter?.from && !filter?.to && !filter?.predicate) return await db.select().from(graphEdges);
    const conditions: any[] = [];
    if (filter?.from) conditions.push(eq(graphEdges.fromNodeIri, filter.from));
    if (filter?.to) conditions.push(eq(graphEdges.toNodeIri, filter.to));
    if (filter?.predicate) conditions.push(eq(graphEdges.predicate, filter.predicate));
    const where = conditions.length === 1 ? conditions[0] : (or as any)(...conditions);
    return await db.select().from(graphEdges).where(where);
  }

  async createEdge(input: CreateGraphEdgeRequest): Promise<GraphEdge> {
    const [row] = await db.insert(graphEdges).values(input).returning();
    return row;
  }

  async deleteEdge(id: number): Promise<void> {
    await db.delete(graphEdges).where(eq(graphEdges.id, id));
  }

  // === CRM: Companies ===
  async listCompanies(): Promise<Company[]> {
    return await db.select().from(companies).orderBy(desc(companies.createdAt));
  }

  async getCompany(id: number): Promise<Company | undefined> {
    const [row] = await db.select().from(companies).where(eq(companies.id, id));
    return row;
  }

  async getCompanyByName(name: string): Promise<Company | undefined> {
    const [row] = await db.select().from(companies).where(ilike(companies.name, name));
    return row;
  }

  async createCompany(input: CreateCompanyRequest): Promise<Company> {
    const [row] = await db.insert(companies).values(input).returning();
    return row;
  }

  async updateCompany(id: number, updates: Partial<CreateCompanyRequest>): Promise<Company> {
    const [row] = await db.update(companies).set({ ...updates, updatedAt: new Date() }).where(eq(companies.id, id)).returning();
    return row;
  }

  async deleteCompany(id: number): Promise<void> {
    await db.delete(companies).where(eq(companies.id, id));
  }

  // === CRM: Contacts ===
  async listContacts(companyId?: number): Promise<Contact[]> {
    if (companyId) return await db.select().from(contacts).where(eq(contacts.companyId, companyId)).orderBy(desc(contacts.createdAt));
    return await db.select().from(contacts).orderBy(desc(contacts.createdAt));
  }

  async getContact(id: number): Promise<Contact | undefined> {
    const [row] = await db.select().from(contacts).where(eq(contacts.id, id));
    return row;
  }

  async createContact(input: CreateContactRequest): Promise<Contact> {
    const [row] = await db.insert(contacts).values(input).returning();
    return row;
  }

  async updateContact(id: number, updates: Partial<CreateContactRequest>): Promise<Contact> {
    const [row] = await db.update(contacts).set({ ...updates, updatedAt: new Date() }).where(eq(contacts.id, id)).returning();
    return row;
  }

  async deleteContact(id: number): Promise<void> {
    await db.delete(contacts).where(eq(contacts.id, id));
  }

  // === CRM: Deals ===
  async listDeals(companyId?: number): Promise<Deal[]> {
    if (companyId) return await db.select().from(deals).where(eq(deals.companyId, companyId)).orderBy(desc(deals.createdAt));
    return await db.select().from(deals).orderBy(desc(deals.createdAt));
  }

  async getDeal(id: number): Promise<Deal | undefined> {
    const [row] = await db.select().from(deals).where(eq(deals.id, id));
    return row;
  }

  async createDeal(input: CreateDealRequest): Promise<Deal> {
    const [row] = await db.insert(deals).values(input).returning();
    return row;
  }

  async updateDeal(id: number, updates: Partial<CreateDealRequest>): Promise<Deal> {
    const [row] = await db.update(deals).set({ ...updates, updatedAt: new Date() }).where(eq(deals.id, id)).returning();
    return row;
  }

  async deleteDeal(id: number): Promise<void> {
    await db.delete(deals).where(eq(deals.id, id));
  }

  // === CRM: Campaigns ===
  async listCampaigns(): Promise<Campaign[]> {
    return await db.select().from(campaigns).orderBy(desc(campaigns.createdAt));
  }

  async getCampaign(id: number): Promise<Campaign | undefined> {
    const [row] = await db.select().from(campaigns).where(eq(campaigns.id, id));
    return row;
  }

  async createCampaign(input: CreateCampaignRequest): Promise<Campaign> {
    const [row] = await db.insert(campaigns).values(input).returning();
    return row;
  }

  async updateCampaign(id: number, updates: Partial<CreateCampaignRequest>): Promise<Campaign> {
    const [row] = await db.update(campaigns).set({ ...updates, updatedAt: new Date() }).where(eq(campaigns.id, id)).returning();
    return row;
  }

  async deleteCampaign(id: number): Promise<void> {
    await db.delete(campaigns).where(eq(campaigns.id, id));
  }

  // === CRM: Engagement Events ===
  async listEngagementEvents(contactId?: number): Promise<EngagementEvent[]> {
    if (contactId) return await db.select().from(engagementEvents).where(eq(engagementEvents.contactId, contactId)).orderBy(desc(engagementEvents.occurredAt));
    return await db.select().from(engagementEvents).orderBy(desc(engagementEvents.occurredAt));
  }

  async createEngagementEvent(input: CreateEngagementEventRequest): Promise<EngagementEvent> {
    const [row] = await db.insert(engagementEvents).values(input).returning();
    return row;
  }

  // === Statements ===
  async listStatements(entityId: string, entityType: string): Promise<Statement[]> {
    return await db.select().from(statements).where(eq(statements.entityId, entityId)).orderBy(desc(statements.createdAt));
  }

  async getStatement(id: number): Promise<Statement | undefined> {
    const [row] = await db.select().from(statements).where(eq(statements.id, id));
    return row;
  }

  async createStatement(input: CreateStatementRequest): Promise<Statement> {
    const [row] = await db.insert(statements).values(input).returning();
    return row;
  }

  async updateStatement(id: number, updates: Partial<CreateStatementRequest>): Promise<Statement> {
    const [row] = await db.update(statements).set(updates).where(eq(statements.id, id)).returning();
    return row;
  }

  async listActiveStatementsForProperty(entityId: string, propertyName: string): Promise<Statement[]> {
    return await db.select().from(statements).where(
      and(
        eq(statements.entityId, entityId),
        eq(statements.propertyName, propertyName),
        eq(statements.status, "active"),
        isNull(statements.validTo)
      )
    ).orderBy(desc(statements.createdAt));
  }

  // === Contradiction Logs ===
  async listContradictionLogs(entityId?: string): Promise<ContradictionLog[]> {
    if (entityId) return await db.select().from(contradictionLogs).where(eq(contradictionLogs.entityId, entityId)).orderBy(desc(contradictionLogs.detectedAt));
    return await db.select().from(contradictionLogs).orderBy(desc(contradictionLogs.detectedAt));
  }

  async createContradictionLog(input: CreateContradictionLogRequest): Promise<ContradictionLog> {
    const [row] = await db.insert(contradictionLogs).values(input).returning();
    return row;
  }

  async updateContradictionLog(id: number, updates: Partial<CreateContradictionLogRequest>): Promise<ContradictionLog> {
    const [row] = await db.update(contradictionLogs).set(updates).where(eq(contradictionLogs.id, id)).returning();
    return row;
  }

  // === State Transition Rules ===
  async listStateTransitionRules(domainModule?: string): Promise<StateTransitionRule[]> {
    if (domainModule) return await db.select().from(stateTransitionRules).where(eq(stateTransitionRules.domainModule, domainModule));
    return await db.select().from(stateTransitionRules);
  }

  async createStateTransitionRule(input: CreateStateTransitionRuleRequest): Promise<StateTransitionRule> {
    const [row] = await db.insert(stateTransitionRules).values(input).returning();
    return row;
  }

  // === State Logs ===
  async listStateLogs(entityId: string): Promise<StateLog[]> {
    return await db.select().from(stateLogs).where(eq(stateLogs.entityId, entityId)).orderBy(desc(stateLogs.initiatedAt));
  }

  async getCurrentFluent(entityId: string): Promise<StateLog | undefined> {
    const [row] = await db.select().from(stateLogs).where(
      and(
        eq(stateLogs.entityId, entityId),
        isNull(stateLogs.terminatedAt)
      )
    ).orderBy(desc(stateLogs.initiatedAt)).limit(1);
    return row;
  }

  async createStateLog(input: CreateStateLogRequest): Promise<StateLog> {
    const [row] = await db.insert(stateLogs).values(input).returning();
    return row;
  }

  async updateStateLog(id: number, updates: Partial<CreateStateLogRequest>): Promise<StateLog> {
    const [row] = await db.update(stateLogs).set(updates).where(eq(stateLogs.id, id)).returning();
    return row;
  }

  // === Decay Profiles ===
  async listDecayProfiles(): Promise<DecayProfile[]> {
    return await db.select().from(decayProfiles);
  }

  async createDecayProfile(input: CreateDecayProfileRequest): Promise<DecayProfile> {
    const [row] = await db.insert(decayProfiles).values(input).returning();
    return row;
  }

  // === RSS Articles ===
  async listRssArticles(filter?: { status?: string; topic?: string }): Promise<RssArticle[]> {
    const conditions = [];
    if (filter?.status) conditions.push(eq(rssArticles.status, filter.status));
    if (filter?.topic) conditions.push(eq(rssArticles.topic, filter.topic));
    if (conditions.length > 0) {
      return await db.select().from(rssArticles).where(and(...conditions)).orderBy(desc(rssArticles.createdAt));
    }
    return await db.select().from(rssArticles).orderBy(desc(rssArticles.createdAt));
  }

  async getRssArticleByGuid(guid: string): Promise<RssArticle | undefined> {
    const [row] = await db.select().from(rssArticles).where(eq(rssArticles.guid, guid)).limit(1);
    return row;
  }

  async getRssArticleByLinkHash(linkHash: string): Promise<RssArticle | undefined> {
    const [row] = await db.select().from(rssArticles).where(eq(rssArticles.linkHash, linkHash)).limit(1);
    return row;
  }

  async createRssArticle(input: CreateRssArticleRequest): Promise<RssArticle> {
    const [row] = await db.insert(rssArticles).values(input).returning();
    return row;
  }

  async updateRssArticleStatus(id: number, status: string, embedConversationId?: number): Promise<RssArticle> {
    const updates: Record<string, any> = { status };
    if (embedConversationId !== undefined) updates.embedConversationId = embedConversationId;
    const [row] = await db.update(rssArticles).set(updates).where(eq(rssArticles.id, id)).returning();
    return row;
  }

  async listRssFeeds(): Promise<RssFeed[]> {
    return await db.select().from(rssFeeds).orderBy(desc(rssFeeds.createdAt));
  }

  async getRssFeed(id: number): Promise<RssFeed | undefined> {
    const [row] = await db.select().from(rssFeeds).where(eq(rssFeeds.id, id));
    return row;
  }

  async createRssFeed(input: CreateRssFeedRequest): Promise<RssFeed> {
    const [row] = await db.insert(rssFeeds).values(input).returning();
    return row;
  }

  async updateRssFeed(id: number, updates: Partial<CreateRssFeedRequest & { lastFetchedAt: Date }>): Promise<RssFeed> {
    const [row] = await db.update(rssFeeds).set(updates).where(eq(rssFeeds.id, id)).returning();
    return row;
  }

  async deleteRssFeed(id: number): Promise<void> {
    await db.delete(rssFeeds).where(eq(rssFeeds.id, id));
  }
}

export const storage = new DatabaseStorage();
