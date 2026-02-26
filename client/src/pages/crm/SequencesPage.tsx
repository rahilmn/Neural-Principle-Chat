import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import type { Campaign, CampaignStep, CampaignRecipient, Contact } from "@shared/schema";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Plus,
  ArrowLeft,
  Mail,
  Phone,
  CheckSquare,
  Clock,
  Trash2,
  UserPlus,
  ChevronRight,
  ListOrdered,
  Users,
  ArrowDown,
  Linkedin,
  MailOpen,
  BarChart3,
  UsersRound,
} from "lucide-react";

const statusColors: Record<string, string> = {
  draft: "secondary",
  active: "default",
  paused: "outline",
  completed: "secondary",
  enrolled: "secondary",
  bounced: "destructive",
  replied: "default",
};

const stepTypeIcons: Record<string, typeof Mail> = {
  auto_email: Mail,
  manual_email: MailOpen,
  call: Phone,
  task: CheckSquare,
  linkedin: Linkedin,
  wait: Clock,
  email: Mail,
  delay: Clock,
};

const STEP_TYPES = [
  { value: "auto_email", label: "Auto Email", icon: Mail },
  { value: "manual_email", label: "Manual Email", icon: MailOpen },
  { value: "call", label: "Call", icon: Phone },
  { value: "task", label: "Task", icon: CheckSquare },
  { value: "linkedin", label: "LinkedIn", icon: Linkedin },
  { value: "wait", label: "Wait", icon: Clock },
] as const;

const createSequenceSchema = z.object({
  name: z.string().min(1, "Name is required"),
});

const addStepSchema = z.object({
  stepType: z.string().min(1, "Step type is required"),
  delayHours: z.coerce.number().min(0).default(0),
  stepOrder: z.coerce.number().min(1).default(1),
  variantLabel: z.string().optional(),
  isControl: z.boolean().default(false),
});

const enrollContactSchema = z.object({
  contactId: z.coerce.number().min(1, "Select a contact"),
});

interface AnalyticsData {
  totalEnrolled: number;
  active: number;
  completed: number;
  funnel: { sent: number; opened: number; clicked: number; replied: number; bounced: number };
  stepCount: number;
  steps: { id: number; stepType: string; stepOrder: number; variantLabel: string | null }[];
}

