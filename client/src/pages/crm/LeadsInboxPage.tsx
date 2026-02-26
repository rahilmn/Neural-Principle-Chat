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
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
  ArrowRightCircle,
  DollarSign,
  Building2,
  User,
  Tag,
  Globe,
} from "lucide-react";

type StatusFilter = "all" | "new" | "contacted" | "qualified" | "unqualified";

const STATUS_OPTIONS = ["new", "contacted", "qualified", "unqualified", "converted"] as const;

const statusColors: Record<string, string> = {
  new: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  contacted: "bg-cyan-100 text-cyan-800 dark:bg-cyan-900 dark:text-cyan-200",
  qualified: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  unqualified: "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200",
  converted: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
};

interface LeadFormData {
  title: string;
  personName: string;
  personEmail: string;
  personPhone: string;
  organizationName: string;
  source: string;
  sourceDetail: string;
  value: string;
  currency: string;
  expectedCloseDate: string;
  labels: string;
  notes: string;
  ownerId: string;
  status: string;
}

const emptyForm: LeadFormData = {
  title: "",
  personName: "",
  personEmail: "",
  personPhone: "",
  organizationName: "",
  source: "",
  sourceDetail: "",
  value: "",
  currency: "USD",
  expectedCloseDate: "",
  labels: "",
  notes: "",
  ownerId: "",
  status: "new",
};

function buildLeadBody(form: LeadFormData) {
  const body: Record<string, unknown> = { title: form.title };
  if (form.personName) body.personName = form.personName;
  if (form.personEmail) body.personEmail = form.personEmail;
  if (form.personPhone) body.personPhone = form.personPhone;
  if (form.organizationName) body.organizationName = form.organizationName;
  if (form.source) body.source = form.source;
  if (form.sourceDetail) body.sourceDetail = form.sourceDetail;
  if (form.value) body.value = parseFloat(form.value);
  if (form.currency) body.currency = form.currency;
  if (form.expectedCloseDate) body.expectedCloseDate = form.expectedCloseDate;
  if (form.labels) body.labels = form.labels.split(",").map((l) => l.trim()).filter(Boolean);
  if (form.notes) body.notes = form.notes;
  if (form.ownerId) body.ownerId = parseInt(form.ownerId);
  if (form.status) body.status = form.status;
  return body;
}

