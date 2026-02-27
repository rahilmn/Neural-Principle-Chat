# Juice — The Intelligent CRM

## Overview

Juice is an AI-powered B2B GTM platform designed to achieve Product-Market Fit (PMF) analysis and CRM execution. It transforms product and market knowledge into targeted outreach and measurable sales pipelines through a sophisticated knowledge graph intelligence layer. The platform supports multiple brands (Onesource, Snowkap, Procure) and integrates a Knowledge Graph Workbench for data exploration with a CRM Execution Space for operational activities. Its core intelligence flow encompasses Market, Company/Product/Sales, Person, PMF Convergence, and CRM Action, with built-in ESG integration. The project's ambition is to provide infrastructure for intelligent Go-To-Market strategies, offering diagnostic, structured, and analytical insights rather than marketing hype.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### UI/UX Design

The platform utilizes a dark-mode-first design with a consistent aesthetic based on Shadcn/ui (Radix UI, Tailwind CSS). Key design principles include:
-   **Color Palette**: Absolute Black (#070707) background, Valencia Orange (#FF5A1F) for accents and signals.
-   **Typography**: Inter (body), Space Grotesk (headings), JetBrains Mono (code/signals).
-   **Layout**: 8px grid, 4px border radius on all elements, high-density panel-segmented layouts.
-   **Motion**: Intentional, ease-out animations (80-400ms), respecting `prefers-reduced-motion`.
-   **Accessibility**: Strict adherence to sequential heading hierarchy, `aria-label` for icon-only buttons, and `role="navigation"` for sidebars.
-   **Gestalt Compliance**: All landing page sections use uniform `max-w-6xl` for edge continuity. Process section uses vertical timeline connector. Architecture comparison keeps pairs grouped on mobile. Nav has scroll-reactive background (figure-ground). All page titles use `text-2xl font-bold font-heading` (similarity). All page containers use `p-4 space-y-4` (uniform rhythm). All CRM pages have `h-full overflow-auto` for proper scroll containment.
-   **Anti-Patterns**: Avoidance of glassmorphism, gradient backgrounds, centered text, rounded pills, or decorative animations.
-   **Brand Logo**: An SVG knowledge graph mark in Valencia Orange, used across the application.

### Technical Implementation

-   **Frontend**: React 18, TypeScript, Vite, Wouter for routing, and TanStack Query v5 for state management. Features a 3D Graph Visualization using Three.js, `react-three-fiber`, and `drei` with VIBGYOR coloring.
-   **Backend**: Express 5, TypeScript, esbuild, providing a RESTful API with Zod validation. Real-time communication uses Server-Sent Events (SSE).
-   **Authentication & Authorization**: Supports email/password, OTP, and Google Sign-In. Utilizes `express-session` with `connect-pg-simple` and Passport.js. Implements a Notion-style multi-tenant workspace model with granular role-based access control (admin/member/guest) and strict workspace isolation.
-   **Navigation**: A four-part "Marketing Playbook" sidebar structure: Foundation, Execution (Databases, Segmentation, Content & Messaging, Campaigns, Sales Operations, Analytics & Refinement), Intelligence (Workbench, Graph Explorer, Ontology, News Feed), and Governance.
-   **Brand Context**: A `BrandProvider` allows switching between Onesource, Snowkap, and Procure, with active brand stored in localStorage.
-   **Onboarding**: A 7-step guided tour with a spotlight overlay, a welcome dialog, and an onboarding checklist to guide new users.
-   **Data Layer**: PostgreSQL with a five-tier schema across 170+ tables, supporting CRM integrations, ontology, and the 14-step Intelligence Layer SOP.
-   **CRM Integration**: Full CRUD for all 60 CRM function sections (465 line items) including companies, contacts, deals, activities, pipelines, sequences, playbooks, templates, documents, products, quotes, payment links, teams, notes, filters, audience segments, customer journeys, meeting scheduler, and more. Multi-source tracking, bulk actions, and duplicate detection. Specific integrations with Apollo.io, Pipedrive, and Mailchimp.
-   **Webhook & HTTP Node Integration**: n8n-inspired system for incoming webhooks with auth validation and field mapping, and outgoing HTTP nodes for CRM events with retry policies and variable interpolation.
-   **RSS News Feed**: User-managed RSS feed fetching, auto-ingestion, deduplication, and AI summary enrichment via GPT-4.1.
-   **Statement Versioning & Contradiction Resolution**: Versioned facts with temporal bounds, confidence scoring, source provenance, and a five-strategy contradiction resolution mechanism using temporal reasoning.
-   **Graph & Ontology Model**: An OWL-inspired 6-layer architecture with 210+ node types and 275+ ontology predicates, VIBGYOR color-coded for 3D visualization. Includes an AI-powered `parse` endpoint for extraction and chat traversal.
-   **OWL Ingestion Agent**: A ReACT (Reason + Act) framework agent for ontology ingestion, including entity extraction, relationship building, data property validation, statement versioning, temporal reasoning, SWRL rule evaluation, and database write-back.
-   **AI Integration**: Utilizes OpenAI API (GPT-4.1) for chat completions, text parsing, ingestion, qualification, and enrichment, including web search capabilities.

### 14-Step Intelligence Layer SOP

Every endpoint, table, and feature in the CRM is enhanced through a mandatory 14-step Intelligence Layer SOP, orchestrated by `applyIntelligenceLayer()` in `server/intelligence/index.ts`:

1. **SHACL-like SQL constraints** (`server/intelligence/shacl.ts`) — CHECK constraints, trigger-style validation, violation logging
2. **Statement versioning & contradiction handling** (`server/intelligence/versioning.ts`) — bi-temporal statements, 5-strategy resolution via `server/temporal.ts`
3. **Temporal reasoning** (`server/intelligence/temporal.ts`) — Allen's Interval Algebra, signal decay, valid_from/valid_to
4. **Confidence propagation** (`server/intelligence/confidence.ts`) — confidence_score, decay profiles, source weighting via SOURCE_SYSTEM_PRIORITY
5. **LLM-safe inference gates** (`server/intelligence/inference-gate.ts`) — gating layer before LLM calls with confidence thresholds
6. **Probabilistic reasoning** (`server/intelligence/probabilistic.ts`) — probability scoring, weighted evidence
7. **Bayesian belief updates** (`server/intelligence/probabilistic.ts`) — prior→posterior updates on entity properties
8. **RACI access controls** (`server/intelligence/raci.ts`) — role-based row-level security enforcement via RACI matrix
9. **Automated policy enforcement** (`server/intelligence/policy.ts`) — middleware for business rules, compliance checks
10. **Belief drift detection** (`server/intelligence/drift.ts`) — org-level knowledge shift tracking over sliding windows
11. **LangGraph + pgvector semantic querying** (`server/intelligence/langgraph.ts`, `server/intelligence/embeddings.ts`) — node registration, embedding columns, semantic retrieval logs
12. **API documentation** (`server/intelligence/api-docs.ts`) — auto-generated docs per endpoint with edge cases
13. **I/O log databases** (`server/intelligence/io-logger.ts`) — structured request/response logging per endpoint
14. **OWL ontology mapping** (`server/intelligence/owl-mapper.ts`) — graph_node_iri, graph_nodes/edges, predicate registration

### Intelligence Infrastructure Tables

- `api_endpoint_docs` — 237 registered API endpoint docs
- `io_logs` — structured I/O logging for every endpoint
- `semantic_retrieval_logs` — logs every semantic query
- `shacl_constraints` / `shacl_violations` — 24 constraint definitions with violation logging
- `inference_gates` / `inference_gate_logs` — 10 LLM-safe inference gates
- `bayesian_belief_states` / `bayesian_updates` — Bayesian belief tracking
- `belief_drift_events` — org-level drift detection
- `raci_policies` — RACI policies for 34 resource types
- `policy_rules` / `policy_violations` — 10 automated policy rules
- `langgraph_nodes` / `langgraph_executions` — 112 LangGraph node registrations
- `entity_embeddings` — pgvector embeddings for entity fields
- `owl_type_mappings` — 38 OWL type mappings

### CRM Entity Tables (all with graphNodeIri, confidenceScore, sourceSystem)

- `documents`, `document_associations`, `document_views`, `document_signatures`
- `custom_properties`, `property_values`, `property_groups`
- `templates`, `template_versions`, `template_usage`
- `playbooks`, `playbook_steps`, `playbook_enrollments`, `playbook_step_completions`
- `sequences`, `sequence_steps`, `sequence_enrollments`
- `dedup_reviews`
- `lead_activities`, `lead_scores`
- `enrichment_jobs`, `integration_logs`
- `email_accounts`, `calendar_connections`, `snippets`
- `meeting_scheduler_links`, `meeting_bookings`
- `products`, `deal_products`
- `saved_filters`
- `teams`, `team_members`
- `crm_activity_types`, `notes`
- `automation_history`, `journey_enrollments`
- `audience_segments`, `payment_links`
- `association_labels`, `record_followers`
- `subscription_preferences`, `marketing_status`
- `import_jobs` — ETL job tracking with full audit trail
- `email_send_log` — per-email send record with message ID, status, timestamps, provider response
- `deliverability_metrics` — ISP metrics, bounce rates, spam complaint rates, inbox placement
- `lifecycle_state` — contact lifecycle stage tracking with transition history and referral attribution
- `enrichment_queue` — queued enrichment/embedding refresh jobs with priority and debounce
- `personalization_cache` — cached personalization data (AI-generated snippets, embeddings freshness)
- `validation_results` — per-email validation results (valid/invalid/catchall/disposable/unknown)
- `suppression_lists` — global and per-workspace suppression entries with reason codes
- `bounce_history` — per-contact bounce event tracking with type, provider, timestamps
- `workflow_execution_logs` — execution trace for all workflow/automation runs

### Email Deliverability & Data Hygiene (User Stories US-001 through US-005)

A comprehensive email operations layer covering deliverability tracking, validation, bounce management, referral attribution, and embedding freshness:
-   **Email Send Log**: Every sent email tracked with message ID; webhook ingestion matches delivery events to send records; status progression (sent → delivered → opened → clicked → bounced → complained)
-   **Email Validation**: Auto-triggered on contact creation; disposable email domains auto-suppressed; invalid emails blocked from campaign enrollment
-   **Bounce History**: Per-contact bounce tracking; auto-suppression after 2+ hard bounces; bounce pattern analysis by domain/provider/time
-   **Suppression Lists**: Centralized suppression with reason codes; campaign/sequence enrollment guards check suppression before enrolling
-   **Referral Attribution**: Contacts track referral source/type/partner; lifecycle state transitions with dwell time; referral analytics (revenue, conversion rate, stage distribution)
-   **Embedding Refresh Queue**: Contact field changes auto-queue embedding refresh (debounced at 5 minutes); personalization cache invalidation on update
-   **Frontend Pages**: Email Send Log (`/crm/email-log`), Suppression Lists (`/crm/suppression`), Enrichment Queue (`/crm/enrichment-queue`)

### CSV ETL Pipeline

A production-grade CSV import pipeline built with Papa Parse (server-side) and Multer (multipart upload):
-   **Backend**: `server/etl/csv-parser.ts` — file upload, robust CSV parsing (handles quoted fields, multiline values, auto-detect delimiters, encoding), validation, and import processing
-   **Endpoints**: `POST /api/etl/upload` (multipart), `POST /api/etl/validate`, `POST /api/etl/import`, `GET /api/etl/jobs`, `GET /api/etl/jobs/:id`
-   **Frontend**: `client/src/components/ImportWizard.tsx` — 4-step wizard dialog (Upload → Column Mapping → Settings → Results) with drag-and-drop, auto-mapping, validation preview, duplicate handling, progress tracking, and error reporting
-   **Supported entity types**: contacts, companies, deals, products, activities
-   **Pages with Import button**: ContactsPage, CompaniesPage, DealsPage, ActivitiesPage
-   **Intelligence layer**: Every imported record goes through the full 14-step SOP via `applyIntelligenceLayer()`, import jobs tracked in `import_jobs` table with OWL graph nodes

## QA / Testing Accounts

Six pre-seeded test accounts with username-based login (no email needed). Each has its own isolated workspace (separate tenant). The seed runs idempotently on every server start via `server/seed-qa-users.ts`.

| Username | Password | Workspace |
|---|---|---|
| raphael | yodagoesskinnydipping | Raphael's Workspace |
| michaelangelo | yodagoesskinnydipping | Michaelangelo's Workspace |
| donatello | yodagoesskinnydipping | Donatello's Workspace |
| leonardo | yodagoesskinnydipping | Leonardo's Workspace |
| powerweave | yodagoesskinnydipping | Powerweave's Workspace |
| skunkworks | yodagoesskinnydipping | Skunkworks's Workspace |

Login supports both email and username in the same field. The auth page label changes to "Email or username" on the login form.

## External Dependencies

-   **Database**: PostgreSQL (primary data store), `connect-pg-simple` (session storage), Drizzle Kit (migrations).
-   **AI Services**: OpenAI API (for GPT-4.1).
-   **NPM Packages**: `drizzle-orm`, `drizzle-zod`, `@tanstack/react-query`, `openai`, `zod`, `@radix-ui/*`, `wouter`, `date-fns`, `three`, `@react-three/fiber`, `@react-three/drei`.
