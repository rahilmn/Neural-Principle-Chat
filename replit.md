# Powerweave Unified Ontology Workbench

## Overview

The Powerweave Unified Ontology Workbench is an AI-assisted application for Product-Market Fit (PMF) analysis and CRM execution. It leverages a comprehensive OWL ontology to model PMF concepts, enabling users to ingest unstructured text, transform it into structured knowledge graphs, and query the data using conversational AI. The system supports three brands (Onesource, Snowkap, Procure) and provides a Knowledge Graph Workbench for exploration and a CRM Execution Space for managing business operations.

The ontology features a 6-layer information architecture with extensive classes, properties, individuals, and a robust system of constraints (SQL and SHACL-SQL). It includes functional properties, cardinality rules, cross-layer links, agent traversal paths, and a 5-strategy contradiction resolution mechanism incorporating Allen's 13 Interval Relations and Event Calculus fluents. The intelligence flow spans Market, Company/Product/Sales, Person, PMF Convergence, and CRM Action, with ESG enriching relevant layers. The system incorporates advanced features such as SWRL rules for inference, competency questions for validation, and a structured deployment, governance, and evolution plan, culminating in over 2,200 axioms and assertions.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend
-   **Technology**: React 18, TypeScript, Vite, Wouter for routing.
-   **UI/UX**: Shadcn/ui (Radix UI, Tailwind CSS), dark-mode-first design, Shadcn SidebarProvider.
-   **State Management**: TanStack Query v5.
-   **Core Pages**: Workbench (AI query, 3D graph viz), Graph Explorer, Ontology Reference, RSS News Feed, Settings.
-   **CRM Pages (HubSpot-style)**:
    -   **Sales**: Companies (list + detail + merge), Contacts (list + detail + timeline + merge), Deals (Kanban board + list + detail), Activities (typed: notes/calls/meetings/tasks/emails), Pipelines, Quotes (with line items), Products (with pricing models), Forecasting (dashboard with weighted pipeline)
    -   **Marketing**: Campaigns, Sequences (multi-step outreach), Templates (email templates + snippets), Segments, Workflows (trigger/action builder), Lead Scoring (qualification slabs)
    -   **Service**: Support Tickets, Customer Health

### Backend
-   **Technology**: Express 5, TypeScript, esbuild.
-   **API**: RESTful API with Zod validation.
-   **Real-time**: Server-Sent Events (SSE) for chat responses.

### Data Layer — Five-Tier Database Schema (109 tables)

The database follows a five-tier architecture using serial IDs (single-workspace, no multi-tenant isolation):

#### Tier 1 — System Reference Tables (8 tables)
-   `sysBrands` — 3 brands (Onesource, Snowkap, Procure)
-   `sysProducts` — Products with brand FK, self-referencing parent
-   `sysChannels` — 6 channels (email, linkedin, whatsapp, sms, web, paid_ad)
-   `sysComplianceJurisdictions` — GDPR_EU, CANSPAM_US, DPDPA_IN
-   `sysLifecycleStages` — 9 stages from raw_lead to churned
-   `sysDealStages` — 8 stages from discovery to closed_lost
-   `sysEventTypes` — 9 event types with scoring
-   `sysSourceSystems` — External system integrations (HubSpot, Salesforce, Apollo, LinkedIn, Web Scraper)

#### Tier 2 — Tenant Core Tables (enriched existing + new)
-   `companies` — Enriched with parentAccountId, accountStatus, annualRevenue, linkedinUrl, dedupHash, region, foundedYear
-   `contacts` — Enriched with firstName, lastName, emailVerified, buyerRole, lifecycleStage, leadScore, assignedRepId, dedupHash
-   `deals` — Enriched with pipelineId, dealStageCode, winProbability, ownerId, territoryId, dealType, lossReason
-   `campaigns` — Enriched with campaignType, budget, segmentId, brandId
-   `engagementEvents` — Enriched with campaignStepId, scorePoints, metadataJson
-   `activities` — Sales activities (calls, meetings, emails, tasks, notes)
-   `consentRecords` — GDPR/CAN-SPAM consent tracking per contact/channel

#### Tier 3 — Tenant Variable Tables (~60 tables)
**Campaign & Segmentation (16 tables):**
-   `campaignSteps`, `campaignRecipients`, `segments`, `personas`, `pmfMatrix`
-   `pipelines`, `territories`, `emailDomains`, `contentAssets`
-   `contracts`, `customerHealth`, `renewals`, `supportTickets`
-   `attributionTouches`, `slaDefinitions`, `sysSchemaFieldMap`

