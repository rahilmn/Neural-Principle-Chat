# Powerweave Unified Ontology Workbench

## Overview

The Powerweave Unified Ontology Workbench is a knowledge graph and ontology management application designed for AI-assisted Product-Market Fit (PMF) analysis with integrated CRM execution capabilities. It models PMF concepts using an OWL ontology centered on "ProductMarketFit" as the dominant node. The system allows users to ingest unstructured text, parse it into structured graph nodes and edges, and query the knowledge base using conversational AI.

The application supports three brands (Onesource, Snowkap, Procure) and features two primary spaces:
1.  **Knowledge Graph Workbench**: Provides an AI query chat interface and a 3D visualization for exploring the ontology.
2.  **CRM Execution Space**: Manages companies, contacts, deals, and campaigns.

The ontology employs a 6-layer information architecture with 128+ OWL classes, 118 object properties, 82 data properties, and 165 named individuals. It includes a comprehensive system of constraints (SQL and SHACL-SQL), functional properties, cardinality rules, cross-layer links, agent traversal paths, and a 5-strategy contradiction resolution mechanism incorporating Allen's 13 Interval Relations and Event Calculus fluents. The intelligence flow is structured from Market (L1) through Company/Product/Sales (L2), Person (L3), PMF Convergence (L4), to CRM Action (L5), with ESG (L6) enriching L2 and L4.

Phase 3 adds OWL 2 QL Turtle serialization with 43 SHACL-SQL constraints across 7 perspectives (Internet Research, PMF Qualification, Segmentation, Campaigns, CRM Activity, Statement Versioning, Temporal Reasoning), 16 enumerated classes, 35 functional properties (19 object + 16 data), 4 enforced subclass hierarchies, and 810 Turtle statements.

Phase 4 adds formal class hierarchy (83 rdfs:subClassOf axioms: 46 core + 23 ESG + 7 versioning + 7 temporal), disjointness axioms (12 groups, ~331 pairs), covering axioms (5), OWL restriction axioms (67 total: 25 existential + 15 universal + 5 exact cardinality + 18 min/max cardinality + 4 hasValue), 16 defined classes (7 core + 3 ESG + 3 versioning + 3 temporal), and 45 SHACL-SQL constraints across 7 perspectives. Phase 4 introduces ~330 new axioms. Cumulative total: 223 constraints across all 5 phases (0-4).

Phase 5 adds property chains (24 chains for AI agent traversal), inverse properties (17 pairs), property characteristics (44 rows including symmetric/transitive/reflexive/irreflexive/asymmetric), domain/range refinements, 9 SPARQL agent traversal examples, and 45 SHACL-SQL constraints across 7 perspectives. Cumulative total: 268 constraints across phases 0-5.

Phase 6 adds exhaustive data property definitions with XSD facet restrictions: 137 total data properties (102 core + 11 versioning + 24 temporal) across 11 intelligence layers (Core, Company, Market, Product, Person, Sales, CRM, ESG, PMF, Versioning, Temporal). Includes 107 functional properties, 10 multi-valued, 27 regex patterns, 38 numeric ranges, 26 string lengths. ~489 new axioms. 45 SHACL-SQL constraints across 7 perspectives. Cumulative total: 313 constraints, ~1,659 running axiom total across Phases 3-6.

Phase 7 adds Named Individuals & ABox Assertions: 91 concrete individuals (64 core + 9 versioning + 18 temporal) across 13 sections (Brands, Products & Modules, Industries, Companies, Contacts & Profiles, ICP/Segments/Personas, Demo Tracks, Deals & Interactions, Campaigns & Sequences, Engagement & Scores, ESG, Versioning, Temporal). Includes ~495 ABox assertions (~350 core + ~55 versioning + ~90 temporal), ~41 reasoner-inferred triples, 26 standalone link assertions, and 24 reasoner inference verifications. 45 SHACL-SQL constraints across 7 perspectives (IR:6, PMF:5, SEG:5, CMP:6, CRM:6, VER:7, TMP:10). Cumulative total: 358 constraints, ~1,755 running axiom total across Phases 3-7.

Phase 8 adds SWRL Rules & Inference Patterns: 60 SWRL rules across 11 categories (38 core + 5 ESG + 7 versioning + 10 temporal). Categories: Contact Scoring (3), Company Readiness (6), Person Intelligence (9), Sales Pipeline (3), CRM Execution (4), PMF Convergence (4), Sentiment & Transcript (6), Data Quality (3), ESG (5), Statement Versioning (7), Temporal Reasoning (10). 5 rule execution priority groups (P0 real-time through P4 weekly batch). 31 inferred-flag data properties (12 core + 3 ESG + 7 versioning + 9 temporal). ~190 new axioms. 45 SHACL-SQL constraints across 7 perspectives (IR:6, PMF:5, SEG:5, CMP:6, CRM:6, VER:7, TMP:10). Cumulative total: 403 constraints, ~1,855 running axiom total across Phases 3-8.

