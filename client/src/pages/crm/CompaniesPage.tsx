import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { Company, Contact, Deal } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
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

function MergeCompanyDialog({ companyId }: { companyId: number }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [mergedId, setMergedId] = useState("");

  const mutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/companies/merge", {
        survivorId: companyId,
        mergedId: Number(mergedId),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/companies"] });
      queryClient.invalidateQueries({ queryKey: ["/api/contacts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/deals"] });
      toast({ title: "Companies merged successfully" });
      setOpen(false);
      setMergedId("");
    },
    onError: (err: Error) => {
      toast({ title: "Merge failed", description: err.message, variant: "destructive" });
    },
  });

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setMergedId(""); }}>
      <DialogTrigger asChild>
        <Button variant="outline" data-testid="button-merge-company">
          <Merge className="h-4 w-4 mr-1" />
          Merge
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Merge Company</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">
          Enter the ID of the company to merge into this one. The other company will be absorbed.
        </p>
        <Input
          placeholder="Company ID to merge"
          type="number"
          value={mergedId}
          onChange={(e) => setMergedId(e.target.value)}
          data-testid="input-merge-company-id"
        />
        <Button
          onClick={() => mutation.mutate()}
          disabled={!mergedId || mutation.isPending}
          className="w-full"
          data-testid="button-submit-merge"
        >
          {mutation.isPending ? "Merging..." : "Merge Companies"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}

function CompanyDetailView({ companyId }: { companyId: number }) {
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const [editing, setEditing] = useState(false);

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
          <h1 className="text-lg font-semibold" data-testid="text-company-detail-name">{company.name}</h1>
          <div className="flex items-center gap-2 mt-1 flex-wrap">
            {company.industry && <Badge variant="secondary" data-testid="text-company-industry">{company.industry}</Badge>}
            {company.accountStatus && <Badge variant="outline" data-testid="text-company-status">{company.accountStatus}</Badge>}
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <MergeCompanyDialog companyId={companyId} />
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
                <p data-testid="text-detail-domain">{company.domain || "—"}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Industry</span>
                <p data-testid="text-detail-industry">{company.industry || "—"}</p>
              </div>
              <div>
                <span className="text-muted-foreground">HQ Location</span>
                <p data-testid="text-detail-location">
                  {company.hqCity && company.hqCountry ? `${company.hqCity}, ${company.hqCountry}` : company.hqCountry || company.hqCity || "—"}
                </p>
              </div>
              <div>
                <span className="text-muted-foreground">Revenue</span>
                <p data-testid="text-detail-revenue">{company.revenue || "—"}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Employees</span>
                <p data-testid="text-detail-employees">{company.employeeCount ?? "—"}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Source</span>
                <p data-testid="text-detail-source">{company.sourceSystem || "—"}</p>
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
            <Badge variant="secondary" className="text-xs">{associatedContacts.length}</Badge>
          </CardHeader>
          <CardContent>
            {associatedContacts.length === 0 ? (
              <p className="text-sm text-muted-foreground" data-testid="text-no-contacts">No contacts linked</p>
            ) : (
              <div className="space-y-2">
                {associatedContacts.map((contact) => (
                  <div
                    key={contact.id}
                    className="flex items-center justify-between gap-2 p-2 rounded-md hover-elevate cursor-pointer"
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
            <Badge variant="secondary" className="text-xs">{associatedDeals.length}</Badge>
          </CardHeader>
          <CardContent>
            {associatedDeals.length === 0 ? (
              <p className="text-sm text-muted-foreground" data-testid="text-no-deals">No deals linked</p>
            ) : (
              <div className="space-y-2">
                {associatedDeals.map((deal) => (
                  <div
                    key={deal.id}
                    className="flex items-center justify-between gap-2 p-2 rounded-md hover-elevate cursor-pointer"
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
    </div>
  );
}

function CompanyListView() {
  const [search, setSearch] = useState("");
  const [, navigate] = useLocation();
  const { data: companies = [], isLoading } = useQuery<Company[]>({
    queryKey: ["/api/companies"],
  });

  const filtered = companies.filter((c) =>
    !search || c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.industry?.toLowerCase().includes(search.toLowerCase()) ||
    c.domain?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-4 space-y-4 h-full overflow-auto">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h1 className="text-lg font-semibold" data-testid="text-page-title">Companies</h1>
          <p className="text-sm text-muted-foreground" data-testid="text-company-count">{companies.length} total</p>
        </div>
        <CreateCompanyDialog onCreated={() => {}} />
      </div>

      <div className="relative">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search companies..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
          data-testid="input-search-companies"
        />
      </div>

      {isLoading ? (
        <div className="text-sm text-muted-foreground">Loading...</div>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            <Building2 className="h-8 w-8 mx-auto mb-2 opacity-40" />
            <p data-testid="text-empty-state">No companies found</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3">
          {filtered.map((company) => (
            <Card
              key={company.id}
              className="hover-elevate cursor-pointer"
              onClick={() => navigate(`/crm/companies/${company.id}`)}
              data-testid={`card-company-${company.id}`}
            >
              <CardContent className="p-3">
                <div className="flex items-start justify-between gap-2">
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
                    {company.industry && <Badge variant="secondary" className="text-[10px]">{company.industry}</Badge>}
                    {company.sourceSystem && company.sourceSystem !== "manual" && (
                      <Badge variant="outline" className="text-[10px]">{company.sourceSystem}</Badge>
                    )}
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
