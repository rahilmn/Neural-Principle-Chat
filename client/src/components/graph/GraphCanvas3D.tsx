import { useRef, useMemo, useState, useCallback, useEffect, Component } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, Html, Line } from "@react-three/drei";
import * as THREE from "three";
import type { GraphEdge, GraphNode } from "@shared/schema";
import { cn } from "@/lib/utils";
import { X, AlertTriangle, Box } from "lucide-react";
import { Button } from "@/components/ui/button";

const webglSupported = (() => {
  if (typeof window === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl") || canvas.getContext("experimental-webgl");
    if (!gl) return false;
    (gl as WebGLRenderingContext).getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
})();

interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
}

class WebGLErrorBoundary extends Component<
  { children: React.ReactNode; fallback: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode; fallback: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

type NodePos3D = { x: number; y: number; z: number };

const SUPERCLASS_TYPES = new Set([
  "Company",
  "Product",
  "ICP",
  "PersonProfile",
  "Industry",
  "Brand",
  "Campaign",
  "ESGDomain",
  "Organization",
  "PortersFiveForces",
  "PestelAnalysis",
  "SwotAnalysis",
  "IndustryGeography",
]);

const VIBGYOR_COLORS: Record<string, string> = {
  // Domain 1: Market Intelligence — Red/Orange
  Industry: "#EF4444",
  Geography: "#F97316",
  PorterForce: "#DC2626",
  PESTELFactor: "#EA580C",
  SWOTItem: "#FB923C",
  NewsArticle: "#F87171",
  MarketSignal: "#FBBF24",
  // Layer 1 (Market Context) - Red/Orange spectrum
  IndustryGeography: "#DC2626",
  PortersFiveForces: "#B91C1C",
  PestelAnalysis: "#C2410C",
  PestelFactor: "#EA580C",
  SwotAnalysis: "#D97706",
  SwotElement: "#F59E0B",
  CompetitorClass: "#E11D48",
  MarketSizing: "#FBBF24",
  // Domain 2: Company Intelligence — Orange/Amber
  Company: "#F59E0B",
  BusinessModelCanvas: "#D97706",
  BusinessSignal: "#B45309",
  SustainabilitySignal: "#92400E",
  SupplyChainSignal: "#CA8A04",
  CompanyReadinessScore: "#EAB308",
  // Layer 2A (Company Intelligence) - Orange/Amber
  BmcBlock: "#78350F",
  SasbClassification: "#A16207",
  SignalTranche: "#854D0E",
  ContactScore: "#D97706",
  // Domain 3: Person Intelligence — Yellow/Lime
  PersonProfile: "#84CC16",
  WorkHistory: "#65A30D",
  WorkHistoryEntry: "#4D7C0F",
  PersonaMapping: "#A3E635",
  BigFiveProfile: "#BEF264",
  BigFiveTrait: "#D9F99D",
  CommunicationStyle: "#FACC15",
  DomainExpertise: "#FDE047",
  DecisionPattern: "#FEF08A",
  // Domain 4: Product Intelligence — Blue/Indigo
  Brand: "#6366F1",
  Product: "#3B82F6",
  Module: "#818CF8",
  Feature: "#60A5FA",
  FeatureDiscovery: "#93C5FD",
  BusinessAnalysis: "#4F46E5",
  BRD: "#4338CA",
  FSD: "#3730A3",
  UserJourney: "#2563EB",
  UserStory: "#1D4ED8",
  Epic: "#1E40AF",
  Deliverable: "#1E3A8A",
  Issue: "#EF4444",
  InformationArchitecture: "#7C3AED",
  UIScreen: "#8B5CF6",
  PainPoint: "#DC2626",
  ValueClaim: "#22C55E",
  // Layer 2B (Product Intelligence) - Blue/Indigo
  ProofPoint: "#4338CA",
  ProductNarrative: "#312E81",
  // Domain 5: Sales Intelligence — Cyan/Teal
  Interaction: "#06B6D4",
  DiscoveryCall: "#0891B2",
  DemoCall: "#0E7490",
  Meeting: "#155E75",
  Transcript: "#22D3EE",
  Objection: "#F43F5E",
  CompetitorMention: "#E11D48",
  FeatureRequest: "#67E8F9",
  // Layer 2C (Sales Intelligence) - Cyan/Teal
  Rebuttal: "#0D9488",
  DemoTrack: "#14B8A6",
  DemoCliffMoment: "#2DD4BF",
  SalesMotion: "#0F766E",
  DiscoveryQuestion: "#115E59",
  // Domain 6: PMF Layer — Violet/Purple
  ICP: "#8B5CF6",
  ICPSegment: "#A78BFA",
  Persona: "#7C3AED",
  PMFMatrixCell: "#6D28D9",
  TargetingRule: "#5B21B6",
  SegmentationLogic: "#C4B5FD",
  MessagingPillar: "#DDD6FE",
  // Domain 7: CRM Execution — Pink/Rose
  FunnelStage: "#EC4899",
  Campaign: "#F472B6",
  Email: "#BE185D",
  CallLog: "#DB2777",
  Deal: "#FB7185",
  EngagementEvent: "#FDA4AF",
  Qualification: "#F9A8D4",
  DomainDeliverability: "#F43F5E",
  Contact: "#E879F9",
  SequenceStep: "#D946EF",
  FollowUpRule: "#C026D3",
  // Layer 5 (CRM/Action) - Pink/Rose
  CampaignSequence: "#A21CAF",
  PersonalizationContext: "#86198F",
  ChannelExecution: "#9333EA",
  SendingDomain: "#7E22CE",
  DealStage: "#F472B6",
  // Domain 8: ESG Intelligence — Emerald/Green
  ESGDomain: "#10B981",
  ESGCategory: "#059669",
  SDGTarget: "#047857",
  AssessmentNode: "#065F46",
  MaturityLevel: "#34D399",
  PerformanceIndicator: "#6EE7B7",
  EsgReadinessScore: "#A7F3D0",
  // Layer 6 (ESG) - Emerald/Green
  EsgCategoryGroup: "#047857",
  AssessmentScore: "#064E3B",
  CalculatedValue: "#065F46",
  ReportingValue: "#059669",
  EsgPerformanceIndicator: "#34D399",
  DisclosureStandard: "#6EE7B7",
  CategoryMaturity: "#10B981",
  DomainMaturity: "#047857",
  MaturityScore: "#059669",
  MaturityIndicator: "#34D399",
  ResourceUnit: "#A7F3D0",
  WaterUsage: "#0EA5E9",
  WasteOutput: "#F97316",
  EsgOperationalUnit: "#065F46",
  EsgAction: "#10B981",
  CausalRelationship: "#059669",
  EsgWeight: "#34D399",
  // Cross-cutting
  Organization: "#F59E0B",
  Person: "#FB923C",
  Role: "#FBBF24",
  Process: "#EAB308",
  Activity: "#D97706",
  Metric: "#10B981",
  Event: "#F43F5E",
  Statement: "#6B7280",
  // Versioning (cross-cutting) - Gray spectrum
  ContradictionLog: "#EF4444",
  TermVersionLog: "#9CA3AF",
  // Temporal (cross-cutting) - Amber/Blue spectrum
  TemporalInstant: "#6366F1",
  TemporalInterval: "#818CF8",
  AllenRelation: "#A78BFA",
  DecayProfile: "#F59E0B",
  StateTransitionRule: "#EAB308",
  StateLog: "#D97706",
  FunnelStageTenure: "#EC4899",
};

function getNodeColor(type: string): string {
  return VIBGYOR_COLORS[type] || "#6B7280";
}

function Node3D({
  node,
  position,
  isSelected,
  isHighlighted,
  scale,
  isSuperclass,
  showLabel,
  onHover,
  onUnhover,
  onClick,
  degree,
}: {
  node: GraphNode;
  position: [number, number, number];
  isSelected: boolean;
  isHighlighted: boolean;
  scale: number;
  isSuperclass: boolean;
  showLabel: boolean;
  onHover: () => void;
  onUnhover: () => void;
  onClick: () => void;
  degree: number;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);

  const baseRadius = isSuperclass ? 0.8 : 0.4;
  const radius = baseRadius * scale;

  const baseColor = getNodeColor(node.type);
  const emissiveColor = isSelected ? "#22d3ee" : isHighlighted ? "#ffffff" : baseColor;
  const emissiveIntensity = isSelected ? 0.6 : isHighlighted ? 0.4 : 0.15;

  useFrame(() => {
    if (meshRef.current) {
      meshRef.current.rotation.y += 0.002;
    }
  });

  return (
    <group position={position}>
      <mesh
        ref={meshRef}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          onHover();
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          setHovered(false);
          onUnhover();
          document.body.style.cursor = "auto";
        }}
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
      >
        <sphereGeometry args={[radius, 32, 32]} />
        <meshStandardMaterial
          color={baseColor}
          emissive={emissiveColor}
          emissiveIntensity={emissiveIntensity}
          roughness={0.3}
          metalness={0.6}
          transparent
          opacity={showLabel ? 1 : 0.7}
        />
      </mesh>

      {(hovered || showLabel) && (
        <Html
          position={[0, radius + 0.3, 0]}
          center
          style={{ pointerEvents: "none" }}
          zIndexRange={[10, 0]}
        >
          <div
            className={cn(
              "px-2 py-1 rounded-lg text-xs whitespace-nowrap",
              "bg-black/80 border border-white/20 text-white shadow-lg",
              "backdrop-blur-sm"
            )}
          >
            <div className="font-medium">{node.label || node.iri}</div>
            <div className="text-[10px] text-gray-400 mt-0.5">
              {node.type} · {degree} links
            </div>
          </div>
        </Html>
      )}
    </group>
  );
}