export default function SequencesPage() {
  const { toast } = useToast();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [addStepOpen, setAddStepOpen] = useState(false);
  const [enrollOpen, setEnrollOpen] = useState(false);
  const [batchEnrollOpen, setBatchEnrollOpen] = useState(false);
  const [selectedContactIds, setSelectedContactIds] = useState<number[]>([]);
  const [activeTab, setActiveTab] = useState("steps");

  const { data: campaigns = [], isLoading } = useQuery<Campaign[]>({
    queryKey: ["/api/campaigns"],
  });

  const sequences = campaigns.filter(
    (c) => c.campaignType === "sequence"
  );

  const selected = sequences.find((s) => s.id === selectedId);

  const { data: steps = [] } = useQuery<CampaignStep[]>({
    queryKey: ["/api/campaigns", selectedId, "steps"],
    enabled: !!selectedId,
  });

  const { data: recipients = [] } = useQuery<CampaignRecipient[]>({
    queryKey: ["/api/campaigns", selectedId, "recipients"],
    enabled: !!selectedId,
  });

  const { data: contacts = [] } = useQuery<Contact[]>({
    queryKey: ["/api/contacts"],
  });

  const { data: analytics } = useQuery<AnalyticsData>({
    queryKey: ["/api/campaigns", selectedId, "analytics"],
    enabled: !!selectedId && activeTab === "analytics",
  });

  const createForm = useForm<z.infer<typeof createSequenceSchema>>({
    resolver: zodResolver(createSequenceSchema),
    defaultValues: { name: "" },
  });

  const stepForm = useForm<z.infer<typeof addStepSchema>>({
    resolver: zodResolver(addStepSchema),
    defaultValues: { stepType: "auto_email", delayHours: 0, stepOrder: (steps.length || 0) + 1, variantLabel: "", isControl: false },
  });

  const enrollForm = useForm<z.infer<typeof enrollContactSchema>>({
    resolver: zodResolver(enrollContactSchema),
    defaultValues: { contactId: 0 },
  });

  const createMutation = useMutation({
    mutationFn: async (values: z.infer<typeof createSequenceSchema>) => {
      await apiRequest("POST", "/api/campaigns", {
        name: values.name,
        campaignType: "sequence",
        status: "draft",
        brandId: 1,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/campaigns"] });
      setCreateOpen(false);
      createForm.reset();
      toast({ title: "Sequence created" });
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  const addStepMutation = useMutation({
    mutationFn: async (values: z.infer<typeof addStepSchema>) => {
      const body: Record<string, unknown> = {
        stepOrder: values.stepOrder,
        stepType: values.stepType,
        delayHours: values.delayHours,
      };
      if (values.variantLabel) body.variantLabel = values.variantLabel;
      if (values.isControl) body.isControl = values.isControl;
      await apiRequest("POST", `/api/campaigns/${selectedId}/steps`, body);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/campaigns", selectedId, "steps"] });
      queryClient.invalidateQueries({ queryKey: ["/api/campaigns", selectedId, "analytics"] });
      setAddStepOpen(false);
      stepForm.reset({ stepType: "auto_email", delayHours: 0, stepOrder: (steps.length || 0) + 2, variantLabel: "", isControl: false });
      toast({ title: "Step added" });
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  const deleteStepMutation = useMutation({
    mutationFn: async (stepId: number) => {
      await apiRequest("DELETE", `/api/campaign-steps/${stepId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/campaigns", selectedId, "steps"] });
      queryClient.invalidateQueries({ queryKey: ["/api/campaigns", selectedId, "analytics"] });
      toast({ title: "Step deleted" });
    },
  });

  const enrollMutation = useMutation({
    mutationFn: async (values: z.infer<typeof enrollContactSchema>) => {
      await apiRequest("POST", `/api/campaigns/${selectedId}/recipients`, {
        contactId: values.contactId,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/campaigns", selectedId, "recipients"] });
      queryClient.invalidateQueries({ queryKey: ["/api/campaigns", selectedId, "analytics"] });
      setEnrollOpen(false);
      enrollForm.reset();
      toast({ title: "Contact enrolled" });
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  const batchEnrollMutation = useMutation({
    mutationFn: async (contactIds: number[]) => {
      const res = await apiRequest("POST", `/api/campaigns/${selectedId}/enroll-batch`, { contactIds });
      return res.json();
    },
    onSuccess: (data: { enrolled: number }) => {
      queryClient.invalidateQueries({ queryKey: ["/api/campaigns", selectedId, "recipients"] });
      queryClient.invalidateQueries({ queryKey: ["/api/campaigns", selectedId, "analytics"] });
      setBatchEnrollOpen(false);
      setSelectedContactIds([]);
      toast({ title: "Batch enrolled", description: `${data.enrolled} contact(s) enrolled` });
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  const updateRecipientStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: number; status: string }) => {
      await apiRequest("PATCH", `/api/campaign-recipients/${id}`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/campaigns", selectedId, "recipients"] });
      queryClient.invalidateQueries({ queryKey: ["/api/campaigns", selectedId, "analytics"] });
      toast({ title: "Status updated" });
    },
  });

  const sortedSteps = [...steps].sort((a, b) => a.stepOrder - b.stepOrder);
  const contactMap = new Map(contacts.map((c) => [c.id, c]));

  const toggleContactSelection = (contactId: number) => {
    setSelectedContactIds((prev) =>
      prev.includes(contactId) ? prev.filter((id) => id !== contactId) : [...prev, contactId]
    );
  };

  if (selectedId && selected) {
    const maxFunnel = analytics ? Math.max(analytics.funnel.sent, 1) : 1;

    return (
      <div className="p-6 space-y-6 max-w-4xl mx-auto">
        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => { setSelectedId(null); setActiveTab("steps"); }}
            data-testid="button-back-sequences"
          >
            <ArrowLeft />
          </Button>
          <h1 className="text-xl font-semibold" data-testid="text-sequence-name">
            {selected.name}
          </h1>
          <Badge variant={statusColors[selected.status] as any || "secondary"} data-testid="badge-sequence-status">
            {selected.status}
          </Badge>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList data-testid="tabs-sequence-detail">
            <TabsTrigger value="steps" data-testid="tab-steps">
              <ListOrdered className="w-4 h-4 mr-1" /> Steps
            </TabsTrigger>
            <TabsTrigger value="recipients" data-testid="tab-recipients">
              <Users className="w-4 h-4 mr-1" /> Recipients
            </TabsTrigger>
            <TabsTrigger value="analytics" data-testid="tab-analytics">
              <BarChart3 className="w-4 h-4 mr-1" /> Analytics
            </TabsTrigger>
          </TabsList>

          <TabsContent value="steps" className="space-y-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h2 className="text-lg font-medium flex items-center gap-2">
                <ListOrdered className="w-4 h-4" />
                Steps
              </h2>
              <Button
                size="sm"
                onClick={() => {
                  stepForm.reset({ stepType: "auto_email", delayHours: 0, stepOrder: sortedSteps.length + 1, variantLabel: "", isControl: false });
                  setAddStepOpen(true);
                }}
                data-testid="button-add-step"
              >
                <Plus className="w-4 h-4 mr-1" />
                Add Step
              </Button>
            </div>

            {sortedSteps.length === 0 ? (
              <Card className="p-6">
                <p className="text-muted-foreground text-center" data-testid="text-no-steps">
                  No steps yet. Add your first step to this sequence.
                </p>
              </Card>
            ) : (
              <div className="space-y-2">
                {sortedSteps.map((step, idx) => {
                  const Icon = stepTypeIcons[step.stepType] || Mail;
                  return (
                    <div key={step.id}>
                      <Card className="p-4" data-testid={`card-step-${step.id}`}>
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-3">
                            <div className="flex items-center justify-center w-8 h-8 rounded-md bg-muted text-muted-foreground font-medium text-sm">
                              {step.stepOrder}
                            </div>
                            <Icon className="w-4 h-4" />
                            <span className="font-medium capitalize">{step.stepType.replace(/_/g, " ")}</span>
                            {step.delayHours && step.delayHours > 0 ? (
                              <Badge variant="outline" className="text-xs">
                                <Clock className="w-3 h-3 mr-1" />
                                {step.delayHours}h delay
                              </Badge>
                            ) : null}
                            {step.variantLabel && (
                              <Badge variant="outline" className="text-xs" data-testid={`badge-variant-${step.id}`}>
                                {step.variantLabel}
                              </Badge>
                            )}
                            {step.isControl && (
                              <Badge variant="secondary" className="text-xs" data-testid={`badge-control-${step.id}`}>
                                Control
                              </Badge>
                            )}
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => deleteStepMutation.mutate(step.id)}
                            data-testid={`button-delete-step-${step.id}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </Card>
                      {idx < sortedSteps.length - 1 && (
                        <div className="flex justify-center py-1">
                          <ArrowDown className="w-4 h-4 text-muted-foreground" />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </TabsContent>

          <TabsContent value="recipients" className="space-y-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h2 className="text-lg font-medium flex items-center gap-2">
                <Users className="w-4 h-4" />
                Recipients
              </h2>
              <div className="flex items-center gap-2 flex-wrap">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setSelectedContactIds([]);
                    setBatchEnrollOpen(true);
                  }}
                  data-testid="button-enroll-batch"
                >
                  <UsersRound className="w-4 h-4 mr-1" />
                  Enroll Batch
                </Button>
                <Button
                  size="sm"
                  onClick={() => {
                    enrollForm.reset({ contactId: 0 });
                    setEnrollOpen(true);
                  }}
                  data-testid="button-enroll-contact"
                >
                  <UserPlus className="w-4 h-4 mr-1" />
                  Enroll Contact
                </Button>
              </div>
            </div>

            {recipients.length === 0 ? (
              <Card className="p-6">
                <p className="text-muted-foreground text-center" data-testid="text-no-recipients">
                  No recipients enrolled yet.
                </p>
              </Card>
            ) : (
              <div className="space-y-2">
                {recipients.map((r) => {
                  const contact = contactMap.get(r.contactId!);
                  return (
                    <Card key={r.id} className="p-4" data-testid={`card-recipient-${r.id}`}>
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-3">
                          <span className="font-medium" data-testid={`text-recipient-name-${r.id}`}>
                            {contact ? contact.name : `Contact #${r.contactId}`}
                          </span>
                          <Badge
                            variant={statusColors[r.status] as any || "secondary"}
                            data-testid={`badge-recipient-status-${r.id}`}
                          >
                            {r.status}
                          </Badge>
                        </div>
                        <Select
                          value={r.status}
                          onValueChange={(val) =>
                            updateRecipientStatusMutation.mutate({ id: r.id, status: val })
                          }
                        >
                          <SelectTrigger className="w-[140px]" data-testid={`select-recipient-status-${r.id}`}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="enrolled">Enrolled</SelectItem>
                            <SelectItem value="active">Active</SelectItem>
                            <SelectItem value="completed">Completed</SelectItem>
                            <SelectItem value="bounced">Bounced</SelectItem>
                            <SelectItem value="replied">Replied</SelectItem>
                            <SelectItem value="paused">Paused</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>

          <TabsContent value="analytics" className="space-y-4">
            <h2 className="text-lg font-medium flex items-center gap-2">
              <BarChart3 className="w-4 h-4" />
              Analytics
            </h2>
            {analytics ? (
              <div className="space-y-6">
                <div className="grid grid-cols-3 gap-4">
                  <Card className="p-4">
                    <p className="text-sm text-muted-foreground">Total Enrolled</p>
                    <p className="text-2xl font-semibold" data-testid="text-total-enrolled">{analytics.totalEnrolled}</p>
                  </Card>
                  <Card className="p-4">
                    <p className="text-sm text-muted-foreground">Active</p>
                    <p className="text-2xl font-semibold" data-testid="text-active">{analytics.active}</p>
                  </Card>
                  <Card className="p-4">
                    <p className="text-sm text-muted-foreground">Completed</p>
                    <p className="text-2xl font-semibold" data-testid="text-completed">{analytics.completed}</p>
                  </Card>
                </div>

                <Card className="p-4 space-y-3">
                  <h3 className="font-medium text-sm">Funnel</h3>
                  {(["sent", "opened", "clicked", "replied", "bounced"] as const).map((key) => (
                    <div key={key} className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <span className="capitalize">{key}</span>
                        <span className="text-muted-foreground" data-testid={`text-funnel-${key}`}>{analytics.funnel[key]}</span>
                      </div>
                      <Progress value={(analytics.funnel[key] / maxFunnel) * 100} data-testid={`progress-funnel-${key}`} />
                    </div>
                  ))}
                </Card>

                {analytics.steps.length > 0 && (
                  <Card className="p-4 space-y-3">
                    <h3 className="font-medium text-sm">Step Breakdown</h3>
                    {analytics.steps.map((s) => {
                      const Icon = stepTypeIcons[s.stepType] || Mail;
                      return (
                        <div key={s.id} className="flex items-center gap-3 text-sm" data-testid={`analytics-step-${s.id}`}>
                          <div className="flex items-center justify-center w-6 h-6 rounded-md bg-muted text-muted-foreground text-xs font-medium">
                            {s.stepOrder}
                          </div>
                          <Icon className="w-4 h-4" />
                          <span className="capitalize">{s.stepType.replace(/_/g, " ")}</span>
                          {s.variantLabel && (
                            <Badge variant="outline" className="text-xs">{s.variantLabel}</Badge>
                          )}
                        </div>
                      );
                    })}
                  </Card>
                )}
              </div>
            ) : (
              <Card className="p-6">
                <p className="text-muted-foreground text-center" data-testid="text-loading-analytics">Loading analytics...</p>
              </Card>
            )}
          </TabsContent>
        </Tabs>

        <Dialog open={addStepOpen} onOpenChange={setAddStepOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Step</DialogTitle>
            </DialogHeader>
            <Form {...stepForm}>
              <form onSubmit={stepForm.handleSubmit((v) => addStepMutation.mutate(v))} className="space-y-4">
                <FormField
                  control={stepForm.control}
                  name="stepOrder"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Step Order</FormLabel>
                      <FormControl>
                        <Input type="number" {...field} data-testid="input-step-order" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={stepForm.control}
                  name="stepType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Step Type</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-step-type">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {STEP_TYPES.map((st) => {
                            const StIcon = st.icon;
                            return (
                              <SelectItem key={st.value} value={st.value} data-testid={`option-step-type-${st.value}`}>
                                <span className="flex items-center gap-2">
                                  <StIcon className="w-4 h-4" />
                                  {st.label}
                                </span>
                              </SelectItem>
                            );
                          })}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={stepForm.control}
                  name="delayHours"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Delay (hours)</FormLabel>
                      <FormControl>
                        <Input type="number" {...field} data-testid="input-delay-hours" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={stepForm.control}
                  name="variantLabel"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Variant Label (A/B)</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. Variant A" {...field} data-testid="input-variant-label" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={stepForm.control}
                  name="isControl"
                  render={({ field }) => (
                    <FormItem className="flex items-center gap-2">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          data-testid="checkbox-is-control"
                        />
                      </FormControl>
                      <FormLabel className="!mt-0">Control variant</FormLabel>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <DialogFooter>
                  <Button type="submit" disabled={addStepMutation.isPending} data-testid="button-submit-step">
                    {addStepMutation.isPending ? "Adding..." : "Add Step"}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>

        <Dialog open={enrollOpen} onOpenChange={setEnrollOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Enroll Contact</DialogTitle>
            </DialogHeader>
            <Form {...enrollForm}>
              <form onSubmit={enrollForm.handleSubmit((v) => enrollMutation.mutate(v))} className="space-y-4">
                <FormField
                  control={enrollForm.control}
                  name="contactId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Contact</FormLabel>
                      <Select onValueChange={(v) => field.onChange(Number(v))} value={field.value ? String(field.value) : ""}>
                        <FormControl>
                          <SelectTrigger data-testid="select-enroll-contact">
                            <SelectValue placeholder="Select a contact" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {contacts.map((c) => (
                            <SelectItem key={c.id} value={String(c.id)}>
                              {c.name} {c.email ? `(${c.email})` : ""}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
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

        <Dialog open={batchEnrollOpen} onOpenChange={setBatchEnrollOpen}>
          <DialogContent className="max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Enroll Batch</DialogTitle>
            </DialogHeader>
            <p className="text-sm text-muted-foreground">
              Select contacts to enroll ({selectedContactIds.length} selected)
            </p>
            <div className="space-y-1 max-h-[300px] overflow-y-auto">
              {contacts.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center gap-3 p-2 rounded-md hover-elevate cursor-pointer"
                  onClick={() => toggleContactSelection(c.id)}
                  data-testid={`batch-contact-${c.id}`}
                >
                  <Checkbox
                    checked={selectedContactIds.includes(c.id)}
                    onCheckedChange={() => toggleContactSelection(c.id)}
                    data-testid={`checkbox-batch-contact-${c.id}`}
                  />
                  <span className="text-sm font-medium">{c.name}</span>
                  {c.email && <span className="text-xs text-muted-foreground">{c.email}</span>}
                </div>
              ))}
              {contacts.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">No contacts available</p>
              )}
            </div>
            <DialogFooter>
              <Button
                disabled={selectedContactIds.length === 0 || batchEnrollMutation.isPending}
                onClick={() => batchEnrollMutation.mutate(selectedContactIds)}
                data-testid="button-submit-batch-enroll"
              >
                {batchEnrollMutation.isPending ? "Enrolling..." : `Enroll ${selectedContactIds.length} Contact(s)`}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h1 className="text-xl font-semibold" data-testid="text-sequences-title">Sequences</h1>
        <Button onClick={() => setCreateOpen(true)} data-testid="button-create-sequence">
          <Plus className="w-4 h-4 mr-1" />
          Create Sequence
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="p-4 animate-pulse">
              <div className="h-5 bg-muted rounded w-1/3" />
            </Card>
          ))}
        </div>
      ) : sequences.length === 0 ? (
        <Card className="p-8">
          <p className="text-muted-foreground text-center" data-testid="text-no-sequences">
            No sequences yet. Create your first sequence to get started.
          </p>
        </Card>
      ) : (
        <div className="space-y-2">
          {sequences.map((seq) => (
            <Card
              key={seq.id}
              className="p-4 cursor-pointer hover-elevate"
              onClick={() => setSelectedId(seq.id)}
              data-testid={`card-sequence-${seq.id}`}
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-3">
                  <span className="font-medium" data-testid={`text-sequence-name-${seq.id}`}>
                    {seq.name}
                  </span>
                  <Badge
                    variant={statusColors[seq.status] as any || "secondary"}
                    data-testid={`badge-sequence-status-${seq.id}`}
                  >
                    {seq.status}
                  </Badge>
                </div>
                <ChevronRight className="w-4 h-4 text-muted-foreground" />
              </div>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Sequence</DialogTitle>
          </DialogHeader>
          <Form {...createForm}>
            <form onSubmit={createForm.handleSubmit((v) => createMutation.mutate(v))} className="space-y-4">
              <FormField
                control={createForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Sequence name" {...field} data-testid="input-sequence-name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter>
                <Button type="submit" disabled={createMutation.isPending} data-testid="button-submit-sequence">
                  {createMutation.isPending ? "Creating..." : "Create"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
