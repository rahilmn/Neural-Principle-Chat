import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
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
  Plus,
  Search,
  Trash2,
  Edit,
  Tag,
  Users,
} from "lucide-react";

const PRESET_COLORS = ["red", "blue", "green", "yellow", "purple", "orange", "cyan", "pink"] as const;

const colorDotClasses: Record<string, string> = {
  red: "bg-red-500",
  blue: "bg-blue-500",
  green: "bg-green-500",
  yellow: "bg-yellow-500",
  purple: "bg-purple-500",
  orange: "bg-orange-500",
  cyan: "bg-cyan-500",
  pink: "bg-pink-500",
};

interface TagFormData {
  name: string;
  color: string;
  description: string;
}

const emptyTagForm: TagFormData = {
  name: "",
  color: "blue",
  description: "",
};

function TagFormFields({ form, setForm }: { form: TagFormData; setForm: (f: TagFormData) => void }) {
  return (
    <div className="space-y-3">
      <div>
        <Label className="text-sm">Name *</Label>
        <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Tag name" data-testid="input-tag-name" />
      </div>
      <div>
        <Label className="text-sm">Color</Label>
        <Select value={form.color} onValueChange={(v) => setForm({ ...form, color: v })}>
          <SelectTrigger data-testid="select-tag-color"><SelectValue placeholder="Select color" /></SelectTrigger>
          <SelectContent>
            {PRESET_COLORS.map((c) => (
              <SelectItem key={c} value={c}>
                <div className="flex items-center gap-2">
                  <span className={`w-3 h-3 rounded-full ${colorDotClasses[c]}`} />
                  {c.charAt(0).toUpperCase() + c.slice(1)}
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label className="text-sm">Description</Label>
        <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Tag description..." data-testid="input-tag-description" />
      </div>
    </div>
  );
}

function CreateTagDialog() {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<TagFormData>({ ...emptyTagForm });

  const mutation = useMutation({
    mutationFn: async () => {
      const body: Record<string, unknown> = { name: form.name };
      if (form.color) body.color = form.color;
      if (form.description) body.description = form.description;
      await apiRequest("POST", "/api/tags", body);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tags"] });
      toast({ title: "Tag created" });
      setOpen(false);
      setForm({ ...emptyTagForm });
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setForm({ ...emptyTagForm }); }}>
      <DialogTrigger asChild>
        <Button data-testid="button-add-tag"><Plus className="h-4 w-4 mr-1" />Add Tag</Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Create Tag</DialogTitle></DialogHeader>
        <TagFormFields form={form} setForm={setForm} />
        <Button className="w-full" onClick={() => mutation.mutate()} disabled={mutation.isPending || !form.name} data-testid="button-submit-tag">
          {mutation.isPending ? "Creating..." : "Create Tag"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}

function EditTagDialog({ tag, onUpdated }: { tag: any; onUpdated: () => void }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<TagFormData>({ ...emptyTagForm });

  const handleOpen = (v: boolean) => {
    if (v) {
      setForm({
        name: tag.name || "",
        color: tag.color || "blue",
        description: tag.description || "",
      });
    }
    setOpen(v);
  };

  const mutation = useMutation({
    mutationFn: async () => {
      const body: Record<string, unknown> = { name: form.name };
      if (form.color) body.color = form.color;
      if (form.description) body.description = form.description;
      await apiRequest("PATCH", `/api/tags/${tag.id}`, body);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tags"] });
      toast({ title: "Tag updated" });
      setOpen(false);
      onUpdated();
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  return (
    <Dialog open={open} onOpenChange={handleOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" data-testid={`button-edit-tag-${tag.id}`}><Edit className="h-4 w-4" /></Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Edit Tag</DialogTitle></DialogHeader>
        <TagFormFields form={form} setForm={setForm} />
        <Button className="w-full" onClick={() => mutation.mutate()} disabled={mutation.isPending || !form.name} data-testid="button-update-tag">
          {mutation.isPending ? "Updating..." : "Update Tag"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}

export default function TagsPage() {
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [selectedTag, setSelectedTag] = useState<any | null>(null);

  const { data: tags = [], isLoading } = useQuery<any[]>({
    queryKey: ["/api/tags"],
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/tags/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tags"] });
      toast({ title: "Tag deleted" });
      if (selectedTag) setSelectedTag(null);
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const filtered = tags.filter((t: any) => {
    if (!search) return true;
    return (t.name || "").toLowerCase().includes(search.toLowerCase());
  });

  return (
    <div className="h-full overflow-auto p-6 space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold font-heading" data-testid="text-tags-title">Tags</h1>
          <p className="text-muted-foreground text-sm">{filtered.length} tag{filtered.length !== 1 ? "s" : ""}</p>
        </div>
        <CreateTagDialog />
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search tags..."
          className="pl-9"
          data-testid="input-search-tags"
        />
      </div>

      {isLoading ? (
        <div className="py-12 text-muted-foreground">Loading tags\u2026</div>
      ) : filtered.length === 0 ? (
        <div className="py-12 text-muted-foreground" data-testid="text-no-tags">
          No tags detected.
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((tag: any) => (
            <Card
              key={tag.id}
              className={`cursor-pointer ${selectedTag?.id === tag.id ? "ring-2 ring-primary" : ""}`}
              onClick={() => setSelectedTag(selectedTag?.id === tag.id ? null : tag)}
              data-testid={`card-tag-${tag.id}`}
            >
              <CardContent className="p-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <span className={`w-3 h-3 rounded-full shrink-0 ${colorDotClasses[tag.color] || colorDotClasses.blue}`} data-testid={`dot-tag-color-${tag.id}`} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium truncate" data-testid={`text-tag-name-${tag.id}`}>
                          {tag.name}
                        </span>
                        {(tag.contactCount !== undefined && tag.contactCount !== null) && (
                          <span className="flex items-center gap-1 text-xs text-muted-foreground" data-testid={`text-tag-contact-count-${tag.id}`}>
                            <Users className="h-3 w-3" />
                            {tag.contactCount}
                          </span>
                        )}
                      </div>
                      {tag.description && (
                        <p className="text-sm text-muted-foreground truncate mt-0.5" data-testid={`text-tag-description-${tag.id}`}>
                          {tag.description}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <EditTagDialog tag={tag} onUpdated={() => {}} />
                    <Button
                      variant="ghost"
                      size="icon"
                      data-testid={`button-delete-tag-${tag.id}`}
                      onClick={() => deleteMutation.mutate(tag.id)}
                      disabled={deleteMutation.isPending}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {selectedTag && (
        <Card data-testid={`panel-tag-detail-${selectedTag.id}`}>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <Tag className="h-4 w-4 text-muted-foreground" />
              <h2 className="text-lg font-semibold" data-testid={`text-tag-detail-name-${selectedTag.id}`}>{selectedTag.name}</h2>
              <span className={`w-3 h-3 rounded-full ${colorDotClasses[selectedTag.color] || colorDotClasses.blue}`} />
            </div>
            {selectedTag.description && (
              <p className="text-sm text-muted-foreground mb-2">{selectedTag.description}</p>
            )}
            <p className="text-sm text-muted-foreground" data-testid={`text-tag-detail-count-${selectedTag.id}`}>
              <Users className="h-3 w-3 inline mr-1" />
              {selectedTag.contactCount ?? 0} contact{(selectedTag.contactCount ?? 0) !== 1 ? "s" : ""} with this tag
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
