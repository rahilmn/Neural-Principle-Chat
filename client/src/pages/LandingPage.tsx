import { useState, useEffect, useCallback } from "react";
import { Link } from "wouter";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Brain,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Code2,
  Database,
  FileSpreadsheet,
  Filter,
  GitBranch,
  Globe,
  HeadphonesIcon,
  Kanban,
  LayoutGrid,
  LineChart,
  Lock,
  Mail,
  Megaphone,
  MessageSquare,
  Network,
  Pencil,
  Phone,
  Plug,
  RefreshCw,
  Rocket,
  Rss,
  Search,
  Shield,
  ShoppingCart,
  Sparkles,
  Tag,
  Target,
  TrendingUp,
  UserCheck,
  Users,
  Webhook,
  Workflow,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";

const NAV_SECTIONS = [
  { id: "audience", label: "Who It's For" },
  { id: "platform", label: "Platform" },
  { id: "differentiator", label: "Differentiator" },
  { id: "integrations", label: "Integrations" },
  { id: "workflow", label: "How It Works" },
  { id: "security", label: "Security" },
  { id: "outcomes", label: "Outcomes" },
];

const AUDIENCES = [
  {
    icon: TrendingUp,
    title: "Revenue & GTM Leaders",
    color: "text-green-500",
    bg: "bg-green-500/10",
    points: [
      "See exactly why any account was targeted — trace from brand to product to persona",
      "Eliminate phantom pipeline — deals only after real intent, not activity theater",
      "Intelligence stays current as product scope and market learnings evolve",
    ],
  },
  {
    icon: Users,
    title: "Sales & Marketing Teams",
    color: "text-purple-500",
    bg: "bg-purple-500/10",
    points: [
      "Full-funnel execution from first touch through calling, discovery, demo, and deal",
      "AI generates credible outreach grounded in your actual product knowledge",
      "Sequences, campaigns, and cold calling tools built into a single workspace",
    ],
  },
  {
    icon: Code2,
    title: "RevOps & Builders",
    color: "text-cyan-500",
    bg: "bg-cyan-500/10",
    points: [
      "Webhook engine for incoming and outgoing events with retry policies and HMAC auth",
      "REST API across all CRM entities — companies, contacts, deals, activities",
      "CSV import/export, bulk operations, and event-driven automation",
    ],
  },
];

const FEATURE_GROUPS = [
  {
    title: "Database",
    color: "#3b82f6",
    items: [
      { icon: Building2, label: "Companies" },
      { icon: Users, label: "Contacts" },
      { icon: UserCheck, label: "Leads" },
      { icon: Filter, label: "Segments" },
      { icon: LayoutGrid, label: "Lists" },
      { icon: Tag, label: "Tags" },
    ],
  },
  {
    title: "Outreach",
    color: "#8b5cf6",
    items: [
      { icon: Megaphone, label: "Campaigns" },
      { icon: Mail, label: "Sequences" },
      { icon: Pencil, label: "Templates" },
      { icon: Globe, label: "Landing Pages" },
      { icon: FileSpreadsheet, label: "Signup Forms" },
      { icon: Workflow, label: "Journeys" },
    ],
  },
  {
    title: "Sales Ops",
    color: "#f59e0b",
    items: [
      { icon: Kanban, label: "Deals & Pipelines" },
      { icon: Phone, label: "Cold Calling" },
      { icon: Calendar, label: "Meetings" },
      { icon: MessageSquare, label: "Activities" },
      { icon: BookOpen, label: "Tasks" },
      { icon: ShoppingCart, label: "E-commerce" },
    ],
  },
  {
    title: "Intelligence",
    color: "#06b6d4",
    items: [
      { icon: BarChart3, label: "Analytics" },
      { icon: LineChart, label: "Reports" },
      { icon: Target, label: "Lead Scoring" },
      { icon: TrendingUp, label: "Forecasting" },
      { icon: Brain, label: "Knowledge Graph" },
      { icon: HeadphonesIcon, label: "Customer Health" },
    ],
  },
];

