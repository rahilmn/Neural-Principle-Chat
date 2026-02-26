import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { MeetingProspect, MeetingLog, RepMeetingPerformance } from "@shared/schema";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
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
  Search,
  Video,
  Phone,
  MapPin,
  Calendar,
  Clock,
  Users,
  FileText,
  TrendingUp,
  BarChart3,
  RefreshCw,
  CheckCircle,
  XCircle,
  AlertTriangle,
  ArrowRight,
  X,
} from "lucide-react";

const STATUS_COLORS: Record<string, string> = {
  scheduled: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  completed: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  no_show: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
  rescheduled: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
  cancelled: "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200",
  proposal_requested: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
};

const MEETING_TYPE_LABELS: Record<string, string> = {
  discovery_call: "Discovery Call",
  demo: "Demo",
  follow_up: "Follow-Up",
  negotiation: "Negotiation",
};

const MEETING_MODE_LABELS: Record<string, string> = {
  in_person: "In Person",
  video_call: "Video Call",
  phone: "Phone",
};

const OUTCOME_OPTIONS = ["completed", "no_show", "rescheduled", "cancelled", "proposal_requested"] as const;

type MeetingProspectWithMeetings = MeetingProspect & { meetings?: MeetingLog[] };

function ProspectDetailPanel({
  prospect,
  onClose,
}: {
  prospect: MeetingProspectWithMeetings;
  onClose: () => void;
}) {
  const { toast } = useToast();
  const [logOpen, setLogOpen] = useState(false);
  const [logForm, setLogForm] = useState({
    meetingDate: "",
    meetingMode: "video_call",
    duration: "",
    outcome: "",
    attendees: "",
    agenda: "",
    notes: "",
    nextSteps: "",
    followUpDate: "",
  });

  const { data: detail, isLoading } = useQuery<MeetingProspectWithMeetings>({
    queryKey: ["/api/meetings/prospects", prospect.id],
  });

  const logMutation = useMutation({
    mutationFn: async () => {
      const body: Record<string, unknown> = {
        meetingDate: logForm.meetingDate || new Date().toISOString(),
        meetingMode: logForm.meetingMode,
        outcome: logForm.outcome,
      };
      if (logForm.duration) body.duration = parseInt(logForm.duration);
      if (logForm.attendees) body.attendees = logForm.attendees;
      if (logForm.agenda) body.agenda = logForm.agenda;
      if (logForm.notes) body.notes = logForm.notes;
      if (logForm.nextSteps) body.nextSteps = logForm.nextSteps;
      if (logForm.followUpDate) body.followUpDate = logForm.followUpDate;
      await apiRequest("POST", `/api/meetings/prospects/${prospect.id}/meetings`, body);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/meetings/prospects", prospect.id] });
      queryClient.invalidateQueries({ queryKey: ["/api/meetings/prospects"] });
      queryClient.invalidateQueries({ queryKey: ["/api/meetings/dashboard"] });
      toast({ title: "Meeting logged" });
      setLogOpen(false);
      setLogForm({ meetingDate: "", meetingMode: "video_call", duration: "", outcome: "", attendees: "", agenda: "", notes: "", nextSteps: "", followUpDate: "" });
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const proposalMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", `/api/meetings/prospects/${prospect.id}/request-proposal`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/meetings/prospects", prospect.id] });
      queryClient.invalidateQueries({ queryKey: ["/api/meetings/prospects"] });
      queryClient.invalidateQueries({ queryKey: ["/api/meetings/dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["/api/deals"] });
      toast({ title: "Proposal requested, deal created" });
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const [proposalConfirmOpen, setProposalConfirmOpen] = useState(false);

  const meetings = detail?.meetings || [];

  return (
    <div className="border-l p-4 space-y-4 overflow-y-auto">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-semibold text-lg" data-testid="text-detail-title">
          Meeting Prospect #{prospect.id}
        </h2>
        <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close detail" data-testid="button-close-detail">
          <X className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>

      <div className="space-y-2 text-sm">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="text-muted-foreground">Type</span>
          <span data-testid="text-detail-type">{MEETING_TYPE_LABELS[prospect.meetingType] || prospect.meetingType}</span>
        </div>
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="text-muted-foreground">Status</span>
          <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${STATUS_COLORS[prospect.status] || ""}`} data-testid="text-detail-status">
            {prospect.status.replace(/_/g, " ")}
          </span>
        </div>
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="text-muted-foreground">Attempts</span>
          <span data-testid="text-detail-attempts">{prospect.totalAttempts}</span>
        </div>
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="text-muted-foreground">Completed</span>
          <span data-testid="text-detail-completed">{prospect.completedMeetings}</span>
        </div>
        {prospect.assignedRepId && (
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-muted-foreground">Rep</span>
            <span data-testid="text-detail-rep">{prospect.assignedRepId}</span>
          </div>
        )}
        {prospect.proposalRequested && (
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-muted-foreground">Proposal</span>
            <Badge variant="default" data-testid="badge-proposal-requested">Requested</Badge>
          </div>
        )}
      </div>

      <div className="flex gap-2 flex-wrap">
        <Dialog open={logOpen} onOpenChange={setLogOpen}>
          <DialogTrigger asChild>
            <Button size="sm" data-testid="button-log-meeting">
              <Calendar className="h-4 w-4 mr-1" />
              Log Meeting
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
            <DialogHeader><DialogTitle>Log Meeting</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div>
                <Label className="text-sm">Meeting Date</Label>
                <Input type="datetime-local" value={logForm.meetingDate} onChange={(e) => setLogForm({ ...logForm, meetingDate: e.target.value })} data-testid="input-meeting-date" />
              </div>
              <div>
                <Label className="text-sm">Mode</Label>
                <Select value={logForm.meetingMode} onValueChange={(v) => setLogForm({ ...logForm, meetingMode: v })}>
                  <SelectTrigger data-testid="select-meeting-mode"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="in_person">In Person</SelectItem>
                    <SelectItem value="video_call">Video Call</SelectItem>
                    <SelectItem value="phone">Phone</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-sm">Duration (minutes)</Label>
                <Input type="number" value={logForm.duration} onChange={(e) => setLogForm({ ...logForm, duration: e.target.value })} placeholder="30" data-testid="input-meeting-duration" />
              </div>
              <div>
                <Label className="text-sm">Outcome *</Label>
                <Select value={logForm.outcome} onValueChange={(v) => setLogForm({ ...logForm, outcome: v })}>
                  <SelectTrigger data-testid="select-meeting-outcome"><SelectValue placeholder="Select outcome" /></SelectTrigger>
                  <SelectContent>
                    {OUTCOME_OPTIONS.map((o) => (
                      <SelectItem key={o} value={o}>{o.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-sm">Attendees</Label>
                <Input value={logForm.attendees} onChange={(e) => setLogForm({ ...logForm, attendees: e.target.value })} placeholder="Comma-separated names" data-testid="input-meeting-attendees" />
              </div>
              <div>
                <Label className="text-sm">Agenda</Label>
                <Textarea value={logForm.agenda} onChange={(e) => setLogForm({ ...logForm, agenda: e.target.value })} placeholder="Meeting agenda..." className="resize-none" data-testid="input-meeting-agenda" />
              </div>
              <div>
                <Label className="text-sm">Notes</Label>
                <Textarea value={logForm.notes} onChange={(e) => setLogForm({ ...logForm, notes: e.target.value })} placeholder="Meeting notes..." className="resize-none" data-testid="input-meeting-notes" />
              </div>
              <div>
                <Label className="text-sm">Next Steps</Label>
                <Textarea value={logForm.nextSteps} onChange={(e) => setLogForm({ ...logForm, nextSteps: e.target.value })} placeholder="Next steps..." className="resize-none" data-testid="input-meeting-next-steps" />
              </div>
              <div>
                <Label className="text-sm">Follow-Up Date</Label>
                <Input type="date" value={logForm.followUpDate} onChange={(e) => setLogForm({ ...logForm, followUpDate: e.target.value })} data-testid="input-meeting-followup" />
              </div>
              <Button className="w-full" onClick={() => logMutation.mutate()} disabled={logMutation.isPending || !logForm.outcome} data-testid="button-submit-meeting-log">
                {logMutation.isPending ? "Logging..." : "Log Meeting"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {!prospect.proposalRequested && (
          <Dialog open={proposalConfirmOpen} onOpenChange={setProposalConfirmOpen}>
            <DialogTrigger asChild>
              <Button size="sm" variant="outline" data-testid="button-request-proposal">
                <FileText className="h-4 w-4 mr-1" />
                Request Proposal
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Request Proposal</DialogTitle></DialogHeader>
              <p className="text-sm text-muted-foreground">
                This will create a new Deal in the &quot;proposal_requested&quot; stage linked to this meeting prospect. Are you sure?
              </p>
              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={() => setProposalConfirmOpen(false)} data-testid="button-cancel-proposal">Cancel</Button>
                <Button
                  onClick={() => { proposalMutation.mutate(); setProposalConfirmOpen(false); }}
                  disabled={proposalMutation.isPending}
                  data-testid="button-confirm-proposal"
                >
                  {proposalMutation.isPending ? "Creating..." : "Create Deal"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <div>
        <h4 className="font-medium text-sm mb-2">Meeting History</h4>
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Loading...</p>
        ) : meetings.length === 0 ? (
          <p className="text-sm text-muted-foreground" data-testid="text-no-meetings">No meetings detected.</p>
        ) : (
          <div className="space-y-2">
            {meetings.map((m: MeetingLog) => (
              <Card key={m.id} data-testid={`card-meeting-log-${m.id}`}>
                <CardContent className="p-3 space-y-1">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${STATUS_COLORS[m.outcome] || "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200"}`} data-testid={`badge-log-outcome-${m.id}`}>
                        {m.outcome.replace(/_/g, " ")}
                      </span>
                      <Badge variant="outline" data-testid={`badge-log-mode-${m.id}`}>
                        {MEETING_MODE_LABELS[m.meetingMode] || m.meetingMode}
                      </Badge>
                    </div>
                    <span className="text-xs text-muted-foreground" data-testid={`text-log-date-${m.id}`}>
                      {new Date(m.meetingDate).toLocaleDateString()}
                    </span>
                  </div>
                  {m.duration && m.duration > 0 && (
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      {m.duration} min
                    </div>
                  )}
                  {m.attendees && (
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Users className="h-3 w-3" />
                      {m.attendees}
                    </div>
                  )}
                  {m.notes && <p className="text-xs text-muted-foreground line-clamp-2">{m.notes}</p>}
                  {m.nextSteps && (
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <ArrowRight className="h-3 w-3" />
                      {m.nextSteps}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function ProspectsTab() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const { data: prospects = [], isLoading } = useQuery<MeetingProspect[]>({
    queryKey: ["/api/meetings/prospects", statusFilter, typeFilter],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (typeFilter !== "all") params.set("meetingType", typeFilter);
      const q = params.toString();
      const res = await fetch(`/api/meetings/prospects${q ? `?${q}` : ""}`);
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
  });

  const filtered = prospects.filter((p) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      String(p.id).includes(q) ||
      (p.assignedRepId || "").toLowerCase().includes(q) ||
      p.meetingType.toLowerCase().includes(q) ||
      p.status.toLowerCase().includes(q)
    );
  });

  const selected = selectedId ? prospects.find((p) => p.id === selectedId) || null : null;

  return (
    <div className="flex gap-4 flex-1 min-h-0">
      <div className="flex-1 space-y-4 min-w-0">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search prospects..."
              className="pl-9"
              data-testid="input-search-meeting-prospects"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[150px]" data-testid="select-filter-status">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="scheduled">Scheduled</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="no_show">No Show</SelectItem>
              <SelectItem value="rescheduled">Rescheduled</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
              <SelectItem value="proposal_requested">Proposal Requested</SelectItem>
            </SelectContent>
          </Select>
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="w-[170px]" data-testid="select-filter-type">
              <SelectValue placeholder="Meeting Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="discovery_call">Discovery Call</SelectItem>
              <SelectItem value="demo">Demo</SelectItem>
              <SelectItem value="follow_up">Follow-Up</SelectItem>
              <SelectItem value="negotiation">Negotiation</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {isLoading ? (
          <div className="py-12 text-muted-foreground">Loading prospects\u2026</div>
        ) : filtered.length === 0 ? (
          <div className="py-12 text-muted-foreground" data-testid="text-no-prospects">No meeting prospects detected.</div>
        ) : (
          <div className="space-y-2">
            {filtered.map((p) => (
              <Card
                key={p.id}
                className={`cursor-pointer ${selectedId === p.id ? "ring-2 ring-primary" : ""}`}
                onClick={() => setSelectedId(p.id)}
                data-testid={`card-meeting-prospect-${p.id}`}
              >
                <CardContent className="p-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2 min-w-0 flex-wrap">
                      <span className="font-medium text-sm" data-testid={`text-prospect-id-${p.id}`}>
                        #{p.id}
                      </span>
                      <Badge variant="outline" data-testid={`badge-type-${p.id}`}>
                        {MEETING_TYPE_LABELS[p.meetingType] || p.meetingType}
                      </Badge>
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${STATUS_COLORS[p.status] || ""}`} data-testid={`badge-status-${p.id}`}>
                        {p.status.replace(/_/g, " ")}
                      </span>
                      {p.proposalRequested && (
                        <Badge variant="secondary" data-testid={`badge-proposal-${p.id}`}>
                          <FileText className="h-3 w-3 mr-0.5" />
                          Proposal
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
                      <span data-testid={`text-attempts-${p.id}`}>
                        {p.totalAttempts} attempts
                      </span>
                      <span data-testid={`text-completed-${p.id}`}>
                        {p.completedMeetings} completed
                      </span>
                      {p.assignedRepId && (
                        <span data-testid={`text-rep-${p.id}`}>
                          Rep: {p.assignedRepId}
                        </span>
                      )}
                    </div>
                  </div>
                  {p.lastOutcome && (
                    <div className="mt-1 text-xs text-muted-foreground" data-testid={`text-last-outcome-${p.id}`}>
                      Last: {p.lastOutcome.replace(/_/g, " ")}
                      {p.lastMeetingAt && ` (${new Date(p.lastMeetingAt).toLocaleDateString()})`}
                    </div>
                  )}
                  <div className="mt-1 text-xs text-muted-foreground flex items-center gap-3 flex-wrap">
                    {p.contactId && <span>Contact #{p.contactId}</span>}
                    {p.companyId && <span>Company #{p.companyId}</span>}
                    {p.coldCallProspectId && <span>Cold Call #{p.coldCallProspectId}</span>}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {selected && (
        <div className="w-[380px] shrink-0">
          <ProspectDetailPanel prospect={selected} onClose={() => setSelectedId(null)} />
        </div>
      )}
    </div>
  );
}

function PerformanceTab() {
  const { toast } = useToast();
  const [recalcForm, setRecalcForm] = useState({ repId: "", periodStart: "", periodEnd: "" });
  const [recalcOpen, setRecalcOpen] = useState(false);

  const { data: performance = [], isLoading } = useQuery<RepMeetingPerformance[]>({
    queryKey: ["/api/meetings/performance"],
  });

  const recalcMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/meetings/performance/recalculate", recalcForm);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/meetings/performance"] });
      toast({ title: "Performance recalculated" });
      setRecalcOpen(false);
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <h2 className="font-semibold" data-testid="text-performance-title">Rep Meeting Performance</h2>
        <Dialog open={recalcOpen} onOpenChange={setRecalcOpen}>
          <DialogTrigger asChild>
            <Button variant="outline" size="sm" data-testid="button-recalculate">
              <RefreshCw className="h-4 w-4 mr-1" />
              Recalculate
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Recalculate Performance</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div>
                <Label className="text-sm">Rep ID</Label>
                <Input value={recalcForm.repId} onChange={(e) => setRecalcForm({ ...recalcForm, repId: e.target.value })} placeholder="Rep identifier" data-testid="input-recalc-rep" />
              </div>
              <div>
                <Label className="text-sm">Period Start</Label>
                <Input type="date" value={recalcForm.periodStart} onChange={(e) => setRecalcForm({ ...recalcForm, periodStart: e.target.value })} data-testid="input-recalc-start" />
              </div>
              <div>
                <Label className="text-sm">Period End</Label>
                <Input type="date" value={recalcForm.periodEnd} onChange={(e) => setRecalcForm({ ...recalcForm, periodEnd: e.target.value })} data-testid="input-recalc-end" />
              </div>
              <Button className="w-full" onClick={() => recalcMutation.mutate()} disabled={recalcMutation.isPending || !recalcForm.repId || !recalcForm.periodStart || !recalcForm.periodEnd} data-testid="button-submit-recalc">
                {recalcMutation.isPending ? "Recalculating..." : "Recalculate"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="py-12 text-muted-foreground">Loading performance data\u2026</div>
      ) : performance.length === 0 ? (
        <div className="py-12 text-muted-foreground" data-testid="text-no-performance">No performance data detected.</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm" data-testid="table-performance">
            <thead>
              <tr className="border-b text-left">
                <th className="p-2 font-medium">Rep</th>
                <th className="p-2 font-medium">Period</th>
                <th className="p-2 font-medium text-right">Total</th>
                <th className="p-2 font-medium text-right">Completed</th>
                <th className="p-2 font-medium text-right">No Shows</th>
                <th className="p-2 font-medium text-right">Proposals</th>
                <th className="p-2 font-medium text-right">Avg Duration</th>
                <th className="p-2 font-medium text-right">Completion Rate</th>
                <th className="p-2 font-medium text-right">Proposal Rate</th>
              </tr>
            </thead>
            <tbody>
              {performance.map((p) => (
                <tr key={p.id} className="border-b" data-testid={`row-performance-${p.id}`}>
                  <td className="p-2 font-medium" data-testid={`text-perf-rep-${p.id}`}>{p.repId}</td>
                  <td className="p-2 text-muted-foreground">
                    {new Date(p.periodStart).toLocaleDateString()} - {new Date(p.periodEnd).toLocaleDateString()}
                  </td>
                  <td className="p-2 text-right" data-testid={`text-perf-total-${p.id}`}>{p.totalMeetings}</td>
                  <td className="p-2 text-right" data-testid={`text-perf-completed-${p.id}`}>{p.completedMeetings}</td>
                  <td className="p-2 text-right" data-testid={`text-perf-noshows-${p.id}`}>{p.noShows}</td>
                  <td className="p-2 text-right" data-testid={`text-perf-proposals-${p.id}`}>{p.proposalsGenerated}</td>
                  <td className="p-2 text-right">{p.avgMeetingDuration} min</td>
                  <td className="p-2 text-right">{(p.completionRate * 100).toFixed(1)}%</td>
                  <td className="p-2 text-right">{(p.proposalConversionRate * 100).toFixed(1)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function DashboardTab() {
  const { data: dashboard, isLoading } = useQuery<{
    totalProspects: number;
    meetingsThisWeek: number;
    completedThisWeek: number;
    noShowsThisWeek: number;
    proposalsThisWeek: number;
    dealsFromProposals: number;
    completionRate: number;
  }>({
    queryKey: ["/api/meetings/dashboard"],
  });

  if (isLoading) {
    return <div className="py-12 text-muted-foreground">Loading dashboard\u2026</div>;
  }

  if (!dashboard) return null;

  const cards = [
    { label: "Total Prospects", value: dashboard.totalProspects, icon: Users, color: "text-blue-600 dark:text-blue-400" },
    { label: "Meetings This Week", value: dashboard.meetingsThisWeek, icon: Calendar, color: "text-green-600 dark:text-green-400" },
    { label: "Completed", value: dashboard.completedThisWeek, icon: CheckCircle, color: "text-emerald-600 dark:text-emerald-400" },
    { label: "No Shows", value: dashboard.noShowsThisWeek, icon: XCircle, color: "text-red-600 dark:text-red-400" },
    { label: "Proposals Requested", value: dashboard.proposalsThisWeek, icon: FileText, color: "text-purple-600 dark:text-purple-400" },
    { label: "Deals from Proposals", value: dashboard.dealsFromProposals, icon: TrendingUp, color: "text-indigo-600 dark:text-indigo-400" },
    { label: "Completion Rate", value: `${(dashboard.completionRate * 100).toFixed(1)}%`, icon: BarChart3, color: "text-yellow-600 dark:text-yellow-400" },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {cards.map((card) => (
        <Card key={card.label} data-testid={`card-dashboard-${card.label.toLowerCase().replace(/\s+/g, "-")}`}>
          <CardContent className="p-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-sm text-muted-foreground">{card.label}</p>
                <p className="text-2xl font-bold mt-1" data-testid={`text-dashboard-${card.label.toLowerCase().replace(/\s+/g, "-")}`}>
                  {card.value}
                </p>
              </div>
              <card.icon className={`h-5 w-5 ${card.color}`} />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export default function MeetingsPage() {
  const [activeTab, setActiveTab] = useState("prospects");

  return (
    <div className="h-full overflow-auto p-6 space-y-6 flex flex-col">
      <div>
        <h1 className="text-2xl font-bold font-heading" data-testid="text-meetings-title">Meetings</h1>
        <p className="text-muted-foreground text-sm">Manage meeting prospects, log meetings, and track performance</p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col min-h-0">
        <TabsList>
          <TabsTrigger value="prospects" data-testid="tab-prospects">
            <Video className="h-4 w-4 mr-1" />
            Prospects
          </TabsTrigger>
          <TabsTrigger value="performance" data-testid="tab-performance">
            <BarChart3 className="h-4 w-4 mr-1" />
            Performance
          </TabsTrigger>
          <TabsTrigger value="dashboard" data-testid="tab-dashboard">
            <TrendingUp className="h-4 w-4 mr-1" />
            Dashboard
          </TabsTrigger>
        </TabsList>
        <TabsContent value="prospects" className="flex-1 min-h-0">
          <ProspectsTab />
        </TabsContent>
        <TabsContent value="performance">
          <PerformanceTab />
        </TabsContent>
        <TabsContent value="dashboard">
          <DashboardTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}
