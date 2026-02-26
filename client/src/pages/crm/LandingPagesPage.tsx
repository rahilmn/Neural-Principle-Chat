import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { LandingPage } from "@shared/schema";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Plus,
  Search,
  Trash2,
  Edit,
  Eye,
  MousePointerClick,
  Globe,
  GlobeLock,
  FileText,
} from "lucide-react";

const STATUS_COLORS: Record<string, string> = {
  draft: "bg-slate-500/15 text-slate-700 dark:text-slate-300",
  published: "bg-green-500/15 text-green-700 dark:text-green-300",
  archived: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
};

interface LandingPageFormData {
  title: string;
  slug: string;
  description: string;
  htmlContent: string;
  formFields: string;
}

const emptyForm: LandingPageFormData = {
  title: "",
  slug: "",
  description: "",
  htmlContent: "",
  formFields: "[]",
};

function buildBody(form: LandingPageFormData) {
  const body: Record<string, unknown> = {
    title: form.title,
    slug: form.slug,
  };
  if (form.description) body.description = form.description;
  if (form.htmlContent) body.htmlContent = form.htmlContent;
  try {
    const parsed = JSON.parse(form.formFields);
    if (Array.isArray(parsed)) body.formFields = parsed;
  } catch {
    body.formFields = [];
  }
  return body;
}

function LandingPageFormFields({
  form,
  setForm,
}: {
  form: LandingPageFormData;
  setForm: (f: LandingPageFormData) => void;
}) {
  return (
    <div className="space-y-3">
      <div>
        <Label className="text-sm">Title *</Label>
        <Input
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          placeholder="Page title"
          data-testid="input-lp-title"
        />
      </div>
      <div>
        <Label className="text-sm">Slug *</Label>
        <Input
          value={form.slug}
          onChange={(e) => setForm({ ...form, slug: e.target.value })}
          placeholder="my-landing-page"
          data-testid="input-lp-slug"
        />
      </div>
      <div>
        <Label className="text-sm">Description</Label>
        <Input
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          placeholder="Short description"
          data-testid="input-lp-description"
        />
      </div>
      <div>
        <Label className="text-sm">HTML Content</Label>
        <Textarea
          value={form.htmlContent}
          onChange={(e) => setForm({ ...form, htmlContent: e.target.value })}
          placeholder="<div>Your landing page HTML...</div>"
          className="min-h-[120px] font-mono text-xs"
          data-testid="textarea-lp-html"
        />
      </div>
      <div>
        <Label className="text-sm">Form Fields (JSON array)</Label>
        <Textarea
          value={form.formFields}
          onChange={(e) => setForm({ ...form, formFields: e.target.value })}
          placeholder='[{"name":"email","type":"email","label":"Email","required":true}]'
          className="min-h-[80px] font-mono text-xs"
          data-testid="textarea-lp-form-fields"
        />
      </div>
    </div>
  );
}

function CreateLandingPageDialog({ onCreated }: { onCreated: () => void }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<LandingPageFormData>({ ...emptyForm });

  const mutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/landing-pages", buildBody(form));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/landing-pages"] });
      toast({ title: "Landing page created" });
      setOpen(false);
      setForm({ ...emptyForm });
      onCreated();
    },
    onError: (err: Error) =>
      toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (!v) setForm({ ...emptyForm });
      }}
    >
      <DialogTrigger asChild>
        <Button data-testid="button-create-landing-page">
          <Plus className="h-4 w-4 mr-1" />
          Add Landing Page
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create Landing Page</DialogTitle>
        </DialogHeader>
        <LandingPageFormFields form={form} setForm={setForm} />
        <Button
          className="w-full"
          onClick={() => mutation.mutate()}
          disabled={mutation.isPending || !form.title || !form.slug}
          data-testid="button-submit-landing-page"
        >
          {mutation.isPending ? "Creating..." : "Create Landing Page"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}