**Extended Business (22 tables):**
-   `pricingModels`, `pmfVariants`, `valueClaims`, `qualificationSlabs`
-   `contentVariants`, `externalSignals`, `vectorStores`, `vectorEmbeddings`
-   `agentWorkflows`, `agentActions`, `agentTriggers`
-   `bookingLinks`, `eventsWebinars`, `eventsTradeShows`, `referralPrograms`
-   `dataQualityRules`, `seoKeywords`, `segmentDriftLog`, `suppressionEntries`
-   `notificationRules`, `linkedinMessages`, `whatsappMessages`

**Domain Extensions (19 tables):**
-   **Impact**: `impactMetrics`, `financialOutcomes`, `nonFinancialOutcomes`
-   **Process Model**: `playbookStages`, `stageTransitions`, `stageDependencies`, `feedbackSignals`, `refinementActions`
-   **Strategic Assessment**: `eightQuestionResponses`
-   **Customer Interaction**: `customerMeetingNotes`, `customerRecordings`, `customerFeedbackCaptures`
-   **Product Development**: `featureRequirements`, `backlogItems`, `productInsights`
-   **Human-AI Workload**: `raciEntries`, `aiWorkloadAllocations`, `humanTimeInvestments`
-   **Multimodal**: `multimodalAssets`, `transcriptionRecords`, `ocrRecords`, `multimodalEmbeddings`, `multimodalAnnotations`, `multimodalProcessingJobs`

#### Tier 4 — Access & Auth (8 tables)
-   `authRoles`, `authPermissions`, `authRolePermissions`, `authUserRoles`
-   `authApiKeys`, `auditLog`, `dataSubjectRequests`
-   (existing `users` table serves as auth_users)

#### Tier 5 — Cache & Performance (12 tables)
-   `cacheLeadScores`, `cacheCampaignMetrics`, `cacheFunnelMetrics`
-   `cachePipelineForecast`, `cacheRepActivityMetrics`, `cacheCustomerHealth`
-   `cacheCohortAnalysis`, `cacheDedupCandidates`, `cacheTokenLookup`
-   `etlTokenMap`, `etlIngestionJobs`, `etlUnresolvedTokens`

### CRM Integration
-   Full CRUD for all CRM entities (companies, contacts, deals, campaigns, activities, segments, pipelines, support tickets, customer health).
-   Automatic graph node creation for CRM entities, linked via `graphNodeIri`.
-   Multi-source tracking and support for Onesource, Snowkap, Procure brands.
-   Defined deal stages and campaign statuses.
-   Tier 1 seed data endpoint (`POST /api/seed`) for reference data.

### API Endpoints

**Existing Core:**
-   `/api/conversations` — CRUD + chat (SSE)
-   `/api/graph` — snapshot, parse
-   `/api/companies`, `/api/contacts`, `/api/deals`, `/api/campaigns` — CRUD
-   `/api/engagement-events`, `/api/statements`, `/api/contradiction-logs`
-   `/api/state-transition-rules`, `/api/state-logs`, `/api/decay-profiles`
-   `/api/rss/*` — RSS feed management

**CRM Entity Endpoints:**
-   `/api/activities` — GET, POST, GET/:id, PATCH/:id, DELETE/:id
-   `/api/consent-records` — GET, POST
-   `/api/segments` — CRUD
-   `/api/personas` — CRUD
-   `/api/pipelines` — CRUD
-   `/api/pipeline-stage-automations` — CRUD
-   `/api/territories` — CRUD
-   `/api/content-assets` — CRUD (email templates + snippets)
-   `/api/content-variants` — GET, POST (template variants)
-   `/api/contracts` — CRUD
-   `/api/support-tickets` — CRUD
-   `/api/renewals` — CRUD
-   `/api/customer-health` — GET, POST
-   `/api/attribution-touches` — GET, POST
-   `/api/pricing-models` — CRUD
-   `/api/agent-workflows` — CRUD
-   `/api/agent-actions` — GET, POST, DELETE (workflow actions)
-   `/api/agent-triggers` — GET, POST, DELETE (workflow triggers)
-   `/api/impact-metrics` — CRUD
-   `/api/playbook-stages` — CRUD
-   `/api/quotes` — CRUD + `/api/quotes/:id/line-items` (GET, POST)
-   `/api/quote-line-items/:id` — DELETE
-   `/api/qualification-slabs` — CRUD
-   `/api/forecasting` — GET (pipeline forecast aggregation)
-   `/api/lead-scoring/recalculate` — POST
-   `/api/contacts/merge` — POST (merge two contacts)
-   `/api/companies/merge` — POST (merge two companies)
-   `/api/campaigns/:id/steps` — GET, POST (sequence steps)
-   `/api/campaigns/:id/recipients` — GET, POST (sequence enrollment)
-   `/api/campaign-steps/:id` — DELETE
-   `/api/campaign-recipients/:id` — PATCH (update status)

