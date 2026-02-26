import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { DollarSign, TrendingUp, Trophy, XCircle, BarChart3, Calendar } from "lucide-react";
import type { Deal } from "@shared/schema";

interface ForecastData {
  totalPipeline: number;
  totalWeighted: number;
  closedWon: number;
  closedLost: number;
  byStage: Record<string, { count: number; totalValue: number; weightedValue: number }>;
  stageMap: Record<string, { displayName: string; probability: number }>;
  dealCount: number;
}

const STAGE_COLORS: Record<string, string> = {
  discovery: "bg-blue-500",
  proposal_requested: "bg-yellow-500",
  proposal_shared: "bg-amber-500",
  revision: "bg-orange-500",
  it_due_diligence: "bg-purple-500",
  negotiation: "bg-indigo-500",
  won: "bg-green-500",
  closed_won: "bg-green-500",
  lost: "bg-red-500",
  closed_lost: "bg-red-500",
  cold: "bg-gray-500",
};

const STAGE_TEXT_COLORS: Record<string, string> = {
  discovery: "text-blue-700 dark:text-blue-300",
  proposal_requested: "text-yellow-700 dark:text-yellow-300",
  proposal_shared: "text-amber-700 dark:text-amber-300",
  revision: "text-orange-700 dark:text-orange-300",
  it_due_diligence: "text-purple-700 dark:text-purple-300",
  negotiation: "text-indigo-700 dark:text-indigo-300",
  won: "text-green-700 dark:text-green-300",
  closed_won: "text-green-700 dark:text-green-300",
  lost: "text-red-700 dark:text-red-300",
  closed_lost: "text-red-700 dark:text-red-300",
  cold: "text-gray-700 dark:text-gray-300",
};

type TimeFilter = "all" | "quarter" | "month";

function formatCurrency(value: number): string {
  return "$" + value.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

function formatStageName(stage: string, stageMap?: Record<string, { displayName: string; probability: number }>): string {
  if (stageMap?.[stage]?.displayName) return stageMap[stage].displayName;
  return stage.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function isInTimeRange(dateStr: string | null | undefined, filter: TimeFilter): boolean {
  if (filter === "all" || !dateStr) return true;
  const date = new Date(dateStr);
  const now = new Date();
  if (filter === "month") {
    return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
  }
  const quarterStart = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1);
  const quarterEnd = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3 + 3, 0, 23, 59, 59);
  return date >= quarterStart && date <= quarterEnd;
}

