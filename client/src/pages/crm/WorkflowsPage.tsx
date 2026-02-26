import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import type { AgentWorkflow, AgentAction, AgentTrigger, AuditLogEntry } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Plus,
  Power,
  PowerOff,
  Trash2,
  ArrowDown,
  Zap,
  Play,
  Settings,
  ChevronLeft,
  Bot,
  Workflow,
  UserPlus,
  History,
  CheckCircle,
  XCircle,
  ClipboardList,
  DollarSign,
  Bell,
  UserCheck,
  GitBranch,
  Database,
  CornerDownRight,
} from "lucide-react";

const AGENT_TYPES = ["property_change", "lifecycle_change", "deal_stage_change", "manual"] as const;
const ACTION_TYPES = ["set_property", "create_task", "create_deal", "assign_owner", "send_notification"] as const;
const ENTITY_TYPES = ["contact", "company", "deal"] as const;
const BRANCH_TYPES = ["if_then", "if_else", "always"] as const;
const TRIGGER_OPERATORS = ["equals", "contains", "changed_to", "changed_from"] as const;

const createWorkflowSchema = z.object({
  agentName: z.string().min(1, "Name is required"),
  agentType: z.string().min(1, "Type is required"),
  triggerType: z.string().min(1, "Trigger type is required"),
});

const createActionSchema = z.object({
  actionName: z.string().min(1, "Action name is required"),
  actionType: z.string().min(1, "Action type is required"),
  configFieldName: z.string().optional(),
  configFieldValue: z.string().optional(),
  configSubject: z.string().optional(),
  configNotes: z.string().optional(),
  configTitle: z.string().optional(),
  configStage: z.string().optional(),
  configOwnerId: z.string().optional(),
  configMessage: z.string().optional(),
  parentActionId: z.string().optional(),
  branchType: z.string().optional(),
  branchConditionKey: z.string().optional(),
  branchConditionOperator: z.string().optional(),
  branchConditionValue: z.string().optional(),
});

const createTriggerSchema = z.object({
  triggerName: z.string().min(1, "Trigger name is required"),
  triggerSource: z.string().optional(),
  triggerCondition: z.string().optional(),
});

const createDataTriggerSchema = z.object({
  triggerName: z.string().min(1, "Trigger name is required"),
  triggerEntityType: z.string().min(1, "Entity type is required"),
  triggerField: z.string().min(1, "Field is required"),
  triggerOperator: z.string().min(1, "Operator is required"),
  triggerNewValue: z.string().optional(),
  isEnabled: z.boolean().default(true),
});

const executeSchema = z.object({
  targetEntityType: z.string().min(1, "Entity type is required"),
  targetEntityId: z.string().min(1, "Entity ID is required"),
});

const enrollSchema = z.object({
  entityType: z.string().min(1, "Entity type is required"),
  entityId: z.string().min(1, "Entity ID is required"),
});

