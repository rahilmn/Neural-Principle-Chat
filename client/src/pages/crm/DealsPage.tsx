import { useState, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { Deal, Company, Pipeline, Activity, Contact, DealStageHistory } from "@shared/schema";
import { DEAL_STAGES, BRANDS } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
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
  Download,
  Upload,
  Trash2,
  Edit,
  UserPlus,
  Clock,
  User,
  CalendarDays,
  Pin,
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

const ACTIVITY_TYPES = ["call", "email", "meeting", "task", "note"] as const;

function convertToCSV(data: Record<string, unknown>[]) {
  if (data.length === 0) return "";
  const headers = Object.keys(data[0]);
  const rows = data.map((row) =>
    headers
      .map((h) => {
        const val = row[h];
        const str = val === null || val === undefined ? "" : String(val);
        return `"${str.replace(/"/g, '""')}"`;
      })
      .join(",")
  );
  return [headers.join(","), ...rows].join("\n");
}

function parseCSV(text: string): Record<string, string>[] {
  const lines = text.split("\n").filter((l) => l.trim());
  if (lines.length < 2) return [];
  const headers = lines[0].split(",").map((h) => h.trim().replace(/^"|"$/g, ""));
  return lines.slice(1).map((line) => {
    const values: string[] = [];
    let current = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === "," && !inQuotes) {
        values.push(current.trim());
        current = "";
      } else {
        current += ch;
      }
    }
    values.push(current.trim());
    const row: Record<string, string> = {};
    headers.forEach((h, i) => {
      row[h] = values[i] || "";
    });
    return row;
  });
}

