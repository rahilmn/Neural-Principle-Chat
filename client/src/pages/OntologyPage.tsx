import { useMemo, useRef, useState } from "react";
import { FileUp, ShieldCheck, TriangleAlert, Loader2, RefreshCw, FileText } from "lucide-react";
import AppTopBar from "@/components/AppTopBar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import LoadingScreen from "@/components/LoadingScreen";
import EmptyState from "@/components/EmptyState";
import { useOntology, useUpsertOntology } from "@/hooks/use-ontology";
import { useToast } from "@/hooks/use-toast";
import JsonViewer from "@/components/JsonViewer";

export default function OntologyPage() {
  const { toast } = useToast();
  const ontology = useOntology();
  const upsert = useUpsertOntology();

  const [title, setTitle] = useState("NeuralPrinciples Ontology");
  const [sourceFilename, setSourceFilename] = useState<string>("NeuralPrinciples-Ontology.txt");
  const [rawText, setRawText] = useState<string>("");

  const fileRef = useRef<HTMLInputElement | null>(null);

  const existing = ontology.data;

  const canSave = useMemo(() => rawText.trim().length > 0 && title.trim().length > 0, [rawText, title]);

  return (
    <div className="app-shell min-h-screen">
      <div className="bg-atmosphere" />
      <div className="grain" />
      <AppTopBar />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="glass-panel p-5 border-card-border/70 enter-fade-up">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h1 className="text-3xl">
                <span className="text-grad">Ontology</span>
              </h1>
              <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                This document anchors parsing into the NeuralPrinciples OWL structure. Load it once; then ingest becomes much smarter.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                className="rounded-xl"
                onClick={() => ontology.refetch()}
                data-testid="btn-ontology-refresh"
              >
                <RefreshCw className="h-4 w-4" />
                Refresh
              </Button>
              <input
                ref={fileRef}
                type="file"
                accept=".txt,.md,.ttl,.owl,.rdf,.json"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const text = await file.text();
                  setRawText(text);
                  setSourceFilename(file.name);
                  toast({ title: "Loaded", description: `Imported ${file.name} into editor.` });
                  if (fileRef.current) fileRef.current.value = "";
                }}
                data-testid="input-ontology-file"
              />
              <Button
                className="rounded-xl bg-gradient-to-r from-primary/95 to-primary/70 text-primary-foreground shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 hover:-translate-y-0.5 active:translate-y-0 transition-all"
                onClick={() => fileRef.current?.click()}
                data-testid="btn-ontology-upload"
              >
                <FileUp className="h-4 w-4" />
                Upload
              </Button>
            </div>
          </div>

          {ontology.isLoading ? (
            <LoadingScreen label="Checking ontology status…" data-testid="loading-ontology" />
          ) : ontology.error ? (
            <EmptyState
              icon={TriangleAlert}
              title="Failed to load ontology"
              description={(ontology.error as Error).message}
              actions={
                <Button className="rounded-xl" onClick={() => ontology.refetch()} data-testid="btn-ontology-retry">
                  Retry
                </Button>
              }
              data-testid="err-ontology"
            />
          ) : existing ? (
            <div className="mt-4 grid grid-cols-1 lg:grid-cols-[1.1fr_.9fr] gap-3">
              <div className="glass-panel-soft p-5 border-card-border/70">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-2xl bg-primary/12 ring-1 ring-primary/20 grid place-items-center shadow-sm shadow-black/40">
                    <ShieldCheck className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold">Ontology loaded</div>
                    <div className="text-xs text-muted-foreground">
                      Title: <span className="text-foreground/80 font-semibold">{existing.title}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-4">
                  <JsonViewer value={existing} title="OntologyDocument" data-testid="json-ontology" />
                </div>

                <div className="mt-4 text-sm text-muted-foreground leading-relaxed">
                  Want to replace it? Upload a new file or paste raw text below, then click “Save ontology”.
                </div>
              </div>

              <div className="glass-panel p-5 border-card-border/70">
                <div className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                  Editor
                </div>
                <div className="mt-3 grid grid-cols-1 gap-2">
                  <Input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Ontology title"
                    className="h-11 rounded-xl bg-background/40 border-2 border-border/80 focus:border-primary focus:ring-4 focus:ring-primary/10"
                    data-testid="input-ontology-title"
                  />
                  <Input
                    value={sourceFilename}
                    onChange={(e) => setSourceFilename(e.target.value)}
                    placeholder="Source filename (optional)"
                    className="h-11 rounded-xl bg-background/40 border-2 border-border/80 focus:border-accent focus:ring-4 focus:ring-accent/10"
                    data-testid="input-ontology-filename"
                  />
                  <Textarea
                    value={rawText}
                    onChange={(e) => setRawText(e.target.value)}
                    placeholder="Paste ontology raw text here…"
                    className="min-h-[320px] rounded-xl bg-background/40 border-2 border-border/80 focus-visible:ring-4 focus-visible:ring-primary/10 focus-visible:border-primary/60 font-mono text-xs"
                    data-testid="input-ontology-raw"
                  />
                </div>

                <div className="mt-3 flex items-center justify-between gap-2">
                  <div className="text-[11px] text-muted-foreground">
                    Tip: .ttl works great. Keep it as-is; the backend stores raw text.
                  </div>
                  <Button
                    onClick={async () => {
                      try {
                        await upsert.mutateAsync({
                          title: title.trim(),
                          sourceFilename: sourceFilename.trim() || null,
                          rawText,
                        } as any);
                        toast({ title: "Saved", description: "Ontology updated." });
                        setRawText("");
                      } catch (e: any) {
                        toast({
                          title: "Save failed",
                          description: e?.message ?? "Unknown error",
                          variant: "destructive",
                        });
                      }
                    }}
                    disabled={!canSave || upsert.isPending}
                    className="rounded-xl bg-gradient-to-r from-accent/95 to-accent/65 text-accent-foreground shadow-lg shadow-accent/20 hover:shadow-xl hover:shadow-accent/30 hover:-translate-y-0.5 active:translate-y-0 transition-all"
                    data-testid="btn-ontology-save"
                  >
                    {upsert.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
                    {upsert.isPending ? "Saving…" : "Save ontology"}
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-1 lg:grid-cols-[1fr_1fr] gap-3">
              <EmptyState
                icon={ShieldCheck}
                title="No ontology document yet"
                description="Upload or paste the NeuralPrinciples ontology text, then save it. The agent will use it for structured parsing."
                actions={
                  <Button
                    className="rounded-xl bg-gradient-to-r from-primary/95 to-primary/70 text-primary-foreground shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 hover:-translate-y-0.5 active:translate-y-0 transition-all"
                    onClick={() => fileRef.current?.click()}
                    data-testid="btn-ontology-upload-empty"
                  >
                    <FileUp className="h-4 w-4" />
                    Upload file
                  </Button>
                }
                data-testid="empty-ontology"
              />

              <div className="glass-panel p-5 border-card-border/70">
                <div className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                  Paste & Save
                </div>

                <div className="mt-3 grid grid-cols-1 gap-2">
                  <Input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="h-11 rounded-xl bg-background/40 border-2 border-border/80 focus:border-primary focus:ring-4 focus:ring-primary/10"
                    data-testid="input-ontology-title-empty"
                  />
                  <Input
                    value={sourceFilename}
                    onChange={(e) => setSourceFilename(e.target.value)}
                    className="h-11 rounded-xl bg-background/40 border-2 border-border/80 focus:border-accent focus:ring-4 focus:ring-accent/10"
                    data-testid="input-ontology-filename-empty"
                  />
                  <Textarea
                    value={rawText}
                    onChange={(e) => setRawText(e.target.value)}
                    className="min-h-[320px] rounded-xl bg-background/40 border-2 border-border/80 focus-visible:ring-4 focus-visible:ring-primary/10 focus-visible:border-primary/60 font-mono text-xs"
                    placeholder="Paste NeuralPrinciples ontology raw text…"
                    data-testid="input-ontology-raw-empty"
                  />
                </div>

                <div className="mt-3 flex items-center justify-end">
                  <Button
                    onClick={async () => {
                      try {
                        await upsert.mutateAsync({
                          title: title.trim(),
                          sourceFilename: sourceFilename.trim() || null,
                          rawText,
                        } as any);
                        toast({ title: "Saved", description: "Ontology loaded successfully." });
                        setRawText("");
                      } catch (e: any) {
                        toast({
                          title: "Save failed",
                          description: e?.message ?? "Unknown error",
                          variant: "destructive",
                        });
                      }
                    }}
                    disabled={!canSave || upsert.isPending}
                    className="rounded-xl bg-gradient-to-r from-accent/95 to-accent/65 text-accent-foreground shadow-lg shadow-accent/20 hover:shadow-xl hover:shadow-accent/30 hover:-translate-y-0.5 active:translate-y-0 transition-all"
                    data-testid="btn-ontology-save-empty"
                  >
                    {upsert.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
                    {upsert.isPending ? "Saving…" : "Save ontology"}
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
