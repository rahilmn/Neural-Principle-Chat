import { useMemo, useState } from "react";
import { FileText, ShieldAlert, Sparkles, TriangleAlert, MessageSquare, Brain } from "lucide-react";
import AppTopBar from "@/components/AppTopBar";
import ResizableSplit from "@/components/ResizableSplit";
import QueryChatPanel from "@/components/chat/QueryChatPanel";
import EmbedAnalyzePanel from "@/components/chat/EmbedAnalyzePanel";
import GraphCanvas from "@/components/graph/GraphCanvas";
import GraphNodeDetails from "@/components/graph/GraphNodeDetails";
import GraphToolbox from "@/components/graph/GraphToolbox";
import { GlassCard } from "@/components/GlassCard";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import LoadingScreen from "@/components/LoadingScreen";
import EmptyState from "@/components/EmptyState";
import { useOntology } from "@/hooks/use-ontology";
import { useGraphSnapshot } from "@/hooks/use-graph";
import { OWL_TYPES } from "@shared/schema";
import { cn } from "@/lib/utils";

type PanelMode = "query" | "analyze";

export default function Workbench() {
  const { toast } = useToast();
  const ontology = useOntology();
  const snapshot = useGraphSnapshot();

  const [mode, setMode] = useState<PanelMode>("query");
  const [queryConversationId, setQueryConversationId] = useState<number | null>(null);
  const [analyzeConversationId, setAnalyzeConversationId] = useState<number | null>(null);

  const [selectedIri, setSelectedIri] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [q, setQ] = useState<string>("");

  const nodes = snapshot.data?.nodes ?? [];
  const edges = snapshot.data?.edges ?? [];

  const filteredNodes = useMemo(() => {
    const query = q.trim().toLowerCase();
    return nodes.filter((n) => {
      if (typeFilter !== "all" && n.type !== typeFilter) return false;
      if (!query) return true;
      const hay = `${n.label ?? ""} ${n.iri} ${n.description ?? ""}`.toLowerCase();
      return hay.includes(query);
    });
  }, [nodes, q, typeFilter]);

  const filteredIris = useMemo(() => new Set(filteredNodes.map((n) => n.iri)), [filteredNodes]);

  const filteredEdges = useMemo(() => {
    return edges.filter((e) => filteredIris.has(e.fromNodeIri) && filteredIris.has(e.toNodeIri));
  }, [edges, filteredIris]);

  const selectedNode = useMemo(() => {
    if (!selectedIri) return null;
    return nodes.find((n) => n.iri === selectedIri) ?? null;
  }, [nodes, selectedIri]);

  const highlight = useMemo(() => {
    if (!selectedNode) return undefined;
    const set = new Set<string>();
    set.add(selectedNode.iri);
    for (const e of edges) {
      if (e.fromNodeIri === selectedNode.iri) set.add(e.toNodeIri);
      if (e.toNodeIri === selectedNode.iri) set.add(e.fromNodeIri);
    }
    return set;
  }, [edges, selectedNode]);

  const left = (
    <div className="h-full flex flex-col">
      {!ontology.isLoading && ontology.data === null ? (
        <div className="mb-3">
          <GlassCard className="p-4 border-card-border/70">
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 rounded-2xl bg-destructive/10 ring-1 ring-destructive/20 grid place-items-center shadow-sm shadow-black/40">
                <ShieldAlert className="h-5 w-5 text-destructive" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold">
                  Ontology not loaded
                </div>
                <div className="mt-1 text-sm text-muted-foreground leading-relaxed">
                  The backend returned 404 for <code>/api/ontology</code>.
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Button
                    className={cn(
                      "rounded-xl bg-gradient-to-r from-destructive/90 to-destructive/70",
                      "text-destructive-foreground shadow-lg shadow-destructive/15",
                    )}
                    onClick={() => {
                      toast({
                        title: "Go to Ontology",
                        description: "Use the Ontology page to upload/load the raw OWL text.",
                      });
                      window.location.href = "/ontology";
                    }}
                    data-testid="btn-go-ontology"
                  >
                    <FileText className="h-4 w-4" />
                    Load Ontology
                  </Button>
                  <Button
                    variant="secondary"
                    className="rounded-xl"
                    onClick={() => ontology.refetch()}
                    data-testid="btn-refetch-ontology"
                  >
                    Retry
                  </Button>
                </div>
              </div>
            </div>
          </GlassCard>
        </div>
      ) : null}

      <div className="glass-panel p-3 border-card-border/70 mb-3">
        <div className="flex items-center gap-2">
          <Button
            variant={mode === "query" ? "default" : "secondary"}
            className={cn(
              "flex-1 rounded-xl gap-2",
              mode === "query" && "bg-gradient-to-r from-primary/95 to-primary/70 text-primary-foreground shadow-lg shadow-primary/20",
            )}
            onClick={() => setMode("query")}
            data-testid="btn-mode-query"
          >
            <MessageSquare className="h-4 w-4" />
            Query Chat
          </Button>
          <Button
            variant={mode === "analyze" ? "default" : "secondary"}
            className={cn(
              "flex-1 rounded-xl gap-2",
              mode === "analyze" && "bg-gradient-to-r from-accent/95 to-accent/65 text-accent-foreground shadow-lg shadow-accent/20",
            )}
            onClick={() => setMode("analyze")}
            data-testid="btn-mode-analyze"
          >
            <Brain className="h-4 w-4" />
            Embed & Analyze
          </Button>
        </div>
      </div>

      <div className="flex-1 min-h-0">
        {mode === "query" ? (
          <QueryChatPanel
            selectedId={queryConversationId}
            onSelectId={(id) => setQueryConversationId(id || null)}
          />
        ) : (
          <EmbedAnalyzePanel
            selectedId={analyzeConversationId}
            onSelectId={(id) => setAnalyzeConversationId(id || null)}
            onGraphUpdated={() => snapshot.refetch()}
          />
        )}
      </div>
    </div>
  );

  const right = (
    <div className="h-full flex flex-col overflow-hidden enter-fade-up">
      <div className="glass-panel p-3 border-card-border/70 flex-1 flex flex-col min-h-0 overflow-hidden">
        <div className="flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <h2 className="text-lg leading-none">
              <span className="text-grad">OWL Graph</span>
            </h2>
            <p className="mt-1 text-xs text-muted-foreground leading-relaxed truncate">
              Explore the NeuralPrinciples knowledge structure.
            </p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            className="rounded-xl shrink-0"
            onClick={() => snapshot.refetch()}
            data-testid="btn-refresh-snapshot"
          >
            <Sparkles className="h-4 w-4" />
            Refresh
          </Button>
        </div>

        <div className="mt-2 grid grid-cols-1 lg:grid-cols-[1fr_160px_80px] gap-2 shrink-0">
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search nodes…"
            className="h-8 text-sm rounded-xl bg-background/40 border border-border/80"
            data-testid="input-graph-search"
          />
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger
              className="h-8 text-sm rounded-xl bg-background/40 border border-border/80"
              data-testid="select-type-filter"
            >
              <SelectValue placeholder="Filter" />
            </SelectTrigger>
            <SelectContent className="bg-popover border-popover-border">
              <SelectItem value="all">All types</SelectItem>
              {OWL_TYPES.map((t) => (
                <SelectItem key={t} value={t}>
                  {t}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button
            variant="secondary"
            size="sm"
            className="rounded-xl"
            onClick={() => {
              setQ("");
              setTypeFilter("all");
            }}
            data-testid="btn-clear-filters"
          >
            Clear
          </Button>
        </div>

        <div className="mt-2 flex-1 grid grid-cols-1 xl:grid-cols-[1fr_280px] gap-2 min-h-0 overflow-hidden">
          {snapshot.isLoading ? (
            <div className="xl:col-span-2">
              <LoadingScreen label="Fetching graph snapshot…" data-testid="loading-graph" />
            </div>
          ) : snapshot.error ? (
            <div className="xl:col-span-2">
              <EmptyState
                icon={TriangleAlert}
                title="Failed to load graph"
                description={(snapshot.error as Error).message}
                actions={
                  <Button
                    size="sm"
                    className="rounded-xl"
                    onClick={() => snapshot.refetch()}
                    data-testid="btn-retry-graph"
                  >
                    Retry
                  </Button>
                }
                data-testid="err-graph"
              />
            </div>
          ) : nodes.length === 0 ? (
            <div className="xl:col-span-2">
              <EmptyState
                icon={Sparkles}
                title="Graph is empty"
                description="Use Embed & Analyze to add information."
                data-testid="empty-graph"
              />
            </div>
          ) : (
            <>
              <GraphCanvas
                nodes={filteredNodes}
                edges={filteredEdges}
                selectedIri={selectedIri}
                onSelectIri={setSelectedIri}
                highlightedIris={highlight}
                data-testid="graph-canvas"
                className="h-full min-h-[200px]"
              />

              <div className="overflow-y-auto space-y-2 min-h-0">
                <GraphNodeDetails
                  node={selectedNode}
                  edges={edges}
                  onJumpToIri={(iri) => setSelectedIri(iri)}
                />
                <GraphToolbox nodes={nodes} edges={edges} selectedIri={selectedIri} />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="app-shell min-h-screen">
      <div className="bg-atmosphere" />
      <div className="grain" />
      <AppTopBar />

      <ResizableSplit
        left={left}
        right={right}
        data-testid="layout-split"
      />
    </div>
  );
}
