import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import type { Quote, QuoteLineItem, Deal, Contact } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FileText, Plus, Trash2, ChevronDown, ChevronRight, ArrowLeft } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

const QUOTE_STATUSES = ["draft", "sent", "viewed", "signed", "expired"] as const;

const quoteFormSchema = z.object({
  title: z.string().min(1, "Title is required"),
  dealId: z.coerce.number().optional().nullable(),
  contactId: z.coerce.number().optional().nullable(),
  currency: z.string().default("USD"),
});

const lineItemFormSchema = z.object({
  productName: z.string().min(1, "Product name is required"),
  quantity: z.coerce.number().min(1, "Quantity must be at least 1"),
  unitPrice: z.coerce.number().min(0, "Unit price must be >= 0"),
  discountPct: z.coerce.number().min(0).max(100).default(0),
});

type QuoteFormValues = z.infer<typeof quoteFormSchema>;
type LineItemFormValues = z.infer<typeof lineItemFormSchema>;

function statusBadgeVariant(status: string): string {
  const map: Record<string, string> = {
    draft: "bg-muted text-muted-foreground",
    sent: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
    viewed: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
    signed: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
    expired: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
  };
  return map[status] || "";
}

function formatCurrency(amount: number | null, currency: string | null) {
  if (amount == null) return "$0.00";
  return new Intl.NumberFormat("en-US", { style: "currency", currency: currency || "USD" }).format(amount);
}

