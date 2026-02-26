import { useState, useRef, useCallback, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { Company, Contact, Deal, Activity, CacheDedupCandidate, SavedSearch } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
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
  DialogFooter,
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
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { useRoute, useLocation } from "wouter";
import {
  Building2,
  Plus,
  Globe,
  MapPin,
  Users as UsersIcon,
  Search,
  ArrowLeft,
  DollarSign,
  Briefcase,
  Merge,
  Pencil,
  Save,
  X,
  User,
  TrendingUp,
  Download,
  Upload,
  Trash2,
  Copy,
  Phone,
  Mail,
  Calendar,
  ClipboardList,
  StickyNote,
  CheckCircle,
  Filter,
  ChevronDown,
  ChevronUp,
  Bookmark,
  Star,
  Zap,
  Shield,
  Pin,
  PinOff,
  Sparkles,
  Loader2,
  Target,
  RefreshCw,
} from "lucide-react";

const companyFormSchema = z.object({
  name: z.string().min(1),
  domain: z.string().optional(),
  industry: z.string().optional(),
  hqCountry: z.string().optional(),
  hqCity: z.string().optional(),
  revenue: z.string().optional(),
  employeeCount: z.coerce.number().optional(),
});

type CompanyFormValues = z.infer<typeof companyFormSchema>;

function CreateCompanyDialog({ onCreated }: { onCreated: () => void }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);

  const form = useForm<CompanyFormValues>({
    resolver: zodResolver(companyFormSchema),
    defaultValues: {
      name: "",
      domain: "",
      industry: "",
      hqCountry: "",
      hqCity: "",
      revenue: "",
      employeeCount: undefined,
    },
  });

  const mutation = useMutation({
    mutationFn: async (values: CompanyFormValues) => {
      const body: Record<string, unknown> = { name: values.name };
      if (values.domain) body.domain = values.domain;
      if (values.industry) body.industry = values.industry;
      if (values.hqCountry) body.hqCountry = values.hqCountry;
      if (values.hqCity) body.hqCity = values.hqCity;
      if (values.revenue) body.revenue = values.revenue;
      if (values.employeeCount) body.employeeCount = values.employeeCount;
      await apiRequest("POST", "/api/companies", body);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/companies"] });
      toast({ title: "Company created" });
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
        <Button data-testid="button-create-company">
          <Plus className="h-4 w-4 mr-1" />
          Add Company
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Company</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit((values) => mutation.mutate(values))} className="space-y-3">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input placeholder="Company name *" {...field} data-testid="input-company-name" />
                  </FormControl>
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="domain"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input placeholder="Domain (e.g. example.com)" {...field} data-testid="input-company-domain" />
                  </FormControl>
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="industry"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input placeholder="Industry" {...field} data-testid="input-company-industry" />
                  </FormControl>
                </FormItem>
              )}
            />
            <div className="flex gap-2 flex-wrap">
              <FormField
                control={form.control}
                name="hqCountry"
                render={({ field }) => (
                  <FormItem className="flex-1">
                    <FormControl>
                      <Input placeholder="HQ Country" {...field} data-testid="input-company-country" />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="hqCity"
                render={({ field }) => (
                  <FormItem className="flex-1">
                    <FormControl>
                      <Input placeholder="HQ City" {...field} data-testid="input-company-city" />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>
            <div className="flex gap-2 flex-wrap">
              <FormField
                control={form.control}
                name="revenue"
                render={({ field }) => (
                  <FormItem className="flex-1">
                    <FormControl>
                      <Input placeholder="Revenue" {...field} data-testid="input-company-revenue" />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="employeeCount"
                render={({ field }) => (
                  <FormItem className="flex-1">
                    <FormControl>
                      <Input
                        placeholder="Employees"
                        type="number"
                        {...field}
                        value={field.value ?? ""}
                        onChange={(e) => field.onChange(e.target.value === "" ? undefined : Number(e.target.value))}
                        data-testid="input-company-employees"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>
            <Button
              type="submit"
              className="w-full"
              disabled={mutation.isPending}
              data-testid="button-submit-company"
            >
              {mutation.isPending ? "Creating..." : "Create Company"}
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

function EnhancedMergeDialog({ companyId, company }: { companyId: number; company: Company }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCompany, setSelectedCompany] = useState<Company | null>(null);
  const [fieldOverrides, setFieldOverrides] = useState<Record<string, unknown>>({});

  const { data: companies = [] } = useQuery<Company[]>({ queryKey: ["/api/companies"] });

  const mergeableCompanies = companies.filter(
    (c) => c.id !== companyId && (
      !searchTerm ||
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.domain?.toLowerCase().includes(searchTerm.toLowerCase())
    )
  );

  const mergeFields: { key: keyof Company; label: string }[] = [
    { key: "name", label: "Name" },
    { key: "domain", label: "Domain" },
    { key: "industry", label: "Industry" },
    { key: "hqCountry", label: "HQ Country" },
    { key: "hqCity", label: "HQ City" },
    { key: "revenue", label: "Revenue" },
    { key: "employeeCount", label: "Employees" },
    { key: "accountStatus", label: "Account Status" },
    { key: "region", label: "Region" },
  ];

  const handleFieldChoice = (fieldKey: string, source: "survivor" | "merged") => {
    if (!selectedCompany) return;
    if (source === "survivor") {
      const next = { ...fieldOverrides };
      delete next[fieldKey];
      setFieldOverrides(next);
    } else {
      setFieldOverrides({
        ...fieldOverrides,
        [fieldKey]: (selectedCompany as Record<string, unknown>)[fieldKey],
      });
    }
  };

  const mutation = useMutation({
    mutationFn: async () => {
      if (!selectedCompany) return;
      await apiRequest("POST", "/api/companies/merge", {
        survivorId: companyId,
        mergedId: selectedCompany.id,
        fieldOverrides: Object.keys(fieldOverrides).length > 0 ? fieldOverrides : undefined,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/companies"] });
      queryClient.invalidateQueries({ queryKey: ["/api/contacts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/deals"] });
      toast({ title: "Companies merged successfully" });
      setOpen(false);
      setSelectedCompany(null);
      setFieldOverrides({});
      setSearchTerm("");
    },
    onError: (err: Error) => {
      toast({ title: "Merge failed", description: err.message, variant: "destructive" });
    },
  });

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) { setSelectedCompany(null); setFieldOverrides({}); setSearchTerm(""); } }}>
      <DialogTrigger asChild>
        <Button variant="outline" data-testid="button-merge-company">
          <Merge className="h-4 w-4 mr-1" />
          Merge
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-auto">
        <DialogHeader>
          <DialogTitle>Merge Company</DialogTitle>
        </DialogHeader>

        {!selectedCompany ? (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">Search for a company to merge into this one.</p>
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search companies..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
                data-testid="input-merge-search"
              />
            </div>
            <div className="max-h-60 overflow-auto space-y-1">
              {mergeableCompanies.slice(0, 20).map((c) => (
                <div
                  key={c.id}
                  className="p-2 rounded-md cursor-pointer flex items-center justify-between gap-2"
                  onClick={() => setSelectedCompany(c)}
                  data-testid={`merge-pick-company-${c.id}`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium truncate">{c.name}</p>
                    <p className="text-xs text-muted-foreground truncate">{c.domain || ""}</p>
                  </div>
                  <Badge variant="outline" className="text-[10px]">ID: {c.id}</Badge>
                </div>
              ))}
              {mergeableCompanies.length === 0 && (
                <p className="text-sm text-muted-foreground py-4">No companies detected.</p>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm">
                Merging <span className="font-semibold">{selectedCompany.name}</span> into <span className="font-semibold">{company.name}</span>
              </p>
              <Button variant="ghost" size="sm" onClick={() => { setSelectedCompany(null); setFieldOverrides({}); }} data-testid="button-change-merge-target">
                Change
              </Button>
            </div>
            <Separator />
            <p className="text-xs text-muted-foreground">Choose which value to keep for each field:</p>
            <div className="space-y-3">
              {mergeFields.map(({ key, label }) => {
                const survivorVal = String((company as Record<string, unknown>)[key] ?? "—");
                const mergedVal = String((selectedCompany as Record<string, unknown>)[key] ?? "—");
                const chosen = key in fieldOverrides ? "merged" : "survivor";
                return (
                  <div key={key} className="grid grid-cols-[120px_1fr_1fr] gap-2 items-center text-sm">
                    <span className="text-muted-foreground text-xs">{label}</span>
                    <label
                      className={`flex items-center gap-2 p-1.5 rounded-md cursor-pointer ${chosen === "survivor" ? "bg-primary/10" : ""}`}
                      data-testid={`merge-field-survivor-${key}`}
                    >
                      <RadioGroup value={chosen} onValueChange={(v) => handleFieldChoice(key, v as "survivor" | "merged")}>
                        <RadioGroupItem value="survivor" />
                      </RadioGroup>
                      <span className="truncate">{survivorVal}</span>
                    </label>
                    <label
                      className={`flex items-center gap-2 p-1.5 rounded-md cursor-pointer ${chosen === "merged" ? "bg-primary/10" : ""}`}
                      data-testid={`merge-field-merged-${key}`}
                    >
                      <RadioGroup value={chosen} onValueChange={(v) => handleFieldChoice(key, v as "survivor" | "merged")}>
                        <RadioGroupItem value="merged" />
                      </RadioGroup>
                      <span className="truncate">{mergedVal}</span>
                    </label>
                  </div>
                );
              })}
            </div>
            <Button
              onClick={() => mutation.mutate()}
              disabled={mutation.isPending}
              className="w-full"
              data-testid="button-submit-merge"
            >
              {mutation.isPending ? "Merging..." : "Merge Companies"}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function BulkEditDialog({ selectedIds, onDone }: { selectedIds: number[]; onDone: () => void }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [industry, setIndustry] = useState("");
  const [accountStatus, setAccountStatus] = useState("");
  const [region, setRegion] = useState("");

  const mutation = useMutation({
    mutationFn: async () => {
      const updates: Record<string, string> = {};
      if (industry) updates.industry = industry;
      if (accountStatus) updates.accountStatus = accountStatus;
      if (region) updates.region = region;
      await apiRequest("PATCH", "/api/companies/bulk", { ids: selectedIds, updates });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/companies"] });
      toast({ title: `Updated ${selectedIds.length} companies` });
      setOpen(false);
      setIndustry("");
      setAccountStatus("");
      setRegion("");
      onDone();
    },
    onError: (err: Error) => {
      toast({ title: "Bulk edit failed", description: err.message, variant: "destructive" });
    },
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" data-testid="button-bulk-edit">
          <Pencil className="h-4 w-4 mr-1" />
          Edit Properties
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Bulk Edit ({selectedIds.length} companies)</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label className="text-xs text-muted-foreground">Industry</Label>
            <Input
              placeholder="Set industry..."
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
              data-testid="input-bulk-industry"
            />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Account Status</Label>
            <Select value={accountStatus} onValueChange={setAccountStatus}>
              <SelectTrigger data-testid="select-bulk-account-status">
                <SelectValue placeholder="Select status..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="prospect">Prospect</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
                <SelectItem value="churned">Churned</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Region</Label>
            <Input
              placeholder="Set region..."
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              data-testid="input-bulk-region"
            />
          </div>
        </div>
        <DialogFooter>
          <Button
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending || (!industry && !accountStatus && !region)}
            data-testid="button-submit-bulk-edit"
          >
            {mutation.isPending ? "Updating..." : "Apply Changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function DuplicatesDialog() {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);

  const scanMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/companies/scan-duplicates");
      return res.json();
    },
    onSuccess: (data: { scanned: number; duplicatesFound: number }) => {
      queryClient.invalidateQueries({ queryKey: ["/api/dedup-candidates", "company"] });
      toast({ title: `Scanned ${data.scanned} companies, found ${data.duplicatesFound} potential duplicates` });
    },
    onError: (err: Error) => {
      toast({ title: "Scan failed", description: err.message, variant: "destructive" });
    },
  });

  const { data: candidates = [] } = useQuery<CacheDedupCandidate[]>({
    queryKey: ["/api/dedup-candidates", "company"],
    queryFn: async () => {
      const res = await fetch("/api/dedup-candidates?entityType=company");
      return res.json();
    },
    enabled: open,
  });

  const { data: companies = [] } = useQuery<Company[]>({ queryKey: ["/api/companies"] });

  const pendingCandidates = candidates.filter((c) => c.status === "pending");

  const mergeMutation = useMutation({
    mutationFn: async ({ candidateId, survivorId, mergedId }: { candidateId: number; survivorId: number; mergedId: number }) => {
      await apiRequest("POST", "/api/companies/merge", { survivorId, mergedId });
      await apiRequest("POST", `/api/dedup-candidates/${candidateId}/resolve`, { resolution: "merged" });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/companies"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dedup-candidates", "company"] });
      toast({ title: "Companies merged" });
    },
    onError: (err: Error) => {
      toast({ title: "Merge failed", description: err.message, variant: "destructive" });
    },
  });

  const dismissMutation = useMutation({
    mutationFn: async (candidateId: number) => {
      await apiRequest("POST", `/api/dedup-candidates/${candidateId}/resolve`, { resolution: "dismissed" });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/dedup-candidates", "company"] });
      toast({ title: "Dismissed" });
    },
  });

  const getCompanyName = (id: number) => companies.find((c) => c.id === id)?.name || `Company #${id}`;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" data-testid="button-find-duplicates">
          <Copy className="h-4 w-4 mr-1" />
          Find Duplicates
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg max-h-[80vh] overflow-auto">
        <DialogHeader>
          <DialogTitle>Duplicate Companies</DialogTitle>
        </DialogHeader>
        <Button
          variant="outline"
          onClick={() => scanMutation.mutate()}
          disabled={scanMutation.isPending}
          className="w-full"
          data-testid="button-scan-duplicates"
        >
          {scanMutation.isPending ? "Scanning..." : "Scan for Duplicates"}
        </Button>
        {pendingCandidates.length === 0 ? (
          <p className="text-sm text-muted-foreground py-4" data-testid="text-no-duplicates">No pending duplicates detected.</p>
        ) : (
          <div className="space-y-3">
            {pendingCandidates.map((candidate) => (
              <Card key={candidate.id}>
                <CardContent className="p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-sm">
                      <span className="font-medium" data-testid={`text-dup-a-${candidate.id}`}>{getCompanyName(candidate.entityAId)}</span>
                      <span className="text-muted-foreground mx-2">vs</span>
                      <span className="font-medium" data-testid={`text-dup-b-${candidate.id}`}>{getCompanyName(candidate.entityBId)}</span>
                    </div>
                    <Badge variant="secondary" className="text-[10px]">
                      {Math.round((candidate.similarityScore ?? 0) * 100)}%
                    </Badge>
                  </div>
                  {candidate.matchFields && (
                    <p className="text-xs text-muted-foreground">
                      Matched on: {(candidate.matchFields as string[]).join(", ")}
                    </p>
                  )}
                  <div className="flex items-center gap-2 flex-wrap">
                    <Button
                      size="sm"
                      onClick={() => mergeMutation.mutate({
                        candidateId: candidate.id,
                        survivorId: candidate.entityAId,
                        mergedId: candidate.entityBId,
                      })}
                      disabled={mergeMutation.isPending}
                      data-testid={`button-merge-dup-${candidate.id}`}
                    >
                      <Merge className="h-3 w-3 mr-1" />
                      Merge
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => dismissMutation.mutate(candidate.id)}
                      disabled={dismissMutation.isPending}
                      data-testid={`button-dismiss-dup-${candidate.id}`}
                    >
                      Dismiss
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function AddContactDialog({ companyId }: { companyId: number }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"existing" | "new">("existing");
  const [searchTerm, setSearchTerm] = useState("");

  const { data: contacts = [] } = useQuery<Contact[]>({ queryKey: ["/api/contacts"] });
  const unlinkedContacts = contacts.filter(
    (c) => c.companyId !== companyId && (
      !searchTerm ||
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.email?.toLowerCase().includes(searchTerm.toLowerCase())
    )
  );

  const associateMutation = useMutation({
    mutationFn: async (contactId: number) => {
      await apiRequest("POST", `/api/contacts/${contactId}/associate-company`, { companyId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/contacts"] });
      toast({ title: "Contact associated" });
      setOpen(false);
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  const createForm = useForm({
    defaultValues: { name: "", email: "", designation: "" },
  });

  const createMutation = useMutation({
    mutationFn: async (values: { name: string; email: string; designation: string }) => {
      await apiRequest("POST", "/api/contacts", { ...values, companyId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/contacts"] });
      toast({ title: "Contact created and associated" });
      setOpen(false);
      createForm.reset();
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) { setSearchTerm(""); setMode("existing"); createForm.reset(); } }}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" data-testid="button-add-contact">
          <Plus className="h-3 w-3 mr-1" />
          Add Contact
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Contact</DialogTitle>
        </DialogHeader>
        <div className="flex gap-2">
          <Button
            variant={mode === "existing" ? "default" : "outline"}
            size="sm"
            onClick={() => setMode("existing")}
            data-testid="button-mode-existing-contact"
          >
            Link Existing
          </Button>
          <Button
            variant={mode === "new" ? "default" : "outline"}
            size="sm"
            onClick={() => setMode("new")}
            data-testid="button-mode-new-contact"
          >
            Create New
          </Button>
        </div>
        {mode === "existing" ? (
          <div className="space-y-2">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search contacts..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
                data-testid="input-search-contacts-to-add"
              />
            </div>
            <div className="max-h-48 overflow-auto space-y-1">
              {unlinkedContacts.slice(0, 15).map((c) => (
                <div
                  key={c.id}
                  className="p-2 rounded-md cursor-pointer flex items-center justify-between gap-2"
                  onClick={() => associateMutation.mutate(c.id)}
                  data-testid={`link-contact-${c.id}`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium truncate">{c.name}</p>
                    <p className="text-xs text-muted-foreground truncate">{c.email || ""}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <form onSubmit={createForm.handleSubmit((v) => createMutation.mutate(v))} className="space-y-3">
            <Input placeholder="Name *" {...createForm.register("name", { required: true })} data-testid="input-new-contact-name" />
            <Input placeholder="Email" {...createForm.register("email")} data-testid="input-new-contact-email" />
            <Input placeholder="Designation" {...createForm.register("designation")} data-testid="input-new-contact-designation" />
            <Button type="submit" className="w-full" disabled={createMutation.isPending} data-testid="button-create-contact">
              {createMutation.isPending ? "Creating..." : "Create Contact"}
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

function AddDealDialog({ companyId }: { companyId: number }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);

  const form = useForm({
    defaultValues: { title: "", value: "", stage: "discovery" },
  });

  const mutation = useMutation({
    mutationFn: async (values: { title: string; value: string; stage: string }) => {
      await apiRequest("POST", "/api/deals", { ...values, companyId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/deals"] });
      toast({ title: "Deal created" });
      setOpen(false);
      form.reset();
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) form.reset(); }}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" data-testid="button-add-deal">
          <Plus className="h-3 w-3 mr-1" />
          Add Deal
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create Deal</DialogTitle>
        </DialogHeader>
        <form onSubmit={form.handleSubmit((v) => mutation.mutate(v))} className="space-y-3">
          <Input placeholder="Deal title *" {...form.register("title", { required: true })} data-testid="input-deal-title" />
          <Input placeholder="Value" {...form.register("value")} data-testid="input-deal-value" />
          <Select value={form.watch("stage")} onValueChange={(v) => form.setValue("stage", v)}>
            <SelectTrigger data-testid="select-deal-stage">
              <SelectValue placeholder="Stage" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="discovery">Discovery</SelectItem>
              <SelectItem value="qualification">Qualification</SelectItem>
              <SelectItem value="proposal">Proposal</SelectItem>
              <SelectItem value="negotiation">Negotiation</SelectItem>
              <SelectItem value="closed-won">Closed Won</SelectItem>
              <SelectItem value="closed-lost">Closed Lost</SelectItem>
            </SelectContent>
          </Select>
          <Button type="submit" className="w-full" disabled={mutation.isPending} data-testid="button-create-deal">
            {mutation.isPending ? "Creating..." : "Create Deal"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ActivityTimeline({ companyId }: { companyId: number }) {
  const { toast } = useToast();

  const { data: activities = [], isLoading } = useQuery<Activity[]>({
    queryKey: ["/api/activities", { accountId: companyId }],
    queryFn: async () => {
      const res = await fetch(`/api/activities?accountId=${companyId}`);
      return res.json();
    },
  });

  const logMutation = useMutation({
    mutationFn: async (activityType: string) => {
      await apiRequest("POST", "/api/activities", {
        activityType,
        accountId: companyId,
        subject: `${activityType} logged`,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/activities", { accountId: companyId }] });
      toast({ title: "Activity logged" });
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  const pinMutation = useMutation({
    mutationFn: async ({ id, isPinned }: { id: number; isPinned: boolean }) => {
      await apiRequest("PATCH", `/api/activities/${id}/pin`, { isPinned });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/activities", { accountId: companyId }] });
    },
    onError: (err: Error) => {
      toast({ title: "Pin failed", description: err.message, variant: "destructive" });
    },
  });

  const activityTypes = [
    { type: "call", label: "Call", icon: Phone },
    { type: "email", label: "Email", icon: Mail },
    { type: "meeting", label: "Meeting", icon: Calendar },
    { type: "task", label: "Task", icon: ClipboardList },
    { type: "note", label: "Note", icon: StickyNote },
  ];

  const getActivityIcon = (type: string) => {
    const found = activityTypes.find((a) => a.type === type);
    if (found) {
      const Icon = found.icon;
      return <Icon className="h-3.5 w-3.5" />;
    }
    return <CheckCircle className="h-3.5 w-3.5" />;
  };

  const sortedActivities = useMemo(() => {
    const sorted = activities.slice().sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    const pinned = sorted.filter((a) => a.isPinned);
    const unpinned = sorted.filter((a) => !a.isPinned);
    return [...pinned, ...unpinned];
  }, [activities]);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">Activity Timeline</CardTitle>
        <div className="flex items-center gap-1 flex-wrap">
          {activityTypes.map(({ type, label, icon: Icon }) => (
            <Button
              key={type}
              size="sm"
              variant="ghost"
              onClick={() => logMutation.mutate(type)}
              disabled={logMutation.isPending}
              data-testid={`button-log-${type}`}
            >
              <Icon className="h-3.5 w-3.5 mr-1" />
              {label}
            </Button>
          ))}
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Loading activities\u2026</p>
        ) : activities.length === 0 ? (
          <p className="text-sm text-muted-foreground" data-testid="text-no-activities">No activities detected.</p>
        ) : (
          <div className="space-y-2">
            {sortedActivities.map((activity) => (
              <div
                key={activity.id}
                className={`flex items-start gap-2 p-2 rounded-md text-sm ${activity.isPinned ? "bg-muted/50" : ""}`}
                data-testid={`activity-${activity.id}`}
              >
                <div className="mt-0.5 text-muted-foreground">{getActivityIcon(activity.activityType)}</div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1 flex-wrap">
                    <p className="font-medium text-sm">{activity.subject || activity.activityType}</p>
                    {activity.isPinned && (
                      <Badge variant="secondary" className="text-[10px]" data-testid={`badge-pinned-${activity.id}`}>
                        <Pin className="h-2.5 w-2.5 mr-0.5" />
                        Pinned
                      </Badge>
                    )}
                  </div>
                  {activity.notes && <p className="text-xs text-muted-foreground mt-0.5">{activity.notes}</p>}
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {new Date(activity.createdAt).toLocaleString()}
                  </p>
                </div>
                <div className="flex items-center gap-1 flex-shrink-0">
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => pinMutation.mutate({ id: activity.id, isPinned: !activity.isPinned })}
                    disabled={pinMutation.isPending}
                    data-testid={`button-pin-activity-${activity.id}`}
                    className="toggle-elevate"
                  >
                    {activity.isPinned ? <PinOff className="h-3.5 w-3.5" /> : <Pin className="h-3.5 w-3.5" />}
                  </Button>
                  <Badge variant="outline" className="text-[10px]">{activity.activityType}</Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function CompanyDetailView({ companyId }: { companyId: number }) {
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const [editing, setEditing] = useState(false);
  const [qualifyResult, setQualifyResult] = useState<{ status: string; reasoning: string; score: number } | null>(null);
  const [enrichResult, setEnrichResult] = useState<{ enriched: boolean; fieldsUpdated?: string[]; message?: string } | null>(null);

  const { data: companies = [] } = useQuery<Company[]>({ queryKey: ["/api/companies"] });
  const { data: contacts = [] } = useQuery<Contact[]>({ queryKey: ["/api/contacts"] });
  const { data: deals = [] } = useQuery<Deal[]>({ queryKey: ["/api/deals"] });

  const company = companies.find((c) => c.id === companyId);
  const associatedContacts = contacts.filter((c) => c.companyId === companyId);
  const associatedDeals = deals.filter((d) => d.companyId === companyId);

  const editForm = useForm<CompanyFormValues>({
    resolver: zodResolver(companyFormSchema),
    defaultValues: {
      name: company?.name ?? "",
      domain: company?.domain ?? "",
      industry: company?.industry ?? "",
      hqCountry: company?.hqCountry ?? "",
      hqCity: company?.hqCity ?? "",
      revenue: company?.revenue ?? "",
      employeeCount: company?.employeeCount ?? undefined,
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (values: CompanyFormValues) => {
      await apiRequest("PATCH", `/api/companies/${companyId}`, values);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/companies"] });
      toast({ title: "Company updated" });
      setEditing(false);
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  const scoreMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/companies/${companyId}/score`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/companies"] });
      toast({ title: "Account scored" });
    },
    onError: (err: Error) => {
      toast({ title: "Scoring failed", description: err.message, variant: "destructive" });
    },
  });

  const qualifyMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/companies/${companyId}/qualify`);
      return res.json();
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/companies"] });
      setQualifyResult({ status: data.qualificationStatus, reasoning: data.reasoning || "", score: data.accountScore || 0 });
      toast({ title: "Qualification complete" });
    },
    onError: (err: Error) => {
      toast({ title: "Qualification failed", description: err.message, variant: "destructive" });
    },
  });

  const enrichMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/companies/${companyId}/enrich`);
      return res.json();
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/companies"] });
      setEnrichResult(data);
      toast({ title: data.enriched ? "Company enriched" : "No new data found" });
    },
    onError: (err: Error) => {
      toast({ title: "Enrichment failed", description: err.message, variant: "destructive" });
    },
  });

  if (!company) {
    return (
      <div className="p-4 space-y-4">
        <Button variant="ghost" onClick={() => navigate("/crm/companies")} data-testid="button-back">
          <ArrowLeft className="h-4 w-4 mr-1" />
          Back
        </Button>
        <p className="text-muted-foreground">Company not found</p>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-4 h-full overflow-auto">
      <div className="flex items-center gap-2 flex-wrap">
        <Button variant="ghost" onClick={() => navigate("/crm/companies")} data-testid="button-back">
          <ArrowLeft className="h-4 w-4 mr-1" />
          Back
        </Button>
      </div>

      <div className="flex items-start justify-between gap-2 flex-wrap">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-bold font-heading" data-testid="text-company-detail-name">{company.name}</h1>
            {company.accountScore != null && (
              <Badge variant="secondary" data-testid="badge-account-score">
                <Star className="h-3 w-3 mr-0.5" />
                Score: {company.accountScore}
              </Badge>
            )}
            {company.qualificationStatus && (
              <Badge
                variant={company.qualificationStatus === "qualified" ? "default" : company.qualificationStatus === "unqualified" ? "destructive" : "outline"}
                data-testid="badge-qualification-status"
              >
                <Shield className="h-3 w-3 mr-0.5" />
                {company.qualificationStatus}
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-2 mt-1 flex-wrap">
            {company.industry && <Badge variant="secondary" data-testid="text-company-industry">{company.industry}</Badge>}
            {company.accountStatus && <Badge variant="outline" data-testid="text-company-status">{company.accountStatus}</Badge>}
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="outline"
            onClick={() => scoreMutation.mutate()}
            disabled={scoreMutation.isPending}
            data-testid="button-score-company"
          >
            {scoreMutation.isPending ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Star className="h-4 w-4 mr-1" />}
            Score
          </Button>
          <Button
            variant="outline"
            onClick={() => qualifyMutation.mutate()}
            disabled={qualifyMutation.isPending}
            data-testid="button-qualify-company"
          >
            {qualifyMutation.isPending ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Target className="h-4 w-4 mr-1" />}
            Qualify
          </Button>
          <Button
            variant="outline"
            onClick={() => enrichMutation.mutate()}
            disabled={enrichMutation.isPending}
            data-testid="button-enrich-company"
          >
            {enrichMutation.isPending ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Sparkles className="h-4 w-4 mr-1" />}
            Enrich
          </Button>
          <EnhancedMergeDialog companyId={companyId} company={company} />
          {!editing ? (
            <Button variant="outline" onClick={() => {
              editForm.reset({
                name: company.name,
                domain: company.domain ?? "",
                industry: company.industry ?? "",
                hqCountry: company.hqCountry ?? "",
                hqCity: company.hqCity ?? "",
                revenue: company.revenue ?? "",
                employeeCount: company.employeeCount ?? undefined,
              });
              setEditing(true);
            }} data-testid="button-edit-company">
              <Pencil className="h-4 w-4 mr-1" />
              Edit
            </Button>
          ) : (
            <Button variant="outline" onClick={() => setEditing(false)} data-testid="button-cancel-edit">
              <X className="h-4 w-4 mr-1" />
              Cancel
            </Button>
          )}
        </div>
      </div>

      {company.accountScoreFactors && (
        <Card data-testid="card-score-factors">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-1">
              <Star className="h-4 w-4" />
              Score Breakdown
            </CardTitle>
            <Badge variant="secondary" data-testid="badge-total-score">{company.accountScore ?? 0}</Badge>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {Object.entries(company.accountScoreFactors as Record<string, number>).map(([factor, points]) => (
                <div key={factor} className="flex items-center justify-between gap-2 p-1.5 rounded-md text-sm">
                  <span className="text-muted-foreground capitalize" data-testid={`text-score-factor-${factor}`}>{factor.replace(/([A-Z])/g, " $1").trim()}</span>
                  <Badge variant="outline" className="text-[10px]" data-testid={`badge-score-points-${factor}`}>+{points}</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {qualifyResult && (
        <Card data-testid="card-qualification-result">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-1">
              <Target className="h-4 w-4" />
              AI Qualification
            </CardTitle>
            <div className="flex items-center gap-2">
              <Badge
                variant={qualifyResult.status === "qualified" ? "default" : qualifyResult.status === "unqualified" ? "destructive" : "outline"}
                data-testid="badge-qualify-result-status"
              >
                {qualifyResult.status}
              </Badge>
              <Button size="icon" variant="ghost" onClick={() => setQualifyResult(null)} aria-label="Dismiss qualification result" data-testid="button-dismiss-qualify">
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground" data-testid="text-qualify-reasoning">{qualifyResult.reasoning}</p>
          </CardContent>
        </Card>
      )}

      {enrichResult && (
        <Card data-testid="card-enrichment-result">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-1">
              <Sparkles className="h-4 w-4" />
              Enrichment Results
            </CardTitle>
            <Button size="icon" variant="ghost" onClick={() => setEnrichResult(null)} aria-label="Dismiss enrichment result" data-testid="button-dismiss-enrich">
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </CardHeader>
          <CardContent>
            {enrichResult.enriched ? (
              <div className="space-y-1">
                <p className="text-sm" data-testid="text-enrich-status">Fields updated:</p>
                <div className="flex items-center gap-1 flex-wrap">
                  {enrichResult.fieldsUpdated?.map((f) => (
                    <Badge key={f} variant="secondary" className="text-[10px]" data-testid={`badge-enriched-field-${f}`}>{f}</Badge>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground" data-testid="text-enrich-no-data">{enrichResult.message || "No new data found"}</p>
            )}
          </CardContent>
        </Card>
      )}

      {editing ? (
        <Card>
          <CardContent className="p-4">
            <Form {...editForm}>
              <form onSubmit={editForm.handleSubmit((v) => updateMutation.mutate(v))} className="space-y-3">
                <FormField control={editForm.control} name="name" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl><Input {...field} data-testid="input-edit-name" /></FormControl>
                  </FormItem>
                )} />
                <FormField control={editForm.control} name="domain" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Domain</FormLabel>
                    <FormControl><Input {...field} data-testid="input-edit-domain" /></FormControl>
                  </FormItem>
                )} />
                <FormField control={editForm.control} name="industry" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Industry</FormLabel>
                    <FormControl><Input {...field} data-testid="input-edit-industry" /></FormControl>
                  </FormItem>
                )} />
                <div className="flex gap-2 flex-wrap">
                  <FormField control={editForm.control} name="hqCountry" render={({ field }) => (
                    <FormItem className="flex-1">
                      <FormLabel>HQ Country</FormLabel>
                      <FormControl><Input {...field} data-testid="input-edit-country" /></FormControl>
                    </FormItem>
                  )} />
                  <FormField control={editForm.control} name="hqCity" render={({ field }) => (
                    <FormItem className="flex-1">
                      <FormLabel>HQ City</FormLabel>
                      <FormControl><Input {...field} data-testid="input-edit-city" /></FormControl>
                    </FormItem>
                  )} />
                </div>
                <div className="flex gap-2 flex-wrap">
                  <FormField control={editForm.control} name="revenue" render={({ field }) => (
                    <FormItem className="flex-1">
                      <FormLabel>Revenue</FormLabel>
                      <FormControl><Input {...field} data-testid="input-edit-revenue" /></FormControl>
                    </FormItem>
                  )} />
                  <FormField control={editForm.control} name="employeeCount" render={({ field }) => (
                    <FormItem className="flex-1">
                      <FormLabel>Employees</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          {...field}
                          value={field.value ?? ""}
                          onChange={(e) => field.onChange(e.target.value === "" ? undefined : Number(e.target.value))}
                          data-testid="input-edit-employees"
                        />
                      </FormControl>
                    </FormItem>
                  )} />
                </div>
                <Button type="submit" disabled={updateMutation.isPending} data-testid="button-save-company">
                  <Save className="h-4 w-4 mr-1" />
                  {updateMutation.isPending ? "Saving..." : "Save Changes"}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Properties</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="grid grid-cols-2 gap-x-4 gap-y-2">
              <div>
                <span className="text-muted-foreground">Domain</span>
                <p data-testid="text-detail-domain">{company.domain || "\u2014"}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Industry</span>
                <p data-testid="text-detail-industry">{company.industry || "\u2014"}</p>
              </div>
              <div>
                <span className="text-muted-foreground">HQ Location</span>
                <p data-testid="text-detail-location">
                  {company.hqCity && company.hqCountry ? `${company.hqCity}, ${company.hqCountry}` : company.hqCountry || company.hqCity || "\u2014"}
                </p>
              </div>
              <div>
                <span className="text-muted-foreground">Revenue</span>
                <p data-testid="text-detail-revenue">{company.revenue || "\u2014"}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Employees</span>
                <p data-testid="text-detail-employees">{company.employeeCount ?? "\u2014"}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Source</span>
                <p data-testid="text-detail-source">{company.sourceSystem || "\u2014"}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-1">
              <User className="h-4 w-4" />
              Associated Contacts
            </CardTitle>
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="text-xs">{associatedContacts.length}</Badge>
              <AddContactDialog companyId={companyId} />
            </div>
          </CardHeader>
          <CardContent>
            {associatedContacts.length === 0 ? (
              <p className="text-sm text-muted-foreground" data-testid="text-no-contacts">No contacts linked</p>
            ) : (
              <div className="space-y-2">
                {associatedContacts.map((contact) => (
                  <div
                    key={contact.id}
                    className="flex items-center justify-between gap-2 p-2 rounded-md cursor-pointer"
                    onClick={() => navigate(`/crm/contacts/${contact.id}`)}
                    data-testid={`card-contact-${contact.id}`}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium truncate" data-testid={`text-contact-name-${contact.id}`}>{contact.name}</p>
                      <p className="text-xs text-muted-foreground truncate">{contact.email || contact.designation || ""}</p>
                    </div>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      {contact.lifecycleStage && <Badge variant="outline" className="text-[10px]">{contact.lifecycleStage}</Badge>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-1">
              <TrendingUp className="h-4 w-4" />
              Associated Deals
            </CardTitle>
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="text-xs">{associatedDeals.length}</Badge>
              <AddDealDialog companyId={companyId} />
            </div>
          </CardHeader>
          <CardContent>
            {associatedDeals.length === 0 ? (
              <p className="text-sm text-muted-foreground" data-testid="text-no-deals">No deals linked</p>
            ) : (
              <div className="space-y-2">
                {associatedDeals.map((deal) => (
                  <div
                    key={deal.id}
                    className="flex items-center justify-between gap-2 p-2 rounded-md cursor-pointer"
                    onClick={() => navigate(`/crm/deals/${deal.id}`)}
                    data-testid={`card-deal-${deal.id}`}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium truncate" data-testid={`text-deal-title-${deal.id}`}>{deal.title}</p>
                      <p className="text-xs text-muted-foreground">{deal.stage}</p>
                    </div>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      {deal.value && (
                        <Badge variant="outline" className="text-[10px]">
                          <DollarSign className="h-3 w-3 mr-0.5" />
                          {deal.value}
                        </Badge>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <ActivityTimeline companyId={companyId} />
    </div>
  );
}

interface CompanyFilters {
  industry: string;
  employeeMin: string;
  employeeMax: string;
  revenueMin: string;
  revenueMax: string;
  accountStatus: string;
  region: string;
  hqCountry: string;
  foundedYearMin: string;
  foundedYearMax: string;
  hasDomain: boolean | null;
}

const emptyFilters: CompanyFilters = {
  industry: "",
  employeeMin: "",
  employeeMax: "",
  revenueMin: "",
  revenueMax: "",
  accountStatus: "",
  region: "",
  hqCountry: "",
  foundedYearMin: "",
  foundedYearMax: "",
  hasDomain: null,
};

function getActiveFilterCount(filters: CompanyFilters): number {
  let count = 0;
  if (filters.industry) count++;
  if (filters.employeeMin || filters.employeeMax) count++;
  if (filters.revenueMin || filters.revenueMax) count++;
  if (filters.accountStatus) count++;
  if (filters.region) count++;
  if (filters.hqCountry) count++;
  if (filters.foundedYearMin || filters.foundedYearMax) count++;
  if (filters.hasDomain !== null) count++;
  return count;
}

function applyFilters(companies: Company[], filters: CompanyFilters): Company[] {
  return companies.filter((c) => {
    if (filters.industry && !c.industry?.toLowerCase().includes(filters.industry.toLowerCase())) return false;
    if (filters.employeeMin && (c.employeeCount == null || c.employeeCount < Number(filters.employeeMin))) return false;
    if (filters.employeeMax && (c.employeeCount == null || c.employeeCount > Number(filters.employeeMax))) return false;
    if (filters.revenueMin && (c.annualRevenue == null || c.annualRevenue < Number(filters.revenueMin))) return false;
    if (filters.revenueMax && (c.annualRevenue == null || c.annualRevenue > Number(filters.revenueMax))) return false;
    if (filters.accountStatus && c.accountStatus !== filters.accountStatus) return false;
    if (filters.region && !c.region?.toLowerCase().includes(filters.region.toLowerCase())) return false;
    if (filters.hqCountry && !c.hqCountry?.toLowerCase().includes(filters.hqCountry.toLowerCase())) return false;
    if (filters.foundedYearMin && (c.foundedYear == null || c.foundedYear < Number(filters.foundedYearMin))) return false;
    if (filters.foundedYearMax && (c.foundedYear == null || c.foundedYear > Number(filters.foundedYearMax))) return false;
    if (filters.hasDomain === true && !c.domain) return false;
    if (filters.hasDomain === false && c.domain) return false;
    return true;
  });
}

function CompanyListView() {
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [, navigate] = useLocation();
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [importResult, setImportResult] = useState<{ created: number; updated: number; skipped: number; total: number } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [moreFiltersOpen, setMoreFiltersOpen] = useState(false);
  const [filters, setFilters] = useState<CompanyFilters>({ ...emptyFilters });
  const [saveSearchOpen, setSaveSearchOpen] = useState(false);
  const [saveSearchName, setSaveSearchName] = useState("");

  const { data: companies = [], isLoading } = useQuery<Company[]>({
    queryKey: ["/api/companies"],
  });

  const { data: savedSearches = [] } = useQuery<SavedSearch[]>({
    queryKey: ["/api/saved-searches", "company"],
    queryFn: async () => {
      const res = await fetch("/api/saved-searches?entityType=company");
      return res.json();
    },
  });

  const saveSearchMutation = useMutation({
    mutationFn: async (name: string) => {
      await apiRequest("POST", "/api/saved-searches", {
        name,
        entityType: "company",
        filterCriteria: filters,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/saved-searches", "company"] });
      toast({ title: "Search saved" });
      setSaveSearchOpen(false);
      setSaveSearchName("");
    },
    onError: (err: Error) => {
      toast({ title: "Save failed", description: err.message, variant: "destructive" });
    },
  });

  const activeFilterCount = getActiveFilterCount(filters);

  const searchFiltered = companies.filter((c) =>
    !search || c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.industry?.toLowerCase().includes(search.toLowerCase()) ||
    c.domain?.toLowerCase().includes(search.toLowerCase())
  );

  const filtered = applyFilters(searchFiltered, filters);

  const allFilteredSelected = filtered.length > 0 && filtered.every((c) => selectedIds.includes(c.id));

  const toggleSelect = useCallback((id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }, []);

  const toggleSelectAll = useCallback(() => {
    if (allFilteredSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filtered.map((c) => c.id));
    }
  }, [allFilteredSelected, filtered]);

  const handleExport = useCallback(async () => {
    try {
      const res = await fetch("/api/companies/export");
      const rows: Company[] = await res.json();
      if (rows.length === 0) {
        toast({ title: "No companies to export" });
        return;
      }
      const headers = ["id", "name", "domain", "industry", "hqCountry", "hqCity", "revenue", "employeeCount", "accountStatus", "region", "sourceSystem"];
      const csvRows = [headers.join(",")];
      for (const row of rows) {
        const vals = headers.map((h) => {
          const val = (row as Record<string, unknown>)[h];
          const str = val == null ? "" : String(val);
          return str.includes(",") || str.includes('"') ? `"${str.replace(/"/g, '""')}"` : str;
        });
        csvRows.push(vals.join(","));
      }
      const blob = new Blob([csvRows.join("\n")], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "companies.csv";
      a.click();
      URL.revokeObjectURL(url);
      toast({ title: `Exported ${rows.length} companies` });
    } catch (err: any) {
      toast({ title: "Export failed", description: err.message, variant: "destructive" });
    }
  }, [toast]);

  const handleImportFile = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const lines = text.split("\n").filter((l) => l.trim());
      if (lines.length < 2) {
        toast({ title: "CSV must have a header row and at least one data row", variant: "destructive" });
        return;
      }
      const headers = lines[0].split(",").map((h) => h.trim().replace(/^"|"$/g, ""));
      const records: Record<string, string>[] = [];
      for (let i = 1; i < lines.length; i++) {
        const vals = lines[i].split(",").map((v) => v.trim().replace(/^"|"$/g, ""));
        const rec: Record<string, string> = {};
        headers.forEach((h, idx) => {
          if (vals[idx]) rec[h] = vals[idx];
        });
        if (rec.name) records.push(rec);
      }
      const res = await apiRequest("POST", "/api/companies/import", { records });
      const result = await res.json();
      setImportResult(result);
      queryClient.invalidateQueries({ queryKey: ["/api/companies"] });
      toast({ title: `Import complete: ${result.created} created, ${result.updated} updated, ${result.skipped} skipped` });
    } catch (err: any) {
      toast({ title: "Import failed", description: err.message, variant: "destructive" });
    }
    if (fileInputRef.current) fileInputRef.current.value = "";
  }, [toast]);

  const bulkDeleteMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/companies/bulk-delete", { ids: selectedIds });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/companies"] });
      toast({ title: `Deleted ${selectedIds.length} companies` });
      setSelectedIds([]);
    },
    onError: (err: Error) => {
      toast({ title: "Delete failed", description: err.message, variant: "destructive" });
    },
  });

  const loadSavedSearch = (ss: SavedSearch) => {
    const criteria = ss.filterCriteria as unknown as CompanyFilters;
    setFilters({ ...emptyFilters, ...criteria });
    setShowFilters(true);
    toast({ title: `Loaded: ${ss.name}` });
  };

  return (
    <div className="p-4 space-y-4 h-full overflow-auto">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold font-heading" data-testid="text-page-title">Companies</h1>
          <p className="text-sm text-muted-foreground" data-testid="text-company-count">{companies.length} total</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Button variant="outline" onClick={handleExport} data-testid="button-export-csv">
            <Download className="h-4 w-4 mr-1" />
            Export
          </Button>
          <Button variant="outline" onClick={() => fileInputRef.current?.click()} data-testid="button-import-csv">
            <Upload className="h-4 w-4 mr-1" />
            Import
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            className="hidden"
            onChange={handleImportFile}
            data-testid="input-import-file"
          />
          <DuplicatesDialog />
          <CreateCompanyDialog onCreated={() => {}} />
        </div>
      </div>

      {importResult && (
        <Card>
          <CardContent className="p-3 flex items-center justify-between gap-2 flex-wrap">
            <div className="text-sm" data-testid="text-import-result">
              Import results: {importResult.created} created, {importResult.updated} updated, {importResult.skipped} skipped (total: {importResult.total})
            </div>
            <Button size="sm" variant="ghost" onClick={() => setImportResult(null)} data-testid="button-dismiss-import">
              <X className="h-4 w-4" />
            </Button>
          </CardContent>
        </Card>
      )}

      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search companies..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
            data-testid="input-search-companies"
          />
        </div>
        <Button
          variant="outline"
          onClick={() => setShowFilters(!showFilters)}
          data-testid="button-toggle-filters"
        >
          <Filter className="h-4 w-4 mr-1" />
          Filters
          {activeFilterCount > 0 && (
            <Badge variant="secondary" className="ml-1 text-[10px]" data-testid="badge-filter-count">
              {activeFilterCount}
            </Badge>
          )}
        </Button>
        {savedSearches.length > 0 && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" data-testid="button-load-saved-search">
                <Bookmark className="h-4 w-4 mr-1" />
                Saved
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {savedSearches.map((ss) => (
                <DropdownMenuItem key={ss.id} onClick={() => loadSavedSearch(ss)} data-testid={`saved-search-${ss.id}`}>
                  {ss.name}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        {activeFilterCount > 0 && (
          <Button
            variant="outline"
            onClick={() => setSaveSearchOpen(true)}
            data-testid="button-save-search"
          >
            <Save className="h-4 w-4 mr-1" />
            Save Search
          </Button>
        )}
      </div>

      {showFilters && (
        <Card data-testid="panel-filters">
          <CardContent className="p-3 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium">Filters</span>
              {activeFilterCount > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setFilters({ ...emptyFilters })}
                  data-testid="button-clear-all-filters"
                >
                  <X className="h-3.5 w-3.5 mr-1" />
                  Clear All
                </Button>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <Label className="text-xs text-muted-foreground">Industry</Label>
                <Input
                  placeholder="Filter by industry..."
                  value={filters.industry}
                  onChange={(e) => setFilters({ ...filters, industry: e.target.value })}
                  data-testid="input-filter-industry"
                />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Account Status</Label>
                <Select
                  value={filters.accountStatus}
                  onValueChange={(v) => setFilters({ ...filters, accountStatus: v === "_all" ? "" : v })}
                >
                  <SelectTrigger data-testid="select-filter-account-status">
                    <SelectValue placeholder="Any status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="_all">Any status</SelectItem>
                    <SelectItem value="prospect">Prospect</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="churned">Churned</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Region</Label>
                <Input
                  placeholder="Filter by region..."
                  value={filters.region}
                  onChange={(e) => setFilters({ ...filters, region: e.target.value })}
                  data-testid="input-filter-region"
                />
              </div>
            </div>
            <Collapsible open={moreFiltersOpen} onOpenChange={setMoreFiltersOpen}>
              <CollapsibleTrigger asChild>
                <Button variant="ghost" size="sm" className="w-full" data-testid="button-more-filters">
                  {moreFiltersOpen ? <ChevronUp className="h-3.5 w-3.5 mr-1" /> : <ChevronDown className="h-3.5 w-3.5 mr-1" />}
                  {moreFiltersOpen ? "Less Filters" : "More Filters"}
                </Button>
              </CollapsibleTrigger>
              <CollapsibleContent className="space-y-3 pt-2">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <Label className="text-xs text-muted-foreground">HQ Country</Label>
                    <Input
                      placeholder="Filter by country..."
                      value={filters.hqCountry}
                      onChange={(e) => setFilters({ ...filters, hqCountry: e.target.value })}
                      data-testid="input-filter-hq-country"
                    />
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Employee Count Range</Label>
                    <div className="flex items-center gap-2">
                      <Input
                        placeholder="Min"
                        type="number"
                        value={filters.employeeMin}
                        onChange={(e) => setFilters({ ...filters, employeeMin: e.target.value })}
                        data-testid="input-filter-employee-min"
                      />
                      <span className="text-xs text-muted-foreground">-</span>
                      <Input
                        placeholder="Max"
                        type="number"
                        value={filters.employeeMax}
                        onChange={(e) => setFilters({ ...filters, employeeMax: e.target.value })}
                        data-testid="input-filter-employee-max"
                      />
                    </div>
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Revenue Range</Label>
                    <div className="flex items-center gap-2">
                      <Input
                        placeholder="Min"
                        type="number"
                        value={filters.revenueMin}
                        onChange={(e) => setFilters({ ...filters, revenueMin: e.target.value })}
                        data-testid="input-filter-revenue-min"
                      />
                      <span className="text-xs text-muted-foreground">-</span>
                      <Input
                        placeholder="Max"
                        type="number"
                        value={filters.revenueMax}
                        onChange={(e) => setFilters({ ...filters, revenueMax: e.target.value })}
                        data-testid="input-filter-revenue-max"
                      />
                    </div>
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Founded Year Range</Label>
                    <div className="flex items-center gap-2">
                      <Input
                        placeholder="From"
                        type="number"
                        value={filters.foundedYearMin}
                        onChange={(e) => setFilters({ ...filters, foundedYearMin: e.target.value })}
                        data-testid="input-filter-founded-year-min"
                      />
                      <span className="text-xs text-muted-foreground">-</span>
                      <Input
                        placeholder="To"
                        type="number"
                        value={filters.foundedYearMax}
                        onChange={(e) => setFilters({ ...filters, foundedYearMax: e.target.value })}
                        data-testid="input-filter-founded-year-max"
                      />
                    </div>
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Has Domain</Label>
                    <Select
                      value={filters.hasDomain === null ? "_any" : filters.hasDomain ? "yes" : "no"}
                      onValueChange={(v) => setFilters({ ...filters, hasDomain: v === "_any" ? null : v === "yes" })}
                    >
                      <SelectTrigger data-testid="select-filter-has-domain">
                        <SelectValue placeholder="Any" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="_any">Any</SelectItem>
                        <SelectItem value="yes">Yes</SelectItem>
                        <SelectItem value="no">No</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CollapsibleContent>
            </Collapsible>
          </CardContent>
        </Card>
      )}

      <Dialog open={saveSearchOpen} onOpenChange={setSaveSearchOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Save Search</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <Input
              placeholder="Search name..."
              value={saveSearchName}
              onChange={(e) => setSaveSearchName(e.target.value)}
              data-testid="input-save-search-name"
            />
          </div>
          <DialogFooter>
            <Button
              onClick={() => saveSearchMutation.mutate(saveSearchName)}
              disabled={!saveSearchName.trim() || saveSearchMutation.isPending}
              data-testid="button-submit-save-search"
            >
              {saveSearchMutation.isPending ? "Saving..." : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {selectedIds.length > 0 && (
        <Card>
          <CardContent className="p-3 flex items-center justify-between gap-2 flex-wrap">
            <span className="text-sm font-medium" data-testid="text-selected-count">{selectedIds.length} selected</span>
            <div className="flex items-center gap-2 flex-wrap">
              <BulkEditDialog selectedIds={selectedIds} onDone={() => setSelectedIds([])} />
              <Button
                variant="destructive"
                size="sm"
                onClick={() => bulkDeleteMutation.mutate()}
                disabled={bulkDeleteMutation.isPending}
                data-testid="button-bulk-delete"
              >
                <Trash2 className="h-4 w-4 mr-1" />
                {bulkDeleteMutation.isPending ? "Deleting..." : "Delete"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {isLoading ? (
        <div className="text-sm text-muted-foreground">Loading...</div>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-muted-foreground">
            <Building2 className="h-8 w-8 mb-2 opacity-40" />
            <p data-testid="text-empty-state">No companies detected.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3">
          <div className="flex items-center gap-2 px-1">
            <Checkbox
              checked={allFilteredSelected}
              onCheckedChange={toggleSelectAll}
              data-testid="checkbox-select-all"
            />
            <span className="text-xs text-muted-foreground">Select All ({filtered.length})</span>
          </div>
          {filtered.map((company) => (
            <Card
              key={company.id}
              className="cursor-pointer"
              data-testid={`card-company-${company.id}`}
            >
              <CardContent className="p-3">
                <div className="flex items-start gap-2">
                  <div className="pt-0.5" onClick={(e) => e.stopPropagation()}>
                    <Checkbox
                      checked={selectedIds.includes(company.id)}
                      onCheckedChange={() => toggleSelect(company.id)}
                      data-testid={`checkbox-company-${company.id}`}
                    />
                  </div>
                  <div
                    className="flex items-start justify-between gap-2 min-w-0 flex-1"
                    onClick={() => navigate(`/crm/companies/${company.id}`)}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-sm truncate" data-testid={`text-company-name-${company.id}`}>{company.name}</p>
                      <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground flex-wrap">
                        {company.domain && (
                          <span className="flex items-center gap-1">
                            <Globe className="h-3 w-3" />
                            {company.domain}
                          </span>
                        )}
                        {company.hqCountry && (
                          <span className="flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {company.hqCity ? `${company.hqCity}, ` : ""}{company.hqCountry}
                          </span>
                        )}
                        {company.employeeCount && (
                          <span className="flex items-center gap-1">
                            <UsersIcon className="h-3 w-3" />
                            {company.employeeCount}
                          </span>
                        )}
                        {company.revenue && (
                          <span className="flex items-center gap-1">
                            <DollarSign className="h-3 w-3" />
                            {company.revenue}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      {company.accountScore != null && (
                        <Badge variant="secondary" className="text-[10px]" data-testid={`badge-score-${company.id}`}>
                          <Star className="h-2.5 w-2.5 mr-0.5" />
                          {company.accountScore}
                        </Badge>
                      )}
                      {company.qualificationStatus && (
                        <Badge
                          variant={company.qualificationStatus === "qualified" ? "default" : "outline"}
                          className="text-[10px]"
                          data-testid={`badge-qual-${company.id}`}
                        >
                          {company.qualificationStatus}
                        </Badge>
                      )}
                      {company.industry && <Badge variant="secondary" className="text-[10px]">{company.industry}</Badge>}
                      {company.sourceSystem && company.sourceSystem !== "manual" && (
                        <Badge variant="outline" className="text-[10px]">{company.sourceSystem}</Badge>
                      )}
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

export default function CompaniesPage() {
  const [match, params] = useRoute("/crm/companies/:id");

  if (match && params?.id) {
    return <CompanyDetailView companyId={Number(params.id)} />;
  }

  return <CompanyListView />;
}