function EditLandingPageDialog({
  page,
  onUpdated,
}: {
  page: LandingPage;
  onUpdated: () => void;
}) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<LandingPageFormData>({ ...emptyForm });

  const handleOpen = (v: boolean) => {
    if (v) {
      setForm({
        title: page.title || "",
        slug: page.slug || "",
        description: page.description || "",
        htmlContent: page.htmlContent || "",
        formFields: JSON.stringify(page.formFields || [], null, 2),
      });
    }
    setOpen(v);
  };

  const mutation = useMutation({
    mutationFn: async () => {
      await apiRequest("PATCH", `/api/landing-pages/${page.id}`, buildBody(form));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/landing-pages"] });
      toast({ title: "Landing page updated" });
      setOpen(false);
      onUpdated();
    },
    onError: (err: Error) =>
      toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  return (
    <Dialog open={open} onOpenChange={handleOpen}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          data-testid={`button-edit-lp-${page.id}`}
        >
          <Edit className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Landing Page</DialogTitle>
        </DialogHeader>
        <LandingPageFormFields form={form} setForm={setForm} />
        <Button
          className="w-full"
          onClick={() => mutation.mutate()}
          disabled={mutation.isPending || !form.title || !form.slug}
          data-testid="button-update-landing-page"
        >
          {mutation.isPending ? "Updating..." : "Update Landing Page"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}

export default function LandingPagesPage() {
  const { toast } = useToast();
  const [search, setSearch] = useState("");

  const { data: pages = [], isLoading } = useQuery<LandingPage[]>({
    queryKey: ["/api/landing-pages"],
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/landing-pages/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/landing-pages"] });
      toast({ title: "Landing page deleted" });
    },
    onError: (err: Error) =>
      toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const publishMutation = useMutation({
    mutationFn: async ({ id, action }: { id: number; action: "publish" | "unpublish" }) => {
      await apiRequest("POST", `/api/landing-pages/${id}/${action}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/landing-pages"] });
      toast({ title: "Status updated" });
    },
    onError: (err: Error) =>
      toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const filtered = pages.filter((p) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      (p.title || "").toLowerCase().includes(q) ||
      (p.slug || "").toLowerCase().includes(q) ||
      (p.description || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="p-4 space-y-4 h-full overflow-auto">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h1 className="text-lg font-semibold" data-testid="text-page-title">
            Landing Pages
          </h1>
          <p className="text-sm text-muted-foreground" data-testid="text-lp-count">
            {pages.length} total
          </p>
        </div>
        <CreateLandingPageDialog onCreated={() => {}} />
      </div>

      <div className="relative">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search landing pages..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
          data-testid="input-search-landing-pages"
        />
      </div>

      {isLoading ? (
        <div className="text-sm text-muted-foreground">Loading...</div>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            <FileText className="h-8 w-8 mx-auto mb-2 opacity-40" />
            <p data-testid="text-empty-state">No landing pages found</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3">
          {filtered.map((page) => (
            <Card
              key={page.id}
              className="hover-elevate"
              data-testid={`card-lp-${page.id}`}
            >
              <CardContent className="p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p
                        className="font-medium text-sm truncate"
                        data-testid={`text-lp-title-${page.id}`}
                      >
                        {page.title}
                      </p>
                      <Badge
                        className={`text-[10px] no-default-hover-elevate no-default-active-elevate ${STATUS_COLORS[page.status] || ""}`}
                        data-testid={`badge-status-${page.id}`}
                      >
                        {page.status}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground flex-wrap">
                      <span data-testid={`text-lp-slug-${page.id}`}>/{page.slug}</span>
                      {page.description && (
                        <span data-testid={`text-lp-desc-${page.id}`}>
                          {page.description}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 mt-1.5 text-xs text-muted-foreground flex-wrap">
                      <span className="flex items-center gap-1" data-testid={`text-lp-views-${page.id}`}>
                        <Eye className="h-3 w-3" />
                        {page.viewCount} views
                      </span>
                      <span className="flex items-center gap-1" data-testid={`text-lp-conversions-${page.id}`}>
                        <MousePointerClick className="h-3 w-3" />
                        {page.conversionCount} conversions
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {page.status === "published" ? (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() =>
                          publishMutation.mutate({ id: page.id, action: "unpublish" })
                        }
                        disabled={publishMutation.isPending}
                        data-testid={`button-unpublish-lp-${page.id}`}
                      >
                        <GlobeLock className="h-4 w-4" />
                      </Button>
                    ) : (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() =>
                          publishMutation.mutate({ id: page.id, action: "publish" })
                        }
                        disabled={publishMutation.isPending}
                        data-testid={`button-publish-lp-${page.id}`}
                      >
                        <Globe className="h-4 w-4" />
                      </Button>
                    )}
                    <EditLandingPageDialog page={page} onUpdated={() => {}} />
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => deleteMutation.mutate(page.id)}
                      disabled={deleteMutation.isPending}
                      data-testid={`button-delete-lp-${page.id}`}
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
    </div>
  );
}
