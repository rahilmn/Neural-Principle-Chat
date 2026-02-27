import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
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
  DialogTrigger,
} from "@/components/ui/dialog";
import { Server, Plus, Pencil, Loader2 } from "lucide-react";

interface IspConfig {
  id: number;
  provider: string;
  dailyLimit: number;
  hourlyLimit: number;
  warmupEnabled: boolean;
  warmupDays: number;
  warmupIncrementPercent: number;
  throttleDelayMs: number;
  isActive: boolean;
}

interface CheckSendResult {
  allowed: boolean;
  reason?: string;
}

const PROVIDER_OPTIONS = ["gmail", "outlook", "yahoo", "aol", "apple", "protonmail", "other"] as const;

const defaultFormState = {
  provider: "gmail",
  dailyLimit: 500,
  hourlyLimit: 50,
  warmupEnabled: false,
  warmupDays: 14,
  warmupIncrementPercent: 10,
  throttleDelayMs: 1000,
  isActive: true,
};

export default function IspConfigPage() {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingProvider, setEditingProvider] = useState<string | null>(null);
  const [form, setForm] = useState({ ...defaultFormState });
  const [checkEmail, setCheckEmail] = useState("");
  const [checkResult, setCheckResult] = useState<CheckSendResult | null>(null);

  const { data: configs = [], isLoading } = useQuery<IspConfig[]>({
    queryKey: ["/api/isp-config"],
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/isp-config", form);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/isp-config"] });
      toast({ title: "ISP config created" });
      setDialogOpen(false);
      resetForm();
    },
    onError: (err: Error) =>
      toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const updateMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("PATCH", `/api/isp-config/${editingProvider}`, form);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/isp-config"] });
      toast({ title: "ISP config updated" });
      setDialogOpen(false);
      resetForm();
    },
    onError: (err: Error) =>
      toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const checkMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/isp-config/check-send", {
        recipientEmail: checkEmail,
      });
      return (await res.json()) as CheckSendResult;
    },
    onSuccess: (data) => {
      setCheckResult(data);
    },
    onError: (err: Error) =>
      toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  function resetForm() {
    setForm({ ...defaultFormState });
    setEditingProvider(null);
  }

  function openAdd() {
    resetForm();
    setDialogOpen(true);
  }

  function openEdit(config: IspConfig) {
    setEditingProvider(config.provider);
    setForm({
      provider: config.provider,
      dailyLimit: config.dailyLimit,
      hourlyLimit: config.hourlyLimit,
      warmupEnabled: config.warmupEnabled,
      warmupDays: config.warmupDays,
      warmupIncrementPercent: config.warmupIncrementPercent,
      throttleDelayMs: config.throttleDelayMs,
      isActive: config.isActive,
    });
    setDialogOpen(true);
  }

  function handleSubmit() {
    if (editingProvider) {
      updateMutation.mutate();
    } else {
      createMutation.mutate();
    }
  }

  const isSaving = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="h-full overflow-auto bg-background text-foreground p-4 space-y-4">
      <div className="flex items-center gap-2 flex-wrap">
        <Server className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
        <h1 className="text-lg font-semibold" data-testid="text-page-title">
          ISP Configuration
        </h1>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <div className="ml-auto">
          <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) resetForm(); }}>
            <DialogTrigger asChild>
              <Button onClick={openAdd} data-testid="button-add-isp-config">
                <Plus className="h-4 w-4 mr-1" />
                Add ISP Config
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{editingProvider ? "Edit ISP Config" : "Add ISP Config"}</DialogTitle>
              </DialogHeader>
              <div className="space-y-3">
                <div className="space-y-1">
                  <Label>Provider</Label>
                  <Select
                    value={form.provider}
                    onValueChange={(v) => setForm((f) => ({ ...f, provider: v }))}
                    disabled={!!editingProvider}
                  >
                    <SelectTrigger data-testid="select-provider">
                      <SelectValue placeholder="Select provider" />
                    </SelectTrigger>
                    <SelectContent>
                      {PROVIDER_OPTIONS.map((p) => (
                        <SelectItem key={p} value={p} data-testid={`provider-option-${p}`}>
                          {p.charAt(0).toUpperCase() + p.slice(1)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label>Daily Limit</Label>
                    <Input
                      type="number"
                      value={form.dailyLimit}
                      onChange={(e) => setForm((f) => ({ ...f, dailyLimit: Number(e.target.value) }))}
                      data-testid="input-daily-limit"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Hourly Limit</Label>
                    <Input
                      type="number"
                      value={form.hourlyLimit}
                      onChange={(e) => setForm((f) => ({ ...f, hourlyLimit: Number(e.target.value) }))}
                      data-testid="input-hourly-limit"
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <Label>Warmup Enabled</Label>
                  <Switch
                    checked={form.warmupEnabled}
                    onCheckedChange={(v) => setForm((f) => ({ ...f, warmupEnabled: v }))}
                    data-testid="switch-warmup-enabled"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label>Warmup Days</Label>
                    <Input
                      type="number"
                      value={form.warmupDays}
                      onChange={(e) => setForm((f) => ({ ...f, warmupDays: Number(e.target.value) }))}
                      data-testid="input-warmup-days"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Warmup Increment %</Label>
                    <Input
                      type="number"
                      value={form.warmupIncrementPercent}
                      onChange={(e) => setForm((f) => ({ ...f, warmupIncrementPercent: Number(e.target.value) }))}
                      data-testid="input-warmup-increment"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label>Throttle Delay (ms)</Label>
                  <Input
                    type="number"
                    value={form.throttleDelayMs}
                    onChange={(e) => setForm((f) => ({ ...f, throttleDelayMs: Number(e.target.value) }))}
                    data-testid="input-throttle-delay"
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <Label>Active</Label>
                  <Switch
                    checked={form.isActive}
                    onCheckedChange={(v) => setForm((f) => ({ ...f, isActive: v }))}
                    data-testid="switch-is-active"
                  />
                </div>
                <Button
                  className="w-full"
                  onClick={handleSubmit}
                  disabled={isSaving}
                  data-testid="button-submit-isp-config"
                >
                  {isSaving ? "Saving..." : editingProvider ? "Update Config" : "Create Config"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : configs.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
          <Server className="h-8 w-8 mb-2" aria-hidden="true" />
          <p className="text-sm" data-testid="text-empty-state">No ISP configurations found.</p>
        </div>
      ) : (
        <div className="border rounded-md">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Provider</TableHead>
                <TableHead>Daily Limit</TableHead>
                <TableHead>Hourly Limit</TableHead>
                <TableHead>Warmup</TableHead>
                <TableHead>Warmup Days</TableHead>
                <TableHead>Throttle Delay (ms)</TableHead>
                <TableHead>Active</TableHead>
                <TableHead className="w-[80px]">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {configs.map((config) => (
                <TableRow key={config.id} data-testid={`row-isp-config-${config.provider}`}>
                  <TableCell className="font-medium" data-testid={`text-provider-${config.provider}`}>
                    {config.provider.charAt(0).toUpperCase() + config.provider.slice(1)}
                  </TableCell>
                  <TableCell data-testid={`text-daily-limit-${config.provider}`}>
                    {config.dailyLimit}
                  </TableCell>
                  <TableCell data-testid={`text-hourly-limit-${config.provider}`}>
                    {config.hourlyLimit}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={config.warmupEnabled ? "default" : "secondary"}
                      data-testid={`badge-warmup-${config.provider}`}
                    >
                      {config.warmupEnabled ? "Enabled" : "Disabled"}
                    </Badge>
                  </TableCell>
                  <TableCell data-testid={`text-warmup-days-${config.provider}`}>
                    {config.warmupDays}
                  </TableCell>
                  <TableCell data-testid={`text-throttle-delay-${config.provider}`}>
                    {config.throttleDelayMs}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={
                        config.isActive
                          ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                          : "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300"
                      }
                      data-testid={`badge-active-${config.provider}`}
                    >
                      {config.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => openEdit(config)}
                      data-testid={`button-edit-${config.provider}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <div className="border rounded-md p-4 space-y-3">
        <h2 className="text-md font-semibold" data-testid="text-check-send-title">Pre-Send Check</h2>
        <div className="flex items-center gap-2 flex-wrap">
          <Input
            placeholder="Recipient email address..."
            type="email"
            value={checkEmail}
            onChange={(e) => { setCheckEmail(e.target.value); setCheckResult(null); }}
            className="flex-1 min-w-[200px] max-w-sm"
            data-testid="input-check-email"
          />
          <Button
            onClick={() => checkMutation.mutate()}
            disabled={checkMutation.isPending || !checkEmail.trim()}
            data-testid="button-check-send"
          >
            {checkMutation.isPending ? "Checking..." : "Check Send"}
          </Button>
        </div>
        {checkResult && (
          <div className="flex items-center gap-2" data-testid="check-send-result">
            {checkResult.allowed ? (
              <Badge
                variant="outline"
                className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                data-testid="badge-check-allowed"
              >
                Allowed
              </Badge>
            ) : (
              <Badge
                variant="outline"
                className="bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                data-testid="badge-check-blocked"
              >
                Blocked{checkResult.reason ? `: ${checkResult.reason}` : ""}
              </Badge>
            )}
          </div>
        )}
      </div>
    </div>
  );
}