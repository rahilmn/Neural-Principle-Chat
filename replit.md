# Powerweave Unified Ontology Workbench

## Overview

A knowledge graph and ontology management application built for AI-assisted Product-Market Fit analysis with integrated CRM execution capabilities. The system models PMF concepts through an OWL ontology centered on ProductMarketFit as the dominant node, enabling users to ingest unstructured text, parse it into structured graph nodes/edges, and query the knowledge base through conversational AI.

The application serves three brands: **Onesource**, **Snowkap**, and **Procure**, with two primary spaces:
1. **Knowledge Graph Workbench** - AI query chat and 3D visualization for ontology exploration
2. **CRM Execution Space** - Managing companies, contacts, deals, and campaigns

The ontology follows a 6-layer information architecture (Phases 0-3) with 128+ OWL classes (including 9 Phase 1 superclass declarations), 118 object properties, 82 data properties, 165 named individuals, full OWL 2 QL Turtle serialization, 38 Phase 0 SQL constraints + 47 Phase 1 SHACL-SQL constraints across 7 perspectives each, 5-strategy contradiction resolution, Allen's 13 Interval Relations, Event Calculus fluents, 5 temporal decay profiles, and 4 decay function types. Intelligence flows: L1 (Market) → L2 (Company/Product/Sales) → L3 (Person) → L4 (PMF Convergence) → L5 (CRM Action), with L6 (ESG) enriching L2 and L4.

## User Preferences

Preferred communication style: Simple, everyday language.

## Recent Changes (Feb 2026)

- **Phase 3 OWL/RDF Turtle Serialization**: Created `shared/ontology.ts` with complete Phase 3 metadata (136 classes, 123 object properties, 65 data properties, 102 named individuals, 20 namespaces, 24 Snowkap bridge mappings), `server/turtle.ts` Turtle generator, and API endpoints (`GET /api/ontology/turtle`, `GET /api/ontology/stats`)
- Updated OntologyPage with Turtle export button, serialization statistics panel, and Phase 3 types
- Expanded OWL_TYPES with Phase 3 classes: Signal, BacklogItem, PersonalityConstruct, BuyerRole, Newsletter, Collateral, Task, Agent, AiAgentGuideline, IntentTrigger, SynonymRedirect, StatementStatus, ResolutionStrategy, TermAction
- Added Phase 3 object properties to ONTOLOGY_PREDICATES: belongsToBrand, hasUserJourney, belongsToEpic, hasDeliverable, hasIssue, hasUiScreen, relatedToCompany, hasDemoTrack, hasCampaignSequence, nextStepOnCondition, allocatedToFunnelStage, belongsToCampaign, hasDeal, hasCollateral
- Integrated Phase 2 specification: expanded OWL_TYPES to 115+ node types, added LAYER_GROUPS mapping for 6-layer architecture, expanded ONTOLOGY_PREDICATES to 130+ property axioms
- Updated graph visualization: added VIBGYOR color mappings for all Phase 2 node types, added superclass types (PortersFiveForces, PestelAnalysis, SwotAnalysis, IndustryGeography)
- Enhanced AI integration: updated parse and chat system prompts with 6-layer architecture awareness and layer-aware traversal guidance
- Redesigned OntologyPage: 10 expandable layer sections (L1-L6 + L2A/L2B/L2C sublayers + Versioning + Temporal), cross-layer links visualization, 130+ predicates grouped by category
- Migrated from inline top-bar navigation to Shadcn SidebarProvider layout
- Added CRM Execution pages: Companies, Contacts, Deals, Campaigns
- Added CRM database tables with graph_node_iri linkage for visualization integration
- Added statement versioning table with temporal bounds, confidence scoring, source system tracking
- Removed legacy AppTopBar from all pages (Workbench, GraphExplorer, OntologyPage, SettingsPage)
- **Phase 0 Implementation**: Complete foundational layer with:
  - Database tables: `contradiction_logs`, `state_transition_rules`, `state_logs`, `decay_profiles` with `supersededAt` bi-temporal tracking on statements
  - Temporal reasoning engine (`server/temporal.ts`): Allen's 13 interval relations, 5 decay profiles (contact engagement, market signal, financial, tech stack, regulatory compliance), Event Calculus fluents
  - 5-strategy contradiction resolution: manual override > source priority > confidence > recency > consensus with automatic detection on statement creation
  - 51 Phase 0 named individuals in ontology: Allen relation inverses, decay profiles, Event Calculus predicates, source system priorities, domain modules, state transition rules
  - 38 SQL constraints across 7 perspectives (Internet Research, PMF Qualification, Segmentation, Campaigns, CRM Activity, Statement Versioning, Temporal Reasoning) + 6 cascading invalidation chains
  - 15+ Phase 0 API endpoints: contradiction logs, state transition rules, state logs, decay profiles, temporal computation (Allen relations, decay weights), constraint/cascade reference data
  - OntologyPage Phase 0 Constraints panel: expandable section showing all 38 constraints, source priority ranking, cascading invalidation chains
