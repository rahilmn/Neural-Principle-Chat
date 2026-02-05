import { useMemo, useState } from "react";
import { Plus, Wand2, Link as LinkIcon, Trash2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { OWL_TYPES } from "@shared/schema";
import { useCreateGraphEdge, useCreateGraphNode, useDeleteGraphEdge } from "@/hooks/use-graph";
import { cn } from "@/lib/utils";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import type { GraphEdge, GraphNode } from "@shared/schema";

export default function GraphToolbox({
  nodes,
  edges,
  selectedIri,
}: {
  nodes: GraphNode[];
  edges: GraphEdge[];
  selectedIri: string | null;
}) {
  const { toast } = useToast();
  const createNode = useCreateGraphNode();
  const createEdge = useCreateGraphEdge();
  const deleteEdge = useDeleteGraphEdge();

  const [nodeIri, setNodeIri] = useState("");
  const [nodeLabel, setNodeLabel] = useState("");
  const [nodeType, setNodeType] = useState<string>(OWL_TYPES[0]);
  const [nodeDesc, setNodeDesc] = useState("");
  const [nodeDataJson, setNodeDataJson] = useState("{}");

  const [fromIri, setFromIri] = useState("");
  const [predicate, setPredicate] = useState("relatedTo");
  const [toIri, setToIri] = useState("");
  const [confidence, setConfidence] = useState<string>("80");
  const [evidence, setEvidence] = useState("");

  const [edgeToDelete, setEdgeToDelete] = useState<GraphEdge | null>(null);

  const nodeOptions = useMemo(() => {
    return nodes
      .slice()
      .sort((a, b) => (a.label || a.iri).localeCompare(b.label || b.iri))
      .map((n) => ({
        iri: n.iri,
        label: n.label || n.iri,
      }));
  }, [nodes]);

  return (
    <div className="space-y-3">
      <div className="glass-panel-soft p-5 border-card-border/70">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-xl">Toolbox</h3>
            <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
              Advanced editing. Create nodes/edges directly when you know exactly what you want.
            </p>
          </div>
          <div className="hidden sm:flex items-center gap-2 text-[11px] text-muted-foreground">
            Selected:{" "}
            <span className="font-semibold text-foreground/80 truncate max-w-[200px]">
              {selectedIri ?? "—"}
            </span>
          </div>
        </div>
      </div>

      <div className="glass-panel p-5 border-card-border/70">
        <div className="flex items-center justify-between gap-3">
          <div className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            Create node
          </div>
          <Button
            variant="secondary"
            className="rounded-xl"
            onClick={() => {
              if (selectedIri) {
                setFromIri(selectedIri);
              }
              if (selectedIri && !nodeIri) {
                setNodeIri(selectedIri);
              }
              toast({ title: "Hint applied", description: "Pre-filled selected IRI where useful." });
            }}
            data-testid="btn-use-selected"
          >
            <Wand2 className="h-4 w-4" />
            Use selected
          </Button>
        </div>

        <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-2">
          <div>
            <div className="text-xs text-muted-foreground mb-1">IRI (unique)</div>
            <Input
              value={nodeIri}
              onChange={(e) => setNodeIri(e.target.value)}
              placeholder="https://neuralprinciples.org#SomeNode"
              className="h-11 rounded-xl bg-background/40 border-2 border-border/80 focus:border-primary focus:ring-4 focus:ring-primary/10"
              data-testid="input-create-node-iri"
            />
          </div>
          <div>
            <div className="text-xs text-muted-foreground mb-1">Type</div>
            <Select value={nodeType} onValueChange={setNodeType}>
              <SelectTrigger
                className="h-11 rounded-xl bg-background/40 border-2 border-border/80 focus:ring-4 focus:ring-accent/10 focus:border-accent/60"
                data-testid="select-create-node-type"
              >
                <SelectValue placeholder="Select type" />
              </SelectTrigger>
              <SelectContent className="bg-popover border-popover-border">
                {OWL_TYPES.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <div className="text-xs text-muted-foreground mb-1">Label</div>
            <Input
              value={nodeLabel}
              onChange={(e) => setNodeLabel(e.target.value)}
              placeholder="Human-friendly label"
              className="h-11 rounded-xl bg-background/40 border-2 border-border/80 focus:border-primary focus:ring-4 focus:ring-primary/10"
              data-testid="input-create-node-label"
            />
          </div>
          <div>
            <div className="text-xs text-muted-foreground mb-1">Description</div>
            <Input
              value={nodeDesc}
              onChange={(e) => setNodeDesc(e.target.value)}
              placeholder="Short explanation"
              className="h-11 rounded-xl bg-background/40 border-2 border-border/80 focus:border-accent focus:ring-4 focus:ring-accent/10"
              data-testid="input-create-node-description"
            />
          </div>
        </div>

        <div className="mt-2">
          <div className="text-xs text-muted-foreground mb-1">Data (JSON)</div>
          <Textarea
            value={nodeDataJson}
            onChange={(e) => setNodeDataJson(e.target.value)}
            className={cn(
              "min-h-[120px] rounded-xl bg-background/40 border-2 border-border/80",
              "focus-visible:ring-4 focus-visible:ring-accent/10 focus-visible:border-accent/60 font-mono text-xs",
            )}
            data-testid="input-create-node-data"
          />
        </div>

        <div className="mt-3 flex items-center justify-end">
          <Button
            className="rounded-xl bg-gradient-to-r from-primary/95 to-primary/70 text-primary-foreground shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 hover:-translate-y-0.5 active:translate-y-0 transition-all"
            onClick={async () => {
              let data: Record<string, unknown> = {};
              try {
                data = JSON.parse(nodeDataJson || "{}");
              } catch (e: any) {
                toast({
                  title: "Invalid JSON",
                  description: e?.message ?? "Fix node data JSON.",
                  variant: "destructive",
                });
                return;
              }

              try {
                await createNode.mutateAsync({
                  iri: nodeIri.trim(),
                  type: nodeType,
                  label: nodeLabel.trim() || null,
                  description: nodeDesc.trim() || null,
                  data,
                } as any);
                toast({ title: "Node created" });
                setNodeLabel("");
                setNodeDesc("");
              } catch (e: any) {
                toast({
                  title: "Create node failed",
                  description: e?.message ?? "Unknown error",
                  variant: "destructive",
                });
              }
            }}
            disabled={createNode.isPending || nodeIri.trim().length === 0}
            data-testid="btn-create-node"
          >
            {createNode.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
            {createNode.isPending ? "Creating…" : "Create node"}
          </Button>
        </div>
      </div>

      <div className="glass-panel p-5 border-card-border/70">
        <div className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          Create edge
        </div>

        <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-2">
          <div>
            <div className="text-xs text-muted-foreground mb-1">From (IRI)</div>
            <Select value={fromIri} onValueChange={setFromIri}>
              <SelectTrigger
                className="h-11 rounded-xl bg-background/40 border-2 border-border/80 focus:ring-4 focus:ring-primary/10 focus:border-primary/60"
                data-testid="select-edge-from"
              >
                <SelectValue placeholder="Select from" />
              </SelectTrigger>
              <SelectContent className="bg-popover border-popover-border max-h-72 overflow-auto subtle-scroll">
                {nodeOptions.map((o) => (
                  <SelectItem key={o.iri} value={o.iri}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <div className="text-xs text-muted-foreground mb-1">To (IRI)</div>
            <Select value={toIri} onValueChange={setToIri}>
              <SelectTrigger
                className="h-11 rounded-xl bg-background/40 border-2 border-border/80 focus:ring-4 focus:ring-accent/10 focus:border-accent/60"
                data-testid="select-edge-to"
              >
                <SelectValue placeholder="Select to" />
              </SelectTrigger>
              <SelectContent className="bg-popover border-popover-border max-h-72 overflow-auto subtle-scroll">
                {nodeOptions.map((o) => (
                  <SelectItem key={o.iri} value={o.iri}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <div className="text-xs text-muted-foreground mb-1">Predicate</div>
            <Input
              value={predicate}
              onChange={(e) => setPredicate(e.target.value)}
              className="h-11 rounded-xl bg-background/40 border-2 border-border/80 focus:border-primary focus:ring-4 focus:ring-primary/10"
              data-testid="input-edge-predicate"
            />
          </div>

          <div>
            <div className="text-xs text-muted-foreground mb-1">Confidence (0..100)</div>
            <Input
              value={confidence}
              onChange={(e) => setConfidence(e.target.value)}
              inputMode="numeric"
              className="h-11 rounded-xl bg-background/40 border-2 border-border/80 focus:border-accent focus:ring-4 focus:ring-accent/10"
              data-testid="input-edge-confidence"
            />
          </div>
        </div>

        <div className="mt-2">
          <div className="text-xs text-muted-foreground mb-1">Evidence</div>
          <Textarea
            value={evidence}
            onChange={(e) => setEvidence(e.target.value)}
            className="min-h-[92px] rounded-xl bg-background/40 border-2 border-border/80 focus-visible:ring-4 focus-visible:ring-primary/10 focus-visible:border-primary/60"
            data-testid="input-edge-evidence"
          />
        </div>

        <div className="mt-3 flex items-center justify-between gap-2">
          <div className="text-[11px] text-muted-foreground">
            Tip: create nodes first, then connect them with edges.
          </div>
          <Button
            className="rounded-xl bg-gradient-to-r from-accent/95 to-accent/65 text-accent-foreground shadow-lg shadow-accent/20 hover:shadow-xl hover:shadow-accent/30 hover:-translate-y-0.5 active:translate-y-0 transition-all"
            onClick={async () => {
              const conf = Number(confidence);
              try {
                await createEdge.mutateAsync({
                  fromNodeIri: fromIri,
                  toNodeIri: toIri,
                  predicate: predicate.trim(),
                  confidence: Number.isFinite(conf) ? conf : null,
                  evidence: evidence.trim() || null,
                } as any);
                toast({ title: "Edge created" });
                setEvidence("");
              } catch (e: any) {
                toast({
                  title: "Create edge failed",
                  description: e?.message ?? "Unknown error",
                  variant: "destructive",
                });
              }
            }}
            disabled={
              createEdge.isPending ||
              !fromIri ||
              !toIri ||
              predicate.trim().length === 0
            }
            data-testid="btn-create-edge"
          >
            {createEdge.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <LinkIcon className="h-4 w-4" />
            )}
            {createEdge.isPending ? "Creating…" : "Create edge"}
          </Button>
        </div>
      </div>

      <div className="glass-panel-soft p-5 border-card-border/70">
        <div className="flex items-center justify-between gap-3">
          <div className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            Delete edge
          </div>
          <div className="text-[11px] text-muted-foreground">{edges.length} total</div>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-2 max-h-56 overflow-auto subtle-scroll">
          {edges.slice(0, 12).map((e) => (
            <button
              key={e.id}
              className="rounded-xl border border-card-border/70 bg-background/30 hover:bg-white/4 hover:border-white/20 transition px-3 py-2 text-left"
              onClick={() => setEdgeToDelete(e)}
              data-testid={`edge-delete-pick-${e.id}`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs text-muted-foreground truncate">
                    {e.fromNodeIri} → {e.toNodeIri}
                  </div>
                  <div className="text-sm font-semibold truncate">{e.predicate}</div>
                </div>
                <Trash2 className="h-4 w-4 text-muted-foreground" />
              </div>
            </button>
          ))}
          {edges.length === 0 ? (
            <div className="text-sm text-muted-foreground">No edges.</div>
          ) : null}
        </div>
      </div>

      <ConfirmDialog
        open={!!edgeToDelete}
        onOpenChange={(o) => (!o ? setEdgeToDelete(null) : undefined)}
        title="Delete edge?"
        description={
          edgeToDelete
            ? `${edgeToDelete.fromNodeIri} —(${edgeToDelete.predicate})→ ${edgeToDelete.toNodeIri}`
            : undefined
        }
        confirmText={deleteEdge.isPending ? "Deleting…" : "Delete edge"}
        destructive
        onConfirm={async () => {
          if (!edgeToDelete) return;
          try {
            await deleteEdge.mutateAsync(edgeToDelete.id);
            toast({ title: "Edge deleted" });
            setEdgeToDelete(null);
          } catch (e: any) {
            toast({
              title: "Delete failed",
              description: e?.message ?? "Unknown error",
              variant: "destructive",
            });
          }
        }}
        data-testid="dlg-delete-edge"
      />
    </div>
  );
}
