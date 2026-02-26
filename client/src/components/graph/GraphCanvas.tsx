import { useEffect, useMemo, useRef, useState } from "react";
import { ZoomIn, ZoomOut, RefreshCw, Maximize2, Hand } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { GraphEdge, GraphNode } from "@shared/schema";

type NodePos = { x: number; y: number };

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

export default function GraphCanvas({
  nodes,
  edges,
  selectedIri,
  onSelectIri,
  highlightedIris,
  className,
  "data-testid": dataTestId,
}: {
  nodes: GraphNode[];
  edges: GraphEdge[];
  selectedIri: string | null;
  onSelectIri: (iri: string | null) => void;
  highlightedIris?: Set<string>;
  className?: string;
  "data-testid"?: string;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(
    null,
  );

  const nodeDegrees = useMemo(() => {
    const degreeMap = new Map<string, number>();
    nodes.forEach((n) => degreeMap.set(n.iri, 0));
    edges.forEach((e) => {
      degreeMap.set(e.fromNodeIri, (degreeMap.get(e.fromNodeIri) ?? 0) + 1);
      degreeMap.set(e.toNodeIri, (degreeMap.get(e.toNodeIri) ?? 0) + 1);
    });
    return degreeMap;
  }, [nodes, edges]);

  const maxDegree = useMemo(() => {
    let max = 1;
    const values = Array.from(nodeDegrees.values());
    for (const d of values) {
      if (d > max) max = d;
    }
    return max;
  }, [nodeDegrees]);

  const getNodeScale = (iri: string) => {
    const degree = nodeDegrees.get(iri) ?? 0;
    const minScale = 0.85;
    const maxScale = 1.25;
    const normalized = maxDegree > 1 ? Math.sqrt(degree) / Math.sqrt(maxDegree) : 0;
    return minScale + normalized * (maxScale - minScale);
  };

  const baseNodeWidth = 180;

  const positions = useMemo(() => {
    const map = new Map<string, NodePos>();
    const n = nodes.length || 1;

    const types = Array.from(new Set(nodes.map((x) => x.type)));
    const typeIndex = new Map(types.map((t, i) => [t, i]));
    const typeCount = Math.max(types.length, 1);

    const radiusBase = 260;

    nodes.forEach((node, i) => {
      const ti = typeIndex.get(node.type) ?? 0;
      const ring = (ti / typeCount) * 0.8 + 0.3;
      const angle = (i / n) * Math.PI * 2 + ti * 0.35;
      const radius = radiusBase * ring + (i % 7) * 14;

      map.set(node.iri, {
        x: Math.cos(angle) * radius,
        y: Math.sin(angle) * radius,
      });
    });

    return map;
  }, [nodes]);

  const selectedPos = selectedIri ? positions.get(selectedIri) : undefined;

  useEffect(() => {
    // Center on selection
    if (!selectedPos || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    setPan({
      x: rect.width / 2 - selectedPos.x * scale,
      y: rect.height / 2 - selectedPos.y * scale,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedIri]);

  const bounds = useMemo(() => {
    let minX = Infinity,
      minY = Infinity,
      maxX = -Infinity,
      maxY = -Infinity;

    const positionValues = Array.from(positions.values());
    for (const p of positionValues) {
      minX = Math.min(minX, p.x);
      minY = Math.min(minY, p.y);
      maxX = Math.max(maxX, p.x);
      maxY = Math.max(maxY, p.y);
    }
    if (!Number.isFinite(minX)) return { minX: -400, minY: -300, maxX: 400, maxY: 300 };
    return { minX, minY, maxX, maxY };
  }, [positions]);

  const fit = () => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();

    const maxNodeSize = baseNodeWidth * 1.25;
    const contentW = Math.max(1, bounds.maxX - bounds.minX + maxNodeSize + 100);
    const contentH = Math.max(1, bounds.maxY - bounds.minY + maxNodeSize + 100);
    const nextScale = clamp(Math.min(rect.width / contentW, rect.height / contentH), 0.35, 1.25);

    setScale(nextScale);
    setPan({
      x: rect.width / 2 - ((bounds.minX + bounds.maxX) / 2) * nextScale,
      y: rect.height / 2 - ((bounds.minY + bounds.maxY) / 2) * nextScale,
    });
  };

  useEffect(() => {
    fit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nodes.length]);

  return (
    <div
      ref={containerRef}
      className={cn(
        "relative h-full w-full overflow-hidden rounded-md border border-border bg-card",
        className,
      )}
      data-testid={dataTestId}
      onMouseDown={(e) => {
        if (e.button !== 0) return;
        setDragging(true);
        dragStartRef.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
      }}
      onMouseMove={(e) => {
        if (!dragging || !dragStartRef.current) return;
        const dx = e.clientX - dragStartRef.current.x;
        const dy = e.clientY - dragStartRef.current.y;
        setPan({ x: dragStartRef.current.panX + dx, y: dragStartRef.current.panY + dy });
      }}
      onMouseUp={() => {
        setDragging(false);
        dragStartRef.current = null;
      }}
      onMouseLeave={() => {
        setDragging(false);
        dragStartRef.current = null;
      }}
      onWheel={(e) => {
        e.preventDefault();
        const delta = -e.deltaY;
        const next = clamp(scale + (delta > 0 ? 0.08 : -0.08), 0.25, 1.6);
        setScale(next);
      }}
    >
      <div className="absolute inset-0 pointer-events-none">
        
        <div
          className="absolute inset-0 opacity-[0.35]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 25% 25%, rgba(34,211,238,.12), transparent 40%), radial-gradient(circle at 70% 20%, rgba(168,85,247,.12), transparent 40%), radial-gradient(circle at 50% 75%, rgba(251,191,36,.08), transparent 42%)",
          }}
        />
      </div>

      {/* controls */}
      <div className="absolute left-3 top-3 z-10 flex items-center gap-2">
        <div className="surface-panel p-1.5 border-border flex items-center gap-1.5">
          <Button
            size="icon"
            variant="secondary"
            className="h-9 w-9 rounded-md"
            onClick={() => setScale((s) => clamp(s + 0.12, 0.25, 1.8))}
            aria-label="Zoom in"
            data-testid="btn-zoom-in"
          >
            <ZoomIn className="h-4 w-4" aria-hidden="true" />
          </Button>
          <Button
            size="icon"
            variant="secondary"
            className="h-9 w-9 rounded-md"
            onClick={() => setScale((s) => clamp(s - 0.12, 0.25, 1.8))}
            aria-label="Zoom out"
            data-testid="btn-zoom-out"
          >
            <ZoomOut className="h-4 w-4" aria-hidden="true" />
          </Button>
          <Button
            size="icon"
            variant="secondary"
            className="h-9 w-9 rounded-md"
            onClick={fit}
            aria-label="Fit to screen"
            data-testid="btn-fit"
          >
            <Maximize2 className="h-4 w-4" aria-hidden="true" />
          </Button>
          <div className="mx-1 h-8 w-px bg-border/60" />
          <div className="flex items-center gap-2 px-2 text-xs text-muted-foreground">
            <Hand className="h-4 w-4" />
            Drag to pan · Scroll to zoom
          </div>
        </div>
      </div>

      <div className="absolute right-3 top-3 z-10">
        <Button
          variant="secondary"
          className="rounded-md"
          onClick={() => {
            fit();
          }}
          data-testid="btn-refresh-layout"
        >
          <RefreshCw className="h-4 w-4" />
          Refit
        </Button>
      </div>

      {/* SVG layer for edges */}
      <svg className="absolute inset-0" style={{ pointerEvents: "none" }}>
        <g transform={`translate(${pan.x},${pan.y}) scale(${scale})`}>
          {edges.map((e) => {
            const a = positions.get(e.fromNodeIri);
            const b = positions.get(e.toNodeIri);
            if (!a || !b) return null;

            const isHot =
              (highlightedIris?.has(e.fromNodeIri) || highlightedIris?.has(e.toNodeIri)) ??
              false;

            return (
              <g key={e.id}>
                <line
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke={isHot ? "rgba(34,211,238,.38)" : "rgba(255,255,255,.10)"}
                  strokeWidth={isHot ? 2.2 : 1.2}
                />
              </g>
            );
          })}
        </g>
      </svg>

      {/* Nodes */}
      <div className="absolute inset-0">
        <div
          className="absolute"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale})`,
            transformOrigin: "0 0",
          }}
        >
          {nodes.map((n) => {
            const p = positions.get(n.iri);
            if (!p) return null;
            const isSelected = n.iri === selectedIri;
            const isHot = highlightedIris?.has(n.iri) ?? false;
            const nodeScale = getNodeScale(n.iri);
            const degree = nodeDegrees.get(n.iri) ?? 0;

            return (
              <button
                key={n.iri}
                className={cn(
                  "absolute rounded-md border px-3 py-2 text-left",
                  "transition-all duration-200 focus:outline-none focus-visible:ring-4 focus-visible:ring-primary/15",
                  "",
                  isSelected
                    ? "bg-primary/14 border-primary/30 shadow-[0_18px_60px_-35px] shadow-primary/35"
                    : "bg-secondary border-border hover:bg-secondary hover:border-border",
                  isHot && !isSelected && "ring-1 ring-primary/25",
                )}
                style={{
                  left: p.x,
                  top: p.y,
                  width: baseNodeWidth,
                  transform: `translate(-50%, -50%) scale(${nodeScale})`,
                  transformOrigin: "center center",
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectIri(n.iri);
                }}
                data-testid={`node-${n.id}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold">
                      {n.label || n.iri}
                    </div>
                    <div className="mt-1 text-[11px] text-muted-foreground truncate">
                      {n.type}
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <span
                      className={cn(
                        "h-2.5 w-2.5 rounded-full",
                        isSelected ? "bg-primary" : "bg-foreground/20",
                      )}
                    />
                    {degree > 0 && (
                      <span className="text-[9px] text-muted-foreground/70">
                        {degree} link{degree !== 1 ? "s" : ""}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* click-away */}
      <button
        className="absolute inset-0"
        style={{ cursor: dragging ? "grabbing" : "grab" }}
        onClick={() => onSelectIri(null)}
        aria-label="Deselect"
        data-testid="canvas-deselect"
      />
    </div>
  );
}