function formatType(s: string) {
  return s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function actionTypeIcon(actionType: string) {
  switch (actionType) {
    case "set_property": return <Settings className="w-4 h-4" />;
    case "create_task": return <ClipboardList className="w-4 h-4" />;
    case "create_deal": return <DollarSign className="w-4 h-4" />;
    case "assign_owner": return <UserCheck className="w-4 h-4" />;
    case "send_notification": return <Bell className="w-4 h-4" />;
    default: return <Settings className="w-4 h-4" />;
  }
}

function actionTypeColor(actionType: string) {
  switch (actionType) {
    case "set_property": return "bg-blue-500/10 text-blue-700 dark:text-blue-400";
    case "create_task": return "bg-green-500/10 text-green-700 dark:text-green-400";
    case "create_deal": return "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400";
    case "assign_owner": return "bg-indigo-500/10 text-indigo-700 dark:text-indigo-400";
    case "send_notification": return "bg-amber-500/10 text-amber-700 dark:text-amber-400";
    default: return "";
  }
}

function buildActionConfig(values: z.infer<typeof createActionSchema>) {
  const config: Record<string, unknown> = {};
  switch (values.actionType) {
    case "set_property":
      if (values.configFieldName) config.updates = { [values.configFieldName]: values.configFieldValue || "" };
      break;
    case "create_task":
      if (values.configSubject) config.subject = values.configSubject;
      if (values.configNotes) config.notes = values.configNotes;
      break;
    case "create_deal":
      if (values.configTitle) config.title = values.configTitle;
      if (values.configStage) config.stage = values.configStage;
      break;
    case "assign_owner":
      if (values.configOwnerId) config.ownerId = Number(values.configOwnerId);
      break;
    case "send_notification":
      if (values.configMessage) config.message = values.configMessage;
      break;
  }
  return config;
}

function buildBranchTree(actions: AgentAction[]): Map<number | null, AgentAction[]> {
  const tree = new Map<number | null, AgentAction[]>();
  for (const action of actions) {
    const parentId = action.parentActionId ?? null;
    if (!tree.has(parentId)) tree.set(parentId, []);
    tree.get(parentId)!.push(action);
  }
  return tree;
}

function ActionTreeNode({
  action,
  tree,
  depth,
}: {
  action: AgentAction;
  tree: Map<number | null, AgentAction[]>;
  depth: number;
}) {
  const children = tree.get(action.id) || [];

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-start gap-2" style={{ paddingLeft: `${depth * 24}px` }}>
        {depth > 0 && (
          <CornerDownRight className="w-4 h-4 text-muted-foreground mt-3 shrink-0" />
        )}
        <Card className="flex-1" data-testid={`card-action-${action.id}`}>
          <CardContent className="py-3 px-4 flex items-center gap-3 flex-wrap">
            <div className={`p-1.5 rounded-md ${actionTypeColor(action.actionType)}`}>
              {actionTypeIcon(action.actionType)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-sm" data-testid={`text-action-name-${action.id}`}>
                {action.actionName}
              </p>
              <p className="text-xs text-muted-foreground">
                {formatType(action.actionType)}
              </p>
            </div>
            {action.branchType && (
              <Badge variant="outline" className="text-xs" data-testid={`badge-branch-type-${action.id}`}>
                <GitBranch className="w-3 h-3 mr-1" />
                {formatType(action.branchType)}
              </Badge>
            )}
            {action.branchCondition && Object.keys(action.branchCondition).length > 0 && (
              <Badge variant="outline" className="text-xs" data-testid={`badge-branch-condition-${action.id}`}>
                {(action.branchCondition as any).key || "condition"}
              </Badge>
            )}
            <Badge
              variant={action.status === "completed" ? "default" : "secondary"}
              data-testid={`badge-action-status-${action.id}`}
            >
              {action.status}
            </Badge>
          </CardContent>
        </Card>
      </div>
      {children.length > 0 && (
        <div className="flex flex-col gap-2">
          {children.map((child) => (
            <ActionTreeNode key={child.id} action={child} tree={tree} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function WorkflowsPage() {
  const { toast } = useToast();
  const [showCreate, setShowCreate] = useState(false);
  const [selectedWorkflowId, setSelectedWorkflowId] = useState<number | null>(null);
  const [showAddAction, setShowAddAction] = useState(false);
  const [showAddTrigger, setShowAddTrigger] = useState(false);
  const [showAddDataTrigger, setShowAddDataTrigger] = useState(false);
  const [showExecute, setShowExecute] = useState<number | null>(null);
  const [showEnroll, setShowEnroll] = useState<number | null>(null);
  const [executeResults, setExecuteResults] = useState<any[] | null>(null);
  const [showAuditLog, setShowAuditLog] = useState(false);
  const [detailTab, setDetailTab] = useState("actions");

  const { data: workflows, isLoading } = useQuery<AgentWorkflow[]>({
    queryKey: ["/api/agent-workflows"],
  });

  const selectedWorkflow = workflows?.find((w) => w.id === selectedWorkflowId);

  const { data: actions, isLoading: actionsLoading } = useQuery<AgentAction[]>({
    queryKey: ["/api/agent-actions", `workflowId=${selectedWorkflowId}`],
    enabled: !!selectedWorkflowId,
  });

  const { data: triggers, isLoading: triggersLoading } = useQuery<AgentTrigger[]>({
    queryKey: ["/api/agent-triggers", `workflowId=${selectedWorkflowId}`],
    enabled: !!selectedWorkflowId,
  });

  const { data: auditLogs, isLoading: auditLogsLoading } = useQuery<AuditLogEntry[]>({
    queryKey: ["/api/audit-logs", "entityType=workflow"],
    enabled: showAuditLog && !!selectedWorkflowId,
  });

  const createForm = useForm<z.infer<typeof createWorkflowSchema>>({
    resolver: zodResolver(createWorkflowSchema),
    defaultValues: { agentName: "", agentType: "", triggerType: "" },
  });

  const actionForm = useForm<z.infer<typeof createActionSchema>>({
    resolver: zodResolver(createActionSchema),
    defaultValues: {
      actionName: "", actionType: "",
      configFieldName: "", configFieldValue: "",
      configSubject: "", configNotes: "",
      configTitle: "", configStage: "",
      configOwnerId: "", configMessage: "",
      parentActionId: "", branchType: "",
      branchConditionKey: "", branchConditionOperator: "", branchConditionValue: "",
    },
  });

  const triggerForm = useForm<z.infer<typeof createTriggerSchema>>({
    resolver: zodResolver(createTriggerSchema),
    defaultValues: { triggerName: "", triggerSource: "", triggerCondition: "" },
  });

  const dataTriggerForm = useForm<z.infer<typeof createDataTriggerSchema>>({
    resolver: zodResolver(createDataTriggerSchema),
    defaultValues: { triggerName: "", triggerEntityType: "", triggerField: "", triggerOperator: "", triggerNewValue: "", isEnabled: true },
  });

  const executeForm = useForm<z.infer<typeof executeSchema>>({
    resolver: zodResolver(executeSchema),
    defaultValues: { targetEntityType: "", targetEntityId: "" },
  });

  const enrollForm = useForm<z.infer<typeof enrollSchema>>({
    resolver: zodResolver(enrollSchema),
    defaultValues: { entityType: "", entityId: "" },
  });

  const watchedActionType = actionForm.watch("actionType");

  const createMutation = useMutation({
    mutationFn: async (values: z.infer<typeof createWorkflowSchema>) => {
      await apiRequest("POST", "/api/agent-workflows", { ...values, isActive: true });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/agent-workflows"] });
      setShowCreate(false);
      createForm.reset();
      toast({ title: "Workflow created" });
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: number; isActive: boolean }) => {
      await apiRequest("PATCH", `/api/agent-workflows/${id}`, { isActive: !isActive });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/agent-workflows"] });
      toast({ title: "Workflow updated" });
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/agent-workflows/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/agent-workflows"] });
      if (selectedWorkflowId) setSelectedWorkflowId(null);
      toast({ title: "Workflow deleted" });
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const addActionMutation = useMutation({
    mutationFn: async (values: z.infer<typeof createActionSchema>) => {
      const actionConfig = buildActionConfig(values);
      const body: Record<string, unknown> = {
        actionName: values.actionName,
        actionType: values.actionType,
        workflowId: selectedWorkflowId,
        actionConfig,
        resultJson: actionConfig,
      };
      if (values.parentActionId) body.parentActionId = Number(values.parentActionId);
      if (values.branchType) body.branchType = values.branchType;
      if (values.branchConditionKey) {
        body.branchCondition = {
          key: values.branchConditionKey,
          operator: values.branchConditionOperator || "equals",
          value: values.branchConditionValue || "",
        };
      }
      await apiRequest("POST", "/api/agent-actions", body);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/agent-actions", `workflowId=${selectedWorkflowId}`] });
      setShowAddAction(false);
      actionForm.reset();
      toast({ title: "Action added" });
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const addTriggerMutation = useMutation({
    mutationFn: async (values: z.infer<typeof createTriggerSchema>) => {
      await apiRequest("POST", "/api/agent-triggers", { ...values, workflowId: selectedWorkflowId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/agent-triggers", `workflowId=${selectedWorkflowId}`] });
      setShowAddTrigger(false);
      triggerForm.reset();
      toast({ title: "Trigger added" });
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const addDataTriggerMutation = useMutation({
    mutationFn: async (values: z.infer<typeof createDataTriggerSchema>) => {
      await apiRequest("POST", "/api/agent-triggers", {
        triggerName: values.triggerName,
        triggerEntityType: values.triggerEntityType,
        triggerField: values.triggerField,
        triggerOperator: values.triggerOperator,
        triggerNewValue: values.triggerNewValue || "",
        isEnabled: values.isEnabled,
        workflowId: selectedWorkflowId,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/agent-triggers", `workflowId=${selectedWorkflowId}`] });
      setShowAddDataTrigger(false);
      dataTriggerForm.reset({ triggerName: "", triggerEntityType: "", triggerField: "", triggerOperator: "", triggerNewValue: "", isEnabled: true });
      toast({ title: "Data trigger added" });
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const executeMutation = useMutation({
    mutationFn: async ({ id, values }: { id: number; values: z.infer<typeof executeSchema> }) => {
      const res = await apiRequest("POST", `/api/agent-workflows/${id}/execute`, {
        targetEntityType: values.targetEntityType,
        targetEntityId: Number(values.targetEntityId),
      });
      return res.json();
    },
    onSuccess: (data: any) => {
      setExecuteResults(data.results || []);
      queryClient.invalidateQueries({ queryKey: ["/api/audit-logs"] });
      toast({ title: "Workflow executed", description: `${data.executed || 0} action(s) processed` });
    },
    onError: (err: Error) => toast({ title: "Execution failed", description: err.message, variant: "destructive" }),
  });

  const enrollMutation = useMutation({
    mutationFn: async ({ id, values }: { id: number; values: z.infer<typeof enrollSchema> }) => {
      const res = await apiRequest("POST", `/api/agent-workflows/${id}/enroll`, {
        entityType: values.entityType,
        entityId: Number(values.entityId),
      });
      return res.json();
    },
    onSuccess: () => {
      setShowEnroll(null);
      enrollForm.reset();
      queryClient.invalidateQueries({ queryKey: ["/api/audit-logs"] });
      toast({ title: "Entity enrolled in workflow" });
    },
    onError: (err: Error) => toast({ title: "Enrollment failed", description: err.message, variant: "destructive" }),
  });

  const workflowAuditLogs = auditLogs?.filter((log) => {
    const nv = log.newValue as Record<string, unknown> | null;
    return nv && (nv as any).workflowId === selectedWorkflowId;
  }) || [];

  const branchTree = actions ? buildBranchTree(actions) : new Map();
  const rootActions = branchTree.get(null) || [];

  const dataTriggers = (triggers || []).filter(t => t.triggerEntityType || t.triggerField);
  const basicTriggers = (triggers || []).filter(t => !t.triggerEntityType && !t.triggerField);

  if (selectedWorkflow) {
    return (
      <div className="h-full overflow-auto p-6 space-y-6 max-w-4xl mx-auto">
        <div className="flex items-center gap-3 flex-wrap">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => { setSelectedWorkflowId(null); setDetailTab("actions"); }}
            data-testid="button-back-workflows"
          >
            <ChevronLeft />
          </Button>
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl font-bold font-heading truncate" data-testid="text-workflow-name">
              {selectedWorkflow.agentName}
            </h1>
            <p className="text-sm text-muted-foreground" data-testid="text-workflow-type">
              {formatType(selectedWorkflow.agentType)}
            </p>
          </div>
          <Badge
            variant={selectedWorkflow.isActive ? "default" : "secondary"}
            data-testid="badge-workflow-status"
          >
            {selectedWorkflow.isActive ? "Active" : "Inactive"}
          </Badge>
          <Button
            variant="outline"
            onClick={() => {
              setShowExecute(selectedWorkflow.id);
              setExecuteResults(null);
              executeForm.reset();
            }}
            data-testid="button-execute-workflow"
          >
            <Play className="w-4 h-4 mr-1" /> Execute
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              setShowEnroll(selectedWorkflow.id);
              enrollForm.reset();
            }}
            data-testid="button-enroll-workflow"
          >
            <UserPlus className="w-4 h-4 mr-1" /> Enroll
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={() => toggleMutation.mutate({ id: selectedWorkflow.id, isActive: selectedWorkflow.isActive })}
            data-testid="button-toggle-active"
          >
            {selectedWorkflow.isActive ? <PowerOff className="w-4 h-4" /> : <Power className="w-4 h-4" />}
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={() => deleteMutation.mutate(selectedWorkflow.id)}
            data-testid="button-delete-workflow"
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>

        <Card className="w-full border-2 border-dashed border-primary/30">
          <CardHeader className="flex flex-row items-center gap-2 pb-2">
            <Zap className="w-5 h-5 text-amber-500" />
            <CardTitle className="text-base">Trigger</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-1">
              <p className="text-sm">
                <span className="text-muted-foreground">Type: </span>
                <span data-testid="text-trigger-type">{formatType(selectedWorkflow.agentType)}</span>
              </p>
              <p className="text-sm">
                <span className="text-muted-foreground">Trigger: </span>
                <span data-testid="text-trigger-value">{selectedWorkflow.triggerType || "\u2014"}</span>
              </p>
            </div>
          </CardContent>
        </Card>

        <Tabs value={detailTab} onValueChange={setDetailTab}>
          <TabsList data-testid="tabs-workflow-detail">
            <TabsTrigger value="actions" data-testid="tab-actions">
              <Play className="w-4 h-4 mr-1" /> Actions
            </TabsTrigger>
            <TabsTrigger value="triggers" data-testid="tab-triggers">
              <Zap className="w-4 h-4 mr-1" /> Triggers
            </TabsTrigger>
            <TabsTrigger value="data-triggers" data-testid="tab-data-triggers">
              <Database className="w-4 h-4 mr-1" /> Data Triggers
            </TabsTrigger>
            <TabsTrigger value="history" data-testid="tab-history">
              <History className="w-4 h-4 mr-1" /> History
            </TabsTrigger>
          </TabsList>

          <TabsContent value="actions" className="space-y-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h2 className="text-sm font-medium text-muted-foreground">Actions</h2>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowAddAction(true)}
                data-testid="button-add-action"
              >
                <Plus className="w-4 h-4 mr-1" /> Action
              </Button>
            </div>

            {actionsLoading ? (
              <>
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
              </>
            ) : actions && actions.length > 0 ? (
              <div className="space-y-2">
                {rootActions.map((action: AgentAction) => (
                  <ActionTreeNode key={action.id} action={action} tree={branchTree} depth={0} />
                ))}
                {actions.filter((a: AgentAction) => a.parentActionId && !actions.some((p: AgentAction) => p.id === a.parentActionId)).map((action: AgentAction) => (
                  <ActionTreeNode key={action.id} action={action} tree={branchTree} depth={0} />
                ))}
              </div>
            ) : (
              <Card className="w-full border-dashed">
                <CardContent className="py-6 flex flex-col items-center text-muted-foreground text-sm">
                  <Play className="w-6 h-6 mb-2 opacity-50" />
                  No actions configured. Initialize one to begin.
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="triggers" className="space-y-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h2 className="text-sm font-medium text-muted-foreground">Additional Triggers</h2>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowAddTrigger(true)}
                data-testid="button-add-trigger"
              >
                <Plus className="w-4 h-4 mr-1" /> Trigger
              </Button>
            </div>

            {triggersLoading ? (
              <Skeleton className="h-20 w-full" />
            ) : basicTriggers.length > 0 ? (
              <div className="space-y-2">
                {basicTriggers.map((t) => (
                  <Card key={t.id} className="w-full" data-testid={`card-trigger-${t.id}`}>
                    <CardContent className="py-3 px-4 flex items-center gap-2 flex-wrap">
                      <Zap className="w-4 h-4 text-amber-500" />
                      <span className="font-medium text-sm" data-testid={`text-trigger-name-${t.id}`}>
                        {t.triggerName}
                      </span>
                      {t.triggerSource && (
                        <Badge variant="outline" className="text-xs">
                          {t.triggerSource}
                        </Badge>
                      )}
                      {t.triggerCondition && (
                        <span className="text-xs text-muted-foreground">{t.triggerCondition}</span>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <Card className="w-full border-dashed">
                <CardContent className="py-6 flex flex-col items-center text-muted-foreground text-sm">
                  <Zap className="w-6 h-6 mb-2 opacity-50" />
                  No additional triggers. Add one to extend workflow activation.
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="data-triggers" className="space-y-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h2 className="text-sm font-medium text-muted-foreground">Data Triggers</h2>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  dataTriggerForm.reset({ triggerName: "", triggerEntityType: "", triggerField: "", triggerOperator: "", triggerNewValue: "", isEnabled: true });
                  setShowAddDataTrigger(true);
                }}
                data-testid="button-add-data-trigger"
              >
                <Plus className="w-4 h-4 mr-1" /> Data Trigger
              </Button>
            </div>

            {triggersLoading ? (
              <Skeleton className="h-20 w-full" />
            ) : dataTriggers.length > 0 ? (
              <div className="space-y-2">
                {dataTriggers.map((t) => (
                  <Card key={t.id} className="w-full" data-testid={`card-data-trigger-${t.id}`}>
                    <CardContent className="py-3 px-4 flex items-center gap-3 flex-wrap">
                      <Database className="w-4 h-4 text-blue-500" />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm" data-testid={`text-data-trigger-name-${t.id}`}>
                          {t.triggerName}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {t.triggerEntityType && <span>{t.triggerEntityType}.</span>}
                          {t.triggerField && <span>{t.triggerField} </span>}
                          {t.triggerOperator && <span>{formatType(t.triggerOperator)} </span>}
                          {t.triggerNewValue && <span>"{t.triggerNewValue}"</span>}
                        </p>
                      </div>
                      <Badge
                        variant={t.isEnabled ? "default" : "secondary"}
                        data-testid={`badge-data-trigger-status-${t.id}`}
                      >
                        {t.isEnabled ? "Enabled" : "Disabled"}
                      </Badge>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <Card className="w-full border-dashed">
                <CardContent className="py-6 flex flex-col items-center text-muted-foreground text-sm">
                  <Database className="w-6 h-6 mb-2 opacity-50" />
                  No data triggers yet. Create one to react to data changes.
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="history" className="space-y-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h2 className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                <History className="w-4 h-4" /> Execution History
              </h2>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowAuditLog(!showAuditLog)}
                data-testid="button-toggle-audit-log"
              >
                {showAuditLog ? "Hide" : "Load"} Logs
              </Button>
            </div>
            {showAuditLog && (
              auditLogsLoading ? (
                <Skeleton className="h-24 w-full" />
              ) : workflowAuditLogs.length > 0 ? (
                <div className="space-y-2" data-testid="container-audit-logs">
                  {workflowAuditLogs.slice(0, 20).map((log) => {
                    const nv = log.newValue as Record<string, unknown> | null;
                    return (
                      <Card key={log.id} data-testid={`card-audit-log-${log.id}`}>
                        <CardContent className="py-3 px-4 flex items-center gap-3 flex-wrap">
                          {log.action === "workflow_execution" ? (
                            <CheckCircle className="w-4 h-4 text-green-600 dark:text-green-400 shrink-0" />
                          ) : (
                            <UserPlus className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                          )}
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium" data-testid={`text-audit-action-${log.id}`}>
                              {formatType(log.action)}
                            </p>
                            <div className="flex items-center gap-2 flex-wrap text-xs text-muted-foreground">
                              {typeof nv?.actionType === "string" && (
                                <span data-testid={`text-audit-action-type-${log.id}`}>
                                  {formatType(nv.actionType)}
                                </span>
                              )}
                              {log.entityType && (
                                <Badge variant="outline" className="text-xs">
                                  {log.entityType}:{log.entityId}
                                </Badge>
                              )}
                              <span data-testid={`text-audit-timestamp-${log.id}`}>
                                {new Date(log.createdAt).toLocaleString()}
                              </span>
                            </div>
                            {nv?.result != null && (
                              <p className="text-xs text-muted-foreground mt-1" data-testid={`text-audit-result-${log.id}`}>
                                Result: {JSON.stringify((nv.result as Record<string, unknown>)?.status ?? nv.result)}
                              </p>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              ) : (
                <Card className="w-full border-dashed">
                  <CardContent className="py-6 flex flex-col items-center text-muted-foreground text-sm">
                    <History className="w-6 h-6 mb-2 opacity-50" />
                    No execution history yet.
                  </CardContent>
                </Card>
              )
            )}
          </TabsContent>
        </Tabs>

        <Dialog open={showAddAction} onOpenChange={setShowAddAction}>
          <DialogContent className="max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Add Action</DialogTitle>
            </DialogHeader>
            <Form {...actionForm}>
              <form onSubmit={actionForm.handleSubmit((v) => addActionMutation.mutate(v))} className="space-y-4">
                <FormField
                  control={actionForm.control}
                  name="actionName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Action Name</FormLabel>
                      <FormControl>
                        <Input {...field} data-testid="input-action-name" />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={actionForm.control}
                  name="actionType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Action Type</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-action-type">
                            <SelectValue placeholder="Select type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {ACTION_TYPES.map((t) => (
                            <SelectItem key={t} value={t} data-testid={`option-action-type-${t}`}>
                              {formatType(t)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormItem>
                  )}
                />

                {watchedActionType === "set_property" && (
                  <>
                    <FormField
                      control={actionForm.control}
                      name="configFieldName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Field Name</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="e.g. lifecycleStage" data-testid="input-config-field-name" />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={actionForm.control}
                      name="configFieldValue"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Field Value</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="e.g. customer" data-testid="input-config-field-value" />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </>
                )}

                {watchedActionType === "create_task" && (
                  <>
                    <FormField
                      control={actionForm.control}
                      name="configSubject"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Subject</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="Task subject" data-testid="input-config-subject" />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={actionForm.control}
                      name="configNotes"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Notes</FormLabel>
                          <FormControl>
                            <Textarea {...field} placeholder="Task notes" data-testid="input-config-notes" />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </>
                )}

                {watchedActionType === "create_deal" && (
                  <>
                    <FormField
                      control={actionForm.control}
                      name="configTitle"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Deal Title</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="Deal title" data-testid="input-config-title" />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={actionForm.control}
                      name="configStage"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Deal Stage</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="e.g. discovery" data-testid="input-config-stage" />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </>
                )}

                {watchedActionType === "assign_owner" && (
                  <FormField
                    control={actionForm.control}
                    name="configOwnerId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Owner ID</FormLabel>
                        <FormControl>
                          <Input {...field} type="number" placeholder="Owner user ID" data-testid="input-config-owner-id" />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                )}

                {watchedActionType === "send_notification" && (
                  <FormField
                    control={actionForm.control}
                    name="configMessage"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Message</FormLabel>
                        <FormControl>
                          <Textarea {...field} placeholder="Notification message" data-testid="input-config-message" />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                )}

                <div className="border-t pt-4 space-y-4">
                  <h4 className="text-sm font-medium flex items-center gap-2">
                    <GitBranch className="w-4 h-4" /> Branching (Optional)
                  </h4>
                  <FormField
                    control={actionForm.control}
                    name="parentActionId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Parent Action</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value || ""}>
                          <FormControl>
                            <SelectTrigger data-testid="select-parent-action">
                              <SelectValue placeholder="None (root action)" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="none">None (root action)</SelectItem>
                            {(actions || []).map((a) => (
                              <SelectItem key={a.id} value={String(a.id)} data-testid={`option-parent-action-${a.id}`}>
                                {a.actionName}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={actionForm.control}
                    name="branchType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Branch Type</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value || ""}>
                          <FormControl>
                            <SelectTrigger data-testid="select-branch-type">
                              <SelectValue placeholder="None" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="none">None</SelectItem>
                            {BRANCH_TYPES.map((bt) => (
                              <SelectItem key={bt} value={bt} data-testid={`option-branch-type-${bt}`}>
                                {formatType(bt)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={actionForm.control}
                    name="branchConditionKey"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Condition Key</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="e.g. lifecycleStage" data-testid="input-branch-condition-key" />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={actionForm.control}
                    name="branchConditionOperator"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Condition Operator</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value || ""}>
                          <FormControl>
                            <SelectTrigger data-testid="select-branch-condition-operator">
                              <SelectValue placeholder="Select operator" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="equals">Equals</SelectItem>
                            <SelectItem value="contains">Contains</SelectItem>
                            <SelectItem value="not_equals">Not Equals</SelectItem>
                            <SelectItem value="greater_than">Greater Than</SelectItem>
                          </SelectContent>
                        </Select>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={actionForm.control}
                    name="branchConditionValue"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Condition Value</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="e.g. customer" data-testid="input-branch-condition-value" />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </div>

                <DialogFooter>
                  <Button type="submit" disabled={addActionMutation.isPending} data-testid="button-submit-action">
                    {addActionMutation.isPending ? "Adding..." : "Add Action"}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>

        <Dialog open={showAddTrigger} onOpenChange={setShowAddTrigger}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Trigger</DialogTitle>
            </DialogHeader>
            <Form {...triggerForm}>
              <form onSubmit={triggerForm.handleSubmit((v) => addTriggerMutation.mutate(v))} className="space-y-4">
                <FormField
                  control={triggerForm.control}
                  name="triggerName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Trigger Name</FormLabel>
                      <FormControl>
                        <Input {...field} data-testid="input-trigger-name" />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={triggerForm.control}
                  name="triggerSource"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Source</FormLabel>
                      <FormControl>
                        <Input {...field} data-testid="input-trigger-source" />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={triggerForm.control}
                  name="triggerCondition"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Condition</FormLabel>
                      <FormControl>
                        <Input {...field} data-testid="input-trigger-condition" />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <DialogFooter>
                  <Button type="submit" disabled={addTriggerMutation.isPending} data-testid="button-submit-trigger">
                    {addTriggerMutation.isPending ? "Adding..." : "Add Trigger"}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>

        <Dialog open={showAddDataTrigger} onOpenChange={setShowAddDataTrigger}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Data Trigger</DialogTitle>
            </DialogHeader>
            <Form {...dataTriggerForm}>
              <form onSubmit={dataTriggerForm.handleSubmit((v) => addDataTriggerMutation.mutate(v))} className="space-y-4">
                <FormField
                  control={dataTriggerForm.control}
                  name="triggerName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Trigger Name</FormLabel>
                      <FormControl>
                        <Input {...field} data-testid="input-data-trigger-name" />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={dataTriggerForm.control}
                  name="triggerEntityType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Entity Type</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-data-trigger-entity-type">
                            <SelectValue placeholder="Select entity type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {ENTITY_TYPES.map((t) => (
                            <SelectItem key={t} value={t} data-testid={`option-data-trigger-entity-${t}`}>
                              {formatType(t)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormItem>
                  )}
                />
                <FormField
                  control={dataTriggerForm.control}
                  name="triggerField"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Field</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="e.g. lifecycleStage" data-testid="input-data-trigger-field" />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={dataTriggerForm.control}
                  name="triggerOperator"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Operator</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-data-trigger-operator">
                            <SelectValue placeholder="Select operator" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {TRIGGER_OPERATORS.map((op) => (
                            <SelectItem key={op} value={op} data-testid={`option-data-trigger-operator-${op}`}>
                              {formatType(op)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormItem>
                  )}
                />
                <FormField
                  control={dataTriggerForm.control}
                  name="triggerNewValue"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Value</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="e.g. customer" data-testid="input-data-trigger-value" />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={dataTriggerForm.control}
                  name="isEnabled"
                  render={({ field }) => (
                    <FormItem className="flex items-center gap-3">
                      <FormLabel className="!mt-0">Enabled</FormLabel>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          data-testid="switch-data-trigger-enabled"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <DialogFooter>
                  <Button type="submit" disabled={addDataTriggerMutation.isPending} data-testid="button-submit-data-trigger">
                    {addDataTriggerMutation.isPending ? "Adding..." : "Add Data Trigger"}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>

        <Dialog open={showExecute !== null} onOpenChange={(open) => { if (!open) { setShowExecute(null); setExecuteResults(null); } }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Execute Workflow</DialogTitle>
            </DialogHeader>
            {executeResults ? (
              <div className="space-y-3" data-testid="container-execute-results">
                <p className="text-sm font-medium">Execution Results ({executeResults.length} action(s))</p>
                {executeResults.map((r: any, i: number) => (
                  <Card key={i} data-testid={`card-execute-result-${i}`}>
                    <CardContent className="py-3 px-4 flex items-center gap-3 flex-wrap">
                      {r.status === "executed" ? (
                        <CheckCircle className="w-4 h-4 text-green-600 dark:text-green-400 shrink-0" />
                      ) : (
                        <XCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium" data-testid={`text-result-action-${i}`}>
                          {formatType(r.action || "unknown")}
                        </p>
                        <p className="text-xs text-muted-foreground" data-testid={`text-result-status-${i}`}>
                          {r.status}
                          {r.error && ` - ${r.error}`}
                          {r.activityId && ` (Activity #${r.activityId})`}
                          {r.dealId && ` (Deal #${r.dealId})`}
                          {r.notification && ` - ${r.notification}`}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                ))}
                <DialogFooter>
                  <Button variant="outline" onClick={() => { setShowExecute(null); setExecuteResults(null); }} data-testid="button-close-results">
                    Close
                  </Button>
                </DialogFooter>
              </div>
            ) : (
              <Form {...executeForm}>
                <form
                  onSubmit={executeForm.handleSubmit((v) => executeMutation.mutate({ id: showExecute!, values: v }))}
                  className="space-y-4"
                >
                  <FormField
                    control={executeForm.control}
                    name="targetEntityType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Target Entity Type</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-execute-entity-type">
                              <SelectValue placeholder="Select entity type" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {ENTITY_TYPES.map((t) => (
                              <SelectItem key={t} value={t} data-testid={`option-execute-entity-${t}`}>
                                {formatType(t)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={executeForm.control}
                    name="targetEntityId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Entity ID</FormLabel>
                        <FormControl>
                          <Input {...field} type="number" placeholder="Entity ID" data-testid="input-execute-entity-id" />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  <DialogFooter>
                    <Button type="submit" disabled={executeMutation.isPending} data-testid="button-submit-execute">
                      {executeMutation.isPending ? "Executing..." : "Execute"}
                    </Button>
                  </DialogFooter>
                </form>
              </Form>
            )}
          </DialogContent>
        </Dialog>

        <Dialog open={showEnroll !== null} onOpenChange={(open) => { if (!open) setShowEnroll(null); }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Enroll Entity</DialogTitle>
            </DialogHeader>
            <Form {...enrollForm}>
              <form
                onSubmit={enrollForm.handleSubmit((v) => enrollMutation.mutate({ id: showEnroll!, values: v }))}
                className="space-y-4"
              >
                <FormField
                  control={enrollForm.control}
                  name="entityType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Entity Type</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-enroll-entity-type">
                            <SelectValue placeholder="Select entity type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {ENTITY_TYPES.map((t) => (
                            <SelectItem key={t} value={t} data-testid={`option-enroll-entity-${t}`}>
                              {formatType(t)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormItem>
                  )}
                />
                <FormField
                  control={enrollForm.control}
                  name="entityId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Entity ID</FormLabel>
                      <FormControl>
                        <Input {...field} type="number" placeholder="Entity ID" data-testid="input-enroll-entity-id" />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <DialogFooter>
                  <Button type="submit" disabled={enrollMutation.isPending} data-testid="button-submit-enroll">
                    {enrollMutation.isPending ? "Enrolling..." : "Enroll"}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  return (
    <div className="h-full overflow-auto p-6 space-y-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold font-heading" data-testid="text-page-title">Workflows</h1>
          <p className="text-sm text-muted-foreground">Automate actions with agent workflows</p>
        </div>
        <Button onClick={() => setShowCreate(true)} data-testid="button-create-workflow">
          <Plus className="w-4 h-4 mr-1" /> Create Workflow
        </Button>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      ) : !workflows || workflows.length === 0 ? (
        <Card>
          <CardContent className="py-12 flex flex-col items-center text-muted-foreground">
            <Workflow className="w-10 h-10 mb-3 opacity-40" />
            <p>No workflows configured. Initialize a workflow to begin.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {workflows.map((wf) => (
            <Card
              key={wf.id}
              className="cursor-pointer"
              onClick={() => setSelectedWorkflowId(wf.id)}
              data-testid={`card-workflow-${wf.id}`}
            >
              <CardHeader className="flex flex-row items-start justify-between gap-2 pb-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Bot className="w-5 h-5 shrink-0 text-muted-foreground" />
                  <CardTitle className="text-base truncate" data-testid={`text-workflow-name-${wf.id}`}>
                    {wf.agentName}
                  </CardTitle>
                </div>
                <Badge
                  variant={wf.isActive ? "default" : "secondary"}
                  data-testid={`badge-status-${wf.id}`}
                >
                  {wf.isActive ? "Active" : "Inactive"}
                </Badge>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex items-center gap-2 flex-wrap text-sm">
                  <span className="text-muted-foreground">Type:</span>
                  <span data-testid={`text-type-${wf.id}`}>{formatType(wf.agentType)}</span>
                </div>
                {wf.triggerType && (
                  <div className="flex items-center gap-2 flex-wrap text-sm">
                    <span className="text-muted-foreground">Trigger:</span>
                    <span data-testid={`text-trigger-${wf.id}`}>{wf.triggerType}</span>
                  </div>
                )}
                <div className="flex items-center justify-end gap-2 pt-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowExecute(wf.id);
                      setExecuteResults(null);
                      executeForm.reset();
                    }}
                    data-testid={`button-execute-${wf.id}`}
                  >
                    <Play className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowEnroll(wf.id);
                      enrollForm.reset();
                    }}
                    data-testid={`button-enroll-${wf.id}`}
                  >
                    <UserPlus className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleMutation.mutate({ id: wf.id, isActive: wf.isActive });
                    }}
                    data-testid={`button-toggle-${wf.id}`}
                  >
                    {wf.isActive ? <PowerOff className="w-4 h-4" /> : <Power className="w-4 h-4" />}
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteMutation.mutate(wf.id);
                    }}
                    data-testid={`button-delete-${wf.id}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Workflow</DialogTitle>
          </DialogHeader>
          <Form {...createForm}>
            <form onSubmit={createForm.handleSubmit((v) => createMutation.mutate(v))} className="space-y-4">
              <FormField
                control={createForm.control}
                name="agentName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Agent Name</FormLabel>
                    <FormControl>
                      <Input {...field} data-testid="input-agent-name" />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={createForm.control}
                name="agentType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Agent Type</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-agent-type">
                          <SelectValue placeholder="Select type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {AGENT_TYPES.map((t) => (
                          <SelectItem key={t} value={t} data-testid={`option-agent-type-${t}`}>
                            {formatType(t)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />
              <FormField
                control={createForm.control}
                name="triggerType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Trigger Type</FormLabel>
                    <FormControl>
                      <Input {...field} data-testid="input-trigger-type" />
                    </FormControl>
                  </FormItem>
                )}
              />
              <DialogFooter>
                <Button type="submit" disabled={createMutation.isPending} data-testid="button-submit-workflow">
                  {createMutation.isPending ? "Creating..." : "Create Workflow"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
