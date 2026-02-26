import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { CustomerHealth, Company } from "@shared/schema";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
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
import { HeartPulse, Plus, Search, TrendingDown, TrendingUp } from "lucide-react";

const healthFormSchema = z.object({
  accountId: z.coerce.number().min(1),
  healthScore: z.coerce.number().min(0).max(100).optional(),
  churnRiskScore: z.coerce.number().min(0).max(100).optional(),
  onboardingProgress: z.coerce.number().min(0).max(100).optional(),
  lastNpsScore: z.coerce.number().min(-100).max(100).optional(),
  lastCsatScore: z.coerce.number().min(0).max(5).optional(),
});

type HealthFormValues = z.infer<typeof healthFormSchema>;

const healthColor = (score: number | null) => {
  if (score === null || score === undefined) return "secondary" as const;
  if (score >= 70) return "default" as const;
  if (score >= 40) return "secondary" as const;
  return "destructive" as const;
};

function CreateHealthDialog({ onCreated }: { onCreated: () => void }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);

  const form = useForm<HealthFormValues>({
    resolver: zodResolver(healthFormSchema),
    defaultValues: {
      accountId: undefined as unknown as number,
      healthScore: undefined,
      churnRiskScore: undefined,
      onboardingProgress: undefined,
      lastNpsScore: undefined,
      lastCsatScore: undefined,
    },
  });

  const { data: companies = [] } = useQuery<Company[]>({ queryKey: ["/api/companies"] });

  const mutation = useMutation({
    mutationFn: async (values: HealthFormValues) => {
      const body: Record<string, unknown> = { accountId: values.accountId };
      if (values.healthScore !== undefined) body.healthScore = values.healthScore;
      if (values.churnRiskScore !== undefined) body.churnRiskScore = values.churnRiskScore;
      if (values.onboardingProgress !== undefined) body.onboardingProgress = values.onboardingProgress;
      if (values.lastNpsScore !== undefined) body.lastNpsScore = values.lastNpsScore;
      if (values.lastCsatScore !== undefined) body.lastCsatScore = values.lastCsatScore;
      await apiRequest("POST", "/api/customer-health", body);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/customer-health"] });
      toast({ title: "Health record created" });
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
        <Button data-testid="button-create-health">
          <Plus className="h-4 w-4 mr-1" />
          Add Record
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Customer Health Record</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit((values) => mutation.mutate(values))} className="space-y-3">
            <FormField
              control={form.control}
              name="accountId"
              render={({ field }) => (
                <FormItem>
                  <Select value={field.value ? String(field.value) : ""} onValueChange={(v) => field.onChange(Number(v))}>
                    <FormControl>
                      <SelectTrigger data-testid="select-health-account">
                        <SelectValue placeholder="Company *" />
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
            <div className="flex gap-2 flex-wrap">
              <FormField
                control={form.control}
                name="healthScore"
                render={({ field }) => (
                  <FormItem className="flex-1">
                    <FormControl>
                      <Input
                        placeholder="Health (0-100)"
                        type="number"
                        {...field}
                        value={field.value ?? ""}
                        onChange={(e) => field.onChange(e.target.value === "" ? undefined : Number(e.target.value))}
                        data-testid="input-health-score"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="churnRiskScore"
                render={({ field }) => (
                  <FormItem className="flex-1">
                    <FormControl>
                      <Input
                        placeholder="Churn risk (0-100)"
                        type="number"
                        {...field}
                        value={field.value ?? ""}
                        onChange={(e) => field.onChange(e.target.value === "" ? undefined : Number(e.target.value))}
                        data-testid="input-churn-risk"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>
            <div className="flex gap-2 flex-wrap">
              <FormField
                control={form.control}
                name="onboardingProgress"
                render={({ field }) => (
                  <FormItem className="flex-1">
                    <FormControl>
                      <Input
                        placeholder="Onboarding % (0-100)"
                        type="number"
                        {...field}
                        value={field.value ?? ""}
                        onChange={(e) => field.onChange(e.target.value === "" ? undefined : Number(e.target.value))}
                        data-testid="input-onboarding"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="lastNpsScore"
                render={({ field }) => (
                  <FormItem className="flex-1">
                    <FormControl>
                      <Input
                        placeholder="NPS (-100 to 100)"
                        type="number"
                        {...field}
                        value={field.value ?? ""}
                        onChange={(e) => field.onChange(e.target.value === "" ? undefined : Number(e.target.value))}
                        data-testid="input-nps"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="lastCsatScore"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input
                      placeholder="CSAT (0-5)"
                      type="number"
                      step="0.1"
                      {...field}
                      value={field.value ?? ""}
                      onChange={(e) => field.onChange(e.target.value === "" ? undefined : Number(e.target.value))}
                      data-testid="input-csat"
                    />
                  </FormControl>
                </FormItem>
              )}
            />
            <Button
              type="submit"
              className="w-full"
              disabled={mutation.isPending}
              data-testid="button-submit-health"
            >
              {mutation.isPending ? "Creating..." : "Create Record"}
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

export default function CustomerHealthPage() {
  const [search, setSearch] = useState("");
  const { data: healthRecords = [], isLoading } = useQuery<CustomerHealth[]>({
    queryKey: ["/api/customer-health"],
  });
  const { data: companies = [] } = useQuery<Company[]>({ queryKey: ["/api/companies"] });

  const companyMap = new Map(companies.map((c) => [c.id, c.name]));

  const filtered = healthRecords.filter((h) => {
    if (!search) return true;
    const companyName = h.accountId ? companyMap.get(h.accountId) : "";
    return companyName?.toLowerCase().includes(search.toLowerCase());
  });

  return (
    <div className="p-4 space-y-4 h-full overflow-auto">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h1 className="text-lg font-semibold" data-testid="text-page-title">Customer Health</h1>
          <p className="text-sm text-muted-foreground" data-testid="text-health-count">{healthRecords.length} records</p>
        </div>
        <CreateHealthDialog onCreated={() => {}} />
      </div>

      <div className="relative">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search by company..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
          data-testid="input-search-health"
        />
      </div>

      {isLoading ? (
        <div className="text-sm text-muted-foreground">Loading...</div>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            <HeartPulse className="h-8 w-8 mx-auto mb-2 opacity-40" />
            <p data-testid="text-empty-state">No health records found</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3">
          {filtered.map((record) => (
            <Card key={record.id} className="hover-elevate" data-testid={`card-health-${record.id}`}>
              <CardContent className="p-3">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-sm truncate" data-testid={`text-health-company-${record.id}`}>
                      {record.accountId ? companyMap.get(record.accountId) || `Account #${record.accountId}` : "Unknown"}
                    </p>
                  </div>
                  <Badge variant={healthColor(record.healthScore)} className="text-[10px] shrink-0">
                    {record.healthScore !== null && record.healthScore !== undefined ? `${record.healthScore}%` : "N/A"}
                  </Badge>
                </div>
                <div className="space-y-2">
                  {record.healthScore !== null && record.healthScore !== undefined && (
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                        <span>Health Score</span>
                        <span>{record.healthScore}%</span>
                      </div>
                      <Progress value={record.healthScore} className="h-1.5" />
                    </div>
                  )}
                  {record.onboardingProgress !== null && record.onboardingProgress !== undefined && (
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                        <span>Onboarding</span>
                        <span>{record.onboardingProgress}%</span>
                      </div>
                      <Progress value={record.onboardingProgress} className="h-1.5" />
                    </div>
                  )}
                  <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground flex-wrap">
                    {record.churnRiskScore !== null && record.churnRiskScore !== undefined && (
                      <span className="flex items-center gap-1">
                        {record.churnRiskScore >= 50 ? (
                          <TrendingDown className="h-3 w-3 text-destructive" />
                        ) : (
                          <TrendingUp className="h-3 w-3" />
                        )}
                        Churn Risk: {record.churnRiskScore}%
                      </span>
                    )}
                    {record.lastNpsScore !== null && record.lastNpsScore !== undefined && (
                      <span>NPS: {record.lastNpsScore}</span>
                    )}
                    {record.lastCsatScore !== null && record.lastCsatScore !== undefined && (
                      <span>CSAT: {record.lastCsatScore}</span>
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