export default function QuotesPage() {
  const { toast } = useToast();
  const [selectedQuoteId, setSelectedQuoteId] = useState<number | null>(null);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [lineItemDialogOpen, setLineItemDialogOpen] = useState(false);

  const { data: quotes, isLoading: quotesLoading } = useQuery<Quote[]>({
    queryKey: ["/api/quotes"],
  });

  const { data: deals } = useQuery<Deal[]>({
    queryKey: ["/api/deals"],
  });

  const { data: contacts } = useQuery<Contact[]>({
    queryKey: ["/api/contacts"],
  });

  const selectedQuote = quotes?.find((q) => q.id === selectedQuoteId);

  const { data: lineItems, isLoading: lineItemsLoading } = useQuery<QuoteLineItem[]>({
    queryKey: ["/api/quotes", selectedQuoteId, "line-items"],
    enabled: !!selectedQuoteId,
  });

  const createForm = useForm<QuoteFormValues>({
    resolver: zodResolver(quoteFormSchema),
    defaultValues: {
      title: "",
      dealId: null,
      contactId: null,
      currency: "USD",
    },
  });

  const lineItemForm = useForm<LineItemFormValues>({
    resolver: zodResolver(lineItemFormSchema),
    defaultValues: {
      productName: "",
      quantity: 1,
      unitPrice: 0,
      discountPct: 0,
    },
  });

  const createQuoteMutation = useMutation({
    mutationFn: async (values: QuoteFormValues) => {
      await apiRequest("POST", "/api/quotes", {
        ...values,
        status: "draft",
        dealId: values.dealId || null,
        contactId: values.contactId || null,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/quotes"] });
      setCreateDialogOpen(false);
      createForm.reset();
      toast({ title: "Quote created" });
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: number; status: string }) => {
      await apiRequest("PATCH", `/api/quotes/${id}`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/quotes"] });
      toast({ title: "Quote status updated" });
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  const addLineItemMutation = useMutation({
    mutationFn: async (values: LineItemFormValues) => {
      if (!selectedQuoteId) return;
      const lineTotal = values.quantity * values.unitPrice * (1 - values.discountPct / 100);
      await apiRequest("POST", `/api/quotes/${selectedQuoteId}/line-items`, {
        ...values,
        quoteId: selectedQuoteId,
        lineTotal,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/quotes", selectedQuoteId, "line-items"] });
      queryClient.invalidateQueries({ queryKey: ["/api/quotes"] });
      setLineItemDialogOpen(false);
      lineItemForm.reset();
      toast({ title: "Line item added" });
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  const deleteLineItemMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/quote-line-items/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/quotes", selectedQuoteId, "line-items"] });
      queryClient.invalidateQueries({ queryKey: ["/api/quotes"] });
      toast({ title: "Line item removed" });
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  const computedTotal = (lineItems || []).reduce((sum, li) => sum + (li.lineTotal || 0), 0);

  if (selectedQuote) {
    const dealName = deals?.find((d) => d.id === selectedQuote.dealId)?.title;
    const contactName = contacts?.find((c) => c.id === selectedQuote.contactId)?.name;

    return (
      <div className="h-full overflow-auto p-6 space-y-6">
        <div className="flex items-center gap-3 flex-wrap">
          <Button variant="ghost" size="icon" onClick={() => setSelectedQuoteId(null)} data-testid="button-back-quotes">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <h1 className="text-2xl font-bold font-heading" data-testid="text-quote-title">{selectedQuote.title}</h1>
          <Badge className={statusBadgeVariant(selectedQuote.status)} data-testid="badge-quote-status">
            {selectedQuote.status}
          </Badge>
        </div>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4 flex-wrap">
            <CardTitle className="text-base">Quote Details</CardTitle>
            <div className="flex items-center gap-2 flex-wrap">
              {QUOTE_STATUSES.map((s) => (
                <Button
                  key={s}
                  size="sm"
                  variant={selectedQuote.status === s ? "default" : "outline"}
                  onClick={() => updateStatusMutation.mutate({ id: selectedQuote.id, status: s })}
                  disabled={updateStatusMutation.isPending}
                  data-testid={`button-status-${s}`}
                >
                  {s}
                </Button>
              ))}
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {selectedQuote.quoteNumber && (
              <div className="text-sm"><span className="text-muted-foreground">Quote #:</span> {selectedQuote.quoteNumber}</div>
            )}
            <div className="text-sm"><span className="text-muted-foreground">Currency:</span> {selectedQuote.currency}</div>
            {dealName && <div className="text-sm"><span className="text-muted-foreground">Deal:</span> {dealName}</div>}
            {contactName && <div className="text-sm"><span className="text-muted-foreground">Contact:</span> {contactName}</div>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4 flex-wrap">
            <CardTitle className="text-base">Line Items</CardTitle>
            <Button size="sm" onClick={() => setLineItemDialogOpen(true)} data-testid="button-add-line-item">
              <Plus className="h-4 w-4 mr-1" />
              Add Line Item
            </Button>
          </CardHeader>
          <CardContent>
            {lineItemsLoading ? (
              <Skeleton className="h-16 w-full" />
            ) : (lineItems || []).length === 0 ? (
              <p className="text-sm text-muted-foreground">No line items yet.</p>
            ) : (
              <div className="space-y-2">
                <div className="grid grid-cols-6 gap-2 text-sm font-medium text-muted-foreground px-3">
                  <span className="col-span-2">Product</span>
                  <span>Qty</span>
                  <span>Unit Price</span>
                  <span>Discount</span>
                  <span>Total</span>
                </div>
                {(lineItems || []).map((li) => (
                  <div
                    key={li.id}
                    className="grid grid-cols-6 gap-2 items-center p-3 rounded-md border text-sm"
                    data-testid={`row-line-item-${li.id}`}
                  >
                    <span className="col-span-2 font-medium">{li.productName}</span>
                    <span>{li.quantity}</span>
                    <span>{formatCurrency(li.unitPrice, selectedQuote.currency)}</span>
                    <span>{li.discountPct ?? 0}%</span>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium">{formatCurrency(li.lineTotal, selectedQuote.currency)}</span>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => deleteLineItemMutation.mutate(li.id)}
                        data-testid={`button-delete-line-item-${li.id}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
                <div className="flex items-center justify-end gap-4 pt-4 border-t">
                  <span className="text-sm font-medium text-muted-foreground">Total Amount:</span>
                  <span className="text-lg font-semibold" data-testid="text-quote-total">
                    {formatCurrency(computedTotal, selectedQuote.currency)}
                  </span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Dialog open={lineItemDialogOpen} onOpenChange={setLineItemDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Line Item</DialogTitle>
            </DialogHeader>
            <Form {...lineItemForm}>
              <form onSubmit={lineItemForm.handleSubmit((v) => addLineItemMutation.mutate(v))} className="space-y-4">
                <FormField
                  control={lineItemForm.control}
                  name="productName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Product Name</FormLabel>
                      <FormControl>
                        <Input {...field} data-testid="input-line-item-product" />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={lineItemForm.control}
                  name="quantity"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Quantity</FormLabel>
                      <FormControl>
                        <Input type="number" {...field} data-testid="input-line-item-quantity" />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={lineItemForm.control}
                  name="unitPrice"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Unit Price</FormLabel>
                      <FormControl>
                        <Input type="number" step="0.01" {...field} data-testid="input-line-item-unit-price" />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={lineItemForm.control}
                  name="discountPct"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Discount %</FormLabel>
                      <FormControl>
                        <Input type="number" step="0.1" {...field} data-testid="input-line-item-discount" />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <Button type="submit" className="w-full" disabled={addLineItemMutation.isPending} data-testid="button-submit-line-item">
                  {addLineItemMutation.isPending ? "Adding..." : "Add Line Item"}
                </Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  if (quotesLoading) {
    return (
      <div className="h-full overflow-auto p-6 space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }

  return (
    <div className="h-full overflow-auto p-6 space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <FileText className="h-6 w-6 text-muted-foreground" />
          <h1 className="text-2xl font-bold font-heading" data-testid="text-quotes-title">Quotes</h1>
        </div>
        <Button onClick={() => setCreateDialogOpen(true)} data-testid="button-create-quote">
          <Plus className="h-4 w-4 mr-1" />
          Create Quote
        </Button>
      </div>

      {(quotes || []).length === 0 ? (
        <Card>
          <CardContent className="p-6 text-muted-foreground">
            No quotes yet. Create your first quote.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {(quotes || []).map((quote) => {
            const dealName = deals?.find((d) => d.id === quote.dealId)?.title;
            const contactName = contacts?.find((c) => c.id === quote.contactId)?.name;

            return (
              <Card
                key={quote.id}
                className="cursor-pointer"
                onClick={() => setSelectedQuoteId(quote.id)}
                data-testid={`card-quote-${quote.id}`}
              >
                <CardHeader className="flex flex-row items-center justify-between gap-4 flex-wrap">
                  <div className="flex items-center gap-3 flex-wrap">
                    <FileText className="h-4 w-4 text-muted-foreground" />
                    <CardTitle className="text-base">{quote.title}</CardTitle>
                    <Badge className={statusBadgeVariant(quote.status)} data-testid={`badge-quote-status-${quote.id}`}>
                      {quote.status}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-3 flex-wrap">
                    <span className="text-sm font-medium" data-testid={`text-quote-amount-${quote.id}`}>
                      {formatCurrency(quote.totalAmount, quote.currency)}
                    </span>
                    {quote.quoteNumber && (
                      <span className="text-sm text-muted-foreground">#{quote.quoteNumber}</span>
                    )}
                  </div>
                </CardHeader>
                {(dealName || contactName) && (
                  <CardContent className="pt-0">
                    <div className="flex items-center gap-4 text-sm text-muted-foreground flex-wrap">
                      {dealName && <span>Deal: {dealName}</span>}
                      {contactName && <span>Contact: {contactName}</span>}
                    </div>
                  </CardContent>
                )}
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Quote</DialogTitle>
          </DialogHeader>
          <Form {...createForm}>
            <form onSubmit={createForm.handleSubmit((v) => createQuoteMutation.mutate(v))} className="space-y-4">
              <FormField
                control={createForm.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Title</FormLabel>
                    <FormControl>
                      <Input {...field} data-testid="input-quote-title" />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={createForm.control}
                name="dealId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Deal (optional)</FormLabel>
                    <Select
                      value={field.value ? String(field.value) : "none"}
                      onValueChange={(v) => field.onChange(v === "none" ? null : Number(v))}
                    >
                      <FormControl>
                        <SelectTrigger data-testid="select-quote-deal">
                          <SelectValue placeholder="Select a deal" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="none">None</SelectItem>
                        {(deals || []).map((d) => (
                          <SelectItem key={d.id} value={String(d.id)}>{d.title}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />
              <FormField
                control={createForm.control}
                name="contactId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Contact (optional)</FormLabel>
                    <Select
                      value={field.value ? String(field.value) : "none"}
                      onValueChange={(v) => field.onChange(v === "none" ? null : Number(v))}
                    >
                      <FormControl>
                        <SelectTrigger data-testid="select-quote-contact">
                          <SelectValue placeholder="Select a contact" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="none">None</SelectItem>
                        {(contacts || []).map((c) => (
                          <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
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
                        <SelectTrigger data-testid="select-quote-currency">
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
              <Button type="submit" className="w-full" disabled={createQuoteMutation.isPending} data-testid="button-submit-quote">
                {createQuoteMutation.isPending ? "Creating..." : "Create Quote"}
              </Button>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
