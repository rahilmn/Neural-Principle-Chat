import { useMemo, useState, useCallback } from "react";
import { ChevronDown, ChevronUp, Search, SlidersHorizontal, X, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import type { GraphNode, GraphEdge } from "@shared/schema";
import { cn } from "@/lib/utils";

const DOMAIN_GROUPS: Record<string, string[]> = {
  "PMF Central": ["ProductMarketFit", "PMFEvidence", "PMFScore"],
  "Product": ["Product", "ProductVersion", "Feature", "UserStory", "PainPoint", "Benefit", "Experiment", "UsabilityTest", "Prototype"],
  "Core": ["Actor", "Person", "Organization", "Role", "Process", "Activity", "Artifact", "Metric", "State", "Event"],
  "CRM & Sales": ["Lead", "Contact", "Account", "Opportunity", "SalesRep", "Interaction"],
  "GTM & Ops": ["GTMStrategy", "SalesPlay", "ChannelPartner", "Budget"],
  "Marketing": ["Channel", "Campaign", "Touchpoint", "CreativeAsset", "AttributionModel"],
  "Research": ["Geography", "Industry", "CompanyProfile", "PersonProfile", "Survey", "Dataset", "DataSource"],
};

const DEGREE_PRESETS = [
  { label: "All nodes", value: 0 },
  { label: "Top 50%", value: 50 },
  { label: "Top 25%", value: 25 },
  { label: "Top 10%", value: 10 },
  { label: "Top 5%", value: 5 },
] as const;

export interface GraphFilters {
  searchQuery: string;
  degreePercentile: number;
  selectedTypes: Set<string>;
  selectedPredicates: Set<string>;
  selectedAbstractionLevels: Set<string>;
  selectedConceptualRoles: Set<string>;
}

const DEFAULT_FILTERS: GraphFilters = {
  searchQuery: "",
  degreePercentile: 0,
  selectedTypes: new Set(),
  selectedPredicates: new Set(),
  selectedAbstractionLevels: new Set(),
  selectedConceptualRoles: new Set(),
};

export function useGraphFilters(nodes: GraphNode[], edges: GraphEdge[]) {
  const [filters, setFilters] = useState<GraphFilters>(DEFAULT_FILTERS);

  const nodeDegrees = useMemo(() => {
    const map = new Map<string, number>();
    nodes.forEach((n) => map.set(n.iri, 0));
    edges.forEach((e) => {
      map.set(e.fromNodeIri, (map.get(e.fromNodeIri) ?? 0) + 1);
      map.set(e.toNodeIri, (map.get(e.toNodeIri) ?? 0) + 1);
    });
    return map;
  }, [nodes, edges]);

  const degreeThreshold = useMemo(() => {
    if (filters.degreePercentile === 0) return 0;
    const degrees = Array.from(nodeDegrees.values()).sort((a, b) => a - b);
    if (degrees.length === 0) return 0;
    const cutoff = 1 - filters.degreePercentile / 100;
    const idx = Math.floor(cutoff * degrees.length);
    return degrees[Math.min(idx, degrees.length - 1)];
  }, [nodeDegrees, filters.degreePercentile]);

  const availablePredicates = useMemo(() => {
    const set = new Set<string>();
    edges.forEach((e) => set.add(e.predicate));
    return Array.from(set).sort();
  }, [edges]);

  const availableTypes = useMemo(() => {
    const counts = new Map<string, number>();
    nodes.forEach((n) => counts.set(n.type, (counts.get(n.type) ?? 0) + 1));
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([type, count]) => ({ type, count }));
  }, [nodes]);

  const availableAbstractionLevels = useMemo(() => {
    const counts = new Map<string, number>();
    nodes.forEach((n) => {
      const lvl = (n.data as Record<string, unknown>)?.abstractionLevel as string | undefined;
      if (lvl) counts.set(lvl, (counts.get(lvl) ?? 0) + 1);
    });
    return Array.from(counts.entries()).map(([level, count]) => ({ level, count }));
  }, [nodes]);

  const availableConceptualRoles = useMemo(() => {
    const counts = new Map<string, number>();
    nodes.forEach((n) => {
      const role = (n.data as Record<string, unknown>)?.conceptualRole as string | undefined;
      if (role) counts.set(role, (counts.get(role) ?? 0) + 1);
    });
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([role, count]) => ({ role, count }));
  }, [nodes]);

  const filteredNodes = useMemo(() => {
    const query = filters.searchQuery.trim().toLowerCase();

    const relevantEdgeIris = new Set<string>();
    if (filters.selectedPredicates.size > 0) {
      edges.forEach((e) => {
        if (filters.selectedPredicates.has(e.predicate)) {
          relevantEdgeIris.add(e.fromNodeIri);
          relevantEdgeIris.add(e.toNodeIri);
        }
      });
    }

    return nodes.filter((n) => {
      if (filters.degreePercentile > 0) {
        const degree = nodeDegrees.get(n.iri) ?? 0;
        if (degree < degreeThreshold) return false;
      }

      if (filters.selectedTypes.size > 0 && !filters.selectedTypes.has(n.type)) {
        return false;
      }

      if (filters.selectedPredicates.size > 0 && !relevantEdgeIris.has(n.iri)) {
        return false;
      }

      if (filters.selectedAbstractionLevels.size > 0) {
        const lvl = (n.data as Record<string, unknown>)?.abstractionLevel as string | undefined;
        if (!lvl || !filters.selectedAbstractionLevels.has(lvl)) return false;
      }

      if (filters.selectedConceptualRoles.size > 0) {
        const role = (n.data as Record<string, unknown>)?.conceptualRole as string | undefined;
        if (!role || !filters.selectedConceptualRoles.has(role)) return false;
      }

      if (query) {
        const hay = `${n.label ?? ""} ${n.iri} ${n.description ?? ""}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }

      return true;
    });
  }, [nodes, edges, filters, nodeDegrees, degreeThreshold]);

  const filteredIris = useMemo(() => new Set(filteredNodes.map((n) => n.iri)), [filteredNodes]);

  const filteredEdges = useMemo(() => {
    let result = edges.filter((e) => filteredIris.has(e.fromNodeIri) && filteredIris.has(e.toNodeIri));
    if (filters.selectedPredicates.size > 0) {
      result = result.filter((e) => filters.selectedPredicates.has(e.predicate));
    }
    return result;
  }, [edges, filteredIris, filters.selectedPredicates]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.searchQuery) count++;
    if (filters.degreePercentile > 0) count++;
    if (filters.selectedTypes.size > 0) count++;
    if (filters.selectedPredicates.size > 0) count++;
    if (filters.selectedAbstractionLevels.size > 0) count++;
    if (filters.selectedConceptualRoles.size > 0) count++;
    return count;
  }, [filters]);

  const clearAll = useCallback(() => setFilters({
    searchQuery: "",
    degreePercentile: 0,
    selectedTypes: new Set(),
    selectedPredicates: new Set(),
    selectedAbstractionLevels: new Set(),
    selectedConceptualRoles: new Set(),
  }), []);

  const updateFilter = useCallback(<K extends keyof GraphFilters>(key: K, value: GraphFilters[K]) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  }, []);

  const toggleInSet = useCallback((key: "selectedTypes" | "selectedPredicates" | "selectedAbstractionLevels" | "selectedConceptualRoles", value: string) => {
    setFilters((prev) => {
      const next = new Set(prev[key]);
      if (next.has(value)) next.delete(value);
      else next.add(value);
      return { ...prev, [key]: next };
    });
  }, []);

  return {
    filters,
    filteredNodes,
    filteredEdges,
    activeFilterCount,
    availableTypes,
    availablePredicates,
    availableAbstractionLevels,
    availableConceptualRoles,
    nodeDegrees,
    clearAll,
    updateFilter,
    toggleInSet,
  };
}

function CollapsibleSection({
  title,
  count,
  children,
  defaultOpen = false,
}: {
  title: string;
  count?: number;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div>
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center justify-between w-full text-left py-1.5 px-1 rounded hover-elevate"
        data-testid={`section-toggle-${title.toLowerCase().replace(/\s+/g, "-")}`}
      >
        <span className="text-[11px] font-medium text-foreground/80">{title}</span>
        <div className="flex items-center gap-1">
          {count !== undefined && count > 0 && (
            <Badge variant="secondary" className="text-[9px] h-4 px-1">{count}</Badge>
          )}
          {open ? <ChevronUp className="h-3 w-3 text-muted-foreground" /> : <ChevronDown className="h-3 w-3 text-muted-foreground" />}
        </div>
      </button>
      {open && <div className="pt-1 pb-2">{children}</div>}
    </div>
  );
}

function ChipMultiSelect({
  items,
  selected,
  onToggle,
  colorMap,
  sectionId,
}: {
  items: { value: string; count: number }[];
  selected: Set<string>;
  onToggle: (value: string) => void;
  colorMap?: Record<string, string>;
  sectionId?: string;
}) {
  return (
    <div className="flex flex-wrap gap-1">
      {items.map(({ value, count }) => {
        const isActive = selected.has(value);
        const chipColor = colorMap?.[value];
        return (
          <button
            key={value}
            onClick={() => onToggle(value)}
            className={cn(
              "inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] border transition-colors",
              isActive
                ? "border-primary/60 bg-primary/15 text-primary"
                : "border-border/40 bg-background/30 text-muted-foreground hover:border-border/80"
            )}
            style={isActive && chipColor ? { borderColor: chipColor + "80", backgroundColor: chipColor + "20", color: chipColor } : undefined}
            data-testid={`chip-${sectionId ? sectionId + "-" : ""}${value}`}
          >
            {chipColor && (
              <span
                className="inline-block w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: chipColor }}
              />
            )}
            <span className="truncate max-w-[100px]">{value}</span>
            <span className="text-[9px] opacity-60">{count}</span>
          </button>
        );
      })}
    </div>
  );
}

const VIBGYOR_COLORS: Record<string, string> = {
  ProductMarketFit: "#8B5CF6", PMFEvidence: "#A78BFA", PMFScore: "#7C3AED",
  Product: "#6366F1", ProductVersion: "#818CF8", Feature: "#3B82F6", UserStory: "#60A5FA",
  PainPoint: "#EF4444", Benefit: "#22C55E", Experiment: "#14B8A6", UsabilityTest: "#2DD4BF", Prototype: "#06B6D4",
  Actor: "#F97316", Person: "#FB923C", Organization: "#F59E0B", Role: "#FBBF24",
  Process: "#EAB308", Activity: "#D97706", Artifact: "#4F46E5", Metric: "#10B981",
  State: "#84CC16", Event: "#F43F5E",
  Lead: "#0EA5E9", Contact: "#38BDF8", Account: "#0284C7", Opportunity: "#059669",
  SalesRep: "#D946EF", Interaction: "#C084FC",
  GTMStrategy: "#EC4899", SalesPlay: "#F472B6", ChannelPartner: "#FB7185", Budget: "#FCA5A1",
  Channel: "#34D399", Campaign: "#4ADE80", Touchpoint: "#86EFAC",
  CreativeAsset: "#A855F7", AttributionModel: "#E879F9",
  Geography: "#F97316", Industry: "#EA580C",
  CompanyProfile: "#0891B2", PersonProfile: "#0E7490",
  Survey: "#7C3AED", Dataset: "#6D28D9", DataSource: "#5B21B6",
};

const ABSTRACTION_COLORS: Record<string, string> = {
  high: "#8B5CF6",
  mid: "#3B82F6",
  detail: "#10B981",
};

const ROLE_COLORS: Record<string, string> = {
  definition: "#F59E0B",
  claim: "#EC4899",
  strategy: "#8B5CF6",
  process: "#3B82F6",
  example: "#22C55E",
  constraint: "#EF4444",
  metric: "#10B981",
  evidence: "#06B6D4",
};

export default function GraphFilterPanel({
  allNodes,
  allEdges,
  filters,
  activeFilterCount,
  availableTypes,
  availablePredicates,
  availableAbstractionLevels,
  availableConceptualRoles,
  filteredNodeCount,
  filteredEdgeCount,
  clearAll,
  updateFilter,
  toggleInSet,
  compact = false,
}: {
  allNodes: GraphNode[];
  allEdges: GraphEdge[];
  filters: GraphFilters;
  activeFilterCount: number;
  availableTypes: { type: string; count: number }[];
  availablePredicates: string[];
  availableAbstractionLevels: { level: string; count: number }[];
  availableConceptualRoles: { role: string; count: number }[];
  filteredNodeCount: number;
  filteredEdgeCount: number;
  clearAll: () => void;
  updateFilter: <K extends keyof GraphFilters>(key: K, value: GraphFilters[K]) => void;
  toggleInSet: (key: "selectedTypes" | "selectedPredicates" | "selectedAbstractionLevels" | "selectedConceptualRoles", value: string) => void;
  compact?: boolean;
}) {
  const [expanded, setExpanded] = useState(!compact);

  const predicateItems = useMemo(() => {
    const counts = new Map<string, number>();
    allEdges.forEach((e) => counts.set(e.predicate, (counts.get(e.predicate) ?? 0) + 1));
    return availablePredicates.map((p) => ({ value: p, count: counts.get(p) ?? 0 })).sort((a, b) => b.count - a.count);
  }, [allEdges, availablePredicates]);

  return (
    <div className="flex flex-col gap-0">
      <div className="flex items-center gap-1.5 px-1">
        <button
          onClick={() => setExpanded(!expanded)}
          className="flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground transition-colors"
          data-testid="btn-toggle-filters"
        >
          <SlidersHorizontal className="h-3 w-3" />
          <span>Filters</span>
          {activeFilterCount > 0 && (
            <Badge variant="default" className="text-[9px] h-4 px-1 rounded-full">{activeFilterCount}</Badge>
          )}
        </button>
        <div className="flex-1" />
        <span className="text-[10px] text-muted-foreground">
          {filteredNodeCount}/{allNodes.length} nodes
          {" "}
          {filteredEdgeCount}/{allEdges.length} edges
        </span>
        {activeFilterCount > 0 && (
          <Button
            variant="ghost"
            size="sm"
            className="h-5 px-1.5 text-[10px] text-muted-foreground"
            onClick={clearAll}
            data-testid="btn-clear-all-filters"
          >
            <X className="h-3 w-3 mr-0.5" />
            Reset
          </Button>
        )}
      </div>

      {expanded && (
        <div className="mt-1 flex flex-col gap-0.5 px-1" data-testid="filter-panel-content">
          <div className="relative">
            <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3 w-3 text-muted-foreground" />
            <Input
              value={filters.searchQuery}
              onChange={(e) => updateFilter("searchQuery", e.target.value)}
              placeholder="Search nodes..."
              className="h-7 text-[11px] pl-7 rounded bg-background/40 border-border/50"
              data-testid="input-filter-search"
            />
          </div>

          <CollapsibleSection title="Connectivity" count={filters.degreePercentile > 0 ? 1 : 0} defaultOpen>
            <div className="flex flex-wrap gap-1">
              {DEGREE_PRESETS.map(({ label, value }) => (
                <button
                  key={value}
                  onClick={() => updateFilter("degreePercentile", value)}
                  className={cn(
                    "px-2 py-0.5 rounded text-[10px] border transition-colors",
                    filters.degreePercentile === value
                      ? "border-primary/60 bg-primary/15 text-primary font-medium"
                      : "border-border/40 bg-background/30 text-muted-foreground hover:border-border/80"
                  )}
                  data-testid={`btn-degree-${value}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </CollapsibleSection>

          <CollapsibleSection
            title="Node Types"
            count={filters.selectedTypes.size}
          >
            <div className="flex flex-col gap-1.5">
              {Object.entries(DOMAIN_GROUPS).map(([domain, types]) => {
                const presentTypes = types.filter((t) => availableTypes.some((at) => at.type === t));
                if (presentTypes.length === 0) return null;
                const domainSelected = presentTypes.filter((t) => filters.selectedTypes.has(t)).length;
                return (
                  <div key={domain}>
                    <div className="flex items-center gap-1 mb-0.5">
                      <span className="text-[9px] text-muted-foreground font-medium uppercase tracking-wider">{domain}</span>
                      {domainSelected > 0 && (
                        <Badge variant="secondary" className="text-[8px] h-3 px-1">{domainSelected}</Badge>
                      )}
                      <button
                        onClick={() => {
                          const allSelected = presentTypes.every((t) => filters.selectedTypes.has(t));
                          const next = new Set(filters.selectedTypes);
                          presentTypes.forEach((t) => {
                            if (allSelected) next.delete(t);
                            else next.add(t);
                          });
                          updateFilter("selectedTypes", next);
                        }}
                        className="text-[9px] text-primary/60 hover:text-primary ml-auto"
                        data-testid={`btn-domain-toggle-${domain.toLowerCase().replace(/\s+/g, "-")}`}
                      >
                        {presentTypes.every((t) => filters.selectedTypes.has(t)) ? "clear" : "all"}
                      </button>
                    </div>
                    <ChipMultiSelect
                      items={presentTypes.map((t) => ({
                        value: t,
                        count: availableTypes.find((at) => at.type === t)?.count ?? 0,
                      }))}
                      selected={filters.selectedTypes}
                      onToggle={(v) => toggleInSet("selectedTypes", v)}
                      colorMap={VIBGYOR_COLORS}
                      sectionId="type"
                    />
                  </div>
                );
              })}
            </div>
          </CollapsibleSection>

          <CollapsibleSection
            title="Relations"
            count={filters.selectedPredicates.size}
          >
            <ChipMultiSelect
              items={predicateItems}
              selected={filters.selectedPredicates}
              onToggle={(v) => toggleInSet("selectedPredicates", v)}
              sectionId="pred"
            />
          </CollapsibleSection>

          <CollapsibleSection
            title="Abstraction Level"
            count={filters.selectedAbstractionLevels.size}
          >
            <ChipMultiSelect
              items={availableAbstractionLevels.map((a) => ({ value: a.level, count: a.count }))}
              selected={filters.selectedAbstractionLevels}
              onToggle={(v) => toggleInSet("selectedAbstractionLevels", v)}
              colorMap={ABSTRACTION_COLORS}
              sectionId="abs"
            />
          </CollapsibleSection>

          <CollapsibleSection
            title="Conceptual Role"
            count={filters.selectedConceptualRoles.size}
          >
            <ChipMultiSelect
              items={availableConceptualRoles.map((r) => ({ value: r.role, count: r.count }))}
              selected={filters.selectedConceptualRoles}
              onToggle={(v) => toggleInSet("selectedConceptualRoles", v)}
              colorMap={ROLE_COLORS}
              sectionId="role"
            />
          </CollapsibleSection>
        </div>
      )}
    </div>
  );
}