const DIFF_ITEMS = [
  {
    title: "Connected knowledge, not flat records",
    desc: "Your product specs, market research, company intelligence, and engagement history are modeled as a connected graph — not isolated spreadsheet rows. Relationships between entities surface insights that static fields never capture.",
    them: "Stores contacts, companies, and deals as independent database rows",
  },
  {
    title: "Targeting you can explain and debug",
    desc: "Every account in every list has a traceable path: brand → product → value claim → ICP → persona. When something isn't working, you can see exactly why an account was selected and adjust the logic — not just re-run a black-box filter.",
    them: "Opaque list filters and static rule engines with no audit trail",
  },
  {
    title: "Intelligence that stays current automatically",
    desc: "As you refine product definitions, update market learnings, or log new engagement, the graph ingests changes and recomputes relevance. Your targeting and messaging improve as a byproduct of doing your work — not as a separate data maintenance task.",
    them: "Data goes stale unless someone manually updates fields and imports",
  },
  {
    title: "Full-funnel from awareness to closed deal",
    desc: "Awareness campaigns, cold calling with prospect qualification, discovery meetings, demo scheduling, deal management, and pipeline tracking — all in one system with shared context. Handoffs between stages are automatic, not manual CSV passes.",
    them: "Useful only after intent already exists — no first-touch or qualification tools",
  },
];

const INTEGRATION_ITEMS = [
  {
    icon: Webhook,
    title: "Incoming Webhooks",
    desc: "Receive data from any external service via unique URLs. Field mapping, auth validation (Basic, API key, HMAC), and auto-write to CRM tables.",
  },
  {
    icon: Zap,
    title: "Outgoing Triggers",
    desc: "Fire webhooks when CRM records are created, updated, or deleted. Custom body templates with variable interpolation and configurable retry policies.",
  },
  {
    icon: Code2,
    title: "REST API",
    desc: "Full CRUD API for all CRM entities — companies, contacts, deals, leads, activities, and more. Build custom integrations or sync with your existing stack.",
  },
  {
    icon: FileSpreadsheet,
    title: "CSV Import & Export",
    desc: "Bulk import companies, contacts, and leads via CSV. Export any entity set for offline analysis or migration.",
  },
  {
    icon: Rss,
    title: "RSS & News Ingestion",
    desc: "Auto-fetch industry news, deduplicate articles, and extract structured entities into the knowledge graph. AI-summarized with source attribution.",
  },
  {
    icon: GitBranch,
    title: "Event-Driven Automation",
    desc: "CRM events (create/update/delete) trigger outgoing HTTP calls with delivery tracking, retry history, and per-delivery audit logs.",
  },
];

const WORKFLOW_STEPS = [
  { num: "01", title: "Define", desc: "Codify your product scope, market ICP, and PMF priorities into structured modules — not freeform notes", color: "#3b82f6" },
  { num: "02", title: "Target", desc: "Build segments from the PMF matrix. Every list has a traceable logic path you can inspect and iterate", color: "#8b5cf6" },
  { num: "03", title: "Execute", desc: "Run campaigns, sequences, and cold calling. AI drafts messaging grounded in your actual product knowledge", color: "#f59e0b" },
  { num: "04", title: "Measure", desc: "Track open rates, deal velocity, conversion by segment, and pipeline health against goals", color: "#10b981" },
  { num: "05", title: "Refine", desc: "Analytics feed back into product and market definitions. Every iteration compounds — the system gets smarter", color: "#ef4444" },
];

const OUTCOMES = [
  { metric: "Fewer wasted touches", desc: "Outbound powered by a living source of truth — not stale lists and generic templates. Relevance scales with volume instead of degrading.", icon: Target },
  { metric: "Shorter time to qualified meeting", desc: "From first touch through cold calling, discovery, and demo — with shared context at every stage. No information loss between handoffs.", icon: Zap },
  { metric: "No phantom pipeline", desc: "Deals only after real intent. Qualification happens through structured stages, not optimistic field entries. Pipeline reflects reality.", icon: CheckCircle2 },
  { metric: "Compounding intelligence", desc: "Every interaction, refinement, and outcome feeds the knowledge graph. Targeting accuracy improves with each iteration, not each manual update.", icon: TrendingUp },
];