Phase 9 adds Competency Questions & SPARQL Validation: 52 competency questions (35 original + 7 versioning + 10 temporal) across 12 intelligence categories (Company Intelligence, Person Intelligence, Sales Intelligence, CRM Execution, PMF Convergence, Product Intelligence, Cross-Layer/Agent Workflow, Data Quality & Governance, ESG & SDG Alignment, Statement Versioning & Contradiction, Temporal Reasoning). 22 property chain coverage tests (15 original + 2 versioning + 5 temporal). Each CQ includes validated SPARQL query, expected result against Phase 7 seed data, and phases exercised. Phase 9 adds no new axioms — it validates existing ontology structure through acceptance-test queries. 45 SHACL-SQL constraints across 7 perspectives (IR:6, PMF:5, SEG:5, CMP:6, CRM:6, VER:7, TMP:10). Cumulative total: 448 constraints, ~1,855 running axiom total across Phases 3-9.

Phase 10 adds Deployment, Governance & Evolution Plan: 5-layer deployment architecture (Data Sources, Ingestion Layer, Knowledge Graph, Agent Layer, Execution Layer) with versioning extensions (Statement Versioner, TermVersionLog+ContradictionLog, Versioning Audit Agent) and temporal extensions (Temporal Extent Tracker, Signal Decay Engine, Temporal Fluent Manager, Temporal Audit Agent). 9 infrastructure stack components. 11 SHACL validation shapes (4 base + 3 versioning + 4 temporal) with 49 total shape properties. Semantic versioning rules (MAJOR/MINOR/PATCH). 13 version history entries. 5-step change request process. RACI governance matrix (15 activities across 4 roles). 7 governance principles (incl. mandatory statement versioning and mandatory temporal reasoning). 19 monitoring metrics (9 original + 5 versioning + 5 temporal). 8 weekly health dashboard items. 5-phase migration plan (M1-M5). 5 evolution roadmap milestones (v1.0 through v2.0). Final ontology summary across all 11 phases. 15 cumulative axiom categories. Grand total: ~2,200+ axioms/assertions. 45 SHACL-SQL constraints across 7 perspectives (IR:6, PMF:5, SEG:5, CMP:6, CRM:6, VER:7, TMP:10). Cumulative total: 499 constraints, ~2,200+ running axiom total across Phases 0-10. Ontology version: 1.3.0.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
-   **Technology Stack**: React 18 with TypeScript, Vite for bundling, Wouter for routing.
-   **UI/UX**: Shadcn/ui components built on Radix UI, styled with Tailwind CSS, dark-mode-first design, Shadcn SidebarProvider layout.
-   **State Management**: TanStack Query v5 for server state.
-   **Pages**:
    -   `/` - Workbench (Query/Embed modes + 3D graph visualization)
    -   `/graph` - Dedicated Graph Explorer
    -   `/ontology` - Ontology reference and document editor
    -   `/rss` - RSS News Feed (Google News ingestion + auto-embed)
    -   `/settings` - UX controls and API reference
    -   CRM Pages: `/crm/companies`, `/crm/contacts`, `/crm/deals`, `/crm/campaigns` for CRUD operations.

### Backend Architecture
-   **Technology Stack**: Express 5 server with TypeScript, compiled via esbuild.
-   **API**: RESTful API with typed route definitions and Zod validation.
-   **Real-time**: SSE (Server-Sent Events) for streaming chat responses.

### Data Layer
-   **Database**: PostgreSQL.
-   **ORM**: Drizzle ORM for type-safe queries, schema defined in `shared/schema.ts` with `drizzle-zod`.
-   **Core Tables**: `users`, `conversations`, `messages`, `ontologyDocuments`, `graphNodes`, `graphEdges`, `companies`, `contacts`, `deals`, `campaigns`, `engagementEvents`, `statements`, `rss_articles`.
-   **Storage**: Abstracted via `server/storage.ts` implementing `IStorage`.

### CRM Integration
-   Dedicated tables for CRM entities (companies, contacts, deals, campaigns) with full CRUD functionality.
-   Automatic graph node creation for each CRM entity, linked via `graphNodeIri`.
-   Multi-source tracking (`sourceSystem` field) and support for three brands (Onesource, Snowkap, Procure).
-   Defined deal stages and campaign statuses.

### RSS News Feed System
-   **File**: `server/rss-feed.ts` for Google News RSS fetching and auto-ingestion pipeline.
-   **Topics**: economics, industry, manufacturing, supply chains, sustainability, ESG (6 feeds from Google News).
-   **Deduplication**: By GUID and SHA256 link hash in `rss_articles` table. Status tracking: new/embedded/error/skipped.
-   **Auto-ingestion**: New articles automatically processed through ReACT ingestion agent (`server/ingestion-agent.ts`), creating conversation per article.
-   **Scheduling**: Periodic fetch every 60 minutes, starts on server boot.
-   **API**: `GET /api/rss/articles` (list/filter), `POST /api/rss/fetch` (manual trigger), `POST /api/rss/embed/:id` (manual embed), `GET /api/rss/status` (dashboard counts).
-   **UI**: `/rss` page with article list, status filters, manual fetch/embed buttons, status dashboard.

