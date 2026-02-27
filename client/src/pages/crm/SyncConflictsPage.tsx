import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { RefreshCw, Loader2, AlertTriangle } from "lucide-react";

interface SyncConflict {
  id: number;
  entityType: string;
  entityId: string;
  conflictType: string;
  status: string;
  externalSystem: string | null;
  createdAt: string;
  resolvedAt: string | null;
  resolutionStrategy: string | null;
}

const STATUS_OPTIONS = ["all", "pending", "resolved", "ignored"] as const;
const ENTITY_TYPE_OPTIONS = ["all", "contact", "company", "deal", "suppression"] as const;

const statusBadgeClasses: Record<string, string> = {
  pending: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200",
  resolved: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  ignored: "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200",
};

const conflictTypeBadgeClasses: Record<string, string> = {
  suppression_mismatch: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  unsubscribe_sync: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
  bounce_sync: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
};

export default function SyncConflictsPage() {
  const { toast } = useToast();
  const [statusFilter, setStatusFilter] = useState("all");
  const [entityTypeFilter, setEntityTypeFilter] = useState("all");
  const [resolveDialogOpen, setResolveDialogOpen] = useState(false);
  const [selectedConflictId, setSelectedConflictId] = useState<number | null>(null);
  const [resolutionStrategy, setResolutionStrategy] = useState("crm_master");

  const queryParams = new URLSearchParams();
  if (statusFilter !== "all") queryParams.set("status", statusFilter);
  if (entityTypeFilter !== "all") queryParams.set("entityType", entityTypeFilter);
  const qs = queryParams.toString();

  const { data: conflicts = [], isLoading } = useQuery<SyncConflict[]>({
    queryKey: ["/api/conflicts", statusFilter, entityTypeFilter],
    queryFn: () =>
      fetch(`/api/conflicts${qs ? `?${qs}` : ""}`, { credentials: "include" }).then((r) =>
        r.json()
      ),
  });

  const pendingCount = conflicts.filter((c) => c.status === "pending").length;
  const resolvedCount = conflicts.filter((c) => c.status === "resolved").length;
  const ignoredCount = conflicts.filter((c) => c.status === "ignored").length;

  const resolveMutation = useMutation({
    mutationFn: async ({ id, strategy }: { id: number; strategy: string }) => {
      await apiRequest("PATCH", `/api/conflicts/${id}/resolve`, {
        resolutionStrategy: strategy,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/conflicts"] });
      toast({ title: "Conflict resolved" });
      setResolveDialogOpen(false);
      setSelectedConflictId(null);
    },
    onError: (err: Error) =>
      toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const autoResolveMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/conflicts/auto-resolve");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/conflicts"] });
      toast({ title: "Auto-resolve completed" });
    },
    onError: (err: Error) =>
      toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const syncMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/sync/suppression");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/conflicts"] });
      toast({ title: "Sync completed" });
    },
    onError: (err: Error) =>
      toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const openResolveDialog = (conflictId: number) => {
    setSelectedConflictId(conflictId);
    setResolutionStrategy("crm_master");
    setResolveDialogOpen(true);
  };

  return (
    <div className="h-full overflow-auto bg-background text-foreground p-4 space-y-4">
      <div className="flex items-center gap-2 flex-wrap">
        <RefreshCw className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
        <h1 className="text-lg font-semibold" data-testid="text-page-title">
          Sync Conflicts
        </h1>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Pending Conflicts
            </CardTitle>
            <AlertTriangle className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="stat-pending">
              {pendingCount}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Resolved
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="stat-resolved">
              {resolvedCount}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Ignored
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="stat-ignored">
              {ignoredCount}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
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

        <Select value={entityTypeFilter} onValueChange={setEntityTypeFilter}>
          <SelectTrigger className="w-[160px]" data-testid="select-entity-type-filter">
            <SelectValue placeholder="Filter by entity" />
          </SelectTrigger>
          <SelectContent>
            {ENTITY_TYPE_OPTIONS.map((e) => (
              <SelectItem key={e} value={e} data-testid={`entity-type-option-${e}`}>
                {e.charAt(0).toUpperCase() + e.slice(1)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="ml-auto flex gap-2 flex-wrap">
          <Button
            variant="outline"
            onClick={() => autoResolveMutation.mutate()}
            disabled={autoResolveMutation.isPending}
            data-testid="button-auto-resolve"
          >
            {autoResolveMutation.isPending ? (
              <Loader2 className="h-4 w-4 mr-1 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4 mr-1" />
            )}
            Auto-resolve All
          </Button>
          <Button
            onClick={() => syncMutation.mutate()}
            disabled={syncMutation.isPending}
            data-testid="button-sync-now"
          >
            {syncMutation.isPending ? (
              <Loader2 className="h-4 w-4 mr-1 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4 mr-1" />
            )}
            Sync Now
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : conflicts.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
          <RefreshCw className="h-8 w-8 mb-2" aria-hidden="true" />
          <p className="text-sm" data-testid="text-empty-state">No sync conflicts found.</p>
        </div>
      ) : (
        <div className="border rounded-md">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>Entity Type</TableHead>
                <TableHead>Entity ID</TableHead>
                <TableHead>Conflict Type</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>External System</TableHead>
                <TableHead>Created</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {conflicts.map((conflict) => (
                <TableRow key={conflict.id} data-testid={`row-conflict-${conflict.id}`}>
                  <TableCell className="font-mono text-sm" data-testid={`text-id-${conflict.id}`}>
                    {conflict.id}
                  </TableCell>
                  <TableCell data-testid={`text-entity-type-${conflict.id}`}>
                    {conflict.entityType}
                  </TableCell>
                  <TableCell className="font-mono text-sm" data-testid={`text-entity-id-${conflict.id}`}>
                    {conflict.entityId}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={conflictTypeBadgeClasses[conflict.conflictType] || ""}
                      data-testid={`badge-conflict-type-${conflict.id}`}
                    >
                      {conflict.conflictType}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={statusBadgeClasses[conflict.status] || ""}
                      data-testid={`badge-status-${conflict.id}`}
                    >
                      {conflict.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground" data-testid={`text-external-system-${conflict.id}`}>
                    {conflict.externalSystem || "—"}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground" data-testid={`text-created-${conflict.id}`}>
                    {new Date(conflict.createdAt).toLocaleString()}
                  </TableCell>
                  <TableCell>
                    {conflict.status === "pending" && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openResolveDialog(conflict.id)}
                        data-testid={`button-resolve-${conflict.id}`}
                      >
                        Resolve
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={resolveDialogOpen} onOpenChange={setResolveDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Resolve Conflict</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Choose a resolution strategy for conflict #{selectedConflictId}:
            </p>
            <Select value={resolutionStrategy} onValueChange={setResolutionStrategy}>
              <SelectTrigger data-testid="select-resolution-strategy">
                <SelectValue placeholder="Select strategy" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="crm_master" data-testid="resolution-option-crm_master">
                  CRM Master
                </SelectItem>
                <SelectItem value="external_master" data-testid="resolution-option-external_master">
                  External Master
                </SelectItem>
                <SelectItem value="manual" data-testid="resolution-option-manual">
                  Manual
                </SelectItem>
              </SelectContent>
            </Select>
            <Button
              className="w-full"
              onClick={() => {
                if (selectedConflictId !== null) {
                  resolveMutation.mutate({
                    id: selectedConflictId,
                    strategy: resolutionStrategy,
                  });
                }
              }}
              disabled={resolveMutation.isPending}
              data-testid="button-submit-resolve"
            >
              {resolveMutation.isPending ? "Resolving..." : "Apply Resolution"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
