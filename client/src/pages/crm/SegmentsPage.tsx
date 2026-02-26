import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { Segment } from "@shared/schema";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormField, FormItem, FormControl } from "@/components/ui/form";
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
import { Filter, Plus, Search } from "lucide-react";

const SEGMENT_TYPES = ["static", "dynamic", "smart"] as const;

const segmentFormSchema = z.object({
  segmentName: z.string().min(1),
  segmentType: z.string().optional(),
  isDynamic: z.boolean().optional(),
});

type SegmentFormValues = z.infer<typeof segmentFormSchema>;

function CreateSegmentDialog({ onCreated }: { onCreated: () => void }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);

  const form = useForm<SegmentFormValues>({
    resolver: zodResolver(segmentFormSchema),
    defaultValues: {
      segmentName: "",
      segmentType: "static",
      isDynamic: false,
    },
  });

  const mutation = useMutation({
    mutationFn: async (values: SegmentFormValues) => {
      await apiRequest("POST", "/api/segments", {
        segmentName: values.segmentName,
        segmentType: values.segmentType,
        isDynamic: values.segmentType === "dynamic",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/segments"] });
      toast({ title: "Segment created" });
      setOpen(false);
      form.reset();
      onCreated();
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) form.reset(); }}>
      <DialogTrigger asChild>
        <Button data-testid="button-create-segment">
          <Plus className="h-4 w-4 mr-1" />
          Add Segment
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Segment</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit((values) => mutation.mutate(values))} className="space-y-3">
            <FormField
              control={form.control}
              name="segmentName"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input placeholder="Segment name *" {...field} data-testid="input-segment-name" />
                  </FormControl>
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="segmentType"
              render={({ field }) => (
                <FormItem>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger data-testid="select-segment-type">
                        <SelectValue placeholder="Segment type" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {SEGMENT_TYPES.map((t) => (
                        <SelectItem key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormItem>
              )}
            />
            <Button
              type="submit"
              className="w-full"
              disabled={mutation.isPending}
              data-testid="button-submit-segment"
            >
              {mutation.isPending ? "Creating..." : "Create Segment"}
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

export default function SegmentsPage() {
  const [search, setSearch] = useState("");
  const { data: segments = [], isLoading } = useQuery<Segment[]>({
    queryKey: ["/api/segments"],
  });

  const filtered = segments.filter((s) =>
    !search || s.segmentName.toLowerCase().includes(search.toLowerCase()) ||
    s.segmentType?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-4 space-y-4 h-full overflow-auto">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h1 className="text-lg font-semibold" data-testid="text-page-title">Segments</h1>
          <p className="text-sm text-muted-foreground" data-testid="text-segment-count">{segments.length} total</p>
        </div>
        <CreateSegmentDialog onCreated={() => {}} />
      </div>

      <div className="relative">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search segments..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
          data-testid="input-search-segments"
        />
      </div>

      {isLoading ? (
        <div className="text-sm text-muted-foreground">Loading...</div>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            <Filter className="h-8 w-8 mx-auto mb-2 opacity-40" />
            <p data-testid="text-empty-state">No segments found</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3">
          {filtered.map((segment) => (
            <Card key={segment.id} className="hover-elevate" data-testid={`card-segment-${segment.id}`}>
              <CardContent className="p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-sm truncate" data-testid={`text-segment-name-${segment.id}`}>
                      {segment.segmentName}
                    </p>
                    <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground flex-wrap">
                      {segment.isDynamic && <span>Dynamic</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    {segment.segmentType && (
                      <Badge variant="secondary" className="text-[10px]">{segment.segmentType}</Badge>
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
