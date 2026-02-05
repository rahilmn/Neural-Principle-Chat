import { useMemo, useState } from "react";
import { Paintbrush, Monitor, Sparkles, Trash2 } from "lucide-react";
import AppTopBar from "@/components/AppTopBar";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { GlassCard } from "@/components/GlassCard";
import { useToast } from "@/hooks/use-toast";

export default function SettingsPage() {
  const { toast } = useToast();

  const [reduceMotion, setReduceMotion] = useState<boolean>(() => {
    try {
      return localStorage.getItem("np_reduce_motion") === "1";
    } catch {
      return false;
    }
  });

  const [denseMode, setDenseMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem("np_dense") === "1";
    } catch {
      return false;
    }
  });

  const info = useMemo(
    () => [
      {
        k: "SSE Chat",
        v: "POST /api/conversations/:id/messages (text/event-stream)",
      },
      { k: "Graph Snapshot", v: "GET /api/graph/snapshot" },
      { k: "Parse/Ingest", v: "POST /api/graph/parse" },
      { k: "Ontology", v: "GET/POST /api/ontology" },
    ],
    [],
  );

  return (
    <div className="app-shell min-h-screen">
      <div className="bg-atmosphere" />
      <div className="grain" />
      <AppTopBar />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="glass-panel p-5 border-card-border/70 enter-fade-up">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h1 className="text-3xl">
                <span className="text-grad">Settings</span>
              </h1>
              <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                Small UX controls for this workstation. (Dark mode is the default aesthetic.)
              </p>
            </div>
            <Button
              variant="secondary"
              className="rounded-xl"
              onClick={() => {
                toast({
                  title: "Tip",
                  description: "Most settings are stored locally in your browser.",
                });
              }}
              data-testid="btn-settings-tip"
            >
              <Sparkles className="h-4 w-4" />
              Tip
            </Button>
          </div>

          <div className="mt-5 grid grid-cols-1 lg:grid-cols-2 gap-3">
            <GlassCard className="p-5 border-card-border/70">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-2xl bg-white/5 ring-1 ring-white/10 grid place-items-center shadow-sm shadow-black/40">
                  <Monitor className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <div className="text-lg">Experience</div>
                  <div className="text-sm text-muted-foreground">
                    Motion & density
                  </div>
                </div>
              </div>

              <div className="mt-4 space-y-4">
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-card-border/70 bg-white/3 px-4 py-3">
                  <div>
                    <div className="text-sm font-semibold">Reduce motion</div>
                    <div className="text-xs text-muted-foreground">
                      Prefer fewer animations.
                    </div>
                  </div>
                  <Switch
                    checked={reduceMotion}
                    onCheckedChange={(v) => {
                      setReduceMotion(v);
                      try {
                        localStorage.setItem("np_reduce_motion", v ? "1" : "0");
                      } catch {}
                      toast({
                        title: "Saved",
                        description: v ? "Motion reduced." : "Motion enabled.",
                      });
                    }}
                    data-testid="switch-reduce-motion"
                  />
                </div>

                <div className="flex items-center justify-between gap-3 rounded-2xl border border-card-border/70 bg-white/3 px-4 py-3">
                  <div>
                    <div className="text-sm font-semibold">Dense mode</div>
                    <div className="text-xs text-muted-foreground">
                      Tighter spacing for more information on screen.
                    </div>
                  </div>
                  <Switch
                    checked={denseMode}
                    onCheckedChange={(v) => {
                      setDenseMode(v);
                      try {
                        localStorage.setItem("np_dense", v ? "1" : "0");
                      } catch {}
                      toast({
                        title: "Saved",
                        description: v ? "Dense mode enabled." : "Dense mode disabled.",
                      });
                    }}
                    data-testid="switch-dense"
                  />
                </div>
              </div>
            </GlassCard>

            <GlassCard className="p-5 border-card-border/70">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-2xl bg-white/5 ring-1 ring-white/10 grid place-items-center shadow-sm shadow-black/40">
                  <Paintbrush className="h-5 w-5 text-accent" />
                </div>
                <div>
                  <div className="text-lg">API surfaces</div>
                  <div className="text-sm text-muted-foreground">
                    Helpful endpoints you can test
                  </div>
                </div>
              </div>

              <div className="mt-4 space-y-2">
                {info.map((row) => (
                  <div
                    key={row.k}
                    className="rounded-2xl border border-card-border/70 bg-white/3 px-4 py-3"
                    data-testid={`row-${row.k.replace(/\s+/g, "-").toLowerCase()}`}
                  >
                    <div className="text-sm font-semibold">{row.k}</div>
                    <div className="text-xs text-muted-foreground break-all">
                      {row.v}
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex items-center justify-end">
                <Button
                  variant="secondary"
                  className="rounded-xl hover:bg-destructive/10 hover:text-destructive"
                  onClick={() => {
                    try {
                      localStorage.removeItem("np_reduce_motion");
                      localStorage.removeItem("np_dense");
                    } catch {}
                    setReduceMotion(false);
                    setDenseMode(false);
                    toast({ title: "Reset", description: "Local settings cleared." });
                  }}
                  data-testid="btn-reset-settings"
                >
                  <Trash2 className="h-4 w-4" />
                  Reset
                </Button>
              </div>
            </GlassCard>
          </div>
        </div>
      </div>
    </div>
  );
}
