# PMF Ontology Workbench

## Overview

A knowledge graph and ontology management application built for AI-assisted Product-Market Fit analysis. The system models PMF concepts through an OWL ontology centered on ProductMarketFit as the dominant node, enabling users to ingest unstructured text, parse it into structured graph nodes/edges, and query the knowledge base through conversational AI.

The application serves as a workbench for building and exploring semantic knowledge graphs covering CRM, GTM, Multi-Channel Marketing, Research, and Product domains — all connected to a central PMF nexus.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **React 18** with TypeScript, using Vite for bundling and HMR
- **Wouter** for lightweight client-side routing (pages: Workbench, GraphExplorer, OntologyPage, SettingsPage)
- **TanStack Query v5** for server state management with custom hooks in `/client/src/hooks/`
- **Shadcn/ui** components built on Radix UI primitives, styled with Tailwind CSS
- Dark-mode-first design with glass-morphism aesthetic (CSS custom properties in `index.css`)
- Path aliases: `@/` → `client/src/`, `@shared/` → `shared/`

### Backend Architecture
- **Express 5** server with TypeScript, compiled via esbuild for production
- RESTful API pattern with typed route definitions in `shared/routes.ts`
- SSE (Server-Sent Events) for streaming chat responses from OpenAI
- Route handlers in `server/routes.ts` with Zod validation
- Static file serving handled by `server/static.ts` (production) or Vite middleware (development)

### Data Layer
- **PostgreSQL** database with connection via `pg` Pool
- **Drizzle ORM** for type-safe queries and schema management
- Schema defined in `shared/schema.ts` with `drizzle-zod` for runtime validation
- Tables: `users`, `conversations`, `messages`, `ontologyDocuments`, `graphNodes`, `graphEdges`
- Storage abstraction in `server/storage.ts` implementing `IStorage` interface

### Graph & Ontology Model (PMF-Centered)
- OWL-inspired type system with 44 node types organized by domain:
  - **PMF Central** (dominant): ProductMarketFit, PMFEvidence, PMFScore
  - **Product**: Product, ProductVersion, Feature, UserStory, PainPoint, Benefit, Experiment, UsabilityTest, Prototype
  - **Core**: Actor, Person, Organization, Role, Process, Activity, Artifact, Metric, State, Event
  - **CRM & Sales**: Lead, Contact, Account, Opportunity, SalesRep, Interaction
  - **GTM & Ops**: GTMStrategy, SalesPlay, ChannelPartner, Budget
  - **Multi-Channel Marketing**: Channel, Campaign, Touchpoint, CreativeAsset, AttributionModel
  - **Research**: Geography, Industry, CompanyProfile, PersonProfile, Survey, Dataset, DataSource
- Nodes have IRI identifiers (URN format: `urn:pmf:<kind>:<hash>`), labels, descriptions, and JSON data blobs
- Edges connect nodes via PMF ontology predicates (contributesToPMF, hasEvidence, hasPMFScore, measuredBy, addresses, testedBy, etc.)
- Parse endpoint (`POST /api/graph/parse`) uses OpenAI to extract structured triples aligned to PMF ontology

### AI Integration
- OpenAI API via Replit AI Integrations (`AI_INTEGRATIONS_OPENAI_API_KEY`, `AI_INTEGRATIONS_OPENAI_BASE_URL`)
- Chat completions for query answering and knowledge extraction
- Streaming responses via SSE for real-time user feedback
- Audio processing utilities available in `server/replit_integrations/audio/` (speech-to-text, text-to-speech)

## External Dependencies

### Database
- **PostgreSQL** via `DATABASE_URL` environment variable
- Session storage uses `connect-pg-simple` for persistent sessions
- Schema migrations managed by Drizzle Kit (`npm run db:push`)

### AI Services
- **OpenAI API** (or compatible endpoint) for:
  - Chat completions (streaming SSE responses)
  - Text parsing into PMF-aligned OWL triples
  - Image generation via `gpt-image-1` model
  - Speech-to-text and text-to-speech capabilities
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

