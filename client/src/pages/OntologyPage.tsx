import { useMemo, useRef, useState } from "react";
import { FileUp, ShieldCheck, TriangleAlert, Loader2, RefreshCw, FileText, ChevronDown, ChevronRight, ArrowRight, Network, Target, Users, Megaphone, BarChart3, FlaskConical, ShoppingCart, Globe } from "lucide-react";
import AppTopBar from "@/components/AppTopBar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import LoadingScreen from "@/components/LoadingScreen";
import EmptyState from "@/components/EmptyState";
import { useOntology, useUpsertOntology } from "@/hooks/use-ontology";
import { useToast } from "@/hooks/use-toast";

const DOMAINS = [
  {
    name: "PMF Central",
    icon: Target,
    description: "The heart of the ontology. ProductMarketFit is the dominant hub node that everything connects to. Evidence and scoring nodes quantify how well product meets market needs.",
    color: "#8B5CF6",
    types: [
      { name: "ProductMarketFit", color: "#8B5CF6", desc: "Central hub. Represents the degree of fit between a product and its target market." },
      { name: "PMFEvidence", color: "#A78BFA", desc: "Qualitative or quantitative proof supporting (or refuting) product-market fit." },
      { name: "PMFScore", color: "#7C3AED", desc: "A scored assessment of PMF strength, linked to metrics for measurement." },
    ],
  },
  {
    name: "Product",
    icon: FlaskConical,
    description: "Captures what is being built and tested. Products have versions, features address pain points, and experiments validate assumptions.",
    color: "#3B82F6",
    types: [
      { name: "Product", color: "#6366F1", desc: "A product or service offering being evaluated for market fit." },
      { name: "ProductVersion", color: "#818CF8", desc: "A specific release or iteration of a product." },
      { name: "Feature", color: "#3B82F6", desc: "A capability or function of the product that delivers value." },
      { name: "UserStory", color: "#60A5FA", desc: "A requirement described from the end-user's perspective." },
      { name: "PainPoint", color: "#EF4444", desc: "A problem or frustration experienced by users that the product aims to solve." },
      { name: "Benefit", color: "#22C55E", desc: "A positive outcome or value delivered to users." },
      { name: "Experiment", color: "#14B8A6", desc: "A structured test designed to validate a hypothesis about PMF." },
      { name: "UsabilityTest", color: "#2DD4BF", desc: "A session observing real users interacting with the product." },
      { name: "Prototype", color: "#06B6D4", desc: "An early model of the product used for testing and feedback." },
    ],
  },
  {
    name: "Core Entities",
    icon: Users,
    description: "Foundational building blocks. Actors, organizations, processes, and events that appear across all business domains.",
    color: "#F97316",
    types: [
      { name: "Actor", color: "#F97316", desc: "Any person or system that performs actions within the domain." },
      { name: "Person", color: "#FB923C", desc: "An individual human participant (customer, stakeholder, team member)." },
      { name: "Organization", color: "#F59E0B", desc: "A company, team, or institutional entity." },
      { name: "Role", color: "#FBBF24", desc: "A function or position held by an actor within an organization." },
      { name: "Process", color: "#EAB308", desc: "A repeatable sequence of activities producing an outcome." },
      { name: "Activity", color: "#D97706", desc: "A single action or step within a process." },
      { name: "Artifact", color: "#4F46E5", desc: "A document, deliverable, or tangible output of work." },
      { name: "Metric", color: "#10B981", desc: "A quantitative measure used to track performance or progress." },
      { name: "State", color: "#84CC16", desc: "A condition or status that an entity can be in at a point in time." },
      { name: "Event", color: "#F43F5E", desc: "A notable occurrence that triggers state changes or actions." },
    ],
  },
  {
    name: "CRM & Sales",
    icon: ShoppingCart,
    description: "Customer relationship management. Tracks leads through the sales pipeline from first contact to closed opportunity.",
    color: "#0EA5E9",
    types: [
      { name: "Lead", color: "#0EA5E9", desc: "A potential customer who has shown initial interest." },
      { name: "Contact", color: "#38BDF8", desc: "A known individual associated with a lead or account." },
      { name: "Account", color: "#0284C7", desc: "A company or entity in the CRM system." },
      { name: "Opportunity", color: "#059669", desc: "A qualified sales deal with estimated value and close date." },
      { name: "SalesRep", color: "#D946EF", desc: "A salesperson responsible for managing opportunities." },
      { name: "Interaction", color: "#C084FC", desc: "A recorded touchpoint between sales and a prospect (call, email, demo)." },
    ],
  },
  {
    name: "GTM & Operations",
    icon: Megaphone,
    description: "Go-to-market strategy. Defines how the product reaches customers through sales plays, partnerships, and budget allocation.",
    color: "#EC4899",
    types: [
      { name: "GTMStrategy", color: "#EC4899", desc: "An overarching plan for bringing a product to market." },
      { name: "SalesPlay", color: "#F472B6", desc: "A specific tactical approach for a segment or use case." },
      { name: "ChannelPartner", color: "#FB7185", desc: "An external partner who helps distribute or sell the product." },
      { name: "Budget", color: "#FCA5A1", desc: "Financial resources allocated to GTM activities." },
    ],
  },
  {
    name: "Multi-Channel Marketing",
    icon: Network,
    description: "Marketing execution across channels. Campaigns run on channels through touchpoints, with attribution models measuring effectiveness.",
    color: "#34D399",
    types: [
      { name: "Channel", color: "#34D399", desc: "A medium for reaching customers (email, social, paid ads, events)." },
      { name: "Campaign", color: "#4ADE80", desc: "A coordinated marketing initiative with goals and timeline." },
      { name: "Touchpoint", color: "#86EFAC", desc: "A single point of interaction between brand and audience." },
      { name: "CreativeAsset", color: "#A855F7", desc: "Content produced for marketing (ad copy, images, videos)." },
      { name: "AttributionModel", color: "#E879F9", desc: "A framework for assigning credit to marketing channels for conversions." },
    ],
  },
  {
    name: "Research & Data",
    icon: Globe,
    description: "Market intelligence. Geographic and industry context, company and person profiles, surveys, and data sources that inform PMF decisions.",
    color: "#0891B2",
    types: [
      { name: "Geography", color: "#F97316", desc: "A geographic region or market area." },
      { name: "Industry", color: "#EA580C", desc: "A business sector or vertical market." },
      { name: "CompanyProfile", color: "#0891B2", desc: "A detailed profile of a company in the market landscape." },
      { name: "PersonProfile", color: "#0E7490", desc: "A detailed profile of an individual (customer, competitor contact)." },
      { name: "Survey", color: "#7C3AED", desc: "A structured data collection instrument for gathering feedback." },
      { name: "Dataset", color: "#6D28D9", desc: "A collection of structured data used for analysis." },
      { name: "DataSource", color: "#5B21B6", desc: "An origin or provider of data (API, database, third-party feed)." },
    ],
  },
];