**System Reference (read-only):**
-   `/api/sys/brands`, `/api/sys/channels`, `/api/sys/lifecycle-stages`
-   `/api/sys/deal-stages`, `/api/sys/event-types`, `/api/sys/products`
-   `/api/sys/compliance-jurisdictions`, `/api/sys/source-systems`
-   `/api/seed` — POST to populate Tier 1 reference data

### RSS News Feed System
-   **Functionality**: User-managed RSS feed fetching and auto-ingestion.
-   **Sources**: User-configurable via `rss_feeds` table; includes 26 default ET B2B feeds across 22 topics.
-   **Processing**: Deduplication, automatic processing via ReACT ingestion agent, CRM company auto-creation.
-   **AI Summary Enrichment**: Auto-detects if feed provides summary/description. If missing or too short (<20 chars), uses GPT-4.1 web search (OpenAI Responses API with `web_search_preview` tool) to fetch and generate summary + details. Stored with `summarySource` field ("feed" or "gpt-web-search").
-   **Schema Fields**: `summary` (2-3 sentence overview), `details` (extended analysis with key facts, companies, market impact), `summarySource` (origin: feed vs gpt-web-search).
-   **Scheduling**: Periodic fetching every 60 minutes.
-   **API**: Endpoints for listing, filtering, fetching, embedding, status, and feed management.
-   **UI**: Dedicated `/rss` page with feed management, article display showing summary, details, and source badges (AI Summary / Feed Summary).

### Statement Versioning & Contradiction Resolution
-   `statements` table for versioned facts with temporal bounds and bi-temporal tracking.
-   Confidence scoring and source provenance.
-   5-strategy contradiction resolution (manual override, source priority, confidence, recency, consensus).
-   Temporal reasoning engine utilizing Allen's 13 interval relations and 5 decay profiles.

### Graph & Ontology Model
-   OWL-inspired 6-layer architecture (plus Versioning, Temporal layers).
-   150+ node types, 130+ ontology predicates with cross-layer property axioms.
-   VIBGYOR color mapping for 3D graph visualization.
-   Nodes identified by IRI, connected by edges via ontology predicates.
-   AI-powered `parse` endpoint uses 6-layer extraction.
-   Chat endpoint uses layer-aware traversal (L1→L5 flow, L6 enrichment).

### OWL Ingestion Agent (ReACT Framework)
-   **Framework**: Full ReACT (Reason + Act) cycle with 8 stages.
-   **Stages**: Ontology Query, Entity Extraction & Disambiguation, Relationship Building (24 property chains), Data Property Extraction & Facet Validation, Statement Versioning & Contradiction Resolution, Temporal Reasoning & Signal Decay, SWRL Rule Evaluation & Inference, Database Write-Back.
-   **Features**: SSE events for progress, 8 intelligence domains, 3-tier personalization context, web search for entity enrichment, 7 quality criteria.

### AI Integration
-   **Provider**: OpenAI API.
-   **Models**: GPT-4.1 for reasoning.
-   **Features**: Chat completions, text parsing, ingestion agent.
-   **Web Search**: OpenAI Responses API with `web_search_preview` tool.

### UI Layout
-   **Structure**: Sidebar, Header, main content area.
-   **Workbench**: Left panel for chat/mode, right for graph canvas/details.
-   **CRM Pages**: Consistent layout with search, card list, and dialogs.
    -   Companies, Contacts, Deals, Campaigns (original)
    -   Activities, Segments, Pipelines, Support Tickets, Customer Health (new)
-   **Sidebar Navigation**: Organized into Knowledge Graph, Sales, Marketing, Service, System groups.
-   **Detail Views**: Contacts, Companies, Deals pages support `/crm/entity/:id` detail views with editable properties, associations, activity timelines, and merge functionality.
-   **Kanban Board**: Deals page has Board/List toggle with drag-and-drop stage management.
-   **Workflow Builder**: Visual trigger → action step builder for automation.
-   **Forecasting Dashboard**: Summary cards (pipeline, weighted, won, lost) with stage breakdown table and progress bars.
-   **3D Graph Visualization**: `GraphCanvas3D` uses Three.js, `react-three-fiber`, `drei` with VIBGYOR coloring and ring-based positioning.

## External Dependencies

### Database
-   **PostgreSQL**: `DATABASE_URL` environment variable.
-   `connect-pg-simple` (session storage).
-   Drizzle Kit (migrations).

### AI Services
-   **OpenAI API**: `AI_INTEGRATIONS_OPENAI_API_KEY`, `AI_INTEGRATIONS_OPENAI_BASE_URL`.

### NPM Packages
-   `drizzle-orm`, `drizzle-zod`
-   `@tanstack/react-query`
-   `openai`
-   `zod`
-   `@radix-ui/*`
-   `wouter`
-   `date-fns`
-   `three`, `@react-three/fiber`, `@react-three/drei`
