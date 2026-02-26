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
-   **CRM Pages**: HubSpot-style interfaces for Sales (Leads, Companies, Contacts, Deals, Activities, Calendar, Tasks, Lists, Pipelines, Quotes, Products, Forecasting), Marketing (Campaigns, Sequences, Templates, Segments, Workflows, Lead Scoring), Analytics (Dashboard, Goals, Reports), and Service (Support Tickets, Customer Health).
-   **Apollo.io Pages**: Task Inbox (/crm/tasks), Contact Lists (/crm/lists), Analytics Dashboard (/crm/analytics).
-   **Pipedrive Pages**: Leads Inbox (/crm/leads), Calendar View (/crm/calendar), Sales Goals (/crm/goals), Custom Reports (/crm/reports).
-   **UI Layout**: Features a sidebar, header, and main content area. Workbench has chat/mode on the left and graph canvas/details on the right. CRM pages maintain a consistent layout with search, card lists, and dialogs, supporting detail views, Kanban boards, and visual workflow builders.
-   **3D Graph Visualization**: `GraphCanvas3D` uses Three.js, `react-three-fiber`, `drei` with VIBGYOR coloring.

### Backend
-   **Technology**: Express 5, TypeScript, esbuild.
-   **API**: RESTful API with Zod validation.
-   **Real-time**: Server-Sent Events (SSE) for chat responses.

### Data Layer
-   **Database Schema**: Five-tier architecture with 114+ tables using PostgreSQL.
    -   **Tier 1 (System Reference)**: 8 tables including `sysBrands`, `sysProducts`, `sysChannels`, `sysComplianceJurisdictions`, `sysLifecycleStages`, `sysDealStages`, `sysEventTypes`, `sysSourceSystems`.
    -   **Tier 2 (Tenant Core)**: Enriched `companies`, `contacts`, `deals`, `campaigns`, `engagementEvents`, `activities`, `consentRecords`.
    -   **Tier 3 (Tenant Variable)**: Approximately 65+ tables covering Campaign & Segmentation, Extended Business, Domain Extensions, and Apollo.io features.
    -   **Tier 4 (Access & Auth)**: 8 tables for roles, permissions, API keys, and auditing.
    -   **Tier 5 (Cache & Performance)**: 12 tables for various cached metrics and ETL processes.
    -   **Apollo.io Tables**: `savedSearches`, `contactLists`, `contactListMembers`, `emailMessages`, `callRecords`.
    -   **Pipedrive Tables**: `leads`, `activityReminders`, `fileAttachments`, `bookings`, `salesGoals`, `customActivityTypes`, `webhooks`, `webhookDeliveries`, `customReports`, `dashboards`.

### CRM Integration (HubSpot Features)
-   Full CRUD operations for all CRM entities.
-   Automatic graph node creation linked via `graphNodeIri`.
-   Multi-source tracking for Onesource, Snowkap, Procure brands.
-   Supports data import/export, bulk actions, duplicate detection, merging, and owner assignment for CRM entities.
-   Includes endpoints for lifecycle promotion, deal stage history, and workflow execution.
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

### Apollo.io Features
-   **Advanced Search & Filters**: Contacts page filters (persona, title, department, lifecycle, score range, industry, size, region, date range, has email, source). Companies page filters (industry, employee count range, revenue range, status, region, country, founded year, has domain). Filter badge count, clear all, expandable "More Filters".
-   **Saved Searches**: Save/load filter configurations per entity type. CRUD at `/api/saved-searches`. Graph nodes created with `SavedSearch` OWL type.
-   **Contact Lists**: Static/dynamic list management. CRUD at `/api/contact-lists`, member management at `/api/contact-lists/:id/members`. Graph nodes created with `ContactList` OWL type.
-   **Account Scoring & AI Qualification**: Score companies based on firmographics (`POST /api/companies/:id/score`). AI qualification via GPT-4.1 (`POST /api/companies/:id/qualify`). Score badge, factors breakdown, qualification status/reasoning display.
-   **Enhanced Sequences**: Multi-channel step types (auto_email, manual_email, call, task, linkedin, wait). A/B variant steps with `variantLabel`/`isControl`. Analytics tab with funnel stats. Batch enrollment via `POST /api/campaigns/:id/enroll-batch`.
-   **Email Tracking & Compose**: `emailMessages` table with full lifecycle (draft/sent/opened/clicked/replied/bounced). Compose dialog from contact/company detail. Timeline with status icons. Endpoints: `POST /api/emails/send`, tracking at `/api/emails/:id/track-open|click`.
-   **Call Management**: `callRecords` table with direction, outcome, duration, notes, recording URL. Log call dialog from contact detail. Call analytics at `GET /api/calls/analytics`. Graph edges created for calledContact.
-   **Task Queue & Inbox**: Dedicated task page at `/crm/tasks` with filter tabs (All/Pending/Overdue/Completed). Complete/reschedule actions. Bulk complete. Tasks are activities with type=task.
-   **Enhanced Notes**: Pin/unpin toggle on activities (`PATCH /api/activities/:id/pin`). Pinned notes shown at top of timeline with visual indicator.
-   **AI Enrichment**: Enrich contacts (`POST /api/contacts/:id/enrich`) and companies (`POST /api/companies/:id/enrich`) using OpenAI web search. Bulk enrich up to 10 contacts.
-   **Enhanced Workflows**: Branching with `parentActionId`, `branchType`, `branchCondition` on agent actions. Data triggers with `triggerField`, `triggerEntityType`, `triggerOperator`, `triggerNewValue` on agent triggers. Visual branching display with tree indentation.
-   **Analytics Dashboard**: Page at `/crm/analytics` with tabs (Overview/Email Funnel/Call Funnel/Pipeline/Sequences/Leaderboard). Endpoints: `/api/analytics/email-funnel`, `/api/analytics/call-funnel`, `/api/analytics/activity-summary`, `/api/analytics/rep-leaderboard`, `/api/analytics/sequence-performance`, `/api/analytics/pipeline-summary`.

