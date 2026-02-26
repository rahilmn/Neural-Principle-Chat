import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { Contact, Company, Deal, Activity } from "@shared/schema";
import { PERSONA_TYPES } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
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
} from "lucide-react";

const LIFECYCLE_STAGES = ["lead", "mql", "sql", "opportunity", "customer", "evangelist"] as const;

const lifecycleColors: Record<string, string> = {
  lead: "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200",
  mql: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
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

function CreateContactDialog({ onCreated }: { onCreated: () => void }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);

  const form = useForm<ContactFormValues>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: {
      name: "",
      email: "",
      designation: "",
      department: "",
      personaType: "",
      companyId: undefined,
      phone: "",
    },
  });

  const { data: companies = [] } = useQuery<Company[]>({
    queryKey: ["/api/companies"],
  });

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
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) form.reset(); }}>
      <DialogTrigger asChild>
        <Button data-testid="button-create-contact">
          <Plus className="h-4 w-4 mr-1" />
          Add Contact
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Contact</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit((values) => mutation.mutate(values))} className="space-y-3">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input placeholder="Full name *" {...field} data-testid="input-contact-name" />
                  </FormControl>
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input placeholder="Email" type="email" {...field} data-testid="input-contact-email" />
                  </FormControl>
                </FormItem>
              )}
            />
            <div className="flex gap-2 flex-wrap">
              <FormField
                control={form.control}
                name="designation"
                render={({ field }) => (
                  <FormItem className="flex-1">
                    <FormControl>
                      <Input placeholder="Designation/Title" {...field} data-testid="input-contact-designation" />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="department"
                render={({ field }) => (
                  <FormItem className="flex-1">
                    <FormControl>
                      <Input placeholder="Department" {...field} data-testid="input-contact-department" />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="personaType"
              render={({ field }) => (
                <FormItem>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger data-testid="select-contact-persona">
                        <SelectValue placeholder="Persona type" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {PERSONA_TYPES.map((p) => (
                        <SelectItem key={p} value={p}>{p}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="companyId"
              render={({ field }) => (
                <FormItem>
                  <Select value={field.value ? String(field.value) : ""} onValueChange={(v) => field.onChange(v ? Number(v) : undefined)}>
                    <FormControl>
                      <SelectTrigger data-testid="select-contact-company">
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
              name="phone"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input placeholder="Phone" {...field} data-testid="input-contact-phone" />
                  </FormControl>
                </FormItem>
              )}
            />
            <Button
              type="submit"
              className="w-full"
              disabled={mutation.isPending}
              data-testid="button-submit-contact"
            >
              {mutation.isPending ? "Creating..." : "Create Contact"}
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

function MergeContactDialog({ contactId }: { contactId: number }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [mergedId, setMergedId] = useState("");

  const mutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/contacts/merge", {
        survivorId: contactId,
        mergedId: Number(mergedId),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/contacts"] });
      toast({ title: "Contacts merged successfully" });
      setOpen(false);
      setMergedId("");
    },
    onError: (err: Error) => {
      toast({ title: "Merge failed", description: err.message, variant: "destructive" });
    },
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" data-testid="button-merge-contact">
          <Merge className="h-4 w-4 mr-1" />
          Merge
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Merge Contact</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">
          Enter the ID of the contact to merge into this one. The other contact will be deactivated and its data merged.
        </p>
        <Input
          placeholder="Contact ID to merge"
          type="number"
          value={mergedId}
          onChange={(e) => setMergedId(e.target.value)}
          data-testid="input-merge-contact-id"
        />
        <Button
          onClick={() => mutation.mutate()}
          disabled={!mergedId || mutation.isPending}
          data-testid="button-confirm-merge"
        >
          {mutation.isPending ? "Merging..." : "Merge Contacts"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}

function ContactDetailView({ contactId }: { contactId: number }) {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [isEditing, setIsEditing] = useState(false);

  const { data: contacts = [] } = useQuery<Contact[]>({
    queryKey: ["/api/contacts"],
  });
  const { data: companies = [] } = useQuery<Company[]>({
    queryKey: ["/api/companies"],
  });
  const { data: deals = [] } = useQuery<Deal[]>({
    queryKey: ["/api/deals"],
  });
  const { data: allActivities = [] } = useQuery<Activity[]>({
    queryKey: ["/api/activities"],
  });

  const contact = contacts.find((c) => c.id === contactId);
  const company = contact?.companyId ? companies.find((c) => c.id === contact.companyId) : null;
  const contactActivities = allActivities.filter((a) => a.contactId === contactId);
  const linkedDeals = deals.filter((d) => d.companyId === contact?.companyId && contact?.companyId);

  const editForm = useForm<EditContactValues>({
    resolver: zodResolver(editContactSchema),
    defaultValues: {
      name: contact?.name || "",
      email: contact?.email || "",
      phone: contact?.phone || "",
      designation: contact?.designation || "",
      department: contact?.department || "",
      personaType: contact?.personaType || "",
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (values: EditContactValues) => {
      await apiRequest("PATCH", `/api/contacts/${contactId}`, values);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/contacts"] });
      toast({ title: "Contact updated" });
      setIsEditing(false);
    },
    onError: (err: Error) => {
      toast({ title: "Update failed", description: err.message, variant: "destructive" });
    },
  });

  if (!contact) {
    return (
      <div className="p-4">
        <Button variant="ghost" onClick={() => navigate("/crm/contacts")} data-testid="button-back-to-contacts">
          <ArrowLeft className="h-4 w-4 mr-1" />
          Back
        </Button>
        <p className="text-muted-foreground mt-4" data-testid="text-contact-not-found">Contact not found</p>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-4 h-full overflow-auto">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          <Button variant="ghost" size="sm" onClick={() => navigate("/crm/contacts")} data-testid="button-back-to-contacts">
            <ArrowLeft className="h-4 w-4 mr-1" />
            Back
          </Button>
          <h1 className="text-lg font-semibold" data-testid="text-contact-detail-name">{contact.name}</h1>
          {contact.lifecycleStage && (
            <Badge className={lifecycleColors[contact.lifecycleStage] || ""} data-testid="badge-lifecycle-stage">
              {contact.lifecycleStage}
            </Badge>
          )}
          {contact.leadScore != null && contact.leadScore > 0 && (
            <Badge variant="outline" data-testid="badge-lead-score">
              Score: {contact.leadScore}
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <MergeContactDialog contactId={contactId} />
          {!isEditing && (
            <Button variant="outline" size="sm" onClick={() => {
              editForm.reset({
                name: contact.name,
                email: contact.email || "",
                phone: contact.phone || "",
                designation: contact.designation || "",
                department: contact.department || "",
                personaType: contact.personaType || "",
              });
              setIsEditing(true);
            }} data-testid="button-edit-contact">
              Edit
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-1 space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Properties</CardTitle>
              {isEditing && (
                <Button
                  size="sm"
                  onClick={editForm.handleSubmit((v) => updateMutation.mutate(v))}
                  disabled={updateMutation.isPending}
                  data-testid="button-save-contact"
                >
                  <Save className="h-4 w-4 mr-1" />
                  {updateMutation.isPending ? "Saving..." : "Save"}
                </Button>
              )}
            </CardHeader>
            <CardContent className="space-y-3">
              {isEditing ? (
                <Form {...editForm}>
                  <div className="space-y-3">
                    <FormField
                      control={editForm.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs text-muted-foreground">Name</FormLabel>
                          <FormControl>
                            <Input {...field} data-testid="input-edit-name" />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={editForm.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs text-muted-foreground">Email</FormLabel>
                          <FormControl>
                            <Input type="email" {...field} data-testid="input-edit-email" />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={editForm.control}
                      name="phone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs text-muted-foreground">Phone</FormLabel>
                          <FormControl>
                            <Input {...field} data-testid="input-edit-phone" />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={editForm.control}
                      name="designation"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs text-muted-foreground">Designation</FormLabel>
                          <FormControl>
                            <Input {...field} data-testid="input-edit-designation" />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={editForm.control}
                      name="department"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs text-muted-foreground">Department</FormLabel>
                          <FormControl>
                            <Input {...field} data-testid="input-edit-department" />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={editForm.control}
                      name="personaType"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs text-muted-foreground">Persona Type</FormLabel>
                          <Select value={field.value} onValueChange={field.onChange}>
                            <FormControl>
                              <SelectTrigger data-testid="select-edit-persona">
                                <SelectValue placeholder="Select persona" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {PERSONA_TYPES.map((p) => (
                                <SelectItem key={p} value={p}>{p}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </FormItem>
                      )}
                    />
                    <Button variant="ghost" size="sm" onClick={() => setIsEditing(false)} data-testid="button-cancel-edit">
                      Cancel
                    </Button>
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
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Building2 className="h-4 w-4" />
                Associations
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {company ? (
                <div className="text-sm" data-testid="text-associated-company">
                  <span className="text-muted-foreground">Company: </span>
                  <span className="font-medium">{company.name}</span>
                  {company.industry && (
                    <Badge variant="secondary" className="ml-2 text-[10px]">{company.industry}</Badge>
                  )}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground" data-testid="text-no-company">No company linked</p>
              )}

              <div>
                <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1">
                  <DollarSign className="h-3 w-3" />
                  Linked Deals ({linkedDeals.length})
                </p>
                {linkedDeals.length === 0 ? (
                  <p className="text-xs text-muted-foreground" data-testid="text-no-deals">No deals found</p>
                ) : (
                  <div className="space-y-1">
                    {linkedDeals.map((deal) => (
                      <div
                        key={deal.id}
                        className="flex items-center justify-between gap-2 text-xs p-1.5 rounded-md bg-muted/50"
                        data-testid={`text-deal-${deal.id}`}
                      >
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
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-2">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Activity Timeline</CardTitle>
            </CardHeader>
            <CardContent>
              {contactActivities.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4" data-testid="text-no-activities">
                  No activities recorded
                </p>
              ) : (
                <div className="space-y-3">
                  {contactActivities
                    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                    .map((activity) => {
                      const IconComponent = activityIcons[activity.activityType] || StickyNote;
                      return (
                        <div
                          key={activity.id}
                          className="flex gap-3 p-3 rounded-md bg-muted/30"
                          data-testid={`card-activity-${activity.id}`}
                        >
                          <div className="flex-shrink-0 mt-0.5">
                            <div className="p-1.5 rounded-md bg-muted">
                              <IconComponent className="h-4 w-4" />
                            </div>
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-sm font-medium">{activity.subject || activity.activityType}</span>
                                <Badge variant="secondary" className="text-[10px]">{activity.activityType}</Badge>
                              </div>
                              <span className="text-xs text-muted-foreground">
                                {new Date(activity.createdAt).toLocaleDateString()}
                              </span>
                            </div>
                            {activity.notes && (
                              <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{activity.notes}</p>
                            )}
                            {activity.outcome && (
                              <Badge variant="outline" className="text-[10px] mt-1">{activity.outcome}</Badge>
                            )}
                            {activity.durationSeconds && (
                              <span className="text-xs text-muted-foreground ml-2">
                                {Math.round(activity.durationSeconds / 60)} min
                              </span>
                            )}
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

export default function ContactsPage() {
  const [match, params] = useRoute("/crm/contacts/:id");
  const [, navigate] = useLocation();
  const [search, setSearch] = useState("");

  const { data: contacts = [], isLoading } = useQuery<Contact[]>({
    queryKey: ["/api/contacts"],
  });
  const { data: companies = [] } = useQuery<Company[]>({
    queryKey: ["/api/companies"],
  });

  if (match && params?.id) {
    return <ContactDetailView contactId={Number(params.id)} />;
  }

  const companyMap = new Map(companies.map((c) => [c.id, c.name]));

  const filtered = contacts.filter((c) =>
    !search || c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.email?.toLowerCase().includes(search.toLowerCase()) ||
    c.designation?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-4 space-y-4 h-full overflow-auto">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h1 className="text-lg font-semibold" data-testid="text-page-title">Contacts</h1>
          <p className="text-sm text-muted-foreground" data-testid="text-contact-count">{contacts.length} total</p>
        </div>
        <CreateContactDialog onCreated={() => {}} />
      </div>

      <div className="relative">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search contacts..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
          data-testid="input-search-contacts"
        />
      </div>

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
          {filtered.map((contact) => (
            <Card
              key={contact.id}
              className="hover-elevate cursor-pointer"
              onClick={() => navigate(`/crm/contacts/${contact.id}`)}
              data-testid={`card-contact-${contact.id}`}
            >
              <CardContent className="p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-sm truncate" data-testid={`text-contact-name-${contact.id}`}>{contact.name}</p>
                    <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground flex-wrap">
                      {contact.email && (
                        <span className="flex items-center gap-1">
                          <Mail className="h-3 w-3" />
                          {contact.email}
                        </span>
                      )}
                      {contact.designation && (
                        <span className="flex items-center gap-1">
                          <Briefcase className="h-3 w-3" />
                          {contact.designation}
                        </span>
                      )}
                      {contact.companyId && companyMap.has(contact.companyId) && (
                        <span className="text-xs">{companyMap.get(contact.companyId)}</span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0 flex-wrap">
                    {contact.lifecycleStage && (
                      <Badge className={`text-[10px] ${lifecycleColors[contact.lifecycleStage] || ""}`} data-testid={`badge-lifecycle-${contact.id}`}>
                        {contact.lifecycleStage}
                      </Badge>
                    )}
                    {contact.leadScore != null && contact.leadScore > 0 && (
                      <Badge variant="outline" className="text-[10px]" data-testid={`badge-score-${contact.id}`}>
                        {contact.leadScore}
                      </Badge>
                    )}
                    {contact.personaType && <Badge variant="secondary" className="text-[10px]">{contact.personaType}</Badge>}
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
