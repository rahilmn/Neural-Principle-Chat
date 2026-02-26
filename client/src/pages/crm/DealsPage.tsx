import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { Deal, Company, Pipeline, Activity } from "@shared/schema";
import { DEAL_STAGES, BRANDS } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormField, FormItem, FormControl } from "@/components/ui/form";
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
import { useRoute, useLocation } from "wouter";
import {
  Handshake,
  Plus,
  DollarSign,
  Building2,
  Search,
  ArrowLeft,
  LayoutGrid,
  List,
  Phone,
  Mail,
  Video,
  StickyNote,
  CheckSquare,
} from "lucide-react";

const STAGE_COLORS: Record<string, string> = {
  discovery: "bg-blue-500/15 text-blue-700 dark:text-blue-300",
  proposal_requested: "bg-yellow-500/15 text-yellow-700 dark:text-yellow-300",
  proposal_shared: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  revision: "bg-orange-500/15 text-orange-700 dark:text-orange-300",
  it_due_diligence: "bg-purple-500/15 text-purple-700 dark:text-purple-300",
  negotiation: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300",
  won: "bg-green-500/15 text-green-700 dark:text-green-300",
  lost: "bg-red-500/15 text-red-700 dark:text-red-300",
  cold: "bg-slate-500/15 text-slate-700 dark:text-slate-300",
};

const STAGE_BAR_COLORS: Record<string, string> = {
  discovery: "bg-blue-500",
  proposal_requested: "bg-yellow-500",
  proposal_shared: "bg-amber-500",
  revision: "bg-orange-500",
  it_due_diligence: "bg-purple-500",
  negotiation: "bg-indigo-500",
  won: "bg-green-500",
  lost: "bg-red-500",
  cold: "bg-slate-500",
};

