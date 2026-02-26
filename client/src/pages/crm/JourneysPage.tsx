import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Plus,
  Search,
  Trash2,
  Edit,
  Play,
  Pause,
  ChevronDown,
  Mail,
  Route,
  ArrowDown,
} from "lucide-react";

const statusColors: Record<string, string> = {
  draft: "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200",
  active: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  paused: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
  completed: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
};

const STEP_TYPES = ["trigger", "filter", "action", "rule", "delay", "exit"] as const;

interface JourneyFormData {
  name: string;
  description: string;
  audienceSegmentId: string;
}

interface StepFormData {
  stepType: string;
  stepConfig: string;
  parentStepId: string;
  branchLabel: string;
  position: string;
}

const emptyJourneyForm: JourneyFormData = {
  name: "",
  description: "",
  audienceSegmentId: "",
};

const emptyStepForm: StepFormData = {
  stepType: "trigger",
  stepConfig: "{}",
  parentStepId: "",
  branchLabel: "",
  position: "0",
};

function CreateJourneyDialog() {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<JourneyFormData>({ ...emptyJourneyForm });

  const mutation = useMutation({
    mutationFn: async () => {
      const body: Record<string, unknown> = { name: form.name };
      if (form.description) body.description = form.description;
      if (form.audienceSegmentId) body.audienceSegmentId = parseInt(form.audienceSegmentId);
      await apiRequest("POST", "/api/customer-journeys", body);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/customer-journeys"] });
      toast({ title: "Journey created" });
      setOpen(false);
      setForm({ ...emptyJourneyForm });
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setForm({ ...emptyJourneyForm }); }}>
      <DialogTrigger asChild>
        <Button data-testid="button-add-journey"><Plus className="h-4 w-4 mr-1" />Add Journey</Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Create Journey</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div>
            <Label className="text-sm">Name *</Label>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Journey name" data-testid="input-journey-name" />
          </div>
          <div>
            <Label className="text-sm">Description</Label>
            <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Journey description..." data-testid="input-journey-description" />
          </div>
          <div>
            <Label className="text-sm">Audience Segment ID</Label>
            <Input value={form.audienceSegmentId} onChange={(e) => setForm({ ...form, audienceSegmentId: e.target.value })} placeholder="Segment ID" type="number" data-testid="input-journey-segment-id" />
          </div>
          <Button className="w-full" onClick={() => mutation.mutate()} disabled={mutation.isPending || !form.name} data-testid="button-submit-journey">
            {mutation.isPending ? "Creating..." : "Create Journey"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function AddStepDialog({ journeyId }: { journeyId: number }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<StepFormData>({ ...emptyStepForm });

  const mutation = useMutation({
    mutationFn: async () => {
      let stepConfig = {};
      try { stepConfig = JSON.parse(form.stepConfig); } catch { /* use empty */ }
      const body: Record<string, unknown> = {
        stepType: form.stepType,
        stepConfig,
        position: parseInt(form.position) || 0,
      };
      if (form.parentStepId) body.parentStepId = parseInt(form.parentStepId);
      if (form.branchLabel) body.branchLabel = form.branchLabel;
      await apiRequest("POST", `/api/customer-journeys/${journeyId}/steps`, body);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/customer-journeys", journeyId, "steps"] });
      toast({ title: "Step added" });
      setOpen(false);
      setForm({ ...emptyStepForm });
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setForm({ ...emptyStepForm }); }}>
      <DialogTrigger asChild>
        <Button variant="outline" data-testid="button-add-step"><Plus className="h-4 w-4 mr-1" />Add Step</Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Add Step</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div>
            <Label className="text-sm">Step Type *</Label>
            <Select value={form.stepType} onValueChange={(v) => setForm({ ...form, stepType: v })}>
              <SelectTrigger data-testid="select-step-type"><SelectValue placeholder="Select type" /></SelectTrigger>
              <SelectContent>
                {STEP_TYPES.map((t) => (
                  <SelectItem key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-sm">Step Config (JSON)</Label>
            <Textarea value={form.stepConfig} onChange={(e) => setForm({ ...form, stepConfig: e.target.value })} placeholder='{"key": "value"}' data-testid="input-step-config" />
          </div>
          <div className="flex gap-2 flex-wrap">
            <div className="flex-1 min-w-[100px]">
              <Label className="text-sm">Parent Step ID</Label>
              <Input value={form.parentStepId} onChange={(e) => setForm({ ...form, parentStepId: e.target.value })} placeholder="Parent ID" type="number" data-testid="input-step-parent-id" />
            </div>
            <div className="flex-1 min-w-[100px]">
              <Label className="text-sm">Position</Label>
              <Input value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })} placeholder="0" type="number" data-testid="input-step-position" />
            </div>
          </div>
          <div>
            <Label className="text-sm">Branch Label</Label>
            <Input value={form.branchLabel} onChange={(e) => setForm({ ...form, branchLabel: e.target.value })} placeholder="e.g. Yes / No" data-testid="input-step-branch-label" />
          </div>
          <Button className="w-full" onClick={() => mutation.mutate()} disabled={mutation.isPending || !form.stepType} data-testid="button-submit-step">
            {mutation.isPending ? "Adding..." : "Add Step"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function JourneyDetailPanel({ journey, onClose }: { journey: any; onClose: () => void }) {
  const { toast } = useToast();
  const [enrollEmail, setEnrollEmail] = useState("");

  const { data: steps = [], isLoading: stepsLoading } = useQuery<any[]>({
    queryKey: ["/api/customer-journeys", journey.id, "steps"],
    queryFn: async () => {
      const res = await fetch(`/api/customer-journeys/${journey.id}/steps`);
      if (!res.ok) throw new Error("Failed to fetch steps");
      return res.json();
    },
  });

  const activateMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", `/api/customer-journeys/${journey.id}/activate`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/customer-journeys"] });
      toast({ title: "Journey activated" });
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const pauseMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", `/api/customer-journeys/${journey.id}/pause`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/customer-journeys"] });
      toast({ title: "Journey paused" });
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const deleteStepMutation = useMutation({
    mutationFn: async (stepId: number) => {
      await apiRequest("DELETE", `/api/customer-journeys/${journey.id}/steps/${stepId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/customer-journeys", journey.id, "steps"] });
      toast({ title: "Step deleted" });
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const enrollMutation = useMutation({
    mutationFn: async () => {
      const triggerStep = steps.find((s: any) => s.stepType === "trigger");
      if (!triggerStep) throw new Error("No trigger step found");
      await apiRequest("POST", `/api/customer-journeys/journeys/${journey.id}/steps/${triggerStep.id}/actions/trigger`, { contactEmail: enrollEmail });
    },
    onSuccess: () => {
      toast({ title: "Contact enrolled" });
      setEnrollEmail("");
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const sortedSteps = [...steps].sort((a: any, b: any) => (a.position ?? 0) - (b.position ?? 0));

  return (
    <Card data-testid={`panel-journey-detail-${journey.id}`}>
      <CardContent className="p-4 space-y-4">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h2 className="text-lg font-semibold" data-testid={`text-journey-detail-name-${journey.id}`}>{journey.name}</h2>
            {journey.description && <p className="text-sm text-muted-foreground">{journey.description}</p>}
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close detail" data-testid="button-close-detail">
            <ChevronDown className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="outline"
            onClick={() => activateMutation.mutate()}
            disabled={activateMutation.isPending || journey.status === "active"}
            data-testid={`button-activate-journey-${journey.id}`}
          >
            <Play className="h-4 w-4 mr-1" />Activate
          </Button>
          <Button
            variant="outline"
            onClick={() => pauseMutation.mutate()}
            disabled={pauseMutation.isPending || journey.status === "paused"}
            data-testid={`button-pause-journey-${journey.id}`}
          >
            <Pause className="h-4 w-4 mr-1" />Pause
          </Button>
          <AddStepDialog journeyId={journey.id} />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Input
            value={enrollEmail}
            onChange={(e) => setEnrollEmail(e.target.value)}
            placeholder="Contact email"
            className="flex-1 min-w-[200px]"
            data-testid="input-enroll-email"
          />
          <Button
            onClick={() => enrollMutation.mutate()}
            disabled={enrollMutation.isPending || !enrollEmail}
            data-testid="button-enroll-contact"
          >
            <Mail className="h-4 w-4 mr-1" />Enroll
          </Button>
        </div>

        <div>
          <h3 className="text-sm font-medium mb-2">Steps</h3>
          {stepsLoading ? (
            <div className="text-sm text-muted-foreground">Loading steps\u2026</div>
          ) : sortedSteps.length === 0 ? (
            <div className="text-sm text-muted-foreground" data-testid="text-no-steps">No steps configured.</div>
          ) : (
            <div className="space-y-0">
              {sortedSteps.map((step: any, idx: number) => (
                <div key={step.id}>
                  {idx > 0 && (
                    <div className="flex justify-center py-1">
                      <ArrowDown className="h-4 w-4 text-muted-foreground" />
                    </div>
                  )}
                  <Card data-testid={`card-step-${step.id}`}>
                    <CardContent className="p-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Badge variant="secondary" data-testid={`badge-step-type-${step.id}`}>
                            {step.stepType}
                          </Badge>
                          {step.branchLabel && (
                            <span className="text-xs text-muted-foreground" data-testid={`text-step-branch-${step.id}`}>
                              {step.branchLabel}
                            </span>
                          )}
                          <span className="text-xs text-muted-foreground">pos: {step.position ?? 0}</span>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => deleteStepMutation.mutate(step.id)}
                          disabled={deleteStepMutation.isPending}
                          data-testid={`button-delete-step-${step.id}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export default function JourneysPage() {
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [selectedJourney, setSelectedJourney] = useState<any | null>(null);

  const { data: journeys = [], isLoading } = useQuery<any[]>({
    queryKey: ["/api/customer-journeys"],
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/customer-journeys/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/customer-journeys"] });
      toast({ title: "Journey deleted" });
      setSelectedJourney(null);
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const filtered = journeys.filter((j: any) => {
    if (!search) return true;
    return (j.name || "").toLowerCase().includes(search.toLowerCase());
  });

  return (
    <div className="h-full overflow-auto p-6 space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold font-heading" data-testid="text-journeys-title">Customer Journeys</h1>
          <p className="text-muted-foreground text-sm">{filtered.length} journey{filtered.length !== 1 ? "s" : ""}</p>
        </div>
        <CreateJourneyDialog />
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search journeys..."
          className="pl-9"
          data-testid="input-search-journeys"
        />
      </div>

      {isLoading ? (
        <div className="py-12 text-muted-foreground">Loading journeys\u2026</div>
      ) : filtered.length === 0 ? (
        <div className="py-12 text-muted-foreground" data-testid="text-no-journeys">
          No journeys detected.
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((journey: any) => (
            <Card
              key={journey.id}
              className="cursor-pointer"
              onClick={() => setSelectedJourney(selectedJourney?.id === journey.id ? null : journey)}
              data-testid={`card-journey-${journey.id}`}
            >
              <CardContent className="p-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <Route className="h-4 w-4 text-muted-foreground shrink-0" />
                      <span className="font-medium truncate" data-testid={`text-journey-name-${journey.id}`}>
                        {journey.name}
                      </span>
                      {journey.status && (
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${statusColors[journey.status] || ""}`} data-testid={`badge-journey-status-${journey.id}`}>
                          {journey.status}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground flex-wrap">
                      {journey.audienceSegmentId && (
                        <span data-testid={`text-journey-segment-${journey.id}`}>Segment: {journey.audienceSegmentId}</span>
                      )}
                      {journey.createdAt && (
                        <span data-testid={`text-journey-created-${journey.id}`}>
                          {new Date(journey.createdAt).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <Button
                      variant="ghost"
                      size="icon"
                      data-testid={`button-delete-journey-${journey.id}`}
                      onClick={() => deleteMutation.mutate(journey.id)}
                      disabled={deleteMutation.isPending}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {selectedJourney && (
        <JourneyDetailPanel
          journey={selectedJourney}
          onClose={() => setSelectedJourney(null)}
        />
      )}
    </div>
  );
}
