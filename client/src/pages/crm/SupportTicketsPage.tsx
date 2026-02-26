import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { SupportTicket, Company, Contact } from "@shared/schema";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormField, FormItem, FormControl } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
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
import { LifeBuoy, Plus, Search, AlertCircle } from "lucide-react";

const TICKET_STATUSES = ["open", "in_progress", "waiting", "resolved", "closed"] as const;
const TICKET_PRIORITIES = ["low", "medium", "high", "critical"] as const;

const ticketFormSchema = z.object({
  subject: z.string().min(1),
  description: z.string().optional(),
  priority: z.string().optional(),
  accountId: z.coerce.number().optional(),
  contactId: z.coerce.number().optional(),
  sourceChannel: z.string().optional(),
});

type TicketFormValues = z.infer<typeof ticketFormSchema>;

const priorityVariant = (priority: string | null) => {
  switch (priority) {
    case "critical": return "destructive" as const;
    case "high": return "destructive" as const;
    default: return "secondary" as const;
  }
};

const statusVariant = (status: string) => {
  switch (status) {
    case "open": return "default" as const;
    case "in_progress": return "secondary" as const;
    case "resolved": return "outline" as const;
    case "closed": return "outline" as const;
    default: return "secondary" as const;
  }
};

function CreateTicketDialog({ onCreated }: { onCreated: () => void }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);

  const form = useForm<TicketFormValues>({
    resolver: zodResolver(ticketFormSchema),
    defaultValues: {
      subject: "",
      description: "",
      priority: "medium",
      accountId: undefined,
      contactId: undefined,
      sourceChannel: "",
    },
  });

  const { data: companies = [] } = useQuery<Company[]>({ queryKey: ["/api/companies"] });
  const { data: contacts = [] } = useQuery<Contact[]>({ queryKey: ["/api/contacts"] });

  const mutation = useMutation({
    mutationFn: async (values: TicketFormValues) => {
      const body: Record<string, unknown> = { subject: values.subject };
      if (values.description) body.description = values.description;
      if (values.priority) body.priority = values.priority;
      if (values.accountId) body.accountId = values.accountId;
      if (values.contactId) body.contactId = values.contactId;
      if (values.sourceChannel) body.sourceChannel = values.sourceChannel;
      await apiRequest("POST", "/api/support-tickets", body);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/support-tickets"] });
      toast({ title: "Ticket created" });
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
        <Button data-testid="button-create-ticket">
          <Plus className="h-4 w-4 mr-1" />
          Add Ticket
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Support Ticket</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit((values) => mutation.mutate(values))} className="space-y-3">
            <FormField
              control={form.control}
              name="subject"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input placeholder="Subject *" {...field} data-testid="input-ticket-subject" />
                  </FormControl>
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Textarea placeholder="Description" {...field} data-testid="input-ticket-description" className="resize-none" />
                  </FormControl>
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="priority"
              render={({ field }) => (
                <FormItem>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger data-testid="select-ticket-priority">
                        <SelectValue placeholder="Priority" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {TICKET_PRIORITIES.map((p) => (
                        <SelectItem key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormItem>
              )}
            />
            <div className="flex gap-2 flex-wrap">
              <FormField
                control={form.control}
                name="accountId"
                render={({ field }) => (
                  <FormItem className="flex-1">
                    <Select value={field.value ? String(field.value) : ""} onValueChange={(v) => field.onChange(v ? Number(v) : undefined)}>
                      <FormControl>
                        <SelectTrigger data-testid="select-ticket-account">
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
              <FormField
                control={form.control}
                name="contactId"
                render={({ field }) => (
                  <FormItem className="flex-1">
                    <Select value={field.value ? String(field.value) : ""} onValueChange={(v) => field.onChange(v ? Number(v) : undefined)}>
                      <FormControl>
                        <SelectTrigger data-testid="select-ticket-contact">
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
            </div>
            <FormField
              control={form.control}
              name="sourceChannel"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input placeholder="Source channel (e.g. email, chat)" {...field} data-testid="input-ticket-channel" />
                  </FormControl>
                </FormItem>
              )}
            />
            <Button
              type="submit"
              className="w-full"
              disabled={mutation.isPending}
              data-testid="button-submit-ticket"
            >
              {mutation.isPending ? "Creating..." : "Create Ticket"}
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

export default function SupportTicketsPage() {
  const [search, setSearch] = useState("");
  const { data: tickets = [], isLoading } = useQuery<SupportTicket[]>({
    queryKey: ["/api/support-tickets"],
  });
  const { data: companies = [] } = useQuery<Company[]>({ queryKey: ["/api/companies"] });

  const companyMap = new Map(companies.map((c) => [c.id, c.name]));

  const filtered = tickets.filter((t) =>
    !search ||
    t.subject.toLowerCase().includes(search.toLowerCase()) ||
    t.description?.toLowerCase().includes(search.toLowerCase()) ||
    t.status.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-4 space-y-4 h-full overflow-auto">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h1 className="text-lg font-semibold" data-testid="text-page-title">Support Tickets</h1>
          <p className="text-sm text-muted-foreground" data-testid="text-ticket-count">{tickets.length} total</p>
        </div>
        <CreateTicketDialog onCreated={() => {}} />
      </div>

      <div className="relative">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search tickets..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
          data-testid="input-search-tickets"
        />
      </div>

      {isLoading ? (
        <div className="text-sm text-muted-foreground">Loading...</div>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            <LifeBuoy className="h-8 w-8 mx-auto mb-2 opacity-40" />
            <p data-testid="text-empty-state">No support tickets found</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3">
          {filtered.map((ticket) => (
            <Card key={ticket.id} className="hover-elevate" data-testid={`card-ticket-${ticket.id}`}>
              <CardContent className="p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2 min-w-0 flex-1">
                    {ticket.priority === "critical" || ticket.priority === "high" ? (
                      <AlertCircle className="h-4 w-4 mt-0.5 text-destructive shrink-0" />
                    ) : (
                      <LifeBuoy className="h-4 w-4 mt-0.5 text-muted-foreground shrink-0" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-sm truncate" data-testid={`text-ticket-subject-${ticket.id}`}>
                        {ticket.subject}
                      </p>
                      {ticket.description && (
                        <p className="text-xs text-muted-foreground mt-0.5 truncate">{ticket.description}</p>
                      )}
                      <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground flex-wrap">
                        {ticket.accountId && companyMap.has(ticket.accountId) && (
                          <span>{companyMap.get(ticket.accountId)}</span>
                        )}
                        {ticket.sourceChannel && <span>{ticket.sourceChannel}</span>}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <Badge variant={statusVariant(ticket.status)} className="text-[10px]">
                      {ticket.status.replace("_", " ")}
                    </Badge>
                    {ticket.priority && (
                      <Badge variant={priorityVariant(ticket.priority)} className="text-[10px]">
                        {ticket.priority}
                      </Badge>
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