### Statement Versioning & Contradiction Resolution (Phase 0)
-   `statements` table for versioned facts with temporal bounds and bi-temporal tracking.
-   Confidence scoring and source system provenance for statements.
-   5-strategy contradiction resolution (manual override > source priority > confidence > recency > consensus).
-   Dedicated tables for `contradiction_logs`, `state_transition_rules`, `state_logs`, and `decay_profiles`.
-   Temporal reasoning engine (`server/temporal.ts`) implementing Allen's 13 interval relations and 5 decay profiles.

### Graph & Ontology Model (6-Layer Architecture)
-   OWL-inspired type system with 115+ node types organized into 6 information layers + 2 cross-cutting layers (Versioning, Temporal).
-   `LAYER_GROUPS` constant maps layers and sublayers.
-   130+ `ONTOLOGY_PREDICATES` with cross-layer property axioms.
-   VIBGYOR color mapping for 3D graph visualization.
-   Nodes identified by IRI (URN format) with labels, descriptions, and JSON data blobs. Edges connect nodes via ontology predicates.
-   AI-powered `parse` endpoint (`POST /api/graph/parse`) uses 6-layer-aware extraction.
-   Chat endpoint uses layer-aware traversal guidance (L1→L2→L3→L4→L5 flow, L6 enrichment).

### OWL Ingestion Agent (ReACT Framework)
-   **File**: `server/ingestion-agent.ts` (~1,080 lines)
-   **Framework**: Full ReACT (Reason + Act) cycle with 8 discrete stages, each using separate LLM calls for precision
-   **Stages**:
    1. Ontology Query — Structural Reconnaissance (domain identification, candidate class selection)
    2. Entity Extraction & Disambiguation (with web search enrichment, existing graph matching)
    3. Relationship Building via Property Chains (24 chains, layer-by-layer L1→L6)
    4. Data Property Extraction & Facet Validation (15 XSD facet validations)
    5. Statement Versioning & Contradiction Resolution (5-strategy hierarchy)
    6. Temporal Reasoning & Signal Decay (5 decay profiles, Allen's 13 intervals)
    7. SWRL Rule Evaluation & Inference Materialization (60 rules across 5 priority tiers)
    8. Database Write-Back (provenance-tracked, deduplicated)
-   **SSE Events**: stage (progress), token (streaming text), summary (final metrics), done, error
-   **Intelligence Domains**: 8 domains (Market, Company, Person, Product, Sales, PMF, CRM, ESG)
-   **PersonalizationContext Assembly**: 3-tier system (Segment Messaging, Company Signals, Person Profile)
-   **Web Search**: Entity enrichment via OpenAI research assistant (Wikidata/DBpedia cross-referencing)
-   **Quality Criteria**: 7 enforced criteria including ontological fidelity, graph consistency, versioning integrity

### AI Integration
-   OpenAI API for chat completions, text parsing, ingestion agent. Configured via `OPENAI_API_KEY` secret (user's OpenAI developer account).
-   Streaming responses via SSE for real-time user feedback.
-   Analysis model: GPT-4.1 for all reasoning stages.
-   Web search: OpenAI Responses API with `web_search_preview` tool for internet-enabled entity enrichment (Wikidata/DBpedia cross-referencing), with GPT-4.1 chat fallback.

### UI Layout
-   **App Shell**: Sidebar (14rem, collapsible), Header (40px, "Powerweave Ontology Workbench"), main content area.
-   **Workbench Layout**: Left panel (34%) for mode toggle and chat, right panel (66%) for graph canvas, node details, and filters. Compact styling.
-   **CRM Pages Layout**: Consistent pattern with header, search, card list, and create dialogs.
-   **3D Graph Visualization (GraphCanvas3D)**: Uses Three.js via `react-three-fiber` and `drei`. Features VIBGYOR coloring, ring-based positioning with force-repulsion, and WebGL fallback.

## External Dependencies

### Database
-   **PostgreSQL**: Accessed via `DATABASE_URL` environment variable.
-   `connect-pg-simple` for session storage.
-   Drizzle Kit for schema migrations.

### AI Services
-   **OpenAI API**: For chat completions, text parsing. Configured via `AI_INTEGRATIONS_OPENAI_API_KEY` and `AI_INTEGRATIONS_OPENAI_BASE_URL` environment variables.

### NPM Packages (Key)
-   `drizzle-orm`, `drizzle-zod`
-   `@tanstack/react-query`
-   `openai` SDK
-   `zod`
-   `@radix-ui/*` (Radix UI primitives)
-   `wouter`
-   `date-fns`
-   `three`, `@react-three/fiber`, `@react-three/drei`