function Edge3D({
  from,
  to,
  isHighlighted,
}: {
  from: [number, number, number];
  to: [number, number, number];
  isHighlighted: boolean;
}) {
  const color = isHighlighted ? "#22d3ee" : "#ffffff";
  const opacity = isHighlighted ? 0.6 : 0.15;

  return (
    <Line
      points={[from, to]}
      color={color}
      lineWidth={isHighlighted ? 2 : 1}
      transparent
      opacity={opacity}
    />
  );
}

function SemanticZoomController({
  onZoomChange,
}: {
  onZoomChange: (distance: number) => void;
}) {
  const { camera } = useThree();

  useFrame(() => {
    const distance = camera.position.length();
    onZoomChange(distance);
  });

  return null;
}

function Scene({
  nodes,
  edges,
  selectedIri,
  onSelectIri,
  highlightedIris,
  onNodeClick,
}: {
  nodes: GraphNode[];
  edges: GraphEdge[];
  selectedIri: string | null;
  onSelectIri: (iri: string | null) => void;
  highlightedIris?: Set<string>;
  onNodeClick: (node: GraphNode) => void;
}) {
  const [hoveredIri, setHoveredIri] = useState<string | null>(null);
  const [cameraDistance, setCameraDistance] = useState(25);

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
    nodeDegrees.forEach((d) => {
      if (d > max) max = d;
    });
    return max;
  }, [nodeDegrees]);

  const positions = useMemo(() => {
    const n = nodes.length || 1;
    const types = Array.from(new Set(nodes.map((x) => x.type)));
    const typeIndex = new Map(types.map((t, i) => [t, i]));
    const typeCount = Math.max(types.length, 1);
    const radiusBase = 8;
    const heightSpread = 6;

    const posArray: { iri: string; x: number; y: number; z: number }[] = [];
    nodes.forEach((node, i) => {
      const ti = typeIndex.get(node.type) ?? 0;
      const ring = (ti / typeCount) * 0.7 + 0.4;
      const angle = (i / n) * Math.PI * 2 + ti * 0.5;
      const radius = radiusBase * ring + (i % 5) * 0.8;
      const layerHeight = ((ti / typeCount) - 0.5) * heightSpread;
      const jitter = ((i % 7) - 3) * 0.4;
      posArray.push({
        iri: node.iri,
        x: Math.cos(angle) * radius,
        y: layerHeight + jitter,
        z: Math.sin(angle) * radius,
      });
    });

    const minDist = 2.0;
    const iterations = 20;
    for (let iter = 0; iter < iterations; iter++) {
      for (let i = 0; i < posArray.length; i++) {
        for (let j = i + 1; j < posArray.length; j++) {
          const a = posArray[i];
          const b = posArray[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dz = b.z - a.z;
          const dist = Math.sqrt(dx * dx + dy * dy + dz * dz) || 0.01;
          if (dist < minDist) {
            const overlap = (minDist - dist) / 2;
            const nx = dx / dist;
            const ny = dy / dist;
            const nz = dz / dist;
            a.x -= nx * overlap;
            a.y -= ny * overlap;
            a.z -= nz * overlap;
            b.x += nx * overlap;
            b.y += ny * overlap;
            b.z += nz * overlap;
          }
        }
      }
    }

    const map = new Map<string, NodePos3D>();
    posArray.forEach((p) => map.set(p.iri, { x: p.x, y: p.y, z: p.z }));
    return map;
  }, [nodes]);

  const zoomThreshold = 18;
  const showAllLabels = cameraDistance < zoomThreshold;

  const getNodeScale = (iri: string) => {
    const degree = nodeDegrees.get(iri) ?? 0;
    const minScale = 0.7;
    const maxScale = 1.4;
    const normalized = maxDegree > 1 ? Math.sqrt(degree) / Math.sqrt(maxDegree) : 0;
    return minScale + normalized * (maxScale - minScale);
  };

  return (
    <>
      <SemanticZoomController onZoomChange={setCameraDistance} />

      <ambientLight intensity={0.4} />
      <pointLight position={[10, 10, 10]} intensity={0.8} />
      <pointLight position={[-10, -10, -10]} intensity={0.3} />

      {edges.map((e) => {
        const a = positions.get(e.fromNodeIri);
        const b = positions.get(e.toNodeIri);
        if (!a || !b) return null;

        const isHighlighted =
          (highlightedIris?.has(e.fromNodeIri) || highlightedIris?.has(e.toNodeIri)) ?? false;

        return (
          <Edge3D
            key={e.id}
            from={[a.x, a.y, a.z]}
            to={[b.x, b.y, b.z]}
            isHighlighted={isHighlighted}
          />
        );
      })}

      {nodes.map((node) => {
        const pos = positions.get(node.iri);
        if (!pos) return null;

        const isSuperclass = SUPERCLASS_TYPES.has(node.type);
        const isSelected = node.iri === selectedIri;
        const isHighlighted = highlightedIris?.has(node.iri) ?? false;
        const degree = nodeDegrees.get(node.iri) ?? 0;

        const shouldShowLabel = isSelected || node.iri === hoveredIri;

        return (
          <Node3D
            key={node.iri}
            node={node}
            position={[pos.x, pos.y, pos.z]}
            isSelected={isSelected}
            isHighlighted={isHighlighted}
            scale={getNodeScale(node.iri)}
            isSuperclass={isSuperclass}
            showLabel={shouldShowLabel}
            degree={degree}
            onHover={() => setHoveredIri(node.iri)}
            onUnhover={() => setHoveredIri(null)}
            onClick={() => {
              onSelectIri(node.iri);
              onNodeClick(node);
            }}
          />
        );
      })}

      <OrbitControls
        enablePan={true}
        enableZoom={true}
        enableRotate={true}
        minDistance={5}
        maxDistance={50}
        makeDefault
      />
    </>
  );
}

