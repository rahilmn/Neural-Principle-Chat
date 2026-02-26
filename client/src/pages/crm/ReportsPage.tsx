import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  BarChart3,
  PieChart,
  LineChart,
  Table2,
  Plus,
  Play,
  Trash2,
  Edit,
  Filter,
  X,
} from "lucide-react";
import { Textarea } from "@/components/ui/textarea";

type ReportType = "deals" | "activities" | "contacts" | "revenue";
type ChartType = "bar" | "line" | "pie" | "table" | "funnel";

const REPORT_TYPES: { value: ReportType; label: string }[] = [
  { value: "deals", label: "Deals" },
  { value: "activities", label: "Activities" },
  { value: "contacts", label: "Contacts" },
  { value: "revenue", label: "Revenue" },
];

const CHART_TYPES: { value: ChartType; label: string; icon: typeof BarChart3 }[] = [
  { value: "bar", label: "Bar Chart", icon: BarChart3 },
  { value: "line", label: "Line Chart", icon: LineChart },
  { value: "pie", label: "Pie Chart", icon: PieChart },
  { value: "table", label: "Table", icon: Table2 },
  { value: "funnel", label: "Funnel", icon: Filter },
];

const METRICS_OPTIONS = [
  { value: "count", label: "Count" },
  { value: "sum_value", label: "Sum Value" },
  { value: "avg_value", label: "Average Value" },
];

function getChartIcon(chartType: string) {
  switch (chartType) {
    case "bar": return BarChart3;
    case "line": return LineChart;
    case "pie": return PieChart;
    case "table": return Table2;
    case "funnel": return Filter;
    default: return BarChart3;
  }
}

function getReportTypeColor(type: string): "default" | "secondary" | "outline" {
  switch (type) {
    case "deals": return "default";
    case "activities": return "secondary";
    case "contacts": return "outline";
    case "revenue": return "default";
    default: return "secondary";
  }
}

interface ReportFormState {
  title: string;
  description: string;
  reportType: ReportType;
  chartType: ChartType;
  filters: string;
  groupBy: string;
  metrics: string[];
  isDefault: boolean;
}

const initialFormState: ReportFormState = {
  title: "",
  description: "",
  reportType: "deals",
  chartType: "bar",
  filters: "{}",
  groupBy: "",
  metrics: ["count"],
  isDefault: false,
};

