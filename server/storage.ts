import { eq, ilike, or, desc, and, isNull, inArray, ne } from "drizzle-orm";
import { db } from "./db";
import {
  conversations, messages, ontologyDocuments, graphNodes, graphEdges,
  companies, contacts, deals, campaigns, engagementEvents,
  statements, contradictionLogs, stateTransitionRules, stateLogs, decayProfiles,
  rssArticles, rssFeeds,
  sysBrands, sysProducts, sysChannels, sysComplianceJurisdictions,
  sysLifecycleStages, sysDealStages, sysEventTypes, sysSourceSystems,
  activities, consentRecords, etlTokenMap,
  campaignSteps, campaignRecipients, segments, personas, pmfMatrix,
  pipelines, territories, emailDomains, contentAssets, contracts,
  customerHealth, renewals, supportTickets, attributionTouches, slaDefinitions,
  pricingModels, pmfVariants, valueClaims, qualificationSlabs, contentVariants,
  externalSignals, vectorStores, vectorEmbeddings,
  agentWorkflows, agentActions, agentTriggers,
  bookingLinks, eventsWebinars, eventsTradeShows, referralPrograms,
  impactMetrics, financialOutcomes, nonFinancialOutcomes,
  playbookStages, stageTransitions, feedbackSignals, refinementActions,
  customerMeetingNotes, customerRecordings, customerFeedbackCaptures,
  featureRequirements, backlogItems, productInsights,
  multimodalAssets, transcriptionRecords,
  authRoles, authPermissions, auditLog,
  quotes, quoteLineItems, pipelineStageAutomations,
  dealStageHistory, cacheDedupCandidates, users,
  savedSearches, contactLists, contactListMembers, emailMessages, callRecords,
  leads, activityReminders, fileAttachments, bookings, salesGoals,
  customActivityTypes, webhooks, webhookDeliveries, webhookTableRegistry, customReports, dashboards,
  landingPages, customerJourneys, journeySteps, tags, contactTags,
  interestGroups, contactGroups, signupForms, connectedApps,
  ecommerceStores, ecommerceProducts, ecommerceOrders, abandonedCarts,
  coldCallProspects, coldCallLogs, telecallerPerformance,
  meetingProspects, meetingLogs, repMeetingPerformance,
  workspaces, workspaceMembers, workspaceInvites,
  documents, documentAssociations, documentViews, documentSignatures,
  propertyGroups, customProperties, propertyValues,
  templates, templateVersions, templateUsage,
  playbooks, playbookSteps, playbookEnrollments, playbookStepCompletions,
  sequences, sequenceSteps, sequenceEnrollments,
  dedupReviews, leadActivities, leadScores,
  enrichmentJobs, integrationLogs,
  emailAccounts, calendarConnections, snippets,
  meetingSchedulerLinks, meetingBookings,
  products, dealProducts, savedFilters,
  teams, teamMembers, activityTypes, notes,
  automationHistory, journeyEnrollments, audienceSegments,
  paymentLinks, associationLabels, recordFollowers,
  subscriptionPreferences, marketingStatus,
  type Workspace, type WorkspaceMember, type WorkspaceInvite,
  type Conversation, type Message, type OntologyDocument,
  type GraphNode, type GraphEdge,
  type Company, type Contact, type Deal, type Campaign, type EngagementEvent,
  type Statement, type ContradictionLog, type StateTransitionRule,
  type StateLog, type DecayProfile, type RssArticle, type RssFeed,
  type SysBrand, type SysProduct, type SysChannel, type SysComplianceJurisdiction,
  type SysLifecycleStage, type SysDealStage, type SysEventType, type SysSourceSystem,
  type Activity, type ConsentRecord,
  type Segment, type PersonaRecord, type PmfMatrix, type Pipeline,
  type Territory, type ContentAsset, type Contract,
  type CustomerHealth as CustomerHealthType, type Renewal, type SupportTicket,
  type PricingModel, type AgentWorkflow, type AgentAction,
  type ImpactMetric, type PlaybookStage, type FeedbackSignal,
  type MultimodalAsset, type AuthRole, type AuditLogEntry,
  type Quote, type QuoteLineItem, type PipelineStageAutomation,
  type CreateConversationRequest, type CreateMessageRequest,
  type CreateOntologyDocumentRequest, type CreateGraphNodeRequest,
  type CreateGraphEdgeRequest, type UpdateGraphNodeRequest,
  type CreateCompanyRequest, type CreateContactRequest,
  type CreateDealRequest, type CreateCampaignRequest,
  type CreateEngagementEventRequest,
  type CreateStatementRequest, type CreateContradictionLogRequest,
  type CreateStateTransitionRuleRequest, type CreateStateLogRequest,
  type CreateDecayProfileRequest, type CreateRssArticleRequest, type CreateRssFeedRequest,
  type CreateActivityRequest, type CreateConsentRecordRequest,
  type CreateSegmentRequest, type CreatePersonaRequest, type CreatePipelineRequest,
  type CreateTerritoryRequest, type CreateContentAssetRequest, type CreateContractRequest,
  type CreateCustomerHealthRequest, type CreateRenewalRequest, type CreateSupportTicketRequest,
  type CreatePricingModelRequest, type CreateAgentWorkflowRequest,
  type CreateImpactMetricRequest, type CreatePlaybookStageRequest, type CreateFeedbackSignalRequest,
  type CreateMultimodalAssetRequest, type CreateValueClaimRequest,
  type CreateQuoteRequest, type CreateQuoteLineItemRequest, type CreatePipelineStageAutomationRequest,
  type DealStageHistory, type CreateDealStageHistoryRequest,
  type CacheDedupCandidate,
  type Document, type InsertDocument,
  type DocumentAssociation, type InsertDocumentAssociation,
  type DocumentView, type InsertDocumentView,
  type DocumentSignature, type InsertDocumentSignature,
  type PropertyGroup, type InsertPropertyGroup,
  type CustomProperty, type InsertCustomProperty,
  type PropertyValue, type InsertPropertyValue,
  type Template, type InsertTemplate,
  type TemplateVersion, type InsertTemplateVersion,
  type TemplateUsage, type InsertTemplateUsage,
  type Playbook, type InsertPlaybook,
  type PlaybookStep, type InsertPlaybookStep,
  type PlaybookEnrollment, type InsertPlaybookEnrollment,
  type PlaybookStepCompletion, type InsertPlaybookStepCompletion,
  type Sequence, type InsertSequence,
  type SequenceStep, type InsertSequenceStep,
  type SequenceEnrollment, type InsertSequenceEnrollment,
  type DedupReview, type InsertDedupReview,
  type LeadActivity, type InsertLeadActivity,
  type LeadScore, type InsertLeadScore,
  type EnrichmentJob, type InsertEnrichmentJob,
  type IntegrationLog, type InsertIntegrationLog,
  type EmailAccount, type InsertEmailAccount,
  type CalendarConnection, type InsertCalendarConnection,
  type SnippetRecord, type InsertSnippet,
  type MeetingSchedulerLink, type InsertMeetingSchedulerLink,
  type MeetingBooking, type InsertMeetingBooking,
  type ProductRecord, type InsertProduct,
  type DealProduct, type InsertDealProduct,
  type SavedFilter, type InsertSavedFilter,
  type Team, type InsertTeam,
  type TeamMember, type InsertTeamMember,
  type ActivityType, type InsertActivityType,
  type NoteRecord, type InsertNote,
  type AutomationHistory, type InsertAutomationHistory,
  type JourneyEnrollment, type InsertJourneyEnrollment,
  type AudienceSegment, type InsertAudienceSegment,
  type PaymentLink, type InsertPaymentLink,
  type AssociationLabel, type InsertAssociationLabel,
  type RecordFollower, type InsertRecordFollower,
  type SubscriptionPreference, type InsertSubscriptionPreference,
  type MarketingStatusRecord, type InsertMarketingStatus,
  importJobs, type ImportJob as ImportJobRecord, type InsertImportJob,
  emailSendLog, type EmailSendLog, type InsertEmailSendLog,
  deliverabilityMetrics, type DeliverabilityMetrics, type InsertDeliverabilityMetrics,
  lifecycleState, type LifecycleState, type InsertLifecycleState,
  enrichmentQueue, type EnrichmentQueue, type InsertEnrichmentQueue,
  personalizationCache, type PersonalizationCache, type InsertPersonalizationCache,
  validationResults, type ValidationResults, type InsertValidationResults,
  suppressionLists, type SuppressionLists, type InsertSuppressionLists,
  bounceHistory, type BounceHistory, type InsertBounceHistory,
  workflowExecutionLogs, type WorkflowExecutionLog, type InsertWorkflowExecutionLog,
  conflictDetection, type ConflictDetection, type InsertConflictDetection,
  enrichmentConfidence, type EnrichmentConfidence, type InsertEnrichmentConfidence,
  dataQualityScores, type DataQualityScores, type InsertDataQualityScores,
  ispSendingConfig, type IspSendingConfig, type InsertIspSendingConfig,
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

  getGraphSnapshot(workspaceId?: number | null): Promise<{ nodes: GraphNode[]; edges: GraphEdge[] }>;
  listNodes(filter?: { type?: string; q?: string; workspaceId?: number | null }): Promise<GraphNode[]>;
  createNode(input: CreateGraphNodeRequest): Promise<GraphNode>;
  updateNode(id: number, updates: UpdateGraphNodeRequest): Promise<GraphNode>;
  deleteNode(id: number): Promise<void>;

  listEdges(filter?: { from?: string; to?: string; predicate?: string; workspaceId?: number | null }): Promise<GraphEdge[]>;
  createEdge(input: CreateGraphEdgeRequest): Promise<GraphEdge>;
  deleteEdge(id: number): Promise<void>;

  listCompanies(workspaceId?: number | null): Promise<Company[]>;
  getCompany(id: number): Promise<Company | undefined>;
  getCompanyByName(name: string): Promise<Company | undefined>;
  createCompany(input: CreateCompanyRequest): Promise<Company>;
  updateCompany(id: number, updates: Partial<CreateCompanyRequest>): Promise<Company>;
  deleteCompany(id: number): Promise<void>;

  listContacts(companyId?: number, workspaceId?: number | null): Promise<Contact[]>;
  getContact(id: number): Promise<Contact | undefined>;
  createContact(input: CreateContactRequest): Promise<Contact>;
  updateContact(id: number, updates: Partial<CreateContactRequest>): Promise<Contact>;
  deleteContact(id: number): Promise<void>;

  listDeals(companyId?: number, workspaceId?: number | null): Promise<Deal[]>;
  getDeal(id: number): Promise<Deal | undefined>;
  createDeal(input: CreateDealRequest): Promise<Deal>;
  updateDeal(id: number, updates: Partial<CreateDealRequest>): Promise<Deal>;
  deleteDeal(id: number): Promise<void>;

  listCampaigns(workspaceId?: number | null): Promise<Campaign[]>;
  getCampaign(id: number): Promise<Campaign | undefined>;
  createCampaign(input: CreateCampaignRequest): Promise<Campaign>;
  updateCampaign(id: number, updates: Partial<CreateCampaignRequest>): Promise<Campaign>;
  deleteCampaign(id: number): Promise<void>;

  listEngagementEvents(contactId?: number): Promise<EngagementEvent[]>;
  createEngagementEvent(input: CreateEngagementEventRequest): Promise<EngagementEvent>;

  listStatements(entityId: string, entityType: string, workspaceId?: number | null): Promise<Statement[]>;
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

  listRssArticles(filter?: { status?: string; topic?: string; workspaceId?: number | null }): Promise<RssArticle[]>;
  getRssArticleByGuid(guid: string): Promise<RssArticle | undefined>;
  getRssArticleByLinkHash(linkHash: string): Promise<RssArticle | undefined>;
  createRssArticle(input: CreateRssArticleRequest): Promise<RssArticle>;
  updateRssArticleStatus(id: number, status: string, embedConversationId?: number): Promise<RssArticle>;

  listRssFeeds(workspaceId?: number | null): Promise<RssFeed[]>;
  getRssFeed(id: number): Promise<RssFeed | undefined>;
  createRssFeed(input: CreateRssFeedRequest): Promise<RssFeed>;
  updateRssFeed(id: number, updates: Partial<CreateRssFeedRequest & { lastFetchedAt: Date }>): Promise<RssFeed>;
  deleteRssFeed(id: number): Promise<void>;

  listSysBrands(): Promise<SysBrand[]>;
  createSysBrand(input: any): Promise<SysBrand>;
  listSysChannels(): Promise<SysChannel[]>;
  createSysChannel(input: any): Promise<SysChannel>;
  listSysLifecycleStages(): Promise<SysLifecycleStage[]>;
  createSysLifecycleStage(input: any): Promise<SysLifecycleStage>;
  listSysDealStages(): Promise<SysDealStage[]>;
  getSysDealStage(id: number): Promise<SysDealStage | undefined>;
  createSysDealStage(input: any): Promise<SysDealStage>;
  updateSysDealStage(id: number, updates: any): Promise<SysDealStage>;
  deleteSysDealStage(id: number): Promise<void>;
  listSysEventTypes(): Promise<SysEventType[]>;
  createSysEventType(input: any): Promise<SysEventType>;
  listSysSourceSystems(): Promise<SysSourceSystem[]>;
  listSysProducts(): Promise<SysProduct[]>;
  listSysComplianceJurisdictions(): Promise<SysComplianceJurisdiction[]>;

  listActivities(filter?: { contactId?: number; accountId?: number; dealId?: number; workspaceId?: number | null }): Promise<Activity[]>;
  getActivity(id: number): Promise<Activity | undefined>;
  createActivity(input: CreateActivityRequest): Promise<Activity>;
  updateActivity(id: number, updates: Partial<CreateActivityRequest>): Promise<Activity>;
  deleteActivity(id: number): Promise<void>;

  listConsentRecords(contactId?: number): Promise<ConsentRecord[]>;
  createConsentRecord(input: CreateConsentRecordRequest): Promise<ConsentRecord>;

  listSegments(workspaceId?: number | null): Promise<Segment[]>;
  getSegment(id: number): Promise<Segment | undefined>;
  createSegment(input: CreateSegmentRequest): Promise<Segment>;
  updateSegment(id: number, updates: Partial<CreateSegmentRequest>): Promise<Segment>;
  deleteSegment(id: number): Promise<void>;

  listPersonas(): Promise<PersonaRecord[]>;
  getPersona(id: number): Promise<PersonaRecord | undefined>;
  createPersona(input: CreatePersonaRequest): Promise<PersonaRecord>;
  updatePersona(id: number, updates: Partial<CreatePersonaRequest>): Promise<PersonaRecord>;
  deletePersona(id: number): Promise<void>;

  listPipelines(workspaceId?: number | null): Promise<Pipeline[]>;
  getPipeline(id: number): Promise<Pipeline | undefined>;
  createPipeline(input: CreatePipelineRequest): Promise<Pipeline>;
  updatePipeline(id: number, updates: Partial<CreatePipelineRequest>): Promise<Pipeline>;
  deletePipeline(id: number): Promise<void>;

  listTerritories(): Promise<Territory[]>;
  getTerritory(id: number): Promise<Territory | undefined>;
  createTerritory(input: CreateTerritoryRequest): Promise<Territory>;
  updateTerritory(id: number, updates: Partial<CreateTerritoryRequest>): Promise<Territory>;
  deleteTerritory(id: number): Promise<void>;

  listContentAssets(): Promise<ContentAsset[]>;
  getContentAsset(id: number): Promise<ContentAsset | undefined>;
  createContentAsset(input: CreateContentAssetRequest): Promise<ContentAsset>;
  updateContentAsset(id: number, updates: Partial<CreateContentAssetRequest>): Promise<ContentAsset>;
  deleteContentAsset(id: number): Promise<void>;

  listContracts(dealId?: number): Promise<Contract[]>;
  getContract(id: number): Promise<Contract | undefined>;
  createContract(input: CreateContractRequest): Promise<Contract>;
  updateContract(id: number, updates: Partial<CreateContractRequest>): Promise<Contract>;
  deleteContract(id: number): Promise<void>;

  listSupportTickets(filter?: { accountId?: number; status?: string; workspaceId?: number | null }): Promise<SupportTicket[]>;
  getSupportTicket(id: number): Promise<SupportTicket | undefined>;
  createSupportTicket(input: CreateSupportTicketRequest): Promise<SupportTicket>;
  updateSupportTicket(id: number, updates: Partial<CreateSupportTicketRequest>): Promise<SupportTicket>;
  deleteSupportTicket(id: number): Promise<void>;

  listCustomerHealth(accountId?: number): Promise<CustomerHealthType[]>;
  createCustomerHealth(input: CreateCustomerHealthRequest): Promise<CustomerHealthType>;

  listRenewals(accountId?: number): Promise<Renewal[]>;
  getRenewal(id: number): Promise<Renewal | undefined>;
  createRenewal(input: CreateRenewalRequest): Promise<Renewal>;
  updateRenewal(id: number, updates: Partial<CreateRenewalRequest>): Promise<Renewal>;
  deleteRenewal(id: number): Promise<void>;

  listPricingModels(productId?: number): Promise<PricingModel[]>;
  getPricingModel(id: number): Promise<PricingModel | undefined>;
  createPricingModel(input: CreatePricingModelRequest): Promise<PricingModel>;
  updatePricingModel(id: number, updates: Partial<CreatePricingModelRequest>): Promise<PricingModel>;
  deletePricingModel(id: number): Promise<void>;

  listValueClaims(moduleId?: number): Promise<any[]>;
  createValueClaim(input: CreateValueClaimRequest): Promise<any>;

  listAgentWorkflows(): Promise<AgentWorkflow[]>;
  getAgentWorkflow(id: number): Promise<AgentWorkflow | undefined>;
  createAgentWorkflow(input: CreateAgentWorkflowRequest): Promise<AgentWorkflow>;
  updateAgentWorkflow(id: number, updates: Partial<CreateAgentWorkflowRequest>): Promise<AgentWorkflow>;
  deleteAgentWorkflow(id: number): Promise<void>;

  listImpactMetrics(filter?: { accountId?: number; dealId?: number }): Promise<ImpactMetric[]>;
  getImpactMetric(id: number): Promise<ImpactMetric | undefined>;
  createImpactMetric(input: CreateImpactMetricRequest): Promise<ImpactMetric>;
  updateImpactMetric(id: number, updates: Partial<CreateImpactMetricRequest>): Promise<ImpactMetric>;
  deleteImpactMetric(id: number): Promise<void>;

  listPlaybookStages(pipelineId?: number): Promise<PlaybookStage[]>;
  getPlaybookStage(id: number): Promise<PlaybookStage | undefined>;
  createPlaybookStage(input: CreatePlaybookStageRequest): Promise<PlaybookStage>;
  updatePlaybookStage(id: number, updates: Partial<CreatePlaybookStageRequest>): Promise<PlaybookStage>;
  deletePlaybookStage(id: number): Promise<void>;

  listFeedbackSignals(entityType?: string): Promise<FeedbackSignal[]>;
  createFeedbackSignal(input: CreateFeedbackSignalRequest): Promise<FeedbackSignal>;

  listMultimodalAssets(filter?: { entityType?: string; entityId?: number }): Promise<MultimodalAsset[]>;
  getMultimodalAsset(id: number): Promise<MultimodalAsset | undefined>;
  createMultimodalAsset(input: CreateMultimodalAssetRequest): Promise<MultimodalAsset>;

  listAuthRoles(): Promise<AuthRole[]>;
  createAuthRole(input: any): Promise<AuthRole>;

  createAuditLog(input: any): Promise<AuditLogEntry>;
  listAuditLogs(filter?: { entityType?: string; userId?: string }): Promise<AuditLogEntry[]>;

  listQuotes(dealId?: number): Promise<Quote[]>;
  getQuote(id: number): Promise<Quote | undefined>;
  createQuote(input: CreateQuoteRequest): Promise<Quote>;
  updateQuote(id: number, updates: Partial<CreateQuoteRequest>): Promise<Quote>;
  deleteQuote(id: number): Promise<void>;

  listQuoteLineItems(quoteId: number): Promise<QuoteLineItem[]>;
  createQuoteLineItem(input: CreateQuoteLineItemRequest): Promise<QuoteLineItem>;
  deleteQuoteLineItem(id: number): Promise<void>;

  listPipelineStageAutomations(pipelineId?: number): Promise<PipelineStageAutomation[]>;
  createPipelineStageAutomation(input: CreatePipelineStageAutomationRequest): Promise<PipelineStageAutomation>;
  updatePipelineStageAutomation(id: number, updates: Partial<CreatePipelineStageAutomationRequest>): Promise<PipelineStageAutomation>;
  deletePipelineStageAutomation(id: number): Promise<void>;

  listAgentActions(workflowId?: number): Promise<AgentAction[]>;
  listAgentTriggers(workflowId?: number): Promise<any[]>;
  createAgentAction(input: any): Promise<AgentAction>;
  createAgentTrigger(input: any): Promise<any>;
  deleteAgentAction(id: number): Promise<void>;
  deleteAgentTrigger(id: number): Promise<void>;

  listCampaignSteps(campaignId: number): Promise<any[]>;
  createCampaignStep(input: any): Promise<any>;
  deleteCampaignStep(id: number): Promise<void>;

  listCampaignRecipients(campaignId: number): Promise<any[]>;
  createCampaignRecipient(input: any): Promise<any>;
  updateCampaignRecipient(id: number, updates: any): Promise<any>;

  listQualificationSlabs(): Promise<any[]>;
  createQualificationSlab(input: any): Promise<any>;
  updateQualificationSlab(id: number, updates: any): Promise<any>;
  deleteQualificationSlab(id: number): Promise<void>;

  listDealStageHistory(dealId: number): Promise<DealStageHistory[]>;
  createDealStageHistory(input: CreateDealStageHistoryRequest): Promise<DealStageHistory>;

  getCompanyByDomain(domain: string): Promise<Company | undefined>;
  getContactByEmail(email: string): Promise<Contact | undefined>;
  listUsers(): Promise<any[]>;

  bulkUpdateContacts(ids: number[], updates: Partial<any>): Promise<number>;
  bulkUpdateCompanies(ids: number[], updates: Partial<any>): Promise<number>;
  bulkUpdateDeals(ids: number[], updates: Partial<any>): Promise<number>;
  bulkDeleteContacts(ids: number[]): Promise<number>;
  bulkDeleteCompanies(ids: number[]): Promise<number>;
  bulkDeleteDeals(ids: number[]): Promise<number>;

  listDedupCandidates(entityType?: string): Promise<CacheDedupCandidate[]>;
  createDedupCandidate(input: any): Promise<CacheDedupCandidate>;
  updateDedupCandidate(id: number, updates: any): Promise<CacheDedupCandidate>;

  listSavedSearches(entityType?: string, workspaceId?: number | null): Promise<any[]>;
  getSavedSearch(id: number): Promise<any | undefined>;
  createSavedSearch(input: any): Promise<any>;
  updateSavedSearch(id: number, updates: any): Promise<any>;
  deleteSavedSearch(id: number): Promise<void>;

  listContactLists(workspaceId?: number | null): Promise<any[]>;
  getContactList(id: number): Promise<any | undefined>;
  createContactList(input: any): Promise<any>;
  updateContactList(id: number, updates: any): Promise<any>;
  deleteContactList(id: number): Promise<void>;
  listContactListMembers(listId: number): Promise<any[]>;
  addContactListMember(input: any): Promise<any>;
  removeContactListMember(listId: number, contactId: number): Promise<void>;

  listEmailMessages(filter?: { contactId?: number; companyId?: number; status?: string }): Promise<any[]>;
  getEmailMessage(id: number): Promise<any | undefined>;
  createEmailMessage(input: any): Promise<any>;
  updateEmailMessage(id: number, updates: any): Promise<any>;

  listCallRecords(filter?: { contactId?: number; companyId?: number }): Promise<any[]>;
  getCallRecord(id: number): Promise<any | undefined>;
  createCallRecord(input: any): Promise<any>;
  updateCallRecord(id: number, updates: any): Promise<any>;

  updateAgentAction(id: number, updates: any): Promise<any>;
  updateAgentTrigger(id: number, updates: any): Promise<any>;

  listLeads(status?: string, workspaceId?: number | null): Promise<any[]>;
  getLead(id: number): Promise<any | undefined>;
  createLead(input: any): Promise<any>;
  updateLead(id: number, updates: any): Promise<any>;
  deleteLead(id: number): Promise<void>;

  listActivityReminders(status?: string): Promise<any[]>;
  createActivityReminder(input: any): Promise<any>;
  updateActivityReminder(id: number, updates: any): Promise<any>;

  listFileAttachments(entityType: string, entityId: number): Promise<any[]>;
  createFileAttachment(input: any): Promise<any>;
  deleteFileAttachment(id: number): Promise<void>;

  listBookingLinks(): Promise<any[]>;
  getBookingLink(id: number): Promise<any | undefined>;
  getBookingLinkBySlug(slug: string): Promise<any | undefined>;
  createBookingLink(input: any): Promise<any>;
  updateBookingLink(id: number, updates: any): Promise<any>;
  deleteBookingLink(id: number): Promise<void>;

  listBookings(bookingLinkId?: number): Promise<any[]>;
  createBooking(input: any): Promise<any>;
  updateBooking(id: number, updates: any): Promise<any>;

  listSalesGoals(status?: string, workspaceId?: number | null): Promise<any[]>;
  getSalesGoal(id: number): Promise<any | undefined>;
  createSalesGoal(input: any): Promise<any>;
  updateSalesGoal(id: number, updates: any): Promise<any>;
  deleteSalesGoal(id: number): Promise<void>;

  listCustomActivityTypes(workspaceId?: number | null): Promise<any[]>;
  createCustomActivityType(input: any): Promise<any>;
  updateCustomActivityType(id: number, updates: any): Promise<any>;
  deleteCustomActivityType(id: number): Promise<void>;

  listWebhooks(): Promise<any[]>;
  listWebhooksByWorkspace(workspaceId: number): Promise<any[]>;
  getWebhook(id: number): Promise<any | undefined>;
  getWebhookByPath(path: string): Promise<any | undefined>;
  createWebhook(input: any): Promise<any>;
  updateWebhook(id: number, updates: any): Promise<any>;
  deleteWebhook(id: number): Promise<void>;

  listWebhookDeliveries(webhookId: number): Promise<any[]>;
  createWebhookDelivery(input: any): Promise<any>;

  listTableRegistry(): Promise<any[]>;
  getTableRegistry(tableName: string): Promise<any | undefined>;
  upsertTableRegistry(entry: any): Promise<any>;

  getWebhooksByTableAndEvent(tableName: string, event: string): Promise<any[]>;

  listCustomReports(workspaceId?: number | null): Promise<any[]>;
  getCustomReport(id: number): Promise<any | undefined>;
  createCustomReport(input: any): Promise<any>;
  updateCustomReport(id: number, updates: any): Promise<any>;
  deleteCustomReport(id: number): Promise<void>;

  listDashboards(workspaceId?: number | null): Promise<any[]>;
  getDashboard(id: number): Promise<any | undefined>;
  createDashboard(input: any): Promise<any>;
  updateDashboard(id: number, updates: any): Promise<any>;
  deleteDashboard(id: number): Promise<void>;

  listLandingPages(workspaceId?: number | null): Promise<any[]>;
  getLandingPage(id: number): Promise<any | undefined>;
  createLandingPage(input: any): Promise<any>;
  updateLandingPage(id: number, updates: any): Promise<any>;
  deleteLandingPage(id: number): Promise<void>;

  listCustomerJourneys(workspaceId?: number | null): Promise<any[]>;
  getCustomerJourney(id: number): Promise<any | undefined>;
  createCustomerJourney(input: any): Promise<any>;
  updateCustomerJourney(id: number, updates: any): Promise<any>;
  deleteCustomerJourney(id: number): Promise<void>;

  listJourneySteps(journeyId: number): Promise<any[]>;
  createJourneyStep(input: any): Promise<any>;
  updateJourneyStep(id: number, updates: any): Promise<any>;
  deleteJourneyStep(id: number): Promise<void>;

  listTags(workspaceId?: number | null): Promise<any[]>;
  getTag(id: number): Promise<any | undefined>;
  createTag(input: any): Promise<any>;
  updateTag(id: number, updates: any): Promise<any>;
  deleteTag(id: number): Promise<void>;

  listContactTags(contactId: number): Promise<any[]>;
  addContactTag(input: any): Promise<any>;
  removeContactTag(contactId: number, tagId: number): Promise<void>;

  listInterestGroups(workspaceId?: number | null): Promise<any[]>;
  getInterestGroup(id: number): Promise<any | undefined>;
  createInterestGroup(input: any): Promise<any>;
  updateInterestGroup(id: number, updates: any): Promise<any>;
  deleteInterestGroup(id: number): Promise<void>;

  listContactGroups(contactId: number): Promise<any[]>;
  addContactGroup(input: any): Promise<any>;
  removeContactGroup(contactId: number, groupId: number): Promise<void>;

  listSignupForms(workspaceId?: number | null): Promise<any[]>;
  getSignupForm(id: number): Promise<any | undefined>;
  createSignupForm(input: any): Promise<any>;
  updateSignupForm(id: number, updates: any): Promise<any>;
  deleteSignupForm(id: number): Promise<void>;

  listConnectedApps(workspaceId?: number | null): Promise<any[]>;
  getConnectedApp(id: number): Promise<any | undefined>;
  createConnectedApp(input: any): Promise<any>;
  updateConnectedApp(id: number, updates: any): Promise<any>;
  deleteConnectedApp(id: number): Promise<void>;

  listEcommerceStores(workspaceId?: number | null): Promise<any[]>;
  getEcommerceStore(id: number): Promise<any | undefined>;
  createEcommerceStore(input: any): Promise<any>;
  updateEcommerceStore(id: number, updates: any): Promise<any>;
  deleteEcommerceStore(id: number): Promise<void>;

  listEcommerceProducts(storeId?: number): Promise<any[]>;
  getEcommerceProduct(id: number): Promise<any | undefined>;
  createEcommerceProduct(input: any): Promise<any>;
  updateEcommerceProduct(id: number, updates: any): Promise<any>;
  deleteEcommerceProduct(id: number): Promise<void>;

  listEcommerceOrders(storeId?: number, contactId?: number): Promise<any[]>;
  getEcommerceOrder(id: number): Promise<any | undefined>;
  createEcommerceOrder(input: any): Promise<any>;
  updateEcommerceOrder(id: number, updates: any): Promise<any>;
  deleteEcommerceOrder(id: number): Promise<void>;

  listAbandonedCarts(storeId?: number): Promise<any[]>;
  getAbandonedCart(id: number): Promise<any | undefined>;
  createAbandonedCart(input: any): Promise<any>;
  updateAbandonedCart(id: number, updates: any): Promise<any>;
  deleteAbandonedCart(id: number): Promise<void>;

  getEmailDomain(id: number): Promise<any | undefined>;
  updateEmailDomain(id: number, updates: any): Promise<any>;
  listEmailDomains(): Promise<any[]>;
  createEmailDomain(input: any): Promise<any>;
  deleteEmailDomain(id: number): Promise<void>;

  getUserById(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByGoogleId(googleId: string): Promise<User | undefined>;
  createAuthUser(data: { email: string; password?: string | null; displayName?: string | null; authProvider?: string; googleId?: string | null; avatarUrl?: string | null }): Promise<User>;
  updateAuthUser(id: string, data: Partial<User>): Promise<User>;
  setOtp(userId: string, code: string, expiresAt: Date): Promise<void>;
  verifyOtp(userId: string, code: string): Promise<boolean>;

  createWorkspace(data: { name: string; slug: string; ownerId: string }): Promise<Workspace>;
  getWorkspace(id: number): Promise<Workspace | undefined>;
  getWorkspacesByUserId(userId: string): Promise<Workspace[]>;
  updateWorkspace(id: number, updates: Partial<Workspace>): Promise<Workspace>;
  deleteWorkspace(id: number): Promise<void>;

  addWorkspaceMember(data: { workspaceId: number; userId: string; role: string; invitedBy?: string }): Promise<WorkspaceMember>;
  getWorkspaceMembers(workspaceId: number): Promise<WorkspaceMember[]>;
  getWorkspaceMember(workspaceId: number, userId: string): Promise<WorkspaceMember | undefined>;
  getWorkspaceMemberships(userId: string): Promise<WorkspaceMember[]>;
  updateMemberRole(workspaceId: number, userId: string, role: string): Promise<WorkspaceMember>;
  removeWorkspaceMember(workspaceId: number, userId: string): Promise<void>;

  createInvite(data: { workspaceId: number; email: string; role: string; invitedBy: string; token: string; expiresAt: Date }): Promise<WorkspaceInvite>;
  getInviteByToken(token: string): Promise<WorkspaceInvite | undefined>;
  getInvitesByWorkspace(workspaceId: number): Promise<WorkspaceInvite[]>;
  acceptInvite(token: string, acceptedAt: Date): Promise<WorkspaceInvite>;

  listDocuments(workspaceId?: number | null): Promise<Document[]>;
  getDocument(id: number): Promise<Document | undefined>;
  createDocument(input: InsertDocument): Promise<Document>;
  updateDocument(id: number, updates: Partial<InsertDocument>): Promise<Document>;
  deleteDocument(id: number): Promise<void>;

  listDocumentAssociations(documentId: number): Promise<DocumentAssociation[]>;
  createDocumentAssociation(input: InsertDocumentAssociation): Promise<DocumentAssociation>;
  deleteDocumentAssociation(id: number): Promise<void>;

  listDocumentViews(documentId: number): Promise<DocumentView[]>;
  createDocumentView(input: InsertDocumentView): Promise<DocumentView>;

  listDocumentSignatures(documentId: number): Promise<DocumentSignature[]>;
  getDocumentSignature(id: number): Promise<DocumentSignature | undefined>;
  createDocumentSignature(input: InsertDocumentSignature): Promise<DocumentSignature>;
  updateDocumentSignature(id: number, updates: Partial<InsertDocumentSignature>): Promise<DocumentSignature>;

  listPropertyGroups(entityType?: string, workspaceId?: number | null): Promise<PropertyGroup[]>;
  createPropertyGroup(input: InsertPropertyGroup): Promise<PropertyGroup>;
  deletePropertyGroup(id: number): Promise<void>;

  listCustomProperties(entityType?: string, workspaceId?: number | null): Promise<CustomProperty[]>;
  getCustomProperty(id: number): Promise<CustomProperty | undefined>;
  createCustomProperty(input: InsertCustomProperty): Promise<CustomProperty>;
  updateCustomProperty(id: number, updates: Partial<InsertCustomProperty>): Promise<CustomProperty>;
  deleteCustomProperty(id: number): Promise<void>;

  listPropertyValues(entityType: string, entityId: number): Promise<PropertyValue[]>;
  createPropertyValue(input: InsertPropertyValue): Promise<PropertyValue>;
  updatePropertyValue(id: number, updates: Partial<InsertPropertyValue>): Promise<PropertyValue>;
  deletePropertyValue(id: number): Promise<void>;

  listTemplates(workspaceId?: number | null): Promise<Template[]>;
  getTemplate(id: number): Promise<Template | undefined>;
  createTemplate(input: InsertTemplate): Promise<Template>;
  updateTemplate(id: number, updates: Partial<InsertTemplate>): Promise<Template>;
  deleteTemplate(id: number): Promise<void>;

  listTemplateVersions(templateId: number): Promise<TemplateVersion[]>;
  createTemplateVersion(input: InsertTemplateVersion): Promise<TemplateVersion>;

  listTemplateUsage(templateId: number): Promise<TemplateUsage[]>;
  createTemplateUsage(input: InsertTemplateUsage): Promise<TemplateUsage>;

  listPlaybooks(workspaceId?: number | null): Promise<Playbook[]>;
  getPlaybook(id: number): Promise<Playbook | undefined>;
  createPlaybook(input: InsertPlaybook): Promise<Playbook>;
  updatePlaybook(id: number, updates: Partial<InsertPlaybook>): Promise<Playbook>;
  deletePlaybook(id: number): Promise<void>;

  listPlaybookSteps2(playbookId: number): Promise<PlaybookStep[]>;
  getPlaybookStep2(id: number): Promise<PlaybookStep | undefined>;
  createPlaybookStep2(input: InsertPlaybookStep): Promise<PlaybookStep>;
  updatePlaybookStep2(id: number, updates: Partial<InsertPlaybookStep>): Promise<PlaybookStep>;
  deletePlaybookStep2(id: number): Promise<void>;

  listPlaybookEnrollments(playbookId?: number): Promise<PlaybookEnrollment[]>;
  getPlaybookEnrollment(id: number): Promise<PlaybookEnrollment | undefined>;
  createPlaybookEnrollment(input: InsertPlaybookEnrollment): Promise<PlaybookEnrollment>;
  updatePlaybookEnrollment(id: number, updates: Partial<InsertPlaybookEnrollment>): Promise<PlaybookEnrollment>;
  deletePlaybookEnrollment(id: number): Promise<void>;

  listPlaybookStepCompletions(enrollmentId: number): Promise<PlaybookStepCompletion[]>;
  createPlaybookStepCompletion(input: InsertPlaybookStepCompletion): Promise<PlaybookStepCompletion>;

  listSequences(workspaceId?: number | null): Promise<Sequence[]>;
  getSequence(id: number): Promise<Sequence | undefined>;
  createSequence(input: InsertSequence): Promise<Sequence>;
  updateSequence(id: number, updates: Partial<InsertSequence>): Promise<Sequence>;
  deleteSequence(id: number): Promise<void>;

  listSequenceSteps(sequenceId: number): Promise<SequenceStep[]>;
  createSequenceStep(input: InsertSequenceStep): Promise<SequenceStep>;
  updateSequenceStep(id: number, updates: Partial<InsertSequenceStep>): Promise<SequenceStep>;
  deleteSequenceStep(id: number): Promise<void>;

  listSequenceEnrollments(sequenceId?: number): Promise<SequenceEnrollment[]>;
  createSequenceEnrollment(input: InsertSequenceEnrollment): Promise<SequenceEnrollment>;
  updateSequenceEnrollment(id: number, updates: Partial<InsertSequenceEnrollment>): Promise<SequenceEnrollment>;

  listDedupReviews(entityType?: string, workspaceId?: number | null): Promise<DedupReview[]>;
  getDedupReview(id: number): Promise<DedupReview | undefined>;
  createDedupReview(input: InsertDedupReview): Promise<DedupReview>;
  updateDedupReview(id: number, updates: Partial<InsertDedupReview>): Promise<DedupReview>;

  listLeadActivities(leadId: number): Promise<LeadActivity[]>;
  createLeadActivity(input: InsertLeadActivity): Promise<LeadActivity>;

  listLeadScores(leadId: number): Promise<LeadScore[]>;
  createLeadScore(input: InsertLeadScore): Promise<LeadScore>;

  listEnrichmentJobs(entityType?: string, workspaceId?: number | null): Promise<EnrichmentJob[]>;
  getEnrichmentJob(id: number): Promise<EnrichmentJob | undefined>;
  createEnrichmentJob(input: InsertEnrichmentJob): Promise<EnrichmentJob>;
  updateEnrichmentJob(id: number, updates: Partial<InsertEnrichmentJob>): Promise<EnrichmentJob>;

  listIntegrationLogs(integrationName?: string, workspaceId?: number | null): Promise<IntegrationLog[]>;
  createIntegrationLog(input: InsertIntegrationLog): Promise<IntegrationLog>;

  listEmailAccounts(userId?: string, workspaceId?: number | null): Promise<EmailAccount[]>;
  getEmailAccount(id: number): Promise<EmailAccount | undefined>;
  createEmailAccount(input: InsertEmailAccount): Promise<EmailAccount>;
  updateEmailAccount(id: number, updates: Partial<InsertEmailAccount>): Promise<EmailAccount>;
  deleteEmailAccount(id: number): Promise<void>;

  listCalendarConnections(userId?: string, workspaceId?: number | null): Promise<CalendarConnection[]>;
  getCalendarConnection(id: number): Promise<CalendarConnection | undefined>;
  createCalendarConnection(input: InsertCalendarConnection): Promise<CalendarConnection>;
  updateCalendarConnection(id: number, updates: Partial<InsertCalendarConnection>): Promise<CalendarConnection>;
  deleteCalendarConnection(id: number): Promise<void>;

  listSnippets(workspaceId?: number | null): Promise<SnippetRecord[]>;
  getSnippet(id: number): Promise<SnippetRecord | undefined>;
  createSnippet(input: InsertSnippet): Promise<SnippetRecord>;
  updateSnippet(id: number, updates: Partial<InsertSnippet>): Promise<SnippetRecord>;
  deleteSnippet(id: number): Promise<void>;

  listMeetingSchedulerLinks(workspaceId?: number | null): Promise<MeetingSchedulerLink[]>;
  getMeetingSchedulerLink(id: number): Promise<MeetingSchedulerLink | undefined>;
  createMeetingSchedulerLink(input: InsertMeetingSchedulerLink): Promise<MeetingSchedulerLink>;
  updateMeetingSchedulerLink(id: number, updates: Partial<InsertMeetingSchedulerLink>): Promise<MeetingSchedulerLink>;
  deleteMeetingSchedulerLink(id: number): Promise<void>;

  listMeetingBookings(schedulerLinkId?: number): Promise<MeetingBooking[]>;
  getMeetingBooking(id: number): Promise<MeetingBooking | undefined>;
  createMeetingBooking(input: InsertMeetingBooking): Promise<MeetingBooking>;
  updateMeetingBooking(id: number, updates: Partial<InsertMeetingBooking>): Promise<MeetingBooking>;

  listProducts(workspaceId?: number | null): Promise<ProductRecord[]>;
  getProduct(id: number): Promise<ProductRecord | undefined>;
  createProduct(input: InsertProduct): Promise<ProductRecord>;
  updateProduct(id: number, updates: Partial<InsertProduct>): Promise<ProductRecord>;
  deleteProduct(id: number): Promise<void>;

  listDealProducts(dealId: number): Promise<DealProduct[]>;
  createDealProduct(input: InsertDealProduct): Promise<DealProduct>;
  updateDealProduct(id: number, updates: Partial<InsertDealProduct>): Promise<DealProduct>;
  deleteDealProduct(id: number): Promise<void>;

  listSavedFilters(entityType?: string, workspaceId?: number | null): Promise<SavedFilter[]>;
  getSavedFilter(id: number): Promise<SavedFilter | undefined>;
  createSavedFilter(input: InsertSavedFilter): Promise<SavedFilter>;
  updateSavedFilter(id: number, updates: Partial<InsertSavedFilter>): Promise<SavedFilter>;
  deleteSavedFilter(id: number): Promise<void>;

  listTeams(workspaceId?: number | null): Promise<Team[]>;
  getTeam(id: number): Promise<Team | undefined>;
  createTeam(input: InsertTeam): Promise<Team>;
  updateTeam(id: number, updates: Partial<InsertTeam>): Promise<Team>;
  deleteTeam(id: number): Promise<void>;

  listTeamMembers(teamId: number): Promise<TeamMember[]>;
  createTeamMember(input: InsertTeamMember): Promise<TeamMember>;
  deleteTeamMember(id: number): Promise<void>;

  listActivityTypes(workspaceId?: number | null): Promise<ActivityType[]>;
  getActivityType(id: number): Promise<ActivityType | undefined>;
  createActivityType(input: InsertActivityType): Promise<ActivityType>;
  updateActivityType(id: number, updates: Partial<InsertActivityType>): Promise<ActivityType>;
  deleteActivityType(id: number): Promise<void>;

  listNotes(entityType: string, entityId: number): Promise<NoteRecord[]>;
  getNote(id: number): Promise<NoteRecord | undefined>;
  createNote(input: InsertNote): Promise<NoteRecord>;
  updateNote(id: number, updates: Partial<InsertNote>): Promise<NoteRecord>;
  deleteNote(id: number): Promise<void>;

  listAutomationHistory(workflowId?: number, workspaceId?: number | null): Promise<AutomationHistory[]>;
  createAutomationHistoryEntry(input: InsertAutomationHistory): Promise<AutomationHistory>;

  listJourneyEnrollments(journeyId?: number): Promise<JourneyEnrollment[]>;
  getJourneyEnrollment(id: number): Promise<JourneyEnrollment | undefined>;
  createJourneyEnrollment(input: InsertJourneyEnrollment): Promise<JourneyEnrollment>;
  updateJourneyEnrollment(id: number, updates: Partial<InsertJourneyEnrollment>): Promise<JourneyEnrollment>;

  listAudienceSegments(workspaceId?: number | null): Promise<AudienceSegment[]>;
  getAudienceSegment(id: number): Promise<AudienceSegment | undefined>;
  createAudienceSegment(input: InsertAudienceSegment): Promise<AudienceSegment>;
  updateAudienceSegment(id: number, updates: Partial<InsertAudienceSegment>): Promise<AudienceSegment>;
  deleteAudienceSegment(id: number): Promise<void>;

  listPaymentLinks(workspaceId?: number | null): Promise<PaymentLink[]>;
  getPaymentLink(id: number): Promise<PaymentLink | undefined>;
  createPaymentLink(input: InsertPaymentLink): Promise<PaymentLink>;
  updatePaymentLink(id: number, updates: Partial<InsertPaymentLink>): Promise<PaymentLink>;
  deletePaymentLink(id: number): Promise<void>;

  listAssociationLabels(workspaceId?: number | null): Promise<AssociationLabel[]>;
  createAssociationLabel(input: InsertAssociationLabel): Promise<AssociationLabel>;
  deleteAssociationLabel(id: number): Promise<void>;

  listRecordFollowers(entityType: string, entityId: number): Promise<RecordFollower[]>;
  createRecordFollower(input: InsertRecordFollower): Promise<RecordFollower>;
  deleteRecordFollower(id: number): Promise<void>;

  listSubscriptionPreferences(contactId: number): Promise<SubscriptionPreference[]>;
  createSubscriptionPreference(input: InsertSubscriptionPreference): Promise<SubscriptionPreference>;
  updateSubscriptionPreference(id: number, updates: Partial<InsertSubscriptionPreference>): Promise<SubscriptionPreference>;

  listMarketingStatuses(contactId: number): Promise<MarketingStatusRecord[]>;
  createMarketingStatus(input: InsertMarketingStatus): Promise<MarketingStatusRecord>;
  updateMarketingStatus(id: number, updates: Partial<InsertMarketingStatus>): Promise<MarketingStatusRecord>;

  createEmailSendLog(input: InsertEmailSendLog): Promise<EmailSendLog>;
  getEmailSendLog(id: number): Promise<EmailSendLog | undefined>;
  getEmailSendLogByMessageId(messageId: string, workspaceId?: number | null): Promise<EmailSendLog | undefined>;
  listEmailSendLogs(workspaceId?: number | null, filters?: { campaignId?: number; contactId?: number; status?: string; recipient?: string }): Promise<EmailSendLog[]>;
  updateEmailSendLog(id: number, updates: Partial<InsertEmailSendLog>): Promise<EmailSendLog>;

  createDeliverabilityMetrics(input: InsertDeliverabilityMetrics): Promise<DeliverabilityMetrics>;
  getDeliverabilityMetrics(id: number): Promise<DeliverabilityMetrics | undefined>;
  listDeliverabilityMetrics(workspaceId?: number | null): Promise<DeliverabilityMetrics[]>;
  updateDeliverabilityMetrics(id: number, updates: Partial<InsertDeliverabilityMetrics>): Promise<DeliverabilityMetrics>;

  createLifecycleState(input: InsertLifecycleState): Promise<LifecycleState>;
  getLifecycleState(id: number): Promise<LifecycleState | undefined>;
  listLifecycleStatesByContact(contactId: number): Promise<LifecycleState[]>;
  listLifecycleStates(workspaceId?: number | null): Promise<LifecycleState[]>;

  createEnrichmentQueueJob(input: InsertEnrichmentQueue): Promise<EnrichmentQueue>;
  getEnrichmentQueueJob(id: number): Promise<EnrichmentQueue | undefined>;
  listEnrichmentQueue(workspaceId?: number | null, status?: string): Promise<EnrichmentQueue[]>;
  updateEnrichmentQueueJob(id: number, updates: Partial<InsertEnrichmentQueue>): Promise<EnrichmentQueue>;
  getNextPendingEnrichment(workspaceId?: number | null): Promise<EnrichmentQueue | undefined>;

  createPersonalizationCache(input: InsertPersonalizationCache): Promise<PersonalizationCache>;
  getPersonalizationCacheByContact(contactId: number): Promise<PersonalizationCache[]>;
  invalidatePersonalizationCache(contactId: number): Promise<void>;

  createValidationResult(input: InsertValidationResults): Promise<ValidationResults>;
  getValidationResult(id: number): Promise<ValidationResults | undefined>;
  getValidationResultByEmail(email: string, workspaceId?: number | null): Promise<ValidationResults | undefined>;
  getValidationResultByContact(contactId: number): Promise<ValidationResults | undefined>;
  listValidationResults(workspaceId?: number | null, status?: string): Promise<ValidationResults[]>;

  createSuppressionEntry(input: InsertSuppressionLists): Promise<SuppressionLists>;
  getSuppressionEntry(id: number): Promise<SuppressionLists | undefined>;
  getSuppressionByEmail(email: string, workspaceId?: number | null): Promise<SuppressionLists | undefined>;
  listSuppressionEntries(workspaceId?: number | null): Promise<SuppressionLists[]>;
  removeSuppressionEntry(id: number, removedBy: string): Promise<SuppressionLists>;

  createBounceHistory(input: InsertBounceHistory): Promise<BounceHistory>;
  getBounceHistory(id: number): Promise<BounceHistory | undefined>;
  listBounceHistoryByContact(contactId: number, workspaceId?: number | null): Promise<BounceHistory[]>;
  countBouncesByContact(contactId: number, bounceType?: string, workspaceId?: number | null): Promise<number>;
  listBounceHistory(workspaceId?: number | null): Promise<BounceHistory[]>;

  createWorkflowExecutionLog(input: InsertWorkflowExecutionLog): Promise<WorkflowExecutionLog>;
  getWorkflowExecutionLog(id: number): Promise<WorkflowExecutionLog | undefined>;
  listWorkflowExecutionLogs(workspaceId?: number | null): Promise<WorkflowExecutionLog[]>;
  updateWorkflowExecutionLog(id: number, updates: Partial<InsertWorkflowExecutionLog> & { completedAt?: Date }): Promise<WorkflowExecutionLog>;

  createConflict(input: InsertConflictDetection): Promise<ConflictDetection>;
  getConflict(id: number): Promise<ConflictDetection | undefined>;
  listConflicts(workspaceId?: number | null, filters?: { status?: string; entityType?: string }): Promise<ConflictDetection[]>;
  updateConflictResolution(id: number, resolution: { resolutionStrategy: string; resolvedBy: string; status: string }): Promise<ConflictDetection>;
  listPendingConflicts(workspaceId: number): Promise<ConflictDetection[]>;

  createEnrichmentConfidence(input: InsertEnrichmentConfidence): Promise<EnrichmentConfidence>;
  getEnrichmentConfidence(id: number): Promise<EnrichmentConfidence | undefined>;
  listEnrichmentConfidenceByContact(contactId: number, workspaceId?: number | null): Promise<EnrichmentConfidence[]>;
  listEnrichmentConfidenceByCompany(companyId: number, workspaceId?: number | null): Promise<EnrichmentConfidence[]>;
  getHighConfidenceFields(contactId: number, workspaceId?: number | null): Promise<EnrichmentConfidence[]>;
  updateEnrichmentConfidence(id: number, updates: Partial<InsertEnrichmentConfidence>): Promise<EnrichmentConfidence>;

  createDataQualityScore(input: InsertDataQualityScores): Promise<DataQualityScores>;
  getDataQualityScore(id: number): Promise<DataQualityScores | undefined>;
  getDataQualityByEntity(entityType: string, entityId: number, workspaceId?: number | null): Promise<DataQualityScores | undefined>;
  listDataQualityScores(workspaceId?: number | null, filters?: { entityType?: string; minScore?: number }): Promise<DataQualityScores[]>;
  upsertDataQualityScore(input: InsertDataQualityScores): Promise<DataQualityScores>;

  createIspConfig(input: InsertIspSendingConfig): Promise<IspSendingConfig>;
  getIspConfig(id: number): Promise<IspSendingConfig | undefined>;
  getIspConfigByProvider(provider: string, workspaceId: number): Promise<IspSendingConfig | undefined>;
  listIspConfigs(workspaceId?: number | null): Promise<IspSendingConfig[]>;
  updateIspConfig(id: number, updates: Partial<InsertIspSendingConfig>): Promise<IspSendingConfig>;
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

  async getGraphSnapshot(workspaceId?: number | null): Promise<{ nodes: GraphNode[]; edges: GraphEdge[] }> {
    const wsFilter = workspaceId != null ? eq(graphNodes.workspaceId, workspaceId) : undefined;
    const wsFilterEdges = workspaceId != null ? eq(graphEdges.workspaceId, workspaceId) : undefined;
    const [nodes, edges] = await Promise.all([
      db.select().from(graphNodes).where(wsFilter),
      db.select().from(graphEdges).where(wsFilterEdges),
    ]);
    return { nodes, edges };
  }

  async listNodes(filter?: { type?: string; q?: string; workspaceId?: number | null }): Promise<GraphNode[]> {
    const conditions: any[] = [];
    if (filter?.type) conditions.push(eq(graphNodes.type, filter.type));
    if (filter?.q) {
      const q = `%${filter.q}%`;
      conditions.push(or(ilike(graphNodes.label, q), ilike(graphNodes.iri, q)));
    }
    if (filter?.workspaceId != null) conditions.push(eq(graphNodes.workspaceId, filter.workspaceId));
    if (conditions.length === 0) return await db.select().from(graphNodes);
    return await db.select().from(graphNodes).where(and(...conditions));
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

  async listEdges(filter?: { from?: string; to?: string; predicate?: string; workspaceId?: number | null }): Promise<GraphEdge[]> {
    const conditions: any[] = [];
    if (filter?.from) conditions.push(eq(graphEdges.fromNodeIri, filter.from));
    if (filter?.to) conditions.push(eq(graphEdges.toNodeIri, filter.to));
    if (filter?.predicate) conditions.push(eq(graphEdges.predicate, filter.predicate));
    if (filter?.workspaceId != null) conditions.push(eq(graphEdges.workspaceId, filter.workspaceId));
    if (conditions.length === 0) return await db.select().from(graphEdges);
    return await db.select().from(graphEdges).where(and(...conditions));
  }

  async createEdge(input: CreateGraphEdgeRequest): Promise<GraphEdge> {
    const [row] = await db.insert(graphEdges).values(input).returning();
    return row;
  }

  async deleteEdge(id: number): Promise<void> {
    await db.delete(graphEdges).where(eq(graphEdges.id, id));
  }

  // === CRM: Companies ===
  async listCompanies(workspaceId?: number | null): Promise<Company[]> {
    const conditions: any[] = [];
    if (workspaceId != null) conditions.push(eq(companies.workspaceId, workspaceId));
    return await db.select().from(companies).where(conditions.length ? and(...conditions) : undefined).orderBy(desc(companies.createdAt));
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
  async listContacts(companyId?: number, workspaceId?: number | null): Promise<Contact[]> {
    const conditions: any[] = [];
    if (companyId) conditions.push(eq(contacts.companyId, companyId));
    if (workspaceId != null) conditions.push(eq(contacts.workspaceId, workspaceId));
    return await db.select().from(contacts).where(conditions.length ? and(...conditions) : undefined).orderBy(desc(contacts.createdAt));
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
  async listDeals(companyId?: number, workspaceId?: number | null): Promise<Deal[]> {
    const conditions: any[] = [];
    if (companyId) conditions.push(eq(deals.companyId, companyId));
    if (workspaceId != null) conditions.push(eq(deals.workspaceId, workspaceId));
    return await db.select().from(deals).where(conditions.length ? and(...conditions) : undefined).orderBy(desc(deals.createdAt));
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
  async listCampaigns(workspaceId?: number | null): Promise<Campaign[]> {
    const conditions: any[] = [];
    if (workspaceId != null) conditions.push(eq(campaigns.workspaceId, workspaceId));
    return await db.select().from(campaigns).where(conditions.length ? and(...conditions) : undefined).orderBy(desc(campaigns.createdAt));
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
  async listStatements(entityId: string, entityType: string, workspaceId?: number | null): Promise<Statement[]> {
    const conditions: any[] = [eq(statements.entityId, entityId)];
    if (workspaceId != null) conditions.push(eq(statements.workspaceId, workspaceId));
    return await db.select().from(statements).where(and(...conditions)).orderBy(desc(statements.createdAt));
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
  async listRssArticles(filter?: { status?: string; topic?: string; workspaceId?: number | null }): Promise<RssArticle[]> {
    const conditions: any[] = [];
    if (filter?.status) conditions.push(eq(rssArticles.status, filter.status));
    if (filter?.topic) conditions.push(eq(rssArticles.topic, filter.topic));
    if (filter?.workspaceId != null) conditions.push(eq(rssArticles.workspaceId, filter.workspaceId));
    return await db.select().from(rssArticles).where(conditions.length ? and(...conditions) : undefined).orderBy(desc(rssArticles.createdAt));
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

  async listRssFeeds(workspaceId?: number | null): Promise<RssFeed[]> {
    const conditions: any[] = [];
    if (workspaceId != null) conditions.push(eq(rssFeeds.workspaceId, workspaceId));
    return await db.select().from(rssFeeds).where(conditions.length ? and(...conditions) : undefined).orderBy(desc(rssFeeds.createdAt));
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

  async listSysBrands(): Promise<SysBrand[]> { return await db.select().from(sysBrands); }
  async createSysBrand(input: any): Promise<SysBrand> { const [row] = await db.insert(sysBrands).values(input).returning(); return row; }
  async listSysChannels(): Promise<SysChannel[]> { return await db.select().from(sysChannels); }
  async createSysChannel(input: any): Promise<SysChannel> { const [row] = await db.insert(sysChannels).values(input).returning(); return row; }
  async listSysLifecycleStages(): Promise<SysLifecycleStage[]> { return await db.select().from(sysLifecycleStages).orderBy(sysLifecycleStages.sortOrder); }
  async createSysLifecycleStage(input: any): Promise<SysLifecycleStage> { const [row] = await db.insert(sysLifecycleStages).values(input).returning(); return row; }
  async listSysDealStages(): Promise<SysDealStage[]> { return await db.select().from(sysDealStages).orderBy(sysDealStages.sortOrder); }
  async getSysDealStage(id: number): Promise<SysDealStage | undefined> { const [row] = await db.select().from(sysDealStages).where(eq(sysDealStages.id, id)); return row; }
  async createSysDealStage(input: any): Promise<SysDealStage> { const [row] = await db.insert(sysDealStages).values(input).returning(); return row; }
  async updateSysDealStage(id: number, updates: any): Promise<SysDealStage> { const [row] = await db.update(sysDealStages).set(updates).where(eq(sysDealStages.id, id)).returning(); return row; }
  async deleteSysDealStage(id: number): Promise<void> { await db.delete(sysDealStages).where(eq(sysDealStages.id, id)); }
  async listSysEventTypes(): Promise<SysEventType[]> { return await db.select().from(sysEventTypes); }
  async createSysEventType(input: any): Promise<SysEventType> { const [row] = await db.insert(sysEventTypes).values(input).returning(); return row; }
  async listSysSourceSystems(): Promise<SysSourceSystem[]> { return await db.select().from(sysSourceSystems); }
  async listSysProducts(): Promise<SysProduct[]> { return await db.select().from(sysProducts); }
  async listSysComplianceJurisdictions(): Promise<SysComplianceJurisdiction[]> { return await db.select().from(sysComplianceJurisdictions); }

  async listActivities(filter?: { contactId?: number; accountId?: number; dealId?: number; workspaceId?: number | null }): Promise<Activity[]> {
    const conditions: any[] = [];
    if (filter?.contactId) conditions.push(eq(activities.contactId, filter.contactId));
    if (filter?.accountId) conditions.push(eq(activities.accountId, filter.accountId));
    if (filter?.dealId) conditions.push(eq(activities.dealId, filter.dealId));
    if (filter?.workspaceId != null) conditions.push(eq(activities.workspaceId, filter.workspaceId));
    return await db.select().from(activities).where(conditions.length ? and(...conditions) : undefined).orderBy(desc(activities.createdAt));
  }
  async getActivity(id: number): Promise<Activity | undefined> { const [row] = await db.select().from(activities).where(eq(activities.id, id)); return row; }
  async createActivity(input: CreateActivityRequest): Promise<Activity> { const [row] = await db.insert(activities).values(input).returning(); return row; }
  async updateActivity(id: number, updates: Partial<CreateActivityRequest>): Promise<Activity> { const [row] = await db.update(activities).set({ ...updates, updatedAt: new Date() }).where(eq(activities.id, id)).returning(); return row; }
  async deleteActivity(id: number): Promise<void> { await db.delete(activities).where(eq(activities.id, id)); }

  async listConsentRecords(contactId?: number): Promise<ConsentRecord[]> {
    if (contactId) return await db.select().from(consentRecords).where(eq(consentRecords.contactId, contactId));
    return await db.select().from(consentRecords);
  }
  async createConsentRecord(input: CreateConsentRecordRequest): Promise<ConsentRecord> { const [row] = await db.insert(consentRecords).values(input).returning(); return row; }

  async listSegments(workspaceId?: number | null): Promise<Segment[]> {
    const conditions: any[] = [];
    if (workspaceId != null) conditions.push(eq(segments.workspaceId, workspaceId));
    return await db.select().from(segments).where(conditions.length ? and(...conditions) : undefined).orderBy(desc(segments.createdAt));
  }
  async getSegment(id: number): Promise<Segment | undefined> { const [row] = await db.select().from(segments).where(eq(segments.id, id)); return row; }
  async createSegment(input: CreateSegmentRequest): Promise<Segment> { const [row] = await db.insert(segments).values(input).returning(); return row; }
  async updateSegment(id: number, updates: Partial<CreateSegmentRequest>): Promise<Segment> { const [row] = await db.update(segments).set({ ...updates, updatedAt: new Date() }).where(eq(segments.id, id)).returning(); return row; }
  async deleteSegment(id: number): Promise<void> { await db.delete(segments).where(eq(segments.id, id)); }

  async listPersonas(): Promise<PersonaRecord[]> { return await db.select().from(personas).orderBy(desc(personas.createdAt)); }
  async getPersona(id: number): Promise<PersonaRecord | undefined> { const [row] = await db.select().from(personas).where(eq(personas.id, id)); return row; }
  async createPersona(input: CreatePersonaRequest): Promise<PersonaRecord> { const [row] = await db.insert(personas).values(input).returning(); return row; }
  async updatePersona(id: number, updates: Partial<CreatePersonaRequest>): Promise<PersonaRecord> { const [row] = await db.update(personas).set({ ...updates, updatedAt: new Date() }).where(eq(personas.id, id)).returning(); return row; }
  async deletePersona(id: number): Promise<void> { await db.delete(personas).where(eq(personas.id, id)); }

  async listPipelines(workspaceId?: number | null): Promise<Pipeline[]> {
    const conditions: any[] = [];
    if (workspaceId != null) conditions.push(eq(pipelines.workspaceId, workspaceId));
    return await db.select().from(pipelines).where(conditions.length ? and(...conditions) : undefined).orderBy(desc(pipelines.createdAt));
  }
  async getPipeline(id: number): Promise<Pipeline | undefined> { const [row] = await db.select().from(pipelines).where(eq(pipelines.id, id)); return row; }
  async createPipeline(input: CreatePipelineRequest): Promise<Pipeline> { const [row] = await db.insert(pipelines).values(input).returning(); return row; }
  async updatePipeline(id: number, updates: Partial<CreatePipelineRequest>): Promise<Pipeline> { const [row] = await db.update(pipelines).set(updates).where(eq(pipelines.id, id)).returning(); return row; }
  async deletePipeline(id: number): Promise<void> { await db.delete(pipelines).where(eq(pipelines.id, id)); }

  async listTerritories(): Promise<Territory[]> { return await db.select().from(territories).orderBy(desc(territories.createdAt)); }
  async getTerritory(id: number): Promise<Territory | undefined> { const [row] = await db.select().from(territories).where(eq(territories.id, id)); return row; }
  async createTerritory(input: CreateTerritoryRequest): Promise<Territory> { const [row] = await db.insert(territories).values(input).returning(); return row; }
  async updateTerritory(id: number, updates: Partial<CreateTerritoryRequest>): Promise<Territory> { const [row] = await db.update(territories).set(updates).where(eq(territories.id, id)).returning(); return row; }
  async deleteTerritory(id: number): Promise<void> { await db.delete(territories).where(eq(territories.id, id)); }

  async listContentAssets(): Promise<ContentAsset[]> { return await db.select().from(contentAssets).orderBy(desc(contentAssets.createdAt)); }
  async getContentAsset(id: number): Promise<ContentAsset | undefined> { const [row] = await db.select().from(contentAssets).where(eq(contentAssets.id, id)); return row; }
  async createContentAsset(input: CreateContentAssetRequest): Promise<ContentAsset> { const [row] = await db.insert(contentAssets).values(input).returning(); return row; }
  async updateContentAsset(id: number, updates: Partial<CreateContentAssetRequest>): Promise<ContentAsset> { const [row] = await db.update(contentAssets).set({ ...updates, updatedAt: new Date() }).where(eq(contentAssets.id, id)).returning(); return row; }
  async deleteContentAsset(id: number): Promise<void> { await db.delete(contentAssets).where(eq(contentAssets.id, id)); }

  async listContracts(dealId?: number): Promise<Contract[]> {
    if (dealId) return await db.select().from(contracts).where(eq(contracts.dealId, dealId)).orderBy(desc(contracts.createdAt));
    return await db.select().from(contracts).orderBy(desc(contracts.createdAt));
  }
  async getContract(id: number): Promise<Contract | undefined> { const [row] = await db.select().from(contracts).where(eq(contracts.id, id)); return row; }
  async createContract(input: CreateContractRequest): Promise<Contract> { const [row] = await db.insert(contracts).values(input).returning(); return row; }
  async updateContract(id: number, updates: Partial<CreateContractRequest>): Promise<Contract> { const [row] = await db.update(contracts).set(updates).where(eq(contracts.id, id)).returning(); return row; }
  async deleteContract(id: number): Promise<void> { await db.delete(contracts).where(eq(contracts.id, id)); }

  async listSupportTickets(filter?: { accountId?: number; status?: string; workspaceId?: number | null }): Promise<SupportTicket[]> {
    const conditions: any[] = [];
    if (filter?.accountId) conditions.push(eq(supportTickets.accountId, filter.accountId));
    if (filter?.status) conditions.push(eq(supportTickets.status, filter.status));
    if (filter?.workspaceId != null) conditions.push(eq(supportTickets.workspaceId, filter.workspaceId));
    return await db.select().from(supportTickets).where(conditions.length ? and(...conditions) : undefined).orderBy(desc(supportTickets.createdAt));
  }
  async getSupportTicket(id: number): Promise<SupportTicket | undefined> { const [row] = await db.select().from(supportTickets).where(eq(supportTickets.id, id)); return row; }
  async createSupportTicket(input: CreateSupportTicketRequest): Promise<SupportTicket> { const [row] = await db.insert(supportTickets).values(input).returning(); return row; }
  async updateSupportTicket(id: number, updates: Partial<CreateSupportTicketRequest>): Promise<SupportTicket> { const [row] = await db.update(supportTickets).set({ ...updates, updatedAt: new Date() }).where(eq(supportTickets.id, id)).returning(); return row; }
  async deleteSupportTicket(id: number): Promise<void> { await db.delete(supportTickets).where(eq(supportTickets.id, id)); }

  async listCustomerHealth(accountId?: number): Promise<CustomerHealthType[]> {
    if (accountId) return await db.select().from(customerHealth).where(eq(customerHealth.accountId, accountId)).orderBy(desc(customerHealth.computedAt));
    return await db.select().from(customerHealth).orderBy(desc(customerHealth.computedAt));
  }
  async createCustomerHealth(input: CreateCustomerHealthRequest): Promise<CustomerHealthType> { const [row] = await db.insert(customerHealth).values(input).returning(); return row; }

  async listRenewals(accountId?: number): Promise<Renewal[]> {
    if (accountId) return await db.select().from(renewals).where(eq(renewals.accountId, accountId)).orderBy(desc(renewals.createdAt));
    return await db.select().from(renewals).orderBy(desc(renewals.createdAt));
  }
  async getRenewal(id: number): Promise<Renewal | undefined> { const [row] = await db.select().from(renewals).where(eq(renewals.id, id)); return row; }
  async createRenewal(input: CreateRenewalRequest): Promise<Renewal> { const [row] = await db.insert(renewals).values(input).returning(); return row; }
  async updateRenewal(id: number, updates: Partial<CreateRenewalRequest>): Promise<Renewal> { const [row] = await db.update(renewals).set(updates).where(eq(renewals.id, id)).returning(); return row; }
  async deleteRenewal(id: number): Promise<void> { await db.delete(renewals).where(eq(renewals.id, id)); }

  async listPricingModels(productId?: number): Promise<PricingModel[]> {
    if (productId) return await db.select().from(pricingModels).where(eq(pricingModels.productId, productId));
    return await db.select().from(pricingModels);
  }
  async getPricingModel(id: number): Promise<PricingModel | undefined> { const [row] = await db.select().from(pricingModels).where(eq(pricingModels.id, id)); return row; }
  async createPricingModel(input: CreatePricingModelRequest): Promise<PricingModel> { const [row] = await db.insert(pricingModels).values(input).returning(); return row; }
  async updatePricingModel(id: number, updates: Partial<CreatePricingModelRequest>): Promise<PricingModel> { const [row] = await db.update(pricingModels).set(updates).where(eq(pricingModels.id, id)).returning(); return row; }
  async deletePricingModel(id: number): Promise<void> { await db.delete(pricingModels).where(eq(pricingModels.id, id)); }

  async listValueClaims(moduleId?: number): Promise<any[]> {
    if (moduleId) return await db.select().from(valueClaims).where(eq(valueClaims.moduleId, moduleId));
    return await db.select().from(valueClaims);
  }
  async createValueClaim(input: CreateValueClaimRequest): Promise<any> { const [row] = await db.insert(valueClaims).values(input).returning(); return row; }

  async listAgentWorkflows(): Promise<AgentWorkflow[]> { return await db.select().from(agentWorkflows).orderBy(desc(agentWorkflows.createdAt)); }
  async getAgentWorkflow(id: number): Promise<AgentWorkflow | undefined> { const [row] = await db.select().from(agentWorkflows).where(eq(agentWorkflows.id, id)); return row; }
  async createAgentWorkflow(input: CreateAgentWorkflowRequest): Promise<AgentWorkflow> { const [row] = await db.insert(agentWorkflows).values(input).returning(); return row; }
  async updateAgentWorkflow(id: number, updates: Partial<CreateAgentWorkflowRequest>): Promise<AgentWorkflow> { const [row] = await db.update(agentWorkflows).set({ ...updates, updatedAt: new Date() }).where(eq(agentWorkflows.id, id)).returning(); return row; }
  async deleteAgentWorkflow(id: number): Promise<void> { await db.delete(agentWorkflows).where(eq(agentWorkflows.id, id)); }

  async listImpactMetrics(filter?: { accountId?: number; dealId?: number }): Promise<ImpactMetric[]> {
    const conditions: any[] = [];
    if (filter?.accountId) conditions.push(eq(impactMetrics.accountId, filter.accountId));
    if (filter?.dealId) conditions.push(eq(impactMetrics.dealId, filter.dealId));
    if (conditions.length > 0) return await db.select().from(impactMetrics).where(and(...conditions));
    return await db.select().from(impactMetrics);
  }
  async getImpactMetric(id: number): Promise<ImpactMetric | undefined> { const [row] = await db.select().from(impactMetrics).where(eq(impactMetrics.id, id)); return row; }
  async createImpactMetric(input: CreateImpactMetricRequest): Promise<ImpactMetric> { const [row] = await db.insert(impactMetrics).values(input).returning(); return row; }
  async updateImpactMetric(id: number, updates: Partial<CreateImpactMetricRequest>): Promise<ImpactMetric> { const [row] = await db.update(impactMetrics).set(updates).where(eq(impactMetrics.id, id)).returning(); return row; }
  async deleteImpactMetric(id: number): Promise<void> { await db.delete(impactMetrics).where(eq(impactMetrics.id, id)); }

  async listPlaybookStages(pipelineId?: number): Promise<PlaybookStage[]> {
    if (pipelineId) return await db.select().from(playbookStages).where(eq(playbookStages.pipelineId, pipelineId)).orderBy(playbookStages.stageOrder);
    return await db.select().from(playbookStages).orderBy(playbookStages.stageOrder);
  }
  async getPlaybookStage(id: number): Promise<PlaybookStage | undefined> { const [row] = await db.select().from(playbookStages).where(eq(playbookStages.id, id)); return row; }
  async createPlaybookStage(input: CreatePlaybookStageRequest): Promise<PlaybookStage> { const [row] = await db.insert(playbookStages).values(input).returning(); return row; }
  async updatePlaybookStage(id: number, updates: Partial<CreatePlaybookStageRequest>): Promise<PlaybookStage> { const [row] = await db.update(playbookStages).set(updates).where(eq(playbookStages.id, id)).returning(); return row; }
  async deletePlaybookStage(id: number): Promise<void> { await db.delete(playbookStages).where(eq(playbookStages.id, id)); }

  async listFeedbackSignals(entityType?: string): Promise<FeedbackSignal[]> {
    if (entityType) return await db.select().from(feedbackSignals).where(eq(feedbackSignals.entityType, entityType));
    return await db.select().from(feedbackSignals);
  }
  async createFeedbackSignal(input: CreateFeedbackSignalRequest): Promise<FeedbackSignal> { const [row] = await db.insert(feedbackSignals).values(input).returning(); return row; }

  async listMultimodalAssets(filter?: { entityType?: string; entityId?: number }): Promise<MultimodalAsset[]> {
    const conditions: any[] = [];
    if (filter?.entityType) conditions.push(eq(multimodalAssets.entityType, filter.entityType));
    if (filter?.entityId) conditions.push(eq(multimodalAssets.entityId, filter.entityId));
    if (conditions.length > 0) return await db.select().from(multimodalAssets).where(and(...conditions)).orderBy(desc(multimodalAssets.createdAt));
    return await db.select().from(multimodalAssets).orderBy(desc(multimodalAssets.createdAt));
  }
  async getMultimodalAsset(id: number): Promise<MultimodalAsset | undefined> { const [row] = await db.select().from(multimodalAssets).where(eq(multimodalAssets.id, id)); return row; }
  async createMultimodalAsset(input: CreateMultimodalAssetRequest): Promise<MultimodalAsset> { const [row] = await db.insert(multimodalAssets).values(input).returning(); return row; }

  async listAuthRoles(): Promise<AuthRole[]> { return await db.select().from(authRoles); }
  async createAuthRole(input: any): Promise<AuthRole> { const [row] = await db.insert(authRoles).values(input).returning(); return row; }

  async createAuditLog(input: any): Promise<AuditLogEntry> { const [row] = await db.insert(auditLog).values(input).returning(); return row; }
  async listAuditLogs(filter?: { entityType?: string; userId?: string }): Promise<AuditLogEntry[]> {
    const conditions: any[] = [];
    if (filter?.entityType) conditions.push(eq(auditLog.entityType, filter.entityType));
    if (filter?.userId) conditions.push(eq(auditLog.userId, filter.userId));
    if (conditions.length > 0) return await db.select().from(auditLog).where(and(...conditions)).orderBy(desc(auditLog.createdAt));
    return await db.select().from(auditLog).orderBy(desc(auditLog.createdAt)).limit(100);
  }

  async listQuotes(dealId?: number): Promise<Quote[]> {
    if (dealId) return await db.select().from(quotes).where(eq(quotes.dealId, dealId)).orderBy(desc(quotes.createdAt));
    return await db.select().from(quotes).orderBy(desc(quotes.createdAt));
  }
  async getQuote(id: number): Promise<Quote | undefined> { const [row] = await db.select().from(quotes).where(eq(quotes.id, id)); return row; }
  async createQuote(input: CreateQuoteRequest): Promise<Quote> { const [row] = await db.insert(quotes).values(input).returning(); return row; }
  async updateQuote(id: number, updates: Partial<CreateQuoteRequest>): Promise<Quote> { const [row] = await db.update(quotes).set({ ...updates, updatedAt: new Date() }).where(eq(quotes.id, id)).returning(); return row; }
  async deleteQuote(id: number): Promise<void> { await db.delete(quotes).where(eq(quotes.id, id)); }

  async listQuoteLineItems(quoteId: number): Promise<QuoteLineItem[]> {
    return await db.select().from(quoteLineItems).where(eq(quoteLineItems.quoteId, quoteId));
  }
  async createQuoteLineItem(input: CreateQuoteLineItemRequest): Promise<QuoteLineItem> { const [row] = await db.insert(quoteLineItems).values(input).returning(); return row; }
  async deleteQuoteLineItem(id: number): Promise<void> { await db.delete(quoteLineItems).where(eq(quoteLineItems.id, id)); }

  async listPipelineStageAutomations(pipelineId?: number): Promise<PipelineStageAutomation[]> {
    if (pipelineId) return await db.select().from(pipelineStageAutomations).where(eq(pipelineStageAutomations.pipelineId, pipelineId));
    return await db.select().from(pipelineStageAutomations);
  }
  async createPipelineStageAutomation(input: CreatePipelineStageAutomationRequest): Promise<PipelineStageAutomation> { const [row] = await db.insert(pipelineStageAutomations).values(input).returning(); return row; }
  async updatePipelineStageAutomation(id: number, updates: Partial<CreatePipelineStageAutomationRequest>): Promise<PipelineStageAutomation> { const [row] = await db.update(pipelineStageAutomations).set(updates).where(eq(pipelineStageAutomations.id, id)).returning(); return row; }
  async deletePipelineStageAutomation(id: number): Promise<void> { await db.delete(pipelineStageAutomations).where(eq(pipelineStageAutomations.id, id)); }

  async listAgentActions(workflowId?: number): Promise<AgentAction[]> {
    if (workflowId) return await db.select().from(agentActions).where(eq(agentActions.workflowId, workflowId));
    return await db.select().from(agentActions);
  }
  async listAgentTriggers(workflowId?: number): Promise<any[]> {
    if (workflowId) return await db.select().from(agentTriggers).where(eq(agentTriggers.workflowId, workflowId));
    return await db.select().from(agentTriggers);
  }
  async createAgentAction(input: any): Promise<AgentAction> { const [row] = await db.insert(agentActions).values(input).returning(); return row; }
  async createAgentTrigger(input: any): Promise<any> { const [row] = await db.insert(agentTriggers).values(input).returning(); return row; }
  async deleteAgentAction(id: number): Promise<void> { await db.delete(agentActions).where(eq(agentActions.id, id)); }
  async deleteAgentTrigger(id: number): Promise<void> { await db.delete(agentTriggers).where(eq(agentTriggers.id, id)); }

  async listCampaignSteps(campaignId: number): Promise<any[]> {
    return await db.select().from(campaignSteps).where(eq(campaignSteps.campaignId, campaignId)).orderBy(campaignSteps.stepOrder);
  }
  async createCampaignStep(input: any): Promise<any> { const [row] = await db.insert(campaignSteps).values(input).returning(); return row; }
  async deleteCampaignStep(id: number): Promise<void> { await db.delete(campaignSteps).where(eq(campaignSteps.id, id)); }

  async listCampaignRecipients(campaignId: number): Promise<any[]> {
    return await db.select().from(campaignRecipients).where(eq(campaignRecipients.campaignId, campaignId));
  }
  async createCampaignRecipient(input: any): Promise<any> { const [row] = await db.insert(campaignRecipients).values(input).returning(); return row; }
  async updateCampaignRecipient(id: number, updates: any): Promise<any> { const [row] = await db.update(campaignRecipients).set(updates).where(eq(campaignRecipients.id, id)).returning(); return row; }

  async listQualificationSlabs(): Promise<any[]> { return await db.select().from(qualificationSlabs); }
  async createQualificationSlab(input: any): Promise<any> { const [row] = await db.insert(qualificationSlabs).values(input).returning(); return row; }
  async updateQualificationSlab(id: number, updates: any): Promise<any> { const [row] = await db.update(qualificationSlabs).set(updates).where(eq(qualificationSlabs.id, id)).returning(); return row; }
  async deleteQualificationSlab(id: number): Promise<void> { await db.delete(qualificationSlabs).where(eq(qualificationSlabs.id, id)); }

  async listDealStageHistory(dealId: number): Promise<DealStageHistory[]> {
    return await db.select().from(dealStageHistory).where(eq(dealStageHistory.dealId, dealId)).orderBy(desc(dealStageHistory.changedAt));
  }
  async createDealStageHistory(input: CreateDealStageHistoryRequest): Promise<DealStageHistory> {
    const [row] = await db.insert(dealStageHistory).values(input).returning();
    return row;
  }

  async getCompanyByDomain(domain: string): Promise<Company | undefined> {
    const [row] = await db.select().from(companies).where(ilike(companies.domain, domain));
    return row;
  }
  async getContactByEmail(email: string): Promise<Contact | undefined> {
    const [row] = await db.select().from(contacts).where(ilike(contacts.email, email));
    return row;
  }
  async listUsers(): Promise<any[]> {
    return await db.select().from(users);
  }

  async bulkUpdateContacts(ids: number[], updates: Partial<any>): Promise<number> {
    if (ids.length === 0) return 0;
    const result = await db.update(contacts).set({ ...updates, updatedAt: new Date() }).where(inArray(contacts.id, ids)).returning();
    return result.length;
  }
  async bulkUpdateCompanies(ids: number[], updates: Partial<any>): Promise<number> {
    if (ids.length === 0) return 0;
    const result = await db.update(companies).set({ ...updates, updatedAt: new Date() }).where(inArray(companies.id, ids)).returning();
    return result.length;
  }
  async bulkUpdateDeals(ids: number[], updates: Partial<any>): Promise<number> {
    if (ids.length === 0) return 0;
    const result = await db.update(deals).set({ ...updates, updatedAt: new Date() }).where(inArray(deals.id, ids)).returning();
    return result.length;
  }
  async bulkDeleteContacts(ids: number[]): Promise<number> {
    if (ids.length === 0) return 0;
    const result = await db.delete(contacts).where(inArray(contacts.id, ids)).returning();
    return result.length;
  }
  async bulkDeleteCompanies(ids: number[]): Promise<number> {
    if (ids.length === 0) return 0;
    const result = await db.delete(companies).where(inArray(companies.id, ids)).returning();
    return result.length;
  }
  async bulkDeleteDeals(ids: number[]): Promise<number> {
    if (ids.length === 0) return 0;
    const result = await db.delete(deals).where(inArray(deals.id, ids)).returning();
    return result.length;
  }

  async listDedupCandidates(entityType?: string): Promise<CacheDedupCandidate[]> {
    if (entityType) return await db.select().from(cacheDedupCandidates).where(eq(cacheDedupCandidates.entityType, entityType));
    return await db.select().from(cacheDedupCandidates);
  }
  async createDedupCandidate(input: any): Promise<CacheDedupCandidate> {
    const [row] = await db.insert(cacheDedupCandidates).values(input).returning();
    return row;
  }
  async updateDedupCandidate(id: number, updates: any): Promise<CacheDedupCandidate> {
    const [row] = await db.update(cacheDedupCandidates).set(updates).where(eq(cacheDedupCandidates.id, id)).returning();
    return row;
  }

  async listSavedSearches(entityType?: string, workspaceId?: number | null): Promise<any[]> {
    const conditions: any[] = [];
    if (entityType) conditions.push(eq(savedSearches.entityType, entityType));
    if (workspaceId != null) conditions.push(eq(savedSearches.workspaceId, workspaceId));
    return await db.select().from(savedSearches).where(conditions.length ? and(...conditions) : undefined).orderBy(desc(savedSearches.createdAt));
  }
  async getSavedSearch(id: number): Promise<any | undefined> {
    const [row] = await db.select().from(savedSearches).where(eq(savedSearches.id, id));
    return row;
  }
  async createSavedSearch(input: any): Promise<any> {
    const [row] = await db.insert(savedSearches).values(input).returning();
    return row;
  }
  async updateSavedSearch(id: number, updates: any): Promise<any> {
    const [row] = await db.update(savedSearches).set(updates).where(eq(savedSearches.id, id)).returning();
    return row;
  }
  async deleteSavedSearch(id: number): Promise<void> {
    await db.delete(savedSearches).where(eq(savedSearches.id, id));
  }

  async listContactLists(workspaceId?: number | null): Promise<any[]> {
    const conditions: any[] = [];
    if (workspaceId != null) conditions.push(eq(contactLists.workspaceId, workspaceId));
    return await db.select().from(contactLists).where(conditions.length ? and(...conditions) : undefined).orderBy(desc(contactLists.createdAt));
  }
  async getContactList(id: number): Promise<any | undefined> {
    const [row] = await db.select().from(contactLists).where(eq(contactLists.id, id));
    return row;
  }
  async createContactList(input: any): Promise<any> {
    const [row] = await db.insert(contactLists).values(input).returning();
    return row;
  }
  async updateContactList(id: number, updates: any): Promise<any> {
    const [row] = await db.update(contactLists).set(updates).where(eq(contactLists.id, id)).returning();
    return row;
  }
  async deleteContactList(id: number): Promise<void> {
    await db.delete(contactListMembers).where(eq(contactListMembers.listId, id));
    await db.delete(contactLists).where(eq(contactLists.id, id));
  }
  async listContactListMembers(listId: number): Promise<any[]> {
    return await db.select().from(contactListMembers).where(eq(contactListMembers.listId, listId));
  }
  async addContactListMember(input: any): Promise<any> {
    const [row] = await db.insert(contactListMembers).values(input).returning();
    return row;
  }
  async removeContactListMember(listId: number, contactId: number): Promise<void> {
    await db.delete(contactListMembers).where(and(eq(contactListMembers.listId, listId), eq(contactListMembers.contactId, contactId)));
  }

  async listEmailMessages(filter?: { contactId?: number; companyId?: number; status?: string }): Promise<any[]> {
    const conditions = [];
    if (filter?.contactId) conditions.push(eq(emailMessages.contactId, filter.contactId));
    if (filter?.companyId) conditions.push(eq(emailMessages.companyId, filter.companyId));
    if (filter?.status) conditions.push(eq(emailMessages.status, filter.status));
    if (conditions.length > 0) return await db.select().from(emailMessages).where(and(...conditions)).orderBy(desc(emailMessages.createdAt));
    return await db.select().from(emailMessages).orderBy(desc(emailMessages.createdAt));
  }
  async getEmailMessage(id: number): Promise<any | undefined> {
    const [row] = await db.select().from(emailMessages).where(eq(emailMessages.id, id));
    return row;
  }
  async createEmailMessage(input: any): Promise<any> {
    const [row] = await db.insert(emailMessages).values(input).returning();
    return row;
  }
  async updateEmailMessage(id: number, updates: any): Promise<any> {
    const [row] = await db.update(emailMessages).set(updates).where(eq(emailMessages.id, id)).returning();
    return row;
  }

  async listCallRecords(filter?: { contactId?: number; companyId?: number }): Promise<any[]> {
    const conditions = [];
    if (filter?.contactId) conditions.push(eq(callRecords.contactId, filter.contactId));
    if (filter?.companyId) conditions.push(eq(callRecords.companyId, filter.companyId));
    if (conditions.length > 0) return await db.select().from(callRecords).where(and(...conditions)).orderBy(desc(callRecords.createdAt));
    return await db.select().from(callRecords).orderBy(desc(callRecords.createdAt));
  }
  async getCallRecord(id: number): Promise<any | undefined> {
    const [row] = await db.select().from(callRecords).where(eq(callRecords.id, id));
    return row;
  }
  async createCallRecord(input: any): Promise<any> {
    const [row] = await db.insert(callRecords).values(input).returning();
    return row;
  }
  async updateCallRecord(id: number, updates: any): Promise<any> {
    const [row] = await db.update(callRecords).set(updates).where(eq(callRecords.id, id)).returning();
    return row;
  }

  async updateAgentAction(id: number, updates: any): Promise<any> {
    const [row] = await db.update(agentActions).set(updates).where(eq(agentActions.id, id)).returning();
    return row;
  }
  async updateAgentTrigger(id: number, updates: any): Promise<any> {
    const [row] = await db.update(agentTriggers).set(updates).where(eq(agentTriggers.id, id)).returning();
    return row;
  }

  async listLeads(status?: string, workspaceId?: number | null): Promise<any[]> {
    const conditions: any[] = [];
    if (status) conditions.push(eq(leads.status, status));
    if (workspaceId != null) conditions.push(eq(leads.workspaceId, workspaceId));
    return await db.select().from(leads).where(conditions.length ? and(...conditions) : undefined).orderBy(desc(leads.createdAt));
  }
  async getLead(id: number): Promise<any | undefined> {
    const [row] = await db.select().from(leads).where(eq(leads.id, id));
    return row;
  }
  async createLead(input: any): Promise<any> {
    const [row] = await db.insert(leads).values(input).returning();
    return row;
  }
  async updateLead(id: number, updates: any): Promise<any> {
    const [row] = await db.update(leads).set({ ...updates, updatedAt: new Date() }).where(eq(leads.id, id)).returning();
    return row;
  }
  async deleteLead(id: number): Promise<void> {
    await db.delete(leads).where(eq(leads.id, id));
  }

  async listActivityReminders(status?: string): Promise<any[]> {
    if (status) return await db.select().from(activityReminders).where(eq(activityReminders.status, status)).orderBy(activityReminders.reminderAt);
    return await db.select().from(activityReminders).orderBy(activityReminders.reminderAt);
  }
  async createActivityReminder(input: any): Promise<any> {
    const [row] = await db.insert(activityReminders).values(input).returning();
    return row;
  }
  async updateActivityReminder(id: number, updates: any): Promise<any> {
    const [row] = await db.update(activityReminders).set(updates).where(eq(activityReminders.id, id)).returning();
    return row;
  }

  async listFileAttachments(entityType: string, entityId: number): Promise<any[]> {
    return await db.select().from(fileAttachments).where(and(eq(fileAttachments.entityType, entityType), eq(fileAttachments.entityId, entityId))).orderBy(desc(fileAttachments.createdAt));
  }
  async createFileAttachment(input: any): Promise<any> {
    const [row] = await db.insert(fileAttachments).values(input).returning();
    return row;
  }
  async deleteFileAttachment(id: number): Promise<void> {
    await db.delete(fileAttachments).where(eq(fileAttachments.id, id));
  }

  async listBookingLinks(): Promise<any[]> {
    return await db.select().from(bookingLinks).orderBy(desc(bookingLinks.createdAt));
  }
  async getBookingLink(id: number): Promise<any | undefined> {
    const [row] = await db.select().from(bookingLinks).where(eq(bookingLinks.id, id));
    return row;
  }
  async getBookingLinkBySlug(slug: string): Promise<any | undefined> {
    const [row] = await db.select().from(bookingLinks).where(eq(bookingLinks.slug, slug));
    return row;
  }
  async createBookingLink(input: any): Promise<any> {
    const [row] = await db.insert(bookingLinks).values(input).returning();
    return row;
  }
  async updateBookingLink(id: number, updates: any): Promise<any> {
    const [row] = await db.update(bookingLinks).set(updates).where(eq(bookingLinks.id, id)).returning();
    return row;
  }
  async deleteBookingLink(id: number): Promise<void> {
    await db.delete(bookingLinks).where(eq(bookingLinks.id, id));
  }

  async listBookings(bookingLinkId?: number): Promise<any[]> {
    if (bookingLinkId) return await db.select().from(bookings).where(eq(bookings.bookingLinkId, bookingLinkId)).orderBy(desc(bookings.startTime));
    return await db.select().from(bookings).orderBy(desc(bookings.startTime));
  }
  async createBooking(input: any): Promise<any> {
    const [row] = await db.insert(bookings).values(input).returning();
    return row;
  }
  async updateBooking(id: number, updates: any): Promise<any> {
    const [row] = await db.update(bookings).set(updates).where(eq(bookings.id, id)).returning();
    return row;
  }

  async listSalesGoals(status?: string, workspaceId?: number | null): Promise<any[]> {
    const conditions: any[] = [];
    if (status) conditions.push(eq(salesGoals.status, status));
    if (workspaceId != null) conditions.push(eq(salesGoals.workspaceId, workspaceId));
    return await db.select().from(salesGoals).where(conditions.length ? and(...conditions) : undefined).orderBy(desc(salesGoals.createdAt));
  }
  async getSalesGoal(id: number): Promise<any | undefined> {
    const [row] = await db.select().from(salesGoals).where(eq(salesGoals.id, id));
    return row;
  }
  async createSalesGoal(input: any): Promise<any> {
    const [row] = await db.insert(salesGoals).values(input).returning();
    return row;
  }
  async updateSalesGoal(id: number, updates: any): Promise<any> {
    const [row] = await db.update(salesGoals).set({ ...updates, updatedAt: new Date() }).where(eq(salesGoals.id, id)).returning();
    return row;
  }
  async deleteSalesGoal(id: number): Promise<void> {
    await db.delete(salesGoals).where(eq(salesGoals.id, id));
  }

  async listCustomActivityTypes(workspaceId?: number | null): Promise<any[]> {
    const conditions: any[] = [];
    if (workspaceId != null) conditions.push(eq(customActivityTypes.workspaceId, workspaceId));
    return await db.select().from(customActivityTypes).where(conditions.length ? and(...conditions) : undefined).orderBy(customActivityTypes.name);
  }
  async createCustomActivityType(input: any): Promise<any> {
    const [row] = await db.insert(customActivityTypes).values(input).returning();
    return row;
  }
  async updateCustomActivityType(id: number, updates: any): Promise<any> {
    const [row] = await db.update(customActivityTypes).set(updates).where(eq(customActivityTypes.id, id)).returning();
    return row;
  }
  async deleteCustomActivityType(id: number): Promise<void> {
    await db.delete(customActivityTypes).where(eq(customActivityTypes.id, id));
  }

  async listWebhooks(): Promise<any[]> {
    return await db.select().from(webhooks).orderBy(desc(webhooks.createdAt));
  }
  async listWebhooksByWorkspace(workspaceId: number): Promise<any[]> {
    return await db.select().from(webhooks).where(eq(webhooks.workspaceId, workspaceId)).orderBy(desc(webhooks.createdAt));
  }
  async getWebhook(id: number): Promise<any | undefined> {
    const [row] = await db.select().from(webhooks).where(eq(webhooks.id, id));
    return row;
  }
  async getWebhookByPath(path: string): Promise<any | undefined> {
    const [row] = await db.select().from(webhooks).where(and(eq(webhooks.path, path), eq(webhooks.isActive, true)));
    return row;
  }
  async createWebhook(input: any): Promise<any> {
    const [row] = await db.insert(webhooks).values(input).returning();
    return row;
  }
  async updateWebhook(id: number, updates: any): Promise<any> {
    const [row] = await db.update(webhooks).set(updates).where(eq(webhooks.id, id)).returning();
    return row;
  }
  async deleteWebhook(id: number): Promise<void> {
    await db.delete(webhooks).where(eq(webhooks.id, id));
  }

  async listWebhookDeliveries(webhookId: number): Promise<any[]> {
    return await db.select().from(webhookDeliveries).where(eq(webhookDeliveries.webhookId, webhookId)).orderBy(desc(webhookDeliveries.deliveredAt));
  }
  async createWebhookDelivery(input: any): Promise<any> {
    const [row] = await db.insert(webhookDeliveries).values(input).returning();
    return row;
  }

  async listTableRegistry(): Promise<any[]> {
    return await db.select().from(webhookTableRegistry).orderBy(webhookTableRegistry.category, webhookTableRegistry.displayName);
  }
  async getTableRegistry(tableName: string): Promise<any | undefined> {
    const [row] = await db.select().from(webhookTableRegistry).where(eq(webhookTableRegistry.tableName, tableName));
    return row;
  }
  async upsertTableRegistry(entry: any): Promise<any> {
    const existing = await this.getTableRegistry(entry.tableName);
    if (existing) {
      const [row] = await db.update(webhookTableRegistry).set(entry).where(eq(webhookTableRegistry.tableName, entry.tableName)).returning();
      return row;
    }
    const [row] = await db.insert(webhookTableRegistry).values(entry).returning();
    return row;
  }

  async getWebhooksByTableAndEvent(tableName: string, event: string): Promise<any[]> {
    const all = await db.select().from(webhooks).where(
      and(
        eq(webhooks.isActive, true),
        eq(webhooks.direction, "outgoing"),
        eq(webhooks.targetTable, tableName),
      )
    );
    return all.filter(w => w.events && w.events.includes(event));
  }

  async listCustomReports(workspaceId?: number | null): Promise<any[]> {
    const conditions: any[] = [];
    if (workspaceId != null) conditions.push(eq(customReports.workspaceId, workspaceId));
    return await db.select().from(customReports).where(conditions.length ? and(...conditions) : undefined).orderBy(desc(customReports.createdAt));
  }
  async getCustomReport(id: number): Promise<any | undefined> {
    const [row] = await db.select().from(customReports).where(eq(customReports.id, id));
    return row;
  }
  async createCustomReport(input: any): Promise<any> {
    const [row] = await db.insert(customReports).values(input).returning();
    return row;
  }
  async updateCustomReport(id: number, updates: any): Promise<any> {
    const [row] = await db.update(customReports).set({ ...updates, updatedAt: new Date() }).where(eq(customReports.id, id)).returning();
    return row;
  }
  async deleteCustomReport(id: number): Promise<void> {
    await db.delete(customReports).where(eq(customReports.id, id));
  }

  async listDashboards(workspaceId?: number | null): Promise<any[]> {
    const conditions: any[] = [];
    if (workspaceId != null) conditions.push(eq(dashboards.workspaceId, workspaceId));
    return await db.select().from(dashboards).where(conditions.length ? and(...conditions) : undefined).orderBy(desc(dashboards.createdAt));
  }
  async getDashboard(id: number): Promise<any | undefined> {
    const [row] = await db.select().from(dashboards).where(eq(dashboards.id, id));
    return row;
  }
  async createDashboard(input: any): Promise<any> {
    const [row] = await db.insert(dashboards).values(input).returning();
    return row;
  }
  async updateDashboard(id: number, updates: any): Promise<any> {
    const [row] = await db.update(dashboards).set(updates).where(eq(dashboards.id, id)).returning();
    return row;
  }
  async deleteDashboard(id: number): Promise<void> {
    await db.delete(dashboards).where(eq(dashboards.id, id));
  }

  async listLandingPages(workspaceId?: number | null): Promise<any[]> {
    const conditions: any[] = [];
    if (workspaceId != null) conditions.push(eq(landingPages.workspaceId, workspaceId));
    return await db.select().from(landingPages).where(conditions.length ? and(...conditions) : undefined).orderBy(desc(landingPages.createdAt));
  }
  async getLandingPage(id: number): Promise<any | undefined> {
    const [row] = await db.select().from(landingPages).where(eq(landingPages.id, id));
    return row;
  }
  async createLandingPage(input: any): Promise<any> {
    const [row] = await db.insert(landingPages).values(input).returning();
    return row;
  }
  async updateLandingPage(id: number, updates: any): Promise<any> {
    const [row] = await db.update(landingPages).set({ ...updates, updatedAt: new Date() }).where(eq(landingPages.id, id)).returning();
    return row;
  }
  async deleteLandingPage(id: number): Promise<void> {
    await db.delete(landingPages).where(eq(landingPages.id, id));
  }

  async listCustomerJourneys(workspaceId?: number | null): Promise<any[]> {
    const conditions: any[] = [];
    if (workspaceId != null) conditions.push(eq(customerJourneys.workspaceId, workspaceId));
    return await db.select().from(customerJourneys).where(conditions.length ? and(...conditions) : undefined).orderBy(desc(customerJourneys.createdAt));
  }
  async getCustomerJourney(id: number): Promise<any | undefined> {
    const [row] = await db.select().from(customerJourneys).where(eq(customerJourneys.id, id));
    return row;
  }
  async createCustomerJourney(input: any): Promise<any> {
    const [row] = await db.insert(customerJourneys).values(input).returning();
    return row;
  }
  async updateCustomerJourney(id: number, updates: any): Promise<any> {
    const [row] = await db.update(customerJourneys).set({ ...updates, updatedAt: new Date() }).where(eq(customerJourneys.id, id)).returning();
    return row;
  }
  async deleteCustomerJourney(id: number): Promise<void> {
    await db.delete(customerJourneys).where(eq(customerJourneys.id, id));
  }

  async listJourneySteps(journeyId: number): Promise<any[]> {
    return await db.select().from(journeySteps).where(eq(journeySteps.journeyId, journeyId)).orderBy(journeySteps.position);
  }
  async createJourneyStep(input: any): Promise<any> {
    const [row] = await db.insert(journeySteps).values(input).returning();
    return row;
  }
  async updateJourneyStep(id: number, updates: any): Promise<any> {
    const [row] = await db.update(journeySteps).set(updates).where(eq(journeySteps.id, id)).returning();
    return row;
  }
  async deleteJourneyStep(id: number): Promise<void> {
    await db.delete(journeySteps).where(eq(journeySteps.id, id));
  }

  async listTags(workspaceId?: number | null): Promise<any[]> {
    const conditions: any[] = [];
    if (workspaceId != null) conditions.push(eq(tags.workspaceId, workspaceId));
    return await db.select().from(tags).where(conditions.length ? and(...conditions) : undefined).orderBy(tags.name);
  }
  async getTag(id: number): Promise<any | undefined> {
    const [row] = await db.select().from(tags).where(eq(tags.id, id));
    return row;
  }
  async createTag(input: any): Promise<any> {
    const [row] = await db.insert(tags).values(input).returning();
    return row;
  }
  async updateTag(id: number, updates: any): Promise<any> {
    const [row] = await db.update(tags).set(updates).where(eq(tags.id, id)).returning();
    return row;
  }
  async deleteTag(id: number): Promise<void> {
    await db.delete(tags).where(eq(tags.id, id));
  }

  async listContactTags(contactId: number): Promise<any[]> {
    return await db.select().from(contactTags).where(eq(contactTags.contactId, contactId));
  }
  async addContactTag(input: any): Promise<any> {
    const [row] = await db.insert(contactTags).values(input).returning();
    return row;
  }
  async removeContactTag(contactId: number, tagId: number): Promise<void> {
    await db.delete(contactTags).where(and(eq(contactTags.contactId, contactId), eq(contactTags.tagId, tagId)));
  }

  async listInterestGroups(workspaceId?: number | null): Promise<any[]> {
    const conditions: any[] = [];
    if (workspaceId != null) conditions.push(eq(interestGroups.workspaceId, workspaceId));
    return await db.select().from(interestGroups).where(conditions.length ? and(...conditions) : undefined).orderBy(interestGroups.displayOrder);
  }
  async getInterestGroup(id: number): Promise<any | undefined> {
    const [row] = await db.select().from(interestGroups).where(eq(interestGroups.id, id));
    return row;
  }
  async createInterestGroup(input: any): Promise<any> {
    const [row] = await db.insert(interestGroups).values(input).returning();
    return row;
  }
  async updateInterestGroup(id: number, updates: any): Promise<any> {
    const [row] = await db.update(interestGroups).set(updates).where(eq(interestGroups.id, id)).returning();
    return row;
  }
  async deleteInterestGroup(id: number): Promise<void> {
    await db.delete(interestGroups).where(eq(interestGroups.id, id));
  }

  async listContactGroups(contactId: number): Promise<any[]> {
    return await db.select().from(contactGroups).where(eq(contactGroups.contactId, contactId));
  }
  async addContactGroup(input: any): Promise<any> {
    const [row] = await db.insert(contactGroups).values(input).returning();
    return row;
  }
  async removeContactGroup(contactId: number, groupId: number): Promise<void> {
    await db.delete(contactGroups).where(and(eq(contactGroups.contactId, contactId), eq(contactGroups.groupId, groupId)));
  }

  async listSignupForms(workspaceId?: number | null): Promise<any[]> {
    const conditions: any[] = [];
    if (workspaceId != null) conditions.push(eq(signupForms.workspaceId, workspaceId));
    return await db.select().from(signupForms).where(conditions.length ? and(...conditions) : undefined).orderBy(desc(signupForms.createdAt));
  }
  async getSignupForm(id: number): Promise<any | undefined> {
    const [row] = await db.select().from(signupForms).where(eq(signupForms.id, id));
    return row;
  }
  async createSignupForm(input: any): Promise<any> {
    const [row] = await db.insert(signupForms).values(input).returning();
    return row;
  }
  async updateSignupForm(id: number, updates: any): Promise<any> {
    const [row] = await db.update(signupForms).set(updates).where(eq(signupForms.id, id)).returning();
    return row;
  }
  async deleteSignupForm(id: number): Promise<void> {
    await db.delete(signupForms).where(eq(signupForms.id, id));
  }

  async listConnectedApps(workspaceId?: number | null): Promise<any[]> {
    const conditions: any[] = [];
    if (workspaceId != null) conditions.push(eq(connectedApps.workspaceId, workspaceId));
    return await db.select().from(connectedApps).where(conditions.length ? and(...conditions) : undefined).orderBy(desc(connectedApps.createdAt));
  }
  async getConnectedApp(id: number): Promise<any | undefined> {
    const [row] = await db.select().from(connectedApps).where(eq(connectedApps.id, id));
    return row;
  }
  async createConnectedApp(input: any): Promise<any> {
    const [row] = await db.insert(connectedApps).values(input).returning();
    return row;
  }
  async updateConnectedApp(id: number, updates: any): Promise<any> {
    const [row] = await db.update(connectedApps).set(updates).where(eq(connectedApps.id, id)).returning();
    return row;
  }
  async deleteConnectedApp(id: number): Promise<void> {
    await db.delete(connectedApps).where(eq(connectedApps.id, id));
  }

  async listEcommerceStores(workspaceId?: number | null): Promise<any[]> {
    const conditions: any[] = [];
    if (workspaceId != null) conditions.push(eq(ecommerceStores.workspaceId, workspaceId));
    return await db.select().from(ecommerceStores).where(conditions.length ? and(...conditions) : undefined).orderBy(desc(ecommerceStores.createdAt));
  }
  async getEcommerceStore(id: number): Promise<any | undefined> {
    const [row] = await db.select().from(ecommerceStores).where(eq(ecommerceStores.id, id));
    return row;
  }
  async createEcommerceStore(input: any): Promise<any> {
    const [row] = await db.insert(ecommerceStores).values(input).returning();
    return row;
  }
  async updateEcommerceStore(id: number, updates: any): Promise<any> {
    const [row] = await db.update(ecommerceStores).set(updates).where(eq(ecommerceStores.id, id)).returning();
    return row;
  }
  async deleteEcommerceStore(id: number): Promise<void> {
    await db.delete(ecommerceStores).where(eq(ecommerceStores.id, id));
  }

  async listEcommerceProducts(storeId?: number): Promise<any[]> {
    if (storeId) return await db.select().from(ecommerceProducts).where(eq(ecommerceProducts.storeId, storeId)).orderBy(desc(ecommerceProducts.createdAt));
    return await db.select().from(ecommerceProducts).orderBy(desc(ecommerceProducts.createdAt));
  }
  async getEcommerceProduct(id: number): Promise<any | undefined> {
    const [row] = await db.select().from(ecommerceProducts).where(eq(ecommerceProducts.id, id));
    return row;
  }
  async createEcommerceProduct(input: any): Promise<any> {
    const [row] = await db.insert(ecommerceProducts).values(input).returning();
    return row;
  }
  async updateEcommerceProduct(id: number, updates: any): Promise<any> {
    const [row] = await db.update(ecommerceProducts).set(updates).where(eq(ecommerceProducts.id, id)).returning();
    return row;
  }
  async deleteEcommerceProduct(id: number): Promise<void> {
    await db.delete(ecommerceProducts).where(eq(ecommerceProducts.id, id));
  }

  async listEcommerceOrders(storeId?: number, contactId?: number): Promise<any[]> {
    if (storeId) return await db.select().from(ecommerceOrders).where(eq(ecommerceOrders.storeId, storeId)).orderBy(desc(ecommerceOrders.createdAt));
    if (contactId) return await db.select().from(ecommerceOrders).where(eq(ecommerceOrders.contactId, contactId)).orderBy(desc(ecommerceOrders.createdAt));
    return await db.select().from(ecommerceOrders).orderBy(desc(ecommerceOrders.createdAt));
  }
  async getEcommerceOrder(id: number): Promise<any | undefined> {
    const [row] = await db.select().from(ecommerceOrders).where(eq(ecommerceOrders.id, id));
    return row;
  }
  async createEcommerceOrder(input: any): Promise<any> {
    const [row] = await db.insert(ecommerceOrders).values(input).returning();
    return row;
  }
  async updateEcommerceOrder(id: number, updates: any): Promise<any> {
    const [row] = await db.update(ecommerceOrders).set(updates).where(eq(ecommerceOrders.id, id)).returning();
    return row;
  }
  async deleteEcommerceOrder(id: number): Promise<void> {
    await db.delete(ecommerceOrders).where(eq(ecommerceOrders.id, id));
  }

  async listAbandonedCarts(storeId?: number): Promise<any[]> {
    if (storeId) return await db.select().from(abandonedCarts).where(eq(abandonedCarts.storeId, storeId)).orderBy(desc(abandonedCarts.abandonedAt));
    return await db.select().from(abandonedCarts).orderBy(desc(abandonedCarts.abandonedAt));
  }
  async getAbandonedCart(id: number): Promise<any | undefined> {
    const [row] = await db.select().from(abandonedCarts).where(eq(abandonedCarts.id, id));
    return row;
  }
  async createAbandonedCart(input: any): Promise<any> {
    const [row] = await db.insert(abandonedCarts).values(input).returning();
    return row;
  }
  async updateAbandonedCart(id: number, updates: any): Promise<any> {
    const [row] = await db.update(abandonedCarts).set(updates).where(eq(abandonedCarts.id, id)).returning();
    return row;
  }
  async deleteAbandonedCart(id: number): Promise<void> {
    await db.delete(abandonedCarts).where(eq(abandonedCarts.id, id));
  }

  async getEmailDomain(id: number): Promise<any | undefined> {
    const [row] = await db.select().from(emailDomains).where(eq(emailDomains.id, id));
    return row;
  }
  async updateEmailDomain(id: number, updates: any): Promise<any> {
    const [row] = await db.update(emailDomains).set(updates).where(eq(emailDomains.id, id)).returning();
    return row;
  }
  async listEmailDomains(): Promise<any[]> {
    return await db.select().from(emailDomains).orderBy(desc(emailDomains.createdAt));
  }
  async createEmailDomain(input: any): Promise<any> {
    const [row] = await db.insert(emailDomains).values(input).returning();
    return row;
  }
  async deleteEmailDomain(id: number): Promise<void> {
    await db.delete(emailDomains).where(eq(emailDomains.id, id));
  }

  // Cold Calling
  async listColdCallProspects(filters?: { status?: string; assignedTelecallerId?: string; priority?: string; source?: string }): Promise<any[]> {
    let query = db.select().from(coldCallProspects).orderBy(desc(coldCallProspects.createdAt));
    const conditions: any[] = [];
    if (filters?.status) conditions.push(eq(coldCallProspects.status, filters.status));
    if (filters?.assignedTelecallerId) conditions.push(eq(coldCallProspects.assignedTelecallerId, filters.assignedTelecallerId));
    if (filters?.priority) conditions.push(eq(coldCallProspects.priority, filters.priority));
    if (filters?.source) conditions.push(eq(coldCallProspects.source, filters.source));
    if (conditions.length > 0) return await db.select().from(coldCallProspects).where(and(...conditions)).orderBy(desc(coldCallProspects.createdAt));
    return await query;
  }
  async getColdCallProspect(id: number): Promise<any | undefined> {
    const [row] = await db.select().from(coldCallProspects).where(eq(coldCallProspects.id, id));
    return row;
  }
  async getColdCallProspectByContactId(contactId: number): Promise<any | undefined> {
    const [row] = await db.select().from(coldCallProspects).where(eq(coldCallProspects.contactId, contactId));
    return row;
  }
  async createColdCallProspect(input: any): Promise<any> {
    const [row] = await db.insert(coldCallProspects).values(input).returning();
    return row;
  }
  async updateColdCallProspect(id: number, updates: any): Promise<any> {
    const [row] = await db.update(coldCallProspects).set({ ...updates, updatedAt: new Date() }).where(eq(coldCallProspects.id, id)).returning();
    return row;
  }
  async deleteColdCallProspect(id: number): Promise<void> {
    await db.delete(coldCallLogs).where(eq(coldCallLogs.prospectId, id));
    await db.delete(coldCallProspects).where(eq(coldCallProspects.id, id));
  }

  async listColdCallLogs(prospectId: number): Promise<any[]> {
    return await db.select().from(coldCallLogs).where(eq(coldCallLogs.prospectId, prospectId)).orderBy(desc(coldCallLogs.callDate));
  }
  async getColdCallLog(id: number): Promise<any | undefined> {
    const [row] = await db.select().from(coldCallLogs).where(eq(coldCallLogs.id, id));
    return row;
  }
  async createColdCallLog(input: any): Promise<any> {
    const [row] = await db.insert(coldCallLogs).values(input).returning();
    const prospect = await this.getColdCallProspect(input.prospectId);
    if (prospect) {
      const isConnected = ["connected", "meeting_booked"].includes(input.outcome);
      const updates: any = {
        totalAttempts: prospect.totalAttempts + 1,
        lastAttemptAt: new Date(),
        lastOutcome: input.outcome,
      };
      if (isConnected) updates.totalConnected = prospect.totalConnected + 1;
      if (input.outcome === "meeting_booked") updates.status = "meeting_booked";
      else if (input.outcome === "not_interested") updates.status = "not_interested";
      else if (input.outcome === "do_not_call") updates.status = "do_not_call";
      else if (prospect.status === "new") updates.status = "in_progress";
      if (input.followUpDate) updates.nextFollowUpAt = input.followUpDate;
      await this.updateColdCallProspect(input.prospectId, updates);
    }
    return row;
  }
  async updateColdCallLog(id: number, updates: any): Promise<any> {
    const [row] = await db.update(coldCallLogs).set(updates).where(eq(coldCallLogs.id, id)).returning();
    return row;
  }

  async listTelecallerPerformance(telecallerId?: string): Promise<any[]> {
    if (telecallerId) return await db.select().from(telecallerPerformance).where(eq(telecallerPerformance.telecallerId, telecallerId)).orderBy(desc(telecallerPerformance.periodEnd));
    return await db.select().from(telecallerPerformance).orderBy(desc(telecallerPerformance.periodEnd));
  }
  async recalculateTelecallerPerformance(telecallerId: string, periodStart: Date, periodEnd: Date): Promise<any> {
    const logs = await db.select().from(coldCallLogs)
      .where(and(
        eq(coldCallLogs.telecallerId, telecallerId),
        sql`${coldCallLogs.callDate} >= ${periodStart}`,
        sql`${coldCallLogs.callDate} <= ${periodEnd}`
      ));
    const totalCalls = logs.length;
    const totalConnected = logs.filter(l => ["connected", "meeting_booked"].includes(l.outcome)).length;
    const totalMeetingsBooked = logs.filter(l => l.outcome === "meeting_booked").length;
    const totalDuration = logs.reduce((sum, l) => sum + (l.duration || 0), 0);
    const avgCallDuration = totalCalls > 0 ? Math.round(totalDuration / totalCalls) : 0;
    const connectRate = totalCalls > 0 ? totalConnected / totalCalls : 0;
    const meetingConversionRate = totalCalls > 0 ? totalMeetingsBooked / totalCalls : 0;
    const days = Math.max(1, Math.ceil((periodEnd.getTime() - periodStart.getTime()) / (1000 * 60 * 60 * 24)));
    const callsPerDay = totalCalls / days;
    const existing = await db.select().from(telecallerPerformance)
      .where(and(
        eq(telecallerPerformance.telecallerId, telecallerId),
        sql`${telecallerPerformance.periodStart} = ${periodStart}`,
        sql`${telecallerPerformance.periodEnd} = ${periodEnd}`
      ));
    if (existing.length > 0) {
      const [row] = await db.update(telecallerPerformance).set({ totalCalls, totalConnected, totalMeetingsBooked, avgCallDuration, connectRate, meetingConversionRate, callsPerDay, updatedAt: new Date() }).where(eq(telecallerPerformance.id, existing[0].id)).returning();
      return row;
    }
    const [row] = await db.insert(telecallerPerformance).values({ telecallerId, periodStart, periodEnd, totalCalls, totalConnected, totalMeetingsBooked, avgCallDuration, connectRate, meetingConversionRate, callsPerDay }).returning();
    return row;
  }

  // Meetings
  async listMeetingProspects(filters?: { status?: string; meetingType?: string; assignedRepId?: string }): Promise<any[]> {
    const conditions: any[] = [];
    if (filters?.status) conditions.push(eq(meetingProspects.status, filters.status));
    if (filters?.meetingType) conditions.push(eq(meetingProspects.meetingType, filters.meetingType));
    if (filters?.assignedRepId) conditions.push(eq(meetingProspects.assignedRepId, filters.assignedRepId));
    if (conditions.length > 0) return await db.select().from(meetingProspects).where(and(...conditions)).orderBy(desc(meetingProspects.createdAt));
    return await db.select().from(meetingProspects).orderBy(desc(meetingProspects.createdAt));
  }
  async getMeetingProspect(id: number): Promise<any | undefined> {
    const [row] = await db.select().from(meetingProspects).where(eq(meetingProspects.id, id));
    return row;
  }
  async createMeetingProspect(input: any): Promise<any> {
    const [row] = await db.insert(meetingProspects).values(input).returning();
    return row;
  }
  async updateMeetingProspect(id: number, updates: any): Promise<any> {
    const [row] = await db.update(meetingProspects).set({ ...updates, updatedAt: new Date() }).where(eq(meetingProspects.id, id)).returning();
    return row;
  }
  async deleteMeetingProspect(id: number): Promise<void> {
    await db.delete(meetingLogs).where(eq(meetingLogs.meetingProspectId, id));
    await db.delete(meetingProspects).where(eq(meetingProspects.id, id));
  }

  async listMeetingLogs(meetingProspectId: number): Promise<any[]> {
    return await db.select().from(meetingLogs).where(eq(meetingLogs.meetingProspectId, meetingProspectId)).orderBy(desc(meetingLogs.meetingDate));
  }
  async getMeetingLog(id: number): Promise<any | undefined> {
    const [row] = await db.select().from(meetingLogs).where(eq(meetingLogs.id, id));
    return row;
  }
  async createMeetingLog(input: any): Promise<any> {
    const [row] = await db.insert(meetingLogs).values(input).returning();
    const prospect = await this.getMeetingProspect(input.meetingProspectId);
    if (prospect) {
      const updates: any = {
        totalAttempts: prospect.totalAttempts + 1,
        lastMeetingAt: new Date(),
        lastOutcome: input.outcome,
      };
      if (input.outcome === "completed") updates.completedMeetings = prospect.completedMeetings + 1;
      if (input.outcome === "no_show") updates.status = "no_show";
      else if (input.outcome === "rescheduled") updates.status = "rescheduled";
      else if (input.outcome === "cancelled") updates.status = "cancelled";
      else if (input.outcome === "completed") updates.status = "completed";
      else if (input.outcome === "proposal_requested") {
        updates.status = "proposal_requested";
        updates.proposalRequested = true;
        updates.proposalRequestedAt = new Date();
      }
      await this.updateMeetingProspect(input.meetingProspectId, updates);
    }
    return row;
  }
  async updateMeetingLog(id: number, updates: any): Promise<any> {
    const [row] = await db.update(meetingLogs).set(updates).where(eq(meetingLogs.id, id)).returning();
    return row;
  }

  async listRepMeetingPerformance(repId?: string): Promise<any[]> {
    if (repId) return await db.select().from(repMeetingPerformance).where(eq(repMeetingPerformance.repId, repId)).orderBy(desc(repMeetingPerformance.periodEnd));
    return await db.select().from(repMeetingPerformance).orderBy(desc(repMeetingPerformance.periodEnd));
  }
  async recalculateRepPerformance(repId: string, periodStart: Date, periodEnd: Date): Promise<any> {
    const logs = await db.select().from(meetingLogs)
      .where(and(
        eq(meetingLogs.repId, repId),
        sql`${meetingLogs.meetingDate} >= ${periodStart}`,
        sql`${meetingLogs.meetingDate} <= ${periodEnd}`
      ));
    const totalMeetings = logs.length;
    const completedMeetings = logs.filter(l => l.outcome === "completed" || l.outcome === "proposal_requested").length;
    const noShows = logs.filter(l => l.outcome === "no_show").length;
    const proposalsGenerated = logs.filter(l => l.outcome === "proposal_requested").length;
    const totalDuration = logs.reduce((sum, l) => sum + (l.duration || 0), 0);
    const avgMeetingDuration = totalMeetings > 0 ? Math.round(totalDuration / totalMeetings) : 0;
    const completionRate = totalMeetings > 0 ? completedMeetings / totalMeetings : 0;
    const proposalConversionRate = completedMeetings > 0 ? proposalsGenerated / completedMeetings : 0;
    const existing = await db.select().from(repMeetingPerformance)
      .where(and(
        eq(repMeetingPerformance.repId, repId),
        sql`${repMeetingPerformance.periodStart} = ${periodStart}`,
        sql`${repMeetingPerformance.periodEnd} = ${periodEnd}`
      ));
    if (existing.length > 0) {
      const [row] = await db.update(repMeetingPerformance).set({ totalMeetings, completedMeetings, noShows, proposalsGenerated, avgMeetingDuration, completionRate, proposalConversionRate, updatedAt: new Date() }).where(eq(repMeetingPerformance.id, existing[0].id)).returning();
      return row;
    }
    const [row] = await db.insert(repMeetingPerformance).values({ repId, periodStart, periodEnd, totalMeetings, completedMeetings, noShows, proposalsGenerated, avgMeetingDuration, completionRate, proposalConversionRate }).returning();
    return row;
  }

  async getUserById(id: string): Promise<User | undefined> {
    const [row] = await db.select().from(users).where(eq(users.id, id));
    return row;
  }
  async getUserByEmail(email: string): Promise<User | undefined> {
    const [row] = await db.select().from(users).where(eq(users.email, email));
    return row;
  }
  async getUserByUsername(username: string): Promise<User | undefined> {
    const [row] = await db.select().from(users).where(eq(users.username, username));
    return row;
  }
  async getUserByGoogleId(googleId: string): Promise<User | undefined> {
    const [row] = await db.select().from(users).where(eq(users.googleId, googleId));
    return row;
  }
  async createAuthUser(data: { email: string; password?: string | null; displayName?: string | null; authProvider?: string; googleId?: string | null; avatarUrl?: string | null }): Promise<User> {
    const [row] = await db.insert(users).values({
      email: data.email,
      password: data.password || null,
      displayName: data.displayName || null,
      authProvider: data.authProvider || "local",
      googleId: data.googleId || null,
      avatarUrl: data.avatarUrl || null,
    }).returning();
    return row;
  }
  async updateAuthUser(id: string, data: Partial<User>): Promise<User> {
    const [row] = await db.update(users).set({ ...data, updatedAt: new Date() }).where(eq(users.id, id)).returning();
    return row;
  }
  async setOtp(userId: string, code: string, expiresAt: Date): Promise<void> {
    await db.update(users).set({ otpCode: code, otpExpiresAt: expiresAt }).where(eq(users.id, userId));
  }
  async verifyOtp(userId: string, code: string): Promise<boolean> {
    const user = await this.getUserById(userId);
    if (!user || !user.otpCode || !user.otpExpiresAt) return false;
    if (user.otpCode !== code) return false;
    if (new Date() > user.otpExpiresAt) return false;
    await db.update(users).set({ otpCode: null, otpExpiresAt: null, emailVerified: true }).where(eq(users.id, userId));
    return true;
  }

  async createWorkspace(data: { name: string; slug: string; ownerId: string }): Promise<Workspace> {
    const [row] = await db.insert(workspaces).values(data).returning();
    return row;
  }
  async getWorkspace(id: number): Promise<Workspace | undefined> {
    const [row] = await db.select().from(workspaces).where(eq(workspaces.id, id));
    return row;
  }
  async getWorkspacesByUserId(userId: string): Promise<Workspace[]> {
    const members = await db.select().from(workspaceMembers).where(and(eq(workspaceMembers.userId, userId), eq(workspaceMembers.status, "active")));
    if (members.length === 0) return [];
    const wsIds = members.map(m => m.workspaceId);
    return await db.select().from(workspaces).where(inArray(workspaces.id, wsIds));
  }
  async updateWorkspace(id: number, updates: Partial<Workspace>): Promise<Workspace> {
    const [row] = await db.update(workspaces).set({ ...updates, updatedAt: new Date() }).where(eq(workspaces.id, id)).returning();
    return row;
  }
  async deleteWorkspace(id: number): Promise<void> {
    await db.delete(workspaces).where(eq(workspaces.id, id));
  }

  async addWorkspaceMember(data: { workspaceId: number; userId: string; role: string; invitedBy?: string }): Promise<WorkspaceMember> {
    const [row] = await db.insert(workspaceMembers).values({
      workspaceId: data.workspaceId,
      userId: data.userId,
      role: data.role,
      invitedBy: data.invitedBy || null,
      joinedAt: new Date(),
      status: "active",
    }).returning();
    return row;
  }
  async getWorkspaceMembers(workspaceId: number): Promise<WorkspaceMember[]> {
    return await db.select().from(workspaceMembers).where(eq(workspaceMembers.workspaceId, workspaceId));
  }
  async getWorkspaceMember(workspaceId: number, userId: string): Promise<WorkspaceMember | undefined> {
    const [row] = await db.select().from(workspaceMembers).where(and(eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.userId, userId)));
    return row;
  }
  async getWorkspaceMemberships(userId: string): Promise<WorkspaceMember[]> {
    return await db.select().from(workspaceMembers).where(and(eq(workspaceMembers.userId, userId), eq(workspaceMembers.status, "active")));
  }
  async updateMemberRole(workspaceId: number, userId: string, role: string): Promise<WorkspaceMember> {
    const [row] = await db.update(workspaceMembers).set({ role }).where(and(eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.userId, userId))).returning();
    return row;
  }
  async removeWorkspaceMember(workspaceId: number, userId: string): Promise<void> {
    await db.delete(workspaceMembers).where(and(eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.userId, userId)));
  }

  async createInvite(data: { workspaceId: number; email: string; role: string; invitedBy: string; token: string; expiresAt: Date }): Promise<WorkspaceInvite> {
    const [row] = await db.insert(workspaceInvites).values(data).returning();
    return row;
  }
  async getInviteByToken(token: string): Promise<WorkspaceInvite | undefined> {
    const [row] = await db.select().from(workspaceInvites).where(eq(workspaceInvites.token, token));
    return row;
  }
  async getInvitesByWorkspace(workspaceId: number): Promise<WorkspaceInvite[]> {
    return await db.select().from(workspaceInvites).where(and(eq(workspaceInvites.workspaceId, workspaceId), isNull(workspaceInvites.acceptedAt)));
  }
  async acceptInvite(token: string, acceptedAt: Date): Promise<WorkspaceInvite> {
    const [row] = await db.update(workspaceInvites).set({ acceptedAt }).where(eq(workspaceInvites.token, token)).returning();
    return row;
  }

  async listDocuments(workspaceId?: number | null): Promise<Document[]> {
    const conditions: any[] = [];
    if (workspaceId != null) conditions.push(eq(documents.workspaceId, workspaceId));
    return await db.select().from(documents).where(conditions.length ? and(...conditions) : undefined).orderBy(desc(documents.createdAt));
  }
  async getDocument(id: number): Promise<Document | undefined> {
    const [row] = await db.select().from(documents).where(eq(documents.id, id));
    return row;
  }
  async createDocument(input: InsertDocument): Promise<Document> {
    const [row] = await db.insert(documents).values(input).returning();
    return row;
  }
  async updateDocument(id: number, updates: Partial<InsertDocument>): Promise<Document> {
    const [row] = await db.update(documents).set({ ...updates, updatedAt: new Date() }).where(eq(documents.id, id)).returning();
    return row;
  }
  async deleteDocument(id: number): Promise<void> {
    await db.delete(documents).where(eq(documents.id, id));
  }

  async listDocumentAssociations(documentId: number): Promise<DocumentAssociation[]> {
    return await db.select().from(documentAssociations).where(eq(documentAssociations.documentId, documentId));
  }
  async createDocumentAssociation(input: InsertDocumentAssociation): Promise<DocumentAssociation> {
    const [row] = await db.insert(documentAssociations).values(input).returning();
    return row;
  }
  async deleteDocumentAssociation(id: number): Promise<void> {
    await db.delete(documentAssociations).where(eq(documentAssociations.id, id));
  }

  async listDocumentViews(documentId: number): Promise<DocumentView[]> {
    return await db.select().from(documentViews).where(eq(documentViews.documentId, documentId));
  }
  async createDocumentView(input: InsertDocumentView): Promise<DocumentView> {
    const [row] = await db.insert(documentViews).values(input).returning();
    return row;
  }

  async listDocumentSignatures(documentId: number): Promise<DocumentSignature[]> {
    return await db.select().from(documentSignatures).where(eq(documentSignatures.documentId, documentId));
  }
  async getDocumentSignature(id: number): Promise<DocumentSignature | undefined> {
    const [row] = await db.select().from(documentSignatures).where(eq(documentSignatures.id, id));
    return row;
  }
  async createDocumentSignature(input: InsertDocumentSignature): Promise<DocumentSignature> {
    const [row] = await db.insert(documentSignatures).values(input).returning();
    return row;
  }
  async updateDocumentSignature(id: number, updates: Partial<InsertDocumentSignature>): Promise<DocumentSignature> {
    const [row] = await db.update(documentSignatures).set(updates).where(eq(documentSignatures.id, id)).returning();
    return row;
  }

  async listPropertyGroups(entityType?: string, workspaceId?: number | null): Promise<PropertyGroup[]> {
    const conditions: any[] = [];
    if (entityType) conditions.push(eq(propertyGroups.entityType, entityType));
    if (workspaceId != null) conditions.push(eq(propertyGroups.workspaceId, workspaceId));
    return await db.select().from(propertyGroups).where(conditions.length ? and(...conditions) : undefined);
  }
  async createPropertyGroup(input: InsertPropertyGroup): Promise<PropertyGroup> {
    const [row] = await db.insert(propertyGroups).values(input).returning();
    return row;
  }
  async deletePropertyGroup(id: number): Promise<void> {
    await db.delete(propertyGroups).where(eq(propertyGroups.id, id));
  }

  async listCustomProperties(entityType?: string, workspaceId?: number | null): Promise<CustomProperty[]> {
    const conditions: any[] = [];
    if (entityType) conditions.push(eq(customProperties.entityType, entityType));
    if (workspaceId != null) conditions.push(eq(customProperties.workspaceId, workspaceId));
    return await db.select().from(customProperties).where(conditions.length ? and(...conditions) : undefined);
  }
  async getCustomProperty(id: number): Promise<CustomProperty | undefined> {
    const [row] = await db.select().from(customProperties).where(eq(customProperties.id, id));
    return row;
  }
  async createCustomProperty(input: InsertCustomProperty): Promise<CustomProperty> {
    const [row] = await db.insert(customProperties).values(input).returning();
    return row;
  }
  async updateCustomProperty(id: number, updates: Partial<InsertCustomProperty>): Promise<CustomProperty> {
    const [row] = await db.update(customProperties).set({ ...updates, updatedAt: new Date() }).where(eq(customProperties.id, id)).returning();
    return row;
  }
  async deleteCustomProperty(id: number): Promise<void> {
    await db.delete(customProperties).where(eq(customProperties.id, id));
  }

  async listPropertyValues(entityType: string, entityId: number): Promise<PropertyValue[]> {
    return await db.select().from(propertyValues).where(and(eq(propertyValues.entityType, entityType), eq(propertyValues.entityId, entityId)));
  }
  async createPropertyValue(input: InsertPropertyValue): Promise<PropertyValue> {
    const [row] = await db.insert(propertyValues).values(input).returning();
    return row;
  }
  async updatePropertyValue(id: number, updates: Partial<InsertPropertyValue>): Promise<PropertyValue> {
    const [row] = await db.update(propertyValues).set({ ...updates, updatedAt: new Date() }).where(eq(propertyValues.id, id)).returning();
    return row;
  }
  async deletePropertyValue(id: number): Promise<void> {
    await db.delete(propertyValues).where(eq(propertyValues.id, id));
  }

  async listTemplates(workspaceId?: number | null): Promise<Template[]> {
    const conditions: any[] = [];
    if (workspaceId != null) conditions.push(eq(templates.workspaceId, workspaceId));
    return await db.select().from(templates).where(conditions.length ? and(...conditions) : undefined).orderBy(desc(templates.createdAt));
  }
  async getTemplate(id: number): Promise<Template | undefined> {
    const [row] = await db.select().from(templates).where(eq(templates.id, id));
    return row;
  }
  async createTemplate(input: InsertTemplate): Promise<Template> {
    const [row] = await db.insert(templates).values(input).returning();
    return row;
  }
  async updateTemplate(id: number, updates: Partial<InsertTemplate>): Promise<Template> {
    const [row] = await db.update(templates).set({ ...updates, updatedAt: new Date() }).where(eq(templates.id, id)).returning();
    return row;
  }
  async deleteTemplate(id: number): Promise<void> {
    await db.delete(templates).where(eq(templates.id, id));
  }

  async listTemplateVersions(templateId: number): Promise<TemplateVersion[]> {
    return await db.select().from(templateVersions).where(eq(templateVersions.templateId, templateId)).orderBy(desc(templateVersions.version));
  }
  async createTemplateVersion(input: InsertTemplateVersion): Promise<TemplateVersion> {
    const [row] = await db.insert(templateVersions).values(input).returning();
    return row;
  }

  async listTemplateUsage(templateId: number): Promise<TemplateUsage[]> {
    return await db.select().from(templateUsage).where(eq(templateUsage.templateId, templateId));
  }
  async createTemplateUsage(input: InsertTemplateUsage): Promise<TemplateUsage> {
    const [row] = await db.insert(templateUsage).values(input).returning();
    return row;
  }

  async listPlaybooks(workspaceId?: number | null): Promise<Playbook[]> {
    const conditions: any[] = [];
    if (workspaceId != null) conditions.push(eq(playbooks.workspaceId, workspaceId));
    return await db.select().from(playbooks).where(conditions.length ? and(...conditions) : undefined).orderBy(desc(playbooks.createdAt));
  }
  async getPlaybook(id: number): Promise<Playbook | undefined> {
    const [row] = await db.select().from(playbooks).where(eq(playbooks.id, id));
    return row;
  }
  async createPlaybook(input: InsertPlaybook): Promise<Playbook> {
    const [row] = await db.insert(playbooks).values(input).returning();
    return row;
  }
  async updatePlaybook(id: number, updates: Partial<InsertPlaybook>): Promise<Playbook> {
    const [row] = await db.update(playbooks).set({ ...updates, updatedAt: new Date() }).where(eq(playbooks.id, id)).returning();
    return row;
  }
  async deletePlaybook(id: number): Promise<void> {
    await db.delete(playbooks).where(eq(playbooks.id, id));
  }

  async listPlaybookSteps2(playbookId: number): Promise<PlaybookStep[]> {
    return await db.select().from(playbookSteps).where(eq(playbookSteps.playbookId, playbookId)).orderBy(playbookSteps.stepOrder);
  }
  async getPlaybookStep2(id: number): Promise<PlaybookStep | undefined> {
    const [row] = await db.select().from(playbookSteps).where(eq(playbookSteps.id, id));
    return row;
  }
  async createPlaybookStep2(input: InsertPlaybookStep): Promise<PlaybookStep> {
    const [row] = await db.insert(playbookSteps).values(input).returning();
    return row;
  }
  async updatePlaybookStep2(id: number, updates: Partial<InsertPlaybookStep>): Promise<PlaybookStep> {
    const [row] = await db.update(playbookSteps).set(updates).where(eq(playbookSteps.id, id)).returning();
    return row;
  }
  async deletePlaybookStep2(id: number): Promise<void> {
    await db.delete(playbookSteps).where(eq(playbookSteps.id, id));
  }

  async listPlaybookEnrollments(playbookId?: number): Promise<PlaybookEnrollment[]> {
    const conditions: any[] = [];
    if (playbookId != null) conditions.push(eq(playbookEnrollments.playbookId, playbookId));
    return await db.select().from(playbookEnrollments).where(conditions.length ? and(...conditions) : undefined);
  }
  async getPlaybookEnrollment(id: number): Promise<PlaybookEnrollment | undefined> {
    const [row] = await db.select().from(playbookEnrollments).where(eq(playbookEnrollments.id, id));
    return row;
  }
  async createPlaybookEnrollment(input: InsertPlaybookEnrollment): Promise<PlaybookEnrollment> {
    const [row] = await db.insert(playbookEnrollments).values(input).returning();
    return row;
  }
  async updatePlaybookEnrollment(id: number, updates: Partial<InsertPlaybookEnrollment>): Promise<PlaybookEnrollment> {
    const [row] = await db.update(playbookEnrollments).set(updates).where(eq(playbookEnrollments.id, id)).returning();
    return row;
  }
  async deletePlaybookEnrollment(id: number): Promise<void> {
    await db.delete(playbookEnrollments).where(eq(playbookEnrollments.id, id));
  }

  async listPlaybookStepCompletions(enrollmentId: number): Promise<PlaybookStepCompletion[]> {
    return await db.select().from(playbookStepCompletions).where(eq(playbookStepCompletions.enrollmentId, enrollmentId));
  }
  async createPlaybookStepCompletion(input: InsertPlaybookStepCompletion): Promise<PlaybookStepCompletion> {
    const [row] = await db.insert(playbookStepCompletions).values(input).returning();
    return row;
  }

  async listSequences(workspaceId?: number | null): Promise<Sequence[]> {
    const conditions: any[] = [];
    if (workspaceId != null) conditions.push(eq(sequences.workspaceId, workspaceId));
    return await db.select().from(sequences).where(conditions.length ? and(...conditions) : undefined).orderBy(desc(sequences.createdAt));
  }
  async getSequence(id: number): Promise<Sequence | undefined> {
    const [row] = await db.select().from(sequences).where(eq(sequences.id, id));
    return row;
  }
  async createSequence(input: InsertSequence): Promise<Sequence> {
    const [row] = await db.insert(sequences).values(input).returning();
    return row;
  }
  async updateSequence(id: number, updates: Partial<InsertSequence>): Promise<Sequence> {
    const [row] = await db.update(sequences).set({ ...updates, updatedAt: new Date() }).where(eq(sequences.id, id)).returning();
    return row;
  }
  async deleteSequence(id: number): Promise<void> {
    await db.delete(sequences).where(eq(sequences.id, id));
  }

  async listSequenceSteps(sequenceId: number): Promise<SequenceStep[]> {
    return await db.select().from(sequenceSteps).where(eq(sequenceSteps.sequenceId, sequenceId)).orderBy(sequenceSteps.stepOrder);
  }
  async createSequenceStep(input: InsertSequenceStep): Promise<SequenceStep> {
    const [row] = await db.insert(sequenceSteps).values(input).returning();
    return row;
  }
  async updateSequenceStep(id: number, updates: Partial<InsertSequenceStep>): Promise<SequenceStep> {
    const [row] = await db.update(sequenceSteps).set(updates).where(eq(sequenceSteps.id, id)).returning();
    return row;
  }
  async deleteSequenceStep(id: number): Promise<void> {
    await db.delete(sequenceSteps).where(eq(sequenceSteps.id, id));
  }

  async listSequenceEnrollments(sequenceId?: number): Promise<SequenceEnrollment[]> {
    const conditions: any[] = [];
    if (sequenceId != null) conditions.push(eq(sequenceEnrollments.sequenceId, sequenceId));
    return await db.select().from(sequenceEnrollments).where(conditions.length ? and(...conditions) : undefined);
  }
  async createSequenceEnrollment(input: InsertSequenceEnrollment): Promise<SequenceEnrollment> {
    const [row] = await db.insert(sequenceEnrollments).values(input).returning();
    return row;
  }
  async updateSequenceEnrollment(id: number, updates: Partial<InsertSequenceEnrollment>): Promise<SequenceEnrollment> {
    const [row] = await db.update(sequenceEnrollments).set(updates).where(eq(sequenceEnrollments.id, id)).returning();
    return row;
  }

  async listDedupReviews(entityType?: string, workspaceId?: number | null): Promise<DedupReview[]> {
    const conditions: any[] = [];
    if (entityType) conditions.push(eq(dedupReviews.entityType, entityType));
    if (workspaceId != null) conditions.push(eq(dedupReviews.workspaceId, workspaceId));
    return await db.select().from(dedupReviews).where(conditions.length ? and(...conditions) : undefined).orderBy(desc(dedupReviews.createdAt));
  }
  async getDedupReview(id: number): Promise<DedupReview | undefined> {
    const [row] = await db.select().from(dedupReviews).where(eq(dedupReviews.id, id));
    return row;
  }
  async createDedupReview(input: InsertDedupReview): Promise<DedupReview> {
    const [row] = await db.insert(dedupReviews).values(input).returning();
    return row;
  }
  async updateDedupReview(id: number, updates: Partial<InsertDedupReview>): Promise<DedupReview> {
    const [row] = await db.update(dedupReviews).set(updates).where(eq(dedupReviews.id, id)).returning();
    return row;
  }

  async listLeadActivities(leadId: number): Promise<LeadActivity[]> {
    return await db.select().from(leadActivities).where(eq(leadActivities.leadId, leadId)).orderBy(desc(leadActivities.createdAt));
  }
  async createLeadActivity(input: InsertLeadActivity): Promise<LeadActivity> {
    const [row] = await db.insert(leadActivities).values(input).returning();
    return row;
  }

  async listLeadScores(leadId: number): Promise<LeadScore[]> {
    return await db.select().from(leadScores).where(eq(leadScores.leadId, leadId)).orderBy(desc(leadScores.scoredAt));
  }
  async createLeadScore(input: InsertLeadScore): Promise<LeadScore> {
    const [row] = await db.insert(leadScores).values(input).returning();
    return row;
  }

  async listEnrichmentJobs(entityType?: string, workspaceId?: number | null): Promise<EnrichmentJob[]> {
    const conditions: any[] = [];
    if (entityType) conditions.push(eq(enrichmentJobs.entityType, entityType));
    if (workspaceId != null) conditions.push(eq(enrichmentJobs.workspaceId, workspaceId));
    return await db.select().from(enrichmentJobs).where(conditions.length ? and(...conditions) : undefined).orderBy(desc(enrichmentJobs.createdAt));
  }
  async getEnrichmentJob(id: number): Promise<EnrichmentJob | undefined> {
    const [row] = await db.select().from(enrichmentJobs).where(eq(enrichmentJobs.id, id));
    return row;
  }
  async createEnrichmentJob(input: InsertEnrichmentJob): Promise<EnrichmentJob> {
    const [row] = await db.insert(enrichmentJobs).values(input).returning();
    return row;
  }
  async updateEnrichmentJob(id: number, updates: Partial<InsertEnrichmentJob>): Promise<EnrichmentJob> {
    const [row] = await db.update(enrichmentJobs).set(updates).where(eq(enrichmentJobs.id, id)).returning();
    return row;
  }

  async listIntegrationLogs(integrationName?: string, workspaceId?: number | null): Promise<IntegrationLog[]> {
    const conditions: any[] = [];
    if (integrationName) conditions.push(eq(integrationLogs.integrationName, integrationName));
    if (workspaceId != null) conditions.push(eq(integrationLogs.workspaceId, workspaceId));
    return await db.select().from(integrationLogs).where(conditions.length ? and(...conditions) : undefined).orderBy(desc(integrationLogs.createdAt));
  }
  async createIntegrationLog(input: InsertIntegrationLog): Promise<IntegrationLog> {
    const [row] = await db.insert(integrationLogs).values(input).returning();
    return row;
  }

  async listEmailAccounts(userId?: string, workspaceId?: number | null): Promise<EmailAccount[]> {
    const conditions: any[] = [];
    if (userId) conditions.push(eq(emailAccounts.userId, userId));
    if (workspaceId != null) conditions.push(eq(emailAccounts.workspaceId, workspaceId));
    return await db.select().from(emailAccounts).where(conditions.length ? and(...conditions) : undefined);
  }
  async getEmailAccount(id: number): Promise<EmailAccount | undefined> {
    const [row] = await db.select().from(emailAccounts).where(eq(emailAccounts.id, id));
    return row;
  }
  async createEmailAccount(input: InsertEmailAccount): Promise<EmailAccount> {
    const [row] = await db.insert(emailAccounts).values(input).returning();
    return row;
  }
  async updateEmailAccount(id: number, updates: Partial<InsertEmailAccount>): Promise<EmailAccount> {
    const [row] = await db.update(emailAccounts).set(updates).where(eq(emailAccounts.id, id)).returning();
    return row;
  }
  async deleteEmailAccount(id: number): Promise<void> {
    await db.delete(emailAccounts).where(eq(emailAccounts.id, id));
  }

  async listCalendarConnections(userId?: string, workspaceId?: number | null): Promise<CalendarConnection[]> {
    const conditions: any[] = [];
    if (userId) conditions.push(eq(calendarConnections.userId, userId));
    if (workspaceId != null) conditions.push(eq(calendarConnections.workspaceId, workspaceId));
    return await db.select().from(calendarConnections).where(conditions.length ? and(...conditions) : undefined);
  }
  async getCalendarConnection(id: number): Promise<CalendarConnection | undefined> {
    const [row] = await db.select().from(calendarConnections).where(eq(calendarConnections.id, id));
    return row;
  }
  async createCalendarConnection(input: InsertCalendarConnection): Promise<CalendarConnection> {
    const [row] = await db.insert(calendarConnections).values(input).returning();
    return row;
  }
  async updateCalendarConnection(id: number, updates: Partial<InsertCalendarConnection>): Promise<CalendarConnection> {
    const [row] = await db.update(calendarConnections).set(updates).where(eq(calendarConnections.id, id)).returning();
    return row;
  }
  async deleteCalendarConnection(id: number): Promise<void> {
    await db.delete(calendarConnections).where(eq(calendarConnections.id, id));
  }

  async listSnippets(workspaceId?: number | null): Promise<SnippetRecord[]> {
    const conditions: any[] = [];
    if (workspaceId != null) conditions.push(eq(snippets.workspaceId, workspaceId));
    return await db.select().from(snippets).where(conditions.length ? and(...conditions) : undefined).orderBy(desc(snippets.createdAt));
  }
  async getSnippet(id: number): Promise<SnippetRecord | undefined> {
    const [row] = await db.select().from(snippets).where(eq(snippets.id, id));
    return row;
  }
  async createSnippet(input: InsertSnippet): Promise<SnippetRecord> {
    const [row] = await db.insert(snippets).values(input).returning();
    return row;
  }
  async updateSnippet(id: number, updates: Partial<InsertSnippet>): Promise<SnippetRecord> {
    const [row] = await db.update(snippets).set({ ...updates, updatedAt: new Date() }).where(eq(snippets.id, id)).returning();
    return row;
  }
  async deleteSnippet(id: number): Promise<void> {
    await db.delete(snippets).where(eq(snippets.id, id));
  }

  async listMeetingSchedulerLinks(workspaceId?: number | null): Promise<MeetingSchedulerLink[]> {
    const conditions: any[] = [];
    if (workspaceId != null) conditions.push(eq(meetingSchedulerLinks.workspaceId, workspaceId));
    return await db.select().from(meetingSchedulerLinks).where(conditions.length ? and(...conditions) : undefined).orderBy(desc(meetingSchedulerLinks.createdAt));
  }
  async getMeetingSchedulerLink(id: number): Promise<MeetingSchedulerLink | undefined> {
    const [row] = await db.select().from(meetingSchedulerLinks).where(eq(meetingSchedulerLinks.id, id));
    return row;
  }
  async createMeetingSchedulerLink(input: InsertMeetingSchedulerLink): Promise<MeetingSchedulerLink> {
    const [row] = await db.insert(meetingSchedulerLinks).values(input).returning();
    return row;
  }
  async updateMeetingSchedulerLink(id: number, updates: Partial<InsertMeetingSchedulerLink>): Promise<MeetingSchedulerLink> {
    const [row] = await db.update(meetingSchedulerLinks).set({ ...updates, updatedAt: new Date() }).where(eq(meetingSchedulerLinks.id, id)).returning();
    return row;
  }
  async deleteMeetingSchedulerLink(id: number): Promise<void> {
    await db.delete(meetingSchedulerLinks).where(eq(meetingSchedulerLinks.id, id));
  }

  async listMeetingBookings(schedulerLinkId?: number): Promise<MeetingBooking[]> {
    const conditions: any[] = [];
    if (schedulerLinkId != null) conditions.push(eq(meetingBookings.schedulerLinkId, schedulerLinkId));
    return await db.select().from(meetingBookings).where(conditions.length ? and(...conditions) : undefined).orderBy(desc(meetingBookings.createdAt));
  }
  async getMeetingBooking(id: number): Promise<MeetingBooking | undefined> {
    const [row] = await db.select().from(meetingBookings).where(eq(meetingBookings.id, id));
    return row;
  }
  async createMeetingBooking(input: InsertMeetingBooking): Promise<MeetingBooking> {
    const [row] = await db.insert(meetingBookings).values(input).returning();
    return row;
  }
  async updateMeetingBooking(id: number, updates: Partial<InsertMeetingBooking>): Promise<MeetingBooking> {
    const [row] = await db.update(meetingBookings).set(updates).where(eq(meetingBookings.id, id)).returning();
    return row;
  }

  async listProducts(workspaceId?: number | null): Promise<ProductRecord[]> {
    const conditions: any[] = [];
    if (workspaceId != null) conditions.push(eq(products.workspaceId, workspaceId));
    return await db.select().from(products).where(conditions.length ? and(...conditions) : undefined).orderBy(desc(products.createdAt));
  }
  async getProduct(id: number): Promise<ProductRecord | undefined> {
    const [row] = await db.select().from(products).where(eq(products.id, id));
    return row;
  }
  async createProduct(input: InsertProduct): Promise<ProductRecord> {
    const [row] = await db.insert(products).values(input).returning();
    return row;
  }
  async updateProduct(id: number, updates: Partial<InsertProduct>): Promise<ProductRecord> {
    const [row] = await db.update(products).set({ ...updates, updatedAt: new Date() }).where(eq(products.id, id)).returning();
    return row;
  }
  async deleteProduct(id: number): Promise<void> {
    await db.delete(products).where(eq(products.id, id));
  }

  async listDealProducts(dealId: number): Promise<DealProduct[]> {
    return await db.select().from(dealProducts).where(eq(dealProducts.dealId, dealId));
  }
  async createDealProduct(input: InsertDealProduct): Promise<DealProduct> {
    const [row] = await db.insert(dealProducts).values(input).returning();
    return row;
  }
  async updateDealProduct(id: number, updates: Partial<InsertDealProduct>): Promise<DealProduct> {
    const [row] = await db.update(dealProducts).set(updates).where(eq(dealProducts.id, id)).returning();
    return row;
  }
  async deleteDealProduct(id: number): Promise<void> {
    await db.delete(dealProducts).where(eq(dealProducts.id, id));
  }

  async listSavedFilters(entityType?: string, workspaceId?: number | null): Promise<SavedFilter[]> {
    const conditions: any[] = [];
    if (entityType) conditions.push(eq(savedFilters.entityType, entityType));
    if (workspaceId != null) conditions.push(eq(savedFilters.workspaceId, workspaceId));
    return await db.select().from(savedFilters).where(conditions.length ? and(...conditions) : undefined).orderBy(desc(savedFilters.createdAt));
  }
  async getSavedFilter(id: number): Promise<SavedFilter | undefined> {
    const [row] = await db.select().from(savedFilters).where(eq(savedFilters.id, id));
    return row;
  }
  async createSavedFilter(input: InsertSavedFilter): Promise<SavedFilter> {
    const [row] = await db.insert(savedFilters).values(input).returning();
    return row;
  }
  async updateSavedFilter(id: number, updates: Partial<InsertSavedFilter>): Promise<SavedFilter> {
    const [row] = await db.update(savedFilters).set({ ...updates, updatedAt: new Date() }).where(eq(savedFilters.id, id)).returning();
    return row;
  }
  async deleteSavedFilter(id: number): Promise<void> {
    await db.delete(savedFilters).where(eq(savedFilters.id, id));
  }

  async listTeams(workspaceId?: number | null): Promise<Team[]> {
    const conditions: any[] = [];
    if (workspaceId != null) conditions.push(eq(teams.workspaceId, workspaceId));
    return await db.select().from(teams).where(conditions.length ? and(...conditions) : undefined).orderBy(desc(teams.createdAt));
  }
  async getTeam(id: number): Promise<Team | undefined> {
    const [row] = await db.select().from(teams).where(eq(teams.id, id));
    return row;
  }
  async createTeam(input: InsertTeam): Promise<Team> {
    const [row] = await db.insert(teams).values(input).returning();
    return row;
  }
  async updateTeam(id: number, updates: Partial<InsertTeam>): Promise<Team> {
    const [row] = await db.update(teams).set({ ...updates, updatedAt: new Date() }).where(eq(teams.id, id)).returning();
    return row;
  }
  async deleteTeam(id: number): Promise<void> {
    await db.delete(teams).where(eq(teams.id, id));
  }

  async listTeamMembers(teamId: number): Promise<TeamMember[]> {
    return await db.select().from(teamMembers).where(eq(teamMembers.teamId, teamId));
  }
  async createTeamMember(input: InsertTeamMember): Promise<TeamMember> {
    const [row] = await db.insert(teamMembers).values(input).returning();
    return row;
  }
  async deleteTeamMember(id: number): Promise<void> {
    await db.delete(teamMembers).where(eq(teamMembers.id, id));
  }

  async listActivityTypes(workspaceId?: number | null): Promise<ActivityType[]> {
    const conditions: any[] = [];
    if (workspaceId != null) conditions.push(eq(activityTypes.workspaceId, workspaceId));
    return await db.select().from(activityTypes).where(conditions.length ? and(...conditions) : undefined);
  }
  async getActivityType(id: number): Promise<ActivityType | undefined> {
    const [row] = await db.select().from(activityTypes).where(eq(activityTypes.id, id));
    return row;
  }
  async createActivityType(input: InsertActivityType): Promise<ActivityType> {
    const [row] = await db.insert(activityTypes).values(input).returning();
    return row;
  }
  async updateActivityType(id: number, updates: Partial<InsertActivityType>): Promise<ActivityType> {
    const [row] = await db.update(activityTypes).set(updates).where(eq(activityTypes.id, id)).returning();
    return row;
  }
  async deleteActivityType(id: number): Promise<void> {
    await db.delete(activityTypes).where(eq(activityTypes.id, id));
  }

  async listNotes(entityType: string, entityId: number): Promise<NoteRecord[]> {
    return await db.select().from(notes).where(and(eq(notes.entityType, entityType), eq(notes.entityId, entityId))).orderBy(desc(notes.createdAt));
  }
  async getNote(id: number): Promise<NoteRecord | undefined> {
    const [row] = await db.select().from(notes).where(eq(notes.id, id));
    return row;
  }
  async createNote(input: InsertNote): Promise<NoteRecord> {
    const [row] = await db.insert(notes).values(input).returning();
    return row;
  }
  async updateNote(id: number, updates: Partial<InsertNote>): Promise<NoteRecord> {
    const [row] = await db.update(notes).set({ ...updates, updatedAt: new Date() }).where(eq(notes.id, id)).returning();
    return row;
  }
  async deleteNote(id: number): Promise<void> {
    await db.delete(notes).where(eq(notes.id, id));
  }

  async listAutomationHistory(workflowId?: number, workspaceId?: number | null): Promise<AutomationHistory[]> {
    const conditions: any[] = [];
    if (workflowId != null) conditions.push(eq(automationHistory.workflowId, workflowId));
    if (workspaceId != null) conditions.push(eq(automationHistory.workspaceId, workspaceId));
    return await db.select().from(automationHistory).where(conditions.length ? and(...conditions) : undefined).orderBy(desc(automationHistory.createdAt));
  }
  async createAutomationHistoryEntry(input: InsertAutomationHistory): Promise<AutomationHistory> {
    const [row] = await db.insert(automationHistory).values(input).returning();
    return row;
  }

  async listJourneyEnrollments(journeyId?: number): Promise<JourneyEnrollment[]> {
    const conditions: any[] = [];
    if (journeyId != null) conditions.push(eq(journeyEnrollments.journeyId, journeyId));
    return await db.select().from(journeyEnrollments).where(conditions.length ? and(...conditions) : undefined);
  }
  async getJourneyEnrollment(id: number): Promise<JourneyEnrollment | undefined> {
    const [row] = await db.select().from(journeyEnrollments).where(eq(journeyEnrollments.id, id));
    return row;
  }
  async createJourneyEnrollment(input: InsertJourneyEnrollment): Promise<JourneyEnrollment> {
    const [row] = await db.insert(journeyEnrollments).values(input).returning();
    return row;
  }
  async updateJourneyEnrollment(id: number, updates: Partial<InsertJourneyEnrollment>): Promise<JourneyEnrollment> {
    const [row] = await db.update(journeyEnrollments).set(updates).where(eq(journeyEnrollments.id, id)).returning();
    return row;
  }

  async listAudienceSegments(workspaceId?: number | null): Promise<AudienceSegment[]> {
    const conditions: any[] = [];
    if (workspaceId != null) conditions.push(eq(audienceSegments.workspaceId, workspaceId));
    return await db.select().from(audienceSegments).where(conditions.length ? and(...conditions) : undefined).orderBy(desc(audienceSegments.createdAt));
  }
  async getAudienceSegment(id: number): Promise<AudienceSegment | undefined> {
    const [row] = await db.select().from(audienceSegments).where(eq(audienceSegments.id, id));
    return row;
  }
  async createAudienceSegment(input: InsertAudienceSegment): Promise<AudienceSegment> {
    const [row] = await db.insert(audienceSegments).values(input).returning();
    return row;
  }
  async updateAudienceSegment(id: number, updates: Partial<InsertAudienceSegment>): Promise<AudienceSegment> {
    const [row] = await db.update(audienceSegments).set({ ...updates, updatedAt: new Date() }).where(eq(audienceSegments.id, id)).returning();
    return row;
  }
  async deleteAudienceSegment(id: number): Promise<void> {
    await db.delete(audienceSegments).where(eq(audienceSegments.id, id));
  }

  async listPaymentLinks(workspaceId?: number | null): Promise<PaymentLink[]> {
    const conditions: any[] = [];
    if (workspaceId != null) conditions.push(eq(paymentLinks.workspaceId, workspaceId));
    return await db.select().from(paymentLinks).where(conditions.length ? and(...conditions) : undefined).orderBy(desc(paymentLinks.createdAt));
  }
  async getPaymentLink(id: number): Promise<PaymentLink | undefined> {
    const [row] = await db.select().from(paymentLinks).where(eq(paymentLinks.id, id));
    return row;
  }
  async createPaymentLink(input: InsertPaymentLink): Promise<PaymentLink> {
    const [row] = await db.insert(paymentLinks).values(input).returning();
    return row;
  }
  async updatePaymentLink(id: number, updates: Partial<InsertPaymentLink>): Promise<PaymentLink> {
    const [row] = await db.update(paymentLinks).set({ ...updates, updatedAt: new Date() }).where(eq(paymentLinks.id, id)).returning();
    return row;
  }
  async deletePaymentLink(id: number): Promise<void> {
    await db.delete(paymentLinks).where(eq(paymentLinks.id, id));
  }

  async listAssociationLabels(workspaceId?: number | null): Promise<AssociationLabel[]> {
    const conditions: any[] = [];
    if (workspaceId != null) conditions.push(eq(associationLabels.workspaceId, workspaceId));
    return await db.select().from(associationLabels).where(conditions.length ? and(...conditions) : undefined);
  }
  async createAssociationLabel(input: InsertAssociationLabel): Promise<AssociationLabel> {
    const [row] = await db.insert(associationLabels).values(input).returning();
    return row;
  }
  async deleteAssociationLabel(id: number): Promise<void> {
    await db.delete(associationLabels).where(eq(associationLabels.id, id));
  }

  async listRecordFollowers(entityType: string, entityId: number): Promise<RecordFollower[]> {
    return await db.select().from(recordFollowers).where(and(eq(recordFollowers.entityType, entityType), eq(recordFollowers.entityId, entityId)));
  }
  async createRecordFollower(input: InsertRecordFollower): Promise<RecordFollower> {
    const [row] = await db.insert(recordFollowers).values(input).returning();
    return row;
  }
  async deleteRecordFollower(id: number): Promise<void> {
    await db.delete(recordFollowers).where(eq(recordFollowers.id, id));
  }

  async listSubscriptionPreferences(contactId: number): Promise<SubscriptionPreference[]> {
    return await db.select().from(subscriptionPreferences).where(eq(subscriptionPreferences.contactId, contactId));
  }
  async createSubscriptionPreference(input: InsertSubscriptionPreference): Promise<SubscriptionPreference> {
    const [row] = await db.insert(subscriptionPreferences).values(input).returning();
    return row;
  }
  async updateSubscriptionPreference(id: number, updates: Partial<InsertSubscriptionPreference>): Promise<SubscriptionPreference> {
    const [row] = await db.update(subscriptionPreferences).set({ ...updates, updatedAt: new Date() }).where(eq(subscriptionPreferences.id, id)).returning();
    return row;
  }

  async listMarketingStatuses(contactId: number): Promise<MarketingStatusRecord[]> {
    return await db.select().from(marketingStatus).where(eq(marketingStatus.contactId, contactId));
  }
  async createMarketingStatus(input: InsertMarketingStatus): Promise<MarketingStatusRecord> {
    const [row] = await db.insert(marketingStatus).values(input).returning();
    return row;
  }
  async updateMarketingStatus(id: number, updates: Partial<InsertMarketingStatus>): Promise<MarketingStatusRecord> {
    const [row] = await db.update(marketingStatus).set(updates).where(eq(marketingStatus.id, id)).returning();
    return row;
  }

  async createImportJob(input: InsertImportJob): Promise<ImportJobRecord> {
    const [row] = await db.insert(importJobs).values(input).returning();
    return row;
  }
  async getImportJob(id: number): Promise<ImportJobRecord | undefined> {
    const [row] = await db.select().from(importJobs).where(eq(importJobs.id, id));
    return row;
  }
  async updateImportJob(id: number, updates: Partial<InsertImportJob> & { completedAt?: Date }): Promise<ImportJobRecord> {
    const [row] = await db.update(importJobs).set(updates).where(eq(importJobs.id, id)).returning();
    return row;
  }
  async listImportJobs(workspaceId?: number | null): Promise<ImportJobRecord[]> {
    const conditions: any[] = [];
    if (workspaceId != null) conditions.push(eq(importJobs.workspaceId, workspaceId));
    return await db.select().from(importJobs).where(conditions.length ? and(...conditions) : undefined).orderBy(desc(importJobs.createdAt));
  }

  async createEmailSendLog(input: InsertEmailSendLog): Promise<EmailSendLog> {
    const [row] = await db.insert(emailSendLog).values(input).returning();
    return row;
  }
  async getEmailSendLog(id: number): Promise<EmailSendLog | undefined> {
    const [row] = await db.select().from(emailSendLog).where(eq(emailSendLog.id, id));
    return row;
  }
  async getEmailSendLogByMessageId(messageId: string, workspaceId?: number | null): Promise<EmailSendLog | undefined> {
    const conditions: any[] = [eq(emailSendLog.messageId, messageId)];
    if (workspaceId != null) conditions.push(eq(emailSendLog.workspaceId, workspaceId));
    const [row] = await db.select().from(emailSendLog).where(and(...conditions));
    return row;
  }
  async listEmailSendLogs(workspaceId?: number | null, filters?: { campaignId?: number; contactId?: number; status?: string; recipient?: string }): Promise<EmailSendLog[]> {
    const conditions: any[] = [];
    if (workspaceId != null) conditions.push(eq(emailSendLog.workspaceId, workspaceId));
    if (filters?.campaignId) conditions.push(eq(emailSendLog.campaignId, filters.campaignId));
    if (filters?.contactId) conditions.push(eq(emailSendLog.contactId, filters.contactId));
    if (filters?.status) conditions.push(eq(emailSendLog.status, filters.status));
    if (filters?.recipient) conditions.push(ilike(emailSendLog.recipientEmail, `%${filters.recipient}%`));
    return await db.select().from(emailSendLog).where(conditions.length ? and(...conditions) : undefined).orderBy(desc(emailSendLog.createdAt)).limit(500);
  }
  async updateEmailSendLog(id: number, updates: Partial<InsertEmailSendLog>): Promise<EmailSendLog> {
    const [row] = await db.update(emailSendLog).set({ ...updates, updatedAt: new Date() }).where(eq(emailSendLog.id, id)).returning();
    return row;
  }

  async createDeliverabilityMetrics(input: InsertDeliverabilityMetrics): Promise<DeliverabilityMetrics> {
    const [row] = await db.insert(deliverabilityMetrics).values(input).returning();
    return row;
  }
  async getDeliverabilityMetrics(id: number): Promise<DeliverabilityMetrics | undefined> {
    const [row] = await db.select().from(deliverabilityMetrics).where(eq(deliverabilityMetrics.id, id));
    return row;
  }
  async listDeliverabilityMetrics(workspaceId?: number | null): Promise<DeliverabilityMetrics[]> {
    const conditions: any[] = [];
    if (workspaceId != null) conditions.push(eq(deliverabilityMetrics.workspaceId, workspaceId));
    return await db.select().from(deliverabilityMetrics).where(conditions.length ? and(...conditions) : undefined).orderBy(desc(deliverabilityMetrics.periodDate));
  }
  async updateDeliverabilityMetrics(id: number, updates: Partial<InsertDeliverabilityMetrics>): Promise<DeliverabilityMetrics> {
    const [row] = await db.update(deliverabilityMetrics).set({ ...updates, updatedAt: new Date() }).where(eq(deliverabilityMetrics.id, id)).returning();
    return row;
  }

  async createLifecycleState(input: InsertLifecycleState): Promise<LifecycleState> {
    const [row] = await db.insert(lifecycleState).values(input).returning();
    return row;
  }
  async getLifecycleState(id: number): Promise<LifecycleState | undefined> {
    const [row] = await db.select().from(lifecycleState).where(eq(lifecycleState.id, id));
    return row;
  }
  async listLifecycleStatesByContact(contactId: number): Promise<LifecycleState[]> {
    return await db.select().from(lifecycleState).where(eq(lifecycleState.contactId, contactId)).orderBy(desc(lifecycleState.transitionedAt));
  }
  async listLifecycleStates(workspaceId?: number | null): Promise<LifecycleState[]> {
    const conditions: any[] = [];
    if (workspaceId != null) conditions.push(eq(lifecycleState.workspaceId, workspaceId));
    return await db.select().from(lifecycleState).where(conditions.length ? and(...conditions) : undefined).orderBy(desc(lifecycleState.transitionedAt)).limit(500);
  }

  async createEnrichmentQueueJob(input: InsertEnrichmentQueue): Promise<EnrichmentQueue> {
    const [row] = await db.insert(enrichmentQueue).values(input).returning();
    return row;
  }
  async getEnrichmentQueueJob(id: number): Promise<EnrichmentQueue | undefined> {
    const [row] = await db.select().from(enrichmentQueue).where(eq(enrichmentQueue.id, id));
    return row;
  }
  async listEnrichmentQueue(workspaceId?: number | null, status?: string): Promise<EnrichmentQueue[]> {
    const conditions: any[] = [];
    if (workspaceId != null) conditions.push(eq(enrichmentQueue.workspaceId, workspaceId));
    if (status) conditions.push(eq(enrichmentQueue.status, status));
    return await db.select().from(enrichmentQueue).where(conditions.length ? and(...conditions) : undefined).orderBy(desc(enrichmentQueue.createdAt)).limit(500);
  }
  async updateEnrichmentQueueJob(id: number, updates: Partial<InsertEnrichmentQueue>): Promise<EnrichmentQueue> {
    const [row] = await db.update(enrichmentQueue).set({ ...updates, updatedAt: new Date() }).where(eq(enrichmentQueue.id, id)).returning();
    return row;
  }
  async getNextPendingEnrichment(workspaceId?: number | null): Promise<EnrichmentQueue | undefined> {
    const conditions: any[] = [eq(enrichmentQueue.status, "pending")];
    if (workspaceId != null) conditions.push(eq(enrichmentQueue.workspaceId, workspaceId));
    const [row] = await db.select().from(enrichmentQueue).where(and(...conditions)).orderBy(enrichmentQueue.priority, enrichmentQueue.createdAt).limit(1);
    return row;
  }

  async createPersonalizationCache(input: InsertPersonalizationCache): Promise<PersonalizationCache> {
    const [row] = await db.insert(personalizationCache).values(input).returning();
    return row;
  }
  async getPersonalizationCacheByContact(contactId: number): Promise<PersonalizationCache[]> {
    return await db.select().from(personalizationCache).where(eq(personalizationCache.contactId, contactId));
  }
  async invalidatePersonalizationCache(contactId: number): Promise<void> {
    await db.update(personalizationCache).set({ embeddingsFresh: false, updatedAt: new Date() }).where(eq(personalizationCache.contactId, contactId));
  }

  async createValidationResult(input: InsertValidationResults): Promise<ValidationResults> {
    const [row] = await db.insert(validationResults).values(input).returning();
    return row;
  }
  async getValidationResult(id: number): Promise<ValidationResults | undefined> {
    const [row] = await db.select().from(validationResults).where(eq(validationResults.id, id));
    return row;
  }
  async getValidationResultByEmail(email: string, workspaceId?: number | null): Promise<ValidationResults | undefined> {
    const conditions: any[] = [eq(validationResults.email, email)];
    if (workspaceId != null) conditions.push(eq(validationResults.workspaceId, workspaceId));
    const [row] = await db.select().from(validationResults).where(and(...conditions));
    return row;
  }
  async getValidationResultByContact(contactId: number): Promise<ValidationResults | undefined> {
    const [row] = await db.select().from(validationResults).where(eq(validationResults.contactId, contactId));
    return row;
  }
  async listValidationResults(workspaceId?: number | null, status?: string): Promise<ValidationResults[]> {
    const conditions: any[] = [];
    if (workspaceId != null) conditions.push(eq(validationResults.workspaceId, workspaceId));
    if (status) conditions.push(eq(validationResults.validationStatus, status));
    return await db.select().from(validationResults).where(conditions.length ? and(...conditions) : undefined).orderBy(desc(validationResults.createdAt)).limit(500);
  }

  async createSuppressionEntry(input: InsertSuppressionLists): Promise<SuppressionLists> {
    const [row] = await db.insert(suppressionLists).values(input).returning();
    return row;
  }
  async getSuppressionEntry(id: number): Promise<SuppressionLists | undefined> {
    const [row] = await db.select().from(suppressionLists).where(eq(suppressionLists.id, id));
    return row;
  }
  async getSuppressionByEmail(email: string, workspaceId?: number | null): Promise<SuppressionLists | undefined> {
    const conditions: any[] = [eq(suppressionLists.email, email), eq(suppressionLists.isActive, true)];
    if (workspaceId != null) conditions.push(eq(suppressionLists.workspaceId, workspaceId));
    const [row] = await db.select().from(suppressionLists).where(and(...conditions));
    return row;
  }
  async listSuppressionEntries(workspaceId?: number | null): Promise<SuppressionLists[]> {
    const conditions: any[] = [];
    if (workspaceId != null) conditions.push(eq(suppressionLists.workspaceId, workspaceId));
    return await db.select().from(suppressionLists).where(conditions.length ? and(...conditions) : undefined).orderBy(desc(suppressionLists.createdAt)).limit(500);
  }
  async removeSuppressionEntry(id: number, removedBy: string): Promise<SuppressionLists> {
    const [row] = await db.update(suppressionLists).set({ isActive: false, removedAt: new Date(), removedBy, updatedAt: new Date() }).where(eq(suppressionLists.id, id)).returning();
    return row;
  }

  async createBounceHistory(input: InsertBounceHistory): Promise<BounceHistory> {
    const [row] = await db.insert(bounceHistory).values(input).returning();
    return row;
  }
  async getBounceHistory(id: number): Promise<BounceHistory | undefined> {
    const [row] = await db.select().from(bounceHistory).where(eq(bounceHistory.id, id));
    return row;
  }
  async listBounceHistoryByContact(contactId: number, workspaceId?: number | null): Promise<BounceHistory[]> {
    const conditions: any[] = [eq(bounceHistory.contactId, contactId)];
    if (workspaceId != null) conditions.push(eq(bounceHistory.workspaceId, workspaceId));
    return await db.select().from(bounceHistory).where(and(...conditions)).orderBy(desc(bounceHistory.bouncedAt));
  }
  async countBouncesByContact(contactId: number, bounceType?: string, workspaceId?: number | null): Promise<number> {
    const conditions: any[] = [eq(bounceHistory.contactId, contactId)];
    if (bounceType) conditions.push(eq(bounceHistory.bounceType, bounceType));
    if (workspaceId != null) conditions.push(eq(bounceHistory.workspaceId, workspaceId));
    const rows = await db.select().from(bounceHistory).where(and(...conditions));
    return rows.length;
  }
  async listBounceHistory(workspaceId?: number | null): Promise<BounceHistory[]> {
    const conditions: any[] = [];
    if (workspaceId != null) conditions.push(eq(bounceHistory.workspaceId, workspaceId));
    return await db.select().from(bounceHistory).where(conditions.length ? and(...conditions) : undefined).orderBy(desc(bounceHistory.bouncedAt)).limit(500);
  }

  async createWorkflowExecutionLog(input: InsertWorkflowExecutionLog): Promise<WorkflowExecutionLog> {
    const [row] = await db.insert(workflowExecutionLogs).values(input).returning();
    return row;
  }
  async getWorkflowExecutionLog(id: number): Promise<WorkflowExecutionLog | undefined> {
    const [row] = await db.select().from(workflowExecutionLogs).where(eq(workflowExecutionLogs.id, id));
    return row;
  }
  async listWorkflowExecutionLogs(workspaceId?: number | null): Promise<WorkflowExecutionLog[]> {
    const conditions: any[] = [];
    if (workspaceId != null) conditions.push(eq(workflowExecutionLogs.workspaceId, workspaceId));
    return await db.select().from(workflowExecutionLogs).where(conditions.length ? and(...conditions) : undefined).orderBy(desc(workflowExecutionLogs.createdAt)).limit(500);
  }
  async updateWorkflowExecutionLog(id: number, updates: Partial<InsertWorkflowExecutionLog> & { completedAt?: Date }): Promise<WorkflowExecutionLog> {
    const [row] = await db.update(workflowExecutionLogs).set(updates).where(eq(workflowExecutionLogs.id, id)).returning();
    return row;
  }

  async createConflict(input: InsertConflictDetection): Promise<ConflictDetection> {
    const [row] = await db.insert(conflictDetection).values(input).returning();
    return row;
  }
  async getConflict(id: number): Promise<ConflictDetection | undefined> {
    const [row] = await db.select().from(conflictDetection).where(eq(conflictDetection.id, id));
    return row;
  }
  async listConflicts(workspaceId?: number | null, filters?: { status?: string; entityType?: string }): Promise<ConflictDetection[]> {
    const conditions: any[] = [];
    if (workspaceId != null) conditions.push(eq(conflictDetection.workspaceId, workspaceId));
    if (filters?.status) conditions.push(eq(conflictDetection.status, filters.status));
    if (filters?.entityType) conditions.push(eq(conflictDetection.entityType, filters.entityType));
    return await db.select().from(conflictDetection).where(conditions.length ? and(...conditions) : undefined).orderBy(desc(conflictDetection.createdAt)).limit(500);
  }
  async updateConflictResolution(id: number, resolution: { resolutionStrategy: string; resolvedBy: string; status: string }): Promise<ConflictDetection> {
    const [row] = await db.update(conflictDetection).set({ ...resolution, resolvedAt: new Date(), updatedAt: new Date() }).where(eq(conflictDetection.id, id)).returning();
    return row;
  }
  async listPendingConflicts(workspaceId: number): Promise<ConflictDetection[]> {
    return await db.select().from(conflictDetection).where(and(eq(conflictDetection.workspaceId, workspaceId), eq(conflictDetection.status, "pending"))).orderBy(conflictDetection.createdAt);
  }

  async createEnrichmentConfidence(input: InsertEnrichmentConfidence): Promise<EnrichmentConfidence> {
    const [row] = await db.insert(enrichmentConfidence).values(input).returning();
    return row;
  }
  async getEnrichmentConfidence(id: number): Promise<EnrichmentConfidence | undefined> {
    const [row] = await db.select().from(enrichmentConfidence).where(eq(enrichmentConfidence.id, id));
    return row;
  }
  async listEnrichmentConfidenceByContact(contactId: number, workspaceId?: number | null): Promise<EnrichmentConfidence[]> {
    const conditions: any[] = [eq(enrichmentConfidence.contactId, contactId)];
    if (workspaceId != null) conditions.push(eq(enrichmentConfidence.workspaceId, workspaceId));
    return await db.select().from(enrichmentConfidence).where(and(...conditions)).orderBy(desc(enrichmentConfidence.enrichedAt));
  }
  async listEnrichmentConfidenceByCompany(companyId: number, workspaceId?: number | null): Promise<EnrichmentConfidence[]> {
    const conditions: any[] = [eq(enrichmentConfidence.companyId, companyId)];
    if (workspaceId != null) conditions.push(eq(enrichmentConfidence.workspaceId, workspaceId));
    return await db.select().from(enrichmentConfidence).where(and(...conditions)).orderBy(desc(enrichmentConfidence.enrichedAt));
  }
  async getHighConfidenceFields(contactId: number, workspaceId?: number | null): Promise<EnrichmentConfidence[]> {
    const conditions: any[] = [eq(enrichmentConfidence.contactId, contactId), eq(enrichmentConfidence.isHighConfidence, true)];
    if (workspaceId != null) conditions.push(eq(enrichmentConfidence.workspaceId, workspaceId));
    return await db.select().from(enrichmentConfidence).where(and(...conditions));
  }
  async updateEnrichmentConfidence(id: number, updates: Partial<InsertEnrichmentConfidence>): Promise<EnrichmentConfidence> {
    const [row] = await db.update(enrichmentConfidence).set({ ...updates, updatedAt: new Date() }).where(eq(enrichmentConfidence.id, id)).returning();
    return row;
  }

  async createDataQualityScore(input: InsertDataQualityScores): Promise<DataQualityScores> {
    const [row] = await db.insert(dataQualityScores).values(input).returning();
    return row;
  }
  async getDataQualityScore(id: number): Promise<DataQualityScores | undefined> {
    const [row] = await db.select().from(dataQualityScores).where(eq(dataQualityScores.id, id));
    return row;
  }
  async getDataQualityByEntity(entityType: string, entityId: number, workspaceId?: number | null): Promise<DataQualityScores | undefined> {
    const conditions: any[] = [eq(dataQualityScores.entityType, entityType), eq(dataQualityScores.entityId, entityId)];
    if (workspaceId != null) conditions.push(eq(dataQualityScores.workspaceId, workspaceId));
    const [row] = await db.select().from(dataQualityScores).where(and(...conditions));
    return row;
  }
  async listDataQualityScores(workspaceId?: number | null, filters?: { entityType?: string; minScore?: number }): Promise<DataQualityScores[]> {
    const conditions: any[] = [];
    if (workspaceId != null) conditions.push(eq(dataQualityScores.workspaceId, workspaceId));
    if (filters?.entityType) conditions.push(eq(dataQualityScores.entityType, filters.entityType));
    const rows = await db.select().from(dataQualityScores).where(conditions.length ? and(...conditions) : undefined).orderBy(dataQualityScores.overallScore).limit(500);
    if (filters?.minScore != null) return rows.filter(r => (r.overallScore ?? 0) >= filters.minScore!);
    return rows;
  }
  async upsertDataQualityScore(input: InsertDataQualityScores): Promise<DataQualityScores> {
    const existing = await this.getDataQualityByEntity(input.entityType, input.entityId!, input.workspaceId);
    if (existing) {
      const [row] = await db.update(dataQualityScores).set({ ...input, updatedAt: new Date(), lastEvaluatedAt: new Date() }).where(eq(dataQualityScores.id, existing.id)).returning();
      return row;
    }
    return this.createDataQualityScore(input);
  }

  async createIspConfig(input: InsertIspSendingConfig): Promise<IspSendingConfig> {
    const [row] = await db.insert(ispSendingConfig).values(input).returning();
    return row;
  }
  async getIspConfig(id: number): Promise<IspSendingConfig | undefined> {
    const [row] = await db.select().from(ispSendingConfig).where(eq(ispSendingConfig.id, id));
    return row;
  }
  async getIspConfigByProvider(provider: string, workspaceId: number): Promise<IspSendingConfig | undefined> {
    const [row] = await db.select().from(ispSendingConfig).where(and(eq(ispSendingConfig.provider, provider), eq(ispSendingConfig.workspaceId, workspaceId)));
    return row;
  }
  async listIspConfigs(workspaceId?: number | null): Promise<IspSendingConfig[]> {
    const conditions: any[] = [];
    if (workspaceId != null) conditions.push(eq(ispSendingConfig.workspaceId, workspaceId));
    return await db.select().from(ispSendingConfig).where(conditions.length ? and(...conditions) : undefined).orderBy(ispSendingConfig.provider);
  }
  async updateIspConfig(id: number, updates: Partial<InsertIspSendingConfig>): Promise<IspSendingConfig> {
    const [row] = await db.update(ispSendingConfig).set({ ...updates, updatedAt: new Date() }).where(eq(ispSendingConfig.id, id)).returning();
    return row;
  }
}

export const storage = new DatabaseStorage();
