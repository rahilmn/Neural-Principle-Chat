# Powerweave Unified Ontology Workbench

## Overview

The Powerweave Unified Ontology Workbench is an AI-assisted application for Product-Market Fit (PMF) analysis and CRM execution. It leverages a comprehensive OWL ontology to model PMF concepts, enabling the ingestion of unstructured text, transformation into structured knowledge graphs, and conversational AI-driven data querying. The system supports three brands (Onesource, Snowkap, Procure) and integrates a Knowledge Graph Workbench for exploration with a CRM Execution Space for business operations. Its core intelligence flow covers Market, Company/Product/Sales, Person, PMF Convergence, and CRM Action, including ESG integration.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend
-   **Technology**: React 18, TypeScript, Vite, Wouter for routing.
-   **UI/UX**: Shadcn/ui (Radix UI, Tailwind CSS) with a dark-mode-first design, featuring consistent layouts across Workbench and CRM pages.
-   **State Management**: TanStack Query v5.
-   **Core Pages**: Workbench (AI query, 3D graph visualization), Graph Explorer, Ontology Reference, RSS News Feed, Settings.
-   **CRM Pages**: HubSpot, Apollo.io, and Pipedrive-inspired interfaces for Sales, Marketing, Analytics, and Service functionalities.
-   **3D Graph Visualization**: `GraphCanvas3D` uses Three.js, `react-three-fiber`, `drei` with VIBGYOR coloring.

### Backend
-   **Technology**: Express 5, TypeScript, esbuild.
-   **API**: RESTful API with Zod validation.
-   **Real-time**: Server-Sent Events (SSE) for chat responses.

### Data Layer
-   **Database Schema**: Five-tier architecture with 114+ tables using PostgreSQL, including system reference, tenant core, tenant variable, access/authentication, and cache/performance tiers. Specific tables support CRM integrations like Apollo.io and Pipedrive.

### CRM Integration
-   **Core CRM**: Full CRUD operations for CRM entities (companies, contacts, deals, activities, etc.), multi-source tracking, data import/export, bulk actions, duplicate detection, merging, and owner assignment.
-   **Apollo.io Features**: Advanced search/filters, saved searches, contact list management, account scoring & AI qualification, enhanced sequences with A/B testing, email tracking, call management, task queue, AI enrichment, and comprehensive analytics dashboards.
-   **Pipedrive Features**: Leads inbox with conversion, deal pipeline view with rotting detection, activity reminders, calendar view, file attachments, meeting scheduler with booking links, sales goals, custom activity types, deal value auto-calculation, webhooks, and a custom reports builder.
-   **Mailchimp Features**: Campaign enhancements (various types, scheduling, actions), landing pages, customer journeys with multi-step flow builders, tags system, interest groups, signup forms, detailed campaign and audience reports, connected apps integration, email domain authentication, and e-commerce integration (stores, products, orders, abandoned carts).
-   **Sales Funnel (MQL-to-Deal)**: Structured pipeline from Marketing → Cold Calling → Meetings → Deal creation. Cold calling database with prospect qualification (manual/auto via lead score), call logging with auto-updating stats, telecaller performance tracking. Meetings database with discovery calls/demos, meeting logging, rep performance tracking. Proposal request triggers deal creation in "proposal_requested" stage. 6 dedicated tables: `coldCallProspects`, `coldCallLogs`, `telecallerPerformance`, `meetingProspects`, `meetingLogs`, `repMeetingPerformance`. OWL ontology types and predicates registered under "Sales Funnel" domain group.

### RSS News Feed System
-   User-managed RSS feed fetching, auto-ingestion, and deduplication.
-   Automatic processing via a ReACT ingestion agent and CRM company auto-creation.
-   AI Summary Enrichment using GPT-4.1 for articles.

### Statement Versioning & Contradiction Resolution
-   Versioned facts with temporal bounds, bi-temporal tracking, confidence scoring, and source provenance.
-   Five-strategy contradiction resolution and temporal reasoning using Allen's interval relations.

### Graph & Ontology Model
-   OWL-inspired 6-layer architecture with 160+ node types and 155+ ontology predicates.
-   VIBGYOR color mapping for 3D graph visualization.
-   AI-powered `parse` endpoint for 6-layer extraction and layer-aware chat traversal.

### OWL Ingestion Agent (ReACT Framework)
-   Full ReACT (Reason + Act) cycle with 8 stages: Ontology Query, Entity Extraction & Disambiguation, Relationship Building, Data Property Extraction & Facet Validation, Statement Versioning & Contradiction Resolution, Temporal Reasoning & Signal Decay, SWRL Rule Evaluation & Inference, Database Write-Back.
-   Includes SSE events, 8 intelligence domains, 3-tier personalization context, and web search for entity enrichment.

### AI Integration
-   **Provider**: OpenAI API.
-   **Models**: GPT-4.1 for reasoning.
-   **Features**: Chat completions, text parsing, ingestion agent, AI qualification, and AI enrichment.
-   **Web Search**: Utilizes OpenAI Responses API with `web_search_preview` tool.

## External Dependencies

### Database
-   **PostgreSQL**: Used for primary data storage.
-   `connect-pg-simple` (session storage).
-   Drizzle Kit (migrations).

### AI Services
-   **OpenAI API**: Used for AI integrations (GPT-4.1).

### NPM Packages
-   `drizzle-orm`, `drizzle-zod`
-   `@tanstack/react-query`
-   `openai`
-   `zod`
-   `@radix-ui/*`
-   `wouter`
-   `date-fns`
-   `three`, `@react-three/fiber`, `@react-three/drei`