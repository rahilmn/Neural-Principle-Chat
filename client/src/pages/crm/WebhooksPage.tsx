import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import {
  Plus, Copy, Trash2, Play, RotateCcw, ChevronDown, ChevronRight,
  Globe, ArrowDownToLine, ArrowUpFromLine, Clock, CheckCircle2, XCircle, Loader2
} from "lucide-react";

type Webhook = {
  id: number;
  name: string;
  description?: string;
  direction: string;
  url?: string;
  path?: string;
  httpMethod: string;
  events?: string[];
  isActive: boolean;
  authType: string;
  authConfig?: any;
  secret?: string;
  targetTable?: string;
  fieldMapping?: Record<string, string>;
  headers?: Record<string, string>;
  queryParams?: Record<string, string>;
  bodyTemplate?: string;
  retryPolicy?: { maxRetries: number; retryInterval: number; backoffMultiplier: number };
  responseMode?: string;
  rateLimitPerMinute?: number;
  lastTriggeredAt?: string;
  failCount?: number;
  workspaceId?: number;
  createdAt: string;
};

type TableRegistryEntry = {
  id: number;
  tableName: string;
  displayName: string;
  category: string;
  availableEvents: string[];
  sampleFields: { name: string; type: string }[];
};

type Delivery = {
  id: number;
  webhookId: number;
  direction: string;
  event: string;
  payload: any;
  requestHeaders?: any;
  requestBody?: any;
  responseStatus?: number;
  responseBody?: string;
  duration?: number;
  retryCount?: number;
  success: boolean;
  deliveredAt: string;
};

