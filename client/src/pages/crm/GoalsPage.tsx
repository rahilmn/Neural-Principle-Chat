import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import {
  Target,
  TrendingUp,
  DollarSign,
  Activity,
  RefreshCw,
  Plus,
  Trash2,
} from "lucide-react";

type GoalFilter = "all" | "active" | "completed" | "missed";

interface Goal {
  id: number;
  title: string;
  type: "deals_won" | "revenue" | "activities";
  targetValue: number;
  currentValue: number;
  period: "weekly" | "monthly" | "quarterly" | "yearly";
  periodStart: string;
  periodEnd: string;
  assigneeType?: string;
  assigneeId?: number;
  pipelineId?: number;
  activityType?: string;
  status: "active" | "completed" | "missed";
}

function getTypeIcon(type: string) {
  switch (type) {
    case "deals_won":
      return <TrendingUp className="h-4 w-4" />;
    case "revenue":
      return <DollarSign className="h-4 w-4" />;
    case "activities":
      return <Activity className="h-4 w-4" />;
    default:
      return <Target className="h-4 w-4" />;
  }
}

function getExpectedProgress(periodStart: string, periodEnd: string): number {
  const start = new Date(periodStart).getTime();
  const end = new Date(periodEnd).getTime();
  const now = Date.now();
  if (now >= end) return 100;
  if (now <= start) return 0;
  return ((now - start) / (end - start)) * 100;
}

function getProgressColor(goal: Goal): string {
  if (goal.status === "missed") return "text-red-500";
  const pct = goal.targetValue > 0 ? (goal.currentValue / goal.targetValue) * 100 : 0;
  const expected = getExpectedProgress(goal.periodStart, goal.periodEnd);
  if (pct >= expected) return "text-green-500";
  return "text-yellow-500";
}

function getProgressBarClass(goal: Goal): string {
  if (goal.status === "missed") return "[&>div]:bg-red-500";
  const pct = goal.targetValue > 0 ? (goal.currentValue / goal.targetValue) * 100 : 0;
  const expected = getExpectedProgress(goal.periodStart, goal.periodEnd);
  if (pct >= expected) return "[&>div]:bg-green-500";
  return "[&>div]:bg-yellow-500";
}

function getStatusBadgeVariant(status: string) {
  switch (status) {
    case "active":
      return "secondary";
    case "completed":
      return "default";
    case "missed":
      return "destructive";
    default:
      return "outline" as const;
  }
}

