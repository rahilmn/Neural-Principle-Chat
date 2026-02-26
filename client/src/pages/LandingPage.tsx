import { useState, useEffect, useCallback } from "react";
import { Link } from "wouter";
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Brain,
  Building2,
  ChevronDown,
  ChevronRight,
  Crosshair,
  Database,
  FileText,
  Filter,
  GitBranch,
  Globe,
  Layers,
  LayoutGrid,
  Lightbulb,
  Mail,
  Megaphone,
  Network,
  Pencil,
  PieChart,
  RefreshCw,
  Rocket,
  Search,
  Shield,
  Sparkles,
  Target,
  TrendingUp,
  Users,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";

const SECTIONS = [
  { id: "problem", label: "Problem" },
  { id: "questions", label: "8 Questions" },
  { id: "method", label: "Method" },
  { id: "layers", label: "How It Works" },
  { id: "why", label: "Why Juice" },
  { id: "outcomes", label: "Outcomes" },
];

const PROBLEMS = [
  {
    icon: FileText,
    title: "No shared product definition",
    description: "Without a structured product module, outreach becomes generic, contradictory across teams, and impossible for AI to communicate consistently.",
  },
  {
    icon: Crosshair,
    title: "No shared market definition",
    description: "Without an explicit market module, targeting rules drift, lead lists fill with poor-fit accounts, and messaging misses the decision unit.",
  },
  {
    icon: GitBranch,
    title: "No segmentation DNA",
    description: "Without a PMF matrix that maps value claims to personas, automation produces false positives and cannot be iterated in an explainable way.",
  },
  {
    icon: RefreshCw,
    title: "Intelligence goes stale",
    description: "Teams need a dynamic, load-as-developed way to onboard knowledge so the intelligence layer stays fresh as offerings and learnings evolve.",
  },
  {
    icon: AlertTriangle,
    title: "Fragmented execution",
    description: "Even with good intelligence, outreach fails without unified workflows across Awareness, Consideration, and Conversion — and deliverability-safe infrastructure.",
  },
];

const QUESTIONS = [
  {
    q: "What core problem are we solving?",
    a: "Scaling credible, personalized B2B outbound across multiple brands when the source of truth for product and market keeps changing. Today, teams waste effort on inconsistent messaging, stale lists, and unexplainable targeting.",
  },
  {
    q: "Who, precisely, are we solving it for?",
    a: "POD leaders who own the Product/Market/PMF truth, and GTM teams (Marketing + Sales) who execute the funnels. Secondarily, prospects benefit through faster, clearer deal coordination.",
  },
  {
    q: "Why must this problem be solved now?",
    a: "Outbound volume is increasing. Stale data and generic messaging compound deliverability risk and wasted touches. The earlier you lock the knowledge backbone, the faster learnings compound.",
  },
  {
    q: "What is the product — in one clear definition?",
    a: "An AI-enabled B2B GTM system that turns product + market knowledge into targeted outreach and measurable pipeline. It combines a living source of truth, an intelligence layer, and automated execution workflows.",
  },
  {
    q: "How does it solve the problem end to end?",
    a: "It codifies Product, Market, and PMF inputs, ingests them into a knowledge graph, enriches accounts, and generates first-touch campaigns. It then routes leads through qualification, calling, discovery, demo, and deal stages.",
  },
  {
    q: "Why are we uniquely positioned to win?",
    a: "We unify truth, intelligence, and execution across brands with explainable targeting and load-as-developed updates. Most teams can buy tools, but cannot operationalize the knowledge layer that makes automation reliable.",
  },
  {
    q: "Why can competitors not solve this better?",
    a: "CRMs optimize record-keeping and late-stage tracking — not dynamic product/market truth, deliverability, and explainable segmentation. Without a PMF-driven intelligence layer, competitors scale activity but struggle to scale relevance.",
  },
  {
    q: "What outcomes does this create?",
    a: "More relevant outreach, fewer wasted touches, and a measurable path from awareness to qualified meetings and revenue. Faster response cycles, clearer decision-unit alignment, and improved trust through proof-point-driven communication.",
  },
];

