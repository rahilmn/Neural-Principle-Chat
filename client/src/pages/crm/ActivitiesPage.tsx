import { useState } from "react";
import ImportWizard from "@/components/ImportWizard";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { Activity, Contact, Company, Deal } from "@shared/schema";
import { Card, CardContent } from "@/components/ui/card";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  Plus,
  Search,
  Phone,
  Mail,
  Video,
  StickyNote,
  CheckSquare,
  Clock,
  MapPin,
  User,
  CalendarDays,
  Upload,
} from "lucide-react";

const ACTIVITY_TYPES = ["note", "call", "meeting", "task", "email"] as const;
type ActivityType = (typeof ACTIVITY_TYPES)[number];

const FILTER_TABS: { label: string; value: ActivityType | "all" }[] = [
  { label: "All", value: "all" },
  { label: "Notes", value: "note" },
  { label: "Calls", value: "call" },
  { label: "Meetings", value: "meeting" },
  { label: "Tasks", value: "task" },
  { label: "Emails", value: "email" },
];

const CALL_OUTCOMES = ["connected", "no_answer", "left_voicemail", "busy"] as const;
const MEETING_TYPES = ["in_person", "video", "phone"] as const;
const TASK_PRIORITIES = ["low", "medium", "high"] as const;
const TASK_STATUSES = ["not_started", "in_progress", "completed"] as const;

const activityFormSchema = z.object({
  activityType: z.string().min(1),
  subject: z.string().min(1),
  notes: z.string().optional(),
  contactId: z.coerce.number().optional(),
  accountId: z.coerce.number().optional(),
  dealId: z.coerce.number().optional(),
  durationSeconds: z.coerce.number().optional(),
  outcome: z.string().optional(),
  meetingType: z.string().optional(),
  location: z.string().optional(),
  priority: z.string().optional(),
  taskStatus: z.string().optional(),
  dueDate: z.string().optional(),
  toEmail: z.string().optional(),
});

type ActivityFormValues = z.infer<typeof activityFormSchema>;

const activityIcon = (type: string) => {
  switch (type) {
    case "call": return Phone;
    case "email": return Mail;
    case "meeting": return Video;
    case "task": return CheckSquare;
    case "note": return StickyNote;
    default: return CalendarDays;
  }
};

const activityIconColor = (type: string) => {
  switch (type) {
    case "call": return "text-green-600 dark:text-green-400";
    case "email": return "text-blue-600 dark:text-blue-400";
    case "meeting": return "text-purple-600 dark:text-purple-400";
    case "task": return "text-orange-600 dark:text-orange-400";
    case "note": return "text-yellow-600 dark:text-yellow-400";
    default: return "text-muted-foreground";
  }
};

function groupActivitiesByDate(activities: Activity[]): { label: string; items: Activity[] }[] {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today.getTime() - 86400000);
  const weekAgo = new Date(today.getTime() - 7 * 86400000);

  const groups: Record<string, Activity[]> = {
    "Today": [],
    "Yesterday": [],
    "This Week": [],
    "Older": [],
  };

  const sorted = [...activities].sort((a, b) => {
    const da = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const db = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return db - da;
  });

  for (const act of sorted) {
    const d = act.createdAt ? new Date(act.createdAt) : new Date(0);
    if (d >= today) {
      groups["Today"].push(act);
    } else if (d >= yesterday) {
      groups["Yesterday"].push(act);
    } else if (d >= weekAgo) {
      groups["This Week"].push(act);
    } else {
      groups["Older"].push(act);
    }
  }

  return Object.entries(groups)
    .filter(([, items]) => items.length > 0)
    .map(([label, items]) => ({ label, items }));
}

