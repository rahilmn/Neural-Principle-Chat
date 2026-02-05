import { useMemo, useState } from "react";
import { Sparkles, TriangleAlert, MessageSquare, Brain, RefreshCw, Network } from "lucide-react";
import { Link } from "wouter";
import QueryChatPanel from "@/components/chat/QueryChatPanel";
import EmbedAnalyzePanel from "@/components/chat/EmbedAnalyzePanel";
import GraphCanvas3D from "@/components/graph/GraphCanvas3D";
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

  return (
    <div style={{ height: "100vh", width: "100vw", display: "flex", flexDirection: "column", overflow: "hidden", background: "hsl(222 47% 5%)" }}>
      {/* Top Navigation Bar */}
      <header style={{ height: "40px", flexShrink: 0, borderBottom: "1px solid hsl(220 30% 16% / 0.5)", background: "hsl(222 47% 5% / 0.6)", backdropFilter: "blur(12px)", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 12px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <div style={{ width: "24px", height: "24px", borderRadius: "6px", background: "linear-gradient(135deg, hsl(188 92% 52% / 0.25), hsl(268 92% 68% / 0.2))", display: "grid", placeItems: "center" }}>
            <Network style={{ width: "14px", height: "14px", color: "hsl(188 92% 52%)" }} />
          </div>
          <div>
            <div style={{ fontSize: "10px", color: "hsl(215 20% 70%)", lineHeight: 1 }}>NeuralPrinciples</div>
            <div style={{ fontSize: "12px", color: "hsl(210 40% 98%)", lineHeight: 1 }}>OWL Workbench</div>
          </div>
        </div>
        <nav style={{ display: "flex", gap: "4px" }}>
          <Link href="/" style={{ padding: "4px 8px", borderRadius: "6px", fontSize: "11px", color: "hsl(188 92% 52%)", background: "hsl(188 92% 52% / 0.15)", textDecoration: "none" }} data-testid="nav-workbench">Workbench</Link>
          <Link href="/graph" style={{ padding: "4px 8px", borderRadius: "6px", fontSize: "11px", color: "hsl(215 20% 70%)", textDecoration: "none" }} data-testid="nav-graph">Graph</Link>
          <Link href="/ontology" style={{ padding: "4px 8px", borderRadius: "6px", fontSize: "11px", color: "hsl(215 20% 70%)", textDecoration: "none" }} data-testid="nav-ontology">Ontology</Link>
          <Link href="/settings" style={{ padding: "4px 8px", borderRadius: "6px", fontSize: "11px", color: "hsl(215 20% 70%)", textDecoration: "none" }} data-testid="nav-settings">Settings</Link>
        </nav>
      </header>

      {/* Main Content Area */}
      <main style={{ flex: 1, display: "flex", overflow: "hidden", padding: "6px", gap: "6px" }}>
        {/* Left Panel - Chat */}
        <div style={{ width: "34%", minWidth: "280px", display: "flex", flexDirection: "column", overflow: "hidden" }}>
          {/* Mode Toggle */}
          <div style={{ display: "flex", gap: "4px", marginBottom: "6px", flexShrink: 0 }}>
            <Button
              variant={mode === "query" ? "default" : "ghost"}
              size="sm"
              className={cn("flex-1 h-7 text-xs rounded-md gap-1", mode === "query" && "bg-primary text-primary-foreground")}
              onClick={() => setMode("query")}
              data-testid="btn-mode-query"
            >
              <MessageSquare className="h-3 w-3" />
              Query
            </Button>
            <Button
              variant={mode === "analyze" ? "default" : "ghost"}
              size="sm"
              className={cn("flex-1 h-7 text-xs rounded-md gap-1", mode === "analyze" && "bg-accent text-accent-foreground")}
              onClick={() => setMode("analyze")}
              data-testid="btn-mode-analyze"
            >
              <Brain className="h-3 w-3" />
              Embed
            </Button>
          </div>

          {/* Chat Panel */}
          <div style={{ flex: 1, overflow: "hidden" }}>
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

        {/* Right Panel - Graph */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", borderRadius: "8px", border: "1px solid hsl(220 30% 18% / 0.7)", background: "hsl(222 47% 8% / 0.5)" }}>
          {/* Graph Header */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "6px 8px", borderBottom: "1px solid hsl(220 30% 16% / 0.5)", flexShrink: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <Sparkles style={{ width: "14px", height: "14px", color: "hsl(188 92% 52%)" }} />
              <span style={{ fontSize: "12px", fontWeight: 500, color: "hsl(210 40% 98%)" }}>Graph</span>
              <span style={{ fontSize: "10px", color: "hsl(215 20% 70%)" }}>({nodes.length})</span>
            </div>
            <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => snapshot.refetch()} data-testid="btn-refresh-snapshot">
              <RefreshCw className="h-3 w-3" />
            </Button>
          </div>

          {/* Search/Filter Bar */}
          <div style={{ display: "flex", alignItems: "center", gap: "6px", padding: "6px 8px", borderBottom: "1px solid hsl(220 30% 16% / 0.3)", background: "hsl(0 0% 0% / 0.1)", flexShrink: 0 }}>
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search…"
              className="h-6 text-xs rounded bg-background/50 border-border/60 flex-1"
              data-testid="input-graph-search"
            />
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="h-6 text-xs rounded bg-background/50 border-border/60 w-24" data-testid="select-type-filter">
                <SelectValue placeholder="Type" />
              </SelectTrigger>
              <SelectContent className="bg-popover border-popover-border">
                <SelectItem value="all">All</SelectItem>
                {OWL_TYPES.map((t) => (
                  <SelectItem key={t} value={t}>{t}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="ghost" size="sm" className="h-6 px-2 text-xs" onClick={() => { setQ(""); setTypeFilter("all"); }} data-testid="btn-clear-filters">
              Clear
            </Button>
          </div>

          {/* Graph Content */}
          <div style={{ flex: 1, display: "grid", gridTemplateColumns: "1fr 220px", gap: "6px", padding: "6px", overflow: "hidden" }}>
            {snapshot.isLoading ? (
              <div style={{ gridColumn: "span 2", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <LoadingScreen label="Loading graph…" data-testid="loading-graph" />
              </div>
            ) : snapshot.error ? (
              <div style={{ gridColumn: "span 2", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <EmptyState
                  icon={TriangleAlert}
                  title="Failed to load"
                  description={(snapshot.error as Error).message}
                  actions={<Button size="sm" onClick={() => snapshot.refetch()} data-testid="btn-retry-graph">Retry</Button>}
                  data-testid="err-graph"
                />
              </div>
            ) : nodes.length === 0 ? (
              <div style={{ gridColumn: "span 2", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <EmptyState
                  icon={Sparkles}
                  title="Empty graph"
                  description="Use Embed mode to add content."
                  data-testid="empty-graph"
                />
              </div>
            ) : (
              <>
                <GraphCanvas3D
                  nodes={filteredNodes}
                  edges={filteredEdges}
                  selectedIri={selectedIri}
                  onSelectIri={setSelectedIri}
                  highlightedIris={highlight}
                  data-testid="graph-canvas"
                  className="h-full min-h-[150px] rounded-lg"
                />
                <div style={{ overflowY: "auto" }}>
                  <GraphNodeDetails node={selectedNode} edges={edges} onJumpToIri={(iri) => setSelectedIri(iri)} />
                  <GraphToolbox nodes={nodes} edges={edges} selectedIri={selectedIri} />
                </div>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
