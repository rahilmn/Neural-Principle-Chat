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
  email: Mail,
  call: Phone,
  task: CheckSquare,
  delay: Clock,
};

const createSequenceSchema = z.object({
  name: z.string().min(1, "Name is required"),
});

const addStepSchema = z.object({
  stepType: z.string().min(1, "Step type is required"),
  delayHours: z.coerce.number().min(0).default(0),
  stepOrder: z.coerce.number().min(1).default(1),
});

const enrollContactSchema = z.object({
  contactId: z.coerce.number().min(1, "Select a contact"),
});

export default function SequencesPage() {
  const { toast } = useToast();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [addStepOpen, setAddStepOpen] = useState(false);
  const [enrollOpen, setEnrollOpen] = useState(false);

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

  const createForm = useForm<z.infer<typeof createSequenceSchema>>({
    resolver: zodResolver(createSequenceSchema),
    defaultValues: { name: "" },
  });

  const stepForm = useForm<z.infer<typeof addStepSchema>>({
    resolver: zodResolver(addStepSchema),
    defaultValues: { stepType: "email", delayHours: 0, stepOrder: (steps.length || 0) + 1 },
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
      await apiRequest("POST", `/api/campaigns/${selectedId}/steps`, {
        stepOrder: values.stepOrder,
        stepType: values.stepType,
        delayHours: values.delayHours,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/campaigns", selectedId, "steps"] });
      setAddStepOpen(false);
      stepForm.reset({ stepType: "email", delayHours: 0, stepOrder: (steps.length || 0) + 2 });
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
      setEnrollOpen(false);
      enrollForm.reset();
      toast({ title: "Contact enrolled" });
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
      toast({ title: "Status updated" });
    },
  });

  const sortedSteps = [...steps].sort((a, b) => a.stepOrder - b.stepOrder);

  const contactMap = new Map(contacts.map((c) => [c.id, c]));

  if (selectedId && selected) {
    return (
      <div className="p-6 space-y-6 max-w-4xl mx-auto">
        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setSelectedId(null)}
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

        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h2 className="text-lg font-medium flex items-center gap-2">
              <ListOrdered className="w-4 h-4" />
              Steps
            </h2>
            <Button
              size="sm"
              onClick={() => {
                stepForm.reset({ stepType: "email", delayHours: 0, stepOrder: sortedSteps.length + 1 });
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
                          <span className="font-medium capitalize">{step.stepType}</span>
                          {step.delayHours && step.delayHours > 0 ? (
                            <Badge variant="outline" className="text-xs">
                              <Clock className="w-3 h-3 mr-1" />
                              {step.delayHours}h delay
                            </Badge>
                          ) : null}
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
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h2 className="text-lg font-medium flex items-center gap-2">
              <Users className="w-4 h-4" />
              Recipients
            </h2>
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
        </div>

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
                          <SelectItem value="email">Email</SelectItem>
                          <SelectItem value="task">Task</SelectItem>
                          <SelectItem value="call">Call</SelectItem>
                          <SelectItem value="delay">Delay</SelectItem>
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