export default function ReportsPage() {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<ReportFormState>({ ...initialFormState });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [viewingId, setViewingId] = useState<number | null>(null);

  const { data: reports = [], isLoading } = useQuery<any[]>({
    queryKey: ["/api/custom-reports"],
  });

  const { data: reportResults, isLoading: isRunning } = useQuery<any>({
    queryKey: ["/api/custom-reports", viewingId, "run"],
    enabled: viewingId !== null,
  });

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      await apiRequest("POST", "/api/custom-reports", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/custom-reports"] });
      toast({ title: "Report created" });
      closeDialog();
    },
    onError: (err: Error) => {
      toast({ title: "Failed to create report", description: err.message, variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: any }) => {
      await apiRequest("PATCH", `/api/custom-reports/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/custom-reports"] });
      toast({ title: "Report updated" });
      closeDialog();
    },
    onError: (err: Error) => {
      toast({ title: "Failed to update report", description: err.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/custom-reports/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/custom-reports"] });
      toast({ title: "Report deleted" });
      if (viewingId) setViewingId(null);
    },
    onError: (err: Error) => {
      toast({ title: "Failed to delete report", description: err.message, variant: "destructive" });
    },
  });

  function closeDialog() {
    setDialogOpen(false);
    setStep(1);
    setForm({ ...initialFormState });
    setEditingId(null);
  }

  function openCreate() {
    setForm({ ...initialFormState });
    setEditingId(null);
    setStep(1);
    setDialogOpen(true);
  }

  function openEdit(report: any) {
    setForm({
      title: report.title || "",
      description: report.description || "",
      reportType: report.reportType || "deals",
      chartType: report.chartType || "bar",
      filters: typeof report.filters === "object" ? JSON.stringify(report.filters) : report.filters || "{}",
      groupBy: report.groupBy || "",
      metrics: report.metrics || ["count"],
      isDefault: report.isDefault || false,
    });
    setEditingId(report.id);
    setStep(1);
    setDialogOpen(true);
  }

  function handleSave() {
    let parsedFilters = {};
    try {
      parsedFilters = JSON.parse(form.filters);
    } catch {
      toast({ title: "Invalid JSON in filters", variant: "destructive" });
      return;
    }

    const payload = {
      title: form.title,
      description: form.description,
      reportType: form.reportType,
      chartType: form.chartType,
      filters: parsedFilters,
      groupBy: form.groupBy || null,
      metrics: form.metrics,
      isDefault: form.isDefault,
    };

    if (editingId) {
      updateMutation.mutate({ id: editingId, data: payload });
    } else {
      createMutation.mutate(payload);
    }
  }

  function toggleMetric(metric: string) {
    setForm((prev) => ({
      ...prev,
      metrics: prev.metrics.includes(metric)
        ? prev.metrics.filter((m) => m !== metric)
        : [...prev.metrics, metric],
    }));
  }

  const isSaving = createMutation.isPending || updateMutation.isPending;

  if (viewingId) {
    const report = reports.find((r: any) => r.id === viewingId);
    return (
      <div className="h-full overflow-auto p-6 space-y-6">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <Button
              variant="ghost"
              size="sm"
              data-testid="button-back-to-reports"
              onClick={() => setViewingId(null)}
            >
              <X className="h-4 w-4 mr-1" /> Back to Reports
            </Button>
            <h1 className="text-2xl font-bold font-heading mt-2" data-testid="text-report-title">
              {report?.title || "Report Results"}
            </h1>
            {report?.description && (
              <p className="text-muted-foreground text-sm">{report.description}</p>
            )}
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {report && (
              <>
                <Badge variant={getReportTypeColor(report.reportType)} data-testid="badge-report-type">
                  {report.reportType}
                </Badge>
                {(() => {
                  const Icon = getChartIcon(report.chartType);
                  return <Icon className="h-4 w-4 text-muted-foreground" />;
                })()}
              </>
            )}
          </div>
        </div>

        {isRunning ? (
          <div className="py-12 text-muted-foreground" data-testid="text-loading-results">
            Running report\u2026
          </div>
        ) : !reportResults ? (
          <div className="py-12 text-muted-foreground" data-testid="text-no-results">
            No results available
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Card>
                <CardContent className="p-4">
                  <p className="text-xs text-muted-foreground">Total Records</p>
                  <p className="text-2xl font-bold" data-testid="stat-total-records">
                    {reportResults.totalRecords ?? 0}
                  </p>
                </CardContent>
              </Card>
              {reportResults.metrics && typeof reportResults.metrics === "object" && (
                <>
                  {reportResults.metrics.count !== undefined && (
                    <Card>
                      <CardContent className="p-4">
                        <p className="text-xs text-muted-foreground">Count</p>
                        <p className="text-2xl font-bold" data-testid="stat-count">
                          {reportResults.metrics.count}
                        </p>
                      </CardContent>
                    </Card>
                  )}
                  {reportResults.metrics.sum_value !== undefined && (
                    <Card>
                      <CardContent className="p-4">
                        <p className="text-xs text-muted-foreground">Sum Value</p>
                        <p className="text-2xl font-bold" data-testid="stat-sum-value">
                          ${Number(reportResults.metrics.sum_value || 0).toLocaleString()}
                        </p>
                      </CardContent>
                    </Card>
                  )}
                  {reportResults.metrics.avg_value !== undefined && (
                    <Card>
                      <CardContent className="p-4">
                        <p className="text-xs text-muted-foreground">Average Value</p>
                        <p className="text-2xl font-bold" data-testid="stat-avg-value">
                          ${Number(reportResults.metrics.avg_value || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}
                        </p>
                      </CardContent>
                    </Card>
                  )}
                </>
              )}
            </div>

            {reportResults.grouped && Object.keys(reportResults.grouped).length > 0 && (
              <div className="space-y-4">
                <h2 className="text-lg font-semibold" data-testid="text-grouped-heading">Grouped Results</h2>
                {Object.entries(reportResults.grouped as Record<string, any>).map(([group, groupData]: [string, any]) => (
                  <Card key={group}>
                    <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
                      <CardTitle className="text-base">{group}</CardTitle>
                      {typeof groupData === "object" && groupData.count !== undefined && (
                        <Badge variant="secondary">{groupData.count} items</Badge>
                      )}
                    </CardHeader>
                    <CardContent>
                      {typeof groupData === "object" && !Array.isArray(groupData) ? (
                        <div className="flex flex-wrap gap-2">
                          {Object.entries(groupData).map(([key, val]) => (
                            <Badge key={key} variant="outline">
                              {key}: {String(val)}
                            </Badge>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-muted-foreground">{String(groupData)}</p>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            {reportResults.data && Array.isArray(reportResults.data) && reportResults.data.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Data</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          {Object.keys(reportResults.data[0]).map((key) => (
                            <TableHead key={key}>{key}</TableHead>
                          ))}
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {reportResults.data.map((row: any, idx: number) => (
                          <TableRow key={idx} data-testid={`row-data-${idx}`}>
                            {Object.values(row).map((val: any, ci: number) => (
                              <TableCell key={ci}>
                                {val === null || val === undefined
                                  ? "-"
                                  : typeof val === "object"
                                    ? JSON.stringify(val)
                                    : String(val)}
                              </TableCell>
                            ))}
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="h-full overflow-auto p-6 space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold font-heading" data-testid="text-reports-title">Custom Reports</h1>
          <p className="text-muted-foreground text-sm">Build and run custom reports</p>
        </div>
        <Button data-testid="button-create-report" onClick={openCreate}>
          <Plus className="h-4 w-4 mr-1" /> Create Report
        </Button>
      </div>

      {isLoading ? (
        <div className="py-12 text-muted-foreground">Loading reports\u2026</div>
      ) : reports.length === 0 ? (
        <div className="py-12 text-muted-foreground" data-testid="text-no-reports">
          No reports configured. Initialize one to begin.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {reports.map((report: any) => {
            const Icon = getChartIcon(report.chartType);
            return (
              <Card key={report.id} data-testid={`card-report-${report.id}`}>
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Icon className="h-5 w-5 text-muted-foreground shrink-0" />
                      <span className="font-medium truncate" data-testid={`text-report-title-${report.id}`}>
                        {report.title}
                      </span>
                    </div>
                    <Badge variant={getReportTypeColor(report.reportType)} data-testid={`badge-type-${report.id}`}>
                      {report.reportType}
                    </Badge>
                  </div>
                  {report.description && (
                    <p className="text-sm text-muted-foreground line-clamp-2">{report.description}</p>
                  )}
                  <div className="flex items-center gap-2 flex-wrap">
                    {report.metrics && report.metrics.map((m: string) => (
                      <Badge key={m} variant="outline" className="text-xs">{m}</Badge>
                    ))}
                    {report.groupBy && (
                      <Badge variant="secondary" className="text-xs">Group: {report.groupBy}</Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-1 pt-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      data-testid={`button-view-${report.id}`}
                      onClick={() => setViewingId(report.id)}
                    >
                      <Play className="h-4 w-4 mr-1" /> View Results
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      data-testid={`button-edit-${report.id}`}
                      onClick={() => openEdit(report)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      data-testid={`button-delete-${report.id}`}
                      onClick={() => deleteMutation.mutate(report.id)}
                      disabled={deleteMutation.isPending}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={(open) => { if (!open) closeDialog(); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle data-testid="text-dialog-title">
              {editingId ? "Edit Report" : "Create Report"} - Step {step} of 4
            </DialogTitle>
          </DialogHeader>

          {step === 1 && (
            <div className="space-y-4">
              <Label>Report Type</Label>
              <div className="grid grid-cols-2 gap-2">
                {REPORT_TYPES.map((rt) => (
                  <Button
                    key={rt.value}
                    variant={form.reportType === rt.value ? "default" : "outline"}
                    className="justify-start"
                    data-testid={`button-type-${rt.value}`}
                    onClick={() => setForm((p) => ({ ...p, reportType: rt.value }))}
                  >
                    {rt.label}
                  </Button>
                ))}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <Label>Filters (JSON)</Label>
                <Textarea
                  value={form.filters}
                  onChange={(e) => setForm((p) => ({ ...p, filters: e.target.value }))}
                  data-testid="input-filters"
                  className="font-mono text-sm mt-1"
                  rows={4}
                />
              </div>
              <div>
                <Label>Group By</Label>
                <Input
                  value={form.groupBy}
                  onChange={(e) => setForm((p) => ({ ...p, groupBy: e.target.value }))}
                  placeholder="e.g. stage, status, assignedTo"
                  data-testid="input-group-by"
                  className="mt-1"
                />
              </div>
              <div>
                <Label>Metrics</Label>
                <div className="flex flex-wrap gap-2 mt-1">
                  {METRICS_OPTIONS.map((m) => (
                    <Button
                      key={m.value}
                      variant={form.metrics.includes(m.value) ? "default" : "outline"}
                      size="sm"
                      data-testid={`button-metric-${m.value}`}
                      onClick={() => toggleMetric(m.value)}
                    >
                      {m.label}
                    </Button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <Label>Chart Type</Label>
              <div className="grid grid-cols-2 gap-2">
                {CHART_TYPES.map((ct) => {
                  const Icon = ct.icon;
                  return (
                    <Button
                      key={ct.value}
                      variant={form.chartType === ct.value ? "default" : "outline"}
                      className="justify-start gap-2"
                      data-testid={`button-chart-${ct.value}`}
                      onClick={() => setForm((p) => ({ ...p, chartType: ct.value }))}
                    >
                      <Icon className="h-4 w-4" /> {ct.label}
                    </Button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <div>
                <Label>Report Title</Label>
                <Input
                  value={form.title}
                  onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                  placeholder="My Custom Report"
                  data-testid="input-title"
                  className="mt-1"
                />
              </div>
              <div>
                <Label>Description</Label>
                <Textarea
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Describe what this report shows..."
                  data-testid="input-description"
                  className="mt-1"
                  rows={3}
                />
              </div>
            </div>
          )}

          <DialogFooter className="flex items-center justify-between gap-2">
            <div>
              {step > 1 && (
                <Button
                  variant="outline"
                  data-testid="button-prev-step"
                  onClick={() => setStep((s) => s - 1)}
                >
                  Back
                </Button>
              )}
            </div>
            <div className="flex gap-2">
              <Button variant="ghost" data-testid="button-cancel" onClick={closeDialog}>
                Cancel
              </Button>
              {step < 4 ? (
                <Button data-testid="button-next-step" onClick={() => setStep((s) => s + 1)}>
                  Next
                </Button>
              ) : (
                <Button
                  data-testid="button-save-report"
                  onClick={handleSave}
                  disabled={!form.title.trim() || isSaving}
                >
                  {isSaving ? "Saving..." : editingId ? "Update Report" : "Create Report"}
                </Button>
              )}
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
