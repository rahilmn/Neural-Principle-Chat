import { useMemo, useState } from "react";
import { Paintbrush, Monitor, Sparkles, Trash2, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useTour } from "@/components/onboarding/TourProvider";

export default function SettingsPage() {
  const { toast } = useToast();
  const { startTour } = useTour();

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
      { k: "SSE Chat", v: "POST /api/conversations/:id/messages (text/event-stream)" },
      { k: "Graph Snapshot", v: "GET /api/graph/snapshot" },
      { k: "Parse/Ingest", v: "POST /api/graph/parse" },
      { k: "Ontology", v: "GET/POST /api/ontology" },
      { k: "Companies", v: "GET/POST /api/companies" },
      { k: "Contacts", v: "GET/POST /api/contacts" },
      { k: "Deals", v: "GET/POST /api/deals" },
      { k: "Campaigns", v: "GET/POST /api/campaigns" },
    ],
    [],
  );

  return (
    <div className="h-full overflow-auto p-4">
      <div className="max-w-5xl mx-auto space-y-4">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <h1 className="text-lg font-semibold" data-testid="text-page-title">Settings</h1>
            <p className="text-sm text-muted-foreground">
              UX controls and API reference for this workstation.
            </p>
          </div>
        </div>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-md bg-primary/10 grid place-items-center">
                  <RotateCcw className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <div className="text-sm font-semibold">Guided Tour</div>
                  <div className="text-xs text-muted-foreground">Re-take the platform walkthrough</div>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  startTour();
                  toast({ title: "Tour started", description: "Follow the guided walkthrough." });
                }}
                data-testid="button-restart-tour"
              >
                <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
                Restart Tour
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3 mb-4">
                <div className="h-9 w-9 rounded-md bg-primary/10 grid place-items-center">
                  <Monitor className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <div className="text-sm font-semibold">Experience</div>
                  <div className="text-xs text-muted-foreground">Motion & density</div>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3 rounded-md border px-3 py-2.5">
                  <div>
                    <div className="text-sm font-medium">Reduce motion</div>
                    <div className="text-xs text-muted-foreground">Prefer fewer animations.</div>
                  </div>
                  <Switch
                    checked={reduceMotion}
                    onCheckedChange={(v) => {
                      setReduceMotion(v);
                      try { localStorage.setItem("np_reduce_motion", v ? "1" : "0"); } catch {}
                      toast({ title: "Saved", description: v ? "Motion reduced." : "Motion enabled." });
                    }}
                    data-testid="switch-reduce-motion"
                  />
                </div>

                <div className="flex items-center justify-between gap-3 rounded-md border px-3 py-2.5">
                  <div>
                    <div className="text-sm font-medium">Dense mode</div>
                    <div className="text-xs text-muted-foreground">Tighter spacing for more information on screen.</div>
                  </div>
                  <Switch
                    checked={denseMode}
                    onCheckedChange={(v) => {
                      setDenseMode(v);
                      try { localStorage.setItem("np_dense", v ? "1" : "0"); } catch {}
                      toast({ title: "Saved", description: v ? "Dense mode enabled." : "Dense mode disabled." });
                    }}
                    data-testid="switch-dense"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3 mb-4">
                <div className="h-9 w-9 rounded-md bg-accent/10 grid place-items-center">
                  <Paintbrush className="h-4 w-4 text-accent-foreground" />
                </div>
                <div>
                  <div className="text-sm font-semibold">API Surfaces</div>
                  <div className="text-xs text-muted-foreground">Available endpoints</div>
                </div>
              </div>

              <div className="space-y-2">
                {info.map((row) => (
                  <div
                    key={row.k}
                    className="rounded-md border px-3 py-2"
                    data-testid={`row-${row.k.replace(/\s+/g, "-").toLowerCase()}`}
                  >
                    <div className="text-sm font-medium">{row.k}</div>
                    <div className="text-xs text-muted-foreground break-all">{row.v}</div>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex items-center justify-end">
                <Button
                  variant="secondary"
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
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
