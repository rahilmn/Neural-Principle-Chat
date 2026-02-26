import type { Express } from "express";
import type { Server } from "http";
import { z } from "zod";
import { api } from "@shared/routes";
import {
  insertConversationSchema,
  insertGraphEdgeSchema,
  insertGraphNodeSchema,
  insertOntologyDocumentSchema,
  insertCompanySchema,
  insertContactSchema,
  insertDealSchema,
  insertCampaignSchema,
  insertEngagementEventSchema,
  insertStatementSchema,
  insertContradictionLogSchema,
  insertStateTransitionRuleSchema,
  insertStateLogSchema,
  insertDecayProfileSchema,
  insertActivitySchema,
  insertConsentRecordSchema,
  insertSegmentSchema,
  insertPersonaSchema,
  insertPipelineSchema,
  insertTerritorySchema,
  insertContentAssetSchema,
  insertContractSchema,
  insertSupportTicketSchema,
  insertCustomerHealthSchema,
  insertRenewalSchema,
  insertAttributionTouchSchema,
  insertPricingModelSchema,
  insertValueClaimSchema,
  insertAgentWorkflowSchema,
  insertImpactMetricSchema,
  insertPlaybookStageSchema,
  insertFeedbackSignalSchema,
  insertMultimodalAssetSchema,
  insertQuoteSchema,
  insertQuoteLineItemSchema,
  insertPipelineStageAutomationSchema,
  insertCampaignStepSchema,
  insertCampaignRecipientSchema,
  parseIntoOwlRequestSchema,
  insertSavedSearchSchema,
  insertContactListSchema,
  insertContactListMemberSchema,
  insertEmailMessageSchema,
  insertCallRecordSchema,
  insertLandingPageSchema,
  insertCustomerJourneySchema,
  insertJourneyStepSchema,
  insertTagSchema,
  insertSignupFormSchema,
  insertConnectedAppSchema,
  insertEcommerceStoreSchema,
  insertEcommerceProductSchema,
  insertEcommerceOrderSchema,
  insertAbandonedCartSchema,
  insertInterestGroupSchema,
  type OwlType,
  owlTypeSchema,
  DOMAIN_GROUPS,
  OWL_TYPES,
  ONTOLOGY_PREDICATES,
  PHASE0_CONSTRAINTS,
  CASCADING_INVALIDATION_CHAINS,
  SOURCE_SYSTEM_PRIORITY,
} from "@shared/schema";
import { storage } from "./storage";
import OpenAI from "openai";
import crypto from "node:crypto";
import passport from "passport";
import { hashPassword, requireAuth, getActiveWorkspaceId, requireWorkspaceMember, requireWorkspaceRole } from "./auth";
import { runIngestionAgent } from "./ingestion-agent";
import { fetchAllFeeds, embedNewArticles, fetchAndEmbed, getFeedStatus, startPeriodicFetch, seedDefaultFeeds } from "./rss-feed";
import { handleIncomingWebhook, fireWebhook, dispatchCrmEvent, seedTableRegistry, refreshTableWhitelist } from "./webhook-engine";
import { seedQAUsers } from "./seed-qa-users";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

function zodErrorTo400(err: z.ZodError) {
  return {
    message: err.errors[0]?.message ?? "Invalid request",
    field: err.errors[0]?.path?.join(".") || undefined,
  };
}

function stableIri(kind: string, label: string) {
  const h = crypto.createHash("sha256").update(`${kind}:${label}`).digest("hex").slice(0, 16);
  return `urn:pw:${kind}:${h}`;
}

function buildGraphContext(
  nodes: { iri: string; label: string | null; type: string; description: string | null; data: Record<string, unknown> }[],
  edges: { fromNodeIri: string; predicate: string; toNodeIri: string; confidence: number | null; evidence: string | null }[],
): string {
  const iriToLabel = new Map<string, string>();
  nodes.forEach((n) => iriToLabel.set(n.iri, n.label || n.iri.split(":").pop() || n.iri));

  const nodesByType = new Map<string, typeof nodes>();
  nodes.forEach((n) => {
    const list = nodesByType.get(n.type) || [];
    list.push(n);
    nodesByType.set(n.type, list);
  });

  const degreeMap = new Map<string, number>();
  nodes.forEach((n) => degreeMap.set(n.iri, 0));
  edges.forEach((e) => {
    degreeMap.set(e.fromNodeIri, (degreeMap.get(e.fromNodeIri) || 0) + 1);
    degreeMap.set(e.toNodeIri, (degreeMap.get(e.toNodeIri) || 0) + 1);
  });

  const parts: string[] = [];
  parts.push(`=== KNOWLEDGE GRAPH DATA ===`);
  parts.push(`Total: ${nodes.length} nodes, ${edges.length} edges\n`);

  for (const [domain, types] of Object.entries(DOMAIN_GROUPS)) {
    const domainNodes = types.flatMap((t) => nodesByType.get(t) || []);
    if (domainNodes.length === 0) continue;
    parts.push(`--- ${domain} (${domainNodes.length} nodes) ---`);
    for (const t of types) {
      const typed = nodesByType.get(t);
      if (!typed || typed.length === 0) continue;
      const sorted = [...typed].sort((a, b) => (degreeMap.get(b.iri) || 0) - (degreeMap.get(a.iri) || 0));
      parts.push(`[${t}] (${sorted.length})`);
      for (const n of sorted) {
        const degree = degreeMap.get(n.iri) || 0;
        const meta: string[] = [];
        if (n.data?.abstractionLevel) meta.push(`level:${n.data.abstractionLevel}`);
        if (n.data?.conceptualRole) meta.push(`role:${n.data.conceptualRole}`);
        if (degree > 0) meta.push(`connections:${degree}`);
        const desc = n.description ? ` — ${n.description.slice(0, 120)}` : "";
        const metaStr = meta.length ? ` (${meta.join(", ")})` : "";
        parts.push(`  • ${n.label || n.iri}${metaStr}${desc}`);
      }
    }
    parts.push("");
  }

  parts.push(`--- LAYER FLOW ---`);
  parts.push(`L1 (Market) → contextualizes → L2 (Company/Product/Sales)`);
  parts.push(`L2A (Company) → hasContact → L3 (Person) → mapsToPersona → L4 (PMF)`);
  parts.push(`L2+L3 signals → converge → L4 (Targeting) → triggers → L5 (CRM Action)`);
  parts.push(`L5 (Feedback) → feedsBack → L4 (PMF) & L2 (Company)`);
  parts.push(`L6 (ESG) ↔ enriches ↔ L2 (Company) & L4 (Targeting)`);
  parts.push(``);

  parts.push(`--- RELATIONSHIPS (${edges.length} total) ---`);
  const edgesByPredicate = new Map<string, typeof edges>();
  edges.forEach((e) => {
    const list = edgesByPredicate.get(e.predicate) || [];
    list.push(e);
    edgesByPredicate.set(e.predicate, list);
  });
  for (const [pred, pedges] of Array.from(edgesByPredicate.entries())) {
    parts.push(`[${pred}] (${pedges.length})`);
    for (const e of pedges) {
      const from = iriToLabel.get(e.fromNodeIri) || e.fromNodeIri.split(":").pop() || "";
      const to = iriToLabel.get(e.toNodeIri) || e.toNodeIri.split(":").pop() || "";
      const conf = e.confidence ? ` conf:${e.confidence}` : "";
      parts.push(`  ${from} → ${to}${conf}`);
    }
  }

  return parts.join("\n");
}

async function seedIfEmpty() {
  const graph = await storage.getGraphSnapshot();
  if (graph.nodes.length === 0) {
    const convoList = await storage.listConversations();
    if (convoList.length === 0) {
      const queryConvo = await storage.createConversation({ title: "Query Session", type: "query" });
      await storage.createMessage({
        conversationId: queryConvo.id,
        role: "assistant",
        content: "Ask me questions about the Powerweave unified knowledge graph. I can help you explore the 6-layer architecture: Market Context (L1), Company/Product/Sales Intelligence (L2), Person Intelligence (L3), PMF Convergence (L4), CRM Action (L5), and ESG (L6).",
      });

      const analyzeConvo = await storage.createConversation({ title: "Embed Session", type: "analyze" });
      await storage.createMessage({
        conversationId: analyzeConvo.id,
        role: "assistant",
        content: "Paste text, upload files, images, or voice recordings. I will analyze the content, extract ontology-aligned nodes/edges across the 6-layer Powerweave architecture (Market, Company/Product/Sales, Person, PMF, CRM, ESG), and update the knowledge graph.",
      });
    }
  }
}

async function llmExtractTriples(text: string, ontologyText: string) {
  const system =
    "You are a two-phase knowledge extraction agent for the Powerweave Unified Ontology. Phase 1: Segment the input text into coherent semantic chunks. Phase 2: Map each chunk to ontology nodes/edges across the 6-layer information architecture:\n- L1: Market Context (Industry, Geography, Porter's 5F, PESTEL, SWOT, News)\n- L2: Company Intelligence (firmographics, BMC, signals), Product Intelligence (brands, products, features, value claims), Sales Intelligence (calls, transcripts, objections)\n- L3: Person Intelligence (profiles, work history, Big Five traits, communication style, decision patterns)\n- L4: Convergence & Targeting (ICP segments, personas, PMF matrix, targeting rules, messaging pillars)\n- L5: Action & Feedback (campaigns, sequences, emails, deals, engagement events, follow-up rules)\n- L6: ESG & Sustainability (ESG domains, categories, SDG targets, maturity assessment, resource data)\nPlus cross-cutting versioning (statements with temporal bounds, contradiction resolution) and temporal reasoning (decay profiles, state transitions, funnel stage tenure).\nFor each node, include the exact source text excerpt (sourceChunk) for traceability. Output STRICT JSON only.";

  const typesList = [...OWL_TYPES];

  const schema = {
    type: "object",
    additionalProperties: false,
    properties: {
      nodes: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          properties: {
            iri: { type: "string" },
            label: { type: "string" },
            type: { type: "string", enum: typesList },
            description: { type: "string" },
            sourceChunk: { type: "string" },
            abstractionLevel: { type: "string", enum: ["high", "mid", "detail"] },
            conceptualRole: { type: "string", enum: ["definition", "claim", "process", "example", "constraint", "evidence", "metric", "strategy"] },
          },
          required: ["iri", "label", "type", "description", "sourceChunk", "abstractionLevel", "conceptualRole"],
        },
      },
      edges: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          properties: {
            fromNodeIri: { type: "string" },
            predicate: { type: "string" },
            toNodeIri: { type: "string" },
            confidence: { type: "integer" },
            evidence: { type: "string" },
          },
          required: ["fromNodeIri", "predicate", "toNodeIri", "confidence", "evidence"],
        },
      },
      summary: { type: "string" },
    },
    required: ["nodes", "edges", "summary"],
  } as const;

  const domainDesc = Object.entries(DOMAIN_GROUPS).map(([d, ts]) => `  * ${d}: ${ts.join(", ")}`).join("\n");
  const predicateList = [...ONTOLOGY_PREDICATES].join(", ");

  const prompt = `Powerweave Unified Ontology reference:\n${ontologyText.slice(0, 4000)}\n\nINPUT TEXT:\n${text}\n\nTask — Two-Phase Extraction:\n\nPHASE 1 — Text Segmentation & Classification (internal):\n- Segment the input into coherent semantic chunks.\n- For each chunk: conceptual role (definition/claim/process/example/constraint/evidence/metric/strategy), abstraction level (high/mid/detail).\n\nPHASE 2 — Powerweave Ontology Mapping (output):\n- Map each chunk to an ontology node. Include sourceChunk (exact verbatim quote), abstractionLevel, conceptualRole.\n- Use stable IRIs: urn:pw:<kind>:<hash>\n- Node types by domain:\n${domainDesc}\n- Use predicates: ${predicateList}\n- Connect nodes across domains where relationships exist.`;

  const resp = await openai.chat.completions.create({
    model: "gpt-4.1",
    messages: [
      { role: "system", content: system },
      { role: "user", content: prompt },
    ],
    response_format: {
      type: "json_schema",
      json_schema: { name: "owl_extract", schema, strict: true },
    },
    max_completion_tokens: 8000,
  });

  const content = resp.choices[0]?.message?.content ?? "{}";
  let parsed: {
    nodes: Array<{ iri: string; label: string; type: OwlType; description?: string; sourceChunk?: string; abstractionLevel?: string; conceptualRole?: string }>;
    edges: Array<{ fromNodeIri: string; predicate: string; toNodeIri: string; confidence?: number; evidence?: string }>;
    summary?: string;
  };
  try {
    parsed = JSON.parse(content);
  } catch {
    console.error("LLM returned truncated JSON, attempting recovery...");
    try {
      let fixedJson = content;
      if (!fixedJson.trimEnd().endsWith('}')) {
        const lastComplete = fixedJson.lastIndexOf('}');
        if (lastComplete > 0) {
          fixedJson = fixedJson.substring(0, lastComplete + 1);
          if (!fixedJson.includes('"edges"')) {
            fixedJson = fixedJson.replace(/,?\s*$/, '') + ', "edges": [], "summary": "Partial extraction"}';
          }
          if (!fixedJson.trimEnd().endsWith('}')) fixedJson += '}';
        }
      }
      parsed = JSON.parse(fixedJson);
    } catch {
      parsed = { nodes: [], edges: [], summary: "JSON recovery failed" };
    }
  }
  return parsed;
}

async function llmDescribeImage(base64Data: string): Promise<string> {
  const resp = await openai.chat.completions.create({
    model: "gpt-4.1",
    messages: [
      {
        role: "user",
        content: [
          { type: "text", text: "Describe this image in detail. Extract any text, diagrams, relationships, entities, or knowledge that could be mapped to a knowledge graph." },
          { type: "image_url", image_url: { url: `data:image/png;base64,${base64Data}` } },
        ],
      },
    ],
    max_completion_tokens: 1500,
  });
  return resp.choices[0]?.message?.content ?? "";
}