### Pipedrive Features
-   **Leads Inbox**: Dedicated leads table with status (new/contacted/qualified/unqualified/converted). CRUD at `/api/leads`. Lead conversion to deal+contact+company at `POST /api/leads/:id/convert`. Graph nodes with `Lead` OWL type.
-   **Deal Pipeline View & Rotting**: `GET /api/deals/pipeline-view` returns deals grouped by stage with computed `isRotting` flag. `rottingDays` on pipelines table. `lastActivityAt` on deals for staleness detection. `PATCH /api/deals/:id/move-stage` for stage transitions.
-   **Activity Reminders**: `activityReminders` table with status (pending/sent/dismissed). Auto-reminder creation. Dismiss at `PATCH /api/activity-reminders/:id/dismiss`.
-   **Calendar View**: `GET /api/calendar/activities?start=&end=` returns activities in date range. Month/week/day views with color-coded activity dots.
-   **File Attachments**: `fileAttachments` table for deal/contact/company/lead entities. Upload at `POST /api/files/upload`. Graph nodes with `FileAttachment` OWL type.
-   **Meeting Scheduler (Booking Links)**: Enhanced `bookingLinks` table with `slug`, `duration`, `availableHours` (jsonb), `bufferMinutes`. `bookings` table for confirmed meetings. Availability check at `GET /api/booking-links/:slug/availability?date=`. Book at `POST /api/booking-links/:slug/book`. Graph nodes with `BookingLink` and `Booking` OWL types.
-   **Sales Goals**: `salesGoals` table with type (deals_won/revenue/activities), target/current values, period tracking. CRUD at `/api/goals`. Recalculate progress at `POST /api/goals/:id/recalculate`. Graph nodes with `SalesGoal` OWL type.
-   **Custom Activity Types**: `customActivityTypes` table with name, icon, color. CRUD at `/api/custom-activity-types`.
-   **Deal Value Auto-Calculation**: `POST /api/deals/:id/recalculate-value` sums quote line items.
-   **Webhooks**: `webhooks` table with URL, events array, secret, fail tracking. `webhookDeliveries` table with payload, response tracking. CRUD at `/api/webhooks`. Delivery history at `/api/webhooks/:id/deliveries`. Graph nodes with `Webhook` OWL type.
-   **Custom Reports Builder**: `customReports` table with reportType (deals/activities/contacts/revenue), chartType (bar/line/pie/table/funnel), filters, groupBy, metrics. CRUD at `/api/custom-reports`. Execute at `GET /api/custom-reports/:id/run`. `dashboards` table for report arrangements. Graph nodes with `CustomReport` and `PipedriveDashboard` OWL types.
-   **Pipedrive OWL Types**: Lead, CalendarEvent, ActivityReminder, FileAttachment, BookingLink, Booking, SalesGoal, CustomActivityType, Webhook, WebhookDelivery, CustomReport, PipedriveDashboard.
-   **Pipedrive Predicates**: convertedToDeal, hasLeadSource, leadOwnedBy, isRotting, rottingSince, lastActivityDate, hasReminder, reminderFor, attachedToEntity, hasFileAttachment, hasBookingLink, bookedMeeting, hasGoal, goalProgress, goalAssignedTo, hasActivityType, triggersWebhook, webhookEvent, hasReport, dashboardContains.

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
-   OWL-inspired 6-layer architecture with 160+ node types and 155+ ontology predicates.
-   VIBGYOR color mapping for 3D graph visualization.
-   AI-powered `parse` endpoint for 6-layer extraction.
-   Chat endpoint uses layer-aware traversal.
-   HubSpot OWL types: DealStageHistoryRecord, DedupCandidate, CsvImportJob, BulkEditJob, OwnerAssignment.
-   Apollo.io OWL types: SavedSearch, ContactList, TaskQueue, EmailMessage, CallRecord, EnrichmentRecord, AccountQualification, SequenceVariant, WorkflowBranch, DataTrigger, AnalyticsDashboard, AnalyticsReport.
-   Apollo.io predicates: hasSavedSearch, savedSearchMatches, belongsToList, hasListMember, qualifiedAs, hasAccountScore, hasVariant, testedAgainst, sentEmailTo, emailOpenedBy, emailClickedBy, calledContact, callOutcome, hasCallRecording, hasTaskAssignment, taskDueDate, taskCompleted, enrichedFrom, enrichmentSource, branchesTo, triggeredByFieldChange, measuresMetric, reportsOn.
-   Domain groups: "Lead Database", "Email & Calling", "Enrichment" added alongside existing groups.

### OWL Ingestion Agent (ReACT Framework)
-   Full ReACT (Reason + Act) cycle with 8 stages: Ontology Query, Entity Extraction & Disambiguation, Relationship Building, Data Property Extraction & Facet Validation, Statement Versioning & Contradiction Resolution, Temporal Reasoning & Signal Decay, SWRL Rule Evaluation & Inference, Database Write-Back.
-   Features SSE events, 8 intelligence domains, 3-tier personalization context, and web search for entity enrichment.

### AI Integration
-   **Provider**: OpenAI API.
-   **Models**: GPT-4.1 for reasoning.
-   **Features**: Chat completions, text parsing, ingestion agent, AI qualification, AI enrichment.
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