- **Phase 1 Terminology Normalization Implementation**: Complete terminology layer with:
  - 9 Phase 1 superclass declarations in `shared/ontology.ts`: Analysis, PmfConstruct, CrmEntity, EsgTaxonomy, EsgAssessment, EsgMaturity, EsgResource, TemporalConstruct, DecayFunctionType
  - Full class hierarchy with subClassOf relationships: Analysis → PortersFiveForces/PestelAnalysis/SwotAnalysis/BMC/SASB; PmfConstruct → ICP/Persona/PmfMatrixCell/TargetingRule/MessagingPillar; CrmEntity → Campaign/Deal/EngagementEvent/Collateral/Task etc.; EsgTaxonomy → EsgDomain/EsgCategoryGroup/EsgCategory/SdgTarget; EsgAssessment → AssessmentNode/AssessmentScore/CalculatedValue/ReportingValue/DisclosureStandard; EsgMaturity → CategoryMaturity/DomainMaturity/MaturityLevel/MaturityScore; EsgResource → ResourceUnit/WaterUsage/WasteOutput; TemporalConstruct → TemporalInstant/TemporalInterval/AllenRelation/DecayProfile/StateTransitionRule/StateLog/FunnelStageTenure
  - 5 new Phase 1 object properties: hasAssessmentScore, meetsPerformanceIndicator, hasDomainMaturity, enrichesSustainabilitySignal, hasDecayFunctionType
  - 16 new Phase 1 data properties: esgAssessmentValue, esgReportingDate, esgCategoryLabel, sdgNumber, sdgLabel, maturityLevelValue, maturityLevelLabel, currentMaturityValue, targetMaturityValue, esgWeightValue, disclosureStandardName, waterUsageVolume, wasteOutputVolume, energyConsumption, floorWeight
  - 9 new Phase 1 named individuals: StandardIFRS (5th disclosure standard), DecayExponential/DecayLinear/DecayLogarithmic/DecayStep (4 decay function types), SourceApollo/SourcePinecone/SourceMailwarm/SourceQev (4 expanded source systems per CR-1-VER-06)
  - 47 Phase 1 SHACL-SQL constraints across 7 perspectives (Internet Research: 6, PMF Qualification: 5, Segmentation: 5, Campaigns: 5, CRM Activity: 12, Temporal Reasoning: 7, Term Versioning: 7) with Phase 0 extension tracking
  - AllenRelation equivalentClassOneOf expanded from 7 to 13 (all base + inverse relations)
  - OntologyPage Phase 1 Constraints panel: expandable section showing all 47 constraints grouped by perspective with Phase 0 extension indicators

## System Architecture

### Frontend Architecture
- **React 18** with TypeScript, using Vite for bundling and HMR
- **Wouter** for lightweight client-side routing
- **Shadcn SidebarProvider** layout with AppSidebar component grouping navigation into Knowledge Graph, CRM Execution, and System sections
- **TanStack Query v5** for server state management with custom hooks in `/client/src/hooks/`
- **Shadcn/ui** components built on Radix UI primitives, styled with Tailwind CSS
- Dark-mode-first design (CSS custom properties in `index.css`)
- Path aliases: `@/` → `client/src/`, `@shared/` → `shared/`

### Pages
- `/` - Workbench (Query/Embed modes + 3D graph)
- `/graph` - Graph Explorer (dedicated graph analysis)
- `/ontology` - Ontology reference and document editor
- `/settings` - UX controls and API reference
- `/crm/companies` - Company management (CRUD + search)
- `/crm/contacts` - Contact management (CRUD + search + company linking)
- `/crm/deals` - Deal pipeline (CRUD + search + stage tracking)
- `/crm/campaigns` - Campaign management (CRUD + search + status tracking)

### Backend Architecture
- **Express 5** server with TypeScript, compiled via esbuild for production
- RESTful API pattern with typed route definitions
- SSE (Server-Sent Events) for streaming chat responses from OpenAI
- Route handlers in `server/routes.ts` with Zod validation
- Static file serving handled by `server/static.ts` (production) or Vite middleware (development)

### Data Layer
- **PostgreSQL** database with connection via `pg` Pool
- **Drizzle ORM** for type-safe queries and schema management
- Schema defined in `shared/schema.ts` with `drizzle-zod` for runtime validation
- Tables: `users`, `conversations`, `messages`, `ontologyDocuments`, `graphNodes`, `graphEdges`, `companies`, `contacts`, `deals`, `campaigns`, `engagementEvents`, `statements`
- Storage abstraction in `server/storage.ts` implementing `IStorage` interface

