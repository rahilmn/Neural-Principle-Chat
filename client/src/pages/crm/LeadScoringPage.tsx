import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import type { QualificationSlab, SysEventType, Contact } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { RefreshCw, Plus, Trash2, Target, Layers, BarChart3, Zap } from "lucide-react";

const LIFECYCLE_STAGES = ["lead", "mql", "sql", "opportunity", "customer", "evangelist"];

const SLAB_COLORS: Record<string, string> = {
  lead: "bg-gray-400 dark:bg-gray-600",
  mql: "bg-blue-400 dark:bg-blue-600",
  sql: "bg-indigo-400 dark:bg-indigo-600",
  opportunity: "bg-amber-400 dark:bg-amber-600",
  customer: "bg-green-400 dark:bg-green-600",
  evangelist: "bg-purple-400 dark:bg-purple-600",
};

const slabFormSchema = z.object({
  slabName: z.string().min(1, "Slab name is required"),
  lifecycleStage: z.string().min(1, "Lifecycle stage is required"),
  minScore: z.coerce.number().int().min(0),
  maxScore: z.coerce.number().int().min(0),
  autoPromote: z.boolean(),
  autoDemote: z.boolean(),
});

type SlabFormValues = z.infer<typeof slabFormSchema>;

export default function LeadScoringPage() {
  const { toast } = useToast();
  const [createOpen, setCreateOpen] = useState(false);

  const { data: eventTypes = [], isLoading: loadingEvents } = useQuery<SysEventType[]>({
    queryKey: ["/api/sys/event-types"],
  });

  const { data: slabs = [], isLoading: loadingSlabs } = useQuery<QualificationSlab[]>({
    queryKey: ["/api/qualification-slabs"],
  });

  const { data: contacts = [], isLoading: loadingContacts } = useQuery<Contact[]>({
    queryKey: ["/api/contacts"],
  });

  const form = useForm<SlabFormValues>({
    resolver: zodResolver(slabFormSchema),
    defaultValues: {
      slabName: "",
      lifecycleStage: "lead",
      minScore: 0,
      maxScore: 100,
      autoPromote: false,
      autoDemote: false,
    },
  });

  const createSlabMutation = useMutation({
    mutationFn: (values: SlabFormValues) =>
      apiRequest("POST", "/api/qualification-slabs", values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/qualification-slabs"] });
      toast({ title: "Slab created" });
      setCreateOpen(false);
      form.reset();
    },
    onError: () => toast({ title: "Failed to create slab", variant: "destructive" }),
  });

  const deleteSlabMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/qualification-slabs/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/qualification-slabs"] });
      toast({ title: "Slab deleted" });
    },
  });

  const recalculateMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/lead-scoring/recalculate"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/contacts"] });
      toast({ title: "Lead scores recalculated successfully" });
    },
    onError: () => toast({ title: "Recalculation failed", variant: "destructive" }),
  });

  const contactsByStage = LIFECYCLE_STAGES.reduce<Record<string, number>>((acc, stage) => {
    acc[stage] = contacts.filter((c) => c.lifecycleStage === stage).length;
    return acc;
  }, {});

  const totalContacts = contacts.length;

  const sortedSlabs = [...slabs].sort((a, b) => (a.minScore ?? 0) - (b.minScore ?? 0));

  const maxSlabScore = Math.max(...sortedSlabs.map((s) => s.maxScore ?? 100), 100);

  return (
    <div className="p-6 space-y-6 overflow-auto h-full">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold" data-testid="text-page-title">Lead Scoring</h1>
          <p className="text-sm text-muted-foreground">Configure scoring events and qualification thresholds</p>
        </div>
        <Button
          data-testid="button-recalculate"
          onClick={() => recalculateMutation.mutate()}
          disabled={recalculateMutation.isPending}
        >
          <RefreshCw className={`mr-2 h-4 w-4 ${recalculateMutation.isPending ? "animate-spin" : ""}`} />
          Recalculate Scores
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Zap className="h-4 w-4" />
              Event Scoring
            </CardTitle>
            <Badge variant="secondary">{eventTypes.length} events</Badge>
          </CardHeader>
          <CardContent>
            {loadingEvents ? (
              <div className="space-y-2">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-10 w-full" />
                ))}
              </div>
            ) : eventTypes.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center" data-testid="text-no-events">
                No event types configured
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Event</TableHead>
                    <TableHead>Code</TableHead>
                    <TableHead className="text-right">Points</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {eventTypes.map((et) => (
                    <TableRow key={et.id} data-testid={`row-event-${et.id}`}>
                      <TableCell className="font-medium">{et.displayName || et.eventCode}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="font-mono text-xs">
                          {et.eventCode}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        {et.defaultScorePoints != null ? `+${et.defaultScorePoints}` : "—"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <BarChart3 className="h-4 w-4" />
              Contact Distribution
            </CardTitle>
            <Badge variant="secondary">{totalContacts} contacts</Badge>
          </CardHeader>
          <CardContent>
            {loadingContacts ? (
              <div className="space-y-2">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-8 w-full" />
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                {LIFECYCLE_STAGES.map((stage) => {
                  const count = contactsByStage[stage] || 0;
                  const pct = totalContacts > 0 ? (count / totalContacts) * 100 : 0;
                  return (
                    <div key={stage} data-testid={`distribution-${stage}`}>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-sm capitalize">{stage}</span>
                        <span className="text-sm text-muted-foreground">
                          {count} ({pct.toFixed(0)}%)
                        </span>
                      </div>
                      <div className="h-2 rounded-md bg-muted overflow-hidden">
                        <div
                          className={`h-full rounded-md transition-all ${SLAB_COLORS[stage] || "bg-gray-400"}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Layers className="h-4 w-4" />
            Qualification Slabs
          </CardTitle>
          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger asChild>
              <Button size="sm" data-testid="button-create-slab">
                <Plus className="mr-2 h-4 w-4" />
                Add Slab
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create Qualification Slab</DialogTitle>
              </DialogHeader>
              <Form {...form}>
                <form
                  onSubmit={form.handleSubmit((v) => createSlabMutation.mutate(v))}
                  className="space-y-4"
                >
                  <FormField
                    control={form.control}
                    name="slabName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Slab Name</FormLabel>
                        <FormControl>
                          <Input {...field} data-testid="input-slab-name" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="lifecycleStage"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Lifecycle Stage</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-lifecycle-stage">
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {LIFECYCLE_STAGES.map((s) => (
                              <SelectItem key={s} value={s}>
                                {s.toUpperCase()}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="minScore"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Min Score</FormLabel>
                          <FormControl>
                            <Input type="number" {...field} data-testid="input-min-score" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="maxScore"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Max Score</FormLabel>
                          <FormControl>
                            <Input type="number" {...field} data-testid="input-max-score" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="autoPromote"
                      render={({ field }) => (
                        <FormItem className="flex items-center gap-2">
                          <FormControl>
                            <Switch
                              checked={field.value}
                              onCheckedChange={field.onChange}
                              data-testid="switch-auto-promote"
                            />
                          </FormControl>
                          <FormLabel className="!mt-0">Auto Promote</FormLabel>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="autoDemote"
                      render={({ field }) => (
                        <FormItem className="flex items-center gap-2">
                          <FormControl>
                            <Switch
                              checked={field.value}
                              onCheckedChange={field.onChange}
                              data-testid="switch-auto-demote"
                            />
                          </FormControl>
                          <FormLabel className="!mt-0">Auto Demote</FormLabel>
                        </FormItem>
                      )}
                    />
                  </div>
                  <Button
                    type="submit"
                    className="w-full"
                    disabled={createSlabMutation.isPending}
                    data-testid="button-submit-slab"
                  >
                    {createSlabMutation.isPending ? "Creating..." : "Create Slab"}
                  </Button>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </CardHeader>
        <CardContent className="space-y-4">
          {loadingSlabs ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : sortedSlabs.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4" data-testid="text-no-slabs">
              No qualification slabs configured yet
            </p>
          ) : (
            <>
              <div className="flex h-6 rounded-md overflow-hidden border">
                {sortedSlabs.map((slab) => {
                  const range = (slab.maxScore ?? 100) - (slab.minScore ?? 0);
                  const width = maxSlabScore > 0 ? (range / maxSlabScore) * 100 : 0;
                  return (
                    <div
                      key={slab.id}
                      className={`flex items-center justify-center text-xs text-white font-medium ${SLAB_COLORS[slab.lifecycleStage] || "bg-gray-400"}`}
                      style={{ width: `${Math.max(width, 5)}%` }}
                      title={`${slab.slabName}: ${slab.minScore}–${slab.maxScore}`}
                      data-testid={`score-bar-${slab.id}`}
                    >
                      {width > 10 ? slab.slabName : ""}
                    </div>
                  );
                })}
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {sortedSlabs.map((slab) => (
                  <Card key={slab.id} data-testid={`card-slab-${slab.id}`}>
                    <CardContent className="p-4 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <Target className="h-4 w-4 shrink-0 text-muted-foreground" />
                          <span className="font-medium truncate" data-testid={`text-slab-name-${slab.id}`}>
                            {slab.slabName}
                          </span>
                        </div>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => deleteSlabMutation.mutate(slab.id)}
                          data-testid={`button-delete-slab-${slab.id}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge variant="secondary" className="capitalize">
                          {slab.lifecycleStage}
                        </Badge>
                        <Badge variant="outline">
                          {slab.minScore ?? 0} – {slab.maxScore ?? 100}
                        </Badge>
                      </div>
                      <div className="flex gap-3 text-xs text-muted-foreground flex-wrap">
                        {slab.autoPromote && (
                          <span data-testid={`text-auto-promote-${slab.id}`}>Auto-promote</span>
                        )}
                        {slab.autoDemote && (
                          <span data-testid={`text-auto-demote-${slab.id}`}>Auto-demote</span>
                        )}
                        {!slab.autoPromote && !slab.autoDemote && <span>Manual</span>}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