function formatStage(stage: string) {
  return stage.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatCurrency(value: string | null | undefined) {
  if (!value) return "$0";
  const num = parseFloat(value);
  if (isNaN(num)) return value;
  return "$" + num.toLocaleString();
}

const ACTIVITY_ICONS: Record<string, typeof Phone> = {
  call: Phone,
  email: Mail,
  meeting: Video,
  note: StickyNote,
  task: CheckSquare,
};

const dealFormSchema = z.object({
  title: z.string().min(1),
  stage: z.string().default("discovery"),
  value: z.string().optional(),
  brand: z.string().optional(),
  companyId: z.coerce.number().optional(),
  probability: z.coerce.number().min(0).max(100).optional(),
  pipelineId: z.coerce.number().optional(),
});

type DealFormValues = z.infer<typeof dealFormSchema>;

function CreateDealDialog({ onCreated }: { onCreated: () => void }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);

  const form = useForm<DealFormValues>({
    resolver: zodResolver(dealFormSchema),
    defaultValues: {
      title: "",
      stage: "discovery",
      value: "",
      brand: "",
      companyId: undefined,
      probability: undefined,
      pipelineId: undefined,
    },
  });

  const { data: companies = [] } = useQuery<Company[]>({
    queryKey: ["/api/companies"],
  });

  const { data: pipelines = [] } = useQuery<Pipeline[]>({
    queryKey: ["/api/pipelines"],
  });

  const mutation = useMutation({
    mutationFn: async (values: DealFormValues) => {
      const body: Record<string, unknown> = { title: values.title, stage: values.stage };
      if (values.value) body.value = values.value;
      if (values.brand) body.brand = values.brand;
      if (values.companyId) body.companyId = values.companyId;
      if (values.pipelineId) body.pipelineId = values.pipelineId;
      if (values.probability !== undefined && values.probability !== null) body.probability = values.probability;
      await apiRequest("POST", "/api/deals", body);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/deals"] });
      toast({ title: "Deal created" });
      setOpen(false);
      form.reset();
      onCreated();
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) form.reset(); }}>
      <DialogTrigger asChild>
        <Button data-testid="button-create-deal">
          <Plus className="h-4 w-4 mr-1" />
          Add Deal
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Deal</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit((values) => mutation.mutate(values))} className="space-y-3">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input placeholder="Deal title *" {...field} data-testid="input-deal-title" />
                  </FormControl>
                </FormItem>
              )}
            />
            <div className="flex gap-2 flex-wrap">
              <FormField
                control={form.control}
                name="stage"
                render={({ field }) => (
                  <FormItem className="flex-1">
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger data-testid="select-deal-stage">
                          <SelectValue placeholder="Stage" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {DEAL_STAGES.map((s) => (
                          <SelectItem key={s} value={s}>{formatStage(s)}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="brand"
                render={({ field }) => (
                  <FormItem className="flex-1">
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger data-testid="select-deal-brand">
                          <SelectValue placeholder="Brand" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {BRANDS.map((b) => (
                          <SelectItem key={b} value={b}>{b}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />
            </div>
            <div className="flex gap-2 flex-wrap">
              <FormField
                control={form.control}
                name="value"
                render={({ field }) => (
                  <FormItem className="flex-1">
                    <FormControl>
                      <Input placeholder="Value" {...field} data-testid="input-deal-value" />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="probability"
                render={({ field }) => (
                  <FormItem className="flex-1">
                    <FormControl>
                      <Input
                        placeholder="Probability %"
                        type="number"
                        min="0"
                        max="100"
                        {...field}
                        value={field.value ?? ""}
                        onChange={(e) => field.onChange(e.target.value === "" ? undefined : Number(e.target.value))}
                        data-testid="input-deal-probability"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>
            <div className="flex gap-2 flex-wrap">
              <FormField
                control={form.control}
                name="companyId"
                render={({ field }) => (
                  <FormItem className="flex-1">
                    <Select value={field.value ? String(field.value) : ""} onValueChange={(v) => field.onChange(v ? Number(v) : undefined)}>
                      <FormControl>
                        <SelectTrigger data-testid="select-deal-company">
                          <SelectValue placeholder="Company (optional)" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {companies.map((c) => (
                          <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="pipelineId"
                render={({ field }) => (
                  <FormItem className="flex-1">
                    <Select value={field.value ? String(field.value) : ""} onValueChange={(v) => field.onChange(v ? Number(v) : undefined)}>
                      <FormControl>
                        <SelectTrigger data-testid="select-deal-pipeline">
                          <SelectValue placeholder="Pipeline (optional)" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {pipelines.map((p) => (
                          <SelectItem key={p.id} value={String(p.id)}>{p.pipelineName}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />
            </div>
            <Button
              type="submit"
              className="w-full"
              disabled={mutation.isPending}
              data-testid="button-submit-deal"
            >
              {mutation.isPending ? "Creating..." : "Create Deal"}
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

function DealDetailView({ dealId }: { dealId: number }) {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [editing, setEditing] = useState(false);

  const { data: deals = [] } = useQuery<Deal[]>({ queryKey: ["/api/deals"] });
  const { data: companies = [] } = useQuery<Company[]>({ queryKey: ["/api/companies"] });
  const { data: activities = [] } = useQuery<Activity[]>({ queryKey: ["/api/activities"] });

  const deal = deals.find((d) => d.id === dealId);
  const company = deal?.companyId ? companies.find((c) => c.id === deal.companyId) : null;
  const dealActivities = activities.filter(
    (a) => a.dealId === dealId || (deal?.companyId && a.accountId === deal.companyId)
  );

  const editForm = useForm({
    defaultValues: {
      title: deal?.title || "",
      stage: deal?.stage || "discovery",
      value: deal?.value || "",
      probability: deal?.probability ?? undefined,
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (values: Record<string, unknown>) => {
      await apiRequest("PATCH", `/api/deals/${dealId}`, values);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/deals"] });
      toast({ title: "Deal updated" });
      setEditing(false);
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  if (!deal) {
    return (
      <div className="p-4">
        <Button variant="ghost" onClick={() => navigate("/crm/deals")} data-testid="button-back-deals">
          <ArrowLeft className="h-4 w-4 mr-1" /> Back
        </Button>
        <p className="text-muted-foreground mt-4" data-testid="text-deal-not-found">Deal not found</p>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-4 h-full overflow-auto">
      <div className="flex items-center gap-2 flex-wrap">
        <Button variant="ghost" onClick={() => navigate("/crm/deals")} data-testid="button-back-deals">
          <ArrowLeft className="h-4 w-4 mr-1" /> Back
        </Button>
        <h1 className="text-lg font-semibold flex-1" data-testid="text-deal-detail-title">{deal.title}</h1>
        <Badge className={`no-default-hover-elevate no-default-active-elevate ${STAGE_COLORS[deal.stage] || ""}`}>
          {formatStage(deal.stage)}
        </Badge>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <CardTitle className="text-sm font-medium">Properties</CardTitle>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                if (editing) {
                  editForm.handleSubmit((values) => {
                    const body: Record<string, unknown> = {};
                    if (values.title) body.title = values.title;
                    if (values.stage) body.stage = values.stage;
                    if (values.value !== undefined) body.value = values.value;
                    if (values.probability !== undefined) body.probability = values.probability;
                    updateMutation.mutate(body);
                  })();
                } else {
                  editForm.reset({
                    title: deal.title,
                    stage: deal.stage,
                    value: deal.value || "",
                    probability: deal.probability ?? undefined,
                  });
                  setEditing(true);
                }
              }}
              data-testid="button-edit-deal"
            >
              {editing ? "Save" : "Edit"}
            </Button>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {editing ? (
              <div className="space-y-2">
                <Input
                  {...editForm.register("title")}
                  placeholder="Title"
                  data-testid="input-edit-deal-title"
                />
                <Select
                  value={editForm.watch("stage")}
                  onValueChange={(v) => editForm.setValue("stage", v)}
                >
                  <SelectTrigger data-testid="select-edit-deal-stage">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {DEAL_STAGES.map((s) => (
                      <SelectItem key={s} value={s}>{formatStage(s)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Input
                  {...editForm.register("value")}
                  placeholder="Value"
                  data-testid="input-edit-deal-value"
                />
                <Input
                  type="number"
                  {...editForm.register("probability", { valueAsNumber: true })}
                  placeholder="Probability %"
                  data-testid="input-edit-deal-probability"
                />
              </div>
            ) : (
              <div className="space-y-1.5">
                <div className="flex justify-between gap-2"><span className="text-muted-foreground">Title</span><span data-testid="text-prop-title">{deal.title}</span></div>
                <div className="flex justify-between gap-2"><span className="text-muted-foreground">Stage</span><span data-testid="text-prop-stage">{formatStage(deal.stage)}</span></div>
                <div className="flex justify-between gap-2"><span className="text-muted-foreground">Value</span><span data-testid="text-prop-value">{formatCurrency(deal.value)} {deal.currency}</span></div>
                <div className="flex justify-between gap-2"><span className="text-muted-foreground">Probability</span><span data-testid="text-prop-probability">{deal.probability ?? "—"}%</span></div>
                {deal.brand && <div className="flex justify-between gap-2"><span className="text-muted-foreground">Brand</span><span data-testid="text-prop-brand">{deal.brand}</span></div>}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Company</CardTitle>
          </CardHeader>
          <CardContent className="text-sm">
            {company ? (
              <div className="space-y-1">
                <p className="font-medium" data-testid="text-linked-company">{company.name}</p>
                {company.industry && <p className="text-muted-foreground">{company.industry}</p>}
                {company.domain && <p className="text-muted-foreground">{company.domain}</p>}
              </div>
            ) : (
              <p className="text-muted-foreground" data-testid="text-no-company">No company linked</p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">Activity Timeline</CardTitle>
        </CardHeader>
        <CardContent>
          {dealActivities.length === 0 ? (
            <p className="text-sm text-muted-foreground" data-testid="text-no-activities">No activities yet</p>
          ) : (
            <div className="space-y-2">
              {dealActivities.map((act) => {
                const IconComp = ACTIVITY_ICONS[act.activityType] || StickyNote;
                return (
                  <div key={act.id} className="flex items-start gap-3 p-2 rounded-md" data-testid={`activity-item-${act.id}`}>
                    <div className="mt-0.5">
                      <IconComp className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">{act.subject || act.activityType}</p>
                      {act.notes && <p className="text-xs text-muted-foreground truncate">{act.notes}</p>}
                    </div>
                    <span className="text-xs text-muted-foreground flex-shrink-0">
                      {new Date(act.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function KanbanBoard({
  deals,
  companyMap,
  onNavigate,
}: {
  deals: Deal[];
  companyMap: Map<number, string>;
  onNavigate: (id: number) => void;
}) {
  const { toast } = useToast();

  const stageMutation = useMutation({
    mutationFn: async ({ id, stage }: { id: number; stage: string }) => {
      await apiRequest("PATCH", `/api/deals/${id}`, { stage });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/deals"] });
    },
    onError: (err: Error) => {
      toast({ title: "Error moving deal", description: err.message, variant: "destructive" });
    },
  });

  const handleDragStart = (e: React.DragEvent, dealId: number) => {
    e.dataTransfer.setData("dealId", String(dealId));
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };

  const handleDrop = (e: React.DragEvent, stage: string) => {
    e.preventDefault();
    const dealId = parseInt(e.dataTransfer.getData("dealId"), 10);
    if (!isNaN(dealId)) {
      const deal = deals.find((d) => d.id === dealId);
      if (deal && deal.stage !== stage) {
        stageMutation.mutate({ id: dealId, stage });
      }
    }
  };

  return (
    <div className="flex gap-3 overflow-x-auto pb-4 min-h-[400px]">
      {DEAL_STAGES.map((stage) => {
        const stageDeals = deals.filter((d) => d.stage === stage);
        const totalValue = stageDeals.reduce((sum, d) => sum + (parseFloat(d.value || "0") || 0), 0);

        return (
          <div
            key={stage}
            className="flex-shrink-0 w-64 flex flex-col"
            onDragOver={handleDragOver}
            onDrop={(e) => handleDrop(e, stage)}
            data-testid={`kanban-column-${stage}`}
          >
            <div className="mb-2 p-2 rounded-md border">
              <div className="flex items-center gap-1.5 flex-wrap">
                <div className={`w-2 h-2 rounded-full ${STAGE_BAR_COLORS[stage] || "bg-gray-400"}`} />
                <span className="text-xs font-semibold flex-1">{formatStage(stage)}</span>
                <Badge variant="outline" className="text-[10px]" data-testid={`badge-count-${stage}`}>
                  {stageDeals.length}
                </Badge>
              </div>
              <p className="text-[10px] text-muted-foreground mt-0.5" data-testid={`text-stage-value-${stage}`}>
                {formatCurrency(String(totalValue))}
              </p>
            </div>

            <div className="flex-1 space-y-2 min-h-[100px] p-1 rounded-md border border-dashed border-transparent hover:border-muted-foreground/20 transition-colors">
              {stageDeals.map((deal) => (
                <Card
                  key={deal.id}
                  draggable={true}
                  onDragStart={(e) => handleDragStart(e, deal.id)}
                  className="cursor-grab active:cursor-grabbing hover-elevate"
                  onClick={() => onNavigate(deal.id)}
                  data-testid={`kanban-card-${deal.id}`}
                >
                  <CardContent className="p-2.5">
                    <p className="text-xs font-medium truncate" data-testid={`text-kanban-title-${deal.id}`}>{deal.title}</p>
                    {deal.value && (
                      <p className="text-[10px] text-muted-foreground mt-0.5 flex items-center gap-1">
                        <DollarSign className="h-3 w-3" />
                        {formatCurrency(deal.value)}
                      </p>
                    )}
                    {deal.companyId && companyMap.has(deal.companyId) && (
                      <p className="text-[10px] text-muted-foreground mt-0.5 flex items-center gap-1">
                        <Building2 className="h-3 w-3" />
                        {companyMap.get(deal.companyId)}
                      </p>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function DealsListView({
  deals,
  companyMap,
  onNavigate,
}: {
  deals: Deal[];
  companyMap: Map<number, string>;
  onNavigate: (id: number) => void;
}) {
  return (
    <div className="grid gap-3">
      {deals.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            <Handshake className="h-8 w-8 mx-auto mb-2 opacity-40" />
            <p data-testid="text-empty-state">No deals found</p>
          </CardContent>
        </Card>
      ) : (
        deals.map((deal) => (
          <Card
            key={deal.id}
            className="hover-elevate cursor-pointer"
            onClick={() => onNavigate(deal.id)}
            data-testid={`card-deal-${deal.id}`}
          >
            <CardContent className="p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-sm truncate" data-testid={`text-deal-title-${deal.id}`}>{deal.title}</p>
                  <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground flex-wrap">
                    {deal.value && (
                      <span className="flex items-center gap-1">
                        <DollarSign className="h-3 w-3" />
                        {formatCurrency(deal.value)} {deal.currency}
                      </span>
                    )}
                    {deal.companyId && companyMap.has(deal.companyId) && (
                      <span className="flex items-center gap-1">
                        <Building2 className="h-3 w-3" />
                        {companyMap.get(deal.companyId)}
                      </span>
                    )}
                    {deal.probability !== null && deal.probability !== undefined && (
                      <span>{deal.probability}% prob</span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <Badge className={`text-[10px] no-default-hover-elevate no-default-active-elevate ${STAGE_COLORS[deal.stage] || ""}`}>
                    {formatStage(deal.stage)}
                  </Badge>
                  {deal.brand && <Badge variant="outline" className="text-[10px]">{deal.brand}</Badge>}
                </div>
              </div>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}

export default function DealsPage() {
  const [match, params] = useRoute("/crm/deals/:id");
  const [, navigate] = useLocation();
  const [search, setSearch] = useState("");
  const [selectedPipeline, setSelectedPipeline] = useState<string>("");

  if (match && params?.id) {
    return <DealDetailView dealId={Number(params.id)} />;
  }

  return <DealsListPage search={search} setSearch={setSearch} selectedPipeline={selectedPipeline} setSelectedPipeline={setSelectedPipeline} />;
}

function DealsListPage({
  search,
  setSearch,
  selectedPipeline,
  setSelectedPipeline,
}: {
  search: string;
  setSearch: (s: string) => void;
  selectedPipeline: string;
  setSelectedPipeline: (s: string) => void;
}) {
  const [, navigate] = useLocation();

  const { data: deals = [], isLoading } = useQuery<Deal[]>({
    queryKey: ["/api/deals"],
  });
  const { data: companies = [] } = useQuery<Company[]>({
    queryKey: ["/api/companies"],
  });
  const { data: pipelines = [] } = useQuery<Pipeline[]>({
    queryKey: ["/api/pipelines"],
  });

  const companyMap = new Map(companies.map((c) => [c.id, c.name]));

  const filtered = deals.filter((d) => {
    const matchesSearch =
      !search ||
      d.title.toLowerCase().includes(search.toLowerCase()) ||
      d.brand?.toLowerCase().includes(search.toLowerCase()) ||
      d.stage.toLowerCase().includes(search.toLowerCase());
    const matchesPipeline = !selectedPipeline || selectedPipeline === "all" || d.pipelineId === Number(selectedPipeline);
    return matchesSearch && matchesPipeline;
  });

  const totalPipelineValue = deals
    .filter((d) => d.stage !== "won" && d.stage !== "lost")
    .reduce((sum, d) => sum + (parseFloat(d.value || "0") || 0), 0);

  const weightedForecast = deals
    .filter((d) => d.stage !== "won" && d.stage !== "lost")
    .reduce((sum, d) => {
      const val = parseFloat(d.value || "0") || 0;
      const prob = d.probability ?? 50;
      return sum + (val * prob) / 100;
    }, 0);

  const handleNavigate = (id: number) => navigate(`/crm/deals/${id}`);

  return (
    <div className="p-4 space-y-4 h-full overflow-auto">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h1 className="text-lg font-semibold" data-testid="text-page-title">Deals</h1>
          <p className="text-sm text-muted-foreground" data-testid="text-deal-count">{deals.length} total</p>
        </div>
        <CreateDealDialog onCreated={() => {}} />
      </div>

      <div className="flex gap-3 flex-wrap">
        <Card className="flex-1 min-w-[140px]">
          <CardContent className="p-3">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Pipeline Value</p>
            <p className="text-lg font-semibold" data-testid="text-pipeline-value">{formatCurrency(String(totalPipelineValue))}</p>
          </CardContent>
        </Card>
        <Card className="flex-1 min-w-[140px]">
          <CardContent className="p-3">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Weighted Forecast</p>
            <p className="text-lg font-semibold" data-testid="text-weighted-forecast">{formatCurrency(String(Math.round(weightedForecast)))}</p>
          </CardContent>
        </Card>
      </div>

      <div className="flex gap-2 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search deals..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
            data-testid="input-search-deals"
          />
        </div>
        {pipelines.length > 0 && (
          <Select value={selectedPipeline} onValueChange={setSelectedPipeline}>
            <SelectTrigger className="w-[180px]" data-testid="select-pipeline-filter">
              <SelectValue placeholder="All Pipelines" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Pipelines</SelectItem>
              {pipelines.map((p) => (
                <SelectItem key={p.id} value={String(p.id)}>{p.pipelineName}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      {isLoading ? (
        <div className="text-sm text-muted-foreground">Loading...</div>
      ) : (
        <Tabs defaultValue="board">
          <TabsList>
            <TabsTrigger value="board" data-testid="tab-board">
              <LayoutGrid className="h-4 w-4 mr-1" />
              Board
            </TabsTrigger>
            <TabsTrigger value="list" data-testid="tab-list">
              <List className="h-4 w-4 mr-1" />
              List
            </TabsTrigger>
          </TabsList>
          <TabsContent value="board" className="mt-3">
            <KanbanBoard deals={filtered} companyMap={companyMap} onNavigate={handleNavigate} />
          </TabsContent>
          <TabsContent value="list" className="mt-3">
            <DealsListView deals={filtered} companyMap={companyMap} onNavigate={handleNavigate} />
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
