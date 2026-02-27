import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { Activity, Loader2 } from "lucide-react";

interface EngagementEvent {
  id: number;
  eventType: string;
  contactId: number | null;
  messageId: string | null;
  campaignId: string | null;
  metadata: unknown;
  timestamp: string;
}

interface EngagementStats {
  openRate: number;
  clickRate: number;
  bounceRate: number;
  complaintRate: number;
}

const EVENT_TYPE_OPTIONS = ["all", "open", "click", "bounce", "complaint", "unsubscribe", "delivered", "sent"] as const;

const eventBadgeClasses: Record<string, string> = {
  open: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  click: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
  bounce: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
  complaint: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200",
  unsubscribe: "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200",
  delivered: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  sent: "",
};

export default function EngagementPage() {
  const [eventType, setEventType] = useState("all");
  const [campaignId, setCampaignId] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const buildQueryString = () => {
    const params = new URLSearchParams();
    if (eventType !== "all") params.set("eventType", eventType);
    if (campaignId.trim()) params.set("campaignId", campaignId.trim());
    if (startDate) params.set("startDate", startDate);
    if (endDate) params.set("endDate", endDate);
    const qs = params.toString();
    return qs ? `?${qs}` : "";
  };

  const { data: stats, isLoading: statsLoading } = useQuery<EngagementStats>({
    queryKey: ["/api/engagement-events/stats"],
    queryFn: () =>
      fetch("/api/engagement-events/stats", { credentials: "include" }).then((r) => r.json()),
  });

  const { data: events = [], isLoading } = useQuery<EngagementEvent[]>({
    queryKey: ["/api/engagement-events", eventType, campaignId, startDate, endDate],
    queryFn: () =>
      fetch(`/api/engagement-events${buildQueryString()}`, { credentials: "include" }).then((r) =>
        r.json()
      ),
  });

  const formatPercent = (val: number | undefined) =>
    val !== undefined ? `${(val * 100).toFixed(1)}%` : "—";

  const statCards: { label: string; key: keyof EngagementStats; testId: string }[] = [
    { label: "Open Rate", key: "openRate", testId: "stat-open-rate" },
    { label: "Click Rate", key: "clickRate", testId: "stat-click-rate" },
    { label: "Bounce Rate", key: "bounceRate", testId: "stat-bounce-rate" },
    { label: "Complaint Rate", key: "complaintRate", testId: "stat-complaint-rate" },
  ];

  return (
    <div className="h-full overflow-auto bg-background text-foreground p-4 space-y-4">
      <div className="flex items-center gap-2 flex-wrap">
        <Activity className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
        <h1 className="text-lg font-semibold" data-testid="text-page-title">
          Engagement Events
        </h1>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {statCards.map((sc) => (
          <Card key={sc.key}>
            <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{sc.label}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid={sc.testId}>
                {statsLoading ? "..." : formatPercent(stats?.[sc.key])}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <Select value={eventType} onValueChange={setEventType}>
          <SelectTrigger className="w-[160px]" data-testid="select-event-type">
            <SelectValue placeholder="Event type" />
          </SelectTrigger>
          <SelectContent>
            {EVENT_TYPE_OPTIONS.map((t) => (
              <SelectItem key={t} value={t} data-testid={`event-type-option-${t}`}>
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Input
          placeholder="Campaign ID..."
          value={campaignId}
          onChange={(e) => setCampaignId(e.target.value)}
          className="w-[180px]"
          data-testid="input-campaign-id"
        />

        <Input
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          className="w-[160px]"
          data-testid="input-start-date"
        />

        <Input
          type="date"
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
          className="w-[160px]"
          data-testid="input-end-date"
        />
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : events.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
          <Activity className="h-8 w-8 mb-2" aria-hidden="true" />
          <p className="text-sm" data-testid="text-empty-state">No engagement events found.</p>
        </div>
      ) : (
        <div className="border rounded-md">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>Event Type</TableHead>
                <TableHead>Contact ID</TableHead>
                <TableHead>Message ID</TableHead>
                <TableHead>Campaign ID</TableHead>
                <TableHead>Metadata</TableHead>
                <TableHead>Timestamp</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {events.map((ev) => (
                <TableRow key={ev.id} data-testid={`row-engagement-${ev.id}`}>
                  <TableCell className="font-medium" data-testid={`text-id-${ev.id}`}>
                    {ev.id}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={eventBadgeClasses[ev.eventType] || ""}
                      data-testid={`badge-event-type-${ev.id}`}
                    >
                      {ev.eventType}
                    </Badge>
                  </TableCell>
                  <TableCell data-testid={`text-contact-id-${ev.id}`}>
                    {ev.contactId ?? "—"}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground font-mono" data-testid={`text-message-id-${ev.id}`}>
                    {ev.messageId || "—"}
                  </TableCell>
                  <TableCell data-testid={`text-campaign-id-${ev.id}`}>
                    {ev.campaignId || "—"}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground max-w-[200px] truncate" data-testid={`text-metadata-${ev.id}`}>
                    {ev.metadata ? JSON.stringify(ev.metadata) : "—"}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground" data-testid={`text-timestamp-${ev.id}`}>
                    {new Date(ev.timestamp).toLocaleString()}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