export default function GraphCanvas3D({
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
  const [modalNode, setModalNode] = useState<GraphNode | null>(null);

  const handleNodeClick = useCallback((node: GraphNode) => {
    setModalNode(node);
  }, []);

  const closeModal = useCallback(() => {
    setModalNode(null);
  }, []);

  const nodeDegrees = useMemo(() => {
    const degreeMap = new Map<string, number>();
    nodes.forEach((n) => degreeMap.set(n.iri, 0));
    edges.forEach((e) => {
      degreeMap.set(e.fromNodeIri, (degreeMap.get(e.fromNodeIri) ?? 0) + 1);
      degreeMap.set(e.toNodeIri, (degreeMap.get(e.toNodeIri) ?? 0) + 1);
    });
    return degreeMap;
  }, [nodes, edges]);

  const connectedEdges = useMemo(() => {
    if (!modalNode) return [];
    return edges.filter(
      (e) => e.fromNodeIri === modalNode.iri || e.toNodeIri === modalNode.iri
    );
  }, [modalNode, edges]);

  return (
    <div
      className={cn(
        "relative h-full w-full overflow-hidden rounded-2xl border border-card-border/70",
        "bg-gradient-to-b from-slate-900 to-black shadow-[0_26px_90px_-54px] shadow-black/90",
        className
      )}
      data-testid={dataTestId}
    >
      <div className="absolute inset-0 pointer-events-none z-0">
        <div className="grain" />
      </div>

      <div className="absolute left-3 top-3 z-10">
        <div className="glass-panel-soft p-2 border-card-border/70 flex items-center gap-2 text-xs text-muted-foreground">
          <span>🖱️ Drag to rotate · Scroll to zoom · Right-click to pan</span>
        </div>
      </div>

      <div className="absolute right-3 top-3 z-10 flex items-center gap-2">
        <div className="glass-panel-soft px-3 py-1.5 border-card-border/70 text-xs text-muted-foreground">
          {nodes.length} nodes · {edges.length} edges
        </div>
      </div>

      <WebGLErrorBoundary
        fallback={
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center p-6">
              <AlertTriangle className="h-12 w-12 text-yellow-500 mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2">3D Visualization Unavailable</h3>
              <p className="text-sm text-muted-foreground mb-4">
                WebGL is required for the 3D graph view but isn't available in your browser.
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {nodes.slice(0, 8).map((n) => {
                  const nodeColor = getNodeColor(n.type);
                  return (
                    <button
                      key={n.iri}
                      onClick={() => {
                        onSelectIri(n.iri);
                        setModalNode(n);
                      }}
                      style={{ backgroundColor: `${nodeColor}30`, color: nodeColor, borderColor: nodeColor }}
                      className="px-3 py-1.5 rounded-full text-xs border hover:opacity-80"
                      data-testid={`fallback-node-${n.id}`}
                    >
                      {n.label || n.iri.split("/").pop()}
                    </button>
                  );
                })}
                {nodes.length > 8 && (
                  <span className="text-xs text-muted-foreground">+{nodes.length - 8} more</span>
                )}
              </div>
            </div>
          </div>
        }
      >
        {webglSupported ? (
          <Canvas
            camera={{ position: [0, 12, 25], fov: 50 }}
            style={{ background: "transparent" }}
          >
            <Scene
              nodes={nodes}
              edges={edges}
              selectedIri={selectedIri}
              onSelectIri={onSelectIri}
              highlightedIris={highlightedIris}
              onNodeClick={handleNodeClick}
            />
          </Canvas>
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center p-6">
              <Box className="h-12 w-12 text-primary mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2">3D Graph</h3>
              <p className="text-sm text-muted-foreground mb-4">
                {nodes.length} nodes · {edges.length} edges
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {nodes.slice(0, 8).map((n) => {
                  const nodeColor = getNodeColor(n.type);
                  return (
                    <button
                      key={n.iri}
                      onClick={() => {
                        onSelectIri(n.iri);
                        setModalNode(n);
                      }}
                      style={{ backgroundColor: `${nodeColor}30`, color: nodeColor, borderColor: nodeColor }}
                      className="px-3 py-1.5 rounded-full text-xs border hover:opacity-80"
                      data-testid={`fallback-node-${n.id}`}
                    >
                      {n.label || n.iri.split("/").pop()}
                    </button>
                  );
                })}
                {nodes.length > 8 && (
                  <span className="text-xs text-muted-foreground">+{nodes.length - 8} more</span>
                )}
              </div>
            </div>
          </div>
        )}
      </WebGLErrorBoundary>

      {modalNode && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm" style={{ zIndex: 9999 }}>
          <div
            className="w-full max-w-lg mx-4 bg-card border border-card-border rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-4 border-b border-card-border">
              <div>
                <h2 className="text-lg font-semibold">{modalNode.label || modalNode.iri}</h2>
                <p className="text-sm text-muted-foreground">{modalNode.type}</p>
              </div>
              <Button
                size="icon"
                variant="ghost"
                onClick={closeModal}
                data-testid="btn-close-modal"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>

            <div className="p-4 max-h-[60vh] overflow-y-auto">
              <div className="space-y-4">
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground mb-2">Summary</h3>
                  <p className="text-sm">
                    {modalNode.description || "No description available."}
                  </p>
                </div>

                <div>
                  <h3 className="text-sm font-medium text-muted-foreground mb-2">IRI</h3>
                  <code className="text-xs bg-muted px-2 py-1 rounded break-all">
                    {modalNode.iri}
                  </code>
                </div>

                <div>
                  <h3 className="text-sm font-medium text-muted-foreground mb-2">
                    Connections ({nodeDegrees.get(modalNode.iri) ?? 0})
                  </h3>
                  <div className="space-y-2">
                    {connectedEdges.length > 0 ? (
                      connectedEdges.slice(0, 10).map((edge) => {
                        const isOutgoing = edge.fromNodeIri === modalNode.iri;
                        const targetIri = isOutgoing ? edge.toNodeIri : edge.fromNodeIri;
                        const targetNode = nodes.find((n) => n.iri === targetIri);

                        return (
                          <div
                            key={edge.id}
                            className="flex items-center gap-2 text-sm p-2 rounded-lg bg-muted/50"
                          >
                            <span className={isOutgoing ? "text-green-400" : "text-blue-400"}>
                              {isOutgoing ? "→" : "←"}
                            </span>
                            <span className="text-muted-foreground">{edge.predicate}</span>
                            <span className="font-medium">
                              {targetNode?.label || targetIri.split("/").pop()}
                            </span>
                          </div>
                        );
                      })
                    ) : (
                      <p className="text-sm text-muted-foreground">No connections.</p>
                    )}
                    {connectedEdges.length > 10 && (
                      <p className="text-xs text-muted-foreground">
                        + {connectedEdges.length - 10} more connections
                      </p>
                    )}
                  </div>
                </div>

                {modalNode.data && (modalNode.data as any).sourceChunk && (
                  <div data-testid="section-source-chunk">
                    <h3 className="text-sm font-medium text-muted-foreground mb-2">Source Text</h3>
                    <div className="relative">
                      <div className="absolute left-0 top-0 bottom-0 w-0.5 rounded-full bg-primary/40" />
                      <blockquote className="pl-3 text-xs leading-relaxed text-foreground/80 italic" data-testid="text-source-chunk">
                        {(modalNode.data as any).sourceChunk}
                      </blockquote>
                    </div>
                  </div>
                )}

                {modalNode.data && ((modalNode.data as any).abstractionLevel || (modalNode.data as any).conceptualRole) && (
                  <div data-testid="section-classification">
                    <h3 className="text-sm font-medium text-muted-foreground mb-2">Classification</h3>
                    <div className="flex flex-wrap gap-2">
                      {(modalNode.data as any).abstractionLevel && (
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium",
                            (modalNode.data as any).abstractionLevel === "high"
                              ? "bg-violet-500/15 text-violet-400 border border-violet-500/25"
                              : (modalNode.data as any).abstractionLevel === "mid"
                                ? "bg-blue-500/15 text-blue-400 border border-blue-500/25"
                                : "bg-emerald-500/15 text-emerald-400 border border-emerald-500/25"
                          )}
                          data-testid="badge-abstraction-level"
                        >
                          {(modalNode.data as any).abstractionLevel === "high" ? "High-level" : (modalNode.data as any).abstractionLevel === "mid" ? "Mid-level" : "Detail"}
                        </span>
                      )}
                      {(modalNode.data as any).conceptualRole && (
                        <span
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-amber-500/15 text-amber-400 border border-amber-500/25"
                          data-testid="badge-conceptual-role"
                        >
                          {(modalNode.data as any).conceptualRole}
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {modalNode.data && Object.keys(modalNode.data).filter(k => !["sourceChunk", "abstractionLevel", "conceptualRole"].includes(k)).length > 0 && (
                  <div>
                    <h3 className="text-sm font-medium text-muted-foreground mb-2">
                      Additional Data
                    </h3>
                    <pre className="text-xs bg-muted p-3 rounded-lg overflow-x-auto">
                      {JSON.stringify(
                        Object.fromEntries(Object.entries(modalNode.data).filter(([k]) => !["sourceChunk", "abstractionLevel", "conceptualRole"].includes(k))),
                        null, 2
                      )}
                    </pre>
                  </div>
                )}
              </div>
            </div>

            <div className="p-4 border-t border-card-border flex justify-end gap-2">
              <Button variant="outline" onClick={closeModal}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
