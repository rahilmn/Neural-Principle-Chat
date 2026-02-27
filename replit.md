# Juice — The Intelligent CRM

## Overview
Juice is an AI-powered B2B GTM platform designed for Product-Market Fit (PMF) analysis and CRM execution. It translates product and market insights into targeted outreach and measurable sales pipelines using a sophisticated knowledge graph. The platform supports multiple brands (Onesource, Snowkap, Procure) and features a Knowledge Graph Workbench for data exploration alongside a CRM Execution Space for operational tasks. Its core intelligence flow covers Market, Company/Product/Sales, Person, PMF Convergence, and CRM Action, with integrated ESG considerations. The project aims to provide infrastructure for intelligent Go-To-Market strategies, offering diagnostic, structured, and analytical insights.

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture

### UI/UX Design
The platform uses a dark-mode-first design with a consistent aesthetic based on Shadcn/ui (Radix UI, Tailwind CSS). It features a color palette of Absolute Black (#070707) and Valencia Orange (#FF5A1F), with Inter, Space Grotesk, and JetBrains Mono for typography. Design principles include an 8px grid, 4px border radius, high-density layouts, intentional ease-out animations, and strict accessibility adherence. Gestalt principles are applied for visual continuity and rhythm. The brand logo is an SVG knowledge graph mark in Valencia Orange.

### Technical Implementation
-   **Frontend**: React 18, TypeScript, Vite, Wouter for routing, TanStack Query v5 for state management, and 3D Graph Visualization using Three.js, `react-three-fiber`, and `drei`.
-   **Backend**: Express 5, TypeScript, esbuild, providing a RESTful API with Zod validation and Server-Sent Events (SSE) for real-time communication.
-   **Authentication & Authorization**: Supports email/password, OTP, and Google Sign-In using `express-session` and Passport.js. Implements a Notion-style multi-tenant workspace model with granular role-based access control (admin/member/guest) and strict isolation.
-   **Navigation**: A four-part "Marketing Playbook" sidebar: Foundation, Execution, Intelligence, and Governance.
-   **Brand Context**: A `BrandProvider` enables switching between Onesource, Snowkap, and Procure.
-   **Onboarding**: A 7-step guided tour with a spotlight overlay, welcome dialog, and checklist.
-   **Data Layer**: PostgreSQL with a five-tier schema across 170+ tables, supporting CRM integrations and the Intelligence Layer SOP.
-   **CRM Integration**: Full CRUD for 60 CRM function sections (e.g., companies, contacts, deals, activities, pipelines, templates). Includes multi-source tracking, bulk actions, and duplicate detection, with specific integrations for Apollo.io, Pipedrive, and Mailchimp.
-   **Webhook & HTTP Node Integration**: n8n-inspired system for incoming webhooks and outgoing HTTP nodes.
-   **RSS News Feed**: User-managed RSS feed fetching, auto-ingestion, deduplication, and AI summary enrichment via GPT-4.1.
-   **Statement Versioning & Contradiction Resolution**: Versioned facts with temporal bounds, confidence scoring, source provenance, and a five-strategy contradiction resolution mechanism.
-   **Graph & Ontology Model**: An OWL-inspired 6-layer architecture with 210+ node types and 275+ ontology predicates, VIBGYOR color-coded for 3D visualization. Includes an AI-powered `parse` endpoint for extraction and chat traversal.
-   **OWL Ingestion Agent**: A ReACT agent for ontology ingestion, covering entity extraction, relationship building, data property validation, statement versioning, temporal reasoning, SWRL rule evaluation, and database write-back.
-   **AI Integration**: Utilizes OpenAI API (GPT-4.1) for chat completions, text parsing, ingestion, qualification, enrichment, and web search.
-   **14-Step Intelligence Layer SOP**: Every endpoint, table, and feature in the CRM is enhanced by a mandatory 14-step Intelligence Layer SOP including SHACL-like SQL constraints, statement versioning, temporal/probabilistic reasoning, confidence propagation, LLM-safe inference gates, RACI access controls, automated policy enforcement, belief drift detection, LangGraph + pgvector semantic querying, API documentation, I/O logging, and OWL ontology mapping.
-   **Email Deliverability & Data Hygiene (US-001–US-005)**: Comprehensive email operations including send logging, validation, bounce history, suppression lists, referral attribution, and embedding refresh queue. Frontend: Email Send Log (`/crm/email-log`), Suppression Lists (`/crm/suppression`), Enrichment Queue (`/crm/enrichment-queue`).
-   **Sync, Enrichment & Data Quality (US-006–US-010)**: Suppression sync conflict resolution (CRM-master auto-resolve); company data enrichment with per-field confidence scores; real-time webhook event ingestion (opens, clicks, bounces, complaints → cross-system hooks); data quality scoring (completeness, freshness, accuracy); ISP-specific sending behavior adaptation (per-ISP limits, warmup, throttling, pre-send checks). New tables: `conflict_detection`, `enrichment_confidence`, `data_quality_scores`, `isp_sending_config`. Frontend: Sync Conflicts (`/crm/sync-conflicts`), Engagement Events (`/crm/engagement`), Data Quality Dashboard (`/crm/data-quality`), ISP Configuration (`/crm/isp-config`).
-   **CSV ETL Pipeline**: Production-grade CSV import pipeline with server-side parsing (Papa Parse), Multer for upload, validation, and import processing, integrated with the 14-step Intelligence Layer SOP.

## External Dependencies
-   **Database**: PostgreSQL, `connect-pg-simple`, Drizzle Kit.
-   **AI Services**: OpenAI API (GPT-4.1).
-   **NPM Packages**: `drizzle-orm`, `drizzle-zod`, `@tanstack/react-query`, `openai`, `zod`, `@radix-ui/*`, `wouter`, `date-fns`, `three`, `@react-three/fiber`, `@react-three/drei`.