import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { Campaign } from "@shared/schema";
import { CAMPAIGN_STATUSES, BRANDS } from "@shared/schema";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Megaphone,
  Plus,
  Search,
  Send,
  Clock,
  Pause,
  Play,
  Copy,
  FlaskConical,
  MoreVertical,
  CalendarClock,
  Mail,
} from "lucide-react";

const CAMPAIGN_TYPES = [
  "regular",
  "plain_text",
  "ab_test",
  "rss",
  "social",
  "sms",
  "ad",
] as const;

const STATUS_COLORS: Record<string, string> = {
  draft: "bg-slate-500/15 text-slate-700 dark:text-slate-300",
  scheduled: "bg-blue-500/15 text-blue-700 dark:text-blue-300",
  sending: "bg-cyan-500/15 text-cyan-700 dark:text-cyan-300",
  sent: "bg-teal-500/15 text-teal-700 dark:text-teal-300",
  active: "bg-green-500/15 text-green-700 dark:text-green-300",
  paused: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  completed: "bg-purple-500/15 text-purple-700 dark:text-purple-300",
};

const campaignFormSchema = z.object({
  name: z.string().min(1),
  brand: z.string().optional(),
  channel: z.string().optional(),
  status: z.string().default("draft"),
  audience: z.string().optional(),
  campaignType: z.string().optional(),
});

type CampaignFormValues = z.infer<typeof campaignFormSchema>;

function formatDate(dateStr: string | null | undefined) {
  if (!dateStr) return null;
  try {
    return new Date(dateStr).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return null;
  }
}