export async function registerRoutes(httpServer: Server, app: Express): Promise<Server> {
  await seedIfEmpty();
  await seedQAUsers();

  // ==================== Auth Routes (public) ====================
  app.post("/api/auth/signup", async (req, res) => {
    try {
      const { email, password, displayName } = req.body;
      if (!email || !password) return res.status(400).json({ message: "Email and password are required" });
      if (password.length < 6) return res.status(400).json({ message: "Password must be at least 6 characters" });
      const existing = await storage.getUserByEmail(email);
      if (existing) return res.status(409).json({ message: "An account with this email already exists" });
      const hashed = await hashPassword(password);
      const user = await storage.createAuthUser({ email, password: hashed, displayName: displayName || email.split("@")[0], authProvider: "local" });
      const slug = `workspace-${crypto.randomBytes(4).toString("hex")}`;
      const workspace = await storage.createWorkspace({ name: "My Workspace", slug, ownerId: user.id });
      await storage.addWorkspaceMember({ workspaceId: workspace.id, userId: user.id, role: "admin" });
      await storage.updateAuthUser(user.id, { lastLoginAt: new Date() });
      req.login({ id: user.id, email: user.email, displayName: user.displayName, avatarUrl: user.avatarUrl, authProvider: user.authProvider, isActive: user.isActive }, (err) => {
        if (err) return res.status(500).json({ message: "Login failed after signup" });
        res.status(201).json({ user: { id: user.id, email: user.email, displayName: user.displayName, avatarUrl: user.avatarUrl, authProvider: user.authProvider }, workspace });
      });
    } catch (err: any) {
      res.status(500).json({ message: err.message || "Signup failed" });
    }
  });

  app.post("/api/auth/login", (req, res, next) => {
    passport.authenticate("local", (err: any, user: Express.User | false, info: { message: string }) => {
      if (err) return next(err);
      if (!user) return res.status(401).json({ message: info?.message || "Invalid credentials" });
      req.login(user, async (loginErr) => {
        if (loginErr) return next(loginErr);
        await storage.updateAuthUser(user.id, { lastLoginAt: new Date() });
        res.json({ user: { id: user.id, email: user.email, displayName: user.displayName, avatarUrl: user.avatarUrl, authProvider: user.authProvider } });
      });
    })(req, res, next);
  });

  app.post("/api/auth/logout", (req, res) => {
    req.logout((err) => {
      if (err) return res.status(500).json({ message: "Logout failed" });
      req.session.destroy(() => {
        res.clearCookie("connect.sid");
        res.json({ message: "Logged out" });
      });
    });
  });

  app.get("/api/auth/me", async (req, res) => {
    if (!req.isAuthenticated() || !req.user) return res.json({ user: null });
    const userFull = await storage.getUserById(req.user.id);
    if (!userFull) return res.json({ user: null });
    const userWorkspaces = await storage.getWorkspacesByUserId(req.user.id);
    const memberships = await Promise.all(
      userWorkspaces.map(async (ws) => {
        const member = await storage.getWorkspaceMember(ws.id, req.user!.id);
        return { workspace: ws, role: member?.role || "member" };
      })
    );
    res.json({
      user: { id: userFull.id, email: userFull.email, displayName: userFull.displayName, avatarUrl: userFull.avatarUrl, authProvider: userFull.authProvider, emailVerified: userFull.emailVerified, onboardingProgress: userFull.onboardingProgress },
      workspaces: memberships,
    });
  });

  app.patch("/api/auth/me/onboarding", async (req, res) => {
    if (!req.isAuthenticated() || !req.user) return res.status(401).json({ error: "Not authenticated" });
    const { progress } = req.body;
    if (typeof progress !== "number" || progress < 0 || progress > 100) {
      return res.status(400).json({ error: "Invalid progress value" });
    }
    await storage.updateAuthUser(req.user.id, { onboardingProgress: progress });
    res.json({ success: true });
  });

  app.post("/api/auth/otp/send", async (req, res) => {
    try {
      const { email } = req.body;
      if (!email) return res.status(400).json({ message: "Email is required" });
      let user = await storage.getUserByEmail(email);
      if (!user) {
        user = await storage.createAuthUser({ email, displayName: email.split("@")[0], authProvider: "local" });
        const slug = `workspace-${crypto.randomBytes(4).toString("hex")}`;
        const workspace = await storage.createWorkspace({ name: "My Workspace", slug, ownerId: user.id });
        await storage.addWorkspaceMember({ workspaceId: workspace.id, userId: user.id, role: "admin" });
      }
      const code = Math.floor(100000 + Math.random() * 900000).toString();
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
      await storage.setOtp(user.id, code, expiresAt);
      console.log(`[OTP] Code for ${email}: ${code}`);
      res.json({ message: "OTP sent", email });
    } catch (err: any) {
      res.status(500).json({ message: err.message || "Failed to send OTP" });
    }
  });

  app.post("/api/auth/otp/verify", async (req, res) => {
    try {
      const { email, code } = req.body;
      if (!email || !code) return res.status(400).json({ message: "Email and code are required" });
      const user = await storage.getUserByEmail(email);
      if (!user) return res.status(404).json({ message: "User not found" });
      const valid = await storage.verifyOtp(user.id, code);
      if (!valid) return res.status(401).json({ message: "Invalid or expired OTP" });
      await storage.updateAuthUser(user.id, { lastLoginAt: new Date() });
      req.login({ id: user.id, email: user.email, displayName: user.displayName, avatarUrl: user.avatarUrl, authProvider: user.authProvider, isActive: user.isActive }, (err) => {
        if (err) return res.status(500).json({ message: "Login failed" });
        res.json({ user: { id: user.id, email: user.email, displayName: user.displayName, avatarUrl: user.avatarUrl, authProvider: user.authProvider } });
      });
    } catch (err: any) {
      res.status(500).json({ message: err.message || "OTP verification failed" });
    }
  });

  app.post("/api/auth/google", async (req, res) => {
    try {
      const { credential } = req.body;
      if (!credential) return res.status(400).json({ message: "Google credential required" });
      const clientId = process.env.GOOGLE_CLIENT_ID;
      if (!clientId) return res.status(501).json({ message: "Google sign-in not configured" });
      const { OAuth2Client } = await import("google-auth-library");
      const client = new OAuth2Client(clientId);
      const ticket = await client.verifyIdToken({ idToken: credential, audience: clientId });
      const payload = ticket.getPayload();
      if (!payload || !payload.email) return res.status(401).json({ message: "Invalid Google token" });
      let user = await storage.getUserByGoogleId(payload.sub);
      if (!user) {
        user = await storage.getUserByEmail(payload.email);
        if (user) {
          user = await storage.updateAuthUser(user.id, { googleId: payload.sub, avatarUrl: payload.picture || user.avatarUrl });
        } else {
          user = await storage.createAuthUser({ email: payload.email, displayName: payload.name || payload.email.split("@")[0], authProvider: "google", googleId: payload.sub, avatarUrl: payload.picture || null });
          const slug = `workspace-${crypto.randomBytes(4).toString("hex")}`;
          const workspace = await storage.createWorkspace({ name: "My Workspace", slug, ownerId: user.id });
          await storage.addWorkspaceMember({ workspaceId: workspace.id, userId: user.id, role: "admin" });
        }
      }
      await storage.updateAuthUser(user.id, { lastLoginAt: new Date(), emailVerified: true });
      req.login({ id: user.id, email: user.email, displayName: user.displayName, avatarUrl: user.avatarUrl, authProvider: user.authProvider, isActive: user.isActive }, (err) => {
        if (err) return res.status(500).json({ message: "Login failed" });
        res.json({ user: { id: user!.id, email: user!.email, displayName: user!.displayName, avatarUrl: user!.avatarUrl, authProvider: user!.authProvider } });
      });
    } catch (err: any) {
      res.status(401).json({ message: err.message || "Google authentication failed" });
    }
  });

  // ==================== Workspace Routes ====================
  app.get("/api/workspaces", requireAuth, async (req, res) => {
    const ws = await storage.getWorkspacesByUserId(req.user!.id);
    res.json(ws);
  });

  app.post("/api/workspaces", requireAuth, async (req, res) => {
    try {
      const { name } = req.body;
      if (!name) return res.status(400).json({ message: "Workspace name required" });
      const slug = `ws-${crypto.randomBytes(4).toString("hex")}`;
      const ws = await storage.createWorkspace({ name, slug, ownerId: req.user!.id });
      await storage.addWorkspaceMember({ workspaceId: ws.id, userId: req.user!.id, role: "admin" });
      res.status(201).json(ws);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.get("/api/workspaces/:id", requireAuth, requireWorkspaceMember, async (req, res) => {
    const ws = await storage.getWorkspace(Number(req.params.id));
    if (!ws) return res.status(404).json({ message: "Workspace not found" });
    res.json(ws);
  });

  app.patch("/api/workspaces/:id", requireAuth, requireWorkspaceRole("admin"), async (req, res) => {
    const ws = await storage.updateWorkspace(Number(req.params.id), req.body);
    res.json(ws);
  });

  app.delete("/api/workspaces/:id", requireAuth, requireWorkspaceRole("admin"), async (req, res) => {
    await storage.deleteWorkspace(Number(req.params.id));
    res.json({ message: "Workspace deleted" });
  });

  app.get("/api/workspaces/:id/members", requireAuth, requireWorkspaceMember, async (req, res) => {
    const wsId = Number(req.params.id);
    const members = await storage.getWorkspaceMembers(wsId);
    const enriched = await Promise.all(members.map(async (m) => {
      const u = await storage.getUserById(m.userId);
      return { ...m, user: u ? { id: u.id, email: u.email, displayName: u.displayName, avatarUrl: u.avatarUrl } : null };
    }));
    res.json(enriched);
  });

  app.post("/api/workspaces/:id/invite", requireAuth, requireWorkspaceRole("admin"), async (req, res) => {
    try {
      const wsId = Number(req.params.id);
      const { email, role } = req.body;
      if (!email) return res.status(400).json({ message: "Email required" });
      const validRoles = ["admin", "member", "guest"];
      if (role && !validRoles.includes(role)) return res.status(400).json({ message: "Invalid role" });
      const token = crypto.randomBytes(32).toString("hex");
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
      const invite = await storage.createInvite({ workspaceId: wsId, email, role: role || "member", invitedBy: req.user!.id, token, expiresAt });
      console.log(`[INVITE] Workspace ${wsId} invite for ${email}: token=${token}`);
      res.status(201).json(invite);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/invite/accept/:token", requireAuth, async (req, res) => {
    try {
      const invite = await storage.getInviteByToken(req.params.token);
      if (!invite) return res.status(404).json({ message: "Invite not found" });
      if (invite.acceptedAt) return res.status(409).json({ message: "Invite already accepted" });
      if (new Date() > invite.expiresAt) return res.status(410).json({ message: "Invite expired" });
      const existing = await storage.getWorkspaceMember(invite.workspaceId, req.user!.id);
      if (existing) return res.status(409).json({ message: "Already a member" });
      await storage.addWorkspaceMember({ workspaceId: invite.workspaceId, userId: req.user!.id, role: invite.role, invitedBy: invite.invitedBy });
      await storage.acceptInvite(req.params.token, new Date());
      res.json({ message: "Invite accepted" });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.patch("/api/workspaces/:id/members/:userId", requireAuth, requireWorkspaceRole("admin"), async (req, res) => {
    const wsId = Number(req.params.id);
    const { role } = req.body;
    if (!role || !["admin", "member", "guest"].includes(role)) return res.status(400).json({ message: "Valid role required" });
    const member = await storage.updateMemberRole(wsId, req.params.userId, role);
    res.json(member);
  });

  app.delete("/api/workspaces/:id/members/:userId", requireAuth, requireWorkspaceRole("admin"), async (req, res) => {
    const wsId = Number(req.params.id);
    if (req.params.userId === req.user!.id) {
      const members = await storage.getWorkspaceMembers(wsId);
      const admins = members.filter(m => m.role === "admin" && m.status === "active");
      if (admins.length <= 1) return res.status(400).json({ message: "Cannot remove the last admin" });
    }
    await storage.removeWorkspaceMember(wsId, req.params.userId);
    res.json({ message: "Member removed" });
  });

  app.post("/api/workspaces/:id/leave", requireAuth, async (req, res) => {
    const wsId = Number(req.params.id);
    const member = await storage.getWorkspaceMember(wsId, req.user!.id);
    if (!member) return res.status(404).json({ message: "Not a member" });
    if (member.role === "admin") {
      const members = await storage.getWorkspaceMembers(wsId);
      const admins = members.filter(m => m.role === "admin" && m.status === "active");
      if (admins.length <= 1) return res.status(400).json({ message: "Cannot leave as the last admin. Transfer ownership first." });
    }
    await storage.removeWorkspaceMember(wsId, req.user!.id);
    res.json({ message: "Left workspace" });
  });

  app.get("/api/workspaces/:id/invites", requireAuth, requireWorkspaceRole("admin"), async (req, res) => {
    const invites = await storage.getInvitesByWorkspace(Number(req.params.id));
    res.json(invites);
  });

  // ==================== Auth middleware for all other API routes ====================
  app.use("/api", (req, res, next) => {
    if (req.path.startsWith("/auth/") || req.path.startsWith("/invite/")) return next();
    requireAuth(req, res, next);
  });

  // ==================== Conversations ====================
  app.get(api.conversations.list.path, async (req, res) => {
    const typeFilter = typeof req.query.type === "string" ? req.query.type : undefined;
    let rows = await storage.listConversations();
    if (typeFilter) rows = rows.filter((c) => c.type === typeFilter);
    res.json(rows);
  });

  app.get(api.conversations.get.path, async (req, res) => {
    const id = Number(req.params.id);
    const convo = await storage.getConversation(id);
    if (!convo) return res.status(404).json({ message: "Conversation not found" });
    const msgs = await storage.listMessages(id);
    res.json({ ...convo, messages: msgs });
  });

  app.post(api.conversations.create.path, async (req, res) => {
    try {
      const input = api.conversations.create.input.parse(req.body);
      const convo = await storage.createConversation({ title: input.title || "New Chat", type: input.type || "query" });
      res.status(201).json(convo);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  app.delete(api.conversations.delete.path, async (req, res) => {
    const id = Number(req.params.id);
    const convo = await storage.getConversation(id);
    if (!convo) return res.status(404).json({ message: "Conversation not found" });
    await storage.deleteConversation(id);
    res.status(204).send();
  });

  // ==================== SSE Messages ====================
  app.post(api.conversations.sendMessage.path, async (req, res) => {
    const conversationId = Number(req.params.id);
    const convo = await storage.getConversation(conversationId);
    if (!convo) return res.status(404).json({ message: "Conversation not found" });

    let input: { content?: string; multimedia?: { type: string; data: string; filename?: string } };
    try {
      input = api.conversations.sendMessage.input.parse(req.body);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }

    let contentToProcess = input.content || "";
    let sourceLabel = "user-input";

    if (input.multimedia) {
      if (input.multimedia.type === "image") {
        const imageDesc = await llmDescribeImage(input.multimedia.data);
        contentToProcess += `\n\n[Image Analysis]:\n${imageDesc}`;
        sourceLabel = input.multimedia.filename || "uploaded-image";
      } else if (input.multimedia.type === "voice") {
        contentToProcess += `\n\n[Voice input received]`;
        sourceLabel = "voice-recording";
      } else if (input.multimedia.type === "file") {
        const decoded = Buffer.from(input.multimedia.data, "base64").toString("utf8");
        contentToProcess += `\n\n[File Content - ${input.multimedia.filename}]:\n${decoded}`;
        sourceLabel = input.multimedia.filename || "uploaded-file";
      }
    }

    if (!contentToProcess.trim()) return res.status(400).json({ message: "No content provided" });

    await storage.createMessage({ conversationId, role: "user", content: contentToProcess });
    const history = await storage.listMessages(conversationId);
    const ontology = await storage.getOntology();
    const ontologyText = ontology?.rawText ?? "";

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    const isAnalyzeMode = convo.type === "analyze";

    if (isAnalyzeMode) {
      try {
        let fullResponse = "";
        let messageSaved = false;
        for await (const event of runIngestionAgent(contentToProcess, sourceLabel)) {
          res.write(`data: ${JSON.stringify(event)}\n\n`);
          if (event.type === "token") {
            fullResponse += event.content;
          }
          if (event.type === "summary") {
            await storage.createMessage({
              conversationId,
              role: "assistant",
              content: fullResponse,
              analysisSummary: event.summary,
            });
            messageSaved = true;
          }
        }
        if (!messageSaved && fullResponse.length > 0) {
          await storage.createMessage({
            conversationId,
            role: "assistant",
            content: fullResponse,
            analysisSummary: "Ingestion completed.",
          });
        }
      } catch (err: any) {
        res.write(`data: ${JSON.stringify({ type: "error", message: err?.message || "Analysis failed" })}\n\n`);
      }
    } else {
      const graphSnapshot = await storage.getGraphSnapshot();
      const graphContext = buildGraphContext(graphSnapshot.nodes, graphSnapshot.edges);

      const allConversations = await storage.listConversations();
      const queryConvos = allConversations.filter(c => c.type === "query" && c.id !== conversationId);
      let chatHistoryContext = "";
      if (queryConvos.length > 0) {
        const recentConvos = queryConvos.slice(-5);
        const historyParts: string[] = ["=== PREVIOUS CHAT HISTORY (for context retrieval) ==="];
        for (const rc of recentConvos) {
          const rcMsgs = await storage.listMessages(rc.id);
          if (rcMsgs.length === 0) continue;
          historyParts.push(`\n--- Session: ${rc.title} ---`);
          for (const m of rcMsgs.slice(-6)) {
            historyParts.push(`[${m.role}]: ${m.content.slice(0, 300)}`);
          }
        }
        chatHistoryContext = historyParts.join("\n");
      }

      const system = `You are an AI analyst with direct access to the Powerweave Unified Knowledge Graph (OWL 2 QL, v1.3.0) organized in 6 information layers plus 2 cross-cutting layers:
- L1: Market Context — Industry x Geography, Porter's 5F, PESTEL, SWOT, news signals, macro trends
- L2: Company, Product & Sales Intelligence — firmographics, tech stack, pain points, product hierarchy (Brand→Product→Module→Feature), deals, interactions, transcripts
- L3: Person Intelligence — PersonProfiles, Big Five personality, communication style, decision patterns, work history, domain expertise
- L4: Convergence & Targeting (PMF) — ICP segments, personas, persona mappings, PMF matrix cells, targeting rules, messaging pillars, demo tracks
- L5: Action & Feedback — CRM execution: campaigns, sequences, steps, emails, engagement events, funnel stages, follow-up rules, sending domains
- L6: ESG & Sustainability — ESG domains (E/S/G), categories, maturity assessment, SDG targets, disclosure standards
- VC: Versioning (cross-cutting) — statement lifecycle, contradiction resolution (5-strategy: manual override > source priority > confidence > recency > consensus)
- TM: Temporal (cross-cutting) — signal decay (5 profiles), Allen's 13 interval relations, fluent lifecycle

The brands in scope are Onesource, Snowkap, and Procure.
Ontology predicates available: ${ONTOLOGY_PREDICATES.join(", ")}

Intelligence flow: L1→L2→L3→L4→L5 (with L6 enriching L2 and L4).

INSTRUCTIONS:
1. FIRST, check the knowledge graph data below to answer the user's question. Be precise — cite exact node labels, relationship predicates, and evidence.
2. If the graph data FULLY answers the question, respond normally with graph-based evidence.
3. If the graph data does NOT contain sufficient information, you MUST begin your response with the exact marker "<<NEEDS_WEB_SEARCH>>" on its own line, followed by your best partial answer from the graph. This marker tells the system to trigger a web search.
4. If you reference previous conversations, note them briefly.
5. Always be data-driven. When listing, counting, or analyzing, use concrete data from the graph.`;

      const messagesForModel: { role: "system" | "user" | "assistant"; content: string }[] = [
        { role: "system", content: system },
        { role: "system", content: graphContext },
      ];
      if (ontologyText) {
        messagesForModel.push({ role: "system", content: `Ontology reference:\n${ontologyText.slice(0, 4000)}` });
      }
      if (chatHistoryContext) {
        messagesForModel.push({ role: "system", content: chatHistoryContext });
      }
      messagesForModel.push(
        ...history.map((m) => ({
          role: (m.role === "assistant" ? "assistant" : "user") as "user" | "assistant",
          content: m.content,
        }))
      );

      const dbResponse = await openai.chat.completions.create({
        model: "gpt-4.1",
        messages: messagesForModel,
        max_completion_tokens: 4000,
      });

      const dbAnswer = dbResponse.choices[0]?.message?.content ?? "";

      const needsWebSearch = dbAnswer.includes("<<NEEDS_WEB_SEARCH>>");
      const dbAnswerClean = dbAnswer.replace("<<NEEDS_WEB_SEARCH>>", "").trim();

      let fullResponse = "";
      let webDataFetched = false;
      let fetchedWebContent = "";

      if (needsWebSearch) {
        if (dbAnswerClean) {
          res.write(`data: ${JSON.stringify({ type: "token", content: dbAnswerClean + "\n\n---\n\n" })}\n\n`);
          fullResponse += dbAnswerClean + "\n\n---\n\n";
        }
        res.write(`data: ${JSON.stringify({ type: "token", content: "Searching the web for additional information...\n\n" })}\n\n`);

        const webQuery = contentToProcess.slice(0, 500);
        res.write(`data: ${JSON.stringify({ type: "web_search", status: "searching" })}\n\n`);

        let webResult = "";
        try {
          const webResp = await openai.responses.create({
            model: "gpt-4.1",
            tools: [{ type: "web_search_preview" as any }],
            input: `Research this query thoroughly and provide factual, detailed information with sources. Query: ${webQuery}`,
          } as any);
          const textParts = (webResp as any).output?.filter((o: any) => o.type === "message")
            ?.flatMap((o: any) => o.content)
            ?.filter((c: any) => c.type === "output_text")
            ?.map((c: any) => c.text) ?? [];
          webResult = textParts.join("\n") || "";
        } catch (e) {
          console.error("Web search failed:", e);
        }

        res.write(`data: ${JSON.stringify({ type: "web_search", status: "complete" })}\n\n`);

        if (webResult) {
          webDataFetched = true;
          fetchedWebContent = webResult;

          const synthesisMessages: { role: "system" | "user" | "assistant"; content: string }[] = [
            { role: "system", content: system.replace(/<<NEEDS_WEB_SEARCH>>/g, "") },
            { role: "system", content: graphContext },
            ...history.map((m) => ({
              role: (m.role === "assistant" ? "assistant" : "user") as "user" | "assistant",
              content: m.content,
            })),
            { role: "system", content: `The knowledge graph had limited data for this query. Here is additional information from the web:\n\n${webResult}` },
            { role: "user", content: `Using both the knowledge graph data AND the web search results above, provide a comprehensive answer to the original question. Clearly mark any information that came from web sources with "**[Web Source]**" prefix.` },
          ];

          const synthesisStream = await openai.chat.completions.create({
            model: "gpt-4.1",
            messages: synthesisMessages,
            stream: true,
            max_completion_tokens: 4000,
          });

          for await (const chunk of synthesisStream) {
            const delta = chunk.choices[0]?.delta?.content ?? "";
            if (!delta) continue;
            fullResponse += delta;
            res.write(`data: ${JSON.stringify({ type: "token", content: delta })}\n\n`);
          }
        } else {
          const fallbackNote = "Web search was attempted but returned no results. Here is what was found in the knowledge graph:\n\n";
          res.write(`data: ${JSON.stringify({ type: "token", content: fallbackNote })}\n\n`);
          fullResponse += fallbackNote;
          if (!fullResponse.includes(dbAnswerClean) && dbAnswerClean) {
            res.write(`data: ${JSON.stringify({ type: "token", content: dbAnswerClean })}\n\n`);
            fullResponse += dbAnswerClean;
          }
        }
      } else {
        const streamFinal = await openai.chat.completions.create({
          model: "gpt-4.1",
          messages: messagesForModel,
          stream: true,
          max_completion_tokens: 4000,
        });

        for await (const chunk of streamFinal) {
          const delta = chunk.choices[0]?.delta?.content ?? "";
          if (!delta) continue;
          fullResponse += delta;
          res.write(`data: ${JSON.stringify({ type: "token", content: delta })}\n\n`);
        }
      }

      await storage.createMessage({ conversationId, role: "assistant", content: fullResponse });

      if (webDataFetched && fetchedWebContent) {
        res.write(`data: ${JSON.stringify({ type: "web_data_fetched", webContent: fetchedWebContent })}\n\n`);
      }

      res.write(`data: ${JSON.stringify({ type: "done" })}\n\n`);
    }

    res.end();
  });

  // ==================== Ontology ====================
  app.get(api.ontology.get.path, async (_req, res) => {
    const o = await storage.getOntology();
    if (!o) return res.status(404).json({ message: "Ontology not found" });
    res.json(o);
  });

  app.post(api.ontology.upsert.path, async (req, res) => {
    try {
      const input = api.ontology.upsert.input.parse(req.body);
      const row = await storage.upsertOntology(input);
      res.status(201).json(row);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  // ==================== Graph ====================
  app.get(api.graph.snapshot.path, async (req, res) => {
    const workspaceId = await getActiveWorkspaceId(req);
    const snap = await storage.getGraphSnapshot(workspaceId);
    res.json(snap);
  });

  app.post(api.graph.parse.path, async (req, res) => {
    let input: { text?: string; sourceLabel?: string; multimedia?: { type: string; data: string; filename?: string } };
    try {
      input = api.graph.parse.input.parse(req.body);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }

    let textToProcess = input.text || "";
    if (input.multimedia) {
      if (input.multimedia.type === "image") {
        const imageDesc = await llmDescribeImage(input.multimedia.data);
        textToProcess += `\n\n[Image Analysis]:\n${imageDesc}`;
      } else if (input.multimedia.type === "file") {
        const decoded = Buffer.from(input.multimedia.data, "base64").toString("utf8");
        textToProcess += `\n\n[File Content]:\n${decoded}`;
      }
    }

    if (!textToProcess.trim()) return res.status(400).json({ message: "No content to parse" });

    const ontology = await storage.getOntology();
    const ontologyText = ontology?.rawText ?? "";
    const extracted = await llmExtractTriples(textToProcess, ontologyText);

    let createdNodes = 0;
    for (const n of extracted.nodes) {
      try {
        owlTypeSchema.parse(n.type);
        const nodeData: Record<string, unknown> = {};
        if (n.sourceChunk) nodeData.sourceChunk = n.sourceChunk;
        if (n.abstractionLevel) nodeData.abstractionLevel = n.abstractionLevel;
        if (n.conceptualRole) nodeData.conceptualRole = n.conceptualRole;
        await storage.createNode({
          iri: n.iri || stableIri("node", n.label),
          label: n.label,
          type: n.type,
          description: n.description ?? null,
          data: nodeData,
        });
        createdNodes++;
      } catch { /* ignore */ }
    }

    const existingEdges = await storage.listEdges();
    const existingKey = new Set(existingEdges.map((e) => `${e.fromNodeIri}|${e.predicate}|${e.toNodeIri}`));
    let createdEdges = 0;
    for (const e of extracted.edges) {
      const key = `${e.fromNodeIri}|${e.predicate}|${e.toNodeIri}`;
      if (existingKey.has(key)) continue;
      try {
        await storage.createEdge({
          fromNodeIri: e.fromNodeIri,
          predicate: e.predicate,
          toNodeIri: e.toNodeIri,
          confidence: typeof e.confidence === "number" ? e.confidence : null,
          evidence: e.evidence ?? (input.sourceLabel ? `Source: ${input.sourceLabel}` : null),
        });
        existingKey.add(key);
        createdEdges++;
      } catch { /* ignore */ }
    }

    res.json({ createdNodes, createdEdges, summary: extracted.summary || "Extraction complete." });
  });

  // ==================== CRM: Companies ====================
  app.get("/api/companies", async (req, res) => {
    const workspaceId = await getActiveWorkspaceId(req);
    const rows = await storage.listCompanies(workspaceId);
    res.json(rows);
  });

  app.get("/api/companies/:id", async (req, res) => {
    const id = Number(req.params.id);
    const row = await storage.getCompany(id);
    if (!row) return res.status(404).json({ message: "Company not found" });
    res.json(row);
  });

  app.post("/api/companies", async (req, res) => {
    try {
      const input = insertCompanySchema.parse(req.body);
      const iri = stableIri("Company", input.name);
      const workspaceId = await getActiveWorkspaceId(req);
      const company = await storage.createCompany({ ...input, workspaceId, graphNodeIri: iri });
      try {
        await storage.createNode({ iri, label: input.name, type: "Company", description: `${input.industry || ""} company${input.hqCountry ? ` in ${input.hqCountry}` : ""}`.trim(), domainModule: "pw-core", data: { companyId: company.id } });
      } catch { /* graph node may already exist */ }
      dispatchCrmEvent("companies", "created", company).catch(() => {});
      res.status(201).json(company);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  app.patch("/api/companies/:id", async (req, res) => {
    const id = Number(req.params.id);
    const existing = await storage.getCompany(id);
    if (!existing) return res.status(404).json({ message: "Company not found" });
    const updated = await storage.updateCompany(id, req.body);
    dispatchCrmEvent("companies", "updated", updated).catch(() => {});
    res.json(updated);
  });

  app.delete("/api/companies/:id", async (req, res) => {
    const id = Number(req.params.id);
    dispatchCrmEvent("companies", "deleted", { id }).catch(() => {});
    await storage.deleteCompany(id);
    res.status(204).send();
  });

  // ==================== CRM: Contacts ====================
  app.get("/api/contacts", async (req, res) => {
    const companyId = req.query.companyId ? Number(req.query.companyId) : undefined;
    const workspaceId = await getActiveWorkspaceId(req);
    const rows = await storage.listContacts(companyId, workspaceId);
    res.json(rows);
  });

  app.get("/api/contacts/:id", async (req, res) => {
    const id = Number(req.params.id);
    const row = await storage.getContact(id);
    if (!row) return res.status(404).json({ message: "Contact not found" });
    res.json(row);
  });

  app.post("/api/contacts", async (req, res) => {
    try {
      const input = insertContactSchema.parse(req.body);
      const iri = stableIri("Contact", input.name + (input.email || ""));
      let autoCompanyId = input.companyId;
      if (!autoCompanyId && input.email) {
        const emailDomain = input.email.split("@")[1];
        if (emailDomain) {
          const matchedCompany = await storage.getCompanyByDomain(emailDomain);
          if (matchedCompany) autoCompanyId = matchedCompany.id;
        }
      }
      const workspaceId = await getActiveWorkspaceId(req);
      const contact = await storage.createContact({ ...input, companyId: autoCompanyId, workspaceId, graphNodeIri: iri, lifecycleStage: input.lifecycleStage || "lead" });
      try {
        await storage.createNode({ iri, label: input.name, type: "Contact", description: `${input.designation || ""} ${input.department ? `(${input.department})` : ""}`.trim(), domainModule: "pw-crm", data: { contactId: contact.id } });
        if (autoCompanyId) {
          const company = await storage.getCompany(autoCompanyId);
          if (company?.graphNodeIri) {
            try { await storage.createEdge({ fromNodeIri: company.graphNodeIri, predicate: "hasContact", toNodeIri: iri, confidence: 100, evidence: "CRM linkage" }); } catch {}
            try { await storage.createEdge({ fromNodeIri: iri, predicate: "worksAt", toNodeIri: company.graphNodeIri, confidence: 100, evidence: !input.companyId ? "Auto-association by email domain" : "CRM linkage" }); } catch {}
            if (!input.companyId) {
              try { await storage.createEdge({ fromNodeIri: iri, predicate: "autoAssociatedWith", toNodeIri: company.graphNodeIri, confidence: 90, evidence: "Email domain match" }); } catch {}
            }
          }
        }
      } catch { /* ignore */ }
      dispatchCrmEvent("contacts", "created", contact).catch(() => {});
      res.status(201).json(contact);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  app.patch("/api/contacts/:id", async (req, res) => {
    const id = Number(req.params.id);
    const existing = await storage.getContact(id);
    if (!existing) return res.status(404).json({ message: "Contact not found" });
    const updated = await storage.updateContact(id, req.body);
    res.json(updated);
  });

  app.delete("/api/contacts/:id", async (req, res) => {
    const id = Number(req.params.id);
    await storage.deleteContact(id);
    res.status(204).send();
  });

  // ==================== CRM: Deals ====================
  app.get("/api/deals", async (req, res) => {
    const companyId = req.query.companyId ? Number(req.query.companyId) : undefined;
    const workspaceId = await getActiveWorkspaceId(req);
    const rows = await storage.listDeals(companyId, workspaceId);
    res.json(rows);
  });

  app.get("/api/deals/:id", async (req, res) => {
    const id = Number(req.params.id);
    const row = await storage.getDeal(id);
    if (!row) return res.status(404).json({ message: "Deal not found" });
    res.json(row);
  });

  app.post("/api/deals", async (req, res) => {
    try {
      const input = insertDealSchema.parse(req.body);
      const iri = stableIri("Deal", input.title);
      const workspaceId = await getActiveWorkspaceId(req);
      const deal = await storage.createDeal({ ...input, workspaceId, graphNodeIri: iri });
      try {
        await storage.createNode({ iri, label: input.title, type: "Deal", description: `${input.stage} deal${input.brand ? ` for ${input.brand}` : ""}`, domainModule: "pw-crm", data: { dealId: deal.id } });
        if (input.companyId) {
          const company = await storage.getCompany(input.companyId);
          if (company?.graphNodeIri) {
            await storage.createEdge({ fromNodeIri: iri, predicate: "convertsToDeal", toNodeIri: company.graphNodeIri, confidence: 100, evidence: "CRM deal linkage" });
          }
        }
      } catch { /* ignore */ }
      dispatchCrmEvent("deals", "created", deal).catch(() => {});
      res.status(201).json(deal);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  app.patch("/api/deals/:id", async (req, res) => {
    const id = Number(req.params.id);
    const existing = await storage.getDeal(id);
    if (!existing) return res.status(404).json({ message: "Deal not found" });
    const updated = await storage.updateDeal(id, req.body);
    const newStage = req.body.stage || req.body.dealStageCode;
    const oldStage = existing.stage || existing.dealStageCode;
    if (newStage && newStage !== oldStage) {
      try {
        await storage.createDealStageHistory({ dealId: id, fromStage: oldStage || null, toStage: newStage });
        if (existing.graphNodeIri) {
          try { await storage.createEdge({ fromNodeIri: existing.graphNodeIri, predicate: "stageChangedTo", toNodeIri: stableIri("DealStage", newStage), confidence: 100, evidence: `Stage change: ${oldStage} → ${newStage}` }); } catch {}
        }
      } catch {}
      try {
        const automations = await storage.listPipelineStageAutomations(existing.pipelineId || undefined);
        const matching = automations.filter(a => a.dealStageCode === newStage);
        for (const auto of matching) {
          const config = auto.actionConfig as Record<string, unknown> || {};
          if (auto.actionType === "create_task") {
            await storage.createActivity({ activityType: "task", dealId: id, accountId: existing.companyId, subject: (config.subject as string) || `Task: Deal moved to ${newStage}`, notes: (config.notes as string) || `Auto-created when deal moved to ${newStage}` });
          } else if (auto.actionType === "set_property") {
            const propUpdates = config.updates as Record<string, unknown>;
            if (propUpdates) await storage.updateDeal(id, propUpdates as any);
          }
          await storage.createAuditLog({ action: "pipeline_automation", entityType: "deal", entityId: String(id), newValue: { automation: auto.actionType, stage: newStage } });
        }
      } catch {}
      if (newStage === "closed_won" || newStage === "won") {
        try {
          if (existing.contactId) {
            const contact = await storage.getContact(existing.contactId);
            if (contact && contact.lifecycleStage !== "customer") {
              await storage.updateContact(existing.contactId, { lifecycleStage: "customer" });
            }
          }
        } catch {}
      }
    }
    res.json(updated);
  });

  app.delete("/api/deals/:id", async (req, res) => {
    const id = Number(req.params.id);
    await storage.deleteDeal(id);
    res.status(204).send();
  });

  // ==================== CRM: Campaigns ====================
  app.get("/api/campaigns", async (req, res) => {
    const workspaceId = await getActiveWorkspaceId(req);
    const rows = await storage.listCampaigns(workspaceId);
    res.json(rows);
  });

  app.get("/api/campaigns/:id", async (req, res) => {
    const id = Number(req.params.id);
    const row = await storage.getCampaign(id);
    if (!row) return res.status(404).json({ message: "Campaign not found" });
    res.json(row);
  });

  app.post("/api/campaigns", async (req, res) => {
    try {
      const input = insertCampaignSchema.parse(req.body);
      const iri = stableIri("Campaign", input.name);
      const workspaceId = await getActiveWorkspaceId(req);
      const campaign = await storage.createCampaign({ ...input, workspaceId, graphNodeIri: iri });
      try {
        await storage.createNode({ iri, label: input.name, type: "Campaign", description: `${input.channel || ""} campaign${input.brand ? ` for ${input.brand}` : ""}`.trim(), domainModule: "pw-crm", data: { campaignId: campaign.id } });
      } catch { /* ignore */ }
      res.status(201).json(campaign);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  app.patch("/api/campaigns/:id", async (req, res) => {
    const id = Number(req.params.id);
    const existing = await storage.getCampaign(id);
    if (!existing) return res.status(404).json({ message: "Campaign not found" });
    const updated = await storage.updateCampaign(id, req.body);
    res.json(updated);
  });

  app.delete("/api/campaigns/:id", async (req, res) => {
    const id = Number(req.params.id);
    await storage.deleteCampaign(id);
    res.status(204).send();
  });

  // ==================== CRM: Engagement Events ====================
  app.get("/api/engagement-events", async (req, res) => {
    const contactId = req.query.contactId ? Number(req.query.contactId) : undefined;
    const rows = await storage.listEngagementEvents(contactId);
    res.json(rows);
  });

  app.post("/api/engagement-events", async (req, res) => {
    try {
      const input = insertEngagementEventSchema.parse(req.body);
      const event = await storage.createEngagementEvent(input);
      res.status(201).json(event);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  // ==================== Statements (Phase 0 enhanced) ====================
  app.get("/api/statements", async (req, res) => {
    const entityId = typeof req.query.entityId === "string" ? req.query.entityId : "";
    const entityType = typeof req.query.entityType === "string" ? req.query.entityType : "";
    if (!entityId) return res.status(400).json({ message: "entityId required" });
    const workspaceId = await getActiveWorkspaceId(req);
    const rows = await storage.listStatements(entityId, entityType, workspaceId);
    res.json(rows);
  });

  app.post("/api/statements", async (req, res) => {
    try {
      const input = insertStatementSchema.parse(req.body);
      const activeStatements = await storage.listActiveStatementsForProperty(input.entityId, input.propertyName);

      const statement = await storage.createStatement(input);

      if (activeStatements.length > 0) {
        const { resolveContradiction } = await import("./temporal");
        const newValue = JSON.stringify(input.value);

        const allForConsensus = [
          ...activeStatements.map((s) => ({
            id: s.id, sourceSystem: s.sourceSystem, confidenceScore: s.confidenceScore, validFrom: s.validFrom, value: s.value,
          })),
          { id: statement.id, sourceSystem: statement.sourceSystem, confidenceScore: statement.confidenceScore, validFrom: statement.validFrom, value: statement.value },
        ];

        for (const existing of activeStatements) {
          const existingValue = JSON.stringify(existing.value);
          if (existingValue === newValue) continue;

          const result = resolveContradiction(
            { id: existing.id, sourceSystem: existing.sourceSystem, confidenceScore: existing.confidenceScore, validFrom: existing.validFrom, value: existing.value },
            { id: statement.id, sourceSystem: statement.sourceSystem, confidenceScore: statement.confidenceScore, validFrom: statement.validFrom, value: statement.value },
            allForConsensus
          );

          await storage.createContradictionLog({
            statementAId: existing.id,
            statementBId: statement.id,
            propertyName: input.propertyName,
            entityId: input.entityId,
            resolutionStatus: "auto_resolved",
            resolutionStrategy: result.strategy,
            winnerStatementId: result.winnerId,
            domainModule: input.domainModule ?? null,
            resolvedBy: "system",
            resolvedAt: new Date(),
          });

          const loserId = result.loserId;
          const winnerId = result.winnerId;
          await storage.updateStatement(loserId, {
            status: "superseded",
            supersededById: winnerId,
            supersededAt: new Date(),
            validTo: new Date(),
          } as any);
        }
      }

      res.status(201).json(statement);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  // ==================== Contradiction Logs (Phase 0 §0.4.4) ====================
  app.get("/api/contradiction-logs", async (req, res) => {
    const entityId = typeof req.query.entityId === "string" ? req.query.entityId : undefined;
    const rows = await storage.listContradictionLogs(entityId);
    res.json(rows);
  });

  app.post("/api/contradiction-logs", async (req, res) => {
    try {
      const input = insertContradictionLogSchema.parse(req.body);
      const log = await storage.createContradictionLog(input);
      res.status(201).json(log);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  // ==================== State Transition Rules (Phase 0 §0.5.5) ====================
  app.get("/api/state-transition-rules", async (req, res) => {
    const domainModule = typeof req.query.domainModule === "string" ? req.query.domainModule : undefined;
    const rows = await storage.listStateTransitionRules(domainModule);
    res.json(rows);
  });

  app.post("/api/state-transition-rules", async (req, res) => {
    try {
      const input = insertStateTransitionRuleSchema.parse(req.body);
      const rule = await storage.createStateTransitionRule(input);
      res.status(201).json(rule);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  // ==================== State Logs (Event Calculus fluent tracking) ====================
  app.get("/api/state-logs", async (req, res) => {
    const entityId = typeof req.query.entityId === "string" ? req.query.entityId : "";
    if (!entityId) return res.status(400).json({ message: "entityId required" });
    const rows = await storage.listStateLogs(entityId);
    res.json(rows);
  });

  app.get("/api/state-logs/current", async (req, res) => {
    const entityId = typeof req.query.entityId === "string" ? req.query.entityId : "";
    if (!entityId) return res.status(400).json({ message: "entityId required" });
    const current = await storage.getCurrentFluent(entityId);
    res.json(current ?? null);
  });

  app.post("/api/state-logs", async (req, res) => {
    try {
      const input = insertStateLogSchema.parse(req.body);
      const log = await storage.createStateLog(input);
      res.status(201).json(log);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  // ==================== Decay Profiles (Phase 0 §0.5.4) ====================
  app.get("/api/decay-profiles", async (_req, res) => {
    const rows = await storage.listDecayProfiles();
    res.json(rows);
  });

  app.post("/api/decay-profiles", async (req, res) => {
    try {
      const input = insertDecayProfileSchema.parse(req.body);
      const profile = await storage.createDecayProfile(input);
      res.status(201).json(profile);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  // ==================== Phase 0 Reference Data ====================
  app.get("/api/phase0/constraints", async (_req, res) => {
    res.json({
      constraints: PHASE0_CONSTRAINTS,
      totalConstraints: Object.values(PHASE0_CONSTRAINTS).flat().length,
      perspectives: Object.keys(PHASE0_CONSTRAINTS).length,
    });
  });

  app.get("/api/phase0/cascading-invalidation", async (_req, res) => {
    res.json(CASCADING_INVALIDATION_CHAINS);
  });

  app.get("/api/phase0/source-priority", async (_req, res) => {
    res.json(SOURCE_SYSTEM_PRIORITY);
  });

  app.get("/api/phase0/temporal", async (_req, res) => {
    const { PRESET_DECAY_PROFILES, TEMPORAL_QUERY_PATTERNS } = await import("./temporal");
    res.json({
      decayProfiles: PRESET_DECAY_PROFILES,
      queryPatterns: TEMPORAL_QUERY_PATTERNS,
      allenRelations: [
        "before", "after", "meets", "metBy", "overlaps", "overlappedBy",
        "starts", "startedBy", "during", "contains", "finishes", "finishedBy", "equals"
      ],
    });
  });

  app.post("/api/phase0/compute-decay", async (req, res) => {
    try {
      const { ageDays, profile, customParams } = req.body;
      const { computeDecayWeight, PRESET_DECAY_PROFILES } = await import("./temporal");
      const params = customParams ?? PRESET_DECAY_PROFILES[profile];
      if (!params) return res.status(400).json({ message: "Unknown profile" });
      const weight = computeDecayWeight(ageDays, params);
      res.json({ ageDays, profile, weight });
    } catch (err) {
      throw err;
    }
  });

  app.post("/api/phase0/compute-allen", async (req, res) => {
    try {
      const { intervalA, intervalB } = req.body;
      const { computeAllenRelation } = await import("./temporal");
      const relation = computeAllenRelation(
        { start: new Date(intervalA.start), end: intervalA.end ? new Date(intervalA.end) : null },
        { start: new Date(intervalB.start), end: intervalB.end ? new Date(intervalB.end) : null }
      );
      res.json({ relation });
    } catch (err) {
      throw err;
    }
  });

  // ==================== RSS News Feed ====================
  app.get(api.rss.list.path, async (req, res) => {
    const status = (req.query.status as string) || undefined;
    const topic = (req.query.topic as string) || undefined;
    const workspaceId = await getActiveWorkspaceId(req);
    const articles = await storage.listRssArticles({ status, topic, workspaceId });
    res.json(articles);
  });

  app.get(api.rss.status.path, async (_req, res) => {
    const feedStatus = await getFeedStatus();
    res.json({
      ...feedStatus,
      lastFetch: feedStatus.lastFetch ? feedStatus.lastFetch.toISOString() : null,
    });
  });

  app.post(api.rss.fetch.path, async (_req, res) => {
    try {
      const fetchResults = await fetchAllFeeds();
      res.json({ fetchResults });
    } catch (err: any) {
      res.status(500).json({ message: err?.message || "RSS fetch failed" });
    }
  });

  app.post(api.rss.embed.path, async (_req, res) => {
    try {
      const result = await embedNewArticles();
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ message: err?.message || "Embed failed" });
    }
  });

  app.post(api.rss.fetchAndEmbed.path, async (_req, res) => {
    try {
      const result = await fetchAndEmbed();
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ message: err?.message || "Fetch and embed failed" });
    }
  });

  app.get(api.rss.feeds.path, async (req, res) => {
    const workspaceId = await getActiveWorkspaceId(req);
    const feeds = await storage.listRssFeeds(workspaceId);
    res.json(feeds);
  });

  app.post(api.rss.feeds.path, async (req, res) => {
    try {
      const workspaceId = await getActiveWorkspaceId(req);
      const feed = await storage.createRssFeed({ ...req.body, workspaceId });
      res.json(feed);
    } catch (err: any) {
      res.status(400).json({ message: err?.message || "Failed to create feed" });
    }
  });

  app.patch("/api/rss/feeds/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const feed = await storage.updateRssFeed(id, req.body);
      res.json(feed);
    } catch (err: any) {
      res.status(400).json({ message: err?.message || "Failed to update feed" });
    }
  });

  app.delete("/api/rss/feeds/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteRssFeed(id);
      res.json({ ok: true });
    } catch (err: any) {
      res.status(400).json({ message: err?.message || "Failed to delete feed" });
    }
  });

  seedDefaultFeeds().catch(err => console.error("[RSS] Failed to seed default feeds:", err?.message));
  startPeriodicFetch(60);
  seedTableRegistry().then(() => refreshTableWhitelist()).catch(err => console.error("[WEBHOOK] Failed to seed table registry:", err?.message));

  // ==================== CRM: Activities ====================
  app.get("/api/activities", async (req, res) => {
    const contactId = req.query.contactId ? Number(req.query.contactId) : undefined;
    const accountId = req.query.accountId ? Number(req.query.accountId) : undefined;
    const dealId = req.query.dealId ? Number(req.query.dealId) : undefined;
    const workspaceId = await getActiveWorkspaceId(req);
    const rows = await storage.listActivities({ contactId, accountId, dealId, workspaceId });
    res.json(rows);
  });

  app.get("/api/activities/:id", async (req, res) => {
    const id = Number(req.params.id);
    const row = await storage.getActivity(id);
    if (!row) return res.status(404).json({ message: "Activity not found" });
    res.json(row);
  });

  app.post("/api/activities", async (req, res) => {
    try {
      const input = insertActivitySchema.parse(req.body);
      const workspaceId = await getActiveWorkspaceId(req);
      const activity = await storage.createActivity({ ...input, workspaceId });
      res.status(201).json(activity);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  app.patch("/api/activities/:id", async (req, res) => {
    const id = Number(req.params.id);
    const existing = await storage.getActivity(id);
    if (!existing) return res.status(404).json({ message: "Activity not found" });
    const updated = await storage.updateActivity(id, req.body);
    res.json(updated);
  });

  app.delete("/api/activities/:id", async (req, res) => {
    const id = Number(req.params.id);
    await storage.deleteActivity(id);
    res.status(204).send();
  });

  // ==================== CRM: Consent Records ====================
  app.get("/api/consent-records", async (req, res) => {
    const contactId = req.query.contactId ? Number(req.query.contactId) : undefined;
    const rows = await storage.listConsentRecords(contactId);
    res.json(rows);
  });

  app.post("/api/consent-records", async (req, res) => {
    try {
      const input = insertConsentRecordSchema.parse(req.body);
      const record = await storage.createConsentRecord(input);
      res.status(201).json(record);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  // ==================== CRM: Segments ====================
  app.get("/api/segments", async (req, res) => {
    const workspaceId = await getActiveWorkspaceId(req);
    const rows = await storage.listSegments(workspaceId);
    res.json(rows);
  });

  app.get("/api/segments/:id", async (req, res) => {
    const id = Number(req.params.id);
    const row = await storage.getSegment(id);
    if (!row) return res.status(404).json({ message: "Segment not found" });
    res.json(row);
  });

  app.post("/api/segments", async (req, res) => {
    try {
      const input = insertSegmentSchema.parse(req.body);
      const workspaceId = await getActiveWorkspaceId(req);
      const segment = await storage.createSegment({ ...input, workspaceId });
      res.status(201).json(segment);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  app.patch("/api/segments/:id", async (req, res) => {
    const id = Number(req.params.id);
    const existing = await storage.getSegment(id);
    if (!existing) return res.status(404).json({ message: "Segment not found" });
    const updated = await storage.updateSegment(id, req.body);
    res.json(updated);
  });

  app.delete("/api/segments/:id", async (req, res) => {
    const id = Number(req.params.id);
    await storage.deleteSegment(id);
    res.status(204).send();
  });

  // ==================== CRM: Personas ====================
  app.get("/api/personas", async (_req, res) => {
    const rows = await storage.listPersonas();
    res.json(rows);
  });

  app.get("/api/personas/:id", async (req, res) => {
    const id = Number(req.params.id);
    const row = await storage.getPersona(id);
    if (!row) return res.status(404).json({ message: "Persona not found" });
    res.json(row);
  });

  app.post("/api/personas", async (req, res) => {
    try {
      const input = insertPersonaSchema.parse(req.body);
      const persona = await storage.createPersona(input);
      res.status(201).json(persona);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  app.patch("/api/personas/:id", async (req, res) => {
    const id = Number(req.params.id);
    const existing = await storage.getPersona(id);
    if (!existing) return res.status(404).json({ message: "Persona not found" });
    const updated = await storage.updatePersona(id, req.body);
    res.json(updated);
  });

  app.delete("/api/personas/:id", async (req, res) => {
    const id = Number(req.params.id);
    await storage.deletePersona(id);
    res.status(204).send();
  });

  // ==================== CRM: Pipelines ====================
  app.get("/api/pipelines", async (req, res) => {
    const workspaceId = await getActiveWorkspaceId(req);
    const rows = await storage.listPipelines(workspaceId);
    res.json(rows);
  });

  app.get("/api/pipelines/:id", async (req, res) => {
    const id = Number(req.params.id);
    const row = await storage.getPipeline(id);
    if (!row) return res.status(404).json({ message: "Pipeline not found" });
    res.json(row);
  });

  app.post("/api/pipelines", async (req, res) => {
    try {
      const input = insertPipelineSchema.parse(req.body);
      const workspaceId = await getActiveWorkspaceId(req);
      const pipeline = await storage.createPipeline({ ...input, workspaceId });
      res.status(201).json(pipeline);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  app.patch("/api/pipelines/:id", async (req, res) => {
    const id = Number(req.params.id);
    const existing = await storage.getPipeline(id);
    if (!existing) return res.status(404).json({ message: "Pipeline not found" });
    const updated = await storage.updatePipeline(id, req.body);
    res.json(updated);
  });

  app.delete("/api/pipelines/:id", async (req, res) => {
    const id = Number(req.params.id);
    await storage.deletePipeline(id);
    res.status(204).send();
  });

  // ==================== CRM: Territories ====================
  app.get("/api/territories", async (_req, res) => {
    const rows = await storage.listTerritories();
    res.json(rows);
  });

  app.get("/api/territories/:id", async (req, res) => {
    const id = Number(req.params.id);
    const row = await storage.getTerritory(id);
    if (!row) return res.status(404).json({ message: "Territory not found" });
    res.json(row);
  });

  app.post("/api/territories", async (req, res) => {
    try {
      const input = insertTerritorySchema.parse(req.body);
      const territory = await storage.createTerritory(input);
      res.status(201).json(territory);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  app.patch("/api/territories/:id", async (req, res) => {
    const id = Number(req.params.id);
    const existing = await storage.getTerritory(id);
    if (!existing) return res.status(404).json({ message: "Territory not found" });
    const updated = await storage.updateTerritory(id, req.body);
    res.json(updated);
  });

  app.delete("/api/territories/:id", async (req, res) => {
    const id = Number(req.params.id);
    await storage.deleteTerritory(id);
    res.status(204).send();
  });

  // ==================== CRM: Content Assets ====================
  app.get("/api/content-assets", async (_req, res) => {
    const rows = await storage.listContentAssets();
    res.json(rows);
  });

  app.get("/api/content-assets/:id", async (req, res) => {
    const id = Number(req.params.id);
    const row = await storage.getContentAsset(id);
    if (!row) return res.status(404).json({ message: "Content asset not found" });
    res.json(row);
  });

  app.post("/api/content-assets", async (req, res) => {
    try {
      const input = insertContentAssetSchema.parse(req.body);
      const asset = await storage.createContentAsset(input);
      res.status(201).json(asset);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  app.patch("/api/content-assets/:id", async (req, res) => {
    const id = Number(req.params.id);
    const existing = await storage.getContentAsset(id);
    if (!existing) return res.status(404).json({ message: "Content asset not found" });
    const updated = await storage.updateContentAsset(id, req.body);
    res.json(updated);
  });

  app.delete("/api/content-assets/:id", async (req, res) => {
    const id = Number(req.params.id);
    await storage.deleteContentAsset(id);
    res.status(204).send();
  });

  // ==================== CRM: Contracts ====================
  app.get("/api/contracts", async (req, res) => {
    const dealId = req.query.dealId ? Number(req.query.dealId) : undefined;
    const rows = await storage.listContracts(dealId);
    res.json(rows);
  });

  app.get("/api/contracts/:id", async (req, res) => {
    const id = Number(req.params.id);
    const row = await storage.getContract(id);
    if (!row) return res.status(404).json({ message: "Contract not found" });
    res.json(row);
  });

  app.post("/api/contracts", async (req, res) => {
    try {
      const input = insertContractSchema.parse(req.body);
      const contract = await storage.createContract(input);
      res.status(201).json(contract);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  app.patch("/api/contracts/:id", async (req, res) => {
    const id = Number(req.params.id);
    const existing = await storage.getContract(id);
    if (!existing) return res.status(404).json({ message: "Contract not found" });
    const updated = await storage.updateContract(id, req.body);
    res.json(updated);
  });

  app.delete("/api/contracts/:id", async (req, res) => {
    const id = Number(req.params.id);
    await storage.deleteContract(id);
    res.status(204).send();
  });

  // ==================== CRM: Support Tickets ====================
  app.get("/api/support-tickets", async (req, res) => {
    const accountId = req.query.accountId ? Number(req.query.accountId) : undefined;
    const status = typeof req.query.status === "string" ? req.query.status : undefined;
    const workspaceId = await getActiveWorkspaceId(req);
    const rows = await storage.listSupportTickets({ accountId, status, workspaceId });
    res.json(rows);
  });

  app.get("/api/support-tickets/:id", async (req, res) => {
    const id = Number(req.params.id);
    const row = await storage.getSupportTicket(id);
    if (!row) return res.status(404).json({ message: "Support ticket not found" });
    res.json(row);
  });

  app.post("/api/support-tickets", async (req, res) => {
    try {
      const input = insertSupportTicketSchema.parse(req.body);
      const workspaceId = await getActiveWorkspaceId(req);
      const ticket = await storage.createSupportTicket({ ...input, workspaceId });
      res.status(201).json(ticket);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  app.patch("/api/support-tickets/:id", async (req, res) => {
    const id = Number(req.params.id);
    const existing = await storage.getSupportTicket(id);
    if (!existing) return res.status(404).json({ message: "Support ticket not found" });
    const updated = await storage.updateSupportTicket(id, req.body);
    res.json(updated);
  });

  app.delete("/api/support-tickets/:id", async (req, res) => {
    const id = Number(req.params.id);
    await storage.deleteSupportTicket(id);
    res.status(204).send();
  });

  // ==================== CRM: Renewals ====================
  app.get("/api/renewals", async (req, res) => {
    const accountId = req.query.accountId ? Number(req.query.accountId) : undefined;
    const rows = await storage.listRenewals(accountId);
    res.json(rows);
  });

  app.get("/api/renewals/:id", async (req, res) => {
    const id = Number(req.params.id);
    const row = await storage.getRenewal(id);
    if (!row) return res.status(404).json({ message: "Renewal not found" });
    res.json(row);
  });

  app.post("/api/renewals", async (req, res) => {
    try {
      const input = insertRenewalSchema.parse(req.body);
      const renewal = await storage.createRenewal(input);
      res.status(201).json(renewal);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  app.patch("/api/renewals/:id", async (req, res) => {
    const id = Number(req.params.id);
    const existing = await storage.getRenewal(id);
    if (!existing) return res.status(404).json({ message: "Renewal not found" });
    const updated = await storage.updateRenewal(id, req.body);
    res.json(updated);
  });

  app.delete("/api/renewals/:id", async (req, res) => {
    const id = Number(req.params.id);
    await storage.deleteRenewal(id);
    res.status(204).send();
  });

  // ==================== CRM: Customer Health ====================
  app.get("/api/customer-health", async (req, res) => {
    const accountId = req.query.accountId ? Number(req.query.accountId) : undefined;
    const rows = await storage.listCustomerHealth(accountId);
    res.json(rows);
  });

  app.post("/api/customer-health", async (req, res) => {
    try {
      const input = insertCustomerHealthSchema.parse(req.body);
      const health = await storage.createCustomerHealth(input);
      res.status(201).json(health);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  // ==================== CRM: Attribution Touches ====================
  app.get("/api/attribution-touches", async (req, res) => {
    const { db: dbConn } = await import("./db");
    const { attributionTouches } = await import("@shared/schema");
    const { eq: eqOp, desc: descOp } = await import("drizzle-orm");
    const contactId = req.query.contactId ? Number(req.query.contactId) : undefined;
    const dealId = req.query.dealId ? Number(req.query.dealId) : undefined;
    if (contactId) {
      const rows = await dbConn.select().from(attributionTouches).where(eqOp(attributionTouches.contactId, contactId));
      return res.json(rows);
    }
    if (dealId) {
      const rows = await dbConn.select().from(attributionTouches).where(eqOp(attributionTouches.dealId, dealId));
      return res.json(rows);
    }
    const rows = await dbConn.select().from(attributionTouches);
    res.json(rows);
  });

  app.post("/api/attribution-touches", async (req, res) => {
    try {
      const input = insertAttributionTouchSchema.parse(req.body);
      const { db: dbConn } = await import("./db");
      const { attributionTouches } = await import("@shared/schema");
      const [row] = await dbConn.insert(attributionTouches).values(input).returning();
      res.status(201).json(row);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  // ==================== CRM: Pricing Models ====================
  app.get("/api/pricing-models", async (req, res) => {
    const productId = req.query.productId ? Number(req.query.productId) : undefined;
    const rows = await storage.listPricingModels(productId);
    res.json(rows);
  });

  app.get("/api/pricing-models/:id", async (req, res) => {
    const id = Number(req.params.id);
    const row = await storage.getPricingModel(id);
    if (!row) return res.status(404).json({ message: "Pricing model not found" });
    res.json(row);
  });

  app.post("/api/pricing-models", async (req, res) => {
    try {
      const input = insertPricingModelSchema.parse(req.body);
      const model = await storage.createPricingModel(input);
      res.status(201).json(model);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  app.patch("/api/pricing-models/:id", async (req, res) => {
    const id = Number(req.params.id);
    const existing = await storage.getPricingModel(id);
    if (!existing) return res.status(404).json({ message: "Pricing model not found" });
    const updated = await storage.updatePricingModel(id, req.body);
    res.json(updated);
  });

  app.delete("/api/pricing-models/:id", async (req, res) => {
    const id = Number(req.params.id);
    await storage.deletePricingModel(id);
    res.status(204).send();
  });

  // ==================== CRM: Agent Workflows ====================
  app.get("/api/agent-workflows", async (_req, res) => {
    const rows = await storage.listAgentWorkflows();
    res.json(rows);
  });

  app.get("/api/agent-workflows/:id", async (req, res) => {
    const id = Number(req.params.id);
    const row = await storage.getAgentWorkflow(id);
    if (!row) return res.status(404).json({ message: "Agent workflow not found" });
    res.json(row);
  });

  app.post("/api/agent-workflows", async (req, res) => {
    try {
      const input = insertAgentWorkflowSchema.parse(req.body);
      const workflow = await storage.createAgentWorkflow(input);
      res.status(201).json(workflow);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  app.patch("/api/agent-workflows/:id", async (req, res) => {
    const id = Number(req.params.id);
    const existing = await storage.getAgentWorkflow(id);
    if (!existing) return res.status(404).json({ message: "Agent workflow not found" });
    const updated = await storage.updateAgentWorkflow(id, req.body);
    res.json(updated);
  });

  app.delete("/api/agent-workflows/:id", async (req, res) => {
    const id = Number(req.params.id);
    await storage.deleteAgentWorkflow(id);
    res.status(204).send();
  });

  // ==================== CRM: Impact Metrics ====================
  app.get("/api/impact-metrics", async (req, res) => {
    const accountId = req.query.accountId ? Number(req.query.accountId) : undefined;
    const dealId = req.query.dealId ? Number(req.query.dealId) : undefined;
    const rows = await storage.listImpactMetrics({ accountId, dealId });
    res.json(rows);
  });

  app.get("/api/impact-metrics/:id", async (req, res) => {
    const id = Number(req.params.id);
    const row = await storage.getImpactMetric(id);
    if (!row) return res.status(404).json({ message: "Impact metric not found" });
    res.json(row);
  });

  app.post("/api/impact-metrics", async (req, res) => {
    try {
      const input = insertImpactMetricSchema.parse(req.body);
      const metric = await storage.createImpactMetric(input);
      res.status(201).json(metric);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  app.patch("/api/impact-metrics/:id", async (req, res) => {
    const id = Number(req.params.id);
    const existing = await storage.getImpactMetric(id);
    if (!existing) return res.status(404).json({ message: "Impact metric not found" });
    const updated = await storage.updateImpactMetric(id, req.body);
    res.json(updated);
  });

  app.delete("/api/impact-metrics/:id", async (req, res) => {
    const id = Number(req.params.id);
    await storage.deleteImpactMetric(id);
    res.status(204).send();
  });

  // ==================== CRM: Playbook Stages ====================
  app.get("/api/playbook-stages", async (req, res) => {
    const pipelineId = req.query.pipelineId ? Number(req.query.pipelineId) : undefined;
    const rows = await storage.listPlaybookStages(pipelineId);
    res.json(rows);
  });

  app.get("/api/playbook-stages/:id", async (req, res) => {
    const id = Number(req.params.id);
    const row = await storage.getPlaybookStage(id);
    if (!row) return res.status(404).json({ message: "Playbook stage not found" });
    res.json(row);
  });

  app.post("/api/playbook-stages", async (req, res) => {
    try {
      const input = insertPlaybookStageSchema.parse(req.body);
      const stage = await storage.createPlaybookStage(input);
      res.status(201).json(stage);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });

  app.patch("/api/playbook-stages/:id", async (req, res) => {
    const id = Number(req.params.id);
    const existing = await storage.getPlaybookStage(id);
    if (!existing) return res.status(404).json({ message: "Playbook stage not found" });
    const updated = await storage.updatePlaybookStage(id, req.body);
    res.json(updated);
  });

  app.delete("/api/playbook-stages/:id", async (req, res) => {
    const id = Number(req.params.id);
    await storage.deletePlaybookStage(id);
    res.status(204).send();
  });

  // ==================== System Reference Data (Read-only) ====================
  app.get("/api/sys/brands", async (_req, res) => {
    const rows = await storage.listSysBrands();
    res.json(rows);
  });

  app.get("/api/sys/channels", async (_req, res) => {
    const rows = await storage.listSysChannels();
    res.json(rows);
  });

  app.get("/api/sys/lifecycle-stages", async (_req, res) => {
    const rows = await storage.listSysLifecycleStages();
    res.json(rows);
  });

  app.get("/api/sys/deal-stages", async (_req, res) => {
    const rows = await storage.listSysDealStages();
    res.json(rows);
  });

  app.get("/api/sys/event-types", async (_req, res) => {
    const rows = await storage.listSysEventTypes();
    res.json(rows);
  });

  app.get("/api/sys/products", async (_req, res) => {
    const rows = await storage.listSysProducts();
    res.json(rows);
  });

  app.get("/api/sys/compliance-jurisdictions", async (_req, res) => {
    const rows = await storage.listSysComplianceJurisdictions();
    res.json(rows);
  });

  app.get("/api/sys/source-systems", async (_req, res) => {
    const rows = await storage.listSysSourceSystems();
    res.json(rows);
  });

  // ==================== Quotes ====================
  app.get("/api/quotes", async (req, res) => {
    const dealId = req.query.dealId ? Number(req.query.dealId) : undefined;
    res.json(await storage.listQuotes(dealId));
  });
  app.get("/api/quotes/:id", async (req, res) => {
    const row = await storage.getQuote(Number(req.params.id));
    if (!row) return res.status(404).json({ message: "Quote not found" });
    res.json(row);
  });
  app.post("/api/quotes", async (req, res) => {
    try {
      const input = insertQuoteSchema.parse(req.body);
      const iri = stableIri("Quote", input.title + Date.now());
      const quote = await storage.createQuote({ ...input, graphNodeIri: iri });
      try {
        await storage.createNode({ iri, label: input.title, type: "Quote", description: `Quote - ${input.status || "draft"}`, domainModule: "pw-crm", data: { quoteId: quote.id } });
        if (input.dealId) {
          const deal = await storage.getDeal(input.dealId);
          if (deal?.graphNodeIri) await storage.createEdge({ fromNodeIri: deal.graphNodeIri, predicate: "hasQuote", toNodeIri: iri, confidence: 100, evidence: "CRM linkage" });
        }
        if (input.contactId) {
          const contact = await storage.getContact(input.contactId);
          if (contact?.graphNodeIri) await storage.createEdge({ fromNodeIri: iri, predicate: "quotedToContact", toNodeIri: contact.graphNodeIri, confidence: 100, evidence: "CRM linkage" });
        }
      } catch {}
      res.status(201).json(quote);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });
  app.patch("/api/quotes/:id", async (req, res) => {
    const existing = await storage.getQuote(Number(req.params.id));
    if (!existing) return res.status(404).json({ message: "Quote not found" });
    res.json(await storage.updateQuote(Number(req.params.id), req.body));
  });
  app.delete("/api/quotes/:id", async (req, res) => {
    await storage.deleteQuote(Number(req.params.id));
    res.status(204).send();
  });

  // ==================== Quote Line Items ====================
  app.get("/api/quotes/:quoteId/line-items", async (req, res) => {
    res.json(await storage.listQuoteLineItems(Number(req.params.quoteId)));
  });
  app.post("/api/quotes/:quoteId/line-items", async (req, res) => {
    try {
      const input = insertQuoteLineItemSchema.parse({ ...req.body, quoteId: Number(req.params.quoteId) });
      const item = await storage.createQuoteLineItem(input);
      const allItems = await storage.listQuoteLineItems(Number(req.params.quoteId));
      const total = allItems.reduce((s, i) => s + (i.lineTotal || 0), 0);
      await storage.updateQuote(Number(req.params.quoteId), { totalAmount: total });
      res.status(201).json(item);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });
  app.delete("/api/quote-line-items/:id", async (req, res) => {
    await storage.deleteQuoteLineItem(Number(req.params.id));
    res.status(204).send();
  });

  // ==================== Pipeline Stage Automations ====================
  app.get("/api/pipeline-stage-automations", async (req, res) => {
    const pipelineId = req.query.pipelineId ? Number(req.query.pipelineId) : undefined;
    res.json(await storage.listPipelineStageAutomations(pipelineId));
  });
  app.post("/api/pipeline-stage-automations", async (req, res) => {
    try {
      const input = insertPipelineStageAutomationSchema.parse(req.body);
      res.status(201).json(await storage.createPipelineStageAutomation(input));
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });
  app.patch("/api/pipeline-stage-automations/:id", async (req, res) => {
    res.json(await storage.updatePipelineStageAutomation(Number(req.params.id), req.body));
  });
  app.delete("/api/pipeline-stage-automations/:id", async (req, res) => {
    await storage.deletePipelineStageAutomation(Number(req.params.id));
    res.status(204).send();
  });

  // ==================== Agent Actions & Triggers (for Workflows) ====================
  app.get("/api/agent-actions", async (req, res) => {
    const workflowId = req.query.workflowId ? Number(req.query.workflowId) : undefined;
    res.json(await storage.listAgentActions(workflowId));
  });
  app.post("/api/agent-actions", async (req, res) => {
    res.status(201).json(await storage.createAgentAction(req.body));
  });
  app.delete("/api/agent-actions/:id", async (req, res) => {
    await storage.deleteAgentAction(Number(req.params.id));
    res.status(204).send();
  });
  app.get("/api/agent-triggers", async (req, res) => {
    const workflowId = req.query.workflowId ? Number(req.query.workflowId) : undefined;
    res.json(await storage.listAgentTriggers(workflowId));
  });
  app.post("/api/agent-triggers", async (req, res) => {
    res.status(201).json(await storage.createAgentTrigger(req.body));
  });
  app.delete("/api/agent-triggers/:id", async (req, res) => {
    await storage.deleteAgentTrigger(Number(req.params.id));
    res.status(204).send();
  });

  // ==================== Campaign Steps & Recipients (for Sequences) ====================
  app.get("/api/campaigns/:campaignId/steps", async (req, res) => {
    res.json(await storage.listCampaignSteps(Number(req.params.campaignId)));
  });
  app.post("/api/campaigns/:campaignId/steps", async (req, res) => {
    try {
      const input = insertCampaignStepSchema.parse({ ...req.body, campaignId: Number(req.params.campaignId) });
      res.status(201).json(await storage.createCampaignStep(input));
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });
  app.delete("/api/campaign-steps/:id", async (req, res) => {
    await storage.deleteCampaignStep(Number(req.params.id));
    res.status(204).send();
  });
  app.get("/api/campaigns/:campaignId/recipients", async (req, res) => {
    res.json(await storage.listCampaignRecipients(Number(req.params.campaignId)));
  });
  app.post("/api/campaigns/:campaignId/recipients", async (req, res) => {
    try {
      const input = insertCampaignRecipientSchema.parse({ ...req.body, campaignId: Number(req.params.campaignId) });
      res.status(201).json(await storage.createCampaignRecipient(input));
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorTo400(err));
      throw err;
    }
  });
  app.patch("/api/campaign-recipients/:id", async (req, res) => {
    res.json(await storage.updateCampaignRecipient(Number(req.params.id), req.body));
  });

  // ==================== Qualification Slabs (for Lead Scoring) ====================
  app.get("/api/qualification-slabs", async (_req, res) => {
    res.json(await storage.listQualificationSlabs());
  });
  app.post("/api/qualification-slabs", async (req, res) => {
    res.status(201).json(await storage.createQualificationSlab(req.body));
  });
  app.patch("/api/qualification-slabs/:id", async (req, res) => {
    res.json(await storage.updateQualificationSlab(Number(req.params.id), req.body));
  });
  app.delete("/api/qualification-slabs/:id", async (req, res) => {
    await storage.deleteQualificationSlab(Number(req.params.id));
    res.status(204).send();
  });

  // ==================== Contact Merge ====================
  app.post("/api/contacts/merge", async (req, res) => {
    try {
      const { survivorId, mergedId, fieldOverrides } = req.body;
      if (!survivorId || !mergedId) return res.status(400).json({ message: "survivorId and mergedId required" });
      const survivor = await storage.getContact(survivorId);
      const merged = await storage.getContact(mergedId);
      if (!survivor || !merged) return res.status(404).json({ message: "Contact not found" });
      const overrides = fieldOverrides || {};
      await storage.updateContact(survivorId, overrides);
      const mergedActivities = await storage.listActivities({ contactId: mergedId });
      for (const act of mergedActivities) await storage.updateActivity(act.id, { contactId: survivorId });
      const mergedDeals = await storage.listDeals();
      for (const deal of mergedDeals) {
        if (deal.contactId === mergedId) await storage.updateDeal(deal.id, { contactId: survivorId });
      }
      if (merged.graphNodeIri && survivor.graphNodeIri) {
        const edges = await storage.listEdges({ from: merged.graphNodeIri });
        const edgesTo = await storage.listEdges({ to: merged.graphNodeIri });
        for (const e of edges) {
          try { await storage.createEdge({ fromNodeIri: survivor.graphNodeIri!, predicate: e.predicate, toNodeIri: e.toNodeIri, confidence: e.confidence, evidence: "Merged" }); } catch {}
          await storage.deleteEdge(e.id);
        }
        for (const e of edgesTo) {
          try { await storage.createEdge({ fromNodeIri: e.fromNodeIri, predicate: e.predicate, toNodeIri: survivor.graphNodeIri!, confidence: e.confidence, evidence: "Merged" }); } catch {}
          await storage.deleteEdge(e.id);
        }
        try { await storage.createEdge({ fromNodeIri: merged.graphNodeIri, predicate: "mergedInto", toNodeIri: survivor.graphNodeIri!, confidence: 100, evidence: "Contact merge" }); } catch {}
      }
      await storage.deleteContact(mergedId);
      const updated = await storage.getContact(survivorId);
      res.json(updated);
    } catch (err: any) {
      res.status(500).json({ message: err?.message || "Merge failed" });
    }
  });

  // ==================== Company Merge ====================
  app.post("/api/companies/merge", async (req, res) => {
    try {
      const { survivorId, mergedId, fieldOverrides } = req.body;
      if (!survivorId || !mergedId) return res.status(400).json({ message: "survivorId and mergedId required" });
      const survivor = await storage.getCompany(survivorId);
      const merged = await storage.getCompany(mergedId);
      if (!survivor || !merged) return res.status(404).json({ message: "Company not found" });
      const overrides = fieldOverrides || {};
      await storage.updateCompany(survivorId, overrides);
      const allContacts = await storage.listContacts(mergedId);
      for (const c of allContacts) await storage.updateContact(c.id, { companyId: survivorId });
      const allDeals = await storage.listDeals(mergedId);
      for (const d of allDeals) await storage.updateDeal(d.id, { companyId: survivorId });
      if (merged.graphNodeIri && survivor.graphNodeIri) {
        const edges = await storage.listEdges({ from: merged.graphNodeIri });
        const edgesTo = await storage.listEdges({ to: merged.graphNodeIri });
        for (const e of edges) {
          try { await storage.createEdge({ fromNodeIri: survivor.graphNodeIri!, predicate: e.predicate, toNodeIri: e.toNodeIri, confidence: e.confidence, evidence: "Merged" }); } catch {}
          await storage.deleteEdge(e.id);
        }
        for (const e of edgesTo) {
          try { await storage.createEdge({ fromNodeIri: e.fromNodeIri, predicate: e.predicate, toNodeIri: survivor.graphNodeIri!, confidence: e.confidence, evidence: "Merged" }); } catch {}
          await storage.deleteEdge(e.id);
        }
        try { await storage.createEdge({ fromNodeIri: merged.graphNodeIri, predicate: "mergedInto", toNodeIri: survivor.graphNodeIri!, confidence: 100, evidence: "Company merge" }); } catch {}
      }
      await storage.deleteCompany(mergedId);
      const updated = await storage.getCompany(survivorId);
      res.json(updated);
    } catch (err: any) {
      res.status(500).json({ message: err?.message || "Merge failed" });
    }
  });

  // ==================== Contact Association Management ====================
  app.post("/api/contacts/:id/associate-company", async (req, res) => {
    const contact = await storage.getContact(Number(req.params.id));
    if (!contact) return res.status(404).json({ message: "Contact not found" });
    const { companyId } = req.body;
    const company = await storage.getCompany(companyId);
    if (!company) return res.status(404).json({ message: "Company not found" });
    await storage.updateContact(Number(req.params.id), { companyId });
    if (contact.graphNodeIri && company.graphNodeIri) {
      try { await storage.createEdge({ fromNodeIri: contact.graphNodeIri, predicate: "worksAt", toNodeIri: company.graphNodeIri, confidence: 100, evidence: "CRM association" }); } catch {}
      try { await storage.createEdge({ fromNodeIri: company.graphNodeIri, predicate: "hasContact", toNodeIri: contact.graphNodeIri, confidence: 100, evidence: "CRM association" }); } catch {}
    }
    res.json(await storage.getContact(Number(req.params.id)));
  });

  app.post("/api/contacts/:id/associate-deal", async (req, res) => {
    const contact = await storage.getContact(Number(req.params.id));
    if (!contact) return res.status(404).json({ message: "Contact not found" });
    const { dealId } = req.body;
    const deal = await storage.getDeal(dealId);
    if (!deal) return res.status(404).json({ message: "Deal not found" });
    if (!deal.contactId) await storage.updateDeal(dealId, { contactId: Number(req.params.id) });
    if (contact.graphNodeIri && deal.graphNodeIri) {
      try { await storage.createEdge({ fromNodeIri: contact.graphNodeIri, predicate: "involvedInDeal", toNodeIri: deal.graphNodeIri, confidence: 100, evidence: "CRM association" }); } catch {}
    }
    res.json({ success: true });
  });

  // ==================== Forecasting ====================
  app.get("/api/forecasting", async (_req, res) => {
    const allDeals = await storage.listDeals();
    const dealStages = await storage.listSysDealStages();
    const stageMap: Record<string, { displayName: string; probability: number }> = {};
    for (const ds of dealStages) stageMap[ds.stageCode] = { displayName: ds.displayName || ds.stageCode, probability: ds.defaultProbability || 0 };
    const byStage: Record<string, { count: number; totalValue: number; weightedValue: number }> = {};
    let totalPipeline = 0, totalWeighted = 0, closedWon = 0, closedLost = 0;
    for (const deal of allDeals) {
      const stage = deal.dealStageCode || deal.stage || "discovery";
      const val = parseFloat(deal.value || "0");
      const prob = stageMap[stage]?.probability ?? (deal.probability || 0);
      if (!byStage[stage]) byStage[stage] = { count: 0, totalValue: 0, weightedValue: 0 };
      byStage[stage].count++;
      byStage[stage].totalValue += val;
      byStage[stage].weightedValue += val * (prob / 100);
      if (stage === "closed_won") closedWon += val;
      else if (stage === "closed_lost") closedLost += val;
      else { totalPipeline += val; totalWeighted += val * (prob / 100); }
    }
    res.json({ totalPipeline, totalWeighted, closedWon, closedLost, byStage, stageMap, dealCount: allDeals.length });
  });

  // ==================== Lead Scoring ====================
  app.post("/api/lead-scoring/recalculate", async (_req, res) => {
    const allContacts = await storage.listContacts();
    const eventTypes = await storage.listSysEventTypes();
    const scoreMap: Record<string, number> = {};
    for (const et of eventTypes) scoreMap[et.eventCode] = et.defaultScorePoints || 0;
    let updated = 0;
    for (const contact of allContacts) {
      const events = await storage.listEngagementEvents(contact.id);
      let score = 0;
      for (const ev of events) score += scoreMap[ev.eventType] || 0;
      if (score !== contact.leadScore) {
        await storage.updateContact(contact.id, { leadScore: score });
        updated++;
      }
    }
    res.json({ message: `Recalculated scores for ${updated} contacts`, updated });
  });

  // ==================== Deal Stage History ====================
  app.get("/api/deals/:id/stage-history", async (req, res) => {
    const history = await storage.listDealStageHistory(Number(req.params.id));
    res.json(history);
  });

  // ==================== Deal Association Management ====================
  app.post("/api/deals/:id/associate-contact", async (req, res) => {
    const deal = await storage.getDeal(Number(req.params.id));
    if (!deal) return res.status(404).json({ message: "Deal not found" });
    const { contactId } = req.body;
    const contact = await storage.getContact(contactId);
    if (!contact) return res.status(404).json({ message: "Contact not found" });
    await storage.updateDeal(Number(req.params.id), { contactId });
    if (contact.graphNodeIri && deal.graphNodeIri) {
      try { await storage.createEdge({ fromNodeIri: contact.graphNodeIri, predicate: "involvedInDeal", toNodeIri: deal.graphNodeIri, confidence: 100, evidence: "CRM association" }); } catch {}
    }
    if (contact.lifecycleStage === "lead" || contact.lifecycleStage === "mql") {
      await storage.updateContact(contactId, { lifecycleStage: "sql" });
    }
    res.json(await storage.getDeal(Number(req.params.id)));
  });

  app.post("/api/deals/:id/associate-company", async (req, res) => {
    const deal = await storage.getDeal(Number(req.params.id));
    if (!deal) return res.status(404).json({ message: "Deal not found" });
    const { companyId } = req.body;
    const company = await storage.getCompany(companyId);
    if (!company) return res.status(404).json({ message: "Company not found" });
    await storage.updateDeal(Number(req.params.id), { companyId });
    if (deal.graphNodeIri && company.graphNodeIri) {
      try { await storage.createEdge({ fromNodeIri: deal.graphNodeIri, predicate: "convertsToDeal", toNodeIri: company.graphNodeIri, confidence: 100, evidence: "CRM association" }); } catch {}
    }
    res.json(await storage.getDeal(Number(req.params.id)));
  });

  // ==================== CSV Import/Export ====================
  app.get("/api/companies/export", async (_req, res) => {
    const rows = await storage.listCompanies();
    res.json(rows);
  });

  app.post("/api/companies/import", async (req, res) => {
    const records = req.body.records as any[];
    if (!Array.isArray(records)) return res.status(400).json({ message: "records array required" });
    let created = 0, updated = 0, skipped = 0;
    for (const rec of records) {
      try {
        if (!rec.name) { skipped++; continue; }
        if (rec.domain) {
          const existing = await storage.getCompanyByDomain(rec.domain);
          if (existing) { await storage.updateCompany(existing.id, rec); updated++; continue; }
        }
        const iri = stableIri("Company", rec.name);
        const company = await storage.createCompany({ ...rec, graphNodeIri: iri });
        try { await storage.createNode({ iri, label: rec.name, type: "Company", description: rec.industry || "", domainModule: "pw-core", data: { companyId: company.id } }); } catch {}
        created++;
      } catch { skipped++; }
    }
    res.json({ created, updated, skipped, total: records.length });
  });

  app.get("/api/contacts/export", async (_req, res) => {
    const rows = await storage.listContacts();
    res.json(rows);
  });

  app.post("/api/contacts/import", async (req, res) => {
    const records = req.body.records as any[];
    if (!Array.isArray(records)) return res.status(400).json({ message: "records array required" });
    let created = 0, updated = 0, skipped = 0;
    for (const rec of records) {
      try {
        if (!rec.name) { skipped++; continue; }
        if (rec.email) {
          const existing = await storage.getContactByEmail(rec.email);
          if (existing) { await storage.updateContact(existing.id, rec); updated++; continue; }
        }
        const iri = stableIri("Contact", rec.name + (rec.email || ""));
        let autoCompanyId = rec.companyId;
        if (!autoCompanyId && rec.email) {
          const domain = rec.email.split("@")[1];
          if (domain) {
            const company = await storage.getCompanyByDomain(domain);
            if (company) autoCompanyId = company.id;
          }
        }
        const contact = await storage.createContact({ ...rec, companyId: autoCompanyId, graphNodeIri: iri, lifecycleStage: rec.lifecycleStage || "lead" });
        try { await storage.createNode({ iri, label: rec.name, type: "Contact", description: rec.designation || "", domainModule: "pw-crm", data: { contactId: contact.id } }); } catch {}
        created++;
      } catch { skipped++; }
    }
    res.json({ created, updated, skipped, total: records.length });
  });

  app.get("/api/deals/export", async (_req, res) => {
    const rows = await storage.listDeals();
    res.json(rows);
  });

  app.post("/api/deals/import", async (req, res) => {
    const records = req.body.records as any[];
    if (!Array.isArray(records)) return res.status(400).json({ message: "records array required" });
    let created = 0, skipped = 0;
    for (const rec of records) {
      try {
        if (!rec.title) { skipped++; continue; }
        const iri = stableIri("Deal", rec.title);
        const deal = await storage.createDeal({ ...rec, graphNodeIri: iri });
        try { await storage.createNode({ iri, label: rec.title, type: "Deal", description: rec.stage || "discovery", domainModule: "pw-crm", data: { dealId: deal.id } }); } catch {}
        created++;
      } catch { skipped++; }
    }
    res.json({ created, skipped, total: records.length });
  });

  // ==================== Bulk Operations ====================
  app.patch("/api/contacts/bulk", async (req, res) => {
    const { ids, updates } = req.body;
    if (!Array.isArray(ids)) return res.status(400).json({ message: "ids array required" });
    const count = await storage.bulkUpdateContacts(ids, updates);
    res.json({ updated: count });
  });

  app.patch("/api/companies/bulk", async (req, res) => {
    const { ids, updates } = req.body;
    if (!Array.isArray(ids)) return res.status(400).json({ message: "ids array required" });
    const count = await storage.bulkUpdateCompanies(ids, updates);
    res.json({ updated: count });
  });

  app.patch("/api/deals/bulk", async (req, res) => {
    const { ids, updates } = req.body;
    if (!Array.isArray(ids)) return res.status(400).json({ message: "ids array required" });
    const count = await storage.bulkUpdateDeals(ids, updates);
    res.json({ updated: count });
  });

  app.post("/api/contacts/bulk-delete", async (req, res) => {
    const { ids } = req.body;
    if (!Array.isArray(ids)) return res.status(400).json({ message: "ids array required" });
    const count = await storage.bulkDeleteContacts(ids);
    res.json({ deleted: count });
  });

  app.post("/api/companies/bulk-delete", async (req, res) => {
    const { ids } = req.body;
    if (!Array.isArray(ids)) return res.status(400).json({ message: "ids array required" });
    const count = await storage.bulkDeleteCompanies(ids);
    res.json({ deleted: count });
  });

  app.post("/api/deals/bulk-delete", async (req, res) => {
    const { ids } = req.body;
    if (!Array.isArray(ids)) return res.status(400).json({ message: "ids array required" });
    const count = await storage.bulkDeleteDeals(ids);
    res.json({ deleted: count });
  });

  // ==================== Duplicate Detection ====================
  app.post("/api/contacts/scan-duplicates", async (_req, res) => {
    const allContacts = await storage.listContacts();
    const emailMap: Record<string, number[]> = {};
    for (const c of allContacts) {
      if (c.email) {
        const key = c.email.toLowerCase();
        if (!emailMap[key]) emailMap[key] = [];
        emailMap[key].push(c.id);
      }
    }
    let found = 0;
    for (const [email, ids] of Object.entries(emailMap)) {
      if (ids.length >= 2) {
        for (let i = 0; i < ids.length - 1; i++) {
          try {
            await storage.createDedupCandidate({ entityType: "contact", entityAId: ids[i], entityBId: ids[i + 1], similarityScore: 1.0, matchFields: ["email"], status: "pending" });
            found++;
          } catch {}
        }
      }
    }
    const nameMap: Record<string, number[]> = {};
    for (const c of allContacts) {
      const key = c.name.toLowerCase().trim();
      if (!nameMap[key]) nameMap[key] = [];
      nameMap[key].push(c.id);
    }
    for (const [, ids] of Object.entries(nameMap)) {
      if (ids.length >= 2) {
        for (let i = 0; i < ids.length - 1; i++) {
          try {
            await storage.createDedupCandidate({ entityType: "contact", entityAId: ids[i], entityBId: ids[i + 1], similarityScore: 0.8, matchFields: ["name"], status: "pending" });
            found++;
          } catch {}
        }
      }
    }
    res.json({ scanned: allContacts.length, duplicatesFound: found });
  });

  app.post("/api/companies/scan-duplicates", async (_req, res) => {
    const allCompanies = await storage.listCompanies();
    let found = 0;
    const domainMap: Record<string, number[]> = {};
    for (const c of allCompanies) {
      if (c.domain) {
        const key = c.domain.toLowerCase();
        if (!domainMap[key]) domainMap[key] = [];
        domainMap[key].push(c.id);
      }
    }
    for (const [, ids] of Object.entries(domainMap)) {
      if (ids.length >= 2) {
        for (let i = 0; i < ids.length - 1; i++) {
          try {
            await storage.createDedupCandidate({ entityType: "company", entityAId: ids[i], entityBId: ids[i + 1], similarityScore: 1.0, matchFields: ["domain"], status: "pending" });
            found++;
          } catch {}
        }
      }
    }
    const nameMap: Record<string, number[]> = {};
    for (const c of allCompanies) {
      const key = c.name.toLowerCase().trim();
      if (!nameMap[key]) nameMap[key] = [];
      nameMap[key].push(c.id);
    }
    for (const [, ids] of Object.entries(nameMap)) {
      if (ids.length >= 2) {
        for (let i = 0; i < ids.length - 1; i++) {
          try {
            await storage.createDedupCandidate({ entityType: "company", entityAId: ids[i], entityBId: ids[i + 1], similarityScore: 0.8, matchFields: ["name"], status: "pending" });
            found++;
          } catch {}
        }
      }
    }
    res.json({ scanned: allCompanies.length, duplicatesFound: found });
  });

  app.get("/api/dedup-candidates", async (req, res) => {
    const entityType = req.query.entityType as string | undefined;
    const candidates = await storage.listDedupCandidates(entityType);
    res.json(candidates);
  });

  app.post("/api/dedup-candidates/:id/resolve", async (req, res) => {
    const { resolution } = req.body;
    const updated = await storage.updateDedupCandidate(Number(req.params.id), { status: resolution || "resolved" });
    res.json(updated);
  });

  // ==================== Auto-Association ====================
  app.post("/api/contacts/auto-associate", async (_req, res) => {
    const allContacts = await storage.listContacts();
    let associated = 0;
    for (const contact of allContacts) {
      if (!contact.companyId && contact.email) {
        const domain = contact.email.split("@")[1];
        if (domain) {
          const company = await storage.getCompanyByDomain(domain);
          if (company) {
            await storage.updateContact(contact.id, { companyId: company.id });
            if (contact.graphNodeIri && company.graphNodeIri) {
              try { await storage.createEdge({ fromNodeIri: contact.graphNodeIri, predicate: "worksAt", toNodeIri: company.graphNodeIri, confidence: 100, evidence: "Auto-association by email domain" }); } catch {}
              try { await storage.createEdge({ fromNodeIri: company.graphNodeIri, predicate: "hasContact", toNodeIri: contact.graphNodeIri, confidence: 100, evidence: "Auto-association" }); } catch {}
              try { await storage.createEdge({ fromNodeIri: contact.graphNodeIri, predicate: "autoAssociatedWith", toNodeIri: company.graphNodeIri, confidence: 90, evidence: "Email domain match" }); } catch {}
            }
            associated++;
          }
        }
      }
    }
    res.json({ message: `Auto-associated ${associated} contacts`, associated });
  });

  // ==================== Owner Assignment ====================
  app.post("/api/contacts/:id/assign-owner", async (req, res) => {
    const { ownerId } = req.body;
    const contact = await storage.getContact(Number(req.params.id));
    if (!contact) return res.status(404).json({ message: "Contact not found" });
    const numericId = typeof ownerId === "string" ? parseInt(ownerId, 10) : ownerId;
    const updates: any = {};
    if (!isNaN(numericId)) updates.assignedRepId = numericId;
    const updated = await storage.updateContact(Number(req.params.id), updates);
    if (contact.graphNodeIri) {
      try { await storage.createEdge({ fromNodeIri: contact.graphNodeIri, predicate: "assignedTo", toNodeIri: stableIri("Person", String(ownerId)), confidence: 100, evidence: "Owner assignment" }); } catch {}
    }
    await storage.createAuditLog({ action: "assign_owner", entityType: "contact", entityId: String(contact.id), newValue: { assignedRepId: ownerId } });
    res.json(updated);
  });

  app.post("/api/deals/:id/assign-owner", async (req, res) => {
    const { ownerId } = req.body;
    const deal = await storage.getDeal(Number(req.params.id));
    if (!deal) return res.status(404).json({ message: "Deal not found" });
    const numericId = typeof ownerId === "string" ? parseInt(ownerId, 10) : ownerId;
    const updates: any = {};
    if (!isNaN(numericId)) updates.ownerId = numericId;
    const updated = await storage.updateDeal(Number(req.params.id), updates);
    if (deal.graphNodeIri) {
      try { await storage.createEdge({ fromNodeIri: deal.graphNodeIri, predicate: "ownedBy", toNodeIri: stableIri("Person", String(ownerId)), confidence: 100, evidence: "Owner assignment" }); } catch {}
    }
    await storage.createAuditLog({ action: "assign_owner", entityType: "deal", entityId: String(deal.id), newValue: { ownerId } });
    res.json(updated);
  });

  app.post("/api/contacts/round-robin-assign", async (_req, res) => {
    const allUsers = await storage.listUsers();
    if (allUsers.length === 0) return res.json({ assigned: 0, message: "No users available" });
    const unassigned = (await storage.listContacts()).filter(c => !c.assignedRepId);
    let idx = 0;
    for (const contact of unassigned) {
      const user = allUsers[idx % allUsers.length];
      const numericId = parseInt(user.id, 10);
      const updates: any = {};
      if (!isNaN(numericId)) updates.assignedRepId = numericId;
      await storage.updateContact(contact.id, updates);
      if (contact.graphNodeIri) {
        try { await storage.createEdge({ fromNodeIri: contact.graphNodeIri, predicate: "assignedTo", toNodeIri: stableIri("Person", user.id), confidence: 100, evidence: "Round-robin assignment" }); } catch {}
      }
      await storage.createAuditLog({ action: "round_robin_assign", entityType: "contact", entityId: String(contact.id), newValue: { assignedTo: user.username } });
      idx++;
    }
    res.json({ assigned: unassigned.length, message: `Round-robin assigned ${unassigned.length} contacts across ${allUsers.length} reps` });
  });

  // ==================== Lifecycle Stage Management ====================
  app.post("/api/contacts/:id/lifecycle-promote", async (req, res) => {
    const contact = await storage.getContact(Number(req.params.id));
    if (!contact) return res.status(404).json({ message: "Contact not found" });
    const { stage } = req.body;
    const updated = await storage.updateContact(Number(req.params.id), { lifecycleStage: stage });
    await storage.createAuditLog({ action: "lifecycle_promote", entityType: "contact", entityId: String(contact.id), oldValue: { lifecycleStage: contact.lifecycleStage }, newValue: { lifecycleStage: stage } });
    if (contact.graphNodeIri) {
      try { await storage.createEdge({ fromNodeIri: contact.graphNodeIri, predicate: "atLifecycleStage", toNodeIri: stableIri("LeadLifecycleStage", stage), confidence: 100, evidence: "Lifecycle promotion" }); } catch {}
    }
    res.json(updated);
  });

  // ==================== Workflow Execution ====================
  app.post("/api/agent-workflows/:id/execute", async (req, res) => {
    const workflow = await storage.getAgentWorkflow(Number(req.params.id));
    if (!workflow) return res.status(404).json({ message: "Workflow not found" });
    const { targetEntityType, targetEntityId } = req.body;
    const actions = await storage.listAgentActions(workflow.id);
    const results: any[] = [];
    for (const action of actions) {
      try {
        const config = (action.actionConfig || {}) as Record<string, unknown>;
        let result: any = { action: action.actionType, status: "executed" };
        if (action.actionType === "set_property") {
          const entityType = (action.targetEntityType || targetEntityType) as string;
          const entityId = (config.entityId || targetEntityId) as number;
          const updates = config.updates as Record<string, unknown>;
          if (entityType === "contact" && entityId && updates) {
            await storage.updateContact(entityId, updates as any);
          } else if (entityType === "company" && entityId && updates) {
            await storage.updateCompany(entityId, updates as any);
          } else if (entityType === "deal" && entityId && updates) {
            await storage.updateDeal(entityId, updates as any);
          }
          result.updates = updates;
        } else if (action.actionType === "create_task") {
          const activity = await storage.createActivity({
            activityType: "task",
            subject: (config.subject as string) || `Workflow task: ${workflow.agentName}`,
            notes: (config.notes as string) || "",
            contactId: targetEntityType === "contact" ? targetEntityId : undefined,
            dealId: targetEntityType === "deal" ? targetEntityId : undefined,
            accountId: targetEntityType === "company" ? targetEntityId : undefined,
          });
          result.activityId = activity.id;
        } else if (action.actionType === "create_deal") {
          const deal = await storage.createDeal({
            title: (config.title as string) || `Auto-created deal`,
            stage: (config.stage as string) || "discovery",
            companyId: targetEntityType === "company" ? targetEntityId : undefined,
            contactId: targetEntityType === "contact" ? targetEntityId : undefined,
          });
          result.dealId = deal.id;
        } else if (action.actionType === "assign_owner") {
          const ownerId = config.ownerId as number;
          if (targetEntityType === "contact" && targetEntityId) {
            await storage.updateContact(targetEntityId, { assignedRepId: ownerId });
          } else if (targetEntityType === "deal" && targetEntityId) {
            await storage.updateDeal(targetEntityId, { ownerId });
          }
        } else if (action.actionType === "send_notification") {
          result.notification = config.message || "Notification sent";
        }
        await storage.createAuditLog({ action: "workflow_execution", entityType: targetEntityType || "workflow", entityId: String(targetEntityId || workflow.id), newValue: { workflowId: workflow.id, actionType: action.actionType, result } });
        results.push(result);
      } catch (err: any) {
        results.push({ action: action.actionType, status: "error", error: err?.message });
      }
    }
    res.json({ workflowId: workflow.id, executed: results.length, results });
  });

  app.post("/api/agent-workflows/:id/enroll", async (req, res) => {
    const workflow = await storage.getAgentWorkflow(Number(req.params.id));
    if (!workflow) return res.status(404).json({ message: "Workflow not found" });
    const { entityType, entityId } = req.body;
    await storage.createAuditLog({ action: "workflow_enroll", entityType, entityId: String(entityId), newValue: { workflowId: workflow.id } });
    res.json({ enrolled: true, workflowId: workflow.id, entityType, entityId });
  });

  // ==================== Audit Log ====================
  app.get("/api/audit-logs", async (req, res) => {
    const entityType = req.query.entityType as string | undefined;
    const userId = req.query.userId as string | undefined;
    const logs = await storage.listAuditLogs({ entityType, userId });
    res.json(logs);
  });

  // ==================== Users (for owner assignment) ====================
  app.get("/api/users", async (_req, res) => {
    const allUsers = await storage.listUsers();
    res.json(allUsers.map((u: any) => ({ id: u.id, username: u.username })));
  });

  // ==================== Seed Tier 1 Reference Data ====================
  app.post("/api/seed", async (_req, res) => {
    try {
      const results: Record<string, number> = {};

      const existingBrands = await storage.listSysBrands();
      if (existingBrands.length === 0) {
        const brands = [
          { brandName: "Onesource", brandCode: "ONESRC", isActive: true },
          { brandName: "Snowkap", brandCode: "SNWKP", isActive: true },
          { brandName: "Procure", brandCode: "PROCR", isActive: true },
        ];
        for (const b of brands) await storage.createSysBrand(b);
        results.brands = brands.length;
      }

      const existingChannels = await storage.listSysChannels();
      if (existingChannels.length === 0) {
        const channels = [
          { channelCode: "email", displayName: "Email" },
          { channelCode: "linkedin", displayName: "LinkedIn" },
          { channelCode: "whatsapp", displayName: "WhatsApp" },
          { channelCode: "sms", displayName: "SMS" },
          { channelCode: "web", displayName: "Web" },
          { channelCode: "paid_ad", displayName: "Paid Advertising" },
        ];
        for (const c of channels) await storage.createSysChannel(c);
        results.channels = channels.length;
      }

      const existingStages = await storage.listSysLifecycleStages();
      if (existingStages.length === 0) {
        const stages = [
          { stageCode: "anonymous", displayName: "Anonymous", sortOrder: 1 },
          { stageCode: "known", displayName: "Known", sortOrder: 2 },
          { stageCode: "lead", displayName: "Lead", sortOrder: 3 },
          { stageCode: "mql", displayName: "Marketing Qualified Lead", sortOrder: 4 },
          { stageCode: "sal", displayName: "Sales Accepted Lead", sortOrder: 5 },
          { stageCode: "sql", displayName: "Sales Qualified Lead", sortOrder: 6 },
          { stageCode: "opportunity", displayName: "Opportunity", sortOrder: 7 },
          { stageCode: "customer", displayName: "Customer", sortOrder: 8 },
          { stageCode: "evangelist", displayName: "Evangelist", sortOrder: 9 },
        ];
        for (const s of stages) await storage.createSysLifecycleStage(s);
        results.lifecycleStages = stages.length;
      }

      const existingDealStages = await storage.listSysDealStages();
      if (existingDealStages.length === 0) {
        const dealStages = [
          { stageCode: "discovery", displayName: "Discovery", defaultProbability: 10, sortOrder: 1 },
          { stageCode: "qualification", displayName: "Qualification", defaultProbability: 20, sortOrder: 2 },
          { stageCode: "demo", displayName: "Demo/Presentation", defaultProbability: 35, sortOrder: 3 },
          { stageCode: "proposal", displayName: "Proposal", defaultProbability: 50, sortOrder: 4 },
          { stageCode: "negotiation", displayName: "Negotiation", defaultProbability: 70, sortOrder: 5 },
          { stageCode: "verbal_commit", displayName: "Verbal Commit", defaultProbability: 85, sortOrder: 6 },
          { stageCode: "closed_won", displayName: "Closed Won", defaultProbability: 100, sortOrder: 7 },
          { stageCode: "closed_lost", displayName: "Closed Lost", defaultProbability: 0, sortOrder: 8 },
        ];
        for (const d of dealStages) await storage.createSysDealStage(d);
        results.dealStages = dealStages.length;
      }

      const existingEventTypes = await storage.listSysEventTypes();
      if (existingEventTypes.length === 0) {
        const eventTypes = [
          { eventCode: "email_open", displayName: "Email Open", defaultScorePoints: 1 },
          { eventCode: "email_click", displayName: "Email Click", defaultScorePoints: 3 },
          { eventCode: "email_reply", displayName: "Email Reply", defaultScorePoints: 5 },
          { eventCode: "page_visit", displayName: "Page Visit", defaultScorePoints: 2 },
          { eventCode: "form_submit", displayName: "Form Submit", defaultScorePoints: 10 },
          { eventCode: "meeting_booked", displayName: "Meeting Booked", defaultScorePoints: 15 },
          { eventCode: "meeting_attended", displayName: "Meeting Attended", defaultScorePoints: 20 },
          { eventCode: "webinar_attended", displayName: "Webinar Attended", defaultScorePoints: 12 },
          { eventCode: "content_download", displayName: "Content Download", defaultScorePoints: 8 },
        ];
        for (const e of eventTypes) await storage.createSysEventType(e);
        results.eventTypes = eventTypes.length;
      }

      const { db } = await import("./db");
      const schema = await import("@shared/schema");

      const existingJurisdictions = await storage.listSysComplianceJurisdictions();
      if (existingJurisdictions.length === 0) {
        const jurisdictions = [
          { code: "GDPR_EU", displayName: "GDPR (European Union)", rulesJson: { optInRequired: true, rightToErasure: true, doubleOptIn: true } },
          { code: "CANSPAM_US", displayName: "CAN-SPAM (United States)", rulesJson: { optOutRequired: true, physicalAddressRequired: true, unsubscribeHonor: true } },
          { code: "DPDPA_IN", displayName: "DPDPA (India)", rulesJson: { consentRequired: true, dataPrincipalRights: true, crossBorderRestrictions: true } },
        ];
        for (const j of jurisdictions) {
          await db.insert(schema.sysComplianceJurisdictions).values(j).returning();
        }
        results.jurisdictions = jurisdictions.length;
      }
      const existingSourceSystems = await db.select().from(schema.sysSourceSystems);
      if (existingSourceSystems.length === 0) {
        const sourceSystems = [
          { systemCode: "hubspot", displayName: "HubSpot", apiBaseUrl: "https://api.hubapi.com", authMethod: "oauth2", entityTypesJson: { entities: ["contacts", "companies", "deals"] }, isActive: true },
          { systemCode: "salesforce", displayName: "Salesforce", apiBaseUrl: "https://login.salesforce.com", authMethod: "oauth2", entityTypesJson: { entities: ["leads", "accounts", "opportunities"] }, isActive: true },
          { systemCode: "apollo", displayName: "Apollo.io", apiBaseUrl: "https://api.apollo.io", authMethod: "api_key", entityTypesJson: { entities: ["contacts", "accounts"] }, isActive: true },
          { systemCode: "linkedin", displayName: "LinkedIn Sales Nav", apiBaseUrl: "https://api.linkedin.com", authMethod: "oauth2", entityTypesJson: { entities: ["contacts", "companies"] }, isActive: true },
          { systemCode: "web_scrape", displayName: "Web Scraper", apiBaseUrl: null, authMethod: "none", entityTypesJson: { entities: ["companies"] }, isActive: true },
        ];
        for (const s of sourceSystems) {
          await db.insert(schema.sysSourceSystems).values(s).returning();
        }
        results.sourceSystems = sourceSystems.length;
      }

      const existingProducts = await db.select().from(schema.sysProducts);
      if (existingProducts.length === 0) {
        const allBrands = await storage.listSysBrands();
        const brandMap: Record<string, number> = {};
        for (const b of allBrands) brandMap[b.brandCode] = b.id;

        const products = [
          { brandId: brandMap["ONESRC"], productName: "Onesource Platform", parentProductId: null, isActive: true },
          { brandId: brandMap["SNWKP"], productName: "Snowkap Analytics", parentProductId: null, isActive: true },
          { brandId: brandMap["PROCR"], productName: "Procure Suite", parentProductId: null, isActive: true },
        ];
        for (const p of products) {
          await db.insert(schema.sysProducts).values(p).returning();
        }
        results.products = products.length;
      }

      res.json({ message: "Seed data populated", results });
    } catch (err: any) {
      res.status(500).json({ message: err?.message || "Seed failed" });
    }
  });

  // ==================== Metadata ====================
  app.get("/api/ontology-meta", async (_req, res) => {
    res.json({
      domains: DOMAIN_GROUPS,
      nodeTypes: [...OWL_TYPES],
      predicates: [...ONTOLOGY_PREDICATES],
    });
  });

  // ==================== Turtle Export ====================
  app.get("/api/ontology/turtle", async (_req, res) => {
    const { generateTurtle } = await import("./turtle");
    const turtle = generateTurtle();
    res.set("Content-Type", "text/turtle; charset=utf-8");
    res.set("Content-Disposition", 'attachment; filename="powerweave-ontology-v0.3.0.ttl"');
    res.send(turtle);
  });

  app.get("/api/ontology/stats", async (_req, res) => {
    const { getSerializationStats } = await import("./turtle");
    res.json(getSerializationStats());
  });

  // ==================== Saved Searches ====================
  app.get("/api/saved-searches", async (req, res) => {
    const entityType = req.query.entityType as string | undefined;
    const workspaceId = await getActiveWorkspaceId(req);
    const results = await storage.listSavedSearches(entityType, workspaceId);
    res.json(results);
  });

  app.get("/api/saved-searches/:id", async (req, res) => {
    const search = await storage.getSavedSearch(Number(req.params.id));
    if (!search) return res.status(404).json({ message: "Not found" });
    res.json(search);
  });

  app.post("/api/saved-searches", async (req, res) => {
    const parsed = insertSavedSearchSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json(zodErrorTo400(parsed.error));
    const workspaceId = await getActiveWorkspaceId(req);
    const iri = `urn:pw:SavedSearch:${crypto.randomBytes(8).toString("hex")}`;
    const search = await storage.createSavedSearch({ ...parsed.data, workspaceId, graphNodeIri: iri });
    await storage.createNode({ iri, label: search.name, type: "SavedSearch" as OwlType, description: `Saved search for ${search.entityType}`, domainModule: "pw-crm", data: { savedSearchId: search.id } });
    res.status(201).json(search);
  });

  app.patch("/api/saved-searches/:id", async (req, res) => {
    const search = await storage.updateSavedSearch(Number(req.params.id), req.body);
    res.json(search);
  });

  app.delete("/api/saved-searches/:id", async (req, res) => {
    await storage.deleteSavedSearch(Number(req.params.id));
    res.status(204).end();
  });

  app.post("/api/saved-searches/:id/run", async (req, res) => {
    const search = await storage.getSavedSearch(Number(req.params.id));
    if (!search) return res.status(404).json({ message: "Not found" });
    const filters = search.filterCriteria as Record<string, any>;
    let results: any[] = [];
    if (search.entityType === "contact") {
      results = await storage.listContacts();
    } else if (search.entityType === "company") {
      results = await storage.listCompanies();
    }
    await storage.updateSavedSearch(search.id, { lastRunAt: new Date(), resultCount: results.length });
    res.json({ results, count: results.length });
  });

  // ==================== Contact Lists ====================
  app.get("/api/contact-lists", async (req, res) => {
    const workspaceId = await getActiveWorkspaceId(req);
    const lists = await storage.listContactLists(workspaceId);
    res.json(lists);
  });

  app.get("/api/contact-lists/:id", async (req, res) => {
    const list = await storage.getContactList(Number(req.params.id));
    if (!list) return res.status(404).json({ message: "Not found" });
    res.json(list);
  });

  app.post("/api/contact-lists", async (req, res) => {
    const parsed = insertContactListSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json(zodErrorTo400(parsed.error));
    const iri = `urn:pw:ContactList:${crypto.randomBytes(8).toString("hex")}`;
    const workspaceId = await getActiveWorkspaceId(req);
    const list = await storage.createContactList({ ...parsed.data, workspaceId, graphNodeIri: iri });
    await storage.createNode({ iri, label: list.name, type: "ContactList" as OwlType, description: list.description || "", domainModule: "pw-crm", data: { contactListId: list.id } });
    res.status(201).json(list);
  });

  app.patch("/api/contact-lists/:id", async (req, res) => {
    const list = await storage.updateContactList(Number(req.params.id), req.body);
    res.json(list);
  });

  app.delete("/api/contact-lists/:id", async (req, res) => {
    await storage.deleteContactList(Number(req.params.id));
    res.status(204).end();
  });

  app.get("/api/contact-lists/:id/members", async (req, res) => {
    const members = await storage.listContactListMembers(Number(req.params.id));
    const contactIds = members.map(m => m.contactId);
    const allContacts = await storage.listContacts();
    const memberContacts = allContacts.filter(c => contactIds.includes(c.id));
    res.json(memberContacts);
  });

  app.post("/api/contact-lists/:id/members", async (req, res) => {
    const listId = Number(req.params.id);
    const { contactIds } = req.body;
    if (!Array.isArray(contactIds)) return res.status(400).json({ message: "contactIds array required" });
    const added = [];
    for (const contactId of contactIds) {
      try {
        const member = await storage.addContactListMember({ listId, contactId });
        added.push(member);
      } catch (e) {}
    }
    const list = await storage.getContactList(listId);
    if (list) {
      const members = await storage.listContactListMembers(listId);
      await storage.updateContactList(listId, { contactCount: members.length });
    }
    res.status(201).json({ added: added.length });
  });

  app.delete("/api/contact-lists/:id/members/:contactId", async (req, res) => {
    const listId = Number(req.params.id);
    await storage.removeContactListMember(listId, Number(req.params.contactId));
    const members = await storage.listContactListMembers(listId);
    await storage.updateContactList(listId, { contactCount: members.length });
    res.status(204).end();
  });

  // ==================== Email Messages ====================
  app.get("/api/emails", async (req, res) => {
    const filter: any = {};
    if (req.query.contactId) filter.contactId = Number(req.query.contactId);
    if (req.query.companyId) filter.companyId = Number(req.query.companyId);
    if (req.query.status) filter.status = req.query.status as string;
    const emails = await storage.listEmailMessages(Object.keys(filter).length ? filter : undefined);
    res.json(emails);
  });

  app.get("/api/emails/:id", async (req, res) => {
    const email = await storage.getEmailMessage(Number(req.params.id));
    if (!email) return res.status(404).json({ message: "Not found" });
    res.json(email);
  });

  app.post("/api/emails/send", async (req, res) => {
    const parsed = insertEmailMessageSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json(zodErrorTo400(parsed.error));
    const trackingId = crypto.randomBytes(16).toString("hex");
    const iri = `urn:pw:EmailMessage:${crypto.randomBytes(8).toString("hex")}`;
    const email = await storage.createEmailMessage({
      ...parsed.data,
      trackingId,
      graphNodeIri: iri,
      status: "sent",
      sentAt: new Date(),
    });
    await storage.createNode({ iri, label: email.subject || "Email", type: "EmailMessage" as OwlType, description: `Email to contact ${email.contactId}`, domainModule: "pw-crm", data: { emailMessageId: email.id } });
    if (email.contactId) {
      const contactNode = (await storage.listNodes({ type: "Contact" })).find((n: any) => n.data?.contactId === email.contactId);
      if (contactNode) {
        await storage.createEdge({ fromIri: iri, toIri: contactNode.iri, predicate: "sentEmailTo" as any, weight: 1, data: {} });
      }
    }
    res.status(201).json(email);
  });

  app.post("/api/emails/:id/track-open", async (req, res) => {
    const email = await storage.updateEmailMessage(Number(req.params.id), { openedAt: new Date(), status: "opened" });
    res.json(email);
  });

  app.post("/api/emails/:id/track-click", async (req, res) => {
    const email = await storage.updateEmailMessage(Number(req.params.id), { clickedAt: new Date(), status: "clicked" });
    res.json(email);
  });

  // ==================== Call Records ====================
  app.get("/api/calls", async (req, res) => {
    const filter: any = {};
    if (req.query.contactId) filter.contactId = Number(req.query.contactId);
    if (req.query.companyId) filter.companyId = Number(req.query.companyId);
    const calls = await storage.listCallRecords(Object.keys(filter).length ? filter : undefined);
    res.json(calls);
  });

  app.get("/api/calls/analytics", async (req, res) => {
    const calls = await storage.listCallRecords();
    const total = calls.length;
    const connected = calls.filter(c => c.outcome === "connected").length;
    const noAnswer = calls.filter(c => c.outcome === "no_answer").length;
    const voicemail = calls.filter(c => c.outcome === "voicemail").length;
    const busy = calls.filter(c => c.outcome === "busy").length;
    const avgDuration = total > 0 ? calls.reduce((s, c) => s + (c.duration || 0), 0) / total : 0;
    res.json({ total, connected, noAnswer, voicemail, busy, avgDuration });
  });

  app.get("/api/calls/:id", async (req, res) => {
    const call = await storage.getCallRecord(Number(req.params.id));
    if (!call) return res.status(404).json({ message: "Not found" });
    res.json(call);
  });

  app.post("/api/calls", async (req, res) => {
    const parsed = insertCallRecordSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json(zodErrorTo400(parsed.error));
    const iri = `urn:pw:CallRecord:${crypto.randomBytes(8).toString("hex")}`;
    const call = await storage.createCallRecord({ ...parsed.data, graphNodeIri: iri });
    await storage.createNode({ iri, label: `Call ${call.direction}`, type: "CallRecord" as OwlType, description: `Call outcome: ${call.outcome || "unknown"}`, domainModule: "pw-crm", data: { callRecordId: call.id } });
    if (call.contactId) {
      const contactNode = (await storage.listNodes({ type: "Contact" })).find((n: any) => n.data?.contactId === call.contactId);
      if (contactNode) {
        await storage.createEdge({ fromIri: iri, toIri: contactNode.iri, predicate: "calledContact" as any, weight: 1, data: {} });
      }
    }
    res.status(201).json(call);
  });

  app.patch("/api/calls/:id", async (req, res) => {
    const call = await storage.updateCallRecord(Number(req.params.id), req.body);
    res.json(call);
  });

  // ==================== Tasks ====================
  app.get("/api/tasks", async (req, res) => {
    const allActivities = await storage.listActivities();
    let tasks = allActivities.filter(a => a.activityType === "task");
    if (req.query.status === "completed") tasks = tasks.filter(t => t.completedAt !== null);
    else if (req.query.status === "pending") tasks = tasks.filter(t => t.completedAt === null);
    else if (req.query.status === "overdue") tasks = tasks.filter(t => t.completedAt === null && t.dueDate && new Date(t.dueDate) < new Date());
    if (req.query.priority) tasks = tasks.filter(t => t.priority === req.query.priority);
    res.json(tasks);
  });

  app.patch("/api/activities/:id/complete", async (req, res) => {
    const activity = await storage.updateActivity(Number(req.params.id), { completedAt: new Date() } as any);
    res.json(activity);
  });

  app.patch("/api/activities/:id/reschedule", async (req, res) => {
    const { dueDate } = req.body;
    const activity = await storage.updateActivity(Number(req.params.id), { dueDate: new Date(dueDate) } as any);
    res.json(activity);
  });

  app.post("/api/tasks/bulk-complete", async (req, res) => {
    const { ids } = req.body;
    if (!Array.isArray(ids)) return res.status(400).json({ message: "ids array required" });
    let completed = 0;
    for (const id of ids) {
      await storage.updateActivity(id, { completedAt: new Date() } as any);
      completed++;
    }
    res.json({ completed });
  });

  // ==================== Activity Pinning ====================
  app.patch("/api/activities/:id/pin", async (req, res) => {
    const activity = await storage.getActivity(Number(req.params.id));
    if (!activity) return res.status(404).json({ message: "Not found" });
    const updated = await storage.updateActivity(Number(req.params.id), { isPinned: !activity.isPinned } as any);
    res.json(updated);
  });

  // ==================== Account Scoring & Qualification ====================
  app.post("/api/companies/:id/score", async (req, res) => {
    const company = await storage.getCompany(Number(req.params.id));
    if (!company) return res.status(404).json({ message: "Not found" });
    let score = 0;
    const factors: Record<string, number> = {};
    if (company.industry) { factors.industry = 15; score += 15; }
    if (company.employeeCount && company.employeeCount > 50) { factors.companySize = 20; score += 20; }
    if (company.annualRevenue && company.annualRevenue > 1000000) { factors.revenue = 25; score += 25; }
    if (company.domain) { factors.hasDomain = 10; score += 10; }
    if (company.linkedinUrl) { factors.hasLinkedin = 10; score += 10; }
    if (company.hqCountry) { factors.hasLocation = 10; score += 10; }
    if (company.region) { factors.hasRegion = 10; score += 10; }
    const updated = await storage.updateCompany(Number(req.params.id), { accountScore: score, accountScoreFactors: factors } as any);
    res.json(updated);
  });

  app.post("/api/companies/:id/qualify", async (req, res) => {
    const company = await storage.getCompany(Number(req.params.id));
    if (!company) return res.status(404).json({ message: "Not found" });
    try {
      const completion = await openai.chat.completions.create({
        model: "gpt-4.1",
        messages: [
          { role: "system", content: "You are an AI sales analyst. Analyze this company and determine its qualification status. Return a JSON object with 'status' (qualified/unqualified/needs_review), 'reasoning' (string), and 'score' (0-100)." },
          { role: "user", content: `Company: ${company.name}\nIndustry: ${company.industry || 'Unknown'}\nRevenue: ${company.annualRevenue || 'Unknown'}\nEmployees: ${company.employeeCount || 'Unknown'}\nCountry: ${company.hqCountry || 'Unknown'}\nDomain: ${company.domain || 'Unknown'}\nStatus: ${company.accountStatus || 'Unknown'}` },
        ],
        response_format: { type: "json_object" },
        max_tokens: 500,
      });
      const result = JSON.parse(completion.choices[0]?.message?.content || "{}");
      const updated = await storage.updateCompany(Number(req.params.id), {
        qualificationStatus: result.status || "needs_review",
        accountScore: result.score || company.accountScore,
        accountScoreFactors: { ...((company.accountScoreFactors as any) || {}), aiReasoning: result.reasoning },
      } as any);
      const iri = `urn:pw:AccountQualification:${crypto.randomBytes(8).toString("hex")}`;
      await storage.createNode({ iri, label: `Qualification: ${company.name}`, type: "AccountQualification" as OwlType, description: result.reasoning || "", domainModule: "pw-crm", data: { companyId: company.id, status: result.status, score: result.score } });
      res.json({ company: updated, qualification: result });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  // ==================== Enrichment ====================
  app.post("/api/contacts/:id/enrich", async (req, res) => {
    const contact = await storage.getContact(Number(req.params.id));
    if (!contact) return res.status(404).json({ message: "Not found" });
    try {
      const response = await openai.responses.create({
        model: "gpt-4.1",
        tools: [{ type: "web_search_preview" }],
        input: `Find current professional information about ${contact.firstName} ${contact.lastName}${contact.email ? ` (${contact.email})` : ""}. Return JSON with: title, company, email, phone, linkedin, location. Only include fields you find with high confidence.`,
      });
      const textOutput = response.output.find((o: any) => o.type === "message");
      const content = textOutput?.content?.[0]?.text || "{}";
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      const enriched = jsonMatch ? JSON.parse(jsonMatch[0]) : {};
      const updates: any = {};
      if (enriched.title && !contact.designation) updates.designation = enriched.title;
      if (enriched.company && !contact.companyName) updates.companyName = enriched.company;
      if (enriched.phone && !contact.phone) updates.phone = enriched.phone;
      if (enriched.linkedin && !contact.linkedinUrl) updates.linkedinUrl = enriched.linkedin;
      if (Object.keys(updates).length > 0) {
        const updated = await storage.updateContact(Number(req.params.id), updates);
        res.json({ enriched: true, fieldsUpdated: Object.keys(updates), contact: updated });
      } else {
        res.json({ enriched: false, message: "No new data found" });
      }
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/companies/:id/enrich", async (req, res) => {
    const company = await storage.getCompany(Number(req.params.id));
    if (!company) return res.status(404).json({ message: "Not found" });
    try {
      const response = await openai.responses.create({
        model: "gpt-4.1",
        tools: [{ type: "web_search_preview" }],
        input: `Find current information about ${company.name}${company.domain ? ` (${company.domain})` : ""}. Return JSON with: industry, employeeCount, annualRevenue, hqCountry, hqCity, foundedYear, linkedinUrl, description. Only include fields you find with high confidence.`,
      });
      const textOutput = response.output.find((o: any) => o.type === "message");
      const content = textOutput?.content?.[0]?.text || "{}";
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      const enriched = jsonMatch ? JSON.parse(jsonMatch[0]) : {};
      const updates: any = {};
      if (enriched.industry && !company.industry) updates.industry = enriched.industry;
      if (enriched.employeeCount && !company.employeeCount) updates.employeeCount = Number(enriched.employeeCount);
      if (enriched.annualRevenue && !company.annualRevenue) updates.annualRevenue = Number(enriched.annualRevenue);
      if (enriched.hqCountry && !company.hqCountry) updates.hqCountry = enriched.hqCountry;
      if (enriched.hqCity && !company.hqCity) updates.hqCity = enriched.hqCity;
      if (enriched.foundedYear && !company.foundedYear) updates.foundedYear = Number(enriched.foundedYear);
      if (enriched.linkedinUrl && !company.linkedinUrl) updates.linkedinUrl = enriched.linkedinUrl;
      if (Object.keys(updates).length > 0) {
        updates.lastEnrichedAt = new Date();
        const updated = await storage.updateCompany(Number(req.params.id), updates);
        res.json({ enriched: true, fieldsUpdated: Object.keys(updates), company: updated });
      } else {
        res.json({ enriched: false, message: "No new data found" });
      }
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/contacts/bulk-enrich", async (req, res) => {
    const { ids } = req.body;
    if (!Array.isArray(ids)) return res.status(400).json({ message: "ids array required" });
    const results: any[] = [];
    for (const id of ids.slice(0, 10)) {
      try {
        const contact = await storage.getContact(id);
        if (contact) results.push({ id, status: "queued" });
      } catch (e) {
        results.push({ id, status: "error" });
      }
    }
    res.json({ queued: results.length, results });
  });

  // ==================== Enhanced Sequences ====================
  app.post("/api/campaigns/:id/enroll-batch", async (req, res) => {
    const { contactIds } = req.body;
    if (!Array.isArray(contactIds)) return res.status(400).json({ message: "contactIds array required" });
    const campaignId = Number(req.params.id);
    let enrolled = 0;
    for (const contactId of contactIds) {
      try {
        await storage.createCampaignRecipient({ campaignId, contactId, status: "enrolled" });
        enrolled++;
      } catch (e) {}
    }
    res.json({ enrolled });
  });

  app.get("/api/campaigns/:id/analytics", async (req, res) => {
    const campaignId = Number(req.params.id);
    const recipients = await storage.listCampaignRecipients(campaignId);
    const steps = await storage.listCampaignSteps(campaignId);
    const totalEnrolled = recipients.length;
    const totalOpens = recipients.reduce((s, r) => s + (r.openCount || 0), 0);
    const totalClicks = recipients.reduce((s, r) => s + (r.clickCount || 0), 0);
    const totalReplies = recipients.reduce((s, r) => s + (r.replyCount || 0), 0);
    const totalBounces = recipients.reduce((s, r) => s + (r.bounceCount || 0), 0);
    const completed = recipients.filter(r => r.status === "completed").length;
    const active = recipients.filter(r => r.status === "enrolled").length;
    res.json({
      totalEnrolled,
      active,
      completed,
      funnel: { sent: totalEnrolled, opened: totalOpens, clicked: totalClicks, replied: totalReplies, bounced: totalBounces },
      stepCount: steps.length,
      steps: steps.map(s => ({ id: s.id, stepType: s.stepType, stepOrder: s.stepOrder, variantLabel: s.variantLabel })),
    });
  });

  // ==================== Analytics Dashboard ====================
  app.get("/api/analytics/email-funnel", async (req, res) => {
    const emails = await storage.listEmailMessages();
    res.json({
      sent: emails.filter(e => e.sentAt).length,
      opened: emails.filter(e => e.openedAt).length,
      clicked: emails.filter(e => e.clickedAt).length,
      replied: emails.filter(e => e.repliedAt).length,
      bounced: emails.filter(e => e.bouncedAt).length,
    });
  });

  app.get("/api/analytics/call-funnel", async (req, res) => {
    const calls = await storage.listCallRecords();
    res.json({
      total: calls.length,
      connected: calls.filter(c => c.outcome === "connected").length,
      noAnswer: calls.filter(c => c.outcome === "no_answer").length,
      voicemail: calls.filter(c => c.outcome === "voicemail").length,
      busy: calls.filter(c => c.outcome === "busy").length,
    });
  });

  app.get("/api/analytics/activity-summary", async (req, res) => {
    const allActivities = await storage.listActivities();
    const summary: Record<string, number> = {};
    allActivities.forEach(a => { summary[a.activityType] = (summary[a.activityType] || 0) + 1; });
    res.json({ total: allActivities.length, byType: summary });
  });

  app.get("/api/analytics/rep-leaderboard", async (req, res) => {
    const allActivities = await storage.listActivities();
    const byRep: Record<number, { count: number; types: Record<string, number> }> = {};
    allActivities.forEach(a => {
      const rep = a.assigneeId || 0;
      if (!byRep[rep]) byRep[rep] = { count: 0, types: {} };
      byRep[rep].count++;
      byRep[rep].types[a.activityType] = (byRep[rep].types[a.activityType] || 0) + 1;
    });
    const leaderboard = Object.entries(byRep).map(([repId, data]) => ({ repId: Number(repId), ...data })).sort((a, b) => b.count - a.count);
    res.json(leaderboard);
  });

  app.get("/api/analytics/sequence-performance", async (req, res) => {
    const campaigns = await storage.listCampaigns();
    const results = [];
    for (const campaign of campaigns) {
      const recipients = await storage.listCampaignRecipients(campaign.id);
      const totalEnrolled = recipients.length;
      if (totalEnrolled === 0) continue;
      const opens = recipients.reduce((s, r) => s + (r.openCount || 0), 0);
      const replies = recipients.reduce((s, r) => s + (r.replyCount || 0), 0);
      results.push({
        campaignId: campaign.id,
        name: campaign.campaignName,
        enrolled: totalEnrolled,
        openRate: totalEnrolled > 0 ? opens / totalEnrolled : 0,
        replyRate: totalEnrolled > 0 ? replies / totalEnrolled : 0,
      });
    }
    res.json(results);
  });

  app.get("/api/analytics/pipeline-summary", async (req, res) => {
    const allDeals = await storage.listDeals();
    const byStage: Record<string, { count: number; totalValue: number }> = {};
    allDeals.forEach(d => {
      const stage = d.dealStage || "unknown";
      if (!byStage[stage]) byStage[stage] = { count: 0, totalValue: 0 };
      byStage[stage].count++;
      byStage[stage].totalValue += d.amount || 0;
    });
    res.json({ totalDeals: allDeals.length, byStage });
  });

  // ==================== Enhanced Workflows — Branching & Data Triggers ====================
  app.get("/api/agent-triggers", async (req, res) => {
    const workflowId = req.query.workflowId ? Number(req.query.workflowId) : undefined;
    const triggers = await storage.listAgentTriggers(workflowId);
    res.json(triggers);
  });

  app.post("/api/agent-triggers", async (req, res) => {
    const trigger = await storage.createAgentTrigger(req.body);
    res.status(201).json(trigger);
  });

  app.patch("/api/agent-triggers/:id", async (req, res) => {
    const trigger = await storage.updateAgentTrigger(Number(req.params.id), req.body);
    res.json(trigger);
  });

  app.delete("/api/agent-triggers/:id", async (req, res) => {
    await storage.deleteAgentTrigger(Number(req.params.id));
    res.status(204).end();
  });

  app.patch("/api/agent-actions/:id", async (req, res) => {
    const action = await storage.updateAgentAction(Number(req.params.id), req.body);
    res.json(action);
  });

  // ==================== Pipedrive: Leads Inbox ====================
  app.get("/api/leads", async (req, res) => {
    const status = req.query.status as string | undefined;
    const workspaceId = await getActiveWorkspaceId(req);
    const result = await storage.listLeads(status, workspaceId);
    res.json(result);
  });

  app.get("/api/leads/:id", async (req, res) => {
    const lead = await storage.getLead(Number(req.params.id));
    if (!lead) return res.status(404).json({ message: "Not found" });
    res.json(lead);
  });

  app.post("/api/leads", async (req, res) => {
    const workspaceId = await getActiveWorkspaceId(req);
    const iri = `urn:pw:Lead:${crypto.randomBytes(8).toString("hex")}`;
    const lead = await storage.createLead({ ...req.body, workspaceId, graphNodeIri: iri });
    await storage.createNode({ iri, label: lead.title, type: "Lead", description: `Lead: ${lead.personName || lead.organizationName || ""}`, domainModule: "pw-crm", data: { leadId: lead.id } });
    res.status(201).json(lead);
  });

  app.patch("/api/leads/:id", async (req, res) => {
    const lead = await storage.updateLead(Number(req.params.id), req.body);
    res.json(lead);
  });

  app.delete("/api/leads/:id", async (req, res) => {
    await storage.deleteLead(Number(req.params.id));
    res.status(204).end();
  });

  app.post("/api/leads/:id/convert", async (req, res) => {
    const lead = await storage.getLead(Number(req.params.id));
    if (!lead) return res.status(404).json({ message: "Not found" });
    if (lead.status === "converted") return res.status(400).json({ message: "Already converted" });

    let contactId: number | undefined;
    if (lead.personName || lead.personEmail) {
      let existingContact = lead.personEmail ? await storage.getContactByEmail(lead.personEmail) : undefined;
      if (!existingContact) {
        const contactIri = `urn:pw:Contact:${crypto.randomBytes(8).toString("hex")}`;
        const contact = await storage.createContact({ name: lead.personName || lead.personEmail || "Unknown", firstName: lead.personName?.split(" ")[0] || "", lastName: lead.personName?.split(" ").slice(1).join(" ") || "", email: lead.personEmail, phone: lead.personPhone, graphNodeIri: contactIri });
        await storage.createNode({ iri: contactIri, label: lead.personName || lead.personEmail || "", type: "Contact", description: "", domainModule: "pw-crm", data: { contactId: contact.id } });
        contactId = contact.id;
      } else {
        contactId = existingContact.id;
      }
    }

    let companyId: number | undefined;
    if (lead.organizationName) {
      const existingCompany = await storage.getCompanyByName(lead.organizationName);
      if (!existingCompany) {
        const companyIri = `urn:pw:Company:${crypto.randomBytes(8).toString("hex")}`;
        const company = await storage.createCompany({ name: lead.organizationName, graphNodeIri: companyIri });
        await storage.createNode({ iri: companyIri, label: lead.organizationName, type: "Company", description: "", domainModule: "pw-core", data: { companyId: company.id } });
        companyId = company.id;
      } else {
        companyId = existingCompany.id;
      }
    }

    const dealIri = `urn:pw:Deal:${crypto.randomBytes(8).toString("hex")}`;
    const deal = await storage.createDeal({
      title: lead.title,
      stage: req.body.stage || "discovery",
      value: lead.value,
      currency: lead.currency,
      companyId,
      contactId,
      pipelineId: req.body.pipelineId,
      ownerId: lead.ownerId,
      expectedCloseDate: lead.expectedCloseDate,
      graphNodeIri: dealIri,
    });
    await storage.createNode({ iri: dealIri, label: deal.title, type: "Deal", description: `Converted from lead`, domainModule: "pw-crm", data: { dealId: deal.id } });

    if (lead.graphNodeIri) {
      await storage.createEdge({ fromNodeIri: lead.graphNodeIri, toNodeIri: dealIri, predicate: "convertedToDeal", weight: 1 });
    }

    await storage.updateLead(lead.id, { status: "converted", convertedDealId: deal.id, convertedAt: new Date() });
    res.json({ lead: { ...lead, status: "converted", convertedDealId: deal.id }, deal, contactId, companyId });
  });

  // ==================== Pipedrive: Deal Pipeline View & Rotting ====================
  app.get("/api/deals/pipeline-view", async (req, res) => {
    const pipelineId = req.query.pipelineId ? Number(req.query.pipelineId) : undefined;
    const allDeals = await storage.listDeals();
    const filteredDeals = pipelineId ? allDeals.filter(d => d.pipelineId === pipelineId) : allDeals;
    
    let pipeline: any = null;
    if (pipelineId) pipeline = await storage.getPipeline(pipelineId);
    const rottingDays = pipeline?.rottingDays;

    const now = new Date();
    const dealsWithRotting = filteredDeals.map(d => {
      let isRotting = false;
      if (rottingDays && d.lastActivityAt) {
        const daysSinceActivity = (now.getTime() - new Date(d.lastActivityAt).getTime()) / (1000 * 60 * 60 * 24);
        isRotting = daysSinceActivity > rottingDays;
      } else if (rottingDays && !d.lastActivityAt) {
        const daysSinceCreation = (now.getTime() - new Date(d.createdAt).getTime()) / (1000 * 60 * 60 * 24);
        isRotting = daysSinceCreation > rottingDays;
      }
      return { ...d, isRotting };
    });

    const byStage: Record<string, any[]> = {};
    dealsWithRotting.forEach(d => {
      const stage = d.stage || "unknown";
      if (!byStage[stage]) byStage[stage] = [];
      byStage[stage].push(d);
    });
    res.json({ stages: byStage, pipeline });
  });

  app.patch("/api/deals/:id/move-stage", async (req, res) => {
    const { stage } = req.body;
    if (!stage) return res.status(400).json({ message: "stage required" });
    const deal = await storage.updateDeal(Number(req.params.id), { stage, lastActivityAt: new Date() });
    res.json(deal);
  });

  // ==================== Pipedrive: Activity Reminders ====================
  app.get("/api/activity-reminders", async (req, res) => {
    const status = req.query.status as string | undefined;
    const result = await storage.listActivityReminders(status);
    res.json(result);
  });

  app.post("/api/activity-reminders", async (req, res) => {
    const reminder = await storage.createActivityReminder(req.body);
    res.status(201).json(reminder);
  });

  app.patch("/api/activity-reminders/:id/dismiss", async (req, res) => {
    const reminder = await storage.updateActivityReminder(Number(req.params.id), { status: "dismissed" });
    res.json(reminder);
  });

  // ==================== Pipedrive: Calendar View ====================
  app.get("/api/calendar/activities", async (req, res) => {
    const start = req.query.start as string;
    const end = req.query.end as string;
    const allActivities = await storage.listActivities();
    const filtered = allActivities.filter(a => {
      const dateToCheck = a.scheduledAt || a.dueDate || a.createdAt;
      if (!dateToCheck) return false;
      const d = new Date(dateToCheck);
      if (start && d < new Date(start)) return false;
      if (end && d > new Date(end)) return false;
      return true;
    });
    res.json(filtered);
  });

  // ==================== Pipedrive: File Attachments ====================
  app.get("/api/files", async (req, res) => {
    const entityType = req.query.entityType as string;
    const entityId = Number(req.query.entityId);
    if (!entityType || !entityId) return res.status(400).json({ message: "entityType and entityId required" });
    const files = await storage.listFileAttachments(entityType, entityId);
    res.json(files);
  });

  app.post("/api/files/upload", async (req, res) => {
    const { entityType, entityId, fileName, fileSize, mimeType, fileData } = req.body;
    if (!entityType || !entityId || !fileName) return res.status(400).json({ message: "entityType, entityId, fileName required" });
    const iri = `urn:pw:FileAttachment:${crypto.randomBytes(8).toString("hex")}`;
    const file = await storage.createFileAttachment({
      entityType, entityId, fileName, fileSize, mimeType,
      fileUrl: fileData || `data:${mimeType || "application/octet-stream"};base64,`,
      graphNodeIri: iri,
    });
    await storage.createNode({ iri, label: fileName, type: "FileAttachment", description: `File on ${entityType} ${entityId}`, domainModule: "pw-crm", data: { fileAttachmentId: file.id } });
    res.status(201).json(file);
  });

  app.delete("/api/files/:id", async (req, res) => {
    await storage.deleteFileAttachment(Number(req.params.id));
    res.status(204).end();
  });

  // ==================== Pipedrive: Booking Links & Bookings ====================
  app.get("/api/booking-links", async (req, res) => {
    const result = await storage.listBookingLinks();
    res.json(result);
  });

  app.get("/api/booking-links/:id", async (req, res) => {
    const link = await storage.getBookingLink(Number(req.params.id));
    if (!link) return res.status(404).json({ message: "Not found" });
    res.json(link);
  });

  app.post("/api/booking-links", async (req, res) => {
    const slug = req.body.slug || req.body.title?.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40) || `link-${Date.now()}`;
    const iri = `urn:pw:BookingLink:${crypto.randomBytes(8).toString("hex")}`;
    const link = await storage.createBookingLink({ ...req.body, slug, graphNodeIri: iri });
    await storage.createNode({ iri, label: link.title || slug, type: "BookingLink", description: `Booking link: ${slug}`, domainModule: "pw-crm", data: { bookingLinkId: link.id } });
    res.status(201).json(link);
  });

  app.patch("/api/booking-links/:id", async (req, res) => {
    const link = await storage.updateBookingLink(Number(req.params.id), req.body);
    res.json(link);
  });

  app.delete("/api/booking-links/:id", async (req, res) => {
    await storage.deleteBookingLink(Number(req.params.id));
    res.status(204).end();
  });

  app.get("/api/booking-links/:slug/availability", async (req, res) => {
    const link = await storage.getBookingLinkBySlug(req.params.slug);
    if (!link) return res.status(404).json({ message: "Not found" });
    const date = req.query.date as string || new Date().toISOString().split("T")[0];
    const dayOfWeek = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"][new Date(date).getDay()];
    const hours = link.availableHours?.[dayOfWeek] || [];
    const duration = link.duration || link.meetingDuration || 30;
    const buffer = link.bufferMinutes || 0;

    const existingBookings = await storage.listBookings(link.id);
    const dayBookings = existingBookings.filter(b => b.startTime && new Date(b.startTime).toISOString().startsWith(date) && b.status !== "cancelled");

    const slots: string[] = [];
    hours.forEach((range: string) => {
      const [startStr, endStr] = range.split("-");
      if (!startStr || !endStr) return;
      let [sh, sm] = startStr.split(":").map(Number);
      const [eh, em] = endStr.split(":").map(Number);
      let current = sh * 60 + (sm || 0);
      const end = eh * 60 + (em || 0);
      while (current + duration <= end) {
        const slotStart = `${String(Math.floor(current / 60)).padStart(2, "0")}:${String(current % 60).padStart(2, "0")}`;
        const slotEnd = `${String(Math.floor((current + duration) / 60)).padStart(2, "0")}:${String((current + duration) % 60).padStart(2, "0")}`;
        const isBooked = dayBookings.some(b => {
          const bStart = new Date(b.startTime).getHours() * 60 + new Date(b.startTime).getMinutes();
          const bEnd = new Date(b.endTime).getHours() * 60 + new Date(b.endTime).getMinutes();
          return current < bEnd && current + duration > bStart;
        });
        if (!isBooked) slots.push(`${slotStart}-${slotEnd}`);
        current += duration + buffer;
      }
    });
    res.json({ date, slots, duration });
  });

  app.post("/api/booking-links/:slug/book", async (req, res) => {
    const link = await storage.getBookingLinkBySlug(req.params.slug);
    if (!link) return res.status(404).json({ message: "Not found" });
    const { guestName, guestEmail, startTime, notes } = req.body;
    if (!guestName || !guestEmail || !startTime) return res.status(400).json({ message: "guestName, guestEmail, startTime required" });
    const duration = link.duration || link.meetingDuration || 30;
    const endTime = new Date(new Date(startTime).getTime() + duration * 60000);

    const activity = await storage.createActivity({
      activityType: "meeting",
      subject: `Meeting with ${guestName}`,
      scheduledAt: new Date(startTime),
      notes: notes || `Booked via ${link.slug}`,
    });

    const iri = `urn:pw:Booking:${crypto.randomBytes(8).toString("hex")}`;
    const booking = await storage.createBooking({
      bookingLinkId: link.id, guestName, guestEmail,
      startTime: new Date(startTime), endTime,
      status: "confirmed", notes, activityId: activity.id, graphNodeIri: iri,
    });
    await storage.createNode({ iri, label: `Booking: ${guestName}`, type: "Booking", description: `Meeting booked via ${link.slug}`, domainModule: "pw-crm", data: { bookingId: booking.id } });
    res.status(201).json({ booking, activity });
  });

  app.get("/api/bookings", async (req, res) => {
    const linkId = req.query.bookingLinkId ? Number(req.query.bookingLinkId) : undefined;
    const result = await storage.listBookings(linkId);
    res.json(result);
  });

  // ==================== Pipedrive: Sales Goals ====================
  app.get("/api/goals", async (req, res) => {
    const status = req.query.status as string | undefined;
    const workspaceId = await getActiveWorkspaceId(req);
    const result = await storage.listSalesGoals(status, workspaceId);
    res.json(result);
  });

  app.get("/api/goals/:id", async (req, res) => {
    const goal = await storage.getSalesGoal(Number(req.params.id));
    if (!goal) return res.status(404).json({ message: "Not found" });
    res.json(goal);
  });

  app.post("/api/goals", async (req, res) => {
    const iri = `urn:pw:SalesGoal:${crypto.randomBytes(8).toString("hex")}`;
    const body = { ...req.body };
    if (body.periodStart) body.periodStart = new Date(body.periodStart);
    if (body.periodEnd) body.periodEnd = new Date(body.periodEnd);
    const workspaceId = await getActiveWorkspaceId(req);
    const goal = await storage.createSalesGoal({ ...body, workspaceId, graphNodeIri: iri });
    await storage.createNode({ iri, label: goal.title, type: "SalesGoal", description: `${goal.type} goal: ${goal.targetValue}`, domainModule: "pw-crm", data: { salesGoalId: goal.id } });
    res.status(201).json(goal);
  });

  app.patch("/api/goals/:id", async (req, res) => {
    const goal = await storage.updateSalesGoal(Number(req.params.id), req.body);
    res.json(goal);
  });

  app.delete("/api/goals/:id", async (req, res) => {
    await storage.deleteSalesGoal(Number(req.params.id));
    res.status(204).end();
  });

  app.post("/api/goals/:id/recalculate", async (req, res) => {
    const goal = await storage.getSalesGoal(Number(req.params.id));
    if (!goal) return res.status(404).json({ message: "Not found" });
    let currentValue = 0;
    const start = new Date(goal.periodStart);
    const end = new Date(goal.periodEnd);

    if (goal.type === "deals_won") {
      const allDeals = await storage.listDeals();
      currentValue = allDeals.filter(d => d.stage === "won" && d.actualCloseDate && new Date(d.actualCloseDate) >= start && new Date(d.actualCloseDate) <= end).length;
    } else if (goal.type === "revenue") {
      const allDeals = await storage.listDeals();
      currentValue = allDeals.filter(d => d.stage === "won" && d.actualCloseDate && new Date(d.actualCloseDate) >= start && new Date(d.actualCloseDate) <= end)
        .reduce((sum, d) => sum + (parseFloat(d.value || "0") || 0), 0);
    } else if (goal.type === "activities") {
      const allActivities = await storage.listActivities();
      currentValue = allActivities.filter(a => {
        if (goal.activityType && a.activityType !== goal.activityType) return false;
        const aDate = new Date(a.createdAt);
        return aDate >= start && aDate <= end;
      }).length;
    }

    const status = currentValue >= goal.targetValue ? "completed" : (new Date() > end ? "missed" : "active");
    const updated = await storage.updateSalesGoal(goal.id, { currentValue, status });
    res.json(updated);
  });

  // ==================== Pipedrive: Custom Activity Types ====================
  app.get("/api/custom-activity-types", async (req, res) => {
    const workspaceId = await getActiveWorkspaceId(req);
    const types = await storage.listCustomActivityTypes(workspaceId);
    res.json(types);
  });

  app.post("/api/custom-activity-types", async (req, res) => {
    const workspaceId = await getActiveWorkspaceId(req);
    const actType = await storage.createCustomActivityType({ ...req.body, workspaceId });
    res.status(201).json(actType);
  });

  app.patch("/api/custom-activity-types/:id", async (req, res) => {
    const actType = await storage.updateCustomActivityType(Number(req.params.id), req.body);
    res.json(actType);
  });

  app.delete("/api/custom-activity-types/:id", async (req, res) => {
    await storage.deleteCustomActivityType(Number(req.params.id));
    res.status(204).end();
  });

  // ==================== Pipedrive: Deal Value Auto-Calculation ====================
  app.post("/api/deals/:id/recalculate-value", async (req, res) => {
    const dealId = Number(req.params.id);
    const deal = await storage.getDeal(dealId);
    if (!deal) return res.status(404).json({ message: "Not found" });
    const allQuotes = await storage.listQuotes(dealId);
    let totalValue = 0;
    for (const quote of allQuotes) {
      const lineItems = await storage.listQuoteLineItems(quote.id);
      totalValue += lineItems.reduce((sum, li) => sum + (li.quantity || 1) * (parseFloat(li.unitPrice || "0") || 0), 0);
    }
    const updated = await storage.updateDeal(dealId, { value: String(totalValue) });
    res.json(updated);
  });

  // ==================== Webhooks & HTTP Nodes ====================
  app.all("/webhook/:path", handleIncomingWebhook);

  app.get("/api/webhooks", requireAuth, async (req, res) => {
    const workspaceId = Number(req.query.workspaceId);
    if (workspaceId) {
      const result = await storage.listWebhooksByWorkspace(workspaceId);
      return res.json(result);
    }
    const result = await storage.listWebhooks();
    res.json(result);
  });

  app.get("/api/webhooks/:id", requireAuth, async (req, res) => {
    const webhook = await storage.getWebhook(Number(req.params.id));
    if (!webhook) return res.status(404).json({ message: "Not found" });
    res.json(webhook);
  });

  app.post("/api/webhooks", requireAuth, async (req, res) => {
    try {
      const iri = `urn:pw:Webhook:${crypto.randomBytes(8).toString("hex")}`;
      const data: any = { ...req.body, graphNodeIri: iri, createdBy: (req.user as any)?.id };
      if (data.direction === "incoming" && !data.path) {
        data.path = crypto.randomBytes(16).toString("hex");
      }
      const webhook = await storage.createWebhook(data);
      await storage.createNode({ iri, label: `Webhook: ${webhook.name || webhook.url}`, type: "Webhook", description: `${webhook.direction} - Events: ${webhook.events?.join(", ")}`, domainModule: "pw-crm", data: { webhookId: webhook.id } });
      res.status(201).json(webhook);
    } catch (err: any) {
      console.error("[WEBHOOK] Create error:", err.message);
      res.status(500).json({ message: err.message });
    }
  });

  app.patch("/api/webhooks/:id", requireAuth, async (req, res) => {
    const webhook = await storage.updateWebhook(Number(req.params.id), req.body);
    res.json(webhook);
  });

  app.delete("/api/webhooks/:id", requireAuth, async (req, res) => {
    await storage.deleteWebhook(Number(req.params.id));
    res.status(204).end();
  });

  app.get("/api/webhooks/:id/deliveries", requireAuth, async (req, res) => {
    const deliveries = await storage.listWebhookDeliveries(Number(req.params.id));
    res.json(deliveries);
  });

  app.post("/api/webhooks/:id/test", requireAuth, async (req, res) => {
    try {
      const webhook = await storage.getWebhook(Number(req.params.id));
      if (!webhook) return res.status(404).json({ message: "Not found" });
      if (webhook.direction === "incoming") {
        return res.json({ message: "Incoming webhooks are tested by sending data to their URL", url: `/webhook/${webhook.path}` });
      }
      const samplePayload = req.body.payload || { test: true, timestamp: new Date().toISOString(), message: "Test webhook from Powerweave" };
      await fireWebhook(webhook.id, "test", samplePayload);
      res.json({ message: "Test webhook fired", webhookId: webhook.id });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/webhooks/:id/retry/:deliveryId", requireAuth, async (req, res) => {
    try {
      const webhook = await storage.getWebhook(Number(req.params.id));
      if (!webhook) return res.status(404).json({ message: "Not found" });
      const deliveries = await storage.listWebhookDeliveries(webhook.id);
      const delivery = deliveries.find((d: any) => d.id === Number(req.params.deliveryId));
      if (!delivery) return res.status(404).json({ message: "Delivery not found" });
      await fireWebhook(webhook.id, delivery.event, delivery.payload || {});
      res.json({ message: "Retry initiated" });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.get("/api/webhook-tables", requireAuth, async (_req, res) => {
    const tables = await storage.listTableRegistry();
    res.json(tables);
  });

  app.get("/api/webhook-tables/:tableName/fields", requireAuth, async (req, res) => {
    const entry = await storage.getTableRegistry(req.params.tableName);
    if (!entry) return res.status(404).json({ message: "Table not found in registry" });
    res.json(entry);
  });

  // ==================== Pipedrive: Custom Reports ====================
  app.get("/api/custom-reports", async (req, res) => {
    const workspaceId = await getActiveWorkspaceId(req);
    const result = await storage.listCustomReports(workspaceId);
    res.json(result);
  });

  app.get("/api/custom-reports/:id", async (req, res) => {
    const report = await storage.getCustomReport(Number(req.params.id));
    if (!report) return res.status(404).json({ message: "Not found" });
    res.json(report);
  });

  app.post("/api/custom-reports", async (req, res) => {
    const iri = `urn:pw:CustomReport:${crypto.randomBytes(8).toString("hex")}`;
    const workspaceId = await getActiveWorkspaceId(req);
    const report = await storage.createCustomReport({ ...req.body, workspaceId });
    await storage.createNode({ iri, label: report.title, type: "CustomReport", description: `${report.reportType} report: ${report.chartType}`, domainModule: "pw-crm", data: { customReportId: report.id } });
    res.status(201).json(report);
  });

  app.patch("/api/custom-reports/:id", async (req, res) => {
    const report = await storage.updateCustomReport(Number(req.params.id), req.body);
    res.json(report);
  });

  app.delete("/api/custom-reports/:id", async (req, res) => {
    await storage.deleteCustomReport(Number(req.params.id));
    res.status(204).end();
  });

  app.get("/api/custom-reports/:id/run", async (req, res) => {
    const report = await storage.getCustomReport(Number(req.params.id));
    if (!report) return res.status(404).json({ message: "Not found" });
    const filters = (report.filters || {}) as Record<string, any>;
    let data: any[] = [];

    if (report.reportType === "deals") {
      const allDeals = await storage.listDeals();
      data = allDeals.filter(d => {
        if (filters.stage && d.stage !== filters.stage) return false;
        if (filters.pipelineId && d.pipelineId !== filters.pipelineId) return false;
        return true;
      });
    } else if (report.reportType === "activities") {
      const allActivities = await storage.listActivities();
      data = allActivities.filter(a => {
        if (filters.type && a.activityType !== filters.type) return false;
        return true;
      });
    } else if (report.reportType === "contacts") {
      const allContacts = await storage.listContacts();
      data = allContacts;
    } else if (report.reportType === "revenue") {
      const allDeals = await storage.listDeals();
      data = allDeals.filter(d => d.stage === "won");
    }

    const grouped: Record<string, any[]> = {};
    if (report.groupBy) {
      data.forEach(item => {
        const key = String((item as any)[report.groupBy!] || "other");
        if (!grouped[key]) grouped[key] = [];
        grouped[key].push(item);
      });
    }

    const metrics: Record<string, number> = {};
    (report.metrics || ["count"]).forEach((m: string) => {
      if (m === "count") metrics.count = data.length;
      if (m === "sum_value") metrics.sum_value = data.reduce((s, d) => s + (parseFloat((d as any).value || "0") || 0), 0);
      if (m === "avg_value") metrics.avg_value = data.length > 0 ? data.reduce((s, d) => s + (parseFloat((d as any).value || "0") || 0), 0) / data.length : 0;
    });

    res.json({ reportId: report.id, title: report.title, totalRecords: data.length, metrics, grouped: report.groupBy ? grouped : undefined, data: data.slice(0, 100) });
  });

  // ==================== Pipedrive: Dashboards ====================
  app.get("/api/dashboards", async (req, res) => {
    const workspaceId = await getActiveWorkspaceId(req);
    const result = await storage.listDashboards(workspaceId);
    res.json(result);
  });

  app.get("/api/dashboards/:id", async (req, res) => {
    const dashboard = await storage.getDashboard(Number(req.params.id));
    if (!dashboard) return res.status(404).json({ message: "Not found" });
    res.json(dashboard);
  });

  app.post("/api/dashboards", async (req, res) => {
    const iri = `urn:pw:PipedriveDashboard:${crypto.randomBytes(8).toString("hex")}`;
    const workspaceId = await getActiveWorkspaceId(req);
    const dashboard = await storage.createDashboard({ ...req.body, workspaceId });
    await storage.createNode({ iri, label: dashboard.name, type: "PipedriveDashboard", description: dashboard.description || "", domainModule: "pw-crm", data: { dashboardId: dashboard.id } });
    res.status(201).json(dashboard);
  });

  app.patch("/api/dashboards/:id", async (req, res) => {
    const dashboard = await storage.updateDashboard(Number(req.params.id), req.body);
    res.json(dashboard);
  });

  app.delete("/api/dashboards/:id", async (req, res) => {
    await storage.deleteDashboard(Number(req.params.id));
    res.status(204).end();
  });

  // ==================== Mailchimp: Campaign Actions ====================
  app.post("/api/campaigns/:id/actions/send", async (req, res) => {
    const campaign = await storage.getCampaign(Number(req.params.id));
    if (!campaign) return res.status(404).json({ message: "Campaign not found" });
    const updated = await storage.updateCampaign(campaign.id, { status: "active", sentAt: new Date() });
    res.json(updated);
  });

  app.post("/api/campaigns/:id/actions/schedule", async (req, res) => {
    const campaign = await storage.getCampaign(Number(req.params.id));
    if (!campaign) return res.status(404).json({ message: "Campaign not found" });
    const { scheduledAt } = req.body;
    if (!scheduledAt) return res.status(400).json({ message: "scheduledAt is required" });
    const updated = await storage.updateCampaign(campaign.id, { status: "scheduled", scheduledAt: new Date(scheduledAt) });
    res.json(updated);
  });

  app.post("/api/campaigns/:id/actions/unschedule", async (req, res) => {
    const campaign = await storage.getCampaign(Number(req.params.id));
    if (!campaign) return res.status(404).json({ message: "Campaign not found" });
    const updated = await storage.updateCampaign(campaign.id, { status: "draft", scheduledAt: null });
    res.json(updated);
  });

  app.post("/api/campaigns/:id/actions/pause", async (req, res) => {
    const campaign = await storage.getCampaign(Number(req.params.id));
    if (!campaign) return res.status(404).json({ message: "Campaign not found" });
    const updated = await storage.updateCampaign(campaign.id, { status: "paused" });
    res.json(updated);
  });

  app.post("/api/campaigns/:id/actions/resume", async (req, res) => {
    const campaign = await storage.getCampaign(Number(req.params.id));
    if (!campaign) return res.status(404).json({ message: "Campaign not found" });
    const updated = await storage.updateCampaign(campaign.id, { status: "active" });
    res.json(updated);
  });

  app.post("/api/campaigns/:id/actions/replicate", async (req, res) => {
    const campaign = await storage.getCampaign(Number(req.params.id));
    if (!campaign) return res.status(404).json({ message: "Campaign not found" });
    const { id, createdAt, updatedAt, graphNodeIri, sentAt, scheduledAt, ...rest } = campaign as any;
    const iri = `urn:pw:Campaign:${crypto.randomBytes(8).toString("hex")}`;
    const copy = await storage.createCampaign({ ...rest, name: `${campaign.name} (Copy)`, status: "draft", graphNodeIri: iri });
    await storage.createNode({ iri, label: copy.name, type: "Campaign", description: `Replicated from campaign ${campaign.id}`, domainModule: "pw-crm", data: { campaignId: copy.id } });
    if (campaign.graphNodeIri) {
      await storage.createEdge({ fromNodeIri: iri, toNodeIri: campaign.graphNodeIri, predicate: "campaignReplicatedFrom", layer: 5, domainModule: "pw-crm" });
    }
    res.status(201).json(copy);
  });

  app.post("/api/campaigns/:id/actions/test", async (req, res) => {
    const campaign = await storage.getCampaign(Number(req.params.id));
    if (!campaign) return res.status(404).json({ message: "Campaign not found" });
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: "email is required" });
    res.json({ message: `Test email queued for ${email}`, campaignId: campaign.id, testEmail: email });
  });

  app.post("/api/campaigns/:id/actions/create-resend", async (req, res) => {
    const campaign = await storage.getCampaign(Number(req.params.id));
    if (!campaign) return res.status(404).json({ message: "Campaign not found" });
    const { id, createdAt, updatedAt, graphNodeIri, sentAt, scheduledAt, ...rest } = campaign as any;
    const iri = `urn:pw:Campaign:${crypto.randomBytes(8).toString("hex")}`;
    const resend = await storage.createCampaign({ ...rest, name: `${campaign.name} (Resend to Non-Openers)`, status: "draft", graphNodeIri: iri });
    await storage.createNode({ iri, label: resend.name, type: "Campaign", description: `Resend for non-openers of campaign ${campaign.id}`, domainModule: "pw-crm", data: { campaignId: resend.id, originalCampaignId: campaign.id } });
    res.status(201).json(resend);
  });

  // ==================== Mailchimp: Campaign Reports ====================
  app.get("/api/campaigns/:id/report", async (req, res) => {
    const campaign = await storage.getCampaign(Number(req.params.id));
    if (!campaign) return res.status(404).json({ message: "Campaign not found" });
    const allEmails = await storage.listEmailMessages({ companyId: undefined, contactId: undefined, status: undefined });
    const campaignEmails = allEmails.filter((e: any) => e.campaignId === campaign.id);
    const sent = campaignEmails.length;
    const opened = campaignEmails.filter((e: any) => e.openedAt).length;
    const clicked = campaignEmails.filter((e: any) => e.clickedAt).length;
    const bounced = campaignEmails.filter((e: any) => e.bouncedAt).length;
    const replied = campaignEmails.filter((e: any) => e.repliedAt).length;
    const delivered = sent - bounced;
    res.json({
      campaignId: campaign.id,
      campaignName: campaign.name,
      sent,
      delivered,
      opened,
      clicked,
      bounced,
      replied,
      openRate: delivered > 0 ? (opened / delivered * 100).toFixed(2) : "0.00",
      clickRate: delivered > 0 ? (clicked / delivered * 100).toFixed(2) : "0.00",
      bounceRate: sent > 0 ? (bounced / sent * 100).toFixed(2) : "0.00",
      clickToOpenRate: opened > 0 ? (clicked / opened * 100).toFixed(2) : "0.00",
    });
  });

  app.get("/api/campaigns/:id/report/click-details", async (req, res) => {
    const events = await storage.listEngagementEvents();
    const clickEvents = events.filter((e: any) => e.campaignId === Number(req.params.id) && e.eventType === "click");
    const linkCounts: Record<string, number> = {};
    clickEvents.forEach((e: any) => {
      const url = (e.data as any)?.url || "unknown";
      linkCounts[url] = (linkCounts[url] || 0) + 1;
    });
    res.json({ campaignId: Number(req.params.id), clicks: linkCounts });
  });

  app.get("/api/campaigns/:id/report/open-activity", async (req, res) => {
    const allEmails = await storage.listEmailMessages({});
    const campaignEmails = allEmails.filter((e: any) => e.campaignId === Number(req.params.id) && e.openedAt);
    const byDay: Record<string, number> = {};
    campaignEmails.forEach((e: any) => {
      const day = new Date(e.openedAt).toISOString().split("T")[0];
      byDay[day] = (byDay[day] || 0) + 1;
    });
    res.json({ campaignId: Number(req.params.id), opensByDay: byDay });
  });

  app.get("/api/campaigns/:id/report/recipients", async (req, res) => {
    const allEmails = await storage.listEmailMessages({});
    const campaignEmails = allEmails.filter((e: any) => e.campaignId === Number(req.params.id));
    const recipients = campaignEmails.map((e: any) => ({
      emailId: e.id,
      contactId: e.contactId,
      toEmail: e.toEmail,
      status: e.status,
      openedAt: e.openedAt,
      clickedAt: e.clickedAt,
      bouncedAt: e.bouncedAt,
    }));
    res.json({ campaignId: Number(req.params.id), recipients });
  });

  // ==================== Mailchimp: Audience Reports ====================
  app.get("/api/audience/growth", async (_req, res) => {
    const allContacts = await storage.listContacts();
    const byDay: Record<string, number> = {};
    allContacts.forEach((c: any) => {
      const day = new Date(c.createdAt).toISOString().split("T")[0];
      byDay[day] = (byDay[day] || 0) + 1;
    });
    res.json({ totalContacts: allContacts.length, growthByDay: byDay });
  });

  app.get("/api/audience/engagement", async (_req, res) => {
    const allContacts = await storage.listContacts();
    const events = await storage.listEngagementEvents();
    const contactsWithEngagement = new Set(events.map((e: any) => e.contactId));
    const active = allContacts.filter((c: any) => contactsWithEngagement.has(c.id)).length;
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const newContacts = allContacts.filter((c: any) => new Date(c.createdAt) >= thirtyDaysAgo).length;
    res.json({ total: allContacts.length, active, inactive: allContacts.length - active, newLast30Days: newContacts });
  });

  app.get("/api/campaigns/compare", async (req, res) => {
    const ids = String(req.query.ids || "").split(",").map(Number).filter(Boolean);
    if (ids.length < 2) return res.status(400).json({ message: "Provide at least 2 campaign ids" });
    const results = [];
    for (const id of ids) {
      const campaign = await storage.getCampaign(id);
      if (!campaign) continue;
      const allEmails = await storage.listEmailMessages({});
      const cEmails = allEmails.filter((e: any) => e.campaignId === id);
      const sent = cEmails.length;
      const opened = cEmails.filter((e: any) => e.openedAt).length;
      const clicked = cEmails.filter((e: any) => e.clickedAt).length;
      const bounced = cEmails.filter((e: any) => e.bouncedAt).length;
      const delivered = sent - bounced;
      results.push({
        campaignId: id,
        campaignName: campaign.name,
        sent, delivered, opened, clicked, bounced,
        openRate: delivered > 0 ? (opened / delivered * 100).toFixed(2) : "0.00",
        clickRate: delivered > 0 ? (clicked / delivered * 100).toFixed(2) : "0.00",
      });
    }
    res.json({ comparisons: results });
  });

  // ==================== Mailchimp: Landing Pages ====================
  app.get("/api/landing-pages", async (req, res) => {
    const workspaceId = await getActiveWorkspaceId(req);
    const result = await storage.listLandingPages(workspaceId);
    res.json(result);
  });

  app.get("/api/landing-pages/:id", async (req, res) => {
    const page = await storage.getLandingPage(Number(req.params.id));
    if (!page) return res.status(404).json({ message: "Not found" });
    res.json(page);
  });

  app.post("/api/landing-pages", async (req, res) => {
    const iri = `urn:pw:LandingPage:${crypto.randomBytes(8).toString("hex")}`;
    const workspaceId = await getActiveWorkspaceId(req);
    const page = await storage.createLandingPage({ ...req.body, workspaceId, graphNodeIri: iri });
    await storage.createNode({ iri, label: page.title, type: "LandingPage", description: page.description || "", domainModule: "pw-crm", data: { landingPageId: page.id } });
    res.status(201).json(page);
  });

  app.patch("/api/landing-pages/:id", async (req, res) => {
    const page = await storage.updateLandingPage(Number(req.params.id), req.body);
    res.json(page);
  });

  app.delete("/api/landing-pages/:id", async (req, res) => {
    await storage.deleteLandingPage(Number(req.params.id));
    res.status(204).end();
  });

  app.post("/api/landing-pages/:id/publish", async (req, res) => {
    const page = await storage.getLandingPage(Number(req.params.id));
    if (!page) return res.status(404).json({ message: "Not found" });
    const publishedUrl = `/lp/${page.slug}`;
    const updated = await storage.updateLandingPage(page.id, { status: "published", publishedUrl });
    res.json(updated);
  });

  app.post("/api/landing-pages/:id/unpublish", async (req, res) => {
    const page = await storage.getLandingPage(Number(req.params.id));
    if (!page) return res.status(404).json({ message: "Not found" });
    const updated = await storage.updateLandingPage(page.id, { status: "draft", publishedUrl: null });
    res.json(updated);
  });

  app.get("/api/landing-pages/slug/:slug/view", async (req, res) => {
    const pages = await storage.listLandingPages();
    const page = pages.find((p: any) => p.slug === req.params.slug);
    if (!page || page.status !== "published") return res.status(404).json({ message: "Not found" });
    await storage.updateLandingPage(page.id, { viewCount: (page.viewCount || 0) + 1 });
    res.json({ html: page.htmlContent, css: page.cssContent, title: page.title });
  });

  app.post("/api/landing-pages/slug/:slug/convert", async (req, res) => {
    const pages = await storage.listLandingPages();
    const page = pages.find((p: any) => p.slug === req.params.slug);
    if (!page) return res.status(404).json({ message: "Not found" });
    await storage.updateLandingPage(page.id, { conversionCount: (page.conversionCount || 0) + 1 });
    res.json({ message: "Conversion recorded" });
  });

  // ==================== Mailchimp: Customer Journeys ====================
  app.get("/api/customer-journeys", async (req, res) => {
    const workspaceId = await getActiveWorkspaceId(req);
    const result = await storage.listCustomerJourneys(workspaceId);
    res.json(result);
  });

  app.get("/api/customer-journeys/:id", async (req, res) => {
    const journey = await storage.getCustomerJourney(Number(req.params.id));
    if (!journey) return res.status(404).json({ message: "Not found" });
    const steps = await storage.listJourneySteps(journey.id);
    res.json({ ...journey, steps });
  });

  app.post("/api/customer-journeys", async (req, res) => {
    const iri = `urn:pw:CustomerJourney:${crypto.randomBytes(8).toString("hex")}`;
    const workspaceId = await getActiveWorkspaceId(req);
    const journey = await storage.createCustomerJourney({ ...req.body, workspaceId, graphNodeIri: iri });
    await storage.createNode({ iri, label: journey.name, type: "CustomerJourney", description: journey.description || "", domainModule: "pw-crm", data: { journeyId: journey.id } });
    res.status(201).json(journey);
  });

  app.patch("/api/customer-journeys/:id", async (req, res) => {
    const journey = await storage.updateCustomerJourney(Number(req.params.id), req.body);
    res.json(journey);
  });

  app.delete("/api/customer-journeys/:id", async (req, res) => {
    await storage.deleteCustomerJourney(Number(req.params.id));
    res.status(204).end();
  });

  app.post("/api/customer-journeys/:id/activate", async (req, res) => {
    const journey = await storage.getCustomerJourney(Number(req.params.id));
    if (!journey) return res.status(404).json({ message: "Not found" });
    const updated = await storage.updateCustomerJourney(journey.id, { status: "active" });
    res.json(updated);
  });

  app.post("/api/customer-journeys/:id/pause", async (req, res) => {
    const journey = await storage.getCustomerJourney(Number(req.params.id));
    if (!journey) return res.status(404).json({ message: "Not found" });
    const updated = await storage.updateCustomerJourney(journey.id, { status: "paused" });
    res.json(updated);
  });

  app.post("/api/customer-journeys/journeys/:journeyId/steps/:stepId/actions/trigger", async (req, res) => {
    const journey = await storage.getCustomerJourney(Number(req.params.journeyId));
    if (!journey) return res.status(404).json({ message: "Journey not found" });
    const { contactEmail } = req.body;
    if (!contactEmail) return res.status(400).json({ message: "contactEmail is required" });
    if (journey.graphNodeIri) {
      const contactIri = stableIri("Contact", contactEmail);
      await storage.createEdge({ fromNodeIri: journey.graphNodeIri, toNodeIri: contactIri, predicate: "journeyEnrollsContact", layer: 5, domainModule: "pw-crm" });
    }
    res.json({ message: `Contact ${contactEmail} enrolled in journey step ${req.params.stepId}`, journeyId: journey.id, stepId: Number(req.params.stepId) });
  });

  // ==================== Mailchimp: Journey Steps ====================
  app.get("/api/customer-journeys/:id/steps", async (req, res) => {
    const steps = await storage.listJourneySteps(Number(req.params.id));
    res.json(steps);
  });

  app.post("/api/customer-journeys/:id/steps", async (req, res) => {
    const step = await storage.createJourneyStep({ ...req.body, journeyId: Number(req.params.id) });
    const journey = await storage.getCustomerJourney(Number(req.params.id));
    if (journey?.graphNodeIri) {
      const stepIri = `urn:pw:JourneyStep:${crypto.randomBytes(8).toString("hex")}`;
      await storage.createNode({ iri: stepIri, label: `${step.stepType} step`, type: "JourneyStep", description: JSON.stringify(step.stepConfig), domainModule: "pw-crm", data: { stepId: step.id, journeyId: step.journeyId } });
      await storage.createEdge({ fromNodeIri: journey.graphNodeIri, toNodeIri: stepIri, predicate: "hasJourneyStep", layer: 5, domainModule: "pw-crm" });
    }
    res.status(201).json(step);
  });

  app.patch("/api/customer-journeys/:journeyId/steps/:stepId", async (req, res) => {
    const step = await storage.updateJourneyStep(Number(req.params.stepId), req.body);
    res.json(step);
  });

  app.delete("/api/customer-journeys/:journeyId/steps/:stepId", async (req, res) => {
    await storage.deleteJourneyStep(Number(req.params.stepId));
    res.status(204).end();
  });

  // ==================== Mailchimp: Tags ====================
  app.get("/api/tags", async (req, res) => {
    const workspaceId = await getActiveWorkspaceId(req);
    const result = await storage.listTags(workspaceId);
    res.json(result);
  });

  app.get("/api/tags/:id", async (req, res) => {
    const tag = await storage.getTag(Number(req.params.id));
    if (!tag) return res.status(404).json({ message: "Not found" });
    res.json(tag);
  });

  app.post("/api/tags", async (req, res) => {
    const workspaceId = await getActiveWorkspaceId(req);
    const tag = await storage.createTag({ ...req.body, workspaceId });
    res.status(201).json(tag);
  });

  app.patch("/api/tags/:id", async (req, res) => {
    const tag = await storage.updateTag(Number(req.params.id), req.body);
    res.json(tag);
  });

  app.delete("/api/tags/:id", async (req, res) => {
    await storage.deleteTag(Number(req.params.id));
    res.status(204).end();
  });

  // ==================== Mailchimp: Contact Tags ====================
  app.get("/api/contacts/:id/tags", async (req, res) => {
    const contactTagList = await storage.listContactTags(Number(req.params.id));
    const allTags = await storage.listTags();
    const tagMap = new Map(allTags.map((t: any) => [t.id, t]));
    const enriched = contactTagList.map((ct: any) => ({ ...ct, tag: tagMap.get(ct.tagId) }));
    res.json(enriched);
  });

  app.post("/api/contacts/:id/tags", async (req, res) => {
    const { tagId } = req.body;
    if (!tagId) return res.status(400).json({ message: "tagId is required" });
    const result = await storage.addContactTag({ contactId: Number(req.params.id), tagId });
    const contact = await storage.getContact(Number(req.params.id));
    if (contact?.graphNodeIri) {
      const tag = await storage.getTag(tagId);
      if (tag) {
        await storage.createEdge({ fromNodeIri: contact.graphNodeIri, toNodeIri: stableIri("Tag", tag.name), predicate: "taggedWith", layer: 5, domainModule: "pw-crm" });
      }
    }
    res.status(201).json(result);
  });

  app.delete("/api/contacts/:id/tags/:tagId", async (req, res) => {
    await storage.removeContactTag(Number(req.params.id), Number(req.params.tagId));
    res.status(204).end();
  });

  // ==================== Mailchimp: Interest Groups ====================
  app.get("/api/interest-groups", async (req, res) => {
    const workspaceId = await getActiveWorkspaceId(req);
    const result = await storage.listInterestGroups(workspaceId);
    res.json(result);
  });

  app.get("/api/interest-groups/:id", async (req, res) => {
    const group = await storage.getInterestGroup(Number(req.params.id));
    if (!group) return res.status(404).json({ message: "Not found" });
    res.json(group);
  });

  app.post("/api/interest-groups", async (req, res) => {
    const workspaceId = await getActiveWorkspaceId(req);
    const group = await storage.createInterestGroup({ ...req.body, workspaceId });
    res.status(201).json(group);
  });

  app.patch("/api/interest-groups/:id", async (req, res) => {
    const group = await storage.updateInterestGroup(Number(req.params.id), req.body);
    res.json(group);
  });

  app.delete("/api/interest-groups/:id", async (req, res) => {
    await storage.deleteInterestGroup(Number(req.params.id));
    res.status(204).end();
  });

  // ==================== Mailchimp: Contact Groups ====================
  app.get("/api/contacts/:id/groups", async (req, res) => {
    const contactGroupList = await storage.listContactGroups(Number(req.params.id));
    const allGroups = await storage.listInterestGroups();
    const groupMap = new Map(allGroups.map((g: any) => [g.id, g]));
    const enriched = contactGroupList.map((cg: any) => ({ ...cg, group: groupMap.get(cg.groupId) }));
    res.json(enriched);
  });

  app.post("/api/contacts/:id/groups", async (req, res) => {
    const { groupId } = req.body;
    if (!groupId) return res.status(400).json({ message: "groupId is required" });
    const result = await storage.addContactGroup({ contactId: Number(req.params.id), groupId });
    res.status(201).json(result);
  });

  app.delete("/api/contacts/:id/groups/:groupId", async (req, res) => {
    await storage.removeContactGroup(Number(req.params.id), Number(req.params.groupId));
    res.status(204).end();
  });

  // ==================== Mailchimp: Signup Forms ====================
  app.get("/api/signup-forms", async (req, res) => {
    const workspaceId = await getActiveWorkspaceId(req);
    const result = await storage.listSignupForms(workspaceId);
    res.json(result);
  });

  app.get("/api/signup-forms/:id", async (req, res) => {
    const form = await storage.getSignupForm(Number(req.params.id));
    if (!form) return res.status(404).json({ message: "Not found" });
    res.json(form);
  });

  app.post("/api/signup-forms", async (req, res) => {
    const iri = `urn:pw:SignupForm:${crypto.randomBytes(8).toString("hex")}`;
    const workspaceId = await getActiveWorkspaceId(req);
    const form = await storage.createSignupForm({ ...req.body, workspaceId, graphNodeIri: iri });
    await storage.createNode({ iri, label: form.title, type: "SignupForm", description: `${form.formType} form`, domainModule: "pw-crm", data: { formId: form.id } });
    res.status(201).json(form);
  });

  app.patch("/api/signup-forms/:id", async (req, res) => {
    const form = await storage.updateSignupForm(Number(req.params.id), req.body);
    res.json(form);
  });

  app.delete("/api/signup-forms/:id", async (req, res) => {
    await storage.deleteSignupForm(Number(req.params.id));
    res.status(204).end();
  });

  app.post("/api/signup-forms/:id/submit", async (req, res) => {
    const form = await storage.getSignupForm(Number(req.params.id));
    if (!form) return res.status(404).json({ message: "Form not found" });
    if (!form.isActive) return res.status(400).json({ message: "Form is not active" });
    const contactData = req.body;
    if (!contactData.email && !contactData.name) return res.status(400).json({ message: "At least email or name required" });
    const contactIri = stableIri("Contact", contactData.email || contactData.name);
    const contact = await storage.createContact({
      name: contactData.name || contactData.email,
      email: contactData.email,
      phone: contactData.phone,
      graphNodeIri: contactIri,
    });
    await storage.createNode({ iri: contactIri, label: contact.name, type: "Contact", description: `From signup form: ${form.title}`, domainModule: "pw-crm", data: { contactId: contact.id } });
    if (form.graphNodeIri) {
      await storage.createEdge({ fromNodeIri: form.graphNodeIri, toNodeIri: contactIri, predicate: "formCollectsContact", layer: 5, domainModule: "pw-crm" });
    }
    if (form.autoTags && form.autoTags.length > 0) {
      const allTags = await storage.listTags();
      for (const tagName of form.autoTags) {
        const tag = allTags.find((t: any) => t.name === tagName);
        if (tag) {
          try { await storage.addContactTag({ contactId: contact.id, tagId: tag.id }); } catch {}
        }
      }
    }
    await storage.updateSignupForm(form.id, { submitCount: (form.submitCount || 0) + 1 });
    res.status(201).json({ contact, message: "Contact created from form submission" });
  });

  // ==================== Mailchimp: Connected Apps ====================
  app.get("/api/connected-apps", async (req, res) => {
    const workspaceId = await getActiveWorkspaceId(req);
    const result = await storage.listConnectedApps(workspaceId);
    res.json(result);
  });

  app.get("/api/connected-apps/:id", async (req, res) => {
    const app_ = await storage.getConnectedApp(Number(req.params.id));
    if (!app_) return res.status(404).json({ message: "Not found" });
    res.json(app_);
  });

  app.post("/api/connected-apps", async (req, res) => {
    const iri = `urn:pw:ConnectedApp:${crypto.randomBytes(8).toString("hex")}`;
    const workspaceId = await getActiveWorkspaceId(req);
    const app_ = await storage.createConnectedApp({ ...req.body, workspaceId, graphNodeIri: iri });
    await storage.createNode({ iri, label: app_.appName, type: "ConnectedApp", description: `${app_.appType} integration`, domainModule: "pw-crm", data: { connectedAppId: app_.id } });
    res.status(201).json(app_);
  });

  app.patch("/api/connected-apps/:id", async (req, res) => {
    const app_ = await storage.updateConnectedApp(Number(req.params.id), req.body);
    res.json(app_);
  });

  app.delete("/api/connected-apps/:id", async (req, res) => {
    await storage.deleteConnectedApp(Number(req.params.id));
    res.status(204).end();
  });

  // ==================== Mailchimp: Email Domains (enhanced) ====================
  app.get("/api/email-domains", async (_req, res) => {
    const result = await storage.listEmailDomains();
    res.json(result);
  });

  app.get("/api/email-domains/:id", async (req, res) => {
    const domain = await storage.getEmailDomain(Number(req.params.id));
    if (!domain) return res.status(404).json({ message: "Not found" });
    res.json(domain);
  });

  app.post("/api/email-domains", async (req, res) => {
    const iri = `urn:pw:EmailDomainAuth:${crypto.randomBytes(8).toString("hex")}`;
    const domain = await storage.createEmailDomain({ ...req.body, graphNodeIri: iri });
    await storage.createNode({ iri, label: domain.domainName, type: "EmailDomainAuth", description: `Email domain: ${domain.domainName}`, domainModule: "pw-crm", data: { emailDomainId: domain.id } });
    res.status(201).json(domain);
  });

  app.patch("/api/email-domains/:id", async (req, res) => {
    const domain = await storage.updateEmailDomain(Number(req.params.id), req.body);
    res.json(domain);
  });

  app.delete("/api/email-domains/:id", async (req, res) => {
    await storage.deleteEmailDomain(Number(req.params.id));
    res.status(204).end();
  });

  app.post("/api/email-domains/:id/verify", async (req, res) => {
    const domain = await storage.getEmailDomain(Number(req.params.id));
    if (!domain) return res.status(404).json({ message: "Not found" });
    const updated = await storage.updateEmailDomain(domain.id, { verificationStatus: "verified", verifiedAt: new Date() });
    res.json(updated);
  });

  // ==================== Mailchimp: E-commerce Stores ====================
  app.get("/api/ecommerce/stores", async (req, res) => {
    const workspaceId = await getActiveWorkspaceId(req);
    const result = await storage.listEcommerceStores(workspaceId);
    res.json(result);
  });

  app.get("/api/ecommerce/stores/:id", async (req, res) => {
    const store = await storage.getEcommerceStore(Number(req.params.id));
    if (!store) return res.status(404).json({ message: "Not found" });
    res.json(store);
  });

  app.post("/api/ecommerce/stores", async (req, res) => {
    const iri = `urn:pw:EcommerceStore:${crypto.randomBytes(8).toString("hex")}`;
    const workspaceId = await getActiveWorkspaceId(req);
    const store = await storage.createEcommerceStore({ ...req.body, workspaceId, graphNodeIri: iri });
    await storage.createNode({ iri, label: store.storeName, type: "EcommerceStore", description: `${store.platform} store`, domainModule: "pw-crm", data: { storeId: store.id } });
    res.status(201).json(store);
  });

  app.patch("/api/ecommerce/stores/:id", async (req, res) => {
    const store = await storage.updateEcommerceStore(Number(req.params.id), req.body);
    res.json(store);
  });

  app.delete("/api/ecommerce/stores/:id", async (req, res) => {
    await storage.deleteEcommerceStore(Number(req.params.id));
    res.status(204).end();
  });

  // ==================== Mailchimp: E-commerce Products ====================
  app.get("/api/ecommerce/products", async (req, res) => {
    const storeId = req.query.storeId ? Number(req.query.storeId) : undefined;
    const result = await storage.listEcommerceProducts(storeId);
    res.json(result);
  });

  app.get("/api/ecommerce/products/:id", async (req, res) => {
    const product = await storage.getEcommerceProduct(Number(req.params.id));
    if (!product) return res.status(404).json({ message: "Not found" });
    res.json(product);
  });

  app.post("/api/ecommerce/products", async (req, res) => {
    const iri = `urn:pw:EcommerceProduct:${crypto.randomBytes(8).toString("hex")}`;
    const product = await storage.createEcommerceProduct({ ...req.body, graphNodeIri: iri });
    await storage.createNode({ iri, label: product.name, type: "EcommerceProduct", description: product.description || "", domainModule: "pw-crm", data: { ecommerceProductId: product.id } });
    res.status(201).json(product);
  });

  app.patch("/api/ecommerce/products/:id", async (req, res) => {
    const product = await storage.updateEcommerceProduct(Number(req.params.id), req.body);
    res.json(product);
  });

  app.delete("/api/ecommerce/products/:id", async (req, res) => {
    await storage.deleteEcommerceProduct(Number(req.params.id));
    res.status(204).end();
  });

  // ==================== Mailchimp: E-commerce Orders ====================
  app.get("/api/ecommerce/orders", async (req, res) => {
    const storeId = req.query.storeId ? Number(req.query.storeId) : undefined;
    const contactId = req.query.contactId ? Number(req.query.contactId) : undefined;
    const result = await storage.listEcommerceOrders(storeId, contactId);
    res.json(result);
  });

  app.get("/api/ecommerce/orders/:id", async (req, res) => {
    const order = await storage.getEcommerceOrder(Number(req.params.id));
    if (!order) return res.status(404).json({ message: "Not found" });
    res.json(order);
  });

  app.post("/api/ecommerce/orders", async (req, res) => {
    const iri = `urn:pw:EcommerceOrder:${crypto.randomBytes(8).toString("hex")}`;
    const order = await storage.createEcommerceOrder({ ...req.body, graphNodeIri: iri });
    await storage.createNode({ iri, label: `Order ${order.orderId || order.id}`, type: "EcommerceOrder", description: `${order.orderStatus} - ${order.currency} ${order.totalAmount}`, domainModule: "pw-crm", data: { ecommerceOrderId: order.id } });
    if (order.contactId) {
      const contact = await storage.getContact(order.contactId);
      if (contact?.graphNodeIri) {
        await storage.createEdge({ fromNodeIri: contact.graphNodeIri, toNodeIri: iri, predicate: "placedOrder", layer: 5, domainModule: "pw-crm" });
      }
    }
    res.status(201).json(order);
  });

  app.patch("/api/ecommerce/orders/:id", async (req, res) => {
    const order = await storage.updateEcommerceOrder(Number(req.params.id), req.body);
    res.json(order);
  });

  app.delete("/api/ecommerce/orders/:id", async (req, res) => {
    await storage.deleteEcommerceOrder(Number(req.params.id));
    res.status(204).end();
  });

  // ==================== Mailchimp: Abandoned Carts ====================
  app.get("/api/ecommerce/abandoned-carts", async (req, res) => {
    const storeId = req.query.storeId ? Number(req.query.storeId) : undefined;
    const result = await storage.listAbandonedCarts(storeId);
    res.json(result);
  });

  app.get("/api/ecommerce/abandoned-carts/:id", async (req, res) => {
    const cart = await storage.getAbandonedCart(Number(req.params.id));
    if (!cart) return res.status(404).json({ message: "Not found" });
    res.json(cart);
  });

  app.post("/api/ecommerce/abandoned-carts", async (req, res) => {
    const iri = `urn:pw:AbandonedCart:${crypto.randomBytes(8).toString("hex")}`;
    const cart = await storage.createAbandonedCart({ ...req.body, graphNodeIri: iri });
    await storage.createNode({ iri, label: `Abandoned Cart $${cart.cartTotal || 0}`, type: "AbandonedCart", description: `${(cart.items || []).length} items`, domainModule: "pw-crm", data: { abandonedCartId: cart.id } });
    if (cart.contactId) {
      const contact = await storage.getContact(cart.contactId);
      if (contact?.graphNodeIri) {
        await storage.createEdge({ fromNodeIri: contact.graphNodeIri, toNodeIri: iri, predicate: "abandonedCart", layer: 5, domainModule: "pw-crm" });
      }
    }
    res.status(201).json(cart);
  });

  app.patch("/api/ecommerce/abandoned-carts/:id", async (req, res) => {
    const cart = await storage.updateAbandonedCart(Number(req.params.id), req.body);
    res.json(cart);
  });

  app.delete("/api/ecommerce/abandoned-carts/:id", async (req, res) => {
    await storage.deleteAbandonedCart(Number(req.params.id));
    res.status(204).end();
  });

  app.post("/api/ecommerce/abandoned-carts/:id/send-recovery", async (req, res) => {
    const cart = await storage.getAbandonedCart(Number(req.params.id));
    if (!cart) return res.status(404).json({ message: "Not found" });
    const updated = await storage.updateAbandonedCart(cart.id, { recoveryEmailSent: true });
    res.json({ message: "Recovery email queued", cart: updated });
  });

  app.get("/api/ecommerce/stores/:id/recommendations", async (req, res) => {
    const storeId = Number(req.params.id);
    const contactId = req.query.contactId ? Number(req.query.contactId) : undefined;
    const products = await storage.listEcommerceProducts(storeId);
    if (!contactId) return res.json({ recommendations: products.slice(0, 5) });
    const orders = await storage.listEcommerceOrders(undefined, contactId);
    const purchasedIds = new Set<number>();
    orders.forEach((o: any) => (o.items || []).forEach((i: any) => purchasedIds.add(i.productId)));
    const notPurchased = products.filter((p: any) => !purchasedIds.has(p.id));
    res.json({ recommendations: notPurchased.slice(0, 5), basedOnOrders: orders.length });
  });

  // =======================================
  // Cold Calling Routes
  // =======================================
  app.get("/api/cold-calling/prospects", async (req, res) => {
    const filters: any = {};
    if (req.query.status) filters.status = req.query.status;
    if (req.query.assignedTelecallerId) filters.assignedTelecallerId = req.query.assignedTelecallerId;
    if (req.query.priority) filters.priority = req.query.priority;
    if (req.query.source) filters.source = req.query.source;
    const prospects = await storage.listColdCallProspects(Object.keys(filters).length > 0 ? filters : undefined);
    res.json(prospects);
  });

  app.get("/api/cold-calling/prospects/:id", async (req, res) => {
    const prospect = await storage.getColdCallProspect(Number(req.params.id));
    if (!prospect) return res.status(404).json({ message: "Not found" });
    const calls = await storage.listColdCallLogs(prospect.id);
    res.json({ ...prospect, calls });
  });

  app.post("/api/cold-calling/qualify", async (req, res) => {
    const { contactId, companyId, priority, assignedTelecallerId, notes } = req.body;
    if (!contactId) return res.status(400).json({ message: "contactId required" });
    const existing = await storage.getColdCallProspectByContactId(contactId);
    if (existing) return res.status(409).json({ message: "Contact already in cold calling database", prospect: existing });
    const contact = await storage.getContact(contactId);
    const iri = `urn:pw:ColdCallProspect:${crypto.randomBytes(8).toString("hex")}`;
    const prospect = await storage.createColdCallProspect({
      contactId, companyId: companyId || null, source: "mql_manual", qualifiedBy: "manual",
      scoreAtQualification: contact?.leadScore || 0, priority: priority || "medium",
      assignedTelecallerId: assignedTelecallerId || null, notes: notes || null, graphNodeIri: iri,
    });
    await storage.createNode({ iri, label: contact?.firstName ? `${contact.firstName} ${contact.lastName || ""}`.trim() : `Prospect #${prospect.id}`, type: "ColdCallProspect", description: `Cold call prospect from manual qualification`, domainModule: "pw-crm", data: { coldCallProspectId: prospect.id } });
    res.status(201).json(prospect);
  });

  app.post("/api/cold-calling/auto-qualify", async (req, res) => {
    const { minScore, assignedTelecallerId } = req.body;
    if (!minScore) return res.status(400).json({ message: "minScore required" });
    const allContacts = await storage.listContacts();
    const qualified: any[] = [];
    for (const contact of allContacts) {
      if ((contact.leadScore || 0) >= minScore) {
        const existing = await storage.getColdCallProspectByContactId(contact.id);
        if (!existing) {
          const iri = `urn:pw:ColdCallProspect:${crypto.randomBytes(8).toString("hex")}`;
          const prospect = await storage.createColdCallProspect({
            contactId: contact.id, companyId: contact.companyId || null, source: "mql_auto", qualifiedBy: "auto_score",
            scoreAtQualification: contact.leadScore || 0, assignedTelecallerId: assignedTelecallerId || null, graphNodeIri: iri,
          });
          await storage.createNode({ iri, label: `${contact.firstName || ""} ${contact.lastName || ""}`.trim() || `Prospect #${prospect.id}`, type: "ColdCallProspect", description: `Auto-qualified with score ${contact.leadScore}`, domainModule: "pw-crm", data: { coldCallProspectId: prospect.id } });
          qualified.push(prospect);
        }
      }
    }
    res.json({ qualified: qualified.length, prospects: qualified });
  });

  app.patch("/api/cold-calling/prospects/:id", async (req, res) => {
    const prospect = await storage.updateColdCallProspect(Number(req.params.id), req.body);
    if (!prospect) return res.status(404).json({ message: "Not found" });
    res.json(prospect);
  });

  app.delete("/api/cold-calling/prospects/:id", async (req, res) => {
    await storage.deleteColdCallProspect(Number(req.params.id));
    res.status(204).end();
  });

  app.post("/api/cold-calling/prospects/:id/calls", async (req, res) => {
    const prospectId = Number(req.params.id);
    const prospect = await storage.getColdCallProspect(prospectId);
    if (!prospect) return res.status(404).json({ message: "Prospect not found" });
    const iri = `urn:pw:ColdCallLog:${crypto.randomBytes(8).toString("hex")}`;
    const callBody = { ...req.body };
    if (callBody.callDate) callBody.callDate = new Date(callBody.callDate);
    if (callBody.followUpDate) callBody.followUpDate = new Date(callBody.followUpDate);
    const log = await storage.createColdCallLog({ ...callBody, prospectId, graphNodeIri: iri });
    await storage.createNode({ iri, label: `Call to prospect #${prospectId}`, type: "ColdCallLog", description: `Outcome: ${log.outcome}`, domainModule: "pw-crm", data: { coldCallLogId: log.id } });
    await storage.createEdge({ fromNodeIri: prospect.graphNodeIri, predicate: "hasCallLog", toNodeIri: iri });
    res.status(201).json(log);
  });

  app.get("/api/cold-calling/prospects/:id/calls", async (req, res) => {
    const calls = await storage.listColdCallLogs(Number(req.params.id));
    res.json(calls);
  });

  app.patch("/api/cold-calling/calls/:id", async (req, res) => {
    const log = await storage.updateColdCallLog(Number(req.params.id), req.body);
    if (!log) return res.status(404).json({ message: "Not found" });
    res.json(log);
  });

  app.get("/api/cold-calling/performance", async (req, res) => {
    const telecallerId = req.query.telecallerId as string | undefined;
    const performance = await storage.listTelecallerPerformance(telecallerId);
    res.json(performance);
  });

  app.post("/api/cold-calling/performance/recalculate", async (req, res) => {
    const { telecallerId, periodStart, periodEnd } = req.body;
    if (!telecallerId || !periodStart || !periodEnd) return res.status(400).json({ message: "telecallerId, periodStart, periodEnd required" });
    const result = await storage.recalculateTelecallerPerformance(telecallerId, new Date(periodStart), new Date(periodEnd));
    res.json(result);
  });

  app.get("/api/cold-calling/dashboard", async (req, res) => {
    const allProspects = await storage.listColdCallProspects();
    const statusBreakdown: Record<string, number> = {};
    allProspects.forEach((p: any) => { statusBreakdown[p.status] = (statusBreakdown[p.status] || 0) + 1; });
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekStart = new Date(todayStart); weekStart.setDate(weekStart.getDate() - weekStart.getDay());
    let callsToday = 0, callsThisWeek = 0, connectedToday = 0, meetingsThisWeek = 0;
    for (const p of allProspects) {
      const calls = await storage.listColdCallLogs(p.id);
      calls.forEach((c: any) => {
        const cd = new Date(c.callDate);
        if (cd >= todayStart) { callsToday++; if (["connected", "meeting_booked"].includes(c.outcome)) connectedToday++; }
        if (cd >= weekStart) { callsThisWeek++; if (c.outcome === "meeting_booked") meetingsThisWeek++; }
      });
    }
    res.json({
      totalProspects: allProspects.length, statusBreakdown,
      callsToday, callsThisWeek, connectRateToday: callsToday > 0 ? connectedToday / callsToday : 0,
      meetingsBookedThisWeek: meetingsThisWeek,
    });
  });

  // =======================================
  // Meetings Routes
  // =======================================
  app.get("/api/meetings/prospects", async (req, res) => {
    const filters: any = {};
    if (req.query.status) filters.status = req.query.status;
    if (req.query.meetingType) filters.meetingType = req.query.meetingType;
    if (req.query.assignedRepId) filters.assignedRepId = req.query.assignedRepId;
    const prospects = await storage.listMeetingProspects(Object.keys(filters).length > 0 ? filters : undefined);
    res.json(prospects);
  });

  app.get("/api/meetings/prospects/:id", async (req, res) => {
    const prospect = await storage.getMeetingProspect(Number(req.params.id));
    if (!prospect) return res.status(404).json({ message: "Not found" });
    const meetings = await storage.listMeetingLogs(prospect.id);
    res.json({ ...prospect, meetings });
  });

  app.post("/api/meetings/book-from-cold-call", async (req, res) => {
    const { coldCallProspectId, meetingType, meetingDate, meetingMode, assignedRepId, agenda } = req.body;
    if (!coldCallProspectId) return res.status(400).json({ message: "coldCallProspectId required" });
    const ccProspect = await storage.getColdCallProspect(coldCallProspectId);
    if (!ccProspect) return res.status(404).json({ message: "Cold call prospect not found" });
    const iri = `urn:pw:MeetingProspect:${crypto.randomBytes(8).toString("hex")}`;
    const meetingProspect = await storage.createMeetingProspect({
      coldCallProspectId, contactId: ccProspect.contactId, companyId: ccProspect.companyId,
      meetingType: meetingType || "discovery_call", assignedRepId: assignedRepId || null, graphNodeIri: iri,
    });
    await storage.updateColdCallProspect(coldCallProspectId, { status: "meeting_booked" });
    await storage.createNode({ iri, label: `Meeting: ${meetingType || "discovery_call"}`, type: "MeetingProspect", description: `Meeting booked from cold call prospect #${coldCallProspectId}`, domainModule: "pw-crm", data: { meetingProspectId: meetingProspect.id } });
    if (ccProspect.graphNodeIri) {
      await storage.createEdge({ fromNodeIri: ccProspect.graphNodeIri, predicate: "meetingBookedFrom", toNodeIri: iri });
    }
    if (meetingDate) {
      const logIri = `urn:pw:MeetingLog:${crypto.randomBytes(8).toString("hex")}`;
      const mLog = await storage.createMeetingLog({
        meetingProspectId: meetingProspect.id, repId: assignedRepId || null,
        meetingDate: new Date(meetingDate), meetingMode: meetingMode || "video_call",
        outcome: "scheduled", agenda: agenda || null, graphNodeIri: logIri,
      });
      await storage.createNode({ iri: logIri, label: `Meeting scheduled`, type: "MeetingLog", description: `${meetingMode || "video_call"} meeting`, domainModule: "pw-crm", data: { meetingLogId: mLog.id } });
      await storage.createEdge({ fromNodeIri: iri, predicate: "hasMeetingLog", toNodeIri: logIri });
    }
    res.status(201).json(meetingProspect);
  });

  app.patch("/api/meetings/prospects/:id", async (req, res) => {
    const prospect = await storage.updateMeetingProspect(Number(req.params.id), req.body);
    if (!prospect) return res.status(404).json({ message: "Not found" });
    res.json(prospect);
  });

  app.delete("/api/meetings/prospects/:id", async (req, res) => {
    await storage.deleteMeetingProspect(Number(req.params.id));
    res.status(204).end();
  });

  app.post("/api/meetings/prospects/:id/meetings", async (req, res) => {
    const meetingProspectId = Number(req.params.id);
    const prospect = await storage.getMeetingProspect(meetingProspectId);
    if (!prospect) return res.status(404).json({ message: "Meeting prospect not found" });
    const logIri = `urn:pw:MeetingLog:${crypto.randomBytes(8).toString("hex")}`;
    const body = { ...req.body };
    if (body.meetingDate) body.meetingDate = new Date(body.meetingDate);
    if (body.followUpDate) body.followUpDate = new Date(body.followUpDate);
    const log = await storage.createMeetingLog({ ...body, meetingProspectId, graphNodeIri: logIri });
    await storage.createNode({ iri: logIri, label: `Meeting: ${log.outcome}`, type: "MeetingLog", description: `${log.meetingMode} meeting - ${log.outcome}`, domainModule: "pw-crm", data: { meetingLogId: log.id } });
    if (prospect.graphNodeIri) {
      await storage.createEdge({ fromNodeIri: prospect.graphNodeIri, predicate: "hasMeetingLog", toNodeIri: logIri });
    }
    res.status(201).json(log);
  });

  app.get("/api/meetings/prospects/:id/meetings", async (req, res) => {
    const meetings = await storage.listMeetingLogs(Number(req.params.id));
    res.json(meetings);
  });

  app.patch("/api/meetings/logs/:id", async (req, res) => {
    const log = await storage.updateMeetingLog(Number(req.params.id), req.body);
    if (!log) return res.status(404).json({ message: "Not found" });
    res.json(log);
  });

  app.post("/api/meetings/prospects/:id/request-proposal", async (req, res) => {
    const meetingProspectId = Number(req.params.id);
    const prospect = await storage.getMeetingProspect(meetingProspectId);
    if (!prospect) return res.status(404).json({ message: "Meeting prospect not found" });
    if (prospect.proposalRequested) return res.status(409).json({ message: "Proposal already requested", dealId: prospect.convertedDealId });
    const contact = prospect.contactId ? await storage.getContact(prospect.contactId) : null;
    const dealIri = `urn:pw:Deal:${crypto.randomBytes(8).toString("hex")}`;
    const deal = await storage.createDeal({
      title: contact ? `Proposal for ${contact.firstName || ""} ${contact.lastName || ""}`.trim() : `Proposal from Meeting #${meetingProspectId}`,
      companyId: prospect.companyId || null, contactId: prospect.contactId || null,
      stage: "proposal_requested", graphNodeIri: dealIri,
    });
    await storage.createNode({ iri: dealIri, label: deal.title, type: "Deal", description: "Deal created from proposal request", domainModule: "pw-crm", data: { dealId: deal.id } });
    if (prospect.graphNodeIri) {
      await storage.createEdge({ fromNodeIri: prospect.graphNodeIri, predicate: "proposalCreatedDeal", toNodeIri: dealIri });
    }
    await storage.updateMeetingProspect(meetingProspectId, {
      proposalRequested: true, proposalRequestedAt: new Date(), convertedDealId: deal.id, status: "proposal_requested",
    });
    res.status(201).json({ message: "Proposal requested, deal created", deal, meetingProspect: await storage.getMeetingProspect(meetingProspectId) });
  });

  app.get("/api/meetings/performance", async (req, res) => {
    const repId = req.query.repId as string | undefined;
    const performance = await storage.listRepMeetingPerformance(repId);
    res.json(performance);
  });

  app.post("/api/meetings/performance/recalculate", async (req, res) => {
    const { repId, periodStart, periodEnd } = req.body;
    if (!repId || !periodStart || !periodEnd) return res.status(400).json({ message: "repId, periodStart, periodEnd required" });
    const result = await storage.recalculateRepPerformance(repId, new Date(periodStart), new Date(periodEnd));
    res.json(result);
  });

  app.get("/api/meetings/dashboard", async (req, res) => {
    const allProspects = await storage.listMeetingProspects();
    const now = new Date();
    const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    weekStart.setDate(weekStart.getDate() - weekStart.getDay());
    let meetingsThisWeek = 0, completedThisWeek = 0, noShowsThisWeek = 0, proposalsThisWeek = 0, dealsFromProposals = 0;
    for (const p of allProspects) {
      const logs = await storage.listMeetingLogs(p.id);
      logs.forEach((l: any) => {
        const md = new Date(l.meetingDate);
        if (md >= weekStart) {
          meetingsThisWeek++;
          if (l.outcome === "completed" || l.outcome === "proposal_requested") completedThisWeek++;
          if (l.outcome === "no_show") noShowsThisWeek++;
          if (l.outcome === "proposal_requested") proposalsThisWeek++;
        }
      });
      if (p.convertedDealId) dealsFromProposals++;
    }
    res.json({
      totalProspects: allProspects.length, meetingsThisWeek, completedThisWeek, noShowsThisWeek,
      proposalsThisWeek, dealsFromProposals,
      completionRate: meetingsThisWeek > 0 ? completedThisWeek / meetingsThisWeek : 0,
    });
  });

  return httpServer;
}
