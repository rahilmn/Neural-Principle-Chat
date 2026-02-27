import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { RefreshCw, Search, Loader2 } from "lucide-react";
import { queryClient } from "@/lib/queryClient";

interface EnrichmentJob {
  id: number;
  entityType: string;
  entityId: number;
  jobType: string;
  status: string;
  priority: number;
  triggerField: string | null;
  createdAt: string;
}

interface EnrichmentStats {
  pending: number;
  processing: number;
  completed: number;
  failed: number;
  total: number;
}

const statusColors: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
  processing: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  completed: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  failed: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
};

export default function EnrichmentQueuePage() {
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const { data: stats, isLoading: statsLoading } = useQuery<EnrichmentStats>({
    queryKey: ["/api/enrichment-queue/stats"],
  });

  const { data: jobs = [], isLoading: jobsLoading } = useQuery<EnrichmentJob[]>({
    queryKey: ["/api/enrichment-queue", statusFilter],
    queryFn: () => {
      const url = statusFilter && statusFilter !== "all"
        ? `/api/enrichment-queue?status=${statusFilter}`
        : "/api/enrichment-queue";
      return fetch(url, { credentials: "include" }).then((r) => r.json());
    },
  });

  const isLoading = statsLoading || jobsLoading;

  const handleRefresh = () => {
    queryClient.invalidateQueries({ queryKey: ["/api/enrichment-queue"] });
    queryClient.invalidateQueries({ queryKey: ["/api/enrichment-queue/stats"] });
  };

  const statCards = [
    { label: "Pending", value: stats?.pending ?? 0, color: "text-yellow-600 dark:text-yellow-400" },
    { label: "Processing", value: stats?.processing ?? 0, color: "text-blue-600 dark:text-blue-400" },
    { label: "Completed", value: stats?.completed ?? 0, color: "text-green-600 dark:text-green-400" },
    { label: "Failed", value: stats?.failed ?? 0, color: "text-red-600 dark:text-red-400" },
    { label: "Total", value: stats?.total ?? 0, color: "text-foreground" },
  ];

  return (
    <div className="h-full overflow-auto p-4 space-y-4 bg-background text-foreground">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h1 className="text-xl font-semibold" data-testid="text-page-title">Enrichment Queue</h1>
        <div className="flex items-center gap-2 flex-wrap">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[160px]" data-testid="select-status-filter">
              <Search className="h-3.5 w-3.5 mr-1" />
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="processing">Processing</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="failed">Failed</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="icon" onClick={handleRefresh} data-testid="button-refresh">
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {statsLoading ? (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
          {statCards.map((s) => (
            <Card key={s.label}>
              <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
                <CardTitle className="text-xs font-medium text-muted-foreground">{s.label}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className={`text-2xl font-bold ${s.color}`} data-testid={`stat-${s.label.toLowerCase()}`}>
                  {s.value}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Card>
        <CardContent className="p-0">
          {jobsLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : jobs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
              <Search className="h-8 w-8 mb-2" />
              <p className="text-sm">No enrichment jobs found</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Entity Type</TableHead>
                  <TableHead>Entity ID</TableHead>
                  <TableHead>Job Type</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead>Trigger Field</TableHead>
                  <TableHead>Created At</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {jobs.map((job) => (
                  <TableRow key={job.id} data-testid={`row-job-${job.id}`}>
                    <TableCell className="font-medium">{job.entityType}</TableCell>
                    <TableCell>{job.entityId}</TableCell>
                    <TableCell>{job.jobType}</TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={statusColors[job.status] || ""}
                        data-testid={`badge-status-${job.id}`}
                      >
                        {job.status}
                      </Badge>
                    </TableCell>
                    <TableCell>{job.priority}</TableCell>
                    <TableCell className="text-muted-foreground">{job.triggerField || "—"}</TableCell>
                    <TableCell className="text-muted-foreground text-xs">
                      {new Date(job.createdAt).toLocaleString()}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
