import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import type { SysProduct, PricingModel } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Package, DollarSign, Plus, Pencil, Trash2, ChevronDown, ChevronRight } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

const pricingFormSchema = z.object({
  productId: z.number(),
  modelName: z.string().min(1, "Model name is required"),
  pricingType: z.string().min(1, "Pricing type is required"),
  basePrice: z.coerce.number().min(0, "Base price must be >= 0"),
  currency: z.string().default("USD"),
  billingCadence: z.string().optional(),
});

type PricingFormValues = z.infer<typeof pricingFormSchema>;

export default function ProductsPage() {
  const { toast } = useToast();
  const [expandedProductId, setExpandedProductId] = useState<number | null>(null);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editingModel, setEditingModel] = useState<PricingModel | null>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null);

  const { data: products, isLoading: productsLoading } = useQuery<SysProduct[]>({
    queryKey: ["/api/sys/products"],
  });

  const { data: pricingModels, isLoading: pricingLoading } = useQuery<PricingModel[]>({
    queryKey: ["/api/pricing-models"],
  });

  const createForm = useForm<PricingFormValues>({
    resolver: zodResolver(pricingFormSchema),
    defaultValues: {
      productId: 0,
      modelName: "",
      pricingType: "subscription",
      basePrice: 0,
      currency: "USD",
      billingCadence: "monthly",
    },
  });

  const editForm = useForm<PricingFormValues>({
    resolver: zodResolver(pricingFormSchema),
    defaultValues: {
      productId: 0,
      modelName: "",
      pricingType: "subscription",
      basePrice: 0,
      currency: "USD",
      billingCadence: "monthly",
    },
  });

  const createMutation = useMutation({
    mutationFn: async (values: PricingFormValues) => {
      await apiRequest("POST", "/api/pricing-models", values);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pricing-models"] });
      setCreateDialogOpen(false);
      createForm.reset();
      toast({ title: "Pricing model created" });
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  const editMutation = useMutation({
    mutationFn: async ({ id, values }: { id: number; values: Partial<PricingFormValues> }) => {
      await apiRequest("PATCH", `/api/pricing-models/${id}`, values);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pricing-models"] });
      setEditDialogOpen(false);
      setEditingModel(null);
      toast({ title: "Pricing model updated" });
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/pricing-models/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pricing-models"] });
      toast({ title: "Pricing model deleted" });
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  function getModelsForProduct(productId: number): PricingModel[] {
    return (pricingModels || []).filter((m) => m.productId === productId);
  }

  function openCreateDialog(productId: number) {
    setSelectedProductId(productId);
    createForm.reset({
      productId,
      modelName: "",
      pricingType: "subscription",
      basePrice: 0,
      currency: "USD",
      billingCadence: "monthly",
    });
    setCreateDialogOpen(true);
  }

  function openEditDialog(model: PricingModel) {
    setEditingModel(model);
    editForm.reset({
      productId: model.productId ?? 0,
      modelName: model.modelName,
      pricingType: model.pricingType,
      basePrice: model.basePrice ?? 0,
      currency: model.currency ?? "USD",
      billingCadence: model.billingCadence ?? "monthly",
    });
    setEditDialogOpen(true);
  }

  function formatPrice(price: number | null, currency: string | null) {
    if (price == null) return "-";
    return new Intl.NumberFormat("en-US", { style: "currency", currency: currency || "USD" }).format(price);
  }

  const pricingTypeBadge = (type: string) => {
    const colors: Record<string, string> = {
      subscription: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
      one_time: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
      usage_based: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
    };
    return colors[type] || "";
  };

  if (productsLoading) {
    return (
      <div className="h-full overflow-auto p-6 space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  return (
    <div className="h-full overflow-auto p-6 space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <Package className="h-6 w-6 text-muted-foreground" />
          <h1 className="text-2xl font-bold font-heading" data-testid="text-products-title">Products & Pricing</h1>
        </div>
      </div>

      <div className="space-y-3">
        {(products || []).length === 0 && (
          <Card>
            <CardContent className="p-6 text-muted-foreground">
              No products detected.
            </CardContent>
          </Card>
        )}
        {(products || []).map((product) => {
          const isExpanded = expandedProductId === product.id;
          const models = getModelsForProduct(product.id);

          return (
            <Card key={product.id} data-testid={`card-product-${product.id}`}>
              <CardHeader
                className="flex flex-row items-center justify-between gap-4 cursor-pointer"
                onClick={() => setExpandedProductId(isExpanded ? null : product.id)}
                data-testid={`button-expand-product-${product.id}`}
              >
                <div className="flex items-center gap-3 flex-wrap">
                  {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                  <CardTitle className="text-base">{product.productName}</CardTitle>
                  <Badge variant={product.isActive ? "default" : "secondary"} data-testid={`badge-product-status-${product.id}`}>
                    {product.isActive ? "Active" : "Inactive"}
                  </Badge>
                  {product.brandId && (
                    <span className="text-sm text-muted-foreground">Brand #{product.brandId}</span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" data-testid={`badge-models-count-${product.id}`}>
                    {models.length} pricing model{models.length !== 1 ? "s" : ""}
                  </Badge>
                </div>
              </CardHeader>

              {isExpanded && (
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between gap-4 flex-wrap">
                    <h2 className="text-sm font-medium text-muted-foreground">Pricing Models</h2>
                    <Button
                      size="sm"
                      onClick={(e) => { e.stopPropagation(); openCreateDialog(product.id); }}
                      data-testid={`button-add-pricing-${product.id}`}
                    >
                      <Plus className="h-4 w-4 mr-1" />
                      Add Pricing Model
                    </Button>
                  </div>

                  {pricingLoading ? (
                    <Skeleton className="h-16 w-full" />
                  ) : models.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No pricing models configured.</p>
                  ) : (
                    <div className="space-y-2">
                      {models.map((model) => (
                        <div
                          key={model.id}
                          className="flex items-center justify-between gap-4 p-3 rounded-md border flex-wrap"
                          data-testid={`card-pricing-model-${model.id}`}
                        >
                          <div className="flex items-center gap-3 flex-wrap">
                            <DollarSign className="h-4 w-4 text-muted-foreground" />
                            <span className="font-medium text-sm">{model.modelName}</span>
                            <Badge className={pricingTypeBadge(model.pricingType)} data-testid={`badge-pricing-type-${model.id}`}>
                              {model.pricingType.replace(/_/g, " ")}
                            </Badge>
                            <span className="text-sm text-muted-foreground">
                              {formatPrice(model.basePrice, model.currency)}
                            </span>
                            {model.billingCadence && (
                              <span className="text-sm text-muted-foreground">/ {model.billingCadence}</span>
                            )}
                          </div>
                          <div className="flex items-center gap-1">
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => openEditDialog(model)}
                              data-testid={`button-edit-pricing-${model.id}`}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => deleteMutation.mutate(model.id)}
                              data-testid={`button-delete-pricing-${model.id}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              )}
            </Card>
          );
        })}
      </div>

      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Pricing Model</DialogTitle>
          </DialogHeader>
          <Form {...createForm}>
            <form onSubmit={createForm.handleSubmit((v) => createMutation.mutate(v))} className="space-y-4">
              <FormField
                control={createForm.control}
                name="modelName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Model Name</FormLabel>
                    <FormControl>
                      <Input {...field} data-testid="input-pricing-model-name" />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={createForm.control}
                name="pricingType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Pricing Type</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger data-testid="select-pricing-type">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="subscription">Subscription</SelectItem>
                        <SelectItem value="one_time">One Time</SelectItem>
                        <SelectItem value="usage_based">Usage Based</SelectItem>
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />
              <FormField
                control={createForm.control}
                name="basePrice"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Base Price</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.01" {...field} data-testid="input-pricing-base-price" />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={createForm.control}
                name="currency"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Currency</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger data-testid="select-pricing-currency">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="USD">USD</SelectItem>
                        <SelectItem value="EUR">EUR</SelectItem>
                        <SelectItem value="GBP">GBP</SelectItem>
                        <SelectItem value="INR">INR</SelectItem>
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />
              <FormField
                control={createForm.control}
                name="billingCadence"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Billing Cadence</FormLabel>
                    <Select value={field.value || ""} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger data-testid="select-pricing-cadence">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="monthly">Monthly</SelectItem>
                        <SelectItem value="quarterly">Quarterly</SelectItem>
                        <SelectItem value="annual">Annual</SelectItem>
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />
              <Button type="submit" className="w-full" disabled={createMutation.isPending} data-testid="button-submit-pricing">
                {createMutation.isPending ? "Creating..." : "Create Pricing Model"}
              </Button>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Pricing Model</DialogTitle>
          </DialogHeader>
          <Form {...editForm}>
            <form
              onSubmit={editForm.handleSubmit((v) =>
                editingModel && editMutation.mutate({ id: editingModel.id, values: v })
              )}
              className="space-y-4"
            >
              <FormField
                control={editForm.control}
                name="modelName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Model Name</FormLabel>
                    <FormControl>
                      <Input {...field} data-testid="input-edit-pricing-model-name" />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={editForm.control}
                name="pricingType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Pricing Type</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger data-testid="select-edit-pricing-type">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="subscription">Subscription</SelectItem>
                        <SelectItem value="one_time">One Time</SelectItem>
                        <SelectItem value="usage_based">Usage Based</SelectItem>
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />
              <FormField
                control={editForm.control}
                name="basePrice"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Base Price</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.01" {...field} data-testid="input-edit-pricing-base-price" />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={editForm.control}
                name="currency"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Currency</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger data-testid="select-edit-pricing-currency">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="USD">USD</SelectItem>
                        <SelectItem value="EUR">EUR</SelectItem>
                        <SelectItem value="GBP">GBP</SelectItem>
                        <SelectItem value="INR">INR</SelectItem>
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />
              <FormField
                control={editForm.control}
                name="billingCadence"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Billing Cadence</FormLabel>
                    <Select value={field.value || ""} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger data-testid="select-edit-pricing-cadence">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="monthly">Monthly</SelectItem>
                        <SelectItem value="quarterly">Quarterly</SelectItem>
                        <SelectItem value="annual">Annual</SelectItem>
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />
              <Button type="submit" className="w-full" disabled={editMutation.isPending} data-testid="button-submit-edit-pricing">
                {editMutation.isPending ? "Saving..." : "Save Changes"}
              </Button>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