### Workbench Layout (Optimized for MacBook Air 13" / 16:10)
- **Top bar**: 40px height (h-10), ultra-compact navigation with icons
- **Main content**: Full viewport minus top bar (`100vh - 2.5rem`)
- **Left panel** (34%): Mode toggle (Query/Embed) + chat panel with horizontal session tabs
- **Right panel** (66%): Graph canvas + node details sidebar
- **Scroll areas**: Message content scrolls within fixed-height containers; input areas always visible at bottom
- **Compact styling**: Extra-small text (text-[10px], text-[11px]), minimal padding (p-1.5), tight spacing throughout
- **Tested resolutions**: 1440x900 (MacBook Air 13"), 1280x720 (16:9)

### Chat Panels (QueryChatPanel, EmbedAnalyzePanel)
- Horizontal session tabs (max 5 visible) below header
- Scrollable message area with auto-scroll on new messages
- Fixed input area at bottom with textarea + action buttons
- Sessions stored per mode type (query vs analyze) in database

### 3D Graph Visualization (GraphCanvas3D)
- **Technology**: Three.js via react-three-fiber with drei helpers
- **Used in**: Both Workbench (/) and Graph Explorer (/graph) pages
- **Node Display**: Spherical nodes with size based on degree centrality (sqrt normalization, 0.7-1.4 scale)
- **VIBGYOR Coloring**: Nodes colored by type using domain-based rainbow spectrum:
  - PMF Central: Violet/Purple (#8B5CF6, #A78BFA, #7C3AED)
  - Product: Indigo/Blue (#6366F1, #3B82F6, #60A5FA)
  - Pain/Benefit: Red (#EF4444) / Green (#22C55E)
  - Core Actors: Orange/Amber (#F97316, #FB923C, #F59E0B)
  - CRM: Sky Blue (#0EA5E9, #38BDF8)
  - GTM: Pink (#EC4899, #F472B6)
  - Marketing: Emerald/Green (#34D399, #4ADE80)
  - Research: Teal/Cyan (#0891B2, #0E7490)
- **Layout**: Ring-based positioning by node type with height layers + force-repulsion collision avoidance
- **Semantic Zoom**: Superclass types (ProductMarketFit, Product, Actor, Organization, Artifact, GTMStrategy, Channel) always show labels; all labels visible when camera < 18 units away
- **Interactions**:
  - Drag: Rotate view (OrbitControls)
  - Scroll: Zoom in/out
  - Right-click drag: Pan
  - Hover: Shows tooltip with node name
  - Click: Opens modal (z-index 9999) with node details, IRI, connections, and embedded data
- **Selection/Highlight**: Selected nodes show cyan glow, highlighted show white glow while keeping VIBGYOR base color
- **WebGL Fallback**: Pre-checks WebGL support; shows clickable VIBGYOR-colored node buttons when WebGL unavailable
- **Error Handling**: WebGLErrorBoundary catches runtime errors and shows fallback UI
- **Label Z-Index**: Html labels use zIndexRange [10, 0] to stay below modal overlay

### Two-Phase Knowledge Extraction Pipeline
- **Phase 1** (internal): Segments input text into semantic chunks, classifies by conceptual role and abstraction level
- **Phase 2** (output): Maps chunks to PMF ontology nodes with full traceability metadata
- **Traceability fields** stored in JSONB `data` column: sourceChunk (exact original text), abstractionLevel (high/mid/detail), conceptualRole (definition/claim/process/example/constraint/evidence/metric/strategy)
- **Token limit**: max_completion_tokens set to 8000 for LLM responses; includes JSON recovery for truncated responses
- **Batch processing**: `scripts/process_gtm_batch.mjs` processes .docx files via mammoth library, chunks by section headers, and sends through `/api/graph/parse`

### Capability Test Results (Feb 2026 - GTM Document)
- **549 nodes** across 33 types, **451 edges** with 16 predicates
- **98% traceability coverage** (537/549 nodes have sourceChunk, abstractionLevel, conceptualRole)
- **Top node types**: Process (62), Feature (54), PainPoint (54), Benefit (43), Metric (38), SalesPlay (30)
- **Abstraction levels**: detail (279), mid (188), high (70)
- **Conceptual roles**: definition (128), claim (114), strategy (77), process (71), example (48)