const PREDICATES = [
  { name: "contributesToPMF", from: "Any node", to: "ProductMarketFit", desc: "Indicates that a node (Feature, Campaign, etc.) contributes evidence or value toward product-market fit." },
  { name: "hasEvidence", from: "ProductMarketFit", to: "PMFEvidence", desc: "Links a PMF assessment to its supporting evidence." },
  { name: "evidenceSupports", from: "PMFEvidence", to: "ProductMarketFit", desc: "Reverse link: evidence supporting a PMF claim." },
  { name: "hasPMFScore", from: "Any node", to: "PMFScore", desc: "Associates a scored PMF assessment with an entity." },
  { name: "measuredBy", from: "PMFScore", to: "Metric", desc: "Connects a PMF score to the metric used to calculate it." },
  { name: "addresses", from: "Feature", to: "PainPoint", desc: "A feature that directly solves a user pain point." },
  { name: "satisfies", from: "Feature", to: "UserStory", desc: "A feature fulfilling a user story requirement." },
  { name: "testedBy", from: "Feature", to: "Experiment", desc: "A feature validated through an experiment." },
  { name: "elicitedFrom", from: "UserStory", to: "Person", desc: "A user story gathered from a specific person." },
  { name: "playsRole", from: "Person", to: "Role", desc: "A person holding a particular role." },
  { name: "worksAt", from: "Person", to: "Organization", desc: "Employment relationship." },
  { name: "ownsOpportunity", from: "SalesRep", to: "Opportunity", desc: "A sales rep responsible for a deal." },
  { name: "definesPlay", from: "GTMStrategy", to: "SalesPlay", desc: "A GTM strategy that includes a particular sales play." },
  { name: "allocatesBudget", from: "GTMStrategy", to: "Budget", desc: "Budget allocation within a go-to-market strategy." },
  { name: "runsCampaign", from: "Channel", to: "Campaign", desc: "A campaign executed through a specific channel." },
  { name: "occursOn", from: "Touchpoint", to: "Channel", desc: "A touchpoint happening on a particular channel." },
  { name: "performedBy", from: "Activity", to: "Actor", desc: "An activity carried out by an actor." },
  { name: "hasOutcome", from: "Process", to: "Artifact", desc: "The output or deliverable of a process." },
  { name: "operatesIn", from: "Organization", to: "Industry", desc: "An organization active in an industry vertical." },
  { name: "locatedIn", from: "Organization", to: "Geography", desc: "Geographic location of an organization." },
  { name: "providedBy", from: "Dataset", to: "DataSource", desc: "Origin of a dataset." },
];

