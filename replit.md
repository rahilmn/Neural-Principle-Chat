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
-   **Core Pages**: Workbench (AI query, 3D graph viz), Graph Explorer, Ontology Reference, RSS News Feed, Settings, and CRM modules (Companies, Contacts, Deals, Campaigns).

### Backend
-   **Technology**: Express 5, TypeScript, esbuild.
-   **API**: RESTful API with Zod validation.
-   **Real-time**: Server-Sent Events (SSE) for chat responses.

### Data Layer
-   **Database**: PostgreSQL.
-   **ORM**: Drizzle ORM for type-safe queries.
-   **Key Tables**: `users`, `conversations`, `messages`, `ontologyDocuments`, `graphNodes`, `graphEdges`, CRM entities (`companies`, `contacts`, `deals`, `campaigns`), `engagementEvents`, `statements`, `rss_articles`.
-   **Storage**: Abstracted via `IStorage`.

### CRM Integration
-   Full CRUD for CRM entities.
-   Automatic graph node creation for CRM entities, linked via `graphNodeIri`.
-   Multi-source tracking and support for Onesource, Snowkap, Procure brands.
-   Defined deal stages and campaign statuses.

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
-   115+ node types, 130+ ontology predicates with cross-layer property axioms.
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