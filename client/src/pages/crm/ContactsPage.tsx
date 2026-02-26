import { useState, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { Contact, Company, Deal, Activity, SavedSearch, EmailMessage, CallRecord } from "@shared/schema";
import { PERSONA_TYPES } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormField, FormItem, FormControl, FormLabel } from "@/components/ui/form";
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { useRoute, useLocation } from "wouter";
import {
  Users,
  Plus,
  Mail,
  Briefcase,
  Search,
  ArrowLeft,
  Phone,
  Video,
  StickyNote,
  CheckSquare,
  Building2,
  DollarSign,
  Merge,
  Save,
  User,
  Download,
  Upload,
  Trash2,
  Edit,
  Copy,
  UserPlus,
  ChevronRight,
  ChevronDown,
  Calendar,
  Filter,
  X,
  Bookmark,
  Pin,
  PinOff,
  Send,
  PhoneCall,
  PhoneIncoming,
  PhoneOutgoing,
  Sparkles,
  Loader2,
  Eye,
  MousePointerClick,
  Reply,
  AlertTriangle,
  Clock,
} from "lucide-react";

const LIFECYCLE_STAGES = ["lead", "mql", "sal", "sql", "opportunity", "customer", "evangelist"] as const;

const lifecycleColors: Record<string, string> = {
  lead: "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200",
  mql: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  sal: "bg-cyan-100 text-cyan-800 dark:bg-cyan-900 dark:text-cyan-200",
  sql: "bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200",
  opportunity: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
  customer: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  evangelist: "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200",
};

const activityIcons: Record<string, typeof Phone> = {
  call: Phone,
  email: Mail,
  meeting: Video,
  note: StickyNote,
  task: CheckSquare,
};

const contactFormSchema = z.object({
  name: z.string().min(1),
  email: z.string().email().optional().or(z.literal("")),
  designation: z.string().optional(),
  department: z.string().optional(),
  personaType: z.string().optional(),
  companyId: z.coerce.number().optional(),
  phone: z.string().optional(),
});

type ContactFormValues = z.infer<typeof contactFormSchema>;

const editContactSchema = z.object({
  name: z.string().min(1),
  email: z.string().email().optional().or(z.literal("")),
  phone: z.string().optional(),
  designation: z.string().optional(),
  department: z.string().optional(),
  personaType: z.string().optional(),
});

type EditContactValues = z.infer<typeof editContactSchema>;

interface ContactFilters {
  personaType: string;
  designation: string;
  department: string;
  lifecycleStage: string;
  leadScoreMin: string;
  leadScoreMax: string;
  companyIndustry: string;
  companySize: string;
  region: string;
  dateFrom: string;
  dateTo: string;
  hasEmail: boolean | null;
  sourceSystem: string;
}

const emptyFilters: ContactFilters = {
  personaType: "",
  designation: "",
  department: "",
  lifecycleStage: "",
  leadScoreMin: "",
  leadScoreMax: "",
  companyIndustry: "",
  companySize: "",
  region: "",
  dateFrom: "",
  dateTo: "",
  hasEmail: null,
  sourceSystem: "",
};

function countActiveFilters(filters: ContactFilters): number {
  let count = 0;
  if (filters.personaType) count++;
  if (filters.designation) count++;
  if (filters.department) count++;
  if (filters.lifecycleStage) count++;
  if (filters.leadScoreMin) count++;
  if (filters.leadScoreMax) count++;
  if (filters.companyIndustry) count++;
  if (filters.companySize) count++;
  if (filters.region) count++;
  if (filters.dateFrom) count++;
  if (filters.dateTo) count++;
  if (filters.hasEmail !== null) count++;
  if (filters.sourceSystem) count++;
  return count;
}

function convertToCSV(data: any[]): string {
  if (data.length === 0) return "";
  const headers = Object.keys(data[0]);
  const rows = data.map(row => headers.map(h => {
    const val = row[h];
    if (val === null || val === undefined) return "";
    const s = typeof val === "object" ? JSON.stringify(val) : String(val);
    return s.includes(",") || s.includes('"') || s.includes("\n") ? `"${s.replace(/"/g, '""')}"` : s;
  }).join(","));
  return [headers.join(","), ...rows].join("\n");
}

function parseCSV(text: string): Record<string, string>[] {
  const lines = text.split("\n").filter(l => l.trim());
  if (lines.length < 2) return [];
  const headers = lines[0].split(",").map(h => h.trim().replace(/^"|"$/g, ""));
  return lines.slice(1).map(line => {
    const vals = line.split(",").map(v => v.trim().replace(/^"|"$/g, ""));
    const obj: Record<string, string> = {};
    headers.forEach((h, i) => { if (vals[i]) obj[h] = vals[i]; });
    return obj;
  });
}

function CreateContactDialog({ onCreated }: { onCreated: () => void }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);

  const form = useForm<ContactFormValues>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: { name: "", email: "", designation: "", department: "", personaType: "", companyId: undefined, phone: "" },
  });

  const { data: companies = [] } = useQuery<Company[]>({ queryKey: ["/api/companies"] });

  const mutation = useMutation({
    mutationFn: async (values: ContactFormValues) => {
      const body: Record<string, unknown> = { name: values.name };
      if (values.email) body.email = values.email;
      if (values.designation) body.designation = values.designation;
      if (values.department) body.department = values.department;
      if (values.personaType) body.personaType = values.personaType;
      if (values.companyId) body.companyId = values.companyId;
      if (values.phone) body.phone = values.phone;
      await apiRequest("POST", "/api/contacts", body);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/contacts"] });
      toast({ title: "Contact created" });
      setOpen(false);
      form.reset();
      onCreated();
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) form.reset(); }}>
      <DialogTrigger asChild>
        <Button data-testid="button-create-contact"><Plus className="h-4 w-4 mr-1" />Add Contact</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Add Contact</DialogTitle></DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit((values) => mutation.mutate(values))} className="space-y-3">
            <FormField control={form.control} name="name" render={({ field }) => (<FormItem><FormControl><Input placeholder="Full name *" {...field} data-testid="input-contact-name" /></FormControl></FormItem>)} />
            <FormField control={form.control} name="email" render={({ field }) => (<FormItem><FormControl><Input placeholder="Email" type="email" {...field} data-testid="input-contact-email" /></FormControl></FormItem>)} />
            <div className="flex gap-2 flex-wrap">
              <FormField control={form.control} name="designation" render={({ field }) => (<FormItem className="flex-1"><FormControl><Input placeholder="Designation/Title" {...field} data-testid="input-contact-designation" /></FormControl></FormItem>)} />
              <FormField control={form.control} name="department" render={({ field }) => (<FormItem className="flex-1"><FormControl><Input placeholder="Department" {...field} data-testid="input-contact-department" /></FormControl></FormItem>)} />
            </div>
            <FormField control={form.control} name="personaType" render={({ field }) => (<FormItem><Select value={field.value} onValueChange={field.onChange}><FormControl><SelectTrigger data-testid="select-contact-persona"><SelectValue placeholder="Persona type" /></SelectTrigger></FormControl><SelectContent>{PERSONA_TYPES.map((p) => (<SelectItem key={p} value={p}>{p}</SelectItem>))}</SelectContent></Select></FormItem>)} />
            <FormField control={form.control} name="companyId" render={({ field }) => (<FormItem><Select value={field.value ? String(field.value) : ""} onValueChange={(v) => field.onChange(v ? Number(v) : undefined)}><FormControl><SelectTrigger data-testid="select-contact-company"><SelectValue placeholder="Company (optional)" /></SelectTrigger></FormControl><SelectContent>{companies.map((c) => (<SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>))}</SelectContent></Select></FormItem>)} />
            <FormField control={form.control} name="phone" render={({ field }) => (<FormItem><FormControl><Input placeholder="Phone" {...field} data-testid="input-contact-phone" /></FormControl></FormItem>)} />
            <Button type="submit" className="w-full" disabled={mutation.isPending} data-testid="button-submit-contact">{mutation.isPending ? "Creating..." : "Create Contact"}</Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

