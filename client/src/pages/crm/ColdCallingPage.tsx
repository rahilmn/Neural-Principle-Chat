import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { ColdCallProspect, ColdCallLog, TelecallerPerformance, Contact, Company } from "@shared/schema";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Phone,
  PhoneCall,
  PhoneOff,
  Plus,
  Search,
  Trash2,
  Users,
  BarChart3,
  LayoutDashboard,
  Calendar,
  Clock,
  Target,
  TrendingUp,
  Zap,
  RefreshCw,
  ChevronRight,
  X,
} from "lucide-react";

type ProspectStatusFilter = "all" | "new" | "in_progress" | "meeting_booked" | "not_interested" | "do_not_call" | "converted";

const STATUS_COLORS: Record<string, string> = {
  new: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  in_progress: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
  meeting_booked: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  not_interested: "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200",
  do_not_call: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
  converted: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
};

const PRIORITY_COLORS: Record<string, string> = {
  high: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
  medium: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
  low: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
};

const CALL_OUTCOMES = [
  "connected",
  "no_answer",
  "busy",
  "voicemail",
  "wrong_number",
  "callback_requested",
  "meeting_booked",
  "not_interested",
  "do_not_call",
] as const;

function formatOutcome(outcome: string) {
  return outcome.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatDate(date: string | Date | null | undefined) {
  if (!date) return "-";
  return new Date(date).toLocaleDateString();
}

function formatDateTime(date: string | Date | null | undefined) {
  if (!date) return "-";
  return new Date(date).toLocaleString();
}

function QualifyContactDialog({ onCreated }: { onCreated: () => void }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [contactId, setContactId] = useState("");
  const [companyId, setCompanyId] = useState("");
  const [priority, setPriority] = useState("medium");
  const [assignedTelecallerId, setAssignedTelecallerId] = useState("");
  const [notes, setNotes] = useState("");

  const { data: contacts = [] } = useQuery<Contact[]>({ queryKey: ["/api/contacts"] });
  const { data: companies = [] } = useQuery<Company[]>({ queryKey: ["/api/companies"] });

  const mutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/cold-calling/qualify", {
        contactId: parseInt(contactId),
        companyId: companyId ? parseInt(companyId) : undefined,
        priority,
        assignedTelecallerId: assignedTelecallerId || undefined,
        notes: notes || undefined,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cold-calling/prospects"] });
      queryClient.invalidateQueries({ queryKey: ["/api/cold-calling/dashboard"] });
      toast({ title: "Contact qualified for cold calling" });
      setOpen(false);
      resetForm();
      onCreated();
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const resetForm = () => {
    setContactId("");
    setCompanyId("");
    setPriority("medium");
    setAssignedTelecallerId("");
    setNotes("");
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) resetForm(); }}>
      <DialogTrigger asChild>
        <Button data-testid="button-qualify-contact">
          <Plus className="h-4 w-4 mr-1" />
          Qualify Contact
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle>Qualify Contact for Cold Calling</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div>
            <Label className="text-sm">Contact *</Label>
            <Select value={contactId} onValueChange={setContactId}>
              <SelectTrigger data-testid="select-qualify-contact">
                <SelectValue placeholder="Select contact" />
              </SelectTrigger>
              <SelectContent>
                {contacts.map((c) => (
                  <SelectItem key={c.id} value={String(c.id)}>{c.name} {c.email ? `(${c.email})` : ""}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-sm">Company</Label>
            <Select value={companyId} onValueChange={setCompanyId}>
              <SelectTrigger data-testid="select-qualify-company">
                <SelectValue placeholder="Select company (optional)" />
              </SelectTrigger>
              <SelectContent>
                {companies.map((c) => (
                  <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-sm">Priority</Label>
            <Select value={priority} onValueChange={setPriority}>
              <SelectTrigger data-testid="select-qualify-priority">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="low">Low</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-sm">Assigned Telecaller</Label>
            <Input
              value={assignedTelecallerId}
              onChange={(e) => setAssignedTelecallerId(e.target.value)}
              placeholder="Telecaller ID or name"
              data-testid="input-qualify-telecaller"
            />
          </div>
          <div>
            <Label className="text-sm">Notes</Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Additional notes..."
              className="resize-none"
              data-testid="input-qualify-notes"
            />
          </div>
          <Button
            className="w-full"
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending || !contactId}
            data-testid="button-submit-qualify"
          >
            {mutation.isPending ? "Qualifying..." : "Qualify for Cold Calling"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function AutoQualifyDialog({ onDone }: { onDone: () => void }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [minScore, setMinScore] = useState("50");
  const [assignedTelecallerId, setAssignedTelecallerId] = useState("");

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/cold-calling/auto-qualify", {
        minScore: parseInt(minScore),
        assignedTelecallerId: assignedTelecallerId || undefined,
      });
      return res.json();
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/cold-calling/prospects"] });
      queryClient.invalidateQueries({ queryKey: ["/api/cold-calling/dashboard"] });
      toast({ title: `Auto-qualified ${data.qualified} contact(s)` });
      setOpen(false);
      onDone();
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" data-testid="button-auto-qualify">
          <Zap className="h-4 w-4 mr-1" />
          Auto-Qualify
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Auto-Qualify Contacts</DialogTitle></DialogHeader>
        <p className="text-sm text-muted-foreground">
          Automatically qualify contacts with lead score above the threshold.
        </p>
        <div className="space-y-3">
          <div>
            <Label className="text-sm">Minimum Lead Score</Label>
            <Input
              type="number"
              value={minScore}
              onChange={(e) => setMinScore(e.target.value)}
              placeholder="50"
              data-testid="input-auto-qualify-score"
            />
          </div>
          <div>
            <Label className="text-sm">Assign Telecaller (optional)</Label>
            <Input
              value={assignedTelecallerId}
              onChange={(e) => setAssignedTelecallerId(e.target.value)}
              placeholder="Telecaller ID"
              data-testid="input-auto-qualify-telecaller"
            />
          </div>
          <Button
            className="w-full"
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending || !minScore}
            data-testid="button-submit-auto-qualify"
          >
            {mutation.isPending ? "Processing..." : "Run Auto-Qualify"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function LogCallDialog({ prospect, onLogged }: { prospect: ColdCallProspect; onLogged: () => void }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [duration, setDuration] = useState("");
  const [outcome, setOutcome] = useState("");
  const [callNotes, setCallNotes] = useState("");
  const [disposition, setDisposition] = useState("");
  const [followUpDate, setFollowUpDate] = useState("");
  const [telecallerId, setTelecallerId] = useState(prospect.assignedTelecallerId || "");

  const mutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", `/api/cold-calling/prospects/${prospect.id}/calls`, {
        telecallerId: telecallerId || undefined,
        duration: duration ? parseInt(duration) : 0,
        outcome,
        notes: callNotes || undefined,
        disposition: disposition || undefined,
        followUpDate: followUpDate || undefined,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cold-calling/prospects"] });
      queryClient.invalidateQueries({ queryKey: ["/api/cold-calling/dashboard"] });
      toast({ title: "Call logged successfully" });
      setOpen(false);
      resetForm();
      onLogged();
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const resetForm = () => {
    setDuration("");
    setOutcome("");
    setCallNotes("");
    setDisposition("");
    setFollowUpDate("");
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) resetForm(); }}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" data-testid={`button-log-call-${prospect.id}`}>
          <PhoneCall className="h-3.5 w-3.5 mr-1" />
          Log Call
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Log Call</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div>
            <Label className="text-sm">Telecaller</Label>
            <Input
              value={telecallerId}
              onChange={(e) => setTelecallerId(e.target.value)}
              placeholder="Telecaller ID"
              data-testid="input-log-telecaller"
            />
          </div>
          <div>
            <Label className="text-sm">Duration (seconds)</Label>
            <Input
              type="number"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              placeholder="0"
              data-testid="input-log-duration"
            />
          </div>
          <div>
            <Label className="text-sm">Outcome *</Label>
            <Select value={outcome} onValueChange={setOutcome}>
              <SelectTrigger data-testid="select-log-outcome">
                <SelectValue placeholder="Select outcome" />
              </SelectTrigger>
              <SelectContent>
                {CALL_OUTCOMES.map((o) => (
                  <SelectItem key={o} value={o}>{formatOutcome(o)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-sm">Notes</Label>
            <Textarea
              value={callNotes}
              onChange={(e) => setCallNotes(e.target.value)}
              placeholder="Call notes..."
              className="resize-none"
              data-testid="input-log-notes"
            />
          </div>
          <div>
            <Label className="text-sm">Disposition</Label>
            <Input
              value={disposition}
              onChange={(e) => setDisposition(e.target.value)}
              placeholder="Disposition"
              data-testid="input-log-disposition"
            />
          </div>
          <div>
            <Label className="text-sm">Follow-up Date</Label>
            <Input
              type="date"
              value={followUpDate}
              onChange={(e) => setFollowUpDate(e.target.value)}
              data-testid="input-log-followup"
            />
          </div>
          <Button
            className="w-full"
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending || !outcome}
            data-testid="button-submit-log-call"
          >
            {mutation.isPending ? "Logging..." : "Log Call"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function BookMeetingDialog({ prospect }: { prospect: ColdCallProspect }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [meetingType, setMeetingType] = useState("discovery_call");
  const [meetingDate, setMeetingDate] = useState("");
  const [meetingMode, setMeetingMode] = useState("video_call");
  const [assignedRepId, setAssignedRepId] = useState("");
  const [agenda, setAgenda] = useState("");

  const mutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/meetings/book-from-cold-call", {
        coldCallProspectId: prospect.id,
        meetingType,
        meetingDate: meetingDate || undefined,
        meetingMode,
        assignedRepId: assignedRepId || undefined,
        agenda: agenda || undefined,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cold-calling/prospects"] });
      queryClient.invalidateQueries({ queryKey: ["/api/cold-calling/dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["/api/meetings"] });
      toast({ title: "Meeting booked successfully" });
      setOpen(false);
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" data-testid={`button-book-meeting-${prospect.id}`}>
          <Calendar className="h-3.5 w-3.5 mr-1" />
          Book Meeting
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Book Meeting</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div>
            <Label className="text-sm">Meeting Type</Label>
            <Select value={meetingType} onValueChange={setMeetingType}>
              <SelectTrigger data-testid="select-meeting-type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="discovery_call">Discovery Call</SelectItem>
                <SelectItem value="demo">Demo</SelectItem>
                <SelectItem value="follow_up">Follow Up</SelectItem>
                <SelectItem value="negotiation">Negotiation</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-sm">Meeting Date</Label>
            <Input
              type="datetime-local"
              value={meetingDate}
              onChange={(e) => setMeetingDate(e.target.value)}
              data-testid="input-meeting-date"
            />
          </div>
          <div>
            <Label className="text-sm">Mode</Label>
            <Select value={meetingMode} onValueChange={setMeetingMode}>
              <SelectTrigger data-testid="select-meeting-mode">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="in_person">In Person</SelectItem>
                <SelectItem value="video_call">Video Call</SelectItem>
                <SelectItem value="phone">Phone</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-sm">Assigned Rep</Label>
            <Input
              value={assignedRepId}
              onChange={(e) => setAssignedRepId(e.target.value)}
              placeholder="Rep ID"
              data-testid="input-meeting-rep"
            />
          </div>
          <div>
            <Label className="text-sm">Agenda</Label>
            <Textarea
              value={agenda}
              onChange={(e) => setAgenda(e.target.value)}
              placeholder="Meeting agenda..."
              className="resize-none"
              data-testid="input-meeting-agenda"
            />
          </div>
          <Button
            className="w-full"
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending}
            data-testid="button-submit-book-meeting"
          >
            {mutation.isPending ? "Booking..." : "Book Meeting"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function ProspectDetailPanel({
  prospect,
  contacts,
  companies,
  onClose,
}: {
  prospect: ColdCallProspect;
  contacts: Contact[];
  companies: Company[];
  onClose: () => void;
}) {
  const contact = contacts.find((c) => c.id === prospect.contactId);
  const company = companies.find((c) => c.id === prospect.companyId);

  const { data: callHistory = [], isLoading: callsLoading } = useQuery<ColdCallLog[]>({
    queryKey: ["/api/cold-calling/prospects", prospect.id, "calls"],
    queryFn: async () => {
      const res = await fetch(`/api/cold-calling/prospects/${prospect.id}/calls`);
      if (!res.ok) throw new Error("Failed to fetch calls");
      return res.json();
    },
  });

  return (
    <div className="border-l p-4 space-y-4 overflow-y-auto">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-semibold text-lg" data-testid="text-prospect-detail-name">
          {contact?.name || `Prospect #${prospect.id}`}
        </h2>
        <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close detail" data-testid="button-close-detail">
          <X className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>

      <div className="space-y-2 text-sm">
        {contact && (
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-muted-foreground">Contact:</span>
            <span data-testid="text-detail-contact">{contact.name}</span>
            {contact.email && <span className="text-muted-foreground">({contact.email})</span>}
          </div>
        )}
        {company && (
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-muted-foreground">Company:</span>
            <span data-testid="text-detail-company">{company.name}</span>
          </div>
        )}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-muted-foreground">Status:</span>
          <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${STATUS_COLORS[prospect.status] || ""}`} data-testid="badge-detail-status">
            {formatOutcome(prospect.status)}
          </span>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-muted-foreground">Priority:</span>
          <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${PRIORITY_COLORS[prospect.priority || "medium"] || ""}`} data-testid="badge-detail-priority">
            {prospect.priority || "medium"}
          </span>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-muted-foreground">Source:</span>
          <span data-testid="text-detail-source">{formatOutcome(prospect.source)}</span>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-muted-foreground">Attempts:</span>
          <span data-testid="text-detail-attempts">{prospect.totalAttempts}</span>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-muted-foreground">Connected:</span>
          <span data-testid="text-detail-connected">{prospect.totalConnected}</span>
        </div>
        {prospect.lastOutcome && (
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-muted-foreground">Last Outcome:</span>
            <span data-testid="text-detail-last-outcome">{formatOutcome(prospect.lastOutcome)}</span>
          </div>
        )}
        {prospect.nextFollowUpAt && (
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-muted-foreground">Next Follow-up:</span>
            <span data-testid="text-detail-followup">{formatDate(prospect.nextFollowUpAt)}</span>
          </div>
        )}
        {prospect.notes && (
          <div>
            <span className="text-muted-foreground">Notes:</span>
            <p className="mt-1 text-sm" data-testid="text-detail-notes">{prospect.notes}</p>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <LogCallDialog prospect={prospect} onLogged={() => {}} />
        <BookMeetingDialog prospect={prospect} />
      </div>

      <div>
        <h4 className="font-medium text-sm mb-2">Call History</h4>
        {callsLoading ? (
          <p className="text-sm text-muted-foreground">Loading calls\u2026</p>
        ) : callHistory.length === 0 ? (
          <p className="text-sm text-muted-foreground" data-testid="text-no-calls">No calls detected.</p>
        ) : (
          <div className="space-y-2">
            {callHistory.map((call) => (
              <Card key={call.id} data-testid={`card-call-${call.id}`}>
                <CardContent className="p-3 space-y-1">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Phone className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="text-sm font-medium" data-testid={`text-call-outcome-${call.id}`}>
                        {formatOutcome(call.outcome)}
                      </span>
                    </div>
                    <span className="text-xs text-muted-foreground" data-testid={`text-call-date-${call.id}`}>
                      {formatDateTime(call.callDate)}
                    </span>
                  </div>
                  {call.duration && call.duration > 0 && (
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      {Math.floor(call.duration / 60)}m {call.duration % 60}s
                    </div>
                  )}
                  {call.notes && (
                    <p className="text-xs text-muted-foreground">{call.notes}</p>
                  )}
                  {call.telecallerId && (
                    <p className="text-xs text-muted-foreground">Telecaller: {call.telecallerId}</p>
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
  const [statusFilter, setStatusFilter] = useState<ProspectStatusFilter>("all");
  const [search, setSearch] = useState("");
  const [selectedProspectId, setSelectedProspectId] = useState<number | null>(null);
  const { toast } = useToast();

  const queryParams = statusFilter !== "all" ? `?status=${statusFilter}` : "";
  const { data: prospects = [], isLoading } = useQuery<ColdCallProspect[]>({
    queryKey: ["/api/cold-calling/prospects", statusFilter],
    queryFn: async () => {
      const res = await fetch(`/api/cold-calling/prospects${queryParams}`);
      if (!res.ok) throw new Error("Failed to fetch prospects");
      return res.json();
    },
  });

  const { data: contacts = [] } = useQuery<Contact[]>({ queryKey: ["/api/contacts"] });
  const { data: companies = [] } = useQuery<Company[]>({ queryKey: ["/api/companies"] });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/cold-calling/prospects/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cold-calling/prospects"] });
      queryClient.invalidateQueries({ queryKey: ["/api/cold-calling/dashboard"] });
      toast({ title: "Prospect removed" });
      setSelectedProspectId(null);
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const filteredProspects = prospects.filter((p) => {
    if (!search) return true;
    const q = search.toLowerCase();
    const contact = contacts.find((c) => c.id === p.contactId);
    const company = companies.find((c) => c.id === p.companyId);
    return (
      (contact?.name || "").toLowerCase().includes(q) ||
      (company?.name || "").toLowerCase().includes(q) ||
      (p.assignedTelecallerId || "").toLowerCase().includes(q) ||
      (p.status || "").toLowerCase().includes(q)
    );
  });

  const selectedProspect = selectedProspectId
    ? prospects.find((p) => p.id === selectedProspectId)
    : null;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          <QualifyContactDialog onCreated={() => {}} />
          <AutoQualifyDialog onDone={() => {}} />
        </div>
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search prospects..."
            className="pl-9"
            data-testid="input-search-prospects"
          />
        </div>
      </div>

      <Tabs value={statusFilter} onValueChange={(v) => setStatusFilter(v as ProspectStatusFilter)}>
        <TabsList>
          <TabsTrigger value="all" data-testid="tab-prospects-all">All</TabsTrigger>
          <TabsTrigger value="new" data-testid="tab-prospects-new">New</TabsTrigger>
          <TabsTrigger value="in_progress" data-testid="tab-prospects-in-progress">In Progress</TabsTrigger>
          <TabsTrigger value="meeting_booked" data-testid="tab-prospects-meeting-booked">Meeting Booked</TabsTrigger>
          <TabsTrigger value="not_interested" data-testid="tab-prospects-not-interested">Not Interested</TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="flex gap-0">
        <div className={`flex-1 min-w-0 ${selectedProspect ? "max-w-[60%]" : ""}`}>
          {isLoading ? (
            <div className="py-12 text-muted-foreground" data-testid="text-loading-prospects">
              Loading prospects\u2026
            </div>
          ) : filteredProspects.length === 0 ? (
            <div className="py-12 text-muted-foreground" data-testid="text-no-prospects">
              No prospects detected.
            </div>
          ) : (
            <div className="space-y-2">
              {filteredProspects.map((prospect) => {
                const contact = contacts.find((c) => c.id === prospect.contactId);
                const company = companies.find((c) => c.id === prospect.companyId);
                const isSelected = selectedProspectId === prospect.id;

                return (
                  <Card
                    key={prospect.id}
                    className={`cursor-pointer ${isSelected ? "ring-2 ring-primary" : ""}`}
                    onClick={() => setSelectedProspectId(isSelected ? null : prospect.id)}
                    data-testid={`card-prospect-${prospect.id}`}
                  >
                    <CardContent className="p-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1 flex-wrap">
                            <span className="font-medium truncate" data-testid={`text-prospect-name-${prospect.id}`}>
                              {contact?.name || `Prospect #${prospect.id}`}
                            </span>
                            <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${STATUS_COLORS[prospect.status] || ""}`} data-testid={`badge-prospect-status-${prospect.id}`}>
                              {formatOutcome(prospect.status)}
                            </span>
                            {prospect.priority && (
                              <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${PRIORITY_COLORS[prospect.priority] || ""}`} data-testid={`badge-prospect-priority-${prospect.id}`}>
                                {prospect.priority}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
                            {company && <span>{company.name}</span>}
                            <span>Attempts: {prospect.totalAttempts}</span>
                            <span>Connected: {prospect.totalConnected}</span>
                            {prospect.lastOutcome && <span>Last: {formatOutcome(prospect.lastOutcome)}</span>}
                            {prospect.assignedTelecallerId && <span>Telecaller: {prospect.assignedTelecallerId}</span>}
                            {prospect.nextFollowUpAt && (
                              <span className="flex items-center gap-1">
                                <Calendar className="h-3 w-3" />
                                {formatDate(prospect.nextFollowUpAt)}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <LogCallDialog prospect={prospect} onLogged={() => {}} />
                          {prospect.status !== "meeting_booked" && prospect.status !== "converted" && (
                            <BookMeetingDialog prospect={prospect} />
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            data-testid={`button-delete-prospect-${prospect.id}`}
                            onClick={(e) => { e.stopPropagation(); deleteMutation.mutate(prospect.id); }}
                            disabled={deleteMutation.isPending}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                          <ChevronRight className="h-4 w-4 text-muted-foreground" />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>

        {selectedProspect && (
          <div className="w-[40%] shrink-0">
            <ProspectDetailPanel
              prospect={selectedProspect}
              contacts={contacts}
              companies={companies}
              onClose={() => setSelectedProspectId(null)}
            />
          </div>
        )}
      </div>
    </div>
  );
}

function PerformanceTab() {
  const { toast } = useToast();
  const [telecallerId, setTelecallerId] = useState("");
  const [periodStart, setPeriodStart] = useState("");
  const [periodEnd, setPeriodEnd] = useState("");

  const { data: performance = [], isLoading } = useQuery<TelecallerPerformance[]>({
    queryKey: ["/api/cold-calling/performance"],
  });

  const recalcMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/cold-calling/performance/recalculate", {
        telecallerId,
        periodStart,
        periodEnd,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cold-calling/performance"] });
      toast({ title: "Performance recalculated" });
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 flex-wrap">
        <Input
          value={telecallerId}
          onChange={(e) => setTelecallerId(e.target.value)}
          placeholder="Telecaller ID"
          className="max-w-[200px]"
          data-testid="input-perf-telecaller"
        />
        <Input
          type="date"
          value={periodStart}
          onChange={(e) => setPeriodStart(e.target.value)}
          className="max-w-[180px]"
          data-testid="input-perf-start"
        />
        <Input
          type="date"
          value={periodEnd}
          onChange={(e) => setPeriodEnd(e.target.value)}
          className="max-w-[180px]"
          data-testid="input-perf-end"
        />
        <Button
          variant="outline"
          onClick={() => recalcMutation.mutate()}
          disabled={recalcMutation.isPending || !telecallerId || !periodStart || !periodEnd}
          data-testid="button-recalculate-performance"
        >
          <RefreshCw className="h-4 w-4 mr-1" />
          Recalculate
        </Button>
      </div>

      {isLoading ? (
        <div className="py-12 text-muted-foreground">Loading performance data...</div>
      ) : performance.length === 0 ? (
        <div className="py-12 text-muted-foreground" data-testid="text-no-performance">
          No performance data yet. Use recalculate to generate metrics.
        </div>
      ) : (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Telecaller</TableHead>
                <TableHead>Period</TableHead>
                <TableHead>Total Calls</TableHead>
                <TableHead>Connected</TableHead>
                <TableHead>Meetings Booked</TableHead>
                <TableHead>Avg Duration</TableHead>
                <TableHead>Connect Rate</TableHead>
                <TableHead>Conversion Rate</TableHead>
                <TableHead>Calls/Day</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {performance.map((p) => (
                <TableRow key={p.id} data-testid={`row-performance-${p.id}`}>
                  <TableCell className="font-medium" data-testid={`text-perf-telecaller-${p.id}`}>{p.telecallerId}</TableCell>
                  <TableCell>{formatDate(p.periodStart)} - {formatDate(p.periodEnd)}</TableCell>
                  <TableCell data-testid={`text-perf-calls-${p.id}`}>{p.totalCalls}</TableCell>
                  <TableCell data-testid={`text-perf-connected-${p.id}`}>{p.totalConnected}</TableCell>
                  <TableCell data-testid={`text-perf-meetings-${p.id}`}>{p.totalMeetingsBooked}</TableCell>
                  <TableCell>{Math.round(p.avgCallDuration)}s</TableCell>
                  <TableCell data-testid={`text-perf-connect-rate-${p.id}`}>{(p.connectRate * 100).toFixed(1)}%</TableCell>
                  <TableCell data-testid={`text-perf-conversion-${p.id}`}>{(p.meetingConversionRate * 100).toFixed(1)}%</TableCell>
                  <TableCell>{p.callsPerDay.toFixed(1)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}

function DashboardTab() {
  const { data: dashboard, isLoading } = useQuery<{
    totalProspects: number;
    statusBreakdown: Record<string, number>;
    callsToday: number;
    callsThisWeek: number;
    connectRateToday: number;
    meetingsBookedThisWeek: number;
  }>({
    queryKey: ["/api/cold-calling/dashboard"],
  });

  if (isLoading) {
    return <div className="py-12 text-muted-foreground">Loading dashboard\u2026</div>;
  }

  if (!dashboard) {
    return <div className="py-12 text-muted-foreground">No data available</div>;
  }

  const statCards = [
    { label: "Total Prospects", value: dashboard.totalProspects, icon: Users, color: "text-blue-600 dark:text-blue-400" },
    { label: "Calls Today", value: dashboard.callsToday, icon: Phone, color: "text-green-600 dark:text-green-400" },
    { label: "Connect Rate (Today)", value: `${(dashboard.connectRateToday * 100).toFixed(1)}%`, icon: TrendingUp, color: "text-purple-600 dark:text-purple-400" },
    { label: "Meetings This Week", value: dashboard.meetingsBookedThisWeek, icon: Calendar, color: "text-orange-600 dark:text-orange-400" },
    { label: "Calls This Week", value: dashboard.callsThisWeek, icon: PhoneCall, color: "text-cyan-600 dark:text-cyan-400" },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {statCards.map((card) => (
          <Card key={card.label} data-testid={`card-stat-${card.label.toLowerCase().replace(/\s+/g, "-")}`}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-sm text-muted-foreground">{card.label}</span>
                <card.icon className={`h-4 w-4 ${card.color}`} />
              </div>
              <p className="text-2xl font-bold" data-testid={`text-stat-${card.label.toLowerCase().replace(/\s+/g, "-")}`}>
                {card.value}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardContent className="p-4">
          <h2 className="font-medium mb-3">Prospects by Status</h2>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {Object.entries(dashboard.statusBreakdown).map(([status, count]) => (
              <div
                key={status}
                className="flex items-center justify-between gap-2 p-2 rounded-md bg-muted/50"
                data-testid={`stat-status-${status}`}
              >
                <div className="flex items-center gap-2">
                  <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${STATUS_COLORS[status] || ""}`}>
                    {formatOutcome(status)}
                  </span>
                </div>
                <span className="font-semibold">{count}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function ColdCallingPage() {
  const [activeTab, setActiveTab] = useState("prospects");

  return (
    <div className="h-full overflow-auto p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold font-heading" data-testid="text-cold-calling-title">Cold Calling</h1>
        <p className="text-muted-foreground text-sm">Manage cold call prospects, log calls, and track telecaller performance</p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="prospects" data-testid="tab-main-prospects">
            <Users className="h-4 w-4 mr-1" />
            Prospects
          </TabsTrigger>
          <TabsTrigger value="performance" data-testid="tab-main-performance">
            <BarChart3 className="h-4 w-4 mr-1" />
            Performance
          </TabsTrigger>
          <TabsTrigger value="dashboard" data-testid="tab-main-dashboard">
            <LayoutDashboard className="h-4 w-4 mr-1" />
            Dashboard
          </TabsTrigger>
        </TabsList>

        <TabsContent value="prospects">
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
