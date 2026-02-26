# Powerweave Unified Ontology Workbench

## Overview

The Powerweave Unified Ontology Workbench is an AI-assisted application designed for Product-Market Fit (PMF) analysis and CRM execution. It uses a comprehensive OWL ontology to model PMF concepts, enabling the ingestion of unstructured text, transformation into structured knowledge graphs, and conversational AI-driven data querying. The system supports three brands (Onesource, Snowkap, Procure) and features a Knowledge Graph Workbench for exploration and a CRM Execution Space for business operations. The ontology employs a 6-layer information architecture with extensive classes, properties, individuals, constraints (SQL and SHACL-SQL), functional properties, cardinality rules, and cross-layer links. It includes a 5-strategy contradiction resolution mechanism, SWRL rules for inference, and competency questions for validation. The intelligence flow covers Market, Company/Product/Sales, Person, PMF Convergence, and CRM Action, with ESG integration.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend
-   **Technology**: React 18, TypeScript, Vite, Wouter for routing.
-   **UI/UX**: Shadcn/ui (Radix UI, Tailwind CSS), dark-mode-first design.
-   **State Management**: TanStack Query v5.
-   **Core Pages**: Workbench (AI query, 3D graph viz), Graph Explorer, Ontology Reference, RSS News Feed, Settings.
-   **CRM Pages**: HubSpot-style interfaces for Sales (Companies, Contacts, Deals, Activities, Pipelines, Quotes, Products, Forecasting), Marketing (Campaigns, Sequences, Templates, Segments, Workflows, Lead Scoring), and Service (Support Tickets, Customer Health).
-   **UI Layout**: Features a sidebar, header, and main content area. Workbench has chat/mode on the left and graph canvas/details on the right. CRM pages maintain a consistent layout with search, card lists, and dialogs, supporting detail views, Kanban boards, and visual workflow builders.
-   **3D Graph Visualization**: `GraphCanvas3D` uses Three.js, `react-three-fiber`, `drei` with VIBGYOR coloring.

### Backend
-   **Technology**: Express 5, TypeScript, esbuild.
-   **API**: RESTful API with Zod validation.
-   **Real-time**: Server-Sent Events (SSE) for chat responses.

### Data Layer
-   **Database Schema**: Five-tier architecture with 109 tables using PostgreSQL.
    -   **Tier 1 (System Reference)**: 8 tables including `sysBrands`, `sysProducts`, `sysChannels`, `sysComplianceJurisdictions`, `sysLifecycleStages`, `sysDealStages`, `sysEventTypes`, `sysSourceSystems`.
    -   **Tier 2 (Tenant Core)**: Enriched `companies`, `contacts`, `deals`, `campaigns`, `engagementEvents`, `activities`, `consentRecords`.
    -   **Tier 3 (Tenant Variable)**: Approximately 60 tables covering Campaign & Segmentation, Extended Business, and Domain Extensions.
    -   **Tier 4 (Access & Auth)**: 8 tables for roles, permissions, API keys, and auditing.
    -   **Tier 5 (Cache & Performance)**: 12 tables for various cached metrics and ETL processes.

### CRM Integration
-   Full CRUD operations for all CRM entities.
-   Automatic graph node creation linked via `graphNodeIri`.
-   Multi-source tracking for Onesource, Snowkap, Procure brands.
-   Supports data import/export, bulk actions, duplicate detection, merging, and owner assignment for CRM entities.
-   Includes endpoints for lifecycle promotion, deal stage history, and workflow execution.

### RSS News Feed System
-   User-managed RSS feed fetching, auto-ingestion, and deduplication.
-   Automatic processing via a ReACT ingestion agent and CRM company auto-creation.
-   AI Summary Enrichment using GPT-4.1 web search for articles lacking summaries.
-   Periodic fetching every 60 minutes.

### Statement Versioning & Contradiction Resolution
-   `statements` table for versioned facts with temporal bounds and bi-temporal tracking.
-   Confidence scoring, source provenance, and 5-strategy contradiction resolution.
-   Temporal reasoning engine utilizing Allen's 13 interval relations and 5 decay profiles.

### Graph & Ontology Model
-   OWL-inspired 6-layer architecture with 150+ node types and 130+ ontology predicates.
-   VIBGYOR color mapping for 3D graph visualization.
-   AI-powered `parse` endpoint for 6-layer extraction.
-   Chat endpoint uses layer-aware traversal.
-   CRM OWL types: DealStageHistoryRecord, DedupCandidate, CsvImportJob, BulkEditJob, OwnerAssignment.
-   CRM predicates: primaryContactOf, hasContactRole, autoAssociatedWith, stageChangedFrom, stageChangedTo, importedFrom, duplicateOf, assignedTo, ownedBy.

### CRM Integration
-   Full CRUD operations for all CRM entities (Companies, Contacts, Deals).
-   CSV import/export with deduplication (contacts by email, companies by domain).
-   Bulk edit/delete operations across entities.
-   Duplicate detection scanning with merge/dismiss resolution UI.
-   Auto-association: contacts auto-linked to companies by email domain match.
-   Enhanced merge with field-by-field comparison and override selection.
-   Deal stage history tracking with timeline visualization.
-   Workflow execution engine: set_property, create_task, create_deal, assign_owner, send_notification.
-   Pipeline stage automations fire on deal stage changes.
-   Owner assignment with round-robin rotation.
-   Lifecycle stage progression with visual stage indicator and promote controls.
-   Inline activity logging (Call, Email, Meeting, Task, Note) from entity detail views.
-   All operations create graph nodes/edges for OWL ontology integration.

### OWL Ingestion Agent (ReACT Framework)
-   Full ReACT (Reason + Act) cycle with 8 stages: Ontology Query, Entity Extraction & Disambiguation, Relationship Building, Data Property Extraction & Facet Validation, Statement Versioning & Contradiction Resolution, Temporal Reasoning & Signal Decay, SWRL Rule Evaluation & Inference, Database Write-Back.
-   Features SSE events, 8 intelligence domains, 3-tier personalization context, and web search for entity enrichment.

### AI Integration
-   **Provider**: OpenAI API.
-   **Models**: GPT-4.1 for reasoning.
-   **Features**: Chat completions, text parsing, ingestion agent.
-   **Web Search**: OpenAI Responses API with `web_search_preview` tool.

## External Dependencies

### Database
-   **PostgreSQL**: Configured via `DATABASE_URL`.
-   `connect-pg-simple` (session storage).
-   Drizzle Kit (migrations).

### AI Services
-   **OpenAI API**: Uses `AI_INTEGRATIONS_OPENAI_API_KEY` and `AI_INTEGRATIONS_OPENAI_BASE_URL`.

### NPM Packages
-   `drizzle-orm`, `drizzle-zod`
-   `@tanstack/react-query`
-   `openai`
-   `zod`
-   `@radix-ui/*`
-   `wouter`
-   `date-fns`
-   `three`, `@react-three/fiber`, `@react-three/drei`