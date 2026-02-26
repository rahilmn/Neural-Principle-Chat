import { useState, useEffect, useCallback, useRef } from "react";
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
  Pencil,
  Phone,
  RefreshCw,
  Rss,
  Shield,
  ShoppingCart,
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
import JuiceLogo from "@/components/JuiceLogo";
import { useScrollRevealAll } from "@/hooks/use-scroll-reveal";

const NAV_SECTIONS = [
  { id: "audience", label: "Operators" },
  { id: "platform", label: "Capabilities" },
  { id: "differentiator", label: "Architecture" },
  { id: "integrations", label: "Integrations" },
  { id: "workflow", label: "Process" },
  { id: "security", label: "Security" },
  { id: "outcomes", label: "Outcomes" },
];

const AUDIENCES = [
  {
    icon: TrendingUp,
    title: "Revenue & GTM Leaders",
    points: [
      "Trace any account selection from brand definition through product scope to persona match",
      "Pipeline reflects validated intent, not activity volume",
      "Intelligence recomputes as product scope and market data evolve",
    ],
  },
  {
    icon: Users,
    title: "Sales & Marketing Teams",
    points: [
      "Full-funnel execution from first touch through calling, discovery, demo, and deal close",
      "AI-generated outreach grounded in structured product knowledge",
      "Sequences, campaigns, and cold calling consolidated in a single workspace",
    ],
  },
  {
    icon: Code2,
    title: "RevOps & Builders",
    points: [
      "Webhook engine with retry policies, HMAC auth, and delivery audit logs",
      "REST API across all CRM entities — companies, contacts, deals, activities",
      "CSV import/export, bulk operations, and event-driven automation",
    ],
  },
];

const FEATURE_GROUPS = [
  {
    title: "Database",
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
    title: "Sales Operations",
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
    desc: "Product specs, market research, company intelligence, and engagement history modeled as a connected graph. Relationships between entities surface insights that static fields cannot capture.",
    them: "Stores contacts, companies, and deals as independent database rows.",
  },
  {
    title: "Targeting with traceable logic",
    desc: "Every account in every list has a derivation path: brand → product → value claim → ICP → persona. When results diverge from expectation, the logic path is inspectable and adjustable.",
    them: "Opaque list filters and static rule engines with no audit trail.",
  },
  {
    title: "Intelligence that recomputes automatically",
    desc: "As product definitions update, market learnings accumulate, or engagement data changes, the graph recomputes relevance. Targeting accuracy improves as a byproduct of operational work.",
    them: "Data degrades unless manually updated and re-imported.",
  },
  {
    title: "Full-funnel from awareness to closed deal",
    desc: "Awareness campaigns, cold calling with qualification, discovery meetings, demo scheduling, deal management, and pipeline tracking — all in one system with shared context. Stage handoffs are automatic.",
    them: "Functional only after intent already exists. No first-touch or qualification tools.",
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
    desc: "Fire webhooks on CRM record creation, update, or deletion. Custom body templates with variable interpolation and configurable retry policies.",
  },
  {
    icon: Code2,
    title: "REST API",
    desc: "Full CRUD API for all CRM entities — companies, contacts, deals, leads, activities. Build custom integrations or synchronize with existing infrastructure.",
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
    desc: "CRM events trigger outgoing HTTP calls with delivery tracking, retry history, and per-delivery audit logs.",
  },
];

const WORKFLOW_STEPS = [
  { num: "01", title: "Define", desc: "Codify product scope, market ICP, and PMF priorities into structured modules" },
  { num: "02", title: "Target", desc: "Build segments from the PMF matrix. Every list has a traceable logic path available for inspection" },
  { num: "03", title: "Execute", desc: "Run campaigns, sequences, and cold calling. AI drafts messaging grounded in structured product knowledge" },
  { num: "04", title: "Measure", desc: "Track open rates, deal velocity, conversion by segment, and pipeline health against defined goals" },
  { num: "05", title: "Refine", desc: "Analytics feed back into product and market definitions. Each iteration compounds system accuracy" },
];

