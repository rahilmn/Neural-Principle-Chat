# Juice — The Intelligent CRM

## Overview

Juice is an AI-powered B2B GTM platform for Product-Market Fit (PMF) analysis and CRM execution. It turns product and market knowledge into targeted outreach and measurable pipeline through a knowledge graph intelligence layer. The system supports three brands (Onesource, Snowkap, Procure) and integrates a Knowledge Graph Workbench for exploration with a CRM Execution Space for business operations. Its core intelligence flow covers Market, Company/Product/Sales, Person, PMF Convergence, and CRM Action, including ESG integration.

## Marketing Landing Page

-   **File**: `client/src/pages/LandingPage.tsx`
-   **Route**: `/` (public, shown to all users including unauthenticated)
-   **Sections**: Hero (tagline: "Infrastructure for Intelligent GTM"), Operators (3 audience cards), Platform Capabilities (feature grid: Database/Outreach/Sales Ops/Intelligence), Architecture (knowledge graph vs flat CRMs), Integrations (webhooks/API/CSV/RSS), Process (5-step closed loop), Security & Trust, Measurable Outcomes, Initialize CTA
-   **Design**: Dark theme (Absolute Black #070707), panel-segmented layout, 4px border radius, Valencia Orange (#FF5A1F) accent for signal only, left-aligned text throughout
-   **Typography**: Inter (body), Space Grotesk (headings), JetBrains Mono (code/signals)
-   **Brand Voice**: Diagnostic, structured, analytical — never marketing hype. Functional button labels ("Initialize workspace", "Authenticate")
-   **CTAs**: All link to `/auth` (login/signup page)
-   **Routing**: Workbench moved from `/` to `/workbench`; landing page shows at `/` for all users

## Design System (2026 Edition)

-   **Color Palette**: Background #070707, Surface #111111, Elevated #181818, Border #262626, Accent #FF5A1F (Valencia Orange)
-   **Typography**: Inter (primary UI, 14px min), Space Grotesk (headings, line-height 1.3), JetBrains Mono (code/queries)
-   **Layout**: 8px grid, 4px border radius everywhere, high-density panel-segmented layouts
-   **Components**: Functional buttons (dark surface bg, orange border on hover, no pills, no shadows), surface/elevated panels (no glassmorphism, no backdrop-blur), tables with zebra striping
-   **Motion**: Intentional only, ease-out exclusively (never ease-in or ease-in-out), 80-400ms max, prefers-reduced-motion respected
-   **Brand Voice**: Precise, structured, analytical. "Segment updated." not "Your segment is ready!" — system explaining reality, not company promoting itself
-   **Anti-Patterns**: No glassmorphism, no gradient backgrounds, no centered text, no rounded pills, no decorative animations, no marketing hype

### Brand Logo
-   **Component**: `client/src/components/JuiceLogo.tsx` — SVG knowledge graph mark in Valencia Orange
-   **Props**: `size` (number), `className` (string), `animated` (boolean — enables subtle edge pulse animation)
-   **Favicon**: `client/public/favicon.svg` — matching SVG mark
-   **Usage**: Sidebar header, top bar, landing page nav/hero/footer, auth page header
-   **Design**: Geometric graph node pattern (3 primary nodes + 1 secondary node with connecting edges). Orange on dark. Works from 14px to 64px.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Authentication & Authorization
-   **Auth Methods**: Email/password (bcryptjs), OTP (6-digit email code), Google Sign-In (google-auth-library).
-   **Session**: express-session with connect-pg-simple (PostgreSQL), Passport.js Local strategy.
-   **Workspace Model (Notion-style)**: Workspace → Members with roles (admin/member/guest).
-   **Multi-Tenant Workspace Isolation**: All CRM (31 tables) and ontology (13 tables) have `workspaceId` column (nullable FK to `workspaces.id`). Every list/create route resolves workspace via `getActiveWorkspaceId(req)` — reads from `x-workspace-id` header, `?workspaceId` query param, or user's first workspace. Storage methods filter by workspaceId when provided.
-   **Tables**: `users` (extended with auth fields), `workspaces`, `workspaceMembers`, `workspaceInvites`.
-   **Key Files**: `server/auth.ts` (setup, middleware, `getActiveWorkspaceId`), `client/src/lib/auth.tsx` (AuthProvider context), `client/src/lib/queryClient.ts` (auto-attaches `x-workspace-id` header), `client/src/pages/AuthPage.tsx`, `client/src/pages/WorkspaceSettingsPage.tsx`.
-   **Routes**: `/api/auth/signup`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`, `/api/auth/otp/send`, `/api/auth/otp/verify`, `/api/auth/google`.
-   **Workspace Routes**: `/api/workspaces`, `/api/workspaces/:id`, `/api/workspaces/:id/members`, `/api/workspaces/:id/invite`, `/api/invite/accept/:token`.
-   **Middleware**: `requireAuth` (all /api/* except /api/auth/*), `requireWorkspaceMember` (workspace read routes), `requireWorkspaceRole("admin")` (workspace admin routes).
-   **Frontend**: AuthProvider wraps app, ProtectedRoute redirects to /auth, user avatar/name in header, logout button. `setActiveWorkspaceId()` syncs workspace to query client for auto-header injection.

### Frontend
-   **Technology**: React 18, TypeScript, Vite, Wouter for routing.
-   **UI/UX**: Shadcn/ui (Radix UI, Tailwind CSS) with a dark-mode-first design, featuring consistent layouts across Workbench and CRM pages.
-   **State Management**: TanStack Query v5.
-   **3D Graph Visualization**: `GraphCanvas3D` uses Three.js, `react-three-fiber`, `drei` with VIBGYOR coloring.

### Navigation Structure (Marketing Playbook)
The sidebar follows a 4-part Marketing Playbook structure:
-   **Part I — Foundation**: Product Definition, Market Definition, PMF Matrix, Market Sizing (`/playbook/*`)
-   **Part II — Execution**: 6 collapsible sub-groups:
    -   Databases (Companies, Contacts, Leads, Lists, E-commerce)
    -   Segmentation (Segments, Lead Scoring, Tags)
    -   Content & Messaging (Templates, Sequences, Landing Pages, Signup Forms)
    -   Campaigns (Campaigns, Workflows, Journeys)
    -   Sales Operations (Cold Calling, Meetings, Deals, Pipelines, Quotes, Products, Activities, Calendar, Tasks, Forecasting)
    -   Analytics & Refinement (Dashboard, Reports, Goals, Refinement Loop)
-   **Part III — Intelligence**: Workbench, Graph Explorer, Ontology, News Feed
-   **Part IV — Governance**: RACI & AI Workload, Repository, Support Tickets, Customer Health, Webhooks, Settings, Workspace
-   **Key Files**: `client/src/components/app-sidebar.tsx` (sidebar with collapsible Radix groups)

### Brand Context
-   **Provider**: `client/src/lib/brand-context.tsx` — `BrandProvider` + `useBrand()` hook
-   **Brands**: Onesource, Snowkap, Procure (hardcoded, with distinct colors)
-   **Persistence**: Active brand stored in localStorage (`pw_active_brand`)
-   **Selector**: Brand dropdown in sidebar header

### Playbook Pages
-   **Foundation** (`client/src/pages/playbook/`): ProductDefinitionPage, MarketDefinitionPage, PmfMatrixPage, MarketSizingPage
-   **Governance** (`client/src/pages/playbook/`): RefinementPage, RaciPage, RepositoryPage
-   **Data Persistence**: localStorage keyed by brand ID (e.g., `pw_product_onesource`)
-   **Routes**: `/playbook/product`, `/playbook/market`, `/playbook/pmf`, `/playbook/market-sizing`, `/playbook/refinement`, `/playbook/raci`, `/playbook/repository`

### Onboarding System
-   **Tour Provider**: `client/src/components/onboarding/TourProvider.tsx` — 7-step guided tour with spotlight overlay
-   **Tour Overlay**: `client/src/components/onboarding/TourOverlay.tsx` — Spotlight cutout + popover with step navigation
-   **Welcome Dialog**: `client/src/components/onboarding/WelcomeDialog.tsx` — First-login modal with "Take the Tour" / "Explore on my own"
-   **Onboarding Checklist**: `client/src/components/onboarding/OnboardingChecklist.tsx` — Floating bottom-right checklist with 8 getting-started tasks
-   **API**: `PATCH /api/auth/me/onboarding` — Updates user's `onboardingProgress` field
-   **Restart Tour**: Available in Settings page
-   **Tour Targets**: Sidebar elements have `data-tour-step` attributes for spotlight targeting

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

### Webhook & HTTP Node Integration (n8n-inspired)
-   **Incoming Webhooks**: Receive data from external services via unique URLs (`/webhook/:path`), with auth validation (none/basic/header/HMAC), field mapping, and auto-write to linked CRM/ontology tables.
-   **Outgoing HTTP Nodes**: Send data to external URLs when CRM events happen (created/updated/deleted), with retry policies, custom headers, body templates with variable interpolation, HMAC signing.
-   **Table Registry**: `webhookTableRegistry` maps 30+ CRM/ontology tables (companies, contacts, deals, leads, etc.) with categories, available events, and sample fields for the UI field mapper.
-   **Event Dispatcher**: `dispatchCrmEvent()` fires outgoing webhooks when CRM records are created/updated/deleted (wired into companies, contacts, deals routes).
-   **Delivery Tracking**: Full delivery history with request/response details, duration, retry count, and manual retry capability.
-   **Tables**: `webhooks` (extended with direction, path, authType, authConfig, fieldMapping, bodyTemplate, retryPolicy, workspaceId), `webhookDeliveries` (extended with direction, requestHeaders, requestBody, duration, retryCount), `webhookTableRegistry`.
-   **Key Files**: `server/webhook-engine.ts` (engine), `client/src/pages/crm/WebhooksPage.tsx` (frontend).
-   **Routes**: `/api/webhooks` (CRUD), `/api/webhooks/:id/test`, `/api/webhooks/:id/retry/:deliveryId`, `/api/webhook-tables`, `/api/webhook-tables/:tableName/fields`, `/webhook/:path` (incoming receiver).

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