function EnhancedMergeDialog({ contactId }: { contactId: number }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [fieldOverrides, setFieldOverrides] = useState<Record<string, any>>({});

  const { data: contacts = [] } = useQuery<Contact[]>({ queryKey: ["/api/contacts"] });
  const contact = contacts.find(c => c.id === contactId);
  const mergeTarget = selectedId ? contacts.find(c => c.id === selectedId) : null;
  const searchResults = contacts.filter(c => c.id !== contactId && (c.name.toLowerCase().includes(searchTerm.toLowerCase()) || c.email?.toLowerCase().includes(searchTerm.toLowerCase())));

  const mergeFields = ["name", "email", "phone", "designation", "department", "personaType", "lifecycleStage"] as const;

  const mutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/contacts/merge", { survivorId: contactId, mergedId: selectedId, fieldOverrides });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/contacts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/activities"] });
      toast({ title: "Contacts merged successfully" });
      setOpen(false);
      setSelectedId(null);
      setFieldOverrides({});
    },
    onError: (err: Error) => toast({ title: "Merge failed", description: err.message, variant: "destructive" }),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" data-testid="button-merge-contact"><Merge className="h-4 w-4 mr-1" />Merge</Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle>Merge Contact</DialogTitle></DialogHeader>
        {!mergeTarget ? (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">Search for the contact to merge into this one:</p>
            <Input placeholder="Search by name or email..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} data-testid="input-merge-search" />
            <div className="max-h-48 overflow-auto space-y-1">
              {searchResults.slice(0, 10).map(c => (
                <div key={c.id} className="flex items-center justify-between p-2 rounded hover:bg-muted cursor-pointer" onClick={() => setSelectedId(c.id)} data-testid={`merge-candidate-${c.id}`}>
                  <div><p className="text-sm font-medium">{c.name}</p><p className="text-xs text-muted-foreground">{c.email}</p></div>
                  <Badge variant="outline" className="text-[10px]">ID: {c.id}</Badge>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">Choose which values to keep for the merged record:</p>
            <div className="space-y-2">
              {mergeFields.map(field => {
                const survivorVal = (contact as any)?.[field] || "";
                const mergedVal = (mergeTarget as any)?.[field] || "";
                if (!survivorVal && !mergedVal) return null;
                return (
                  <div key={field} className="border rounded p-2 space-y-1">
                    <p className="text-xs font-medium text-muted-foreground capitalize">{field}</p>
                    <div className="flex gap-2">
                      <label className="flex items-center gap-1 text-xs cursor-pointer flex-1 p-1 rounded hover:bg-muted">
                        <input type="radio" name={field} defaultChecked onChange={() => { const o = { ...fieldOverrides }; delete o[field]; setFieldOverrides(o); }} />
                        <span className="truncate">{survivorVal || <em className="text-muted-foreground">empty</em>}</span>
                      </label>
                      <label className="flex items-center gap-1 text-xs cursor-pointer flex-1 p-1 rounded hover:bg-muted">
                        <input type="radio" name={field} onChange={() => setFieldOverrides({ ...fieldOverrides, [field]: mergedVal })} />
                        <span className="truncate">{mergedVal || <em className="text-muted-foreground">empty</em>}</span>
                      </label>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => { setSelectedId(null); setFieldOverrides({}); }}>Back</Button>
              <Button size="sm" onClick={() => mutation.mutate()} disabled={mutation.isPending} data-testid="button-confirm-merge">
                {mutation.isPending ? "Merging..." : "Merge Contacts"}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function DuplicatesDialog() {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [scanned, setScanned] = useState(false);
  const { data: candidates = [], refetch } = useQuery<any[]>({ queryKey: ["/api/dedup-candidates", "contact"], queryFn: () => fetch("/api/dedup-candidates?entityType=contact").then(r => r.json()), enabled: scanned });
  const { data: contacts = [] } = useQuery<Contact[]>({ queryKey: ["/api/contacts"] });

  const scanMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/contacts/scan-duplicates"),
    onSuccess: () => { setScanned(true); refetch(); toast({ title: "Scan complete" }); },
  });

  const resolveMutation = useMutation({
    mutationFn: async ({ id, resolution }: { id: number; resolution: string }) => {
      await apiRequest("POST", `/api/dedup-candidates/${id}/resolve`, { resolution });
    },
    onSuccess: () => { refetch(); queryClient.invalidateQueries({ queryKey: ["/api/contacts"] }); },
  });

  const mergeMutation = useMutation({
    mutationFn: async ({ survivorId, mergedId, dedupId }: { survivorId: number; mergedId: number; dedupId: number }) => {
      await apiRequest("POST", "/api/contacts/merge", { survivorId, mergedId });
      await apiRequest("POST", `/api/dedup-candidates/${dedupId}/resolve`, { resolution: "merged" });
    },
    onSuccess: () => { refetch(); queryClient.invalidateQueries({ queryKey: ["/api/contacts"] }); toast({ title: "Merged successfully" }); },
  });

  const pendingCandidates = candidates.filter((c: any) => c.status === "pending");

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" data-testid="button-find-duplicates"><Copy className="h-4 w-4 mr-1" />Find Duplicates</Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle>Duplicate Detection</DialogTitle></DialogHeader>
        <Button onClick={() => scanMutation.mutate()} disabled={scanMutation.isPending} data-testid="button-scan-duplicates">
          {scanMutation.isPending ? "Scanning..." : "Scan for Duplicates"}
        </Button>
        {pendingCandidates.length === 0 && scanned && <p className="text-sm text-muted-foreground text-center py-4">No duplicates found</p>}
        <div className="max-h-64 overflow-auto space-y-2">
          {pendingCandidates.map((c: any) => {
            const a = contacts.find(x => x.id === c.entityAId);
            const b = contacts.find(x => x.id === c.entityBId);
            return (
              <div key={c.id} className="border rounded p-2 space-y-1" data-testid={`dedup-pair-${c.id}`}>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium">{a?.name || `#${c.entityAId}`} ↔ {b?.name || `#${c.entityBId}`}</span>
                  <Badge variant="outline">{Math.round((c.similarityScore || 0) * 100)}%</Badge>
                </div>
                <p className="text-[10px] text-muted-foreground">Matched on: {(c.matchFields || []).join(", ")}</p>
                <div className="flex gap-1">
                  <Button size="sm" variant="default" className="h-6 text-xs" onClick={() => mergeMutation.mutate({ survivorId: c.entityAId, mergedId: c.entityBId, dedupId: c.id })} disabled={mergeMutation.isPending}>Merge</Button>
                  <Button size="sm" variant="outline" className="h-6 text-xs" onClick={() => resolveMutation.mutate({ id: c.id, resolution: "dismissed" })}>Dismiss</Button>
                </div>
              </div>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function InlineActivityLogger({ contactId, accountId, dealId }: { contactId?: number; accountId?: number; dealId?: number }) {
  const { toast } = useToast();
  const [activeType, setActiveType] = useState<string | null>(null);
  const [subject, setSubject] = useState("");
  const [notes, setNotes] = useState("");

  const mutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/activities", { activityType: activeType, subject, notes, contactId, accountId, dealId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/activities"] });
      toast({ title: `${activeType} logged` });
      setActiveType(null);
      setSubject("");
      setNotes("");
    },
  });

  const types = [
    { key: "call", icon: Phone, label: "Call" },
    { key: "email", icon: Mail, label: "Email" },
    { key: "meeting", icon: Video, label: "Meeting" },
    { key: "task", icon: CheckSquare, label: "Task" },
    { key: "note", icon: StickyNote, label: "Note" },
  ];

  return (
    <div className="space-y-2">
      <div className="flex gap-1">
        {types.map(t => (
          <Button key={t.key} variant={activeType === t.key ? "default" : "outline"} size="sm" className="h-7 text-xs" onClick={() => setActiveType(activeType === t.key ? null : t.key)} data-testid={`button-log-${t.key}`}>
            <t.icon className="h-3 w-3 mr-1" />{t.label}
          </Button>
        ))}
      </div>
      {activeType && (
        <div className="space-y-2 p-2 rounded border bg-muted/30">
          <Input placeholder="Subject" value={subject} onChange={e => setSubject(e.target.value)} className="h-8 text-sm" data-testid="input-activity-subject" />
          <Textarea placeholder="Notes..." value={notes} onChange={e => setNotes(e.target.value)} className="h-16 text-sm" data-testid="input-activity-notes" />
          <div className="flex gap-1">
            <Button size="sm" className="h-7 text-xs" onClick={() => mutation.mutate()} disabled={mutation.isPending || !subject} data-testid="button-save-activity">
              {mutation.isPending ? "Saving..." : "Save"}
            </Button>
            <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => setActiveType(null)}>Cancel</Button>
          </div>
        </div>
      )}
    </div>
  );
}

function BulkEditDialog({ ids, onDone }: { ids: number[]; onDone: () => void }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [lifecycleStage, setLifecycleStage] = useState("");

  const mutation = useMutation({
    mutationFn: async () => {
      const updates: Record<string, any> = {};
      if (lifecycleStage) updates.lifecycleStage = lifecycleStage;
      await apiRequest("PATCH", "/api/contacts/bulk", { ids, updates });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/contacts"] });
      toast({ title: `Updated ${ids.length} contacts` });
      setOpen(false);
      onDone();
    },
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" data-testid="button-bulk-edit"><Edit className="h-4 w-4 mr-1" />Edit ({ids.length})</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Bulk Edit {ids.length} Contacts</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div>
            <label className="text-sm font-medium">Lifecycle Stage</label>
            <Select value={lifecycleStage} onValueChange={setLifecycleStage}>
              <SelectTrigger data-testid="select-bulk-lifecycle"><SelectValue placeholder="No change" /></SelectTrigger>
              <SelectContent>{LIFECYCLE_STAGES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <Button onClick={() => mutation.mutate()} disabled={mutation.isPending} data-testid="button-apply-bulk-edit">{mutation.isPending ? "Updating..." : "Apply Changes"}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function SendEmailDialog({ contactId }: { contactId: number }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [subject, setSubject] = useState("");
  const [bodyHtml, setBodyHtml] = useState("");

  const mutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/emails/send", { contactId, subject, bodyHtml });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/emails", contactId] });
      toast({ title: "Email sent" });
      setOpen(false);
      setSubject("");
      setBodyHtml("");
    },
    onError: (err: Error) => toast({ title: "Failed to send email", description: err.message, variant: "destructive" }),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" data-testid="button-send-email"><Send className="h-4 w-4 mr-1" />Send Email</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Send Email</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div>
            <Label className="text-sm">Subject</Label>
            <Input value={subject} onChange={e => setSubject(e.target.value)} placeholder="Email subject..." data-testid="input-email-subject" />
          </div>
          <div>
            <Label className="text-sm">Body</Label>
            <Textarea value={bodyHtml} onChange={e => setBodyHtml(e.target.value)} placeholder="Email body (HTML)..." className="min-h-[120px]" data-testid="input-email-body" />
          </div>
          <Button onClick={() => mutation.mutate()} disabled={mutation.isPending || !subject} className="w-full" data-testid="button-submit-email">
            {mutation.isPending ? "Sending..." : "Send Email"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function LogCallDialog({ contactId }: { contactId: number }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [direction, setDirection] = useState("outbound");
  const [outcome, setOutcome] = useState("connected");
  const [duration, setDuration] = useState("");
  const [notes, setNotes] = useState("");

  const mutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/calls", {
        contactId,
        direction,
        outcome,
        duration: duration ? Number(duration) * 60 : undefined,
        notes,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/calls", contactId] });
      toast({ title: "Call logged" });
      setOpen(false);
      setDirection("outbound");
      setOutcome("connected");
      setDuration("");
      setNotes("");
    },
    onError: (err: Error) => toast({ title: "Failed to log call", description: err.message, variant: "destructive" }),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" data-testid="button-log-call"><PhoneCall className="h-4 w-4 mr-1" />Log Call</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Log Call</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div>
            <Label className="text-sm">Direction</Label>
            <Select value={direction} onValueChange={setDirection}>
              <SelectTrigger data-testid="select-call-direction"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="inbound">Inbound</SelectItem>
                <SelectItem value="outbound">Outbound</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-sm">Outcome</Label>
            <Select value={outcome} onValueChange={setOutcome}>
              <SelectTrigger data-testid="select-call-outcome"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="connected">Connected</SelectItem>
                <SelectItem value="no_answer">No Answer</SelectItem>
                <SelectItem value="voicemail">Voicemail</SelectItem>
                <SelectItem value="busy">Busy</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-sm">Duration (minutes)</Label>
            <Input type="number" value={duration} onChange={e => setDuration(e.target.value)} placeholder="e.g. 15" data-testid="input-call-duration" />
          </div>
          <div>
            <Label className="text-sm">Notes</Label>
            <Textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="Call notes..." data-testid="input-call-notes" />
          </div>
          <Button onClick={() => mutation.mutate()} disabled={mutation.isPending} className="w-full" data-testid="button-submit-call">
            {mutation.isPending ? "Logging..." : "Log Call"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function EmailTimeline({ contactId }: { contactId: number }) {
  const { data: emails = [] } = useQuery<EmailMessage[]>({
    queryKey: ["/api/emails", contactId],
    queryFn: () => fetch(`/api/emails?contactId=${contactId}`).then(r => r.json()),
  });

  if (emails.length === 0) return null;

  const statusIcon = (email: EmailMessage) => {
    if (email.bouncedAt) return <AlertTriangle className="h-3.5 w-3.5 text-red-500" />;
    if (email.repliedAt) return <Reply className="h-3.5 w-3.5 text-green-500" />;
    if (email.clickedAt) return <MousePointerClick className="h-3.5 w-3.5 text-blue-500" />;
    if (email.openedAt) return <Eye className="h-3.5 w-3.5 text-amber-500" />;
    if (email.sentAt) return <Send className="h-3.5 w-3.5 text-muted-foreground" />;
    return <Clock className="h-3.5 w-3.5 text-muted-foreground" />;
  };

  const statusLabel = (email: EmailMessage) => {
    if (email.bouncedAt) return "Bounced";
    if (email.repliedAt) return "Replied";
    if (email.clickedAt) return "Clicked";
    if (email.openedAt) return "Opened";
    if (email.sentAt) return "Sent";
    return "Draft";
  };

  return (
    <Card>
      <CardHeader className="pb-2"><CardTitle className="text-sm font-medium flex items-center gap-2"><Mail className="h-4 w-4" />Email History</CardTitle></CardHeader>
      <CardContent>
        <div className="space-y-2">
          {emails.map(email => (
            <div key={email.id} className="flex items-start gap-3 p-2 rounded-md bg-muted/30" data-testid={`email-item-${email.id}`}>
              <div className="flex-shrink-0 mt-0.5" data-testid={`email-status-icon-${email.id}`}>{statusIcon(email)}</div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-sm font-medium truncate" data-testid={`email-subject-${email.id}`}>{email.subject || "(no subject)"}</span>
                  <Badge variant="outline" className="text-[10px]" data-testid={`email-status-${email.id}`}>{statusLabel(email)}</Badge>
                </div>
                {email.sentAt && <span className="text-xs text-muted-foreground">{new Date(email.sentAt).toLocaleString()}</span>}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function CallHistory({ contactId }: { contactId: number }) {
  const { data: calls = [] } = useQuery<CallRecord[]>({
    queryKey: ["/api/calls", contactId],
    queryFn: () => fetch(`/api/calls?contactId=${contactId}`).then(r => r.json()),
  });

  if (calls.length === 0) return null;

  return (
    <Card>
      <CardHeader className="pb-2"><CardTitle className="text-sm font-medium flex items-center gap-2"><Phone className="h-4 w-4" />Call History</CardTitle></CardHeader>
      <CardContent>
        <div className="space-y-2">
          {calls.map(call => (
            <div key={call.id} className="flex items-start gap-3 p-2 rounded-md bg-muted/30" data-testid={`call-item-${call.id}`}>
              <div className="flex-shrink-0 mt-0.5">
                {call.direction === "inbound" ? <PhoneIncoming className="h-3.5 w-3.5 text-blue-500" /> : <PhoneOutgoing className="h-3.5 w-3.5 text-green-500" />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant="secondary" className="text-[10px]" data-testid={`call-direction-${call.id}`}>{call.direction}</Badge>
                    {call.outcome && <Badge variant="outline" className="text-[10px]" data-testid={`call-outcome-${call.id}`}>{call.outcome}</Badge>}
                    {call.duration && <span className="text-xs text-muted-foreground" data-testid={`call-duration-${call.id}`}>{Math.round(call.duration / 60)}m</span>}
                  </div>
                  <span className="text-xs text-muted-foreground">{new Date(call.createdAt).toLocaleString()}</span>
                </div>
                {call.notes && <p className="text-xs text-muted-foreground mt-1 line-clamp-2" data-testid={`call-notes-${call.id}`}>{call.notes}</p>}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function FilterPanel({
  filters,
  setFilters,
  companies,
}: {
  filters: ContactFilters;
  setFilters: (f: ContactFilters) => void;
  companies: Company[];
}) {
  const [moreOpen, setMoreOpen] = useState(false);
  const activeCount = countActiveFilters(filters);

  const industries = Array.from(new Set(companies.map(c => c.industry).filter(Boolean))) as string[];

  return (
    <Card data-testid="filter-panel">
      <CardContent className="p-3 space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <Filter className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium">Filters</span>
            {activeCount > 0 && <Badge variant="secondary" className="text-[10px]" data-testid="badge-filter-count">{activeCount}</Badge>}
          </div>
          {activeCount > 0 && (
            <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => setFilters({ ...emptyFilters })} data-testid="button-clear-filters">
              <X className="h-3 w-3 mr-1" />Clear All
            </Button>
          )}
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          <Select value={filters.personaType} onValueChange={v => setFilters({ ...filters, personaType: v === "__all__" ? "" : v })}>
            <SelectTrigger className="h-8 text-xs" data-testid="filter-persona-type"><SelectValue placeholder="Persona Type" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="__all__">All Personas</SelectItem>
              {PERSONA_TYPES.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
            </SelectContent>
          </Select>

          <Input placeholder="Designation..." value={filters.designation} onChange={e => setFilters({ ...filters, designation: e.target.value })} className="h-8 text-xs" data-testid="filter-designation" />

          <Input placeholder="Department..." value={filters.department} onChange={e => setFilters({ ...filters, department: e.target.value })} className="h-8 text-xs" data-testid="filter-department" />

          <Select value={filters.lifecycleStage} onValueChange={v => setFilters({ ...filters, lifecycleStage: v === "__all__" ? "" : v })}>
            <SelectTrigger className="h-8 text-xs" data-testid="filter-lifecycle-stage"><SelectValue placeholder="Lifecycle Stage" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="__all__">All Stages</SelectItem>
              {LIFECYCLE_STAGES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        <Collapsible open={moreOpen} onOpenChange={setMoreOpen}>
          <CollapsibleTrigger asChild>
            <Button variant="ghost" size="sm" className="h-7 text-xs w-full" data-testid="button-more-filters">
              {moreOpen ? <ChevronDown className="h-3 w-3 mr-1" /> : <ChevronRight className="h-3 w-3 mr-1" />}
              More Filters
            </Button>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mt-2">
              <Input placeholder="Min Score" type="number" value={filters.leadScoreMin} onChange={e => setFilters({ ...filters, leadScoreMin: e.target.value })} className="h-8 text-xs" data-testid="filter-lead-score-min" />
              <Input placeholder="Max Score" type="number" value={filters.leadScoreMax} onChange={e => setFilters({ ...filters, leadScoreMax: e.target.value })} className="h-8 text-xs" data-testid="filter-lead-score-max" />

              <Select value={filters.companyIndustry} onValueChange={v => setFilters({ ...filters, companyIndustry: v === "__all__" ? "" : v })}>
                <SelectTrigger className="h-8 text-xs" data-testid="filter-company-industry"><SelectValue placeholder="Industry" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all__">All Industries</SelectItem>
                  {industries.map(i => <SelectItem key={i} value={i}>{i}</SelectItem>)}
                </SelectContent>
              </Select>

              <Input placeholder="Company Size..." value={filters.companySize} onChange={e => setFilters({ ...filters, companySize: e.target.value })} className="h-8 text-xs" data-testid="filter-company-size" />

              <Input placeholder="Region..." value={filters.region} onChange={e => setFilters({ ...filters, region: e.target.value })} className="h-8 text-xs" data-testid="filter-region" />

              <Input type="date" value={filters.dateFrom} onChange={e => setFilters({ ...filters, dateFrom: e.target.value })} className="h-8 text-xs" data-testid="filter-date-from" />
              <Input type="date" value={filters.dateTo} onChange={e => setFilters({ ...filters, dateTo: e.target.value })} className="h-8 text-xs" data-testid="filter-date-to" />

              <Input placeholder="Source System..." value={filters.sourceSystem} onChange={e => setFilters({ ...filters, sourceSystem: e.target.value })} className="h-8 text-xs" data-testid="filter-source-system" />
            </div>

            <div className="flex items-center gap-2 mt-2">
              <Label className="text-xs text-muted-foreground">Has Email:</Label>
              <Select value={filters.hasEmail === null ? "__any__" : filters.hasEmail ? "yes" : "no"} onValueChange={v => setFilters({ ...filters, hasEmail: v === "__any__" ? null : v === "yes" })}>
                <SelectTrigger className="h-8 w-28 text-xs" data-testid="filter-has-email"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__any__">Any</SelectItem>
                  <SelectItem value="yes">Yes</SelectItem>
                  <SelectItem value="no">No</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CollapsibleContent>
        </Collapsible>
      </CardContent>
    </Card>
  );
}

function SavedSearchSection({
  filters,
  setFilters,
}: {
  filters: ContactFilters;
  setFilters: (f: ContactFilters) => void;
}) {
  const { toast } = useToast();
  const [saveName, setSaveName] = useState("");
  const [saveOpen, setSaveOpen] = useState(false);

  const { data: savedSearches = [] } = useQuery<SavedSearch[]>({
    queryKey: ["/api/saved-searches", "contact"],
    queryFn: () => fetch("/api/saved-searches?entityType=contact").then(r => r.json()),
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/saved-searches", {
        name: saveName,
        entityType: "contact",
        filterCriteria: filters,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/saved-searches", "contact"] });
      toast({ title: "Search saved" });
      setSaveOpen(false);
      setSaveName("");
    },
    onError: (err: Error) => toast({ title: "Failed to save search", description: err.message, variant: "destructive" }),
  });

  const loadSearch = (search: SavedSearch) => {
    const fc = search.filterCriteria as any;
    if (fc) {
      setFilters({
        personaType: fc.personaType || "",
        designation: fc.designation || "",
        department: fc.department || "",
        lifecycleStage: fc.lifecycleStage || "",
        leadScoreMin: fc.leadScoreMin || "",
        leadScoreMax: fc.leadScoreMax || "",
        companyIndustry: fc.companyIndustry || "",
        companySize: fc.companySize || "",
        region: fc.region || "",
        dateFrom: fc.dateFrom || "",
        dateTo: fc.dateTo || "",
        hasEmail: fc.hasEmail ?? null,
        sourceSystem: fc.sourceSystem || "",
      });
    }
  };

  return (
    <div className="flex items-center gap-2 flex-wrap">
      <Dialog open={saveOpen} onOpenChange={setSaveOpen}>
        <DialogTrigger asChild>
          <Button variant="outline" size="sm" data-testid="button-save-search"><Bookmark className="h-4 w-4 mr-1" />Save Search</Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader><DialogTitle>Save Current Search</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <Input value={saveName} onChange={e => setSaveName(e.target.value)} placeholder="Search name..." data-testid="input-saved-search-name" />
            <Button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending || !saveName} className="w-full" data-testid="button-confirm-save-search">
              {saveMutation.isPending ? "Saving..." : "Save"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {savedSearches.length > 0 && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" data-testid="button-load-saved-search"><Bookmark className="h-4 w-4 mr-1" />Saved ({savedSearches.length})</Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            {savedSearches.map(ss => (
              <DropdownMenuItem key={ss.id} onClick={() => loadSearch(ss)} data-testid={`saved-search-item-${ss.id}`}>
                {ss.name}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
}

function ContactDetailView({ contactId }: { contactId: number }) {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [isEditing, setIsEditing] = useState(false);
  const [showAssocDeal, setShowAssocDeal] = useState(false);
  const [showAssocCompany, setShowAssocCompany] = useState(false);
  const [assocSearch, setAssocSearch] = useState("");
  const [promoteStage, setPromoteStage] = useState("");

  const { data: contacts = [] } = useQuery<Contact[]>({ queryKey: ["/api/contacts"] });
  const { data: companies = [] } = useQuery<Company[]>({ queryKey: ["/api/companies"] });
  const { data: deals = [] } = useQuery<Deal[]>({ queryKey: ["/api/deals"] });
  const { data: allActivities = [] } = useQuery<Activity[]>({ queryKey: ["/api/activities"] });
  const { data: users = [] } = useQuery<any[]>({ queryKey: ["/api/users"] });

  const contact = contacts.find((c) => c.id === contactId);
  const company = contact?.companyId ? companies.find((c) => c.id === contact.companyId) : null;
  const contactActivities = allActivities.filter((a) => a.contactId === contactId);
  const linkedDeals = deals.filter((d) => d.contactId === contactId || (d.companyId === contact?.companyId && contact?.companyId));

  const editForm = useForm<EditContactValues>({
    resolver: zodResolver(editContactSchema),
    defaultValues: { name: contact?.name || "", email: contact?.email || "", phone: contact?.phone || "", designation: contact?.designation || "", department: contact?.department || "", personaType: contact?.personaType || "" },
  });

  const updateMutation = useMutation({
    mutationFn: async (values: EditContactValues) => { await apiRequest("PATCH", `/api/contacts/${contactId}`, values); },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/contacts"] }); toast({ title: "Contact updated" }); setIsEditing(false); },
    onError: (err: Error) => toast({ title: "Update failed", description: err.message, variant: "destructive" }),
  });

  const assocCompanyMutation = useMutation({
    mutationFn: async (companyId: number) => { await apiRequest("POST", `/api/contacts/${contactId}/associate-company`, { companyId }); },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/contacts"] }); toast({ title: "Company associated" }); setShowAssocCompany(false); },
  });

  const assocDealMutation = useMutation({
    mutationFn: async (dealId: number) => { await apiRequest("POST", `/api/contacts/${contactId}/associate-deal`, { dealId }); },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/deals"] }); toast({ title: "Deal associated" }); setShowAssocDeal(false); },
  });

  const assignOwnerMutation = useMutation({
    mutationFn: async (ownerId: string) => { await apiRequest("POST", `/api/contacts/${contactId}/assign-owner`, { ownerId }); },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/contacts"] }); toast({ title: "Owner assigned" }); },
  });

  const lifecyclePromoteMutation = useMutation({
    mutationFn: async (stage: string) => { await apiRequest("POST", `/api/contacts/${contactId}/lifecycle-promote`, { stage }); },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/contacts"] }); toast({ title: "Lifecycle stage updated" }); setPromoteStage(""); },
  });

  const createDealMutation = useMutation({
    mutationFn: async (values: { title: string; stage: string; value?: string }) => {
      await apiRequest("POST", "/api/deals", { ...values, contactId, companyId: contact?.companyId });
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/deals"] }); toast({ title: "Deal created" }); },
  });

  const pinMutation = useMutation({
    mutationFn: async ({ activityId, isPinned }: { activityId: number; isPinned: boolean }) => {
      await apiRequest("PATCH", `/api/activities/${activityId}/pin`, { isPinned });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/activities"] });
    },
  });

  const enrichMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/contacts/${contactId}/enrich`);
      return res;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/contacts"] });
      toast({ title: "Contact enriched" });
    },
    onError: (err: Error) => toast({ title: "Enrichment failed", description: err.message, variant: "destructive" }),
  });

  const [newDealTitle, setNewDealTitle] = useState("");
  const [showCreateDeal, setShowCreateDeal] = useState(false);

  if (!contact) {
    return (
      <div className="p-4">
        <Button variant="ghost" onClick={() => navigate("/crm/contacts")} data-testid="button-back-to-contacts"><ArrowLeft className="h-4 w-4 mr-1" />Back</Button>
        <p className="text-muted-foreground mt-4" data-testid="text-contact-not-found">Contact not found</p>
      </div>
    );
  }

  const pinnedActivities = contactActivities.filter(a => a.isPinned).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const unpinnedActivities = contactActivities.filter(a => !a.isPinned).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const sortedActivities = [...pinnedActivities, ...unpinnedActivities];

  return (
    <div className="p-4 space-y-4 h-full overflow-auto">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          <Button variant="ghost" size="sm" onClick={() => navigate("/crm/contacts")} data-testid="button-back-to-contacts"><ArrowLeft className="h-4 w-4 mr-1" />Back</Button>
          <h1 className="text-lg font-semibold" data-testid="text-contact-detail-name">{contact.name}</h1>
          {contact.lifecycleStage && <Badge className={lifecycleColors[contact.lifecycleStage] || ""} data-testid="badge-lifecycle-stage">{contact.lifecycleStage}</Badge>}
          {contact.leadScore != null && contact.leadScore > 0 && <Badge variant="outline" data-testid="badge-lead-score">Score: {contact.leadScore}</Badge>}
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <SendEmailDialog contactId={contactId} />
          <LogCallDialog contactId={contactId} />
          <Button variant="outline" size="sm" onClick={() => enrichMutation.mutate()} disabled={enrichMutation.isPending} data-testid="button-enrich-contact">
            {enrichMutation.isPending ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {enrichMutation.isPending ? "Enriching..." : "Enrich"}
          </Button>
          <EnhancedMergeDialog contactId={contactId} />
          {!isEditing && (
            <Button variant="outline" size="sm" onClick={() => { editForm.reset({ name: contact.name, email: contact.email || "", phone: contact.phone || "", designation: contact.designation || "", department: contact.department || "", personaType: contact.personaType || "" }); setIsEditing(true); }} data-testid="button-edit-contact">Edit</Button>
          )}
        </div>
      </div>

      {enrichMutation.isSuccess && (
        <Card data-testid="enrichment-result">
          <CardContent className="p-3">
            <div className="flex items-center gap-2 text-sm text-green-600 dark:text-green-400">
              <Sparkles className="h-4 w-4" />
              <span>Contact enriched with latest data</span>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="p-3">
          <div className="flex items-center gap-1 overflow-x-auto">
            {LIFECYCLE_STAGES.map((stage, i) => (
              <div key={stage} className="flex items-center gap-1">
                <div className={`px-2 py-0.5 rounded text-[10px] font-medium whitespace-nowrap ${contact.lifecycleStage === stage ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`} data-testid={`lifecycle-stage-${stage}`}>{stage}</div>
                {i < LIFECYCLE_STAGES.length - 1 && <ChevronRight className="h-3 w-3 text-muted-foreground flex-shrink-0" />}
              </div>
            ))}
            <Select value={promoteStage} onValueChange={(s) => { setPromoteStage(s); lifecyclePromoteMutation.mutate(s); }}>
              <SelectTrigger className="h-6 w-20 ml-2 text-[10px]" data-testid="select-promote-lifecycle"><SelectValue placeholder="Promote" /></SelectTrigger>
              <SelectContent>{LIFECYCLE_STAGES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-1 space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Properties</CardTitle>
              {isEditing && (
                <Button size="sm" onClick={editForm.handleSubmit((v) => updateMutation.mutate(v))} disabled={updateMutation.isPending} data-testid="button-save-contact">
                  <Save className="h-4 w-4 mr-1" />{updateMutation.isPending ? "Saving..." : "Save"}
                </Button>
              )}
            </CardHeader>
            <CardContent className="space-y-3">
              {isEditing ? (
                <Form {...editForm}>
                  <div className="space-y-3">
                    <FormField control={editForm.control} name="name" render={({ field }) => (<FormItem><FormLabel className="text-xs text-muted-foreground">Name</FormLabel><FormControl><Input {...field} data-testid="input-edit-name" /></FormControl></FormItem>)} />
                    <FormField control={editForm.control} name="email" render={({ field }) => (<FormItem><FormLabel className="text-xs text-muted-foreground">Email</FormLabel><FormControl><Input type="email" {...field} data-testid="input-edit-email" /></FormControl></FormItem>)} />
                    <FormField control={editForm.control} name="phone" render={({ field }) => (<FormItem><FormLabel className="text-xs text-muted-foreground">Phone</FormLabel><FormControl><Input {...field} data-testid="input-edit-phone" /></FormControl></FormItem>)} />
                    <FormField control={editForm.control} name="designation" render={({ field }) => (<FormItem><FormLabel className="text-xs text-muted-foreground">Designation</FormLabel><FormControl><Input {...field} data-testid="input-edit-designation" /></FormControl></FormItem>)} />
                    <FormField control={editForm.control} name="department" render={({ field }) => (<FormItem><FormLabel className="text-xs text-muted-foreground">Department</FormLabel><FormControl><Input {...field} data-testid="input-edit-department" /></FormControl></FormItem>)} />
                    <FormField control={editForm.control} name="personaType" render={({ field }) => (<FormItem><FormLabel className="text-xs text-muted-foreground">Persona Type</FormLabel><Select value={field.value} onValueChange={field.onChange}><FormControl><SelectTrigger data-testid="select-edit-persona"><SelectValue placeholder="Select persona" /></SelectTrigger></FormControl><SelectContent>{PERSONA_TYPES.map((p) => (<SelectItem key={p} value={p}>{p}</SelectItem>))}</SelectContent></Select></FormItem>)} />
                    <Button variant="ghost" size="sm" onClick={() => setIsEditing(false)} data-testid="button-cancel-edit">Cancel</Button>
                  </div>
                </Form>
              ) : (
                <div className="space-y-2 text-sm">
                  <PropertyRow label="Email" value={contact.email} icon={<Mail className="h-3.5 w-3.5" />} />
                  <PropertyRow label="Phone" value={contact.phone} icon={<Phone className="h-3.5 w-3.5" />} />
                  <PropertyRow label="Designation" value={contact.designation} icon={<Briefcase className="h-3.5 w-3.5" />} />
                  <PropertyRow label="Department" value={contact.department} />
                  <PropertyRow label="Persona" value={contact.personaType} icon={<User className="h-3.5 w-3.5" />} />
                  <PropertyRow label="Lifecycle" value={contact.lifecycleStage} />
                  <PropertyRow label="Lead Score" value={contact.leadScore != null ? String(contact.leadScore) : null} />
                  <PropertyRow label="Source" value={contact.sourceSystem} />
                  <PropertyRow label="LinkedIn" value={contact.linkedinUrl} />
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm font-medium flex items-center gap-2"><UserPlus className="h-4 w-4" />Assigned Rep</CardTitle></CardHeader>
            <CardContent>
              <Select value={contact.assignedRepId ? String(contact.assignedRepId) : ""} onValueChange={(v) => assignOwnerMutation.mutate(v)}>
                <SelectTrigger className="h-8 text-sm" data-testid="select-assign-owner"><SelectValue placeholder="Unassigned" /></SelectTrigger>
                <SelectContent>{users.map((u: any) => <SelectItem key={u.id} value={String(u.id)}>{u.username}</SelectItem>)}</SelectContent>
              </Select>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2"><Building2 className="h-4 w-4" />Associations</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {company ? (
                <div className="text-sm" data-testid="text-associated-company">
                  <span className="text-muted-foreground">Company: </span>
                  <span className="font-medium">{company.name}</span>
                  {company.industry && <Badge variant="secondary" className="ml-2 text-[10px]">{company.industry}</Badge>}
                </div>
              ) : (
                <div>
                  <p className="text-xs text-muted-foreground" data-testid="text-no-company">No company linked</p>
                  {!showAssocCompany ? (
                    <Button variant="outline" size="sm" className="mt-1 h-7 text-xs" onClick={() => setShowAssocCompany(true)} data-testid="button-add-company"><Plus className="h-3 w-3 mr-1" />Add Company</Button>
                  ) : (
                    <div className="mt-1 space-y-1">
                      <Input placeholder="Search companies..." value={assocSearch} onChange={e => setAssocSearch(e.target.value)} className="h-7 text-xs" />
                      <div className="max-h-32 overflow-auto space-y-0.5">
                        {companies.filter(c => c.name.toLowerCase().includes(assocSearch.toLowerCase())).slice(0, 5).map(c => (
                          <div key={c.id} className="text-xs p-1 rounded hover:bg-muted cursor-pointer" onClick={() => assocCompanyMutation.mutate(c.id)}>{c.name}</div>
                        ))}
                      </div>
                      <Button variant="ghost" size="sm" className="h-6 text-xs" onClick={() => setShowAssocCompany(false)}>Cancel</Button>
                    </div>
                  )}
                </div>
              )}

              <div>
                <div className="flex items-center justify-between">
                  <p className="text-xs text-muted-foreground flex items-center gap-1"><DollarSign className="h-3 w-3" />Deals ({linkedDeals.length})</p>
                  <Button variant="ghost" size="sm" className="h-6 text-xs" onClick={() => setShowCreateDeal(!showCreateDeal)} data-testid="button-create-deal-from-contact"><Plus className="h-3 w-3 mr-1" />Create Deal</Button>
                </div>
                {showCreateDeal && (
                  <div className="mt-1 space-y-1">
                    <Input placeholder="Deal title" value={newDealTitle} onChange={e => setNewDealTitle(e.target.value)} className="h-7 text-xs" data-testid="input-new-deal-title" />
                    <Button size="sm" className="h-6 text-xs" disabled={!newDealTitle || createDealMutation.isPending} onClick={() => { createDealMutation.mutate({ title: newDealTitle, stage: "discovery" }); setNewDealTitle(""); setShowCreateDeal(false); }} data-testid="button-save-new-deal">Create</Button>
                  </div>
                )}
                {linkedDeals.length === 0 ? (
                  <p className="text-xs text-muted-foreground mt-1" data-testid="text-no-deals">No deals found</p>
                ) : (
                  <div className="space-y-1 mt-1">
                    {linkedDeals.map((deal) => (
                      <div key={deal.id} className="flex items-center justify-between gap-2 text-xs p-1.5 rounded-md bg-muted/50 cursor-pointer hover:bg-muted" onClick={() => navigate(`/crm/deals/${deal.id}`)} data-testid={`text-deal-${deal.id}`}>
                        <span className="truncate">{deal.title}</span>
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <Badge variant="outline" className="text-[10px]">{deal.stage}</Badge>
                          {deal.value && <span className="text-muted-foreground">${deal.value}</span>}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {!showAssocDeal ? (
                <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => setShowAssocDeal(true)} data-testid="button-add-deal"><Plus className="h-3 w-3 mr-1" />Link Existing Deal</Button>
              ) : (
                <div className="space-y-1">
                  <div className="max-h-32 overflow-auto space-y-0.5">
                    {deals.filter(d => !linkedDeals.find(ld => ld.id === d.id)).slice(0, 5).map(d => (
                      <div key={d.id} className="text-xs p-1 rounded hover:bg-muted cursor-pointer" onClick={() => assocDealMutation.mutate(d.id)}>{d.title} ({d.stage})</div>
                    ))}
                  </div>
                  <Button variant="ghost" size="sm" className="h-6 text-xs" onClick={() => setShowAssocDeal(false)}>Cancel</Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Log Activity</CardTitle>
            </CardHeader>
            <CardContent>
              <InlineActivityLogger contactId={contactId} accountId={contact.companyId || undefined} />
            </CardContent>
          </Card>

          <EmailTimeline contactId={contactId} />
          <CallHistory contactId={contactId} />

          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Activity Timeline</CardTitle></CardHeader>
            <CardContent>
              {contactActivities.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4" data-testid="text-no-activities">No activities recorded</p>
              ) : (
                <div className="space-y-3">
                  {sortedActivities.map((activity) => {
                    const IconComponent = activityIcons[activity.activityType] || StickyNote;
                    return (
                      <div key={activity.id} className={`flex gap-3 p-3 rounded-md ${activity.isPinned ? "bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800" : "bg-muted/30"}`} data-testid={`card-activity-${activity.id}`}>
                        <div className="flex-shrink-0 mt-0.5"><div className="p-1.5 rounded-md bg-muted"><IconComponent className="h-4 w-4" /></div></div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <div className="flex items-center gap-2 flex-wrap">
                              {activity.isPinned && <Pin className="h-3 w-3 text-amber-500" data-testid={`pin-icon-${activity.id}`} />}
                              <span className="text-sm font-medium">{activity.subject || activity.activityType}</span>
                              <Badge variant="secondary" className="text-[10px]">{activity.activityType}</Badge>
                            </div>
                            <div className="flex items-center gap-1 flex-wrap">
                              <span className="text-xs text-muted-foreground">{new Date(activity.createdAt).toLocaleDateString()}</span>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-6 w-6"
                                onClick={() => pinMutation.mutate({ activityId: activity.id, isPinned: !activity.isPinned })}
                                data-testid={`button-pin-activity-${activity.id}`}
                              >
                                {activity.isPinned ? <PinOff className="h-3 w-3" /> : <Pin className="h-3 w-3" />}
                              </Button>
                            </div>
                          </div>
                          {activity.notes && <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{activity.notes}</p>}
                          {activity.outcome && <Badge variant="outline" className="text-[10px] mt-1">{activity.outcome}</Badge>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function PropertyRow({ label, value, icon }: { label: string; value?: string | null; icon?: JSX.Element }) {
  if (!value) return null;
  return (
    <div className="flex items-center gap-2">
      {icon && <span className="text-muted-foreground">{icon}</span>}
      <span className="text-muted-foreground">{label}:</span>
      <span data-testid={`text-property-${label.toLowerCase()}`}>{value}</span>
    </div>
  );
}

function applyFilters(contacts: Contact[], filters: ContactFilters, companies: Company[]): Contact[] {
  const companyMap = new Map(companies.map(c => [c.id, c]));

  return contacts.filter(c => {
    if (filters.personaType && c.personaType !== filters.personaType) return false;
    if (filters.designation && !c.designation?.toLowerCase().includes(filters.designation.toLowerCase())) return false;
    if (filters.department && !c.department?.toLowerCase().includes(filters.department.toLowerCase())) return false;
    if (filters.lifecycleStage && c.lifecycleStage !== filters.lifecycleStage) return false;
    if (filters.leadScoreMin && (c.leadScore == null || c.leadScore < Number(filters.leadScoreMin))) return false;
    if (filters.leadScoreMax && (c.leadScore == null || c.leadScore > Number(filters.leadScoreMax))) return false;
    if (filters.hasEmail === true && !c.email) return false;
    if (filters.hasEmail === false && c.email) return false;
    if (filters.sourceSystem && c.sourceSystem !== filters.sourceSystem) return false;

    if (filters.companyIndustry && c.companyId) {
      const comp = companyMap.get(c.companyId);
      if (!comp || comp.industry !== filters.companyIndustry) return false;
    } else if (filters.companyIndustry && !c.companyId) {
      return false;
    }

    if (filters.companySize && c.companyId) {
      const comp = companyMap.get(c.companyId);
      if (!comp || !String(comp.employeeCount || "").includes(filters.companySize)) return false;
    } else if (filters.companySize && !c.companyId) {
      return false;
    }

    if (filters.region && c.companyId) {
      const comp = companyMap.get(c.companyId);
      if (!comp || !comp.region?.toLowerCase().includes(filters.region.toLowerCase())) return false;
    } else if (filters.region && !c.companyId) {
      return false;
    }

    if (filters.dateFrom) {
      const from = new Date(filters.dateFrom);
      if (new Date(c.createdAt) < from) return false;
    }
    if (filters.dateTo) {
      const to = new Date(filters.dateTo);
      to.setHours(23, 59, 59, 999);
      if (new Date(c.createdAt) > to) return false;
    }

    return true;
  });
}

export default function ContactsPage() {
  const [match, params] = useRoute("/crm/contacts/:id");
  const [, navigate] = useLocation();
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [filters, setFilters] = useState<ContactFilters>({ ...emptyFilters });
  const [showFilters, setShowFilters] = useState(false);
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: contacts = [], isLoading } = useQuery<Contact[]>({ queryKey: ["/api/contacts"] });
  const { data: companies = [] } = useQuery<Company[]>({ queryKey: ["/api/companies"] });

  const bulkDeleteMutation = useMutation({
    mutationFn: async () => { await apiRequest("POST", "/api/contacts/bulk-delete", { ids: Array.from(selectedIds) }); },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/contacts"] }); toast({ title: `Deleted ${selectedIds.size} contacts` }); setSelectedIds(new Set()); },
  });

  const importMutation = useMutation({
    mutationFn: async (records: any[]) => {
      const res = await apiRequest("POST", "/api/contacts/import", { records });
      return res;
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/contacts"] });
      toast({ title: "Import complete", description: `Created: ${data.created}, Updated: ${data.updated}, Skipped: ${data.skipped}` });
    },
  });

  if (match && params?.id) {
    return <ContactDetailView contactId={Number(params.id)} />;
  }

  const companyMap = new Map(companies.map((c) => [c.id, c.name]));
  const searchFiltered = contacts.filter((c) => !search || c.name.toLowerCase().includes(search.toLowerCase()) || c.email?.toLowerCase().includes(search.toLowerCase()) || c.designation?.toLowerCase().includes(search.toLowerCase()));
  const filtered = applyFilters(searchFiltered, filters, companies);
  const activeFilterCount = countActiveFilters(filters);

  const toggleSelection = (id: number) => {
    const next = new Set(selectedIds);
    next.has(id) ? next.delete(id) : next.add(id);
    setSelectedIds(next);
  };

  const toggleAll = () => {
    if (selectedIds.size === filtered.length) setSelectedIds(new Set());
    else setSelectedIds(new Set(filtered.map(c => c.id)));
  };

  const handleExport = async () => {
    const data = await fetch("/api/contacts/export").then(r => r.json());
    const csv = convertToCSV(data);
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "contacts.csv"; a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      const records = parseCSV(text);
      if (records.length > 0) importMutation.mutate(records);
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  return (
    <div className="p-4 space-y-4 h-full overflow-auto">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h1 className="text-lg font-semibold" data-testid="text-page-title">Contacts</h1>
          <p className="text-sm text-muted-foreground" data-testid="text-contact-count">{contacts.length} total{activeFilterCount > 0 ? ` (${filtered.length} filtered)` : ""}</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Button variant="outline" size="sm" onClick={() => setShowFilters(!showFilters)} data-testid="button-toggle-filters">
            <Filter className="h-4 w-4 mr-1" />Filters
            {activeFilterCount > 0 && <Badge variant="secondary" className="ml-1 text-[10px]" data-testid="badge-active-filters">{activeFilterCount}</Badge>}
          </Button>
          <SavedSearchSection filters={filters} setFilters={setFilters} />
          <DuplicatesDialog />
          <Button variant="outline" size="sm" onClick={handleExport} data-testid="button-export-contacts"><Download className="h-4 w-4 mr-1" />Export</Button>
          <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()} data-testid="button-import-contacts"><Upload className="h-4 w-4 mr-1" />Import</Button>
          <input ref={fileInputRef} type="file" accept=".csv" className="hidden" onChange={handleImport} />
          <CreateContactDialog onCreated={() => {}} />
        </div>
      </div>

      {showFilters && <FilterPanel filters={filters} setFilters={setFilters} companies={companies} />}

      <div className="relative">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input placeholder="Search contacts..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" data-testid="input-search-contacts" />
      </div>

      {selectedIds.size > 0 && (
        <div className="flex items-center gap-2 p-2 bg-muted rounded" data-testid="bulk-toolbar">
          <span className="text-sm font-medium">{selectedIds.size} selected</span>
          <BulkEditDialog ids={Array.from(selectedIds)} onDone={() => setSelectedIds(new Set())} />
          <Button variant="destructive" size="sm" onClick={() => bulkDeleteMutation.mutate()} disabled={bulkDeleteMutation.isPending} data-testid="button-bulk-delete"><Trash2 className="h-4 w-4 mr-1" />Delete</Button>
          <Button variant="ghost" size="sm" onClick={() => setSelectedIds(new Set())}>Clear</Button>
        </div>
      )}

      {isLoading ? (
        <div className="text-sm text-muted-foreground">Loading...</div>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            <Users className="h-8 w-8 mx-auto mb-2 opacity-40" />
            <p data-testid="text-empty-state">No contacts found</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3">
          <div className="flex items-center gap-2 px-1">
            <Checkbox checked={selectedIds.size === filtered.length && filtered.length > 0} onCheckedChange={toggleAll} data-testid="checkbox-select-all" />
            <span className="text-xs text-muted-foreground">Select All</span>
          </div>
          {filtered.map((contact) => (
            <Card key={contact.id} className="hover-elevate" data-testid={`card-contact-${contact.id}`}>
              <CardContent className="p-3">
                <div className="flex items-start gap-2">
                  <Checkbox checked={selectedIds.has(contact.id)} onCheckedChange={() => toggleSelection(contact.id)} onClick={(e) => e.stopPropagation()} className="mt-1" data-testid={`checkbox-contact-${contact.id}`} />
                  <div className="flex-1 min-w-0 cursor-pointer" onClick={() => navigate(`/crm/contacts/${contact.id}`)}>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-sm truncate" data-testid={`text-contact-name-${contact.id}`}>{contact.name}</p>
                        <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground flex-wrap">
                          {contact.email && <span className="flex items-center gap-1"><Mail className="h-3 w-3" />{contact.email}</span>}
                          {contact.designation && <span className="flex items-center gap-1"><Briefcase className="h-3 w-3" />{contact.designation}</span>}
                          {contact.companyId && companyMap.has(contact.companyId) && <span className="text-xs">{companyMap.get(contact.companyId)}</span>}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 flex-shrink-0 flex-wrap">
                        {contact.lifecycleStage && <Badge className={`text-[10px] ${lifecycleColors[contact.lifecycleStage] || ""}`} data-testid={`badge-lifecycle-${contact.id}`}>{contact.lifecycleStage}</Badge>}
                        {contact.leadScore != null && contact.leadScore > 0 && <Badge variant="outline" className="text-[10px]" data-testid={`badge-score-${contact.id}`}>{contact.leadScore}</Badge>}
                        {contact.personaType && <Badge variant="secondary" className="text-[10px]">{contact.personaType}</Badge>}
                      </div>
                    </div>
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