function WebhookForm({ webhook, onClose, tables }: { webhook?: Webhook; onClose: () => void; tables: TableRegistryEntry[] }) {
  const { toast } = useToast();
  const isEdit = !!webhook;
  const [form, setForm] = useState({
    name: webhook?.name || "",
    description: webhook?.description || "",
    direction: webhook?.direction || "incoming",
    url: webhook?.url || "",
    httpMethod: webhook?.httpMethod || "POST",
    events: webhook?.events || [],
    authType: webhook?.authType || "none",
    authConfig: webhook?.authConfig || {},
    secret: webhook?.secret || "",
    targetTable: webhook?.targetTable || "",
    fieldMapping: webhook?.fieldMapping || {},
    headers: webhook?.headers || {},
    queryParams: webhook?.queryParams || {},
    bodyTemplate: webhook?.bodyTemplate || "",
    responseMode: webhook?.responseMode || "immediately",
    retryPolicy: webhook?.retryPolicy || { maxRetries: 3, retryInterval: 10, backoffMultiplier: 2 },
    rateLimitPerMinute: webhook?.rateLimitPerMinute || 60,
    isActive: webhook?.isActive ?? true,
    workspaceId: webhook?.workspaceId || undefined,
  });

  const [mappingEntries, setMappingEntries] = useState<[string, string][]>(
    Object.entries(form.fieldMapping || {}).length > 0
      ? Object.entries(form.fieldMapping)
      : [["", ""]]
  );
  const [headerEntries, setHeaderEntries] = useState<[string, string][]>(
    Object.entries(form.headers || {}).length > 0
      ? Object.entries(form.headers)
      : [["", ""]]
  );
  const [queryEntries, setQueryEntries] = useState<[string, string][]>(
    Object.entries(form.queryParams || {}).length > 0
      ? Object.entries(form.queryParams)
      : [["", ""]]
  );

  const selectedTable = tables.find(t => t.tableName === form.targetTable);

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      if (isEdit) {
        return apiRequest("PATCH", `/api/webhooks/${webhook!.id}`, data);
      }
      return apiRequest("POST", "/api/webhooks", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/webhooks"] });
      toast({ title: isEdit ? "Webhook updated" : "Webhook created" });
      onClose();
    },
    onError: (err: any) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const handleSubmit = () => {
    const fieldMapping = Object.fromEntries(mappingEntries.filter(([k, v]) => k && v));
    const headers = Object.fromEntries(headerEntries.filter(([k, v]) => k && v));
    const queryParams = Object.fromEntries(queryEntries.filter(([k, v]) => k && v));
    createMutation.mutate({
      ...form,
      fieldMapping: Object.keys(fieldMapping).length > 0 ? fieldMapping : null,
      headers: Object.keys(headers).length > 0 ? headers : null,
      queryParams: Object.keys(queryParams).length > 0 ? queryParams : null,
      events: form.events.length > 0 ? form.events : null,
    });
  };

  const toggleEvent = (evt: string) => {
    setForm(f => ({
      ...f,
      events: f.events.includes(evt) ? f.events.filter(e => e !== evt) : [...f.events, evt],
    }));
  };

  return (
    <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>Name</Label>
          <Input data-testid="input-webhook-name" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="My Webhook" />
        </div>
        <div>
          <Label>Direction</Label>
          <Select value={form.direction} onValueChange={v => setForm(f => ({ ...f, direction: v }))} disabled={isEdit}>
            <SelectTrigger data-testid="select-direction"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="incoming">Incoming (Receive Data)</SelectItem>
              <SelectItem value="outgoing">Outgoing (Send Data)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div>
        <Label>Description</Label>
        <Textarea data-testid="input-webhook-description" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Optional description" rows={2} />
      </div>

      {form.direction === "outgoing" && (
        <div>
          <Label>Target URL</Label>
          <Input data-testid="input-webhook-url" value={form.url} onChange={e => setForm(f => ({ ...f, url: e.target.value }))} placeholder="https://api.example.com/webhook" />
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>HTTP Method</Label>
          <Select value={form.httpMethod} onValueChange={v => setForm(f => ({ ...f, httpMethod: v }))}>
            <SelectTrigger data-testid="select-method"><SelectValue /></SelectTrigger>
            <SelectContent>
              {["GET", "POST", "PUT", "PATCH", "DELETE", "ANY"].map(m => (
                <SelectItem key={m} value={m}>{m}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>Auth Type</Label>
          <Select value={form.authType} onValueChange={v => setForm(f => ({ ...f, authType: v }))}>
            <SelectTrigger data-testid="select-auth-type"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="none">None</SelectItem>
              <SelectItem value="basic">Basic Auth</SelectItem>
              <SelectItem value="header">API Key (Header)</SelectItem>
              <SelectItem value="hmac">HMAC Signature</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {form.authType === "basic" && (
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label>Username</Label>
            <Input value={form.authConfig.username || ""} onChange={e => setForm(f => ({ ...f, authConfig: { ...f.authConfig, username: e.target.value } }))} />
          </div>
          <div>
            <Label>Password</Label>
            <Input type="password" value={form.authConfig.password || ""} onChange={e => setForm(f => ({ ...f, authConfig: { ...f.authConfig, password: e.target.value } }))} />
          </div>
        </div>
      )}

      {form.authType === "header" && (
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label>Header Name</Label>
            <Input value={form.authConfig.headerName || "X-Api-Key"} onChange={e => setForm(f => ({ ...f, authConfig: { ...f.authConfig, headerName: e.target.value } }))} />
          </div>
          <div>
            <Label>Header Value</Label>
            <Input type="password" value={form.authConfig.headerValue || ""} onChange={e => setForm(f => ({ ...f, authConfig: { ...f.authConfig, headerValue: e.target.value } }))} />
          </div>
        </div>
      )}

      {form.authType === "hmac" && (
        <div>
          <Label>Signing Secret</Label>
          <Input data-testid="input-secret" value={form.secret} onChange={e => setForm(f => ({ ...f, secret: e.target.value }))} placeholder="HMAC signing secret" />
        </div>
      )}

      <div>
        <Label>Linked Table</Label>
        <Select value={form.targetTable || "__none__"} onValueChange={v => setForm(f => ({ ...f, targetTable: v === "__none__" ? "" : v }))}>
          <SelectTrigger data-testid="select-target-table"><SelectValue placeholder="Select a table..." /></SelectTrigger>
          <SelectContent>
            <SelectItem value="__none__">None</SelectItem>
            {tables.map(t => (
              <SelectItem key={t.tableName} value={t.tableName}>{t.displayName} ({t.category})</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {selectedTable && (
        <div>
          <Label className="mb-2 block">Events</Label>
          <div className="flex gap-2">
            {selectedTable.availableEvents.map(evt => (
              <Badge
                key={evt}
                variant={form.events.includes(evt) ? "default" : "outline"}
                className="cursor-pointer"
                onClick={() => toggleEvent(evt)}
                data-testid={`badge-event-${evt}`}
              >
                {evt}
              </Badge>
            ))}
          </div>
        </div>
      )}

      {selectedTable && (
        <div>
          <Label className="mb-2 block">Field Mapping</Label>
          <div className="space-y-2">
            {mappingEntries.map(([src, tgt], i) => (
              <div key={i} className="grid grid-cols-[1fr_auto_1fr_auto] gap-2 items-center">
                <Input
                  placeholder="Source field"
                  value={src}
                  onChange={e => {
                    const ne = [...mappingEntries];
                    ne[i] = [e.target.value, tgt];
                    setMappingEntries(ne);
                  }}
                  data-testid={`input-mapping-src-${i}`}
                />
                <span className="text-muted-foreground text-sm">→</span>
                <Select value={tgt || "__pick__"} onValueChange={v => {
                  const ne = [...mappingEntries];
                  ne[i] = [src, v === "__pick__" ? "" : v];
                  setMappingEntries(ne);
                }}>
                  <SelectTrigger data-testid={`select-mapping-tgt-${i}`}><SelectValue placeholder="Target field" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__pick__">Select field...</SelectItem>
                    {selectedTable.sampleFields.map(f => (
                      <SelectItem key={f.name} value={f.name}>{f.name} ({f.type})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button variant="ghost" size="icon" onClick={() => {
                  const ne = mappingEntries.filter((_, j) => j !== i);
                  setMappingEntries(ne.length ? ne : [["", ""]]);
                }}>
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            ))}
            <Button variant="outline" size="sm" onClick={() => setMappingEntries([...mappingEntries, ["", ""]])} data-testid="button-add-mapping">
              <Plus className="h-3 w-3 mr-1" /> Add Mapping
            </Button>
          </div>
        </div>
      )}

      {form.direction === "outgoing" && (
        <>
          <div>
            <Label className="mb-2 block">Custom Headers</Label>
            <div className="space-y-2">
              {headerEntries.map(([k, v], i) => (
                <div key={i} className="grid grid-cols-[1fr_1fr_auto] gap-2 items-center">
                  <Input placeholder="Header name" value={k} onChange={e => { const ne = [...headerEntries]; ne[i] = [e.target.value, v]; setHeaderEntries(ne); }} />
                  <Input placeholder="Value" value={v} onChange={e => { const ne = [...headerEntries]; ne[i] = [k, e.target.value]; setHeaderEntries(ne); }} />
                  <Button variant="ghost" size="icon" onClick={() => { const ne = headerEntries.filter((_, j) => j !== i); setHeaderEntries(ne.length ? ne : [["", ""]]); }}><Trash2 className="h-3 w-3" /></Button>
                </div>
              ))}
              <Button variant="outline" size="sm" onClick={() => setHeaderEntries([...headerEntries, ["", ""]])} data-testid="button-add-header"><Plus className="h-3 w-3 mr-1" /> Add Header</Button>
            </div>
          </div>

          <div>
            <Label>Body Template</Label>
            <Textarea
              data-testid="input-body-template"
              value={form.bodyTemplate}
              onChange={e => setForm(f => ({ ...f, bodyTemplate: e.target.value }))}
              placeholder={'{"event": "{{event}}", "data": {{data}}}'}
              rows={4}
              className="font-mono text-xs"
            />
            <p className="text-xs text-muted-foreground mt-1">Use {"{{fieldName}}"} for variable interpolation</p>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <Label>Max Retries</Label>
              <Input type="number" value={form.retryPolicy.maxRetries} onChange={e => setForm(f => ({ ...f, retryPolicy: { ...f.retryPolicy, maxRetries: Number(e.target.value) } }))} />
            </div>
            <div>
              <Label>Retry Interval (s)</Label>
              <Input type="number" value={form.retryPolicy.retryInterval} onChange={e => setForm(f => ({ ...f, retryPolicy: { ...f.retryPolicy, retryInterval: Number(e.target.value) } }))} />
            </div>
            <div>
              <Label>Rate Limit/min</Label>
              <Input type="number" value={form.rateLimitPerMinute} onChange={e => setForm(f => ({ ...f, rateLimitPerMinute: Number(e.target.value) }))} />
            </div>
          </div>
        </>
      )}

      {form.direction === "incoming" && (
        <div>
          <Label>Response Mode</Label>
          <Select value={form.responseMode} onValueChange={v => setForm(f => ({ ...f, responseMode: v }))}>
            <SelectTrigger data-testid="select-response-mode"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="immediately">Respond Immediately (ACK)</SelectItem>
              <SelectItem value="lastNode">Respond with Processed Data</SelectItem>
            </SelectContent>
          </Select>
        </div>
      )}

      <div className="flex items-center gap-2">
        <Switch checked={form.isActive} onCheckedChange={v => setForm(f => ({ ...f, isActive: v }))} data-testid="switch-active" />
        <Label>Active</Label>
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <Button variant="outline" onClick={onClose} data-testid="button-cancel">Cancel</Button>
        <Button onClick={handleSubmit} disabled={createMutation.isPending} data-testid="button-save-webhook">
          {createMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
          {isEdit ? "Update" : "Create"} Webhook
        </Button>
      </div>
    </div>
  );
}

function DeliveryHistory({ webhookId }: { webhookId: number }) {
  const { toast } = useToast();
  const { data: deliveries = [], isLoading } = useQuery<Delivery[]>({
    queryKey: ["/api/webhooks", webhookId, "deliveries"],
    queryFn: () => fetch(`/api/webhooks/${webhookId}/deliveries`).then(r => r.json()),
  });

  const retryMutation = useMutation({
    mutationFn: async (deliveryId: number) => apiRequest("POST", `/api/webhooks/${webhookId}/retry/${deliveryId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/webhooks", webhookId, "deliveries"] });
      toast({ title: "Retry initiated" });
    },
  });

  if (isLoading) return <div className="text-sm text-muted-foreground p-2">Loading deliveries...</div>;
  if (deliveries.length === 0) return <div className="text-sm text-muted-foreground p-2">No deliveries yet</div>;

  return (
    <div className="space-y-2 max-h-64 overflow-y-auto">
      {deliveries.slice(0, 20).map(d => (
        <div key={d.id} className="flex items-center gap-3 p-2 rounded-md bg-muted/30 text-sm" data-testid={`delivery-row-${d.id}`}>
          {d.success ? (
            <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0" />
          ) : (
            <XCircle className="h-4 w-4 text-red-500 shrink-0" />
          )}
          <span className="text-muted-foreground w-36 shrink-0">{new Date(d.deliveredAt).toLocaleString()}</span>
          <Badge variant={d.success ? "default" : "destructive"} className="shrink-0">
            {d.responseStatus || "ERR"}
          </Badge>
          <span className="truncate flex-1">{d.event}</span>
          {d.duration != null && <span className="text-xs text-muted-foreground">{d.duration}ms</span>}
          {d.retryCount != null && d.retryCount > 0 && <Badge variant="outline" className="text-xs">retry #{d.retryCount}</Badge>}
          {!d.success && (
            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => retryMutation.mutate(d.id)} data-testid={`button-retry-${d.id}`}>
              <RotateCcw className="h-3 w-3" />
            </Button>
          )}
        </div>
      ))}
    </div>
  );
}

function WebhookCard({ webhook, tables, onEdit }: { webhook: Webhook; tables: TableRegistryEntry[]; onEdit: (w: Webhook) => void }) {
  const { toast } = useToast();
  const [expanded, setExpanded] = useState(false);
  const baseUrl = window.location.origin;
  const linkedTable = tables.find(t => t.tableName === webhook.targetTable);

  const toggleMutation = useMutation({
    mutationFn: async () => apiRequest("PATCH", `/api/webhooks/${webhook.id}`, { isActive: !webhook.isActive }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/webhooks"] }),
  });

  const deleteMutation = useMutation({
    mutationFn: async () => apiRequest("DELETE", `/api/webhooks/${webhook.id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/webhooks"] });
      toast({ title: "Webhook deleted" });
    },
  });

  const testMutation = useMutation({
    mutationFn: async () => {
      const resp = await apiRequest("POST", `/api/webhooks/${webhook.id}/test`);
      return resp.json();
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/webhooks", webhook.id, "deliveries"] });
      toast({ title: "Test fired", description: data?.message || "Check delivery history" });
    },
    onError: (err: any) => toast({ title: "Test failed", description: err.message, variant: "destructive" }),
  });

  const copyUrl = () => {
    const url = webhook.direction === "incoming" ? `${baseUrl}/webhook/${webhook.path}` : webhook.url || "";
    navigator.clipboard.writeText(url);
    toast({ title: "URL copied to clipboard" });
  };

  return (
    <Card className="border-border/50" data-testid={`webhook-card-${webhook.id}`}>
      <CardContent className="p-4">
        <div className="flex items-center gap-3">
          <div className="shrink-0">
            {webhook.direction === "incoming" ? (
              <ArrowDownToLine className="h-5 w-5 text-blue-500" />
            ) : (
              <ArrowUpFromLine className="h-5 w-5 text-orange-500" />
            )}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-medium truncate" data-testid={`text-webhook-name-${webhook.id}`}>{webhook.name}</span>
              <Badge variant={webhook.isActive ? "default" : "secondary"} className="text-[10px]">
                {webhook.isActive ? "Active" : "Inactive"}
              </Badge>
              <Badge variant="outline" className="text-[10px]">{webhook.httpMethod}</Badge>
              {linkedTable && <Badge variant="outline" className="text-[10px]">{linkedTable.displayName}</Badge>}
            </div>
            <div className="flex items-center gap-2 mt-1">
              <code className="text-xs text-muted-foreground truncate max-w-sm" data-testid={`text-webhook-url-${webhook.id}`}>
                {webhook.direction === "incoming" ? `${baseUrl}/webhook/${webhook.path}` : webhook.url}
              </code>
              <Button variant="ghost" size="icon" className="h-5 w-5" onClick={copyUrl} data-testid={`button-copy-url-${webhook.id}`}>
                <Copy className="h-3 w-3" />
              </Button>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {webhook.lastTriggeredAt && (
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {new Date(webhook.lastTriggeredAt).toLocaleDateString()}
              </span>
            )}
            {(webhook.failCount || 0) > 0 && (
              <Badge variant="destructive" className="text-[10px]">{webhook.failCount} fails</Badge>
            )}
            <Switch
              checked={webhook.isActive}
              onCheckedChange={() => toggleMutation.mutate()}
              data-testid={`switch-toggle-${webhook.id}`}
            />
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => testMutation.mutate()} disabled={testMutation.isPending} data-testid={`button-test-${webhook.id}`}>
              {testMutation.isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Play className="h-3 w-3" />}
            </Button>
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => onEdit(webhook)} data-testid={`button-edit-${webhook.id}`}>
              <Globe className="h-3 w-3" />
            </Button>
            <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => deleteMutation.mutate()} data-testid={`button-delete-${webhook.id}`}>
              <Trash2 className="h-3 w-3" />
            </Button>
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setExpanded(!expanded)} data-testid={`button-expand-${webhook.id}`}>
              {expanded ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
            </Button>
          </div>
        </div>

        {expanded && (
          <div className="mt-4 border-t pt-4">
            <h4 className="text-sm font-medium mb-2">Delivery History</h4>
            <DeliveryHistory webhookId={webhook.id} />
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function WebhooksPage() {
  const [activeTab, setActiveTab] = useState("incoming");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingWebhook, setEditingWebhook] = useState<Webhook | undefined>();

  const { data: webhooks = [], isLoading } = useQuery<Webhook[]>({
    queryKey: ["/api/webhooks"],
  });

  const { data: tables = [] } = useQuery<TableRegistryEntry[]>({
    queryKey: ["/api/webhook-tables"],
  });

  const incomingWebhooks = webhooks.filter(w => w.direction === "incoming");
  const outgoingWebhooks = webhooks.filter(w => w.direction === "outgoing");

  const handleEdit = (w: Webhook) => {
    setEditingWebhook(w);
    setDialogOpen(true);
  };

  const handleCreate = (direction: string) => {
    setEditingWebhook({ direction } as any);
    setDialogOpen(true);
  };

  return (
    <div className="h-full overflow-auto p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold font-heading" data-testid="text-page-title">Webhooks & HTTP Nodes</h1>
          <p className="text-muted-foreground text-sm mt-1">Connect external services with incoming webhooks and outgoing HTTP requests</p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <div className="flex items-center justify-between">
          <TabsList data-testid="tabs-webhook-direction">
            <TabsTrigger value="incoming" data-testid="tab-incoming">
              <ArrowDownToLine className="h-4 w-4 mr-1" />
              Incoming Webhooks ({incomingWebhooks.length})
            </TabsTrigger>
            <TabsTrigger value="outgoing" data-testid="tab-outgoing">
              <ArrowUpFromLine className="h-4 w-4 mr-1" />
              Outgoing HTTP Nodes ({outgoingWebhooks.length})
            </TabsTrigger>
          </TabsList>
          <Button onClick={() => handleCreate(activeTab)} data-testid="button-create-webhook">
            <Plus className="h-4 w-4 mr-1" />
            {activeTab === "incoming" ? "New Incoming Webhook" : "New HTTP Node"}
          </Button>
        </div>

        <TabsContent value="incoming" className="mt-4">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : incomingWebhooks.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center py-12">
                <ArrowDownToLine className="h-10 w-10 text-muted-foreground mb-3" />
                <h2 className="font-medium">No incoming webhooks</h2>
                <p className="text-sm text-muted-foreground mt-1">Create an incoming webhook to receive data from external services</p>
                <Button className="mt-4" onClick={() => handleCreate("incoming")} data-testid="button-create-first-incoming">
                  <Plus className="h-4 w-4 mr-1" /> Create Incoming Webhook
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {incomingWebhooks.map(w => (
                <WebhookCard key={w.id} webhook={w} tables={tables} onEdit={handleEdit} />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="outgoing" className="mt-4">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : outgoingWebhooks.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center py-12">
                <ArrowUpFromLine className="h-10 w-10 text-muted-foreground mb-3" />
                <h2 className="font-medium">No outgoing HTTP nodes</h2>
                <p className="text-sm text-muted-foreground mt-1">Create an HTTP node to send data to external services when CRM events happen</p>
                <Button className="mt-4" onClick={() => handleCreate("outgoing")} data-testid="button-create-first-outgoing">
                  <Plus className="h-4 w-4 mr-1" /> Create HTTP Node
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {outgoingWebhooks.map(w => (
                <WebhookCard key={w.id} webhook={w} tables={tables} onEdit={handleEdit} />
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      <Dialog open={dialogOpen} onOpenChange={v => { setDialogOpen(v); if (!v) setEditingWebhook(undefined); }}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editingWebhook?.id ? "Edit Webhook" : editingWebhook?.direction === "incoming" ? "New Incoming Webhook" : "New Outgoing HTTP Node"}
            </DialogTitle>
          </DialogHeader>
          {dialogOpen && (
            <WebhookForm
              webhook={editingWebhook?.id ? editingWebhook : { ...editingWebhook!, name: "", httpMethod: "POST", authType: "none", isActive: true, events: [], createdAt: "" }}
              onClose={() => { setDialogOpen(false); setEditingWebhook(undefined); }}
              tables={tables}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
