import { useMemo, useState } from "react";
import { Sparkles, TriangleAlert } from "lucide-react";
import AppTopBar from "@/components/AppTopBar";
import LoadingScreen from "@/components/LoadingScreen";
import EmptyState from "@/components/EmptyState";
import GraphCanvas3D from "@/components/graph/GraphCanvas3D";
import GraphNodeDetails from "@/components/graph/GraphNodeDetails";
import GraphFilterPanel, { useGraphFilters } from "@/components/graph/GraphFilterPanel";
import { Button } from "@/components/ui/button";
import { useGraphSnapshot } from "@/hooks/use-graph";

export default function GraphExplorer() {
  const snapshot = useGraphSnapshot();
  const [selectedIri, setSelectedIri] = useState<string | null>(null);

  const nodes = snapshot.data?.nodes ?? [];
  const edges = snapshot.data?.edges ?? [];

  const {
    filters,
    filteredNodes,
    filteredEdges,
    activeFilterCount,
    availableTypes,
    availablePredicates,
    availableAbstractionLevels,
    availableConceptualRoles,
    clearAll,
    updateFilter,
    toggleInSet,
  } = useGraphFilters(nodes, edges);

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
          <div className="flex items-start justify-between gap-3 flex-wrap">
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

          <div className="mt-4 p-3 rounded-lg border border-border/40 bg-background/30 max-h-[50vh] overflow-y-auto">
            <GraphFilterPanel
              allNodes={nodes}
              allEdges={edges}
              filters={filters}
              activeFilterCount={activeFilterCount}
              availableTypes={availableTypes}
              availablePredicates={availablePredicates}
              availableAbstractionLevels={availableAbstractionLevels}
              availableConceptualRoles={availableConceptualRoles}
              filteredNodeCount={filteredNodes.length}
              filteredEdgeCount={filteredEdges.length}
              clearAll={clearAll}
              updateFilter={updateFilter}
              toggleInSet={toggleInSet}
            />
          </div>

          <div className="mt-4 grid grid-cols-1 xl:grid-cols-[1fr_440px] gap-3">
            {snapshot.isLoading ? (
              <div className="xl:col-span-2">
                <LoadingScreen label="Loading graph..." data-testid="loading-graph-page" />
              </div>
            ) : snapshot.error ? (
              <div className="xl:col-span-2">
                <EmptyState
                  icon={TriangleAlert}
                  title="Couldn't load graph"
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