const OUTCOMES = [
  { metric: "Reduced wasted touches", desc: "Outbound powered by a living source of truth. Relevance scales with volume instead of degrading.", icon: Target },
  { metric: "Shorter time to qualified meeting", desc: "From first touch through cold calling, discovery, and demo — with shared context at every stage. No information loss between handoffs.", icon: Zap },
  { metric: "No phantom pipeline", desc: "Deals created only after validated intent. Qualification occurs through structured stages, not optimistic field entries.", icon: CheckCircle2 },
  { metric: "Compounding intelligence", desc: "Every interaction, refinement, and outcome feeds the knowledge graph. Targeting accuracy improves with each iteration.", icon: TrendingUp },
];

export default function LandingPage() {
  const [scrolled, setScrolled] = useState(false);
  const pageRef = useRef<HTMLDivElement>(null);
  useScrollRevealAll(pageRef);

  useEffect(() => {
    const el = pageRef.current;
    if (!el) return;
    const onScroll = () => setScrolled(el.scrollTop > 40);
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  const scrollTo = useCallback((id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  }, []);

  return (
    <div ref={pageRef} className="h-full overflow-auto bg-background text-foreground">
      <nav
        className="fixed top-0 left-0 right-0 z-50 transition-all duration-150 ease-out border-b"
        style={{
          backgroundColor: scrolled ? "hsl(0 0% 3% / 0.92)" : "hsl(0 0% 3%)",
          borderColor: scrolled ? "hsl(0 0% 15%)" : "transparent",
          backdropFilter: scrolled ? "blur(8px)" : "none",
          WebkitBackdropFilter: scrolled ? "blur(8px)" : "none",
        }}
        data-testid="landing-nav"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <button
            className="flex items-center gap-2 hover:opacity-80 transition-opacity shrink-0"
            onClick={() => pageRef.current?.scrollTo({ top: 0, behavior: "smooth" })}
            data-testid="link-logo"
          >
            <JuiceLogo size={32} />
            <span className="text-lg font-semibold font-serif tracking-tight">Juice</span>
          </button>

          <div className="hidden md:flex items-center gap-4 flex-nowrap overflow-x-auto">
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
                Authenticate
              </Button>
            </Link>
            <Link href="/auth">
              <Button size="sm" className="text-sm" data-testid="link-signup">
                Access System
              </Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* ── Hero ── */}
      <section className="pt-32 pb-24 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto space-y-8">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-[--radius] border border-border bg-card text-xs text-muted-foreground w-fit">
            <JuiceLogo size={14} />
            B2B CRM with a knowledge graph backbone
          </div>

          <h1
            className="text-4xl sm:text-5xl lg:text-6xl font-serif font-semibold tracking-tight leading-[1.1] max-w-3xl"
            data-testid="text-hero-heading"
          >
            Infrastructure for Intelligent GTM.
          </h1>

          <p className="text-lg text-muted-foreground max-w-2xl leading-relaxed">
            Juice unifies product knowledge, market intelligence, and execution into a single system.
            Outbound relevance improves with each iteration — not each manual update.
          </p>

          <div className="flex flex-row items-center gap-3 pt-4 flex-wrap">
            <Link href="/auth">
              <Button size="lg" className="text-base gap-2" data-testid="button-hero-signup">
                Initialize workspace
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Button
              variant="outline"
              size="lg"
              className="text-base"
              onClick={() => scrollTo("platform")}
              data-testid="button-hero-learn"
            >
              View capabilities
            </Button>
          </div>
        </div>
      </section>

      {/* ── Operators ── */}
      <section id="audience" className="py-24 px-4 sm:px-6" data-scroll-reveal>
        <div className="max-w-6xl mx-auto space-y-12">
          <div className="space-y-4">
            <h2
              className="text-3xl sm:text-4xl font-serif font-semibold"
              data-testid="text-audience-heading"
            >
              Designed for B2B teams running multi-product outbound
            </h2>
            <p className="text-muted-foreground max-w-2xl">
              Whether you own the strategy, execute the funnel, or build the infrastructure —
              Juice provides a shared system of record that connects all three.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {AUDIENCES.map((a, i) => (
              <div
                key={i}
                className="surface-panel p-6 space-y-4"
                data-testid={`card-audience-${i}`}
              >
                <div className="h-10 w-10 rounded-[--radius] bg-secondary flex items-center justify-center">
                  <a.icon className="h-5 w-5 text-muted-foreground" />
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
      <section id="platform" className="py-24 px-4 sm:px-6 bg-card" data-scroll-reveal>
        <div className="max-w-6xl mx-auto space-y-12">
          <div className="space-y-4">
            <h2
              className="text-3xl sm:text-4xl font-serif font-semibold"
              data-testid="text-platform-heading"
            >
              Complete funnel execution in one system
            </h2>
            <p className="text-muted-foreground max-w-2xl">
              Companies, contacts, deals, pipelines, campaigns, sequences, cold calling, meetings,
              analytics, and a knowledge graph that connects all entities.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {FEATURE_GROUPS.map((group) => (
              <div
                key={group.title}
                className="elevated-panel p-5 space-y-4"
                data-testid={`card-features-${group.title.toLowerCase().replace(/\s+/g, "-")}`}
              >
                <h3 className="text-sm font-semibold font-serif uppercase tracking-wider text-muted-foreground">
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

          <div className="pt-2">
            <Link href="/auth">
              <Button className="gap-2" data-testid="button-platform-cta">
                Access full platform
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* ── Architecture Differentiator ── */}
      <section id="differentiator" className="py-24 px-4 sm:px-6" data-scroll-reveal>
        <div className="max-w-6xl mx-auto space-y-16">
          <div className="space-y-4">
            <div className="flex items-center gap-2 px-3 py-1 rounded-[--radius] border border-border bg-card text-xs text-primary font-medium uppercase tracking-wider w-fit">
              <Brain className="h-3 w-3" />
              Core architecture
            </div>
            <h2
              className="text-3xl sm:text-4xl font-serif font-semibold max-w-2xl"
              data-testid="text-differentiator-heading"
            >
              A CRM that models your product and market — not just your contacts
            </h2>
            <p className="text-muted-foreground max-w-2xl">
              Most CRMs store records. Juice builds a knowledge graph from product definitions,
              market research, engagement data, and competitive intelligence — then uses it
              to make every downstream action more relevant.
            </p>
          </div>

          <div className="space-y-4">
            {DIFF_ITEMS.map((item, i) => (
              <div
                key={i}
                className="surface-panel overflow-visible"
                data-testid={`card-diff-${i}`}
              >
                <div className="p-6 grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] gap-6 items-start">
                  <div className="space-y-2">
                    <div className="text-[10px] text-muted-foreground uppercase tracking-widest font-mono">Typical CRM</div>
                    <p className="text-sm text-muted-foreground">{item.them}</p>
                  </div>
                  <div className="flex items-center lg:justify-center lg:pt-4">
                    <div className="h-8 w-8 rounded-[--radius] bg-secondary flex items-center justify-center">
                      <ArrowRight className="h-4 w-4 text-primary" aria-hidden="true" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="text-[10px] text-primary uppercase tracking-widest font-mono font-medium">Juice</div>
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
      <section id="integrations" className="py-24 px-4 sm:px-6 bg-card" data-scroll-reveal>
        <div className="max-w-6xl mx-auto space-y-12">
          <div className="space-y-4">
            <h2
              className="text-3xl sm:text-4xl font-serif font-semibold"
              data-testid="text-integrations-heading"
            >
              Extensible integration layer
            </h2>
            <p className="text-muted-foreground max-w-2xl">
              Webhooks in and out, a full REST API, CSV bulk operations, and event-driven automation.
              Juice integrates into existing infrastructure.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {INTEGRATION_ITEMS.map((item, i) => (
              <div
                key={i}
                className="elevated-panel p-5 space-y-3"
                data-testid={`card-integration-${i}`}
              >
                <div className="h-9 w-9 rounded-[--radius] bg-secondary flex items-center justify-center">
                  <item.icon className="h-4 w-4 text-primary" />
                </div>
                <h3 className="text-sm font-semibold">{item.title}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Process ── */}
      <section id="workflow" className="py-24 px-4 sm:px-6" data-scroll-reveal>
        <div className="max-w-6xl mx-auto space-y-12">
          <div className="space-y-4">
            <h2
              className="text-3xl sm:text-4xl font-serif font-semibold"
              data-testid="text-workflow-heading"
            >
              Five stages. One closed loop.
            </h2>
            <p className="text-muted-foreground max-w-2xl">
              Define product and market, build targeted segments, execute campaigns,
              measure results, and refine. Each cycle compounds system accuracy.
            </p>
          </div>

          <div className="relative pl-8">
            <div className="absolute left-[19px] top-0 bottom-0 w-px bg-border" aria-hidden="true" />
            <div className="space-y-3">
              {WORKFLOW_STEPS.map((step, i) => (
                <div
                  key={i}
                  className="relative surface-panel p-5 flex items-start gap-5"
                  data-testid={`card-workflow-${i}`}
                >
                  <div className="absolute -left-8 top-5 h-10 w-10 rounded-[--radius] flex items-center justify-center shrink-0 font-mono text-sm font-medium bg-secondary text-primary border border-border">
                    {step.num}
                  </div>
                  <div className="space-y-1 min-w-0">
                    <h3 className="text-sm font-semibold">{step.title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{step.desc}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="relative mt-4 ml-[-32px] flex items-center gap-3">
              <div className="h-10 w-10 rounded-[--radius] flex items-center justify-center shrink-0 bg-primary/10 border border-primary/30">
                <RefreshCw className="h-4 w-4 text-primary" aria-hidden="true" />
              </div>
              <span className="text-xs text-muted-foreground font-mono">
                Step 05 feeds back into Step 01 — closed loop
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ── Security & Trust ── */}
      <section id="security" className="py-24 px-4 sm:px-6 bg-card" data-scroll-reveal>
        <div className="max-w-6xl mx-auto space-y-12">
          <div className="space-y-4">
            <h2
              className="text-3xl sm:text-4xl font-serif font-semibold"
              data-testid="text-security-heading"
            >
              Data handling and access control
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { icon: Lock, title: "Workspace Isolation", desc: "Every workspace operates within its own data boundary. CRM and ontology tables are partitioned by workspace ID." },
              { icon: Shield, title: "Role-Based Access", desc: "Admin, member, and guest roles per workspace. Invite-only membership with token-based onboarding." },
              { icon: Database, title: "PostgreSQL-Backed", desc: "All data persisted in PostgreSQL with encrypted sessions. No ephemeral storage." },
              { icon: Users, title: "Multi-Tenant Architecture", desc: "Designed for teams running multiple brands from a single account. Full data separation between workspaces." },
            ].map((item, i) => (
              <div
                key={i}
                className="elevated-panel p-5 space-y-3"
                data-testid={`card-security-${i}`}
              >
                <div className="h-9 w-9 rounded-[--radius] bg-secondary flex items-center justify-center">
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
      <section id="outcomes" className="py-24 px-4 sm:px-6" data-scroll-reveal>
        <div className="max-w-6xl mx-auto space-y-12">
          <div className="space-y-4">
            <h2
              className="text-3xl sm:text-4xl font-serif font-semibold"
              data-testid="text-outcomes-heading"
            >
              Operational outcomes when the CRM models your business
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {OUTCOMES.map((item, i) => (
              <div
                key={i}
                className="surface-panel p-6 space-y-3"
                data-testid={`card-outcome-${i}`}
              >
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-[--radius] bg-secondary flex items-center justify-center shrink-0">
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

      {/* ── Initialize ── */}
      <section className="py-24 px-4 sm:px-6 bg-card" data-scroll-reveal>
        <div className="max-w-6xl mx-auto space-y-8">
          <h2
            className="text-3xl sm:text-4xl font-serif font-semibold"
            data-testid="text-cta-heading"
          >
            Initialize with your data
          </h2>
          <p className="text-lg text-muted-foreground max-w-xl">
            No credit card required. Import companies and contacts via CSV or API,
            define product and market scope, and observe how the intelligence layer operates on real pipeline data.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-lg">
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

          <div className="flex flex-row items-center gap-3 pt-4 flex-wrap">
            <Link href="/auth">
              <Button size="lg" className="text-base gap-2" data-testid="button-cta-signup">
                Initialize workspace
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/auth">
              <Button variant="outline" size="lg" className="text-base" data-testid="button-cta-login">
                Authenticate
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="py-8 px-4 sm:px-6 border-t border-border">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <JuiceLogo size={24} />
            <span className="text-sm font-semibold font-serif">Juice</span>
            <span className="text-xs text-muted-foreground">— Infrastructure for Intelligent GTM</span>
          </div>
          <div className="text-xs text-muted-foreground">
            Workspace isolation. Full API. Knowledge graph backbone.
          </div>
        </div>
      </footer>
    </div>
  );
}
