import { useState } from "react";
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
import { Textarea } from "@/components/ui/textarea";
import { CalendarDays, Plus, Search, Phone, Mail, Video, ClipboardList, Clock } from "lucide-react";

const ACTIVITY_TYPES = ["call", "email", "meeting", "task", "note"] as const;

const activityFormSchema = z.object({
  activityType: z.string().min(1),
  subject: z.string().min(1),
  notes: z.string().optional(),
  contactId: z.coerce.number().optional(),
  accountId: z.coerce.number().optional(),
  dealId: z.coerce.number().optional(),
  durationSeconds: z.coerce.number().optional(),
});

type ActivityFormValues = z.infer<typeof activityFormSchema>;

const activityIcon = (type: string) => {
  switch (type) {
    case "call": return Phone;
    case "email": return Mail;
    case "meeting": return Video;
    case "task": return ClipboardList;
    default: return CalendarDays;
  }
};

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
    },
  });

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
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger data-testid="select-activity-type">
                        <SelectValue placeholder="Activity type *" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {ACTIVITY_TYPES.map((t) => (
                        <SelectItem key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</SelectItem>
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
                  <FormControl>
                    <Input placeholder="Subject *" {...field} data-testid="input-activity-subject" />
                  </FormControl>
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Textarea placeholder="Notes" {...field} data-testid="input-activity-notes" className="resize-none" />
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
            <div className="flex gap-2 flex-wrap">
              <FormField
                control={form.control}
                name="dealId"
                render={({ field }) => (
                  <FormItem className="flex-1">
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
              <FormField
                control={form.control}
                name="durationSeconds"
                render={({ field }) => (
                  <FormItem className="flex-1">
                    <FormControl>
                      <Input
                        placeholder="Duration (sec)"
                        type="number"
                        {...field}
                        value={field.value ?? ""}
                        onChange={(e) => field.onChange(e.target.value === "" ? undefined : Number(e.target.value))}
                        data-testid="input-activity-duration"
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

export default function ActivitiesPage() {
  const [search, setSearch] = useState("");
  const { data: activities = [], isLoading } = useQuery<Activity[]>({
    queryKey: ["/api/activities"],
  });

  const filtered = activities.filter((a) =>
    !search ||
    a.subject?.toLowerCase().includes(search.toLowerCase()) ||
    a.activityType.toLowerCase().includes(search.toLowerCase()) ||
    a.notes?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-4 space-y-4 h-full overflow-auto">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h1 className="text-lg font-semibold" data-testid="text-page-title">Activities</h1>
          <p className="text-sm text-muted-foreground" data-testid="text-activity-count">{activities.length} total</p>
        </div>
        <CreateActivityDialog onCreated={() => {}} />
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
          <CardContent className="py-8 text-center text-muted-foreground">
            <CalendarDays className="h-8 w-8 mx-auto mb-2 opacity-40" />
            <p data-testid="text-empty-state">No activities found</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3">
          {filtered.map((activity) => {
            const Icon = activityIcon(activity.activityType);
            return (
              <Card key={activity.id} className="hover-elevate" data-testid={`card-activity-${activity.id}`}>
                <CardContent className="p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2 min-w-0 flex-1">
                      <Icon className="h-4 w-4 mt-0.5 text-muted-foreground shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-sm truncate" data-testid={`text-activity-subject-${activity.id}`}>
                          {activity.subject || "(No subject)"}
                        </p>
                        {activity.notes && (
                          <p className="text-xs text-muted-foreground mt-0.5 truncate">{activity.notes}</p>
                        )}
                        <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground flex-wrap">
                          {activity.durationSeconds && (
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {Math.round(activity.durationSeconds / 60)}m
                            </span>
                          )}
                          {activity.completedAt && (
                            <span className="text-xs">Completed</span>
                          )}
                        </div>
                      </div>
                    </div>
                    <Badge variant="secondary" className="text-[10px] shrink-0">
                      {activity.activityType}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
