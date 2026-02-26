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
-   **Data Layer**: PostgreSQL with a five-tier schema across 114+ tables, supporting CRM integrations and ontology.
-   **CRM Integration**: Full CRUD for CRM entities (companies, contacts, deals, activities), multi-source tracking, bulk actions, and duplicate detection. Specific integrations with Apollo.io (advanced search, scoring, sequences), Pipedrive (pipeline view, activity reminders, reporting), and Mailchimp (campaigns, journeys, e-commerce integration). Includes a structured sales funnel (MQL-to-Deal) with dedicated tables for cold calling, meetings, and performance tracking.
-   **Webhook & HTTP Node Integration**: n8n-inspired system for incoming webhooks with auth validation and field mapping, and outgoing HTTP nodes for CRM events with retry policies and variable interpolation.
-   **RSS News Feed**: User-managed RSS feed fetching, auto-ingestion, deduplication, and AI summary enrichment via GPT-4.1.
-   **Statement Versioning & Contradiction Resolution**: Versioned facts with temporal bounds, confidence scoring, source provenance, and a five-strategy contradiction resolution mechanism using temporal reasoning.
-   **Graph & Ontology Model**: An OWL-inspired 6-layer architecture with 160+ node types and 155+ ontology predicates, VIBGYOR color-coded for 3D visualization. Includes an AI-powered `parse` endpoint for extraction and chat traversal.
-   **OWL Ingestion Agent**: A ReACT (Reason + Act) framework agent for ontology ingestion, including entity extraction, relationship building, data property validation, statement versioning, temporal reasoning, SWRL rule evaluation, and database write-back.
-   **AI Integration**: Utilizes OpenAI API (GPT-4.1) for chat completions, text parsing, ingestion, qualification, and enrichment, including web search capabilities.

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