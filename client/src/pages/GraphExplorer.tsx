import { useMemo, useState } from "react";
import { Search, Sparkles, TriangleAlert } from "lucide-react";
import AppTopBar from "@/components/AppTopBar";
import LoadingScreen from "@/components/LoadingScreen";
import EmptyState from "@/components/EmptyState";
import GraphCanvas3D from "@/components/graph/GraphCanvas3D";
import GraphNodeDetails from "@/components/graph/GraphNodeDetails";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useGraphSnapshot } from "@/hooks/use-graph";
import { OWL_TYPES } from "@shared/schema";

export default function GraphExplorer() {
  const snapshot = useGraphSnapshot();
  const [selectedIri, setSelectedIri] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [type, setType] = useState<string>("all");

  const nodes = snapshot.data?.nodes ?? [];
  const edges = snapshot.data?.edges ?? [];

  const filteredNodes = useMemo(() => {
    const query = q.trim().toLowerCase();
    return nodes.filter((n) => {
      if (type !== "all" && n.type !== type) return false;
      if (!query) return true;
      const hay = `${n.label ?? ""} ${n.iri} ${n.description ?? ""}`.toLowerCase();
      return hay.includes(query);
    });
  }, [nodes, q, type]);

  const iris = useMemo(() => new Set(filteredNodes.map((n) => n.iri)), [filteredNodes]);
  const filteredEdges = useMemo(
    () => edges.filter((e) => iris.has(e.fromNodeIri) && iris.has(e.toNodeIri)),
    [edges, iris],
  );

  const selectedNode = useMemo(() => {
    if (!selectedIri) return null;
    return nodes.find((n) => n.iri === selectedIri) ?? null;
  }, [nodes, selectedIri]);

  return (
    <div className="app-shell min-h-screen">
      <div className="bg-atmosphere" />
      <div className="grain" />
      <AppTopBar />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="glass-panel p-5 border-card-border/70 enter-fade-up">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h1 className="text-3xl">
                <span className="text-grad">Graph Explorer</span>
              </h1>
              <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                Dedicated graph view for analysis, filtering, and inspection.
              </p>
            </div>
            <Button
              variant="secondary"
              className="rounded-xl"
              onClick={() => snapshot.refetch()}
              data-testid="btn-graph-refresh"
            >
              <Sparkles className="h-4 w-4" />
              Refresh
            </Button>
          </div>

          <div className="mt-4 grid grid-cols-1 md:grid-cols-[1fr_220px_160px] gap-2">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search nodes…"
                className="h-11 pl-10 rounded-xl bg-background/40 border-2 border-border/80 focus:border-primary focus:ring-4 focus:ring-primary/10"
                data-testid="input-graph-q"
              />
            </div>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger
                className="h-11 rounded-xl bg-background/40 border-2 border-border/80 focus:ring-4 focus:ring-accent/10 focus:border-accent/60"
                data-testid="select-graph-type"
              >
                <SelectValue placeholder="Type" />
              </SelectTrigger>
              <SelectContent className="bg-popover border-popover-border">
                <SelectItem value="all">All</SelectItem>
                {OWL_TYPES.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              variant="secondary"
              className="rounded-xl"
              onClick={() => {
                setQ("");
                setType("all");
              }}
              data-testid="btn-graph-clear"
            >
              Clear
            </Button>
          </div>

          <div className="mt-4 grid grid-cols-1 xl:grid-cols-[1fr_440px] gap-3">
            {snapshot.isLoading ? (
              <div className="xl:col-span-2">
                <LoadingScreen label="Loading graph…" data-testid="loading-graph-page" />
              </div>
            ) : snapshot.error ? (
              <div className="xl:col-span-2">
                <EmptyState
                  icon={TriangleAlert}
                  title="Couldn’t load graph"
                  description={(snapshot.error as Error).message}
                  actions={
                    <Button
                      className="rounded-xl"
                      onClick={() => snapshot.refetch()}
                      data-testid="btn-graph-retry"
                    >
                      Retry
                    </Button>
                  }
                  data-testid="graph-error"
                />
              </div>
            ) : nodes.length === 0 ? (
              <div className="xl:col-span-2">
                <EmptyState
                  icon={Sparkles}
                  title="No nodes yet"
                  description="Go to Workbench and ingest text or a file."
                  data-testid="graph-empty"
                />
              </div>
            ) : (
              <>
                <GraphCanvas3D
                  nodes={filteredNodes}
                  edges={filteredEdges}
                  selectedIri={selectedIri}
                  onSelectIri={setSelectedIri}
                  data-testid="graph-canvas-page"
                  className="h-[66vh]"
                />
                <GraphNodeDetails
                  node={selectedNode}
                  edges={edges}
                  onJumpToIri={(iri) => setSelectedIri(iri)}
                />
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
