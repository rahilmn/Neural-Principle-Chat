import { useMemo, useState } from "react";
import { Sparkles, TriangleAlert, MessageSquare, Brain, RefreshCw } from "lucide-react";
import AppTopBar from "@/components/AppTopBar";
import ResizableSplit from "@/components/ResizableSplit";
import QueryChatPanel from "@/components/chat/QueryChatPanel";
import EmbedAnalyzePanel from "@/components/chat/EmbedAnalyzePanel";
import GraphCanvas from "@/components/graph/GraphCanvas";
import GraphNodeDetails from "@/components/graph/GraphNodeDetails";
import GraphToolbox from "@/components/graph/GraphToolbox";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import LoadingScreen from "@/components/LoadingScreen";
import EmptyState from "@/components/EmptyState";
import { useGraphSnapshot } from "@/hooks/use-graph";
import { OWL_TYPES } from "@shared/schema";
import { cn } from "@/lib/utils";

type PanelMode = "query" | "analyze";

export default function Workbench() {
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
    <div className="h-full flex flex-col overflow-hidden">
      <div className="flex items-center gap-0.5 mb-1 shrink-0">
        <Button
          variant={mode === "query" ? "default" : "ghost"}
          size="sm"
          className={cn(
            "flex-1 h-6 text-[11px] rounded-md gap-1",
            mode === "query" && "bg-primary text-primary-foreground"
          )}
          onClick={() => setMode("query")}
          data-testid="btn-mode-query"
        >
          <MessageSquare className="h-2.5 w-2.5" />
          Query
        </Button>
        <Button
          variant={mode === "analyze" ? "default" : "ghost"}
          size="sm"
          className={cn(
            "flex-1 h-6 text-[11px] rounded-md gap-1",
            mode === "analyze" && "bg-accent text-accent-foreground"
          )}
          onClick={() => setMode("analyze")}
          data-testid="btn-mode-analyze"
        >
          <Brain className="h-2.5 w-2.5" />
          Embed
        </Button>
      </div>

      <div className="flex-1 min-h-0 overflow-hidden">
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
    <div className="h-full flex flex-col overflow-hidden rounded-lg border border-card-border/70 bg-card/50">
      <div className="flex items-center justify-between gap-1 px-1.5 py-1 border-b border-border/50 bg-gradient-to-b from-white/5 to-transparent shrink-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <Sparkles className="h-3 w-3 text-primary shrink-0" />
          <span className="text-xs font-medium">Graph</span>
          <span className="text-[10px] text-muted-foreground">({nodes.length})</span>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="h-5 w-5 p-0"
          onClick={() => snapshot.refetch()}
          data-testid="btn-refresh-snapshot"
        >
          <RefreshCw className="h-2.5 w-2.5" />
        </Button>
      </div>

      <div className="flex items-center gap-1 px-1.5 py-1 border-b border-border/30 bg-black/10 shrink-0">
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search…"
          className="h-5 text-[10px] rounded bg-background/50 border-border/60 flex-1"
          data-testid="input-graph-search"
        />
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="h-5 text-[10px] rounded bg-background/50 border-border/60 w-20" data-testid="select-type-filter">
            <SelectValue placeholder="Type" />
          </SelectTrigger>
          <SelectContent className="bg-popover border-popover-border">
            <SelectItem value="all">All</SelectItem>
            {OWL_TYPES.map((t) => (
              <SelectItem key={t} value={t}>{t}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button variant="ghost" size="sm" className="h-5 px-1.5 text-[10px]" onClick={() => { setQ(""); setTypeFilter("all"); }} data-testid="btn-clear-filters">
          Clear
        </Button>
      </div>

      <div className="flex-1 grid grid-cols-1 xl:grid-cols-[1fr_220px] gap-1 p-1 min-h-0 overflow-hidden">
        {snapshot.isLoading ? (
          <div className="xl:col-span-2 flex items-center justify-center">
            <LoadingScreen label="Loading graph…" data-testid="loading-graph" />
          </div>
        ) : snapshot.error ? (
          <div className="xl:col-span-2 flex items-center justify-center">
            <EmptyState
              icon={TriangleAlert}
              title="Failed to load"
              description={(snapshot.error as Error).message}
              actions={<Button size="sm" onClick={() => snapshot.refetch()} data-testid="btn-retry-graph">Retry</Button>}
              data-testid="err-graph"
            />
          </div>
        ) : nodes.length === 0 ? (
          <div className="xl:col-span-2 flex items-center justify-center">
            <EmptyState
              icon={Sparkles}
              title="Empty graph"
              description="Use Embed mode to add content."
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
              className="h-full min-h-[150px] rounded-lg"
            />
            <div className="overflow-y-auto space-y-1.5 min-h-0">
              <GraphNodeDetails node={selectedNode} edges={edges} onJumpToIri={(iri) => setSelectedIri(iri)} />
              <GraphToolbox nodes={nodes} edges={edges} selectedIri={selectedIri} />
            </div>
          </>
        )}
      </div>
    </div>
  );

  return (
    <div className="app-shell h-screen w-full flex flex-col overflow-hidden">
      <div className="bg-atmosphere" />
      <div className="grain" />
      <AppTopBar />
      <div className="flex-1 min-h-0">
        <ResizableSplit left={left} right={right} data-testid="layout-split" />
      </div>
    </div>
  );
}