function LeadFormFields({ form, setForm }: { form: LeadFormData; setForm: (f: LeadFormData) => void }) {
  return (
    <div className="space-y-3">
      <div>
        <Label className="text-sm">Title *</Label>
        <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Lead title" data-testid="input-lead-title" />
      </div>
      <div className="flex gap-2 flex-wrap">
        <div className="flex-1 min-w-[140px]">
          <Label className="text-sm">Person Name</Label>
          <Input value={form.personName} onChange={(e) => setForm({ ...form, personName: e.target.value })} placeholder="Full name" data-testid="input-lead-person-name" />
        </div>
        <div className="flex-1 min-w-[140px]">
          <Label className="text-sm">Email</Label>
          <Input value={form.personEmail} onChange={(e) => setForm({ ...form, personEmail: e.target.value })} placeholder="Email" type="email" data-testid="input-lead-person-email" />
        </div>
      </div>
      <div className="flex gap-2 flex-wrap">
        <div className="flex-1 min-w-[140px]">
          <Label className="text-sm">Phone</Label>
          <Input value={form.personPhone} onChange={(e) => setForm({ ...form, personPhone: e.target.value })} placeholder="Phone" data-testid="input-lead-person-phone" />
        </div>
        <div className="flex-1 min-w-[140px]">
          <Label className="text-sm">Organization</Label>
          <Input value={form.organizationName} onChange={(e) => setForm({ ...form, organizationName: e.target.value })} placeholder="Organization" data-testid="input-lead-org-name" />
        </div>
      </div>
      <div className="flex gap-2 flex-wrap">
        <div className="flex-1 min-w-[140px]">
          <Label className="text-sm">Source</Label>
          <Select value={form.source} onValueChange={(v) => setForm({ ...form, source: v })}>
            <SelectTrigger data-testid="select-lead-source"><SelectValue placeholder="Select source" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="web">Web</SelectItem>
              <SelectItem value="referral">Referral</SelectItem>
              <SelectItem value="cold_call">Cold Call</SelectItem>
              <SelectItem value="advertisement">Advertisement</SelectItem>
              <SelectItem value="social_media">Social Media</SelectItem>
              <SelectItem value="trade_show">Trade Show</SelectItem>
              <SelectItem value="other">Other</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex-1 min-w-[140px]">
          <Label className="text-sm">Source Detail</Label>
          <Input value={form.sourceDetail} onChange={(e) => setForm({ ...form, sourceDetail: e.target.value })} placeholder="e.g. Google Ads" data-testid="input-lead-source-detail" />
        </div>
      </div>
      <div className="flex gap-2 flex-wrap">
        <div className="flex-1 min-w-[100px]">
          <Label className="text-sm">Value</Label>
          <Input value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} placeholder="0" type="number" data-testid="input-lead-value" />
        </div>
        <div className="flex-1 min-w-[100px]">
          <Label className="text-sm">Currency</Label>
          <Select value={form.currency} onValueChange={(v) => setForm({ ...form, currency: v })}>
            <SelectTrigger data-testid="select-lead-currency"><SelectValue placeholder="Currency" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="USD">USD</SelectItem>
              <SelectItem value="EUR">EUR</SelectItem>
              <SelectItem value="GBP">GBP</SelectItem>
              <SelectItem value="INR">INR</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex-1 min-w-[140px]">
          <Label className="text-sm">Expected Close</Label>
          <Input value={form.expectedCloseDate} onChange={(e) => setForm({ ...form, expectedCloseDate: e.target.value })} type="date" data-testid="input-lead-close-date" />
        </div>
      </div>
      <div>
        <Label className="text-sm">Status</Label>
        <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
          <SelectTrigger data-testid="select-lead-status"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            {STATUS_OPTIONS.map((s) => (
              <SelectItem key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label className="text-sm">Labels (comma-separated)</Label>
        <Input value={form.labels} onChange={(e) => setForm({ ...form, labels: e.target.value })} placeholder="hot, enterprise" data-testid="input-lead-labels" />
      </div>
      <div>
        <Label className="text-sm">Notes</Label>
        <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Additional notes..." data-testid="input-lead-notes" />
      </div>
    </div>
  );
}

function AddLeadDialog({ onCreated }: { onCreated: () => void }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<LeadFormData>({ ...emptyForm });

  const mutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/leads", buildLeadBody(form));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/leads"] });
      toast({ title: "Lead created" });
      setOpen(false);
      setForm({ ...emptyForm });
      onCreated();
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setForm({ ...emptyForm }); }}>
      <DialogTrigger asChild>
        <Button data-testid="button-add-lead"><Plus className="h-4 w-4 mr-1" />Add Lead</Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Add Lead</DialogTitle></DialogHeader>
        <LeadFormFields form={form} setForm={setForm} />
        <Button className="w-full" onClick={() => mutation.mutate()} disabled={mutation.isPending || !form.title} data-testid="button-submit-lead">
          {mutation.isPending ? "Creating..." : "Create Lead"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}