const FLOW_STEPS = [
  { icon: Lightbulb, label: "Product", color: "#3b82f6", desc: "Define what you sell" },
  { icon: Crosshair, label: "Market", color: "#8b5cf6", desc: "Define who you sell to" },
  { icon: LayoutGrid, label: "PMF", color: "#ec4899", desc: "Map fit priorities" },
  { icon: Database, label: "Database", color: "#f59e0b", desc: "Build prospect lists" },
  { icon: Filter, label: "Segment", color: "#10b981", desc: "Cluster buying intent" },
  { icon: Pencil, label: "Content", color: "#06b6d4", desc: "Create messaging" },
  { icon: Rocket, label: "Campaign", color: "#f97316", desc: "Reach segments" },
  { icon: BarChart3, label: "Analytics", color: "#6366f1", desc: "Measure and learn" },
  { icon: RefreshCw, label: "Refine", color: "#ef4444", desc: "Improve continuously" },
];

const WHY_JUICE = [
  {
    juice: "Operationalizes the source of truth",
    traditional: "Stores fields and records",
    detail: "Product scope, modules, journeys, and proof points become a living backbone — not static CRM fields.",
  },
  {
    juice: "Explainable segmentation",
    traditional: "Opaque lists and static filters",
    detail: "The PMF matrix links brand → product → value claim to ICP → persona, so you can see why any account was targeted.",
  },
  {
    juice: "Intelligence stays current",
    traditional: "Data goes stale over time",
    detail: "Load-as-developed updates keep the knowledge graph refreshed as product modules and market learnings evolve.",
  },
  {
    juice: "Full-funnel execution",
    traditional: "Only useful after intent exists",
    detail: "From awareness through consideration to conversion — not just late-stage pipeline tracking.",
  },
  {
    juice: "Deliverability as infrastructure",
    traditional: "Deliverability as a toggle",
    detail: "Stage-based domains, warmup, and verification are embedded so high-volume outreach never damages closure channels.",
  },
];