function CreateActivityDialog({ onCreated }: { onCreated: () => void }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);

  const form = useForm<ActivityFormValues>({
    resolver: zodResolver(activityFormSchema),
    defaultValues: {
      activityType: "",
      subject: "",
      notes: "",
      contactId: undefined,
      accountId: undefined,
      dealId: undefined,
      durationSeconds: undefined,
      outcome: "",
      meetingType: "",
      location: "",
      priority: "",
      taskStatus: "",
      dueDate: "",
      toEmail: "",
    },
  });

  const selectedType = form.watch("activityType");

  const { data: contacts = [] } = useQuery<Contact[]>({ queryKey: ["/api/contacts"] });
  const { data: companies = [] } = useQuery<Company[]>({ queryKey: ["/api/companies"] });
  const { data: deals = [] } = useQuery<Deal[]>({ queryKey: ["/api/deals"] });

  const mutation = useMutation({
    mutationFn: async (values: ActivityFormValues) => {
      const body: Record<string, unknown> = {
        activityType: values.activityType,
        subject: values.subject,
      };
      if (values.notes) body.notes = values.notes;
      if (values.contactId) body.contactId = values.contactId;
      if (values.accountId) body.accountId = values.accountId;
      if (values.dealId) body.dealId = values.dealId;
      if (values.durationSeconds) body.durationSeconds = values.durationSeconds;

      const details: Record<string, unknown> = {};

      if (values.activityType === "call") {
        if (values.outcome) details.outcome = values.outcome;
        details.recording_url = "";
      } else if (values.activityType === "meeting") {
        if (values.meetingType) details.meeting_type = values.meetingType;
        if (values.location) details.location = values.location;
        details.meeting_link = "";
      } else if (values.activityType === "task") {
        if (values.priority) details.priority = values.priority;
        if (values.taskStatus) details.status = values.taskStatus;
        if (values.dueDate) details.due_date = values.dueDate;
      } else if (values.activityType === "email") {
        if (values.toEmail) details.to_email = values.toEmail;
        details.from_email = "";
      }

      if (Object.keys(details).length > 0) {
        body.activityDetails = details;
      }

      await apiRequest("POST", "/api/activities", body);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/activities"] });
      toast({ title: "Activity created" });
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
        <Button data-testid="button-create-activity">
          <Plus className="h-4 w-4 mr-1" />
          Add Activity
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Activity</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit((values) => mutation.mutate(values))} className="space-y-3">
            <FormField
              control={form.control}
              name="activityType"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Type</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger data-testid="select-activity-type">
                        <SelectValue placeholder="Activity type *" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {ACTIVITY_TYPES.map((t) => (
                        <SelectItem key={t} value={t} data-testid={`select-option-type-${t}`}>
                          {t.charAt(0).toUpperCase() + t.slice(1)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="subject"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Subject</FormLabel>
                  <FormControl>
                    <Input placeholder="Subject *" {...field} data-testid="input-activity-subject" />
                  </FormControl>
                </FormItem>
              )}
            />

            {selectedType === "call" && (
              <>
                <FormField
                  control={form.control}
                  name="outcome"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Outcome</FormLabel>
                      <Select value={field.value || ""} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger data-testid="select-call-outcome">
                            <SelectValue placeholder="Select outcome" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {CALL_OUTCOMES.map((o) => (
                            <SelectItem key={o} value={o} data-testid={`select-option-outcome-${o}`}>
                              {o.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="durationSeconds"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Duration (seconds)</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Duration in seconds"
                          type="number"
                          {...field}
                          value={field.value ?? ""}
                          onChange={(e) => field.onChange(e.target.value === "" ? undefined : Number(e.target.value))}
                          data-testid="input-call-duration"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </>
            )}

            {selectedType === "meeting" && (
              <>
                <FormField
                  control={form.control}
                  name="meetingType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Meeting Type</FormLabel>
                      <Select value={field.value || ""} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger data-testid="select-meeting-type">
                            <SelectValue placeholder="Select meeting type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {MEETING_TYPES.map((m) => (
                            <SelectItem key={m} value={m} data-testid={`select-option-meeting-${m}`}>
                              {m.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="location"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Location</FormLabel>
                      <FormControl>
                        <Input placeholder="Meeting location" {...field} data-testid="input-meeting-location" />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </>
            )}

            {selectedType === "task" && (
              <>
                <FormField
                  control={form.control}
                  name="priority"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Priority</FormLabel>
                      <Select value={field.value || ""} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger data-testid="select-task-priority">
                            <SelectValue placeholder="Select priority" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {TASK_PRIORITIES.map((p) => (
                            <SelectItem key={p} value={p} data-testid={`select-option-priority-${p}`}>
                              {p.charAt(0).toUpperCase() + p.slice(1)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="taskStatus"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Status</FormLabel>
                      <Select value={field.value || ""} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger data-testid="select-task-status">
                            <SelectValue placeholder="Select status" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {TASK_STATUSES.map((s) => (
                            <SelectItem key={s} value={s} data-testid={`select-option-status-${s}`}>
                              {s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="dueDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Due Date</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} data-testid="input-task-due-date" />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </>
            )}

            {selectedType === "email" && (
              <FormField
                control={form.control}
                name="toEmail"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>To (Email)</FormLabel>
                    <FormControl>
                      <Input placeholder="recipient@example.com" {...field} data-testid="input-email-to" />
                    </FormControl>
                  </FormItem>
                )}
              />
            )}

            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{selectedType === "email" ? "Body" : "Notes"}</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder={selectedType === "email" ? "Email body..." : "Notes..."}
                      {...field}
                      data-testid="input-activity-notes"
                      className="resize-none"
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            <div className="flex gap-2 flex-wrap">
              <FormField
                control={form.control}
                name="contactId"
                render={({ field }) => (
                  <FormItem className="flex-1">
                    <Select value={field.value ? String(field.value) : ""} onValueChange={(v) => field.onChange(v ? Number(v) : undefined)}>
                      <FormControl>
                        <SelectTrigger data-testid="select-activity-contact">
                          <SelectValue placeholder="Contact" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {contacts.map((c) => (
                          <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="accountId"
                render={({ field }) => (
                  <FormItem className="flex-1">
                    <Select value={field.value ? String(field.value) : ""} onValueChange={(v) => field.onChange(v ? Number(v) : undefined)}>
                      <FormControl>
                        <SelectTrigger data-testid="select-activity-account">
                          <SelectValue placeholder="Company" />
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
            </div>

            <FormField
              control={form.control}
              name="dealId"
              render={({ field }) => (
                <FormItem>
                  <Select value={field.value ? String(field.value) : ""} onValueChange={(v) => field.onChange(v ? Number(v) : undefined)}>
                    <FormControl>
                      <SelectTrigger data-testid="select-activity-deal">
                        <SelectValue placeholder="Deal" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {deals.map((d) => (
                        <SelectItem key={d.id} value={String(d.id)}>{d.title}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormItem>
              )}
            />

            <Button
              type="submit"
              className="w-full"
              disabled={mutation.isPending}
              data-testid="button-submit-activity"
            >
              {mutation.isPending ? "Creating..." : "Create Activity"}
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

function ActivityCard({ activity, contacts, companies }: { activity: Activity; contacts: Contact[]; companies: Company[] }) {
  const Icon = activityIcon(activity.activityType);
  const iconColor = activityIconColor(activity.activityType);
  const details = activity.activityDetails as Record<string, unknown> | null;

  const contactName = activity.contactId
    ? contacts.find((c) => c.id === activity.contactId)?.name
    : null;
  const companyName = activity.accountId
    ? companies.find((c) => c.id === activity.accountId)?.name
    : null;

  return (
    <Card className="" data-testid={`card-activity-${activity.id}`}>
      <CardContent className="p-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2 min-w-0 flex-1">
            <Icon className={`h-4 w-4 mt-0.5 shrink-0 ${iconColor}`} />
            <div className="min-w-0 flex-1">
              <p className="font-medium text-sm truncate" data-testid={`text-activity-subject-${activity.id}`}>
                {activity.subject || "(No subject)"}
              </p>
              {activity.notes && (
                <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{activity.notes}</p>
              )}
              <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                {activity.activityType === "call" && !!details?.outcome && (
                  <Badge variant="secondary" data-testid={`badge-call-outcome-${activity.id}`}>
                    {String(details.outcome).replace(/_/g, " ")}
                  </Badge>
                )}
                {activity.activityType === "task" && !!details?.priority && (
                  <Badge
                    variant={details.priority === "high" ? "destructive" : "secondary"}
                    data-testid={`badge-task-priority-${activity.id}`}
                  >
                    {String(details.priority)}
                  </Badge>
                )}
                {activity.activityType === "task" && !!details?.status && (
                  <Badge variant="outline" data-testid={`badge-task-status-${activity.id}`}>
                    {String(details.status).replace(/_/g, " ")}
                  </Badge>
                )}
                {activity.activityType === "meeting" && !!details?.location && (
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    <MapPin className="h-3 w-3" />
                    {String(details.location)}
                  </span>
                )}
                {activity.activityType === "meeting" && !!details?.meeting_type && (
                  <Badge variant="secondary" data-testid={`badge-meeting-type-${activity.id}`}>
                    {String(details.meeting_type).replace(/_/g, " ")}
                  </Badge>
                )}
                {activity.activityType === "email" && !!details?.to_email && (
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Mail className="h-3 w-3" />
                    {String(details.to_email)}
                  </span>
                )}
                {activity.durationSeconds && activity.durationSeconds > 0 && (
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    {Math.round(activity.durationSeconds / 60)}m
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground flex-wrap">
                {contactName && (
                  <span className="flex items-center gap-1">
                    <User className="h-3 w-3" />
                    {contactName}
                  </span>
                )}
                {companyName && (
                  <span className="text-muted-foreground">{companyName}</span>
                )}
                {activity.createdAt && (
                  <span>{new Date(activity.createdAt).toLocaleDateString()}</span>
                )}
              </div>
            </div>
          </div>
          <Badge variant="secondary" className="text-[10px] shrink-0" data-testid={`badge-activity-type-${activity.id}`}>
            {activity.activityType}
          </Badge>
        </div>
      </CardContent>
    </Card>
  );
}

export default function ActivitiesPage() {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<ActivityType | "all">("all");
  const [importOpen, setImportOpen] = useState(false);

  const { data: activities = [], isLoading } = useQuery<Activity[]>({
    queryKey: ["/api/activities"],
  });
  const { data: contacts = [] } = useQuery<Contact[]>({ queryKey: ["/api/contacts"] });
  const { data: companies = [] } = useQuery<Company[]>({ queryKey: ["/api/companies"] });

  const filtered = activities.filter((a) => {
    if (typeFilter !== "all" && a.activityType !== typeFilter) return false;
    if (
      search &&
      !(
        a.subject?.toLowerCase().includes(search.toLowerCase()) ||
        a.activityType.toLowerCase().includes(search.toLowerCase()) ||
        a.notes?.toLowerCase().includes(search.toLowerCase())
      )
    )
      return false;
    return true;
  });

  const grouped = groupActivitiesByDate(filtered);

  return (
    <div className="p-4 space-y-4 h-full overflow-auto">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold font-heading" data-testid="text-page-title">Activities</h1>
          <p className="text-sm text-muted-foreground" data-testid="text-activity-count">{activities.length} total</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setImportOpen(true)} data-testid="button-import-activities"><Upload className="h-4 w-4 mr-1" />Import</Button>
          <ImportWizard open={importOpen} onOpenChange={setImportOpen} entityType="activities" entityLabel="Activities" invalidateKeys={["/api/activities"]} />
          <CreateActivityDialog onCreated={() => {}} />
        </div>
      </div>

      <div className="flex items-center gap-1 flex-wrap">
        {FILTER_TABS.map((tab) => {
          const Icon = tab.value === "all" ? null : activityIcon(tab.value);
          return (
            <Button
              key={tab.value}
              size="sm"
              variant={typeFilter === tab.value ? "default" : "outline"}
              onClick={() => setTypeFilter(tab.value)}
              data-testid={`button-filter-${tab.value}`}
            >
              {Icon && <Icon className="h-3.5 w-3.5 mr-1" />}
              {tab.label}
            </Button>
          );
        })}
      </div>

      <div className="relative">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search activities..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
          data-testid="input-search-activities"
        />
      </div>

      {isLoading ? (
        <div className="text-sm text-muted-foreground">Loading...</div>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-muted-foreground">
            <CalendarDays className="h-8 w-8 mb-2 opacity-40" />
            <p data-testid="text-empty-state">No activities detected.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {grouped.map((group) => (
            <div key={group.label}>
              <h2 className="text-sm font-medium text-muted-foreground mb-2" data-testid={`text-group-${group.label.toLowerCase().replace(/\s+/g, "-")}`}>
                {group.label}
              </h2>
              <div className="grid gap-2">
                {group.items.map((activity) => (
                  <ActivityCard
                    key={activity.id}
                    activity={activity}
                    contacts={contacts}
                    companies={companies}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