function TypePill({ name, color }: { name: string; color: string }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-medium"
      style={{ backgroundColor: color + "18", color, border: `1px solid ${color}30` }}
      data-testid={`pill-type-${name}`}
    >
      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: color }} />
      {name}
    </span>
  );
}

function DomainSection({ domain, defaultOpen }: { domain: typeof DOMAINS[number]; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen ?? false);
  const Icon = domain.icon;

  return (
    <div className="glass-panel-soft border-card-border/70 overflow-visible" data-testid={`domain-${domain.name.replace(/\s+/g, "-").toLowerCase()}`}>
      <button
        className="w-full flex items-center gap-3 p-4 text-left"
        onClick={() => setOpen(!open)}
        data-testid={`btn-toggle-domain-${domain.name.replace(/\s+/g, "-").toLowerCase()}`}
      >
        <div
          className="h-9 w-9 rounded-xl grid place-items-center shrink-0"
          style={{ backgroundColor: domain.color + "18", border: `1px solid ${domain.color}25` }}
        >
          <Icon className="h-4 w-4" style={{ color: domain.color }} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-sm font-semibold">{domain.name}</div>
          <div className="text-xs text-muted-foreground line-clamp-1">{domain.description}</div>
        </div>
        <div className="shrink-0 text-muted-foreground">
          {open ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
        </div>
      </button>

      {open && (
        <div className="px-4 pb-4 space-y-2">
          <p className="text-xs text-muted-foreground leading-relaxed">{domain.description}</p>
          <div className="space-y-1.5">
            {domain.types.map((t) => (
              <div key={t.name} className="flex items-start gap-2 py-1.5 px-2 rounded-lg bg-background/30">
                <TypePill name={t.name} color={t.color} />
                <span className="text-xs text-muted-foreground leading-relaxed pt-0.5">{t.desc}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function OntologyPage() {
  const { toast } = useToast();
  const ontology = useOntology();
  const upsert = useUpsertOntology();

  const [title, setTitle] = useState("PMF Ontology");
  const [sourceFilename, setSourceFilename] = useState<string>("PMF-Ontology.ttl");
  const [rawText, setRawText] = useState<string>("");
  const [showEditor, setShowEditor] = useState(false);
  const [showPredicates, setShowPredicates] = useState(false);

  const fileRef = useRef<HTMLInputElement | null>(null);

  const existing = ontology.data;

  const canSave = useMemo(() => rawText.trim().length > 0 && title.trim().length > 0, [rawText, title]);

  return (
    <div className="app-shell min-h-screen">
      <div className="bg-atmosphere" />
      <div className="grain" />
      <AppTopBar />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-4">
        <div className="glass-panel p-5 border-card-border/70 enter-fade-up">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div>
              <h1 className="text-3xl">
                <span className="text-grad">PMF Ontology</span>
              </h1>
              <p className="mt-2 text-sm text-muted-foreground leading-relaxed max-w-2xl">
                This knowledge graph is built around <strong className="text-foreground/90">Product-Market Fit</strong> as the central concept.
                Every domain — product, sales, marketing, research — connects back to PMF through typed nodes and semantic relationships.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {existing && (
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                  <span className="text-xs font-medium text-emerald-500">Loaded</span>
                </div>
              )}
              <Button
                variant="secondary"
                className="rounded-xl"
                onClick={() => setShowEditor(!showEditor)}
                data-testid="btn-toggle-editor"
              >
                <FileText className="h-4 w-4" />
                {showEditor ? "Hide Editor" : "Edit Document"}
              </Button>
            </div>
          </div>
        </div>

        <div className="glass-panel p-5 border-card-border/70 enter-fade-up" data-testid="section-how-it-works">
          <div className="flex items-center gap-2 mb-3">
            <div className="h-8 w-8 rounded-xl bg-primary/12 ring-1 ring-primary/20 grid place-items-center">
              <BarChart3 className="h-4 w-4 text-primary" />
            </div>
            <h2 className="text-lg font-semibold">How the PMF Ontology Works</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs text-muted-foreground">
            <div className="p-3 rounded-xl bg-background/40 border border-border/50">
              <div className="font-semibold text-foreground/90 mb-1">1. Central Hub</div>
              <p className="leading-relaxed">
                <strong className="text-foreground/80">ProductMarketFit</strong> sits at the center of the graph. All other concepts — features, campaigns, experiments, metrics — connect to it directly or indirectly.
              </p>
            </div>
            <div className="p-3 rounded-xl bg-background/40 border border-border/50">
              <div className="font-semibold text-foreground/90 mb-1">2. 7 Domains, 44 Types</div>
              <p className="leading-relaxed">
                Node types span seven business domains: PMF Central, Product, Core Entities, CRM, GTM, Marketing, and Research. Each type has a specific color in the graph.
              </p>
            </div>
            <div className="p-3 rounded-xl bg-background/40 border border-border/50">
              <div className="font-semibold text-foreground/90 mb-1">3. Semantic Edges</div>
              <p className="leading-relaxed">
                Nodes are linked by named predicates like <em className="text-foreground/80">contributesToPMF</em>, <em className="text-foreground/80">hasEvidence</em>, <em className="text-foreground/80">addresses</em> — making relationships meaningful, not just structural.
              </p>
            </div>
          </div>
        </div>

        <div className="glass-panel p-5 border-card-border/70 enter-fade-up" data-testid="section-domains">
          <h2 className="text-lg font-semibold mb-1">Domains & Node Types</h2>
          <p className="text-xs text-muted-foreground mb-4">
            Click any domain below to see its node types and what they represent. Colors match the 3D graph visualization.
          </p>
          <div className="space-y-2">
            {DOMAINS.map((d, i) => (
              <DomainSection key={d.name} domain={d} defaultOpen={i === 0} />
            ))}
          </div>
        </div>

        <div className="glass-panel p-5 border-card-border/70 enter-fade-up" data-testid="section-predicates">
          <button
            className="w-full flex items-center justify-between gap-2 text-left"
            onClick={() => setShowPredicates(!showPredicates)}
            data-testid="btn-toggle-predicates"
          >
            <div>
              <h2 className="text-lg font-semibold">Relationship Predicates</h2>
              <p className="text-xs text-muted-foreground">
                {PREDICATES.length} named predicates define how nodes connect in the knowledge graph.
              </p>
            </div>
            <div className="shrink-0 text-muted-foreground">
              {showPredicates ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
            </div>
          </button>

          {showPredicates && (
            <div className="mt-4 space-y-1">
              {PREDICATES.map((p) => (
                <div key={p.name} className="flex items-start gap-2 py-2 px-3 rounded-lg bg-background/30 text-xs">
                  <code className="shrink-0 px-1.5 py-0.5 rounded bg-primary/10 text-primary font-mono text-[11px] font-medium" data-testid={`predicate-${p.name}`}>
                    {p.name}
                  </code>
                  <div className="flex items-center gap-1 shrink-0 text-muted-foreground">
                    <span className="text-foreground/70">{p.from}</span>
                    <ArrowRight className="h-3 w-3" />
                    <span className="text-foreground/70">{p.to}</span>
                  </div>
                  <span className="text-muted-foreground leading-relaxed">{p.desc}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {showEditor && (
          <div className="glass-panel p-5 border-card-border/70 enter-fade-up" data-testid="section-editor">
            <div className="flex items-center justify-between gap-3 mb-3">
              <div>
                <h2 className="text-lg font-semibold">Ontology Document Editor</h2>
                <p className="text-xs text-muted-foreground">
                  {existing
                    ? `Currently loaded: "${existing.title}". Upload or paste a new version to replace it.`
                    : "No ontology document loaded yet. Upload or paste your OWL/TTL text."}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  className="rounded-xl"
                  onClick={() => ontology.refetch()}
                  data-testid="btn-ontology-refresh"
                >
                  <RefreshCw className="h-4 w-4" />
                  Refresh
                </Button>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".txt,.md,.ttl,.owl,.rdf,.json"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const text = await file.text();
                    setRawText(text);
                    setSourceFilename(file.name);
                    toast({ title: "Loaded", description: `Imported ${file.name} into editor.` });
                    if (fileRef.current) fileRef.current.value = "";
                  }}
                  data-testid="input-ontology-file"
                />
                <Button
                  className="rounded-xl bg-gradient-to-r from-primary/95 to-primary/70 text-primary-foreground shadow-lg shadow-primary/20"
                  onClick={() => fileRef.current?.click()}
                  data-testid="btn-ontology-upload"
                >
                  <FileUp className="h-4 w-4" />
                  Upload
                </Button>
              </div>
            </div>

            {ontology.isLoading ? (
              <LoadingScreen label="Checking ontology status…" data-testid="loading-ontology" />
            ) : ontology.error ? (
              <EmptyState
                icon={TriangleAlert}
                title="Failed to load ontology"
                description={(ontology.error as Error).message}
                actions={
                  <Button className="rounded-xl" onClick={() => ontology.refetch()} data-testid="btn-ontology-retry">
                    Retry
                  </Button>
                }
                data-testid="err-ontology"
              />
            ) : (
              <div className="grid grid-cols-1 gap-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <Input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Ontology title"
                    className="h-11 rounded-xl bg-background/40 border-2 border-border/80 focus:border-primary focus:ring-4 focus:ring-primary/10"
                    data-testid="input-ontology-title"
                  />
                  <Input
                    value={sourceFilename}
                    onChange={(e) => setSourceFilename(e.target.value)}
                    placeholder="Source filename (optional)"
                    className="h-11 rounded-xl bg-background/40 border-2 border-border/80 focus:border-accent focus:ring-4 focus:ring-accent/10"
                    data-testid="input-ontology-filename"
                  />
                </div>
                <Textarea
                  value={rawText}
                  onChange={(e) => setRawText(e.target.value)}
                  placeholder="Paste OWL/TTL ontology raw text here…"
                  className="min-h-[280px] rounded-xl bg-background/40 border-2 border-border/80 focus-visible:ring-4 focus-visible:ring-primary/10 focus-visible:border-primary/60 font-mono text-xs"
                  data-testid="input-ontology-raw"
                />
                <div className="flex items-center justify-between gap-2">
                  <div className="text-[11px] text-muted-foreground">
                    Accepts .ttl, .owl, .rdf, or plain text. The backend stores the raw content.
                  </div>
                  <Button
                    onClick={async () => {
                      try {
                        await upsert.mutateAsync({
                          title: title.trim(),
                          sourceFilename: sourceFilename.trim() || null,
                          rawText,
                        } as any);
                        toast({ title: "Saved", description: "Ontology document updated." });
                        setRawText("");
                      } catch (e: any) {
                        toast({
                          title: "Save failed",
                          description: e?.message ?? "Unknown error",
                          variant: "destructive",
                        });
                      }
                    }}
                    disabled={!canSave || upsert.isPending}
                    className="rounded-xl bg-gradient-to-r from-accent/95 to-accent/65 text-accent-foreground shadow-lg shadow-accent/20"
                    data-testid="btn-ontology-save"
                  >
                    {upsert.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
                    {upsert.isPending ? "Saving…" : "Save ontology"}
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