export default function LandingPage() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const scrollTo = useCallback((id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <nav
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          scrolled
            ? "bg-background/80 backdrop-blur-xl border-b border-border/50 shadow-lg"
            : "bg-transparent"
        }`}
        data-testid="landing-nav"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <button
            className="flex items-center gap-2 hover:opacity-80 transition-opacity"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            data-testid="link-logo"
          >
            <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center">
              <Network className="h-4.5 w-4.5 text-primary-foreground" />
            </div>
            <span className="text-lg font-semibold font-serif tracking-tight">Juice</span>
          </button>

          <div className="hidden md:flex items-center gap-6">
            {NAV_SECTIONS.map((s) => (
              <button
                key={s.id}
                onClick={() => scrollTo(s.id)}
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                data-testid={`link-nav-${s.id}`}
              >
                {s.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <Link href="/auth">
              <Button variant="ghost" size="sm" className="text-sm" data-testid="link-login">
                Log In
              </Button>
            </Link>
            <Link href="/auth">
              <Button size="sm" className="text-sm" data-testid="link-signup">
                Sign Up
              </Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* ── Hero ── */}
      <section className="relative pt-32 pb-24 px-4 sm:px-6 overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full bg-primary/5 blur-[120px]" />
          <div className="absolute bottom-1/4 right-1/4 w-80 h-80 rounded-full bg-accent/5 blur-[120px]" />
        </div>

        <div className="relative max-w-4xl mx-auto text-center space-y-8">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-border/50 bg-muted/30 text-xs text-muted-foreground">
            <Sparkles className="h-3 w-3 text-primary" />
            B2B CRM with a knowledge graph backbone
          </div>

          <h1
            className="text-4xl sm:text-5xl lg:text-6xl font-serif font-bold tracking-tight leading-[1.1]"
            data-testid="text-hero-heading"
          >
            <span className="text-foreground">Stop scaling activity.</span>
            <br />
            <span className="bg-gradient-to-r from-primary via-primary to-accent bg-clip-text text-transparent">
              Start scaling relevance.
            </span>
          </h1>

          <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            B2B teams waste pipeline on stale data, generic messaging, and targeting they can't explain.
            Juice unifies your product knowledge, market intelligence, and execution into one system —
            so outreach gets more relevant with every iteration.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4">
            <Link href="/auth">
              <Button size="lg" className="text-base px-8 gap-2" data-testid="button-hero-signup">
                Start Free
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Button
              variant="outline"
              size="lg"
              className="text-base px-8"
              onClick={() => scrollTo("platform")}
              data-testid="button-hero-learn"
            >
              See the Platform
            </Button>
          </div>
        </div>
      </section>

      {/* ── Who It's For ── */}
      <section id="audience" className="py-24 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto space-y-12">
          <div className="text-center space-y-4">
            <h2
              className="text-3xl sm:text-4xl font-serif font-bold"
              data-testid="text-audience-heading"
            >
              Built for B2B teams running multi-product outbound
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Whether you own the strategy, execute the funnel, or build the infrastructure —
              Juice gives you a shared system of record that connects all three.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {AUDIENCES.map((a, i) => (
              <div
                key={i}
                className="rounded-xl border border-border/50 bg-card/50 backdrop-blur-sm p-6 space-y-4 hover:border-primary/20 transition-colors"
                data-testid={`card-audience-${i}`}
              >
                <div className={`h-10 w-10 rounded-lg ${a.bg} flex items-center justify-center`}>
                  <a.icon className={`h-5 w-5 ${a.color}`} />
                </div>
                <h3 className="text-base font-semibold font-serif">{a.title}</h3>
                <ul className="space-y-2.5">
                  {a.points.map((p, j) => (
                    <li key={j} className="flex items-start gap-2 text-sm text-muted-foreground">
                      <ChevronRight className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Platform Capabilities ── */}
      <section id="platform" className="py-24 px-4 sm:px-6 bg-muted/20">
        <div className="max-w-6xl mx-auto space-y-12">
          <div className="text-center space-y-4">
            <h2
              className="text-3xl sm:text-4xl font-serif font-bold"
              data-testid="text-platform-heading"
            >
              Everything you need to run the funnel — in one place
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Companies, contacts, deals, pipelines, campaigns, sequences, cold calling, meetings,
              analytics, and a knowledge graph that connects all of it.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {FEATURE_GROUPS.map((group) => (
              <div
                key={group.title}
                className="rounded-xl border border-border/50 bg-card/50 backdrop-blur-sm p-5 space-y-4"
                data-testid={`card-features-${group.title.toLowerCase()}`}
              >
                <h3
                  className="text-sm font-semibold uppercase tracking-wider"
                  style={{ color: group.color }}
                >
                  {group.title}
                </h3>
                <div className="space-y-2">
                  {group.items.map((item) => (
                    <div key={item.label} className="flex items-center gap-3 py-1.5">
                      <item.icon className="h-4 w-4 text-muted-foreground shrink-0" />
                      <span className="text-sm">{item.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="text-center pt-2">
            <Link href="/auth">
              <Button className="gap-2" data-testid="button-platform-cta">
                Explore the full platform
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* ── What Makes It Different ── */}
      <section id="differentiator" className="py-24 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto space-y-16">
          <div className="text-center space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-medium uppercase tracking-wider">
              <Brain className="h-3 w-3" />
              Core differentiator
            </div>
            <h2
              className="text-3xl sm:text-4xl font-serif font-bold"
              data-testid="text-differentiator-heading"
            >
              A CRM that knows your product and market —<br className="hidden sm:block" />
              not just your contacts
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Most CRMs store records. Juice builds a knowledge graph from your product definitions,
              market research, engagement data, and competitive intelligence — then uses it
              to make every downstream action more relevant.
            </p>
          </div>

          <div className="space-y-4">
            {DIFF_ITEMS.map((item, i) => (
              <div
                key={i}
                className="rounded-xl border border-border/50 bg-card/50 backdrop-blur-sm overflow-hidden"
                data-testid={`card-diff-${i}`}
              >
                <div className="p-6 grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] gap-6 items-start">
                  <div className="space-y-2 order-2 lg:order-1">
                    <div className="text-[10px] text-muted-foreground uppercase tracking-widest">Typical CRM</div>
                    <p className="text-sm text-muted-foreground">{item.them}</p>
                  </div>
                  <div className="hidden lg:flex items-center justify-center pt-4">
                    <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                      <ArrowRight className="h-4 w-4 text-primary" />
                    </div>
                  </div>
                  <div className="space-y-2 order-1 lg:order-3">
                    <div className="text-[10px] text-primary uppercase tracking-widest font-medium">Juice</div>
                    <h3 className="text-sm font-semibold">{item.title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Integrations & Extensibility ── */}
      <section id="integrations" className="py-24 px-4 sm:px-6 bg-muted/20">
        <div className="max-w-6xl mx-auto space-y-12">
          <div className="text-center space-y-4">
            <h2
              className="text-3xl sm:text-4xl font-serif font-bold"
              data-testid="text-integrations-heading"
            >
              Connects to everything you already use
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Webhooks in and out, a full REST API, CSV bulk ops, and event-driven automation.
              Juice fits into your stack — it doesn't replace it.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {INTEGRATION_ITEMS.map((item, i) => (
              <div
                key={i}
                className="rounded-xl border border-border/50 bg-card/50 backdrop-blur-sm p-5 space-y-3 hover:border-primary/20 transition-colors"
                data-testid={`card-integration-${i}`}
              >
                <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center">
                  <item.icon className="h-4 w-4 text-primary" />
                </div>
                <h3 className="text-sm font-semibold">{item.title}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── How You'll Work In It ── */}
      <section id="workflow" className="py-24 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto space-y-12">
          <div className="text-center space-y-4">
            <h2
              className="text-3xl sm:text-4xl font-serif font-bold"
              data-testid="text-workflow-heading"
            >
              Five steps. One closed loop.
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Define your product and market, build targeted segments, execute campaigns,
              measure results, and refine. Every cycle compounds — the system
              learns from what works and what doesn't.
            </p>
          </div>

          <div className="space-y-3">
            {WORKFLOW_STEPS.map((step, i) => (
              <div
                key={i}
                className="rounded-xl border border-border/50 bg-card/50 backdrop-blur-sm p-5 flex items-start gap-5"
                data-testid={`card-workflow-${i}`}
              >
                <div
                  className="h-10 w-10 rounded-lg flex items-center justify-center shrink-0 font-mono text-sm font-bold"
                  style={{ backgroundColor: step.color + "15", color: step.color }}
                >
                  {step.num}
                </div>
                <div className="space-y-1 min-w-0">
                  <h3 className="text-sm font-semibold">{step.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{step.desc}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-center">
            <div className="flex items-center gap-2 px-4 py-2 rounded-full border border-dashed border-primary/30 bg-primary/5 text-xs text-muted-foreground">
              <RefreshCw className="h-3 w-3 text-primary" />
              Step 5 feeds directly back into Step 1 — a closed loop that compounds learning
            </div>
          </div>
        </div>
      </section>

      {/* ── Security & Trust ── */}
      <section id="security" className="py-24 px-4 sm:px-6 bg-muted/20">
        <div className="max-w-5xl mx-auto space-y-12">
          <div className="text-center space-y-4">
            <h2
              className="text-3xl sm:text-4xl font-serif font-bold"
              data-testid="text-security-heading"
            >
              Your data, properly handled
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { icon: Lock, title: "Workspace Isolation", desc: "Every workspace has its own data boundary. CRM and ontology tables are partitioned by workspace ID." },
              { icon: Shield, title: "Role-Based Access", desc: "Admin, member, and guest roles per workspace. Invite-only membership with token-based onboarding." },
              { icon: Database, title: "PostgreSQL-Backed", desc: "All data persisted in PostgreSQL with encrypted sessions. No ephemeral storage, no data surprises." },
              { icon: Users, title: "Multi-Tenant Architecture", desc: "Designed for teams running multiple brands from a single account. Full data separation between workspaces." },
            ].map((item, i) => (
              <div
                key={i}
                className="rounded-xl border border-border/50 bg-card/50 backdrop-blur-sm p-5 space-y-3"
                data-testid={`card-security-${i}`}
              >
                <div className="h-9 w-9 rounded-lg bg-muted flex items-center justify-center">
                  <item.icon className="h-4 w-4 text-muted-foreground" />
                </div>
                <h3 className="text-sm font-semibold">{item.title}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Measurable Outcomes ── */}
      <section id="outcomes" className="py-24 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto space-y-12">
          <div className="text-center space-y-4">
            <h2
              className="text-3xl sm:text-4xl font-serif font-bold"
              data-testid="text-outcomes-heading"
            >
              What changes when your CRM actually knows your business
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {OUTCOMES.map((item, i) => (
              <div
                key={i}
                className="rounded-xl border border-border/50 bg-card/50 backdrop-blur-sm p-6 space-y-3"
                data-testid={`card-outcome-${i}`}
              >
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                    <item.icon className="h-5 w-5 text-primary" />
                  </div>
                  <h3 className="text-base font-semibold font-serif">{item.metric}</h3>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Get Started ── */}
      <section className="py-24 px-4 sm:px-6 relative overflow-hidden bg-muted/20">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[400px] rounded-full bg-primary/5 blur-[150px]" />
        </div>

        <div className="relative max-w-3xl mx-auto text-center space-y-8">
          <h2
            className="text-3xl sm:text-4xl font-serif font-bold"
            data-testid="text-cta-heading"
          >
            Try it with your actual data
          </h2>
          <p className="text-lg text-muted-foreground max-w-xl mx-auto">
            Free to start. No credit card. Import your companies and contacts via CSV or API,
            define your product and market, and see how the intelligence layer works on your real pipeline.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-lg mx-auto text-left">
            {[
              "Guided onboarding checklist",
              "CSV & API data import",
              "Full CRM from day one",
            ].map((item, i) => (
              <div key={i} className="flex items-center gap-2 text-sm text-muted-foreground">
                <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
                {item}
              </div>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4">
            <Link href="/auth">
              <Button size="lg" className="text-base px-10 gap-2" data-testid="button-cta-signup">
                Sign Up Free
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/auth">
              <Button variant="outline" size="lg" className="text-base px-10" data-testid="button-cta-login">
                Log In
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="py-8 px-4 sm:px-6 border-t border-border/30">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 rounded-md bg-primary flex items-center justify-center">
              <Network className="h-3.5 w-3.5 text-primary-foreground" />
            </div>
            <span className="text-sm font-semibold font-serif">Juice</span>
            <span className="text-xs text-muted-foreground">— B2B CRM with a knowledge graph backbone</span>
          </div>
          <div className="text-xs text-muted-foreground">
            Workspace isolation. Full API. No phantom pipeline.
          </div>
        </div>
      </footer>
    </div>
  );
}
