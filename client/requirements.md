## Packages
(none needed)

## Notes
Uses existing stack only (React, Tailwind, TanStack Query v5, wouter, Lucide, zod).
SSE streaming for chat: POST /api/conversations/:id/messages returns text/event-stream chunks like `data: {"content":"..."}` and final `data: {"done":true}`.
File ingest reads local file text (.txt/.md/.json/.ttl) and calls POST /api/graph/parse with { text, sourceLabel } then invalidates GET /api/graph/snapshot.
Ontology bootstrap: GET /api/ontology may 404; UI offers POST /api/ontology to load/upload rawText.
Tailwind config already supports CSS variable fonts via fontFamily.sans/serif/mono; headings use CSS in index.css.
Add `data-testid` on key controls as requested.