export default function ForecastingPage() {
  const [timeFilter, setTimeFilter] = useState<TimeFilter>("all");

  const { data: forecast, isLoading: forecastLoading } = useQuery<ForecastData>({
    queryKey: ["/api/forecasting"],
  });

  const { data: deals, isLoading: dealsLoading } = useQuery<Deal[]>({
    queryKey: ["/api/deals"],
  });

  const isLoading = forecastLoading || dealsLoading;

  const filteredDeals = (deals || []).filter((d) => isInTimeRange(d.createdAt as any, timeFilter));

  const computedData = (() => {
    if (timeFilter === "all" && forecast) {
      return forecast;
    }
    let totalPipeline = 0, totalWeighted = 0, closedWon = 0, closedLost = 0;
    const byStage: Record<string, { count: number; totalValue: number; weightedValue: number }> = {};
    for (const deal of filteredDeals) {
      const stage = deal.stage || "discovery";
      const val = parseFloat(deal.value || "0");
      const prob = forecast?.stageMap?.[stage]?.probability ?? (deal.probability || 0);
      if (!byStage[stage]) byStage[stage] = { count: 0, totalValue: 0, weightedValue: 0 };
      byStage[stage].count++;
      byStage[stage].totalValue += val;
      byStage[stage].weightedValue += val * (prob / 100);
      if (stage === "won" || stage === "closed_won") closedWon += val;
      else if (stage === "lost" || stage === "closed_lost") closedLost += val;
      else { totalPipeline += val; totalWeighted += val * (prob / 100); }
    }
    return { totalPipeline, totalWeighted, closedWon, closedLost, byStage, stageMap: forecast?.stageMap || {}, dealCount: filteredDeals.length };
  })();

  const maxStageValue = Math.max(...Object.values(computedData.byStage).map((s) => s.totalValue), 1);

  const summaryCards = [
    { title: "Total Pipeline", value: computedData.totalPipeline, icon: DollarSign, color: "text-blue-600 dark:text-blue-400" },
    { title: "Weighted Forecast", value: computedData.totalWeighted, icon: TrendingUp, color: "text-indigo-600 dark:text-indigo-400" },
    { title: "Closed Won", value: computedData.closedWon, icon: Trophy, color: "text-green-600 dark:text-green-400" },
    { title: "Closed Lost", value: computedData.closedLost, icon: XCircle, color: "text-red-600 dark:text-red-400" },
  ];

  const stageEntries = Object.entries(computedData.byStage).sort((a, b) => b[1].totalValue - a[1].totalValue);

  if (isLoading) {
    return (
      <div className="h-full overflow-auto p-6 space-y-6">
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
        <Skeleton className="h-96" />
      </div>
    );
  }

  return (
    <div className="h-full overflow-auto p-6 space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-6 w-6 text-muted-foreground" />
          <h1 className="text-2xl font-bold font-heading" data-testid="text-forecasting-title">Sales Forecasting</h1>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Calendar className="h-4 w-4 text-muted-foreground" />
          <Button
            variant={timeFilter === "all" ? "default" : "outline"}
            size="sm"
            onClick={() => setTimeFilter("all")}
            data-testid="button-filter-all"
          >
            All Time
          </Button>
          <Button
            variant={timeFilter === "quarter" ? "default" : "outline"}
            size="sm"
            onClick={() => setTimeFilter("quarter")}
            data-testid="button-filter-quarter"
          >
            This Quarter
          </Button>
          <Button
            variant={timeFilter === "month" ? "default" : "outline"}
            size="sm"
            onClick={() => setTimeFilter("month")}
            data-testid="button-filter-month"
          >
            This Month
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {summaryCards.map((card) => (
          <Card key={card.title}>
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{card.title}</CardTitle>
              <card.icon className={`h-5 w-5 ${card.color}`} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid={`text-${card.title.toLowerCase().replace(/\s/g, "-")}`}>
                {formatCurrency(card.value)}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
          <CardTitle className="text-lg font-semibold">Stage Breakdown</CardTitle>
          <Badge variant="secondary" data-testid="badge-deal-count">{computedData.dealCount} deals</Badge>
        </CardHeader>
        <CardContent>
          {stageEntries.length === 0 ? (
            <p className="text-muted-foreground py-8" data-testid="text-no-deals">No deals detected for the selected period.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm" data-testid="table-stage-breakdown">
                <thead>
                  <tr className="border-b text-left">
                    <th className="py-3 pr-4 font-medium text-muted-foreground">Stage</th>
                    <th className="py-3 pr-4 font-medium text-muted-foreground text-right">Deals</th>
                    <th className="py-3 pr-4 font-medium text-muted-foreground text-right">Total Value</th>
                    <th className="py-3 pr-4 font-medium text-muted-foreground text-right">Weighted Value</th>
                    <th className="py-3 pr-4 font-medium text-muted-foreground text-right">Avg Deal Size</th>
                    <th className="py-3 font-medium text-muted-foreground min-w-[200px]">Distribution</th>
                  </tr>
                </thead>
                <tbody>
                  {stageEntries.map(([stage, data]) => {
                    const avgDealSize = data.count > 0 ? data.totalValue / data.count : 0;
                    const barWidth = (data.totalValue / maxStageValue) * 100;
                    const barColor = STAGE_COLORS[stage] || "bg-gray-400";
                    const textColor = STAGE_TEXT_COLORS[stage] || "text-muted-foreground";

                    return (
                      <tr key={stage} className="border-b last:border-b-0" data-testid={`row-stage-${stage}`}>
                        <td className="py-3 pr-4">
                          <span className={`font-medium ${textColor}`}>
                            {formatStageName(stage, computedData.stageMap)}
                          </span>
                        </td>
                        <td className="py-3 pr-4 text-right tabular-nums" data-testid={`text-count-${stage}`}>
                          {data.count}
                        </td>
                        <td className="py-3 pr-4 text-right font-medium tabular-nums" data-testid={`text-value-${stage}`}>
                          {formatCurrency(data.totalValue)}
                        </td>
                        <td className="py-3 pr-4 text-right tabular-nums text-muted-foreground" data-testid={`text-weighted-${stage}`}>
                          {formatCurrency(data.weightedValue)}
                        </td>
                        <td className="py-3 pr-4 text-right tabular-nums text-muted-foreground" data-testid={`text-avg-${stage}`}>
                          {formatCurrency(avgDealSize)}
                        </td>
                        <td className="py-3">
                          <div className="h-3 w-full rounded-md bg-muted overflow-hidden" data-testid={`bar-${stage}`}>
                            <div
                              className={`h-full rounded-md transition-all ${barColor}`}
                              style={{ width: `${barWidth}%` }}
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