### CRM Integration
- CRM entities (companies, contacts, deals, campaigns) have dedicated tables with full CRUD
- Each CRM entity auto-creates a graph node via `graphNodeIri` field on POST
- Graph nodes use `urn:pw:<Type>:<hash>` IRI format
- Multi-source tracking via `sourceSystem` field (manual, hubspot, brevo, notion, supabase, llm, scraper)
- Three brands supported: Onesource, Snowkap, Procure
- Deal stages: discovery, proposal_requested, proposal_shared, revision, it_due_diligence, negotiation, won, lost, cold
- Campaign statuses: draft, scheduled, active, paused, completed

### Statement Versioning & Contradiction Resolution (Phase 0)
- `statements` table tracks versioned facts with temporal bounds (valid_from, valid_to), bi-temporal `supersededAt` column
- Confidence scoring (0-100) and source system provenance
- 5-strategy contradiction resolution: manual_override > source_priority > confidence > recency > consensus
- `contradiction_logs` table: full audit trail of detected contradictions with resolution strategy and winner/loser
- `state_transition_rules` table: Event Calculus state machine definitions per domain module
- `state_logs` table: Event Calculus fluent tracking with initiated/terminated events
- `decay_profiles` table: configurable temporal decay parameters (half-life days, floor weight, curve type)
- Source system priority ranking: manual=1, notion=2, supabase=3, hubspot=4, brevo=5, llm=6, scraper=7, unknown=8
- Temporal reasoning engine (`server/temporal.ts`): Allen's 13 interval relations, 5 preset decay profiles, bi-temporal query patterns

### Graph & Ontology Model (Phase 2 — 6-Layer Architecture)
- OWL-inspired type system with 115+ node types organized by 6 information layers + 2 cross-cutting layers
- LAYER_GROUPS constant maps L1-L6 + Versioning + Temporal with sublayers for L2 (L2A/L2B/L2C)
- DOMAIN_GROUPS preserved for backward compatibility (8+1 domains)
- 130+ ONTOLOGY_PREDICATES with cross-layer property axioms
- VIBGYOR color mapping for visual differentiation in 3D graph
- Nodes have IRI identifiers (URN format), labels, descriptions, and JSON data blobs
- Edges connect nodes via ontology predicates
- Parse endpoint (`POST /api/graph/parse`) uses OpenAI with 6-layer-aware extraction
- Chat endpoint uses layer-aware traversal guidance (L1→L2→L3→L4→L5 flow, L6 enrichment)

### Two-Phase Knowledge Extraction Pipeline
- Phase 1: Segments input text into semantic chunks
- Phase 2: Maps chunks to ontology nodes across 6 layers with traceability metadata

### AI Integration
- OpenAI API via Replit AI Integrations (`AI_INTEGRATIONS_OPENAI_API_KEY`, `AI_INTEGRATIONS_OPENAI_BASE_URL`)
- Chat completions for query answering and knowledge extraction
- Streaming responses via SSE for real-time user feedback

## External Dependencies

### Database
- **PostgreSQL** via `DATABASE_URL` environment variable
- Session storage uses `connect-pg-simple` for persistent sessions
- Schema migrations managed by Drizzle Kit (`npm run db:push`)

### AI Services
- **OpenAI API** (or compatible endpoint) for chat completions, text parsing, image generation
- Environment variables: `AI_INTEGRATIONS_OPENAI_API_KEY`, `AI_INTEGRATIONS_OPENAI_BASE_URL`

### NPM Packages (Key)
- `drizzle-orm` + `drizzle-zod` for database operations
- `@tanstack/react-query` for async state management
- `openai` SDK for AI completions
- `zod` for runtime validation across client/server
- Radix UI primitives (`@radix-ui/*`) for accessible components
- `wouter` for routing, `date-fns` for date formatting
- `three`, `@react-three/fiber`, `@react-three/drei` for 3D graph visualization

## UI Layout

### App Shell
- **Sidebar**: 14rem width, Shadcn SidebarProvider with collapsible toggle
- **Header**: 40px height with sidebar trigger and "Powerweave Ontology Workbench" text
- **Main content**: Full remaining viewport, overflow hidden, content scrolls within pages

### Workbench Layout
- **Left panel** (34%): Mode toggle (Query/Embed) + chat panel with horizontal session tabs
- **Right panel** (66%): Graph canvas + node details sidebar + filter panel
- **Compact styling**: Extra-small text, minimal padding, tight spacing throughout

### CRM Pages Layout
- Consistent pattern: Header with title + count + create button, search bar, card list
- Create dialogs with proper form validation
- Cards with hover-elevate effect showing entity details and badges

### 3D Graph Visualization (GraphCanvas3D)
- Three.js via react-three-fiber with drei helpers
- VIBGYOR domain-based coloring scheme
- Ring-based positioning with force-repulsion collision avoidance
- WebGL fallback for unsupported browsers

