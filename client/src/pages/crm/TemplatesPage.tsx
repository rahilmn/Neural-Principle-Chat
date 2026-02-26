import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import type { ContentAsset, ContentVariant } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel } from "@/components/ui/form";
import { FileText, Copy, Plus, Trash2, ChevronLeft, Eye, Layers } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

const createTemplateSchema = z.object({
  title: z.string().min(1, "Title is required"),
});

const createSnippetSchema = z.object({
  title: z.string().min(1, "Title is required"),
  contentUrl: z.string().min(1, "Snippet text is required"),
});

const createVariantSchema = z.object({
  variantLabel: z.string().min(1, "Label is required"),
  subjectLine: z.string().min(1, "Subject line is required"),
  bodySnippet: z.string().min(1, "Body is required"),
});

function TemplatesList() {
  const { toast } = useToast();
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [variantDialogOpen, setVariantDialogOpen] = useState(false);

  const { data: assets = [], isLoading } = useQuery<ContentAsset[]>({
    queryKey: ["/api/content-assets"],
  });

  const templates = assets.filter((a) => a.assetType === "email_template");

  const { data: allVariants = [] } = useQuery<ContentVariant[]>({
    queryKey: ["/api/content-variants"],
  });

  const selectedTemplate = templates.find((t) => t.id === selectedId);
  const selectedVariants = allVariants.filter((v) => v.contentAssetId === selectedId);

  const createForm = useForm<z.infer<typeof createTemplateSchema>>({
    resolver: zodResolver(createTemplateSchema),
    defaultValues: { title: "" },
  });

  const variantForm = useForm<z.infer<typeof createVariantSchema>>({
    resolver: zodResolver(createVariantSchema),
    defaultValues: { variantLabel: "", subjectLine: "", bodySnippet: "" },
  });

  const createMutation = useMutation({
    mutationFn: async (data: z.infer<typeof createTemplateSchema>) => {
      await apiRequest("POST", "/api/content-assets", {
        assetType: "email_template",
        title: data.title,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/content-assets"] });
      setCreateOpen(false);
      createForm.reset();
      toast({ title: "Template created" });
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/content-assets/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/content-assets"] });
      if (selectedId) setSelectedId(null);
      toast({ title: "Template deleted" });
    },
  });

  const createVariantMutation = useMutation({
    mutationFn: async (data: z.infer<typeof createVariantSchema>) => {
      await apiRequest("POST", "/api/content-variants", {
        contentAssetId: selectedId,
        variantLabel: data.variantLabel,
        subjectLine: data.subjectLine,
        bodySnippet: data.bodySnippet,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/content-variants"] });
      setVariantDialogOpen(false);
      variantForm.reset();
      toast({ title: "Variant created" });
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-20 w-full" />
      </div>
    );
  }

  if (selectedTemplate) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSelectedId(null)}
            data-testid="button-back-templates"
          >
            <ChevronLeft className="w-4 h-4 mr-1" />
            Back
          </Button>
          <h2 className="text-lg font-semibold" data-testid="text-template-title">
            {selectedTemplate.title}
          </h2>
          <Badge variant="secondary" data-testid="badge-template-version">
            v{selectedTemplate.version}
          </Badge>
        </div>

        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h3 className="font-medium flex items-center gap-1">
            <Layers className="w-4 h-4" />
            Variants ({selectedVariants.length})
          </h3>
          <Button
            size="sm"
            onClick={() => setVariantDialogOpen(true)}
            data-testid="button-add-variant"
          >
            <Plus className="w-4 h-4 mr-1" />
            Add Variant
          </Button>
        </div>

        {selectedVariants.length === 0 ? (
          <Card>
            <CardContent className="p-6 text-muted-foreground">
              No variants configured. Initialize one to begin.
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {selectedVariants.map((variant) => (
              <Card key={variant.id} data-testid={`card-variant-${variant.id}`}>
                <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <CardTitle className="text-sm font-medium">
                      {variant.variantLabel || "Untitled Variant"}
                    </CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div>
                    <span className="text-xs text-muted-foreground">Subject: </span>
                    <span className="text-sm" data-testid={`text-variant-subject-${variant.id}`}>
                      {variant.subjectLine}
                    </span>
                  </div>
                  <div className="rounded-md bg-muted p-3">
                    <p className="text-sm whitespace-pre-wrap" data-testid={`text-variant-body-${variant.id}`}>
                      {variant.bodySnippet}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap text-xs text-muted-foreground">
                    <span>Merge fields:</span>
                    <Badge variant="outline" className="text-xs">{"{{contact.firstName}}"}</Badge>
                    <Badge variant="outline" className="text-xs">{"{{company.name}}"}</Badge>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        <Dialog open={variantDialogOpen} onOpenChange={setVariantDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Variant</DialogTitle>
            </DialogHeader>
            <Form {...variantForm}>
              <form
                onSubmit={variantForm.handleSubmit((data) => createVariantMutation.mutate(data))}
                className="space-y-4"
              >
                <FormField
                  control={variantForm.control}
                  name="variantLabel"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Label</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="e.g. Version A" data-testid="input-variant-label" />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={variantForm.control}
                  name="subjectLine"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Subject Line</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          placeholder="Hi {{contact.firstName}}, ..."
                          data-testid="input-variant-subject"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={variantForm.control}
                  name="bodySnippet"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Body</FormLabel>
                      <FormControl>
                        <Textarea
                          {...field}
                          placeholder="Dear {{contact.firstName}}, I wanted to reach out about {{company.name}}..."
                          rows={6}
                          data-testid="input-variant-body"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <DialogFooter>
                  <Button type="submit" disabled={createVariantMutation.isPending} data-testid="button-submit-variant">
                    {createVariantMutation.isPending ? "Creating..." : "Create Variant"}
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
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h2 className="text-lg font-semibold">Email Templates</h2>
        <Button onClick={() => setCreateOpen(true)} data-testid="button-create-template">
          <Plus className="w-4 h-4 mr-1" />
          New Template
        </Button>
      </div>

      {templates.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-muted-foreground">
            No email templates configured. Initialize one to begin.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {templates.map((template) => (
            <Card
              key={template.id}
              className="cursor-pointer"
              onClick={() => setSelectedId(template.id)}
              data-testid={`card-template-${template.id}`}
            >
              <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0 pb-2">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-muted-foreground" />
                  <CardTitle className="text-sm font-medium" data-testid={`text-template-title-${template.id}`}>
                    {template.title}
                  </CardTitle>
                </div>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteMutation.mutate(template.id);
                  }}
                  data-testid={`button-delete-template-${template.id}`}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2 flex-wrap text-xs text-muted-foreground">
                  <Badge variant="secondary" className="text-xs">v{template.version}</Badge>
                  <span>
                    Created {new Date(template.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <div className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
                  <Eye className="w-3 h-3" />
                  Click to view variants
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Email Template</DialogTitle>
          </DialogHeader>
          <Form {...createForm}>
            <form
              onSubmit={createForm.handleSubmit((data) => createMutation.mutate(data))}
              className="space-y-4"
            >
              <FormField
                control={createForm.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Title</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Template name" data-testid="input-template-title" />
                    </FormControl>
                  </FormItem>
                )}
              />
              <DialogFooter>
                <Button type="submit" disabled={createMutation.isPending} data-testid="button-submit-template">
                  {createMutation.isPending ? "Creating..." : "Create Template"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function SnippetsList() {
  const { toast } = useToast();
  const [createOpen, setCreateOpen] = useState(false);

  const { data: assets = [], isLoading } = useQuery<ContentAsset[]>({
    queryKey: ["/api/content-assets"],
  });

  const snippets = assets.filter((a) => a.assetType === "snippet");

  const createForm = useForm<z.infer<typeof createSnippetSchema>>({
    resolver: zodResolver(createSnippetSchema),
    defaultValues: { title: "", contentUrl: "" },
  });

  const createMutation = useMutation({
    mutationFn: async (data: z.infer<typeof createSnippetSchema>) => {
      await apiRequest("POST", "/api/content-assets", {
        assetType: "snippet",
        title: data.title,
        contentUrl: data.contentUrl,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/content-assets"] });
      setCreateOpen(false);
      createForm.reset();
      toast({ title: "Snippet created" });
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/content-assets/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/content-assets"] });
      toast({ title: "Snippet deleted" });
    },
  });

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast({ title: "Copied to clipboard" });
    } catch {
      toast({ title: "Failed to copy", variant: "destructive" });
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-20 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h2 className="text-lg font-semibold">Snippets</h2>
        <Button onClick={() => setCreateOpen(true)} data-testid="button-create-snippet">
          <Plus className="w-4 h-4 mr-1" />
          New Snippet
        </Button>
      </div>

      {snippets.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-muted-foreground">
            No snippets configured. Initialize one to begin.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {snippets.map((snippet) => (
            <Card key={snippet.id} data-testid={`card-snippet-${snippet.id}`}>
              <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-muted-foreground" />
                  <CardTitle className="text-sm font-medium" data-testid={`text-snippet-title-${snippet.id}`}>
                    {snippet.title}
                  </CardTitle>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => handleCopy(snippet.contentUrl || "")}
                    data-testid={`button-copy-snippet-${snippet.id}`}
                  >
                    <Copy className="w-4 h-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => deleteMutation.mutate(snippet.id)}
                    data-testid={`button-delete-snippet-${snippet.id}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="rounded-md bg-muted p-3">
                  <p className="text-sm whitespace-pre-wrap" data-testid={`text-snippet-content-${snippet.id}`}>
                    {snippet.contentUrl}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Snippet</DialogTitle>
          </DialogHeader>
          <Form {...createForm}>
            <form
              onSubmit={createForm.handleSubmit((data) => createMutation.mutate(data))}
              className="space-y-4"
            >
              <FormField
                control={createForm.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Title</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Snippet name" data-testid="input-snippet-title" />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={createForm.control}
                name="contentUrl"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Snippet Text</FormLabel>
                    <FormControl>
                      <Textarea
                        {...field}
                        placeholder="Enter your snippet text..."
                        rows={6}
                        data-testid="input-snippet-text"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
              <DialogFooter>
                <Button type="submit" disabled={createMutation.isPending} data-testid="button-submit-snippet">
                  {createMutation.isPending ? "Creating..." : "Create Snippet"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function TemplatesPage() {
  return (
    <div className="h-full overflow-auto p-4 space-y-4 max-w-6xl mx-auto">
      <h1 className="text-2xl font-bold font-heading" data-testid="text-page-title">
        Templates & Snippets
      </h1>

      <Tabs defaultValue="templates">
        <TabsList data-testid="tabs-templates-snippets">
          <TabsTrigger value="templates" data-testid="tab-templates">
            Templates
          </TabsTrigger>
          <TabsTrigger value="snippets" data-testid="tab-snippets">
            Snippets
          </TabsTrigger>
        </TabsList>

        <TabsContent value="templates" className="mt-4">
          <TemplatesList />
        </TabsContent>

        <TabsContent value="snippets" className="mt-4">
          <SnippetsList />
        </TabsContent>
      </Tabs>
    </div>
  );
}