function ScheduleDialog({ campaign }: { campaign: Campaign }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [scheduledAt, setScheduledAt] = useState("");

  const mutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", `/api/campaigns/${campaign.id}/actions/schedule`, {
        scheduledAt: new Date(scheduledAt).toISOString(),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/campaigns"] });
      toast({ title: "Campaign scheduled" });
      setOpen(false);
      setScheduledAt("");
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setScheduledAt(""); }}>
      <DialogTrigger asChild>
        <DropdownMenuItem onSelect={(e) => { e.preventDefault(); setOpen(true); }} data-testid={`button-schedule-campaign-${campaign.id}`}>
          <Clock className="h-4 w-4 mr-2" />
          Schedule
        </DropdownMenuItem>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Schedule Campaign</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div>
            <Label className="text-sm">Send Date & Time</Label>
            <Input
              type="datetime-local"
              value={scheduledAt}
              onChange={(e) => setScheduledAt(e.target.value)}
              data-testid="input-schedule-datetime"
            />
          </div>
          <Button
            className="w-full"
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending || !scheduledAt}
            data-testid="button-confirm-schedule"
          >
            {mutation.isPending ? "Scheduling..." : "Schedule"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function TestSendDialog({ campaign }: { campaign: Campaign }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");

  const mutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", `/api/campaigns/${campaign.id}/actions/test`, { email });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/campaigns"] });
      toast({ title: "Test email sent" });
      setOpen(false);
      setEmail("");
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setEmail(""); }}>
      <DialogTrigger asChild>
        <DropdownMenuItem onSelect={(e) => { e.preventDefault(); setOpen(true); }} data-testid={`button-test-campaign-${campaign.id}`}>
          <FlaskConical className="h-4 w-4 mr-2" />
          Send Test
        </DropdownMenuItem>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Send Test Email</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div>
            <Label className="text-sm">Recipient Email</Label>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="test@example.com"
              data-testid="input-test-email"
            />
          </div>
          <Button
            className="w-full"
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending || !email}
            data-testid="button-confirm-test"
          >
            {mutation.isPending ? "Sending..." : "Send Test"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function CampaignActions({ campaign }: { campaign: Campaign }) {
  const { toast } = useToast();

  const actionMutation = useMutation({
    mutationFn: async (action: string) => {
      await apiRequest("POST", `/api/campaigns/${campaign.id}/actions/${action}`);
    },
    onSuccess: (_data, action) => {
      queryClient.invalidateQueries({ queryKey: ["/api/campaigns"] });
      toast({ title: `Campaign ${action} successful` });
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" data-testid={`button-campaign-actions-${campaign.id}`}>
          <MoreVertical className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem
          onClick={() => actionMutation.mutate("send")}
          disabled={actionMutation.isPending}
          data-testid={`button-send-campaign-${campaign.id}`}
        >
          <Send className="h-4 w-4 mr-2" />
          Send
        </DropdownMenuItem>
        <ScheduleDialog campaign={campaign} />
        {campaign.status === "active" || campaign.status === "sending" ? (
          <DropdownMenuItem
            onClick={() => actionMutation.mutate("pause")}
            disabled={actionMutation.isPending}
            data-testid={`button-pause-campaign-${campaign.id}`}
          >
            <Pause className="h-4 w-4 mr-2" />
            Pause
          </DropdownMenuItem>
        ) : campaign.status === "paused" ? (
          <DropdownMenuItem
            onClick={() => actionMutation.mutate("resume")}
            disabled={actionMutation.isPending}
            data-testid={`button-resume-campaign-${campaign.id}`}
          >
            <Play className="h-4 w-4 mr-2" />
            Resume
          </DropdownMenuItem>
        ) : null}
        {campaign.status === "scheduled" && (
          <DropdownMenuItem
            onClick={() => actionMutation.mutate("unschedule")}
            disabled={actionMutation.isPending}
            data-testid={`button-unschedule-campaign-${campaign.id}`}
          >
            <CalendarClock className="h-4 w-4 mr-2" />
            Unschedule
          </DropdownMenuItem>
        )}
        <DropdownMenuItem
          onClick={() => actionMutation.mutate("replicate")}
          disabled={actionMutation.isPending}
          data-testid={`button-replicate-campaign-${campaign.id}`}
        >
          <Copy className="h-4 w-4 mr-2" />
          Replicate
        </DropdownMenuItem>
        <TestSendDialog campaign={campaign} />
        <DropdownMenuItem
          onClick={() => actionMutation.mutate("create-resend")}
          disabled={actionMutation.isPending}
          data-testid={`button-resend-campaign-${campaign.id}`}
        >
          <Mail className="h-4 w-4 mr-2" />
          Resend to Non-Openers
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function CreateCampaignDialog({ onCreated }: { onCreated: () => void }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);

  const form = useForm<CampaignFormValues>({
    resolver: zodResolver(campaignFormSchema),
    defaultValues: {
      name: "",
      brand: "",
      channel: "",
      status: "draft",
      audience: "",
      campaignType: "",
    },
  });

  const mutation = useMutation({
    mutationFn: async (values: CampaignFormValues) => {
      const body: Record<string, unknown> = { name: values.name, status: values.status };
      if (values.brand) body.brand = values.brand;
      if (values.channel) body.channel = values.channel;
      if (values.audience) body.audience = values.audience;
      if (values.campaignType) body.campaignType = values.campaignType;
      await apiRequest("POST", "/api/campaigns", body);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/campaigns"] });
      toast({ title: "Campaign created" });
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
        <Button data-testid="button-create-campaign">
          <Plus className="h-4 w-4 mr-1" />
          Add Campaign
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Campaign</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit((values) => mutation.mutate(values))} className="space-y-3">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input placeholder="Campaign name *" {...field} data-testid="input-campaign-name" />
                  </FormControl>
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="campaignType"
              render={({ field }) => (
                <FormItem>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger data-testid="select-campaign-type">
                        <SelectValue placeholder="Campaign Type" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {CAMPAIGN_TYPES.map((t) => (
                        <SelectItem key={t} value={t}>{t.replace(/_/g, " ")}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormItem>
              )}
            />
            <div className="flex gap-2 flex-wrap">
              <FormField
                control={form.control}
                name="brand"
                render={({ field }) => (
                  <FormItem className="flex-1">
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger data-testid="select-campaign-brand">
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
              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem className="flex-1">
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger data-testid="select-campaign-status">
                          <SelectValue placeholder="Status" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {CAMPAIGN_STATUSES.map((s) => (
                          <SelectItem key={s} value={s}>{s}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="channel"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input placeholder="Channel (e.g. email, linkedin, web)" {...field} data-testid="input-campaign-channel" />
                  </FormControl>
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="audience"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input placeholder="Target audience" {...field} data-testid="input-campaign-audience" />
                  </FormControl>
                </FormItem>
              )}
            />
            <Button
              type="submit"
              className="w-full"
              disabled={mutation.isPending}
              data-testid="button-submit-campaign"
            >
              {mutation.isPending ? "Creating..." : "Create Campaign"}
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

export default function CampaignsPage() {
  const [search, setSearch] = useState("");
  const { data: campaigns = [], isLoading } = useQuery<Campaign[]>({
    queryKey: ["/api/campaigns"],
  });

  const filtered = campaigns.filter((c) =>
    !search || c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.brand?.toLowerCase().includes(search.toLowerCase()) ||
    c.channel?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-4 space-y-4 h-full overflow-auto">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h1 className="text-lg font-semibold" data-testid="text-page-title">Campaigns</h1>
          <p className="text-sm text-muted-foreground" data-testid="text-campaign-count">{campaigns.length} total</p>
        </div>
        <CreateCampaignDialog onCreated={() => {}} />
      </div>

      <div className="relative">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search campaigns..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
          data-testid="input-search-campaigns"
        />
      </div>

      {isLoading ? (
        <div className="text-sm text-muted-foreground">Loading...</div>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            <Megaphone className="h-8 w-8 mx-auto mb-2 opacity-40" />
            <p data-testid="text-empty-state">No campaigns found</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3">
          {filtered.map((campaign) => (
            <Card key={campaign.id} className="hover-elevate" data-testid={`card-campaign-${campaign.id}`}>
              <CardContent className="p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-medium text-sm truncate" data-testid={`text-campaign-name-${campaign.id}`}>{campaign.name}</p>
                      {campaign.campaignType && (
                        <Badge variant="outline" className="text-[10px]" data-testid={`badge-type-${campaign.id}`}>
                          {campaign.campaignType.replace(/_/g, " ")}
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground flex-wrap">
                      {campaign.channel && <span data-testid={`text-channel-${campaign.id}`}>{campaign.channel}</span>}
                      {campaign.audience && <span data-testid={`text-audience-${campaign.id}`}>{campaign.audience}</span>}
                      {campaign.scheduledAt && (
                        <span className="flex items-center gap-1" data-testid={`text-scheduled-${campaign.id}`}>
                          <Clock className="h-3 w-3" />
                          Scheduled: {formatDate(campaign.scheduledAt as unknown as string)}
                        </span>
                      )}
                      {campaign.sentAt && (
                        <span className="flex items-center gap-1" data-testid={`text-sent-${campaign.id}`}>
                          <Send className="h-3 w-3" />
                          Sent: {formatDate(campaign.sentAt as unknown as string)}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <Badge className={`text-[10px] no-default-hover-elevate no-default-active-elevate ${STATUS_COLORS[campaign.status] || ""}`} data-testid={`badge-status-${campaign.id}`}>
                      {campaign.status}
                    </Badge>
                    {campaign.brand && <Badge variant="outline" className="text-[10px]">{campaign.brand}</Badge>}
                    <CampaignActions campaign={campaign} />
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