export default function LandingPage() {
  const [scrolled, setScrolled] = useState(false);
  const [expandedQ, setExpandedQ] = useState<number | null>(null);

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
            {SECTIONS.map((s) => (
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

      <section id="hero" className="relative pt-32 pb-24 px-4 sm:px-6 overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full bg-primary/5 blur-[120px]" />
          <div className="absolute bottom-1/4 right-1/4 w-80 h-80 rounded-full bg-accent/5 blur-[120px]" />
        </div>

        <div className="relative max-w-4xl mx-auto text-center space-y-8">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-border/50 bg-muted/30 text-xs text-muted-foreground">
            <Sparkles className="h-3 w-3 text-primary" />
            AI-powered GTM execution platform
          </div>

          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-serif font-bold tracking-tight leading-[1.1]">
            <span className="bg-gradient-to-r from-primary via-primary to-accent bg-clip-text text-transparent">
              The intelligent CRM
            </span>
            <br />
            <span className="text-foreground">that learns your business</span>
          </h1>

          <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Juice answers the 8 fundamental questions for Product and Market — then turns that knowledge into
            a pre-analyzed intelligence layer through GraphDB, so your CRM executes with precision.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4">
            <Link href="/auth">
              <Button size="lg" className="text-base px-8 gap-2" data-testid="button-hero-signup">
                Get Started
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Button
              variant="outline"
              size="lg"
              className="text-base px-8"
              onClick={() => scrollTo("method")}
              data-testid="button-hero-learn"
            >
              See How It Works
            </Button>
          </div>
        </div>
      </section>

      <section id="problem" className="py-24 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto space-y-12">
          <div className="text-center space-y-4">
            <h2 className="text-3xl sm:text-4xl font-serif font-bold" data-testid="text-problem-heading">
              5 failures every B2B team faces
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Without a unified source of truth, you end up scaling activity — not relevance.
              The system becomes impossible to tune.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {PROBLEMS.map((p, i) => (
              <div
                key={i}
                className="rounded-xl border border-border/50 bg-card/50 backdrop-blur-sm p-6 space-y-3 hover:border-primary/30 transition-colors"
                data-testid={`card-problem-${i}`}
              >
                <div className="h-10 w-10 rounded-lg bg-destructive/10 flex items-center justify-center">
                  <p.icon className="h-5 w-5 text-destructive" />
                </div>
                <h3 className="text-base font-semibold">{p.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{p.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="questions" className="py-24 px-4 sm:px-6 bg-muted/20">
        <div className="max-w-3xl mx-auto space-y-12">
          <div className="text-center space-y-4">
            <h2 className="text-3xl sm:text-4xl font-serif font-bold" data-testid="text-questions-heading">
              Every intelligent system starts with the right questions
            </h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Juice structures your GTM around 8 fundamental questions that define your product, your market, and
              how they fit together.
            </p>
          </div>

          <div className="space-y-2">
            {QUESTIONS.map((item, i) => (
              <div
                key={i}
                className="rounded-lg border border-border/50 bg-card/50 backdrop-blur-sm overflow-hidden"
                data-testid={`card-question-${i}`}
              >
                <button
                  className="w-full flex items-center gap-4 p-4 text-left hover:bg-muted/30 transition-colors"
                  onClick={() => setExpandedQ(expandedQ === i ? null : i)}
                  data-testid={`button-question-${i}`}
                >
                  <span className="h-8 w-8 rounded-md bg-primary/10 flex items-center justify-center shrink-0">
                    <span className="text-sm font-bold text-primary">{i + 1}</span>
                  </span>
                  <span className="flex-1 text-sm font-medium">{item.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 text-muted-foreground transition-transform duration-200 shrink-0 ${
                      expandedQ === i ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {expandedQ === i && (
                  <div className="px-4 pb-4 pl-16">
                    <p className="text-sm text-muted-foreground leading-relaxed">{item.a}</p>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="text-center pt-4">
            <Link href="/auth">
              <Button variant="outline" className="gap-2" data-testid="button-questions-cta">
                Answer these questions for your business
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <section id="method" className="py-24 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto space-y-12">
          <div className="text-center space-y-4">
            <h2 className="text-3xl sm:text-4xl font-serif font-bold" data-testid="text-method-heading">
              A system that compounds learning at every step
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              The playbook method takes you from product definition through market analysis, execution,
              and continuous refinement — with a feedback loop that makes every iteration smarter.
            </p>
          </div>

          <div className="relative">
            <div className="flex items-start justify-center gap-2 sm:gap-3 flex-wrap">
              {FLOW_STEPS.map((step, i) => (
                <div key={step.label} className="flex items-center gap-2 sm:gap-3">
                  <div className="flex flex-col items-center gap-2 w-16 sm:w-20">
                    <div
                      className="h-12 w-12 sm:h-14 sm:w-14 rounded-xl flex items-center justify-center border border-border/30"
                      style={{ backgroundColor: step.color + "15", color: step.color }}
                    >
                      <step.icon className="h-5 w-5 sm:h-6 sm:w-6" />
                    </div>
                    <div className="text-center">
                      <div className="text-xs font-semibold">{step.label}</div>
                      <div className="text-[10px] text-muted-foreground leading-tight mt-0.5">{step.desc}</div>
                    </div>
                  </div>
                  {i < FLOW_STEPS.length - 1 && (
                    <ChevronRight className="h-4 w-4 text-muted-foreground/40 mt-1 shrink-0" />
                  )}
                </div>
              ))}
            </div>

            <div className="mt-6 flex justify-center">
              <div className="flex items-center gap-2 px-4 py-2 rounded-full border border-dashed border-destructive/30 bg-destructive/5 text-xs text-muted-foreground">
                <RefreshCw className="h-3 w-3 text-destructive" />
                Refinement feeds back into Product and Market definitions — a closed loop
              </div>
            </div>
          </div>

          <div className="text-center pt-4">
            <Link href="/auth">
              <Button className="gap-2" data-testid="button-method-cta">
                Start building your playbook
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <section id="layers" className="py-24 px-4 sm:px-6 bg-muted/20">
        <div className="max-w-6xl mx-auto space-y-20">
          <div className="text-center space-y-4">
            <h2 className="text-3xl sm:text-4xl font-serif font-bold" data-testid="text-layers-heading">
              Three layers that make your CRM intelligent
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Juice layers foundational knowledge, execution automation, and a graph-based intelligence backbone
              to create a system that learns and improves.
            </p>
          </div>

          <div className="space-y-6">
            <div className="rounded-xl border border-border/50 bg-card/50 backdrop-blur-sm p-8 space-y-6">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
                  <Layers className="h-5 w-5 text-blue-500" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold font-serif">Layer 1 — Foundation</h3>
                  <p className="text-sm text-muted-foreground">Define what you sell and who you sell to</p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { icon: Lightbulb, title: "Product Definition", desc: "Scope, modules, features, proof points, pricing models" },
                  { icon: Crosshair, title: "Market Definition", desc: "ICP, personas, triggers, objections, competitive pricing" },
                  { icon: LayoutGrid, title: "PMF Matrix", desc: "Brand → product → value claim mapped to ICP → persona" },
                  { icon: PieChart, title: "Market Sizing", desc: "TAM/SAM/OSAM with assumptions and target models" },
                ].map((item) => (
                  <div key={item.title} className="rounded-lg border border-border/30 p-4 space-y-2">
                    <item.icon className="h-4 w-4 text-blue-500" />
                    <div className="text-sm font-medium">{item.title}</div>
                    <div className="text-xs text-muted-foreground">{item.desc}</div>
                  </div>
                ))}
              </div>
              <p className="text-sm text-muted-foreground">
                The AI agent takes the 8 strategic questions, applies them to your specific product, references uploaded
                documents and data points, then validates assumptions against external signals — voice of customer,
                regulatory pressures, competitive tailwinds.
              </p>
            </div>

            <div className="rounded-xl border border-border/50 bg-card/50 backdrop-blur-sm p-8 space-y-6">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-amber-500/10 flex items-center justify-center">
                  <Zap className="h-5 w-5 text-amber-500" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold font-serif">Layer 2 — Execution Engine</h3>
                  <p className="text-sm text-muted-foreground">Convert strategy into targeted action</p>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {[
                  { icon: Database, label: "Databases", desc: "MECE-segmented companies and contacts" },
                  { icon: Filter, label: "Segmentation", desc: "N-variate clustering with SQL constraints" },
                  { icon: Pencil, label: "Content", desc: "Customization at cohort, personalization at persona" },
                  { icon: Megaphone, label: "Campaigns", desc: "Thematic campaigns with MECE enforcement" },
                  { icon: BarChart3, label: "Analytics", desc: "Regression against content and audience" },
                  { icon: RefreshCw, label: "Refinement", desc: "Closed-loop feedback into every stage" },
                ].map((item) => (
                  <div key={item.label} className="rounded-lg border border-border/30 p-3 space-y-1.5 text-center">
                    <item.icon className="h-4 w-4 text-amber-500 mx-auto" />
                    <div className="text-xs font-medium">{item.label}</div>
                    <div className="text-[10px] text-muted-foreground leading-tight">{item.desc}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="relative rounded-xl border-2 border-primary/30 bg-gradient-to-br from-primary/5 via-card/50 to-accent/5 p-8 space-y-6 overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-[80px] pointer-events-none" />
              <div className="absolute bottom-0 left-0 w-48 h-48 bg-accent/5 rounded-full blur-[60px] pointer-events-none" />

              <div className="relative flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-primary/20 flex items-center justify-center">
                  <Brain className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-semibold font-serif">Layer 3 — Intelligence Backbone</h3>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-primary/10 text-primary font-medium uppercase tracking-wider">
                      Core Differentiator
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground">The knowledge graph that makes everything intelligent</p>
                </div>
              </div>

              <div className="relative grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Network className="h-4 w-4 text-primary" />
                    <h4 className="text-sm font-semibold">Deterministic Ontology</h4>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    An OWL-based ontology developed by comparing HubSpot, Salesforce, and other CRM structures.
                    It models the complete marketing process — from classification to database ingestion, retrieval,
                    and multi-database communication.
                  </p>
                </div>
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Search className="h-4 w-4 text-primary" />
                    <h4 className="text-sm font-semibold">Pre-Analyzed Knowledge Layer</h4>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    All Product, Market, and PMF inputs — plus company enrichment and engagement logs — are ingested
                    into a graph database. Agents generate credible outreach, reuse proof points consistently, and
                    improve relevance as learnings compound.
                  </p>
                </div>
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Target className="h-4 w-4 text-primary" />
                    <h4 className="text-sm font-semibold">Explainable Targeting</h4>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    The PMF matrix produces targeting rules you can trace: brand → product → value claim → ICP → persona.
                    Debug false positives, iterate quickly, and compound learnings over time.
                  </p>
                </div>
              </div>

              <div className="relative mt-4 p-4 rounded-lg bg-background/50 border border-primary/20">
                <p className="text-sm text-center text-muted-foreground italic">
                  "HubSpot, Salesforce, and Zoho manage records. Juice manages{" "}
                  <span className="text-primary font-medium">truth → intelligence → execution</span>{" "}
                  across the full funnel, with deliverability protection and explainable targeting."
                </p>
              </div>
            </div>
          </div>

          <div className="text-center">
            <Link href="/auth">
              <Button size="lg" className="gap-2 text-base" data-testid="button-layers-cta">
                Experience intelligent CRM
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <section id="why" className="py-24 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto space-y-12">
          <div className="text-center space-y-4">
            <h2 className="text-3xl sm:text-4xl font-serif font-bold" data-testid="text-why-heading">
              Why existing CRMs fall short
            </h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Traditional CRMs optimize record-keeping. Juice operationalizes the knowledge that makes
              automation reliable.
            </p>
          </div>

          <div className="space-y-3">
            {WHY_JUICE.map((item, i) => (
              <div
                key={i}
                className="rounded-xl border border-border/50 bg-card/50 backdrop-blur-sm p-5 grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-4 items-center"
                data-testid={`card-compare-${i}`}
              >
                <div className="space-y-1">
                  <div className="text-xs text-muted-foreground uppercase tracking-wider">Traditional CRM</div>
                  <div className="text-sm text-muted-foreground">{item.traditional}</div>
                </div>
                <div className="hidden md:flex items-center justify-center">
                  <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                    <ArrowRight className="h-4 w-4 text-primary" />
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="text-xs text-primary uppercase tracking-wider font-medium">Juice</div>
                  <div className="text-sm font-medium">{item.juice}</div>
                  <div className="text-xs text-muted-foreground">{item.detail}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="outcomes" className="py-24 px-4 sm:px-6 bg-muted/20">
        <div className="max-w-6xl mx-auto space-y-12">
          <div className="text-center space-y-4">
            <h2 className="text-3xl sm:text-4xl font-serif font-bold" data-testid="text-outcomes-heading">
              What Juice creates for your team
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-xl border border-border/50 bg-card/50 backdrop-blur-sm p-6 space-y-4" data-testid="card-outcome-gtm">
              <div className="h-10 w-10 rounded-lg bg-green-500/10 flex items-center justify-center">
                <TrendingUp className="h-5 w-5 text-green-500" />
              </div>
              <h3 className="text-base font-semibold font-serif">GTM Teams</h3>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-start gap-2">
                  <ChevronRight className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                  Higher relevance at scale — outbound powered by a living source of truth
                </li>
                <li className="flex items-start gap-2">
                  <ChevronRight className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                  Less manual prep — enrichment, vector updates, and first-touch generation automated
                </li>
                <li className="flex items-start gap-2">
                  <ChevronRight className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                  Clear handoffs from first touch → calling → discovery → demo → deal
                </li>
              </ul>
            </div>

            <div className="rounded-xl border border-border/50 bg-card/50 backdrop-blur-sm p-6 space-y-4" data-testid="card-outcome-leaders">
              <div className="h-10 w-10 rounded-lg bg-purple-500/10 flex items-center justify-center">
                <Shield className="h-5 w-5 text-purple-500" />
              </div>
              <h3 className="text-base font-semibold font-serif">Leaders</h3>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-start gap-2">
                  <ChevronRight className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                  Scalable knowledge onboarding — load-as-developed updates keep intelligence current
                </li>
                <li className="flex items-start gap-2">
                  <ChevronRight className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                  Explainable targeting you can govern — see why any account was targeted
                </li>
                <li className="flex items-start gap-2">
                  <ChevronRight className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                  Accurate pipeline — deal only after intent, no phantom pipeline
                </li>
              </ul>
            </div>

            <div className="rounded-xl border border-border/50 bg-card/50 backdrop-blur-sm p-6 space-y-4" data-testid="card-outcome-builders">
              <div className="h-10 w-10 rounded-lg bg-cyan-500/10 flex items-center justify-center">
                <Globe className="h-5 w-5 text-cyan-500" />
              </div>
              <h3 className="text-base font-semibold font-serif">Builders & Ops</h3>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-start gap-2">
                  <ChevronRight className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                  Maintainable architecture — clear modules and predictable workflows
                </li>
                <li className="flex items-start gap-2">
                  <ChevronRight className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                  Debuggability — structured data flows make failures diagnosable
                </li>
                <li className="flex items-start gap-2">
                  <ChevronRight className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                  Deliverability safety built into infrastructure
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section id="cta" className="py-24 px-4 sm:px-6 relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[400px] rounded-full bg-primary/5 blur-[150px]" />
        </div>

        <div className="relative max-w-3xl mx-auto text-center space-y-8">
          <h2 className="text-3xl sm:text-4xl font-serif font-bold" data-testid="text-cta-heading">
            Ready to make your CRM intelligent?
          </h2>
          <p className="text-lg text-muted-foreground max-w-xl mx-auto">
            Start with the 8 questions. Define your product and market.
            Let the intelligence layer learn the rest.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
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

      <footer className="py-8 px-4 sm:px-6 border-t border-border/30">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 rounded-md bg-primary flex items-center justify-center">
              <Network className="h-3.5 w-3.5 text-primary-foreground" />
            </div>
            <span className="text-sm font-semibold font-serif">Juice</span>
            <span className="text-xs text-muted-foreground">— The Intelligent CRM</span>
          </div>
          <div className="text-xs text-muted-foreground">
            Built with ontology-driven intelligence.
          </div>
        </div>
      </footer>
    </div>
  );
}
