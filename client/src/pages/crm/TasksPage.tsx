import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  CheckCircle2,
  Clock,
  AlertCircle,
  Calendar,
  Building2,
  User,
  Handshake,
} from "lucide-react";

type TaskFilter = "all" | "pending" | "overdue" | "completed";

export default function TasksPage() {
  const { toast } = useToast();
  const [filter, setFilter] = useState<TaskFilter>("pending");

  const { data: tasks = [], isLoading } = useQuery<any[]>({
    queryKey: ["/api/tasks", filter],
    queryFn: async () => {
      const params = filter !== "all" ? `?status=${filter}` : "";
      const res = await fetch(`/api/tasks${params}`);
      if (!res.ok) throw new Error("Failed to fetch tasks");
      return res.json();
    },
  });

  const completeMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("PATCH", `/api/activities/${id}/complete`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      toast({ title: "Task completed" });
    },
  });

  const bulkCompleteMutation = useMutation({
    mutationFn: async (ids: number[]) => {
      await apiRequest("POST", "/api/tasks/bulk-complete", { ids });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      toast({ title: "Tasks completed" });
    },
  });

  const rescheduleMutation = useMutation({
    mutationFn: async ({ id, dueDate }: { id: number; dueDate: string }) => {
      await apiRequest("PATCH", `/api/activities/${id}/reschedule`, { dueDate });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      toast({ title: "Task rescheduled" });
    },
  });

  const isOverdue = (task: any) =>
    !task.completedAt && task.dueDate && new Date(task.dueDate) < new Date();

  const getPriorityColor = (priority: string | null) => {
    switch (priority) {
      case "high": return "destructive";
      case "medium": return "secondary";
      case "low": return "outline";
      default: return "outline" as const;
    }
  };

  const pendingTasks = tasks.filter(t => !t.completedAt);

  return (
    <div className="h-full overflow-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold font-heading" data-testid="text-tasks-title">Task Inbox</h1>
          <p className="text-muted-foreground text-sm">{pendingTasks.length} pending tasks</p>
        </div>
        {pendingTasks.length > 0 && (
          <Button
            variant="outline"
            size="sm"
            data-testid="button-bulk-complete"
            onClick={() => bulkCompleteMutation.mutate(pendingTasks.map(t => t.id))}
            disabled={bulkCompleteMutation.isPending}
          >
            <CheckCircle2 className="h-4 w-4 mr-1" />
            Complete All
          </Button>
        )}
      </div>

      <Tabs value={filter} onValueChange={(v) => setFilter(v as TaskFilter)}>
        <TabsList>
          <TabsTrigger value="all" data-testid="tab-all">All</TabsTrigger>
          <TabsTrigger value="pending" data-testid="tab-pending">Pending</TabsTrigger>
          <TabsTrigger value="overdue" data-testid="tab-overdue">Overdue</TabsTrigger>
          <TabsTrigger value="completed" data-testid="tab-completed">Completed</TabsTrigger>
        </TabsList>
      </Tabs>

      {isLoading ? (
        <div className="py-12 text-muted-foreground">Loading tasks\u2026</div>
      ) : tasks.length === 0 ? (
        <div className="py-12 text-muted-foreground" data-testid="text-no-tasks">
          No tasks detected.
        </div>
      ) : (
        <div className="space-y-2">
          {tasks.map((task: any) => (
            <Card key={task.id} data-testid={`card-task-${task.id}`} className={task.completedAt ? "opacity-60" : ""}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      {task.completedAt ? (
                        <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0" />
                      ) : isOverdue(task) ? (
                        <AlertCircle className="h-4 w-4 text-red-500 shrink-0" />
                      ) : (
                        <Clock className="h-4 w-4 text-yellow-500 shrink-0" />
                      )}
                      <span className="font-medium truncate" data-testid={`text-task-subject-${task.id}`}>
                        {task.subject || "Untitled Task"}
                      </span>
                      {task.priority && (
                        <Badge variant={getPriorityColor(task.priority) as any} data-testid={`badge-priority-${task.id}`}>
                          {task.priority}
                        </Badge>
                      )}
                      {isOverdue(task) && (
                        <Badge variant="destructive">Overdue</Badge>
                      )}
                    </div>
                    {task.notes && (
                      <p className="text-sm text-muted-foreground mt-1 line-clamp-1">{task.notes}</p>
                    )}
                    <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                      {task.dueDate && (
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          Due: {new Date(task.dueDate).toLocaleDateString()}
                        </span>
                      )}
                      {task.contactId && (
                        <span className="flex items-center gap-1">
                          <User className="h-3 w-3" />
                          Contact #{task.contactId}
                        </span>
                      )}
                      {task.accountId && (
                        <span className="flex items-center gap-1">
                          <Building2 className="h-3 w-3" />
                          Company #{task.accountId}
                        </span>
                      )}
                      {task.dealId && (
                        <span className="flex items-center gap-1">
                          <Handshake className="h-3 w-3" />
                          Deal #{task.dealId}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {!task.completedAt && (
                      <>
                        <Button
                          variant="ghost"
                          size="sm"
                          data-testid={`button-complete-${task.id}`}
                          onClick={() => completeMutation.mutate(task.id)}
                          disabled={completeMutation.isPending}
                        >
                          <CheckCircle2 className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          data-testid={`button-reschedule-${task.id}`}
                          onClick={() => {
                            const tomorrow = new Date();
                            tomorrow.setDate(tomorrow.getDate() + 1);
                            rescheduleMutation.mutate({ id: task.id, dueDate: tomorrow.toISOString() });
                          }}
                        >
                          <Calendar className="h-4 w-4" />
                        </Button>
                      </>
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
