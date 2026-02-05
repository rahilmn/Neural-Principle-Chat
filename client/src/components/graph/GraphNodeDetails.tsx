import { useMemo, useState } from "react";
import { Pencil, Save, Trash2, Link2, ArrowRightLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import type { GraphEdge, GraphNode } from "@shared/schema";
import { OwlTypePill } from "@/components/OwlTypePill";
import JsonViewer from "@/components/JsonViewer";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useDeleteGraphNode, useUpdateGraphNode } from "@/hooks/use-graph";
import { cn } from "@/lib/utils";

export default function GraphNodeDetails({
  node,
  edges,
  onJumpToIri,
}: {
  node: GraphNode | null;
  edges: GraphEdge[];
  onJumpToIri: (iri: string) => void;
}) {
  const { toast } = useToast();
  const update = useUpdateGraphNode();
  const del = useDeleteGraphNode();
  const [editing, setEditing] = useState(false);
  const [confirm, setConfirm] = useState(false);

  const related = useMemo(() => {
    if (!node) return { incoming: [] as GraphEdge[], outgoing: [] as GraphEdge[] };
    const incoming = edges.filter((e) => e.toNodeIri === node.iri);
    const outgoing = edges.filter((e) => e.fromNodeIri === node.iri);
    return { incoming, outgoing };
  }, [edges, node]);

  const [draft, setDraft] = useState<{
    label: string;
    type: string;
    description: string;
    dataJson: string;
  }>({ label: "", type: "", description: "", dataJson: "{}" });

  // Initialize draft when node changes
  useMemo(() => {
    if (!node) return;
    setDraft({
      label: node.label ?? "",
      type: node.type ?? "",
      description: node.description ?? "",
      dataJson: JSON.stringify(node.data ?? {}, null, 2),
    });
  }, [node?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!node) {
    return (
      <div className="glass-panel-soft p-5 border-card-border/70">
        <h3 className="text-xl">Node details</h3>
        <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
          Select a node in the canvas to inspect its OWL typing, description, and
          evidence edges.
        </p>
      </div>
    );
  }

  return (
    <div className="glass-panel-soft p-5 border-card-border/70 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-xl truncate">{node.label || "Untitled node"}</h3>
            <OwlTypePill type={node.type} data-testid="pill-node-type" />
          </div>
          <div className="mt-2 text-xs text-muted-foreground break-all">
            <span className="font-semibold text-foreground/80">IRI:</span>{" "}
            {node.iri}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            className="rounded-xl"
            onClick={() => setEditing((v) => !v)}
            data-testid="btn-edit-node"
          >
            <Pencil className="h-4 w-4" />
            {editing ? "Close" : "Edit"}
          </Button>
          <Button
            variant="secondary"
            className="rounded-xl hover:bg-destructive/10 hover:text-destructive"
            onClick={() => setConfirm(true)}
            data-testid="btn-delete-node"
          >
            <Trash2 className="h-4 w-4" />
            Delete
          </Button>
        </div>
      </div>

      {node.description ? (
        <div className="rounded-2xl border border-card-border/80 bg-white/3 p-4">
          <div className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            Description
          </div>
          <p className="mt-2 text-sm text-foreground/90 leading-relaxed whitespace-pre-wrap">
            {node.description}
          </p>
        </div>
      ) : null}

      {editing ? (
        <div className="rounded-2xl border border-card-border/80 bg-white/3 p-4 space-y-3">
          <div className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            Edit node
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            <div>
              <div className="text-xs text-muted-foreground mb-1">Label</div>
              <Input
                value={draft.label}
                onChange={(e) => setDraft((d) => ({ ...d, label: e.target.value }))}
                className="h-11 rounded-xl bg-background/40 border-2 border-border/80 focus:border-primary focus:ring-4 focus:ring-primary/10"
                data-testid="input-node-label"
              />
            </div>
            <div>
              <div className="text-xs text-muted-foreground mb-1">Type</div>
              <Input
                value={draft.type}
                onChange={(e) => setDraft((d) => ({ ...d, type: e.target.value }))}
                className="h-11 rounded-xl bg-background/40 border-2 border-border/80 focus:border-accent focus:ring-4 focus:ring-accent/10"
                data-testid="input-node-type"
              />
            </div>
          </div>

          <div>
            <div className="text-xs text-muted-foreground mb-1">Description</div>
            <Textarea
              value={draft.description}
              onChange={(e) =>
                setDraft((d) => ({ ...d, description: e.target.value }))
              }
              className="min-h-[90px] rounded-xl bg-background/40 border-2 border-border/80 focus-visible:ring-4 focus-visible:ring-primary/10 focus-visible:border-primary/60"
              data-testid="input-node-description"
            />
          </div>

          <div>
            <div className="text-xs text-muted-foreground mb-1">Data (JSON)</div>
            <Textarea
              value={draft.dataJson}
              onChange={(e) =>
                setDraft((d) => ({ ...d, dataJson: e.target.value }))
              }
              className={cn(
                "min-h-[140px] rounded-xl bg-background/40 border-2 border-border/80",
                "focus-visible:ring-4 focus-visible:ring-accent/10 focus-visible:border-accent/60 font-mono text-xs",
              )}
              data-testid="input-node-data-json"
            />
          </div>

          <div className="flex items-center justify-end gap-2">
            <Button
              className="rounded-xl bg-gradient-to-r from-primary/95 to-primary/70 text-primary-foreground shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 hover:-translate-y-0.5 active:translate-y-0 transition-all"
              onClick={async () => {
                let dataObj: Record<string, unknown> = {};
                try {
                  dataObj = JSON.parse(draft.dataJson || "{}");
                } catch (e: any) {
                  toast({
                    title: "Invalid JSON",
                    description: e?.message ?? "Please fix node data JSON.",
                    variant: "destructive",
                  });
                  return;
                }

                try {
                  await update.mutateAsync({
                    id: node.id,
                    updates: {
                      label: draft.label || null,
                      type: draft.type,
                      description: draft.description || null,
                      data: dataObj,
                    } as any,
                  });
                  toast({ title: "Saved", description: "Node updated." });
                  setEditing(false);
                } catch (e: any) {
                  toast({
                    title: "Save failed",
                    description: e?.message ?? "Unknown error",
                    variant: "destructive",
                  });
                }
              }}
              disabled={update.isPending}
              data-testid="btn-save-node"
            >
              <Save className="h-4 w-4" />
              {update.isPending ? "Saving…" : "Save"}
            </Button>
          </div>
        </div>
      ) : (
        <JsonViewer value={node.data} title="node.data" data-testid="json-node" />
      )}

      <div className="rounded-2xl border border-card-border/80 bg-white/3 p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            Edges
          </div>
          <div className="text-[11px] text-muted-foreground">
            {related.incoming.length} incoming · {related.outgoing.length} outgoing
          </div>
        </div>

        <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <div className="text-xs font-semibold text-muted-foreground flex items-center gap-2">
              <ArrowRightLeft className="h-4 w-4" />
              Incoming
            </div>
            <div className="mt-2 space-y-2">
              {related.incoming.length === 0 ? (
                <div className="text-sm text-muted-foreground">None</div>
              ) : (
                related.incoming.slice(0, 8).map((e) => (
                  <button
                    key={e.id}
                    className="w-full text-left rounded-xl border border-card-border/70 bg-background/30 hover:bg-white/4 hover:border-white/20 transition px-3 py-2"
                    onClick={() => onJumpToIri(e.fromNodeIri)}
                    data-testid={`edge-in-${e.id}`}
                  >
                    <div className="text-xs text-muted-foreground">
                      <span className="font-semibold text-foreground/80">
                        {e.predicate}
                      </span>{" "}
                      from
                    </div>
                    <div className="text-xs break-all">{e.fromNodeIri}</div>
                  </button>
                ))
              )}
            </div>
          </div>

          <div>
            <div className="text-xs font-semibold text-muted-foreground flex items-center gap-2">
              <Link2 className="h-4 w-4" />
              Outgoing
            </div>
            <div className="mt-2 space-y-2">
              {related.outgoing.length === 0 ? (
                <div className="text-sm text-muted-foreground">None</div>
              ) : (
                related.outgoing.slice(0, 8).map((e) => (
                  <button
                    key={e.id}
                    className="w-full text-left rounded-xl border border-card-border/70 bg-background/30 hover:bg-white/4 hover:border-white/20 transition px-3 py-2"
                    onClick={() => onJumpToIri(e.toNodeIri)}
                    data-testid={`edge-out-${e.id}`}
                  >
                    <div className="text-xs text-muted-foreground">
                      <span className="font-semibold text-foreground/80">
                        {e.predicate}
                      </span>{" "}
                      to
                    </div>
                    <div className="text-xs break-all">{e.toNodeIri}</div>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title="Delete node?"
        description="This deletes the node. Related edges may also disappear depending on backend behavior."
        confirmText={del.isPending ? "Deleting…" : "Delete node"}
        destructive
        onConfirm={async () => {
          try {
            await del.mutateAsync(node.id);
            toast({ title: "Node deleted" });
            setConfirm(false);
          } catch (e: any) {
            toast({
              title: "Delete failed",
              description: e?.message ?? "Unknown error",
              variant: "destructive",
            });
          }
        }}
        data-testid="dlg-delete-node"
      />
    </div>
  );
}
