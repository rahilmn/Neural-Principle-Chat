import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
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
import { Mail, Search, Loader2 } from "lucide-react";

interface EmailSendLog {
  id: number;
  recipientEmail: string;
  subject: string | null;
  status: string;
  messageId: string | null;
  sentAt: string;
}

const STATUS_OPTIONS = ["all", "sent", "delivered", "opened", "bounced", "clicked", "complained"] as const;

const statusBadgeClasses: Record<string, string> = {
  sent: "",
  delivered: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  opened: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  bounced: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
  clicked: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
  complained: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200",
};

export default function EmailLogPage() {
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const queryParams = new URLSearchParams();
  if (statusFilter !== "all") queryParams.set("status", statusFilter);
  if (searchQuery.trim()) queryParams.set("recipient", searchQuery.trim());
  const qs = queryParams.toString();

  const { data: logs = [], isLoading } = useQuery<EmailSendLog[]>({
    queryKey: ["/api/email-send-log", statusFilter, searchQuery],
    queryFn: () =>
      fetch(`/api/email-send-log${qs ? `?${qs}` : ""}`, { credentials: "include" }).then((r) =>
        r.json()
      ),
  });

  return (
    <div className="h-full overflow-auto bg-background text-foreground p-4 space-y-4">
      <div className="flex items-center gap-2 flex-wrap">
        <Mail className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
        <h1 className="text-lg font-semibold" data-testid="text-page-title">
          Email Send Log
        </h1>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" aria-hidden="true" />
          <Input
            placeholder="Search by recipient email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8"
            data-testid="input-search-recipient"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[160px]" data-testid="select-status-filter">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            {STATUS_OPTIONS.map((s) => (
              <SelectItem key={s} value={s} data-testid={`status-option-${s}`}>
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : logs.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
          <Mail className="h-8 w-8 mb-2" aria-hidden="true" />
          <p className="text-sm" data-testid="text-empty-state">No email logs found.</p>
        </div>
      ) : (
        <div className="border rounded-md">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Recipient</TableHead>
                <TableHead>Subject</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Message ID</TableHead>
                <TableHead>Sent At</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs.map((log) => (
                <TableRow key={log.id} data-testid={`row-email-log-${log.id}`}>
                  <TableCell className="font-medium" data-testid={`text-recipient-${log.id}`}>
                    {log.recipientEmail}
                  </TableCell>
                  <TableCell data-testid={`text-subject-${log.id}`}>{log.subject || "—"}</TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={statusBadgeClasses[log.status] || ""}
                      data-testid={`badge-status-${log.id}`}
                    >
                      {log.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground font-mono" data-testid={`text-message-id-${log.id}`}>
                    {log.messageId || "—"}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground" data-testid={`text-sent-at-${log.id}`}>
                    {new Date(log.sentAt).toLocaleString()}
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