const dealFormSchema = z.object({
  title: z.string().min(1),
  stage: z.string().default("discovery"),
  value: z.string().optional(),
  brand: z.string().optional(),
  companyId: z.coerce.number().optional(),
  probability: z.coerce.number().min(0).max(100).optional(),
  pipelineId: z.coerce.number().optional(),
  expectedCloseDate: z.string().optional(),
  actualCloseDate: z.string().optional(),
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
      expectedCloseDate: "",
      actualCloseDate: "",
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
      if (values.expectedCloseDate) body.expectedCloseDate = new Date(values.expectedCloseDate).toISOString();
      if (values.actualCloseDate) body.actualCloseDate = new Date(values.actualCloseDate).toISOString();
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
            <div className="flex gap-2 flex-wrap">
              <FormField
                control={form.control}
                name="expectedCloseDate"
                render={({ field }) => (
                  <FormItem className="flex-1">
                    <FormControl>
                      <Input type="date" placeholder="Expected Close" {...field} data-testid="input-deal-expected-close" />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="actualCloseDate"
                render={({ field }) => (
                  <FormItem className="flex-1">
                    <FormControl>
                      <Input type="date" placeholder="Actual Close" {...field} data-testid="input-deal-actual-close" />
                    </FormControl>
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

function ActivityLogger({ dealId }: { dealId: number }) {
  const { toast } = useToast();
  const [activeType, setActiveType] = useState<string | null>(null);
  const [subject, setSubject] = useState("");
  const [notes, setNotes] = useState("");

  const mutation = useMutation({
    mutationFn: async (type: string) => {
      await apiRequest("POST", "/api/activities", {
        activityType: type,
        dealId,
        subject: subject || type,
        notes: notes || undefined,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/activities"] });
      toast({ title: "Activity logged" });
      setActiveType(null);
      setSubject("");
      setNotes("");
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  return (
    <div className="space-y-2">
      <div className="flex gap-1.5 flex-wrap">
        {ACTIVITY_TYPES.map((type) => {
          const Icon = ACTIVITY_ICONS[type] || StickyNote;
          return (
            <Button
              key={type}
              variant={activeType === type ? "default" : "outline"}
              size="sm"
              onClick={() => setActiveType(activeType === type ? null : type)}
              data-testid={`button-activity-${type}`}
            >
              <Icon className="h-3.5 w-3.5 mr-1" />
              {type.charAt(0).toUpperCase() + type.slice(1)}
            </Button>
          );
        })}
      </div>
      {activeType && (
        <div className="space-y-2 p-3 border rounded-md">
          <Input
            placeholder="Subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            data-testid="input-activity-subject"
          />
          <Textarea
            placeholder="Notes (optional)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="resize-none text-sm"
            data-testid="input-activity-notes"
          />
          <div className="flex gap-2 flex-wrap">
            <Button
              size="sm"
              onClick={() => mutation.mutate(activeType)}
              disabled={mutation.isPending}
              data-testid="button-log-activity"
            >
              {mutation.isPending ? "Logging..." : `Log ${activeType}`}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => { setActiveType(null); setSubject(""); setNotes(""); }}
              data-testid="button-cancel-activity"
            >
              Cancel
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function StageHistoryTimeline({ dealId }: { dealId: number }) {
  const { data: history = [] } = useQuery<DealStageHistory[]>({
    queryKey: ["/api/deals", dealId, "stage-history"],
  });

  if (history.length === 0) {
    return <p className="text-sm text-muted-foreground" data-testid="text-no-stage-history">No stage history recorded</p>;
  }

  return (
    <div className="space-y-0" data-testid="stage-history-timeline">
      {history.map((entry, idx) => {
        const nextEntry = history[idx + 1];
        const changedDate = new Date(entry.changedAt);
        let duration = "";
        if (nextEntry) {
          const nextDate = new Date(nextEntry.changedAt);
          const diffMs = nextDate.getTime() - changedDate.getTime();
          const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
          const diffHours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
          duration = diffDays > 0 ? `${diffDays}d ${diffHours}h` : `${diffHours}h`;
        }

        return (
          <div key={entry.id} className="flex gap-3 items-start" data-testid={`stage-history-${entry.id}`}>
            <div className="flex flex-col items-center">
              <div className={`w-3 h-3 rounded-full mt-1 ${STAGE_BAR_COLORS[entry.toStage] || "bg-gray-400"}`} />
              {idx < history.length - 1 && <div className="w-0.5 h-8 bg-muted-foreground/20" />}
            </div>
            <div className="flex-1 pb-3">
              <div className="flex items-center gap-2 flex-wrap">
                {entry.fromStage && (
                  <span className="text-xs text-muted-foreground">{formatStage(entry.fromStage)}</span>
                )}
                {entry.fromStage && <span className="text-xs text-muted-foreground">&rarr;</span>}
                <Badge className={`text-[10px] no-default-hover-elevate no-default-active-elevate ${STAGE_COLORS[entry.toStage] || ""}`}>
                  {formatStage(entry.toStage)}
                </Badge>
              </div>
              <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                <span className="text-[10px] text-muted-foreground">{changedDate.toLocaleDateString()}</span>
                {duration && <span className="text-[10px] text-muted-foreground">({duration} in stage)</span>}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function DealDetailView({ dealId }: { dealId: number }) {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [editing, setEditing] = useState(false);
  const [addContactOpen, setAddContactOpen] = useState(false);
  const [addCompanyOpen, setAddCompanyOpen] = useState(false);
  const [selectedContactId, setSelectedContactId] = useState<string>("");
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>("");

  const { data: deals = [] } = useQuery<Deal[]>({ queryKey: ["/api/deals"] });
  const { data: companies = [] } = useQuery<Company[]>({ queryKey: ["/api/companies"] });
  const { data: allContacts = [] } = useQuery<Contact[]>({ queryKey: ["/api/contacts"] });
  const { data: activities = [] } = useQuery<Activity[]>({ queryKey: ["/api/activities"] });
  const { data: users = [] } = useQuery<{ id: string; username: string }[]>({ queryKey: ["/api/users"] });

  const deal = deals.find((d) => d.id === dealId);
  const company = deal?.companyId ? companies.find((c) => c.id === deal.companyId) : null;
  const associatedContacts = deal?.companyId
    ? allContacts.filter((c) => c.companyId === deal.companyId)
    : [];
  const dealActivities = activities
    .filter((a) => a.dealId === dealId || (deal?.companyId && a.accountId === deal.companyId))
    .sort((a, b) => {
      if (a.isPinned && !b.isPinned) return -1;
      if (!a.isPinned && b.isPinned) return 1;
      return 0;
    });

  const editForm = useForm({
    defaultValues: {
      title: deal?.title || "",
      stage: deal?.stage || "discovery",
      value: deal?.value || "",
      probability: deal?.probability ?? undefined,
      expectedCloseDate: deal?.expectedCloseDate ? new Date(deal.expectedCloseDate).toISOString().split("T")[0] : "",
      actualCloseDate: deal?.actualCloseDate ? new Date(deal.actualCloseDate).toISOString().split("T")[0] : "",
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

  const associateContactMutation = useMutation({
    mutationFn: async (contactId: number) => {
      await apiRequest("POST", `/api/deals/${dealId}/associate-contact`, { contactId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/deals"] });
      queryClient.invalidateQueries({ queryKey: ["/api/contacts"] });
      toast({ title: "Contact associated" });
      setAddContactOpen(false);
      setSelectedContactId("");
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  const associateCompanyMutation = useMutation({
    mutationFn: async (companyId: number) => {
      await apiRequest("POST", `/api/deals/${dealId}/associate-company`, { companyId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/deals"] });
      toast({ title: "Company associated" });
      setAddCompanyOpen(false);
      setSelectedCompanyId("");
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  const assignOwnerMutation = useMutation({
    mutationFn: async (ownerId: number) => {
      await apiRequest("POST", `/api/deals/${dealId}/assign-owner`, { ownerId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/deals"] });
      toast({ title: "Owner assigned" });
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  const pinActivityMutation = useMutation({
    mutationFn: async (activityId: number) => {
      await apiRequest("PATCH", `/api/activities/${activityId}/pin`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/activities"] });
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
                    if (values.expectedCloseDate) body.expectedCloseDate = new Date(values.expectedCloseDate).toISOString();
                    else body.expectedCloseDate = null;
                    if (values.actualCloseDate) body.actualCloseDate = new Date(values.actualCloseDate).toISOString();
                    else body.actualCloseDate = null;
                    updateMutation.mutate(body);
                  })();
                } else {
                  editForm.reset({
                    title: deal.title,
                    stage: deal.stage,
                    value: deal.value || "",
                    probability: deal.probability ?? undefined,
                    expectedCloseDate: deal.expectedCloseDate ? new Date(deal.expectedCloseDate).toISOString().split("T")[0] : "",
                    actualCloseDate: deal.actualCloseDate ? new Date(deal.actualCloseDate).toISOString().split("T")[0] : "",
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
                <div className="flex gap-2 flex-wrap">
                  <div className="flex-1">
                    <label className="text-xs text-muted-foreground">Expected Close</label>
                    <Input
                      type="date"
                      {...editForm.register("expectedCloseDate")}
                      data-testid="input-edit-expected-close"
                    />
                  </div>
                  <div className="flex-1">
                    <label className="text-xs text-muted-foreground">Actual Close</label>
                    <Input
                      type="date"
                      {...editForm.register("actualCloseDate")}
                      data-testid="input-edit-actual-close"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-1.5">
                <div className="flex justify-between gap-2"><span className="text-muted-foreground">Title</span><span data-testid="text-prop-title">{deal.title}</span></div>
                <div className="flex justify-between gap-2"><span className="text-muted-foreground">Stage</span><span data-testid="text-prop-stage">{formatStage(deal.stage)}</span></div>
                <div className="flex justify-between gap-2"><span className="text-muted-foreground">Value</span><span data-testid="text-prop-value">{formatCurrency(deal.value)} {deal.currency}</span></div>
                <div className="flex justify-between gap-2"><span className="text-muted-foreground">Probability</span><span data-testid="text-prop-probability">{deal.probability ?? "—"}%</span></div>
                {deal.brand && <div className="flex justify-between gap-2"><span className="text-muted-foreground">Brand</span><span data-testid="text-prop-brand">{deal.brand}</span></div>}
                <div className="flex justify-between gap-2">
                  <span className="text-muted-foreground">Expected Close</span>
                  <span data-testid="text-prop-expected-close">
                    {deal.expectedCloseDate ? new Date(deal.expectedCloseDate).toLocaleDateString() : "—"}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-muted-foreground">Actual Close</span>
                  <span data-testid="text-prop-actual-close">
                    {deal.actualCloseDate ? new Date(deal.actualCloseDate).toLocaleDateString() : "—"}
                  </span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
              <CardTitle className="text-sm font-medium">Deal Owner</CardTitle>
            </CardHeader>
            <CardContent className="text-sm">
              <div className="flex items-center gap-2 flex-wrap">
                <User className="h-4 w-4 text-muted-foreground" />
                <Select
                  value={deal.ownerId ? String(deal.ownerId) : ""}
                  onValueChange={(v) => {
                    if (v) assignOwnerMutation.mutate(Number(v));
                  }}
                >
                  <SelectTrigger className="flex-1" data-testid="select-deal-owner">
                    <SelectValue placeholder="Assign owner..." />
                  </SelectTrigger>
                  <SelectContent>
                    {users.map((u) => (
                      <SelectItem key={u.id} value={String(u.id)} data-testid={`option-owner-${u.id}`}>
                        {u.username}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
              <CardTitle className="text-sm font-medium">Company</CardTitle>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setAddCompanyOpen(true)}
                data-testid="button-add-company"
              >
                <Plus className="h-3.5 w-3.5 mr-1" />
                Add Company
              </Button>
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
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
          <CardTitle className="text-sm font-medium">Associated Contacts</CardTitle>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setAddContactOpen(true)}
            data-testid="button-add-contact"
          >
            <UserPlus className="h-3.5 w-3.5 mr-1" />
            Add Contact
          </Button>
        </CardHeader>
        <CardContent>
          {associatedContacts.length === 0 ? (
            <p className="text-sm text-muted-foreground" data-testid="text-no-contacts">No associated contacts</p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {associatedContacts.map((contact) => (
                <div key={contact.id} className="p-2 border rounded-md" data-testid={`contact-card-${contact.id}`}>
                  <p className="text-sm font-medium">{contact.name}</p>
                  {contact.email && <p className="text-xs text-muted-foreground">{contact.email}</p>}
                  {contact.designation && <p className="text-xs text-muted-foreground">{contact.designation}</p>}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium flex items-center gap-1.5">
            <Clock className="h-4 w-4" />
            Stage History
          </CardTitle>
        </CardHeader>
        <CardContent>
          <StageHistoryTimeline dealId={dealId} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">Log Activity</CardTitle>
        </CardHeader>
        <CardContent>
          <ActivityLogger dealId={dealId} />
        </CardContent>
      </Card>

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
                  <div
                    key={act.id}
                    className={`flex items-start gap-3 p-2 rounded-md ${act.isPinned ? "border border-muted-foreground/20" : ""}`}
                    data-testid={`activity-item-${act.id}`}
                  >
                    <div className="mt-0.5">
                      <IconComp className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {act.isPinned && (
                          <Pin className="h-3 w-3 text-amber-500 flex-shrink-0" data-testid={`pin-indicator-${act.id}`} />
                        )}
                        <p className="text-sm font-medium">{act.subject || act.activityType}</p>
                      </div>
                      {act.notes && <p className="text-xs text-muted-foreground truncate">{act.notes}</p>}
                    </div>
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => pinActivityMutation.mutate(act.id)}
                        disabled={pinActivityMutation.isPending}
                        className={`toggle-elevate ${act.isPinned ? "toggle-elevated" : ""}`}
                        data-testid={`button-pin-activity-${act.id}`}
                      >
                        <Pin className="h-3.5 w-3.5" />
                      </Button>
                      <span className="text-xs text-muted-foreground">
                        {new Date(act.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={addContactOpen} onOpenChange={setAddContactOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Associate Contact</DialogTitle>
          </DialogHeader>
          <Select value={selectedContactId} onValueChange={setSelectedContactId}>
            <SelectTrigger data-testid="select-associate-contact">
              <SelectValue placeholder="Select a contact..." />
            </SelectTrigger>
            <SelectContent>
              {allContacts.map((c) => (
                <SelectItem key={c.id} value={String(c.id)}>{c.name} {c.email ? `(${c.email})` : ""}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            onClick={() => {
              if (selectedContactId) associateContactMutation.mutate(Number(selectedContactId));
            }}
            disabled={!selectedContactId || associateContactMutation.isPending}
            data-testid="button-confirm-associate-contact"
          >
            {associateContactMutation.isPending ? "Associating..." : "Associate"}
          </Button>
        </DialogContent>
      </Dialog>

      <Dialog open={addCompanyOpen} onOpenChange={setAddCompanyOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Associate Company</DialogTitle>
          </DialogHeader>
          <Select value={selectedCompanyId} onValueChange={setSelectedCompanyId}>
            <SelectTrigger data-testid="select-associate-company">
              <SelectValue placeholder="Select a company..." />
            </SelectTrigger>
            <SelectContent>
              {companies.map((c) => (
                <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            onClick={() => {
              if (selectedCompanyId) associateCompanyMutation.mutate(Number(selectedCompanyId));
            }}
            disabled={!selectedCompanyId || associateCompanyMutation.isPending}
            data-testid="button-confirm-associate-company"
          >
            {associateCompanyMutation.isPending ? "Associating..." : "Associate"}
          </Button>
        </DialogContent>
      </Dialog>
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
  selectedIds,
  onToggleSelect,
}: {
  deals: Deal[];
  companyMap: Map<number, string>;
  onNavigate: (id: number) => void;
  selectedIds: Set<number>;
  onToggleSelect: (id: number) => void;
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
            data-testid={`card-deal-${deal.id}`}
          >
            <CardContent className="p-3">
              <div className="flex items-start gap-3">
                <div className="flex items-center pt-0.5" onClick={(e) => e.stopPropagation()}>
                  <Checkbox
                    checked={selectedIds.has(deal.id)}
                    onCheckedChange={() => onToggleSelect(deal.id)}
                    data-testid={`checkbox-deal-${deal.id}`}
                  />
                </div>
                <div className="min-w-0 flex-1" onClick={() => onNavigate(deal.id)}>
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
                    {deal.expectedCloseDate && (
                      <span className="flex items-center gap-1">
                        <CalendarDays className="h-3 w-3" />
                        {new Date(deal.expectedCloseDate).toLocaleDateString()}
                      </span>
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

function BulkToolbar({
  selectedIds,
  onClear,
}: {
  selectedIds: Set<number>;
  onClear: () => void;
}) {
  const { toast } = useToast();
  const [bulkEditOpen, setBulkEditOpen] = useState(false);
  const [bulkOwnerOpen, setBulkOwnerOpen] = useState(false);
  const [bulkStage, setBulkStage] = useState("");
  const [bulkOwnerId, setBulkOwnerId] = useState("");

  const { data: users = [] } = useQuery<{ id: string; username: string }[]>({ queryKey: ["/api/users"] });

  const ids = Array.from(selectedIds);

  const bulkUpdateMutation = useMutation({
    mutationFn: async (updates: Record<string, unknown>) => {
      await apiRequest("PATCH", "/api/deals/bulk", { ids, updates });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/deals"] });
      toast({ title: `Updated ${ids.length} deals` });
      onClear();
      setBulkEditOpen(false);
      setBulkStage("");
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/deals/bulk-delete", { ids });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/deals"] });
      toast({ title: `Deleted ${ids.length} deals` });
      onClear();
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  if (selectedIds.size === 0) return null;

  return (
    <div className="flex items-center gap-2 p-2 border rounded-md flex-wrap" data-testid="bulk-toolbar">
      <span className="text-sm font-medium" data-testid="text-selected-count">{selectedIds.size} selected</span>

      <Dialog open={bulkEditOpen} onOpenChange={setBulkEditOpen}>
        <DialogTrigger asChild>
          <Button variant="outline" size="sm" data-testid="button-bulk-edit">
            <Edit className="h-3.5 w-3.5 mr-1" />
            Edit
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Bulk Edit {selectedIds.size} Deals</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <label className="text-sm text-muted-foreground">Change Stage</label>
              <Select value={bulkStage} onValueChange={setBulkStage}>
                <SelectTrigger data-testid="select-bulk-stage">
                  <SelectValue placeholder="Select stage..." />
                </SelectTrigger>
                <SelectContent>
                  {DEAL_STAGES.map((s) => (
                    <SelectItem key={s} value={s}>{formatStage(s)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button
              onClick={() => {
                if (bulkStage) bulkUpdateMutation.mutate({ stage: bulkStage });
              }}
              disabled={!bulkStage || bulkUpdateMutation.isPending}
              className="w-full"
              data-testid="button-confirm-bulk-edit"
            >
              {bulkUpdateMutation.isPending ? "Updating..." : "Apply Changes"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={bulkOwnerOpen} onOpenChange={setBulkOwnerOpen}>
        <DialogTrigger asChild>
          <Button variant="outline" size="sm" data-testid="button-bulk-assign">
            <UserPlus className="h-3.5 w-3.5 mr-1" />
            Assign Owner
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assign Owner to {selectedIds.size} Deals</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <Select value={bulkOwnerId} onValueChange={setBulkOwnerId}>
              <SelectTrigger data-testid="select-bulk-owner">
                <SelectValue placeholder="Select owner..." />
              </SelectTrigger>
              <SelectContent>
                {users.map((u) => (
                  <SelectItem key={u.id} value={String(u.id)}>{u.username}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              onClick={() => {
                if (bulkOwnerId) bulkUpdateMutation.mutate({ ownerId: Number(bulkOwnerId) });
                setBulkOwnerOpen(false);
              }}
              disabled={!bulkOwnerId || bulkUpdateMutation.isPending}
              className="w-full"
              data-testid="button-confirm-bulk-assign"
            >
              {bulkUpdateMutation.isPending ? "Assigning..." : "Assign"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Button
        variant="outline"
        size="sm"
        onClick={() => {
          if (confirm(`Delete ${selectedIds.size} deals?`)) {
            bulkDeleteMutation.mutate();
          }
        }}
        disabled={bulkDeleteMutation.isPending}
        data-testid="button-bulk-delete"
      >
        <Trash2 className="h-3.5 w-3.5 mr-1" />
        Delete
      </Button>

      <Button variant="ghost" size="sm" onClick={onClear} data-testid="button-clear-selection">
        Clear
      </Button>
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
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());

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

  const handleToggleSelect = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleExport = async () => {
    try {
      const res = await apiRequest("GET", "/api/deals/export");
      const data = await res.json();
      const csv = convertToCSV(data);
      const blob = new Blob([csv], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "deals.csv";
      a.click();
      URL.revokeObjectURL(url);
      toast({ title: `Exported ${data.length} deals` });
    } catch (err: any) {
      toast({ title: "Export failed", description: err.message, variant: "destructive" });
    }
  };

  const importMutation = useMutation({
    mutationFn: async (records: Record<string, string>[]) => {
      const res = await apiRequest("POST", "/api/deals/import", { records });
      return res.json();
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/deals"] });
      toast({ title: `Imported: ${data.created} created, ${data.skipped} skipped` });
    },
    onError: (err: Error) => {
      toast({ title: "Import failed", description: err.message, variant: "destructive" });
    },
  });

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      const records = parseCSV(text);
      if (records.length === 0) {
        toast({ title: "No records found in CSV", variant: "destructive" });
        return;
      }
      importMutation.mutate(records);
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <div className="p-4 space-y-4 h-full overflow-auto">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h1 className="text-lg font-semibold" data-testid="text-page-title">Deals</h1>
          <p className="text-sm text-muted-foreground" data-testid="text-deal-count">{deals.length} total</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Button variant="outline" size="sm" onClick={handleExport} data-testid="button-export-deals">
            <Download className="h-3.5 w-3.5 mr-1" />
            Export
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
            disabled={importMutation.isPending}
            data-testid="button-import-deals"
          >
            <Upload className="h-3.5 w-3.5 mr-1" />
            {importMutation.isPending ? "Importing..." : "Import"}
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            className="hidden"
            onChange={handleImport}
            data-testid="input-import-file"
          />
          <CreateDealDialog onCreated={() => {}} />
        </div>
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
          <TabsContent value="list" className="mt-3 space-y-3">
            <BulkToolbar selectedIds={selectedIds} onClear={() => setSelectedIds(new Set())} />
            <DealsListView
              deals={filtered}
              companyMap={companyMap}
              onNavigate={handleNavigate}
              selectedIds={selectedIds}
              onToggleSelect={handleToggleSelect}
            />
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