function EditLeadDialog({ lead, onUpdated }: { lead: any; onUpdated: () => void }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<LeadFormData>({ ...emptyForm });

  const handleOpen = (v: boolean) => {
    if (v) {
      setForm({
        title: lead.title || "",
        personName: lead.personName || "",
        personEmail: lead.personEmail || "",
        personPhone: lead.personPhone || "",
        organizationName: lead.organizationName || "",
        source: lead.source || "",
        sourceDetail: lead.sourceDetail || "",
        value: lead.value ? String(lead.value) : "",
        currency: lead.currency || "USD",
        expectedCloseDate: lead.expectedCloseDate ? lead.expectedCloseDate.split("T")[0] : "",
        labels: Array.isArray(lead.labels) ? lead.labels.join(", ") : "",
        notes: lead.notes || "",
        ownerId: lead.ownerId ? String(lead.ownerId) : "",
        status: lead.status || "new",
      });
    }
    setOpen(v);
  };

  const mutation = useMutation({
    mutationFn: async () => {
      await apiRequest("PATCH", `/api/leads/${lead.id}`, buildLeadBody(form));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/leads"] });
      toast({ title: "Lead updated" });
      setOpen(false);
      onUpdated();
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  return (
    <Dialog open={open} onOpenChange={handleOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" data-testid={`button-edit-lead-${lead.id}`}><Edit className="h-4 w-4" /></Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Edit Lead</DialogTitle></DialogHeader>
        <LeadFormFields form={form} setForm={setForm} />
        <Button className="w-full" onClick={() => mutation.mutate()} disabled={mutation.isPending || !form.title} data-testid="button-update-lead">
          {mutation.isPending ? "Updating..." : "Update Lead"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}

function ConvertLeadDialog({ lead }: { lead: any }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [pipelineId, setPipelineId] = useState("");
  const [stage, setStage] = useState("");

  const { data: pipelines = [] } = useQuery<any[]>({
    queryKey: ["/api/pipelines"],
  });

  const selectedPipeline = pipelines.find((p: any) => String(p.id) === pipelineId);
  const stages: string[] = selectedPipeline?.stages || [];

  const mutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", `/api/leads/${lead.id}/convert`, {
        pipelineId: parseInt(pipelineId),
        stage,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/leads"] });
      queryClient.invalidateQueries({ queryKey: ["/api/deals"] });
      queryClient.invalidateQueries({ queryKey: ["/api/contacts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/companies"] });
      toast({ title: "Lead converted to deal" });
      setOpen(false);
      setPipelineId("");
      setStage("");
    },
    onError: (err: Error) => toast({ title: "Conversion failed", description: err.message, variant: "destructive" }),
  });

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) { setPipelineId(""); setStage(""); } }}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" data-testid={`button-convert-lead-${lead.id}`}><ArrowRightCircle className="h-4 w-4" /></Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Convert Lead to Deal</DialogTitle></DialogHeader>
        <p className="text-sm text-muted-foreground">
          Converting &quot;{lead.title}&quot; will create a deal, contact, and company.
        </p>
        <div className="space-y-3">
          <div>
            <Label className="text-sm">Pipeline *</Label>
            <Select value={pipelineId} onValueChange={(v) => { setPipelineId(v); setStage(""); }}>
              <SelectTrigger data-testid="select-convert-pipeline"><SelectValue placeholder="Select pipeline" /></SelectTrigger>
              <SelectContent>
                {pipelines.map((p: any) => (
                  <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {pipelineId && stages.length > 0 && (
            <div>
              <Label className="text-sm">Initial Stage *</Label>
              <Select value={stage} onValueChange={setStage}>
                <SelectTrigger data-testid="select-convert-stage"><SelectValue placeholder="Select stage" /></SelectTrigger>
                <SelectContent>
                  {stages.map((s: string) => (
                    <SelectItem key={s} value={s}>{s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <Button
            className="w-full"
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending || !pipelineId || !stage}
            data-testid="button-confirm-convert"
          >
            {mutation.isPending ? "Converting..." : "Convert to Deal"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function LeadsInboxPage() {
  const { toast } = useToast();
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [search, setSearch] = useState("");

  const { data: leads = [], isLoading } = useQuery<any[]>({
    queryKey: ["/api/leads", filter],
    queryFn: async () => {
      const params = filter !== "all" ? `?status=${filter}` : "";
      const res = await fetch(`/api/leads${params}`);
      if (!res.ok) throw new Error("Failed to fetch leads");
      return res.json();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/leads/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/leads"] });
      toast({ title: "Lead deleted" });
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const filteredLeads = leads.filter((lead: any) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      (lead.title || "").toLowerCase().includes(q) ||
      (lead.personName || "").toLowerCase().includes(q) ||
      (lead.organizationName || "").toLowerCase().includes(q)
    );
  });

  const formatValue = (value: number | null, currency: string | null) => {
    if (!value) return null;
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || "USD",
      minimumFractionDigits: 0,
    }).format(value);
  };

  return (
    <div className="h-full overflow-auto p-6 space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold font-heading" data-testid="text-leads-title">Leads Inbox</h1>
          <p className="text-muted-foreground text-sm">{filteredLeads.length} lead{filteredLeads.length !== 1 ? "s" : ""}</p>
        </div>
        <AddLeadDialog onCreated={() => {}} />
      </div>

      <div className="flex items-center gap-4 flex-wrap">
        <Tabs value={filter} onValueChange={(v) => setFilter(v as StatusFilter)}>
          <TabsList>
            <TabsTrigger value="all" data-testid="tab-all">All</TabsTrigger>
            <TabsTrigger value="new" data-testid="tab-new">New</TabsTrigger>
            <TabsTrigger value="contacted" data-testid="tab-contacted">Contacted</TabsTrigger>
            <TabsTrigger value="qualified" data-testid="tab-qualified">Qualified</TabsTrigger>
            <TabsTrigger value="unqualified" data-testid="tab-unqualified">Unqualified</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search leads..."
            className="pl-9"
            data-testid="input-search-leads"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="py-12 text-muted-foreground">Loading leads\u2026</div>
      ) : filteredLeads.length === 0 ? (
        <div className="py-12 text-muted-foreground" data-testid="text-no-leads">
          No leads detected.
        </div>
      ) : (
        <div className="space-y-2">
          {filteredLeads.map((lead: any) => (
            <Card key={lead.id} data-testid={`card-lead-${lead.id}`}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="font-medium truncate" data-testid={`text-lead-title-${lead.id}`}>
                        {lead.title || "Untitled Lead"}
                      </span>
                      {lead.status && (
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${statusColors[lead.status] || ""}`} data-testid={`badge-status-${lead.id}`}>
                          {lead.status}
                        </span>
                      )}
                      {formatValue(lead.value, lead.currency) && (
                        <Badge variant="outline" data-testid={`badge-value-${lead.id}`}>
                          <DollarSign className="h-3 w-3 mr-0.5" />
                          {formatValue(lead.value, lead.currency)}
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground flex-wrap">
                      {lead.personName && (
                        <span className="flex items-center gap-1">
                          <User className="h-3 w-3" />
                          {lead.personName}
                        </span>
                      )}
                      {lead.organizationName && (
                        <span className="flex items-center gap-1">
                          <Building2 className="h-3 w-3" />
                          {lead.organizationName}
                        </span>
                      )}
                      {lead.source && (
                        <span className="flex items-center gap-1">
                          <Globe className="h-3 w-3" />
                          {lead.source}{lead.sourceDetail ? ` (${lead.sourceDetail})` : ""}
                        </span>
                      )}
                    </div>
                    {Array.isArray(lead.labels) && lead.labels.length > 0 && (
                      <div className="flex items-center gap-1 mt-2 flex-wrap">
                        <Tag className="h-3 w-3 text-muted-foreground" />
                        {lead.labels.map((label: string, i: number) => (
                          <Badge key={i} variant="secondary" className="text-[10px]" data-testid={`badge-label-${lead.id}-${i}`}>
                            {label}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <EditLeadDialog lead={lead} onUpdated={() => {}} />
                    <ConvertLeadDialog lead={lead} />
                    <Button
                      variant="ghost"
                      size="icon"
                      data-testid={`button-delete-lead-${lead.id}`}
                      onClick={() => deleteMutation.mutate(lead.id)}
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
    </div>
  );
}
