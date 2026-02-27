import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { BarChart3, Loader2 } from "lucide-react";

interface DashboardData {
  avgCompleteness: number;
  avgFreshness: number;
  avgAccuracy: number;
  avgOverall: number;
  lowQualityCount: number;
  totalEntities: number;
  breakdown?: Array<{
    id: number;
    entityType: string;
    entityId: number;
    completeness: number;
    freshness: number;
    accuracy: number;
    overall: number;
    evaluatedAt: string;
  }>;
}

function scoreColor(score: number): string {
  if (score >= 0.7) return "text-green-500";
  if (score >= 0.4) return "text-yellow-500";
  return "text-red-500";
}

function formatPct(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

export default function DataQualityPage() {
  const { toast } = useToast();
  const [entityType, setEntityType] = useState("contact");
  const [entityId, setEntityId] = useState("");

  const { data: dashboard, isLoading } = useQuery<DashboardData>({
    queryKey: ["/api/data-quality/dashboard"],
  });

  const evaluateMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/data-quality/evaluate", {
        entityType,
        entityId: parseInt(entityId),
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/data-quality/dashboard"] });
      toast({ title: "Evaluation complete", description: "Quality score has been updated." });
    },
    onError: (err: Error) => {
      toast({ title: "Evaluation failed", description: err.message, variant: "destructive" });
    },
  });

  const metrics = [
    { label: "Avg Completeness", value: dashboard?.avgCompleteness, testId: "metric-completeness" },
    { label: "Avg Freshness", value: dashboard?.avgFreshness, testId: "metric-freshness" },
    { label: "Avg Accuracy", value: dashboard?.avgAccuracy, testId: "metric-accuracy" },
    { label: "Avg Overall", value: dashboard?.avgOverall, testId: "metric-overall" },
  ];

  return (
    <div className="h-full overflow-auto bg-background text-foreground p-4 space-y-4">
      <div className="flex items-center gap-2 flex-wrap">
        <BarChart3 className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
        <h1 className="text-lg font-semibold" data-testid="text-page-title">
          Data Quality
        </h1>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            {metrics.map((m) => (
              <Card key={m.testId}>
                <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
                  <CardTitle className="text-xs font-medium text-muted-foreground">
                    {m.label}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p
                    className={`text-xl font-bold ${m.value != null ? scoreColor(m.value) : ""}`}
                    data-testid={m.testId}
                  >
                    {m.value != null ? formatPct(m.value) : "—"}
                  </p>
                </CardContent>
              </Card>
            ))}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
                <CardTitle className="text-xs font-medium text-muted-foreground">
                  Low Quality
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xl font-bold text-red-500" data-testid="metric-low-quality">
                  {dashboard?.lowQualityCount ?? "—"}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
                <CardTitle className="text-xs font-medium text-muted-foreground">
                  Total Entities
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xl font-bold" data-testid="metric-total-entities">
                  {dashboard?.totalEntities ?? "—"}
                </p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Evaluate Entity</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2 flex-wrap">
                <Select value={entityType} onValueChange={setEntityType}>
                  <SelectTrigger className="w-[160px]" data-testid="select-entity-type">
                    <SelectValue placeholder="Entity type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="contact" data-testid="option-contact">Contact</SelectItem>
                    <SelectItem value="company" data-testid="option-company">Company</SelectItem>
                  </SelectContent>
                </Select>
                <Input
                  type="number"
                  placeholder="Entity ID"
                  value={entityId}
                  onChange={(e) => setEntityId(e.target.value)}
                  className="w-[140px]"
                  data-testid="input-entity-id"
                />
                <Button
                  onClick={() => evaluateMutation.mutate()}
                  disabled={!entityId || evaluateMutation.isPending}
                  data-testid="button-evaluate"
                >
                  {evaluateMutation.isPending && (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  )}
                  Evaluate
                </Button>
              </div>
            </CardContent>
          </Card>

          {dashboard?.breakdown && dashboard.breakdown.length > 0 ? (
            <div className="border rounded-md">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Type</TableHead>
                    <TableHead>Entity ID</TableHead>
                    <TableHead>Completeness</TableHead>
                    <TableHead>Freshness</TableHead>
                    <TableHead>Accuracy</TableHead>
                    <TableHead>Overall</TableHead>
                    <TableHead>Evaluated At</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {dashboard.breakdown.map((row, idx) => (
                    <TableRow key={row.id ?? idx} data-testid={`row-quality-${row.id ?? idx}`}>
                      <TableCell className="font-medium" data-testid={`text-type-${row.id ?? idx}`}>
                        {row.entityType}
                      </TableCell>
                      <TableCell data-testid={`text-entity-id-${row.id ?? idx}`}>
                        {row.entityId}
                      </TableCell>
                      <TableCell className={scoreColor(row.completeness)} data-testid={`text-completeness-${row.id ?? idx}`}>
                        {formatPct(row.completeness)}
                      </TableCell>
                      <TableCell className={scoreColor(row.freshness)} data-testid={`text-freshness-${row.id ?? idx}`}>
                        {formatPct(row.freshness)}
                      </TableCell>
                      <TableCell className={scoreColor(row.accuracy)} data-testid={`text-accuracy-${row.id ?? idx}`}>
                        {formatPct(row.accuracy)}
                      </TableCell>
                      <TableCell className={scoreColor(row.overall)} data-testid={`text-overall-${row.id ?? idx}`}>
                        {formatPct(row.overall)}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground" data-testid={`text-evaluated-at-${row.id ?? idx}`}>
                        {new Date(row.evaluatedAt).toLocaleString()}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
              <BarChart3 className="h-8 w-8 mb-2" aria-hidden="true" />
              <p className="text-sm" data-testid="text-empty-state">No quality evaluations yet. Use the form above to evaluate an entity.</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
