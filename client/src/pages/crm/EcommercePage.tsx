import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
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
  Trash2,
  Edit,
  Store,
  Package,
  ShoppingCart,
  AlertTriangle,
  Mail,
  RefreshCw,
} from "lucide-react";

const PLATFORMS = ["shopify", "woocommerce", "custom"] as const;
const ORDER_STATUSES = ["pending", "processing", "shipped", "delivered", "cancelled", "refunded"] as const;

function StoresTab() {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editItem, setEditItem] = useState<any>(null);
  const [storeName, setStoreName] = useState("");
  const [platform, setPlatform] = useState("custom");
  const [storeUrl, setStoreUrl] = useState("");

  const { data: stores = [], isLoading } = useQuery<any[]>({
    queryKey: ["/api/ecommerce/stores"],
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/ecommerce/stores", { storeName, platform, storeUrl: storeUrl || undefined });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ecommerce/stores"] });
      toast({ title: "Store created" });
      setOpen(false);
      setStoreName("");
      setPlatform("custom");
      setStoreUrl("");
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/ecommerce/stores/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ecommerce/stores"] });
      toast({ title: "Store deleted" });
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const updateMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("PATCH", `/api/ecommerce/stores/${editItem.id}`, { storeName, platform, storeUrl: storeUrl || undefined });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ecommerce/stores"] });
      toast({ title: "Store updated" });
      setEditOpen(false);
      setEditItem(null);
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const openEdit = (s: any) => {
    setEditItem(s);
    setStoreName(s.storeName || "");
    setPlatform(s.platform || "custom");
    setStoreUrl(s.storeUrl || "");
    setEditOpen(true);
  };

  const syncColors: Record<string, string> = {
    active: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
    syncing: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
    error: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <h2 className="text-lg font-semibold" data-testid="text-stores-heading">Stores</h2>
        <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) { setStoreName(""); setPlatform("custom"); setStoreUrl(""); } }}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-store"><Plus className="h-4 w-4 mr-1" />Add Store</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Add Store</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div>
                <Label className="text-sm">Store Name *</Label>
                <Input value={storeName} onChange={(e) => setStoreName(e.target.value)} placeholder="My Store" data-testid="input-store-name" />
              </div>
              <div>
                <Label className="text-sm">Platform</Label>
                <Select value={platform} onValueChange={setPlatform}>
                  <SelectTrigger data-testid="select-store-platform"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {PLATFORMS.map((p) => <SelectItem key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-sm">Store URL</Label>
                <Input value={storeUrl} onChange={(e) => setStoreUrl(e.target.value)} placeholder="https://mystore.com" data-testid="input-store-url" />
              </div>
              <Button className="w-full" onClick={() => createMutation.mutate()} disabled={createMutation.isPending || !storeName} data-testid="button-submit-store">
                {createMutation.isPending ? "Creating..." : "Create Store"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Dialog open={editOpen} onOpenChange={(v) => { setEditOpen(v); if (!v) setEditItem(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit Store</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label className="text-sm">Store Name *</Label>
              <Input value={storeName} onChange={(e) => setStoreName(e.target.value)} data-testid="input-edit-store-name" />
            </div>
            <div>
              <Label className="text-sm">Platform</Label>
              <Select value={platform} onValueChange={setPlatform}>
                <SelectTrigger data-testid="select-edit-store-platform"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {PLATFORMS.map((p) => <SelectItem key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-sm">Store URL</Label>
              <Input value={storeUrl} onChange={(e) => setStoreUrl(e.target.value)} data-testid="input-edit-store-url" />
            </div>
            <Button className="w-full" onClick={() => updateMutation.mutate()} disabled={updateMutation.isPending || !storeName} data-testid="button-update-store">
              {updateMutation.isPending ? "Updating..." : "Update Store"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {isLoading ? (
        <div className="text-center py-12 text-muted-foreground">Loading stores...</div>
      ) : stores.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground" data-testid="text-no-stores">No stores found</div>
      ) : (
        <div className="space-y-2">
          {stores.map((s: any) => (
            <Card key={s.id} data-testid={`card-store-${s.id}`}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <Store className="h-4 w-4 text-muted-foreground shrink-0" />
                      <span className="font-medium truncate" data-testid={`text-store-name-${s.id}`}>{s.storeName}</span>
                      <Badge variant="outline" data-testid={`badge-platform-${s.id}`}>{s.platform}</Badge>
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${syncColors[s.syncStatus] || ""}`} data-testid={`badge-sync-${s.id}`}>
                        {s.syncStatus}
                      </span>
                    </div>
                    <div className="text-xs text-muted-foreground flex-wrap">
                      {s.lastSyncAt && <span data-testid={`text-last-sync-${s.id}`}>Last sync: {new Date(s.lastSyncAt).toLocaleString()}</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button variant="ghost" size="icon" onClick={() => openEdit(s)} data-testid={`button-edit-store-${s.id}`}><Edit className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" onClick={() => deleteMutation.mutate(s.id)} disabled={deleteMutation.isPending} data-testid={`button-delete-store-${s.id}`}><Trash2 className="h-4 w-4" /></Button>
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

function ProductsTab() {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [storeId, setStoreId] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [category, setCategory] = useState("");

  const { data: products = [], isLoading } = useQuery<any[]>({
    queryKey: ["/api/ecommerce/products"],
  });

  const { data: stores = [] } = useQuery<any[]>({
    queryKey: ["/api/ecommerce/stores"],
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const body: Record<string, unknown> = { storeId: parseInt(storeId), name };
      if (description) body.description = description;
      if (price) body.price = parseFloat(price);
      if (category) body.category = category;
      await apiRequest("POST", "/api/ecommerce/products", body);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ecommerce/products"] });
      toast({ title: "Product created" });
      setOpen(false);
      setStoreId("");
      setName("");
      setDescription("");
      setPrice("");
      setCategory("");
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/ecommerce/products/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ecommerce/products"] });
      toast({ title: "Product deleted" });
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <h2 className="text-lg font-semibold" data-testid="text-products-heading">Products</h2>
        <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) { setStoreId(""); setName(""); setDescription(""); setPrice(""); setCategory(""); } }}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-product"><Plus className="h-4 w-4 mr-1" />Add Product</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Add Product</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div>
                <Label className="text-sm">Store *</Label>
                <Select value={storeId} onValueChange={setStoreId}>
                  <SelectTrigger data-testid="select-product-store"><SelectValue placeholder="Select store" /></SelectTrigger>
                  <SelectContent>
                    {stores.map((s: any) => <SelectItem key={s.id} value={String(s.id)}>{s.storeName}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-sm">Name *</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Product name" data-testid="input-product-name" />
              </div>
              <div>
                <Label className="text-sm">Description</Label>
                <Textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Product description" data-testid="input-product-description" />
              </div>
              <div className="flex gap-2 flex-wrap">
                <div className="flex-1 min-w-[100px]">
                  <Label className="text-sm">Price</Label>
                  <Input value={price} onChange={(e) => setPrice(e.target.value)} placeholder="0.00" type="number" data-testid="input-product-price" />
                </div>
                <div className="flex-1 min-w-[100px]">
                  <Label className="text-sm">Category</Label>
                  <Input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Category" data-testid="input-product-category" />
                </div>
              </div>
              <Button className="w-full" onClick={() => createMutation.mutate()} disabled={createMutation.isPending || !name || !storeId} data-testid="button-submit-product">
                {createMutation.isPending ? "Creating..." : "Create Product"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-muted-foreground">Loading products...</div>
      ) : products.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground" data-testid="text-no-products">No products found</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {products.map((p: any) => (
            <Card key={p.id} data-testid={`card-product-${p.id}`}>
              <CardContent className="p-4">
                {p.imageUrl && (
                  <div className="w-full h-32 rounded-md overflow-hidden mb-3 bg-muted">
                    <img src={p.imageUrl} alt={p.name} className="w-full h-full object-cover" data-testid={`img-product-${p.id}`} />
                  </div>
                )}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <span className="font-medium truncate block" data-testid={`text-product-name-${p.id}`}>{p.name}</span>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      {p.price != null && (
                        <Badge variant="outline" data-testid={`badge-price-${p.id}`}>
                          ${Number(p.price).toFixed(2)}
                        </Badge>
                      )}
                      {p.category && (
                        <Badge variant="secondary" data-testid={`badge-category-${p.id}`}>{p.category}</Badge>
                      )}
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => deleteMutation.mutate(p.id)} disabled={deleteMutation.isPending} data-testid={`button-delete-product-${p.id}`}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function OrdersTab() {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [storeId, setStoreId] = useState("");
  const [orderId, setOrderId] = useState("");
  const [contactId, setContactId] = useState("");
  const [totalAmount, setTotalAmount] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [orderStatus, setOrderStatus] = useState("pending");
  const [items, setItems] = useState("");

  const { data: orders = [], isLoading } = useQuery<any[]>({
    queryKey: ["/api/ecommerce/orders"],
  });

  const { data: stores = [] } = useQuery<any[]>({
    queryKey: ["/api/ecommerce/stores"],
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const body: Record<string, unknown> = {
        storeId: parseInt(storeId),
        orderStatus,
        currency,
      };
      if (orderId) body.orderId = orderId;
      if (contactId) body.contactId = parseInt(contactId);
      if (totalAmount) body.totalAmount = parseFloat(totalAmount);
      if (items) {
        try { body.items = JSON.parse(items); } catch { body.items = []; }
      }
      await apiRequest("POST", "/api/ecommerce/orders", body);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ecommerce/orders"] });
      toast({ title: "Order created" });
      setOpen(false);
      setStoreId("");
      setOrderId("");
      setContactId("");
      setTotalAmount("");
      setCurrency("USD");
      setOrderStatus("pending");
      setItems("");
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const statusColors: Record<string, string> = {
    pending: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
    processing: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
    shipped: "bg-cyan-100 text-cyan-800 dark:bg-cyan-900 dark:text-cyan-200",
    delivered: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
    cancelled: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
    refunded: "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200",
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <h2 className="text-lg font-semibold" data-testid="text-orders-heading">Orders</h2>
        <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) { setStoreId(""); setOrderId(""); setContactId(""); setTotalAmount(""); setCurrency("USD"); setOrderStatus("pending"); setItems(""); } }}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-order"><Plus className="h-4 w-4 mr-1" />Add Order</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
            <DialogHeader><DialogTitle>Add Order</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div>
                <Label className="text-sm">Store *</Label>
                <Select value={storeId} onValueChange={setStoreId}>
                  <SelectTrigger data-testid="select-order-store"><SelectValue placeholder="Select store" /></SelectTrigger>
                  <SelectContent>
                    {stores.map((s: any) => <SelectItem key={s.id} value={String(s.id)}>{s.storeName}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-sm">Order ID</Label>
                <Input value={orderId} onChange={(e) => setOrderId(e.target.value)} placeholder="ORD-001" data-testid="input-order-id" />
              </div>
              <div>
                <Label className="text-sm">Contact ID</Label>
                <Input value={contactId} onChange={(e) => setContactId(e.target.value)} placeholder="1" type="number" data-testid="input-order-contact" />
              </div>
              <div className="flex gap-2 flex-wrap">
                <div className="flex-1 min-w-[100px]">
                  <Label className="text-sm">Total Amount</Label>
                  <Input value={totalAmount} onChange={(e) => setTotalAmount(e.target.value)} placeholder="0.00" type="number" data-testid="input-order-total" />
                </div>
                <div className="flex-1 min-w-[100px]">
                  <Label className="text-sm">Currency</Label>
                  <Select value={currency} onValueChange={setCurrency}>
                    <SelectTrigger data-testid="select-order-currency"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="USD">USD</SelectItem>
                      <SelectItem value="EUR">EUR</SelectItem>
                      <SelectItem value="GBP">GBP</SelectItem>
                      <SelectItem value="INR">INR</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label className="text-sm">Order Status</Label>
                <Select value={orderStatus} onValueChange={setOrderStatus}>
                  <SelectTrigger data-testid="select-order-status"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {ORDER_STATUSES.map((s) => <SelectItem key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-sm">Items (JSON)</Label>
                <Textarea value={items} onChange={(e) => setItems(e.target.value)} placeholder='[{"productId":1,"name":"Widget","quantity":2,"price":9.99}]' className="font-mono text-xs" data-testid="input-order-items" />
              </div>
              <Button className="w-full" onClick={() => createMutation.mutate()} disabled={createMutation.isPending || !storeId} data-testid="button-submit-order">
                {createMutation.isPending ? "Creating..." : "Create Order"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-muted-foreground">Loading orders...</div>
      ) : orders.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground" data-testid="text-no-orders">No orders found</div>
      ) : (
        <div className="space-y-2">
          {orders.map((o: any) => (
            <Card key={o.id} data-testid={`card-order-${o.id}`}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <ShoppingCart className="h-4 w-4 text-muted-foreground shrink-0" />
                      <span className="font-medium" data-testid={`text-order-id-${o.id}`}>{o.orderId || `#${o.id}`}</span>
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${statusColors[o.orderStatus] || ""}`} data-testid={`badge-order-status-${o.id}`}>
                        {o.orderStatus}
                      </span>
                      {o.totalAmount != null && (
                        <Badge variant="outline" data-testid={`badge-order-total-${o.id}`}>
                          {o.currency || "USD"} {Number(o.totalAmount).toFixed(2)}
                        </Badge>
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground flex-wrap">
                      {o.contactId && <span data-testid={`text-order-contact-${o.id}`}>Contact #{o.contactId}</span>}
                    </div>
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

function AbandonedCartsTab() {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [storeId, setStoreId] = useState("");
  const [contactId, setContactId] = useState("");
  const [cartTotal, setCartTotal] = useState("");
  const [items, setItems] = useState("");

  const { data: carts = [], isLoading } = useQuery<any[]>({
    queryKey: ["/api/ecommerce/abandoned-carts"],
  });

  const { data: stores = [] } = useQuery<any[]>({
    queryKey: ["/api/ecommerce/stores"],
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const body: Record<string, unknown> = { storeId: parseInt(storeId) };
      if (contactId) body.contactId = parseInt(contactId);
      if (cartTotal) body.cartTotal = parseFloat(cartTotal);
      if (items) {
        try { body.items = JSON.parse(items); } catch { body.items = []; }
      }
      await apiRequest("POST", "/api/ecommerce/abandoned-carts", body);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ecommerce/abandoned-carts"] });
      toast({ title: "Abandoned cart created" });
      setOpen(false);
      setStoreId("");
      setContactId("");
      setCartTotal("");
      setItems("");
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const recoveryMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("POST", `/api/ecommerce/abandoned-carts/${id}/send-recovery`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ecommerce/abandoned-carts"] });
      toast({ title: "Recovery email sent" });
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <h2 className="text-lg font-semibold" data-testid="text-carts-heading">Abandoned Carts</h2>
        <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) { setStoreId(""); setContactId(""); setCartTotal(""); setItems(""); } }}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-cart"><Plus className="h-4 w-4 mr-1" />Add Cart</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Add Abandoned Cart</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div>
                <Label className="text-sm">Store *</Label>
                <Select value={storeId} onValueChange={setStoreId}>
                  <SelectTrigger data-testid="select-cart-store"><SelectValue placeholder="Select store" /></SelectTrigger>
                  <SelectContent>
                    {stores.map((s: any) => <SelectItem key={s.id} value={String(s.id)}>{s.storeName}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-sm">Contact ID</Label>
                <Input value={contactId} onChange={(e) => setContactId(e.target.value)} placeholder="1" type="number" data-testid="input-cart-contact" />
              </div>
              <div>
                <Label className="text-sm">Cart Total</Label>
                <Input value={cartTotal} onChange={(e) => setCartTotal(e.target.value)} placeholder="0.00" type="number" data-testid="input-cart-total" />
              </div>
              <div>
                <Label className="text-sm">Items (JSON)</Label>
                <Textarea value={items} onChange={(e) => setItems(e.target.value)} placeholder='[{"productId":1,"name":"Widget","quantity":1,"price":9.99}]' className="font-mono text-xs" data-testid="input-cart-items" />
              </div>
              <Button className="w-full" onClick={() => createMutation.mutate()} disabled={createMutation.isPending || !storeId} data-testid="button-submit-cart">
                {createMutation.isPending ? "Creating..." : "Create Cart"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-muted-foreground">Loading abandoned carts...</div>
      ) : carts.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground" data-testid="text-no-carts">No abandoned carts found</div>
      ) : (
        <div className="space-y-2">
          {carts.map((c: any) => (
            <Card key={c.id} data-testid={`card-cart-${c.id}`}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <AlertTriangle className="h-4 w-4 text-muted-foreground shrink-0" />
                      <span className="font-medium" data-testid={`text-cart-total-${c.id}`}>
                        ${c.cartTotal != null ? Number(c.cartTotal).toFixed(2) : "0.00"}
                      </span>
                      {c.recoveryEmailSent ? (
                        <Badge variant="default" data-testid={`badge-recovery-${c.id}`}>Recovery Sent</Badge>
                      ) : (
                        <Badge variant="secondary" data-testid={`badge-recovery-${c.id}`}>Not Recovered</Badge>
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground flex items-center gap-3 flex-wrap">
                      {c.contactId && <span data-testid={`text-cart-contact-${c.id}`}>Contact #{c.contactId}</span>}
                      {c.abandonedAt && <span data-testid={`text-cart-abandoned-${c.id}`}>Abandoned: {new Date(c.abandonedAt).toLocaleString()}</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {!c.recoveryEmailSent && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => recoveryMutation.mutate(c.id)}
                        disabled={recoveryMutation.isPending}
                        data-testid={`button-send-recovery-${c.id}`}
                      >
                        <Mail className="h-4 w-4" />
                      </Button>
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

export default function EcommercePage() {
  const [tab, setTab] = useState("stores");

  return (
    <div className="p-6 space-y-6 overflow-y-auto h-full">
      <div>
        <h1 className="text-2xl font-bold" data-testid="text-ecommerce-title">E-commerce</h1>
        <p className="text-muted-foreground text-sm">Manage stores, products, orders, and abandoned carts</p>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="stores" data-testid="tab-stores">
            <Store className="h-4 w-4 mr-1" />Stores
          </TabsTrigger>
          <TabsTrigger value="products" data-testid="tab-products">
            <Package className="h-4 w-4 mr-1" />Products
          </TabsTrigger>
          <TabsTrigger value="orders" data-testid="tab-orders">
            <ShoppingCart className="h-4 w-4 mr-1" />Orders
          </TabsTrigger>
          <TabsTrigger value="abandoned-carts" data-testid="tab-abandoned-carts">
            <AlertTriangle className="h-4 w-4 mr-1" />Abandoned Carts
          </TabsTrigger>
        </TabsList>
        <TabsContent value="stores"><StoresTab /></TabsContent>
        <TabsContent value="products"><ProductsTab /></TabsContent>
        <TabsContent value="orders"><OrdersTab /></TabsContent>
        <TabsContent value="abandoned-carts"><AbandonedCartsTab /></TabsContent>
      </Tabs>
    </div>
  );
}
