import { useMemo, useState } from "react";
import { Sparkles, TriangleAlert } from "lucide-react";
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
    <div className="h-full flex flex-col overflow-hidden p-4 gap-3">
      <div className="flex items-start justify-between gap-3 flex-wrap flex-shrink-0">
        <div>
          <h1 className="text-lg font-semibold" data-testid="text-page-title">Graph Explorer</h1>
          <p className="text-sm text-muted-foreground">
            {nodes.length} nodes, {edges.length} edges
          </p>
        </div>
        <Button
          variant="secondary"
          onClick={() => snapshot.refetch()}
          data-testid="btn-graph-refresh"
        >
          <Sparkles className="h-4 w-4" />
          Refresh
        </Button>
      </div>

      <div className="flex-shrink-0 p-3 rounded-md border border-border/40 bg-background/30 max-h-[30vh] overflow-y-auto">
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

      <div className="flex-1 grid grid-cols-1 xl:grid-cols-[1fr_380px] gap-3 min-h-0">
        {snapshot.isLoading ? (
          <div className="xl:col-span-2 flex items-center justify-center">
            <LoadingScreen label="Loading graph..." data-testid="loading-graph-page" />
          </div>
        ) : snapshot.error ? (
          <div className="xl:col-span-2 flex items-center justify-center">
            <EmptyState
              icon={TriangleAlert}
              title="Couldn't load graph"
              description={(snapshot.error as Error).message}
              actions={
                <Button onClick={() => snapshot.refetch()} data-testid="btn-graph-retry">
                  Retry
                </Button>
              }
              data-testid="graph-error"
            />
          </div>
        ) : nodes.length === 0 ? (
          <div className="xl:col-span-2 flex items-center justify-center">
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
              className="h-full min-h-[200px] rounded-lg"
            />
            <div className="overflow-y-auto">
              <GraphNodeDetails
                node={selectedNode}
                edges={edges}
                onJumpToIri={(iri) => setSelectedIri(iri)}
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
