import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ShieldOff, Plus, Search, Trash2 } from "lucide-react";

interface SuppressionEntry {
  id: number;
  email: string;
  reason: string | null;
  source: string | null;
  suppressedAt: string | null;
  isActive: boolean;
}

type FilterTab = "all" | "active" | "removed";

export default function SuppressionPage() {
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<FilterTab>("all");
  const [addOpen, setAddOpen] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [newReason, setNewReason] = useState("");

  const { data: entries = [], isLoading } = useQuery<SuppressionEntry[]>({
    queryKey: ["/api/suppression-lists"],
  });

  const addMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/suppression-lists", {
        email: newEmail,
        reason: newReason || undefined,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/suppression-lists"] });
      toast({ title: "Suppression added" });
      setAddOpen(false);
      setNewEmail("");
      setNewReason("");
    },
    onError: (err: Error) =>
      toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const removeMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/suppression-lists/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/suppression-lists"] });
      toast({ title: "Suppression removed" });
    },
    onError: (err: Error) =>
      toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const filtered = entries.filter((e) => {
    if (tab === "active" && !e.isActive) return false;
    if (tab === "removed" && e.isActive) return false;
    if (search && !e.email.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const tabs: { key: FilterTab; label: string }[] = [
    { key: "all", label: "All" },
    { key: "active", label: "Active" },
    { key: "removed", label: "Removed" },
  ];

  return (
    <div className="h-full overflow-auto bg-background text-foreground p-4 space-y-4">
      <div className="flex items-center gap-2 flex-wrap">
        <ShieldOff className="h-5 w-5 text-muted-foreground" />
        <h1 className="text-lg font-semibold" data-testid="text-page-title">
          Suppression Lists
        </h1>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8"
            data-testid="input-search-suppression"
          />
        </div>

        <div className="flex gap-1">
          {tabs.map((t) => (
            <Button
              key={t.key}
              variant={tab === t.key ? "default" : "outline"}
              size="sm"
              onClick={() => setTab(t.key)}
              data-testid={`button-tab-${t.key}`}
            >
              {t.label}
            </Button>
          ))}
        </div>

        <div className="ml-auto">
          <Dialog open={addOpen} onOpenChange={setAddOpen}>
            <DialogTrigger asChild>
              <Button data-testid="button-add-suppression">
                <Plus className="h-4 w-4 mr-1" />
                Add Suppression
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Suppression</DialogTitle>
              </DialogHeader>
              <div className="space-y-3">
                <Input
                  placeholder="Email address"
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  data-testid="input-suppression-email"
                />
                <Input
                  placeholder="Reason (optional)"
                  value={newReason}
                  onChange={(e) => setNewReason(e.target.value)}
                  data-testid="input-suppression-reason"
                />
                <Button
                  className="w-full"
                  onClick={() => addMutation.mutate()}
                  disabled={addMutation.isPending || !newEmail}
                  data-testid="button-submit-suppression"
                >
                  {addMutation.isPending ? "Adding..." : "Add to Suppression List"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-12 text-muted-foreground text-sm">
          Loading...
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-muted-foreground text-sm gap-2">
          <ShieldOff className="h-8 w-8" />
          <p>No suppression entries found</p>
        </div>
      ) : (
        <div className="border rounded-md">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Email</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Source</TableHead>
                <TableHead>Suppressed At</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-[80px]" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((entry) => (
                <TableRow key={entry.id} data-testid={`row-suppression-${entry.id}`}>
                  <TableCell className="font-medium" data-testid={`text-email-${entry.id}`}>
                    {entry.email}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {entry.reason || "—"}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {entry.source || "—"}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {entry.suppressedAt
                      ? new Date(entry.suppressedAt).toLocaleDateString()
                      : "—"}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={entry.isActive ? "default" : "secondary"}
                      data-testid={`badge-status-${entry.id}`}
                    >
                      {entry.isActive ? "Active" : "Removed"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {entry.isActive && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => removeMutation.mutate(entry.id)}
                        disabled={removeMutation.isPending}
                        data-testid={`button-remove-${entry.id}`}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    )}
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