export default function GoalsPage() {
  const { toast } = useToast();
  const [filter, setFilter] = useState<GoalFilter>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    type: "deals_won" as "deals_won" | "revenue" | "activities",
    targetValue: "",
    period: "monthly" as "weekly" | "monthly" | "quarterly" | "yearly",
    periodStart: "",
    periodEnd: "",
  });

  const { data: goals = [], isLoading } = useQuery<Goal[]>({
    queryKey: ["/api/goals", filter],
    queryFn: async () => {
      const params = filter !== "all" ? `?status=${filter}` : "";
      const res = await fetch(`/api/goals${params}`);
      if (!res.ok) throw new Error("Failed to fetch goals");
      return res.json();
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: Record<string, unknown>) => {
      await apiRequest("POST", "/api/goals", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/goals"] });
      toast({ title: "Goal created" });
      setDialogOpen(false);
      setFormData({
        title: "",
        type: "deals_won",
        targetValue: "",
        period: "monthly",
        periodStart: "",
        periodEnd: "",
      });
    },
    onError: (err: Error) => {
      toast({ title: "Failed to create goal", description: err.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/goals/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/goals"] });
      toast({ title: "Goal deleted" });
    },
  });

  const recalculateMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("POST", `/api/goals/${id}/recalculate`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/goals"] });
      toast({ title: "Goal recalculated" });
    },
    onError: (err: Error) => {
      toast({ title: "Recalculation failed", description: err.message, variant: "destructive" });
    },
  });

  const handleSubmit = () => {
    if (!formData.title || !formData.targetValue || !formData.periodStart || !formData.periodEnd) {
      toast({ title: "Please fill all required fields", variant: "destructive" });
      return;
    }
    createMutation.mutate({
      title: formData.title,
      type: formData.type,
      targetValue: Number(formData.targetValue),
      currentValue: 0,
      period: formData.period,
      periodStart: formData.periodStart,
      periodEnd: formData.periodEnd,
      status: "active",
    });
  };

  return (
    <div className="h-full overflow-auto p-6 space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold font-heading" data-testid="text-goals-title">Sales Goals</h1>
          <p className="text-muted-foreground text-sm">
            {goals.filter((g) => g.status === "active").length} active goals
          </p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-goal">
              <Plus className="h-4 w-4 mr-1" />
              Add Goal
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Goal</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-2">
              <div className="space-y-2">
                <Label htmlFor="goal-title">Title</Label>
                <Input
                  id="goal-title"
                  data-testid="input-goal-title"
                  placeholder="e.g. Q1 Revenue Target"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="goal-type">Type</Label>
                <Select
                  value={formData.type}
                  onValueChange={(v) => setFormData({ ...formData, type: v as typeof formData.type })}
                >
                  <SelectTrigger data-testid="select-goal-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="deals_won">Deals Won</SelectItem>
                    <SelectItem value="revenue">Revenue</SelectItem>
                    <SelectItem value="activities">Activities</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="goal-target">Target Value</Label>
                <Input
                  id="goal-target"
                  data-testid="input-goal-target"
                  type="number"
                  placeholder="e.g. 100000"
                  value={formData.targetValue}
                  onChange={(e) => setFormData({ ...formData, targetValue: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="goal-period">Period</Label>
                <Select
                  value={formData.period}
                  onValueChange={(v) => setFormData({ ...formData, period: v as typeof formData.period })}
                >
                  <SelectTrigger data-testid="select-goal-period">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="weekly">Weekly</SelectItem>
                    <SelectItem value="monthly">Monthly</SelectItem>
                    <SelectItem value="quarterly">Quarterly</SelectItem>
                    <SelectItem value="yearly">Yearly</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="goal-start">Start Date</Label>
                  <Input
                    id="goal-start"
                    data-testid="input-goal-start"
                    type="date"
                    value={formData.periodStart}
                    onChange={(e) => setFormData({ ...formData, periodStart: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="goal-end">End Date</Label>
                  <Input
                    id="goal-end"
                    data-testid="input-goal-end"
                    type="date"
                    value={formData.periodEnd}
                    onChange={(e) => setFormData({ ...formData, periodEnd: e.target.value })}
                  />
                </div>
              </div>
              <Button
                className="w-full"
                data-testid="button-submit-goal"
                onClick={handleSubmit}
                disabled={createMutation.isPending}
              >
                {createMutation.isPending ? "Creating..." : "Create Goal"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Tabs value={filter} onValueChange={(v) => setFilter(v as GoalFilter)}>
        <TabsList>
          <TabsTrigger value="all" data-testid="tab-goals-all">All</TabsTrigger>
          <TabsTrigger value="active" data-testid="tab-goals-active">Active</TabsTrigger>
          <TabsTrigger value="completed" data-testid="tab-goals-completed">Completed</TabsTrigger>
          <TabsTrigger value="missed" data-testid="tab-goals-missed">Missed</TabsTrigger>
        </TabsList>
      </Tabs>

      {isLoading ? (
        <div className="py-12 text-muted-foreground" data-testid="text-goals-loading">
          Loading goals\u2026
        </div>
      ) : goals.length === 0 ? (
        <div className="py-12 text-muted-foreground" data-testid="text-no-goals">
          No goals detected.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {goals.map((goal) => {
            const pct = goal.targetValue > 0
              ? Math.min(Math.round((goal.currentValue / goal.targetValue) * 100), 100)
              : 0;

            return (
              <Card key={goal.id} data-testid={`card-goal-${goal.id}`}>
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={getProgressColor(goal)}>
                        {getTypeIcon(goal.type)}
                      </span>
                      <span className="font-medium truncate" data-testid={`text-goal-title-${goal.id}`}>
                        {goal.title}
                      </span>
                    </div>
                    <Badge
                      variant={getStatusBadgeVariant(goal.status) as any}
                      data-testid={`badge-goal-status-${goal.id}`}
                    >
                      {goal.status}
                    </Badge>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Progress</span>
                      <span className={`font-medium ${getProgressColor(goal)}`} data-testid={`text-goal-progress-${goal.id}`}>
                        {pct}%
                      </span>
                    </div>
                    <Progress
                      value={pct}
                      className={`h-2 ${getProgressBarClass(goal)}`}
                      data-testid={`progress-goal-${goal.id}`}
                    />
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span data-testid={`text-goal-current-${goal.id}`}>
                        {goal.currentValue.toLocaleString()}
                      </span>
                      <span data-testid={`text-goal-target-${goal.id}`}>
                        {goal.targetValue.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <div className="text-xs text-muted-foreground" data-testid={`text-goal-period-${goal.id}`}>
                    {new Date(goal.periodStart).toLocaleDateString()} — {new Date(goal.periodEnd).toLocaleDateString()}
                    <span className="ml-2 capitalize">({goal.period})</span>
                  </div>

                  <div className="flex items-center gap-1 pt-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      data-testid={`button-recalculate-${goal.id}`}
                      onClick={() => recalculateMutation.mutate(goal.id)}
                      disabled={recalculateMutation.isPending}
                    >
                      <RefreshCw className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      data-testid={`button-delete-goal-${goal.id}`}
                      onClick={() => deleteMutation.mutate(goal.id)}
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
    </div>
  );
}
