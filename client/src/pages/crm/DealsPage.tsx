import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { Deal, Company, Contact } from "@shared/schema";
import { DEAL_STAGES, BRANDS } from "@shared/schema";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Handshake, Plus, DollarSign, Building2, Search } from "lucide-react";

const STAGE_COLORS: Record<string, string> = {
  discovery: "bg-blue-500/15 text-blue-700 dark:text-blue-300",
  proposal_requested: "bg-yellow-500/15 text-yellow-700 dark:text-yellow-300",
  proposal_shared: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  revision: "bg-orange-500/15 text-orange-700 dark:text-orange-300",
  it_due_diligence: "bg-purple-500/15 text-purple-700 dark:text-purple-300",
  negotiation: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300",
  won: "bg-green-500/15 text-green-700 dark:text-green-300",
  lost: "bg-red-500/15 text-red-700 dark:text-red-300",
  cold: "bg-slate-500/15 text-slate-700 dark:text-slate-300",
};

function CreateDealDialog({ onCreated }: { onCreated: () => void }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [stage, setStage] = useState("discovery");
  const [value, setValue] = useState("");
  const [brand, setBrand] = useState("");
  const [companyId, setCompanyId] = useState("");
  const [probability, setProbability] = useState("");

  const { data: companies = [] } = useQuery<Company[]>({
    queryKey: ["/api/companies"],
  });

  const mutation = useMutation({
    mutationFn: async () => {
      const body: Record<string, unknown> = { title, stage };
      if (value) body.value = value;
      if (brand) body.brand = brand;
      if (companyId) body.companyId = parseInt(companyId);
      if (probability) body.probability = parseInt(probability);
      await apiRequest("POST", "/api/deals", body);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/deals"] });
      toast({ title: "Deal created" });
      setOpen(false);
      setTitle("");
      setStage("discovery");
      setValue("");
      setBrand("");
      setCompanyId("");
      setProbability("");
      onCreated();
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button data-testid="button-create-deal">
          <Plus className="h-4 w-4 mr-1" />
          Add Deal
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Deal</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <Input
            placeholder="Deal title *"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            data-testid="input-deal-title"
          />
          <div className="flex gap-2">
            <Select value={stage} onValueChange={setStage}>
              <SelectTrigger data-testid="select-deal-stage">
                <SelectValue placeholder="Stage" />
              </SelectTrigger>
              <SelectContent>
                {DEAL_STAGES.map((s) => (
                  <SelectItem key={s} value={s}>{s.replace(/_/g, " ")}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={brand} onValueChange={setBrand}>
              <SelectTrigger data-testid="select-deal-brand">
                <SelectValue placeholder="Brand" />
              </SelectTrigger>
              <SelectContent>
                {BRANDS.map((b) => (
                  <SelectItem key={b} value={b}>{b}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex gap-2">
            <Input
              placeholder="Value"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              data-testid="input-deal-value"
            />
            <Input
              placeholder="Probability %"
              type="number"
              min="0"
              max="100"
              value={probability}
              onChange={(e) => setProbability(e.target.value)}
              data-testid="input-deal-probability"
            />
          </div>
          <Select value={companyId} onValueChange={setCompanyId}>
            <SelectTrigger data-testid="select-deal-company">
              <SelectValue placeholder="Company (optional)" />
            </SelectTrigger>
            <SelectContent>
              {companies.map((c) => (
                <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            className="w-full"
            onClick={() => mutation.mutate()}
            disabled={!title.trim() || mutation.isPending}
            data-testid="button-submit-deal"
          >
            {mutation.isPending ? "Creating..." : "Create Deal"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function DealsPage() {
  const [search, setSearch] = useState("");
  const { data: deals = [], isLoading } = useQuery<Deal[]>({
    queryKey: ["/api/deals"],
  });
  const { data: companies = [] } = useQuery<Company[]>({
    queryKey: ["/api/companies"],
  });

  const companyMap = new Map(companies.map((c) => [c.id, c.name]));

  const filtered = deals.filter((d) =>
    !search || d.title.toLowerCase().includes(search.toLowerCase()) ||
    d.brand?.toLowerCase().includes(search.toLowerCase()) ||
    d.stage.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-4 space-y-4 h-full overflow-auto">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h1 className="text-lg font-semibold" data-testid="text-page-title">Deals</h1>
          <p className="text-sm text-muted-foreground">{deals.length} total</p>
        </div>
        <CreateDealDialog onCreated={() => {}} />
      </div>

      <div className="relative">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search deals..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
          data-testid="input-search-deals"
        />
      </div>

      {isLoading ? (
        <div className="text-sm text-muted-foreground">Loading...</div>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            <Handshake className="h-8 w-8 mx-auto mb-2 opacity-40" />
            <p>No deals found</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3">
          {filtered.map((deal) => (
            <Card key={deal.id} className="hover-elevate" data-testid={`card-deal-${deal.id}`}>
              <CardContent className="p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-sm truncate" data-testid={`text-deal-title-${deal.id}`}>{deal.title}</p>
                    <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground flex-wrap">
                      {deal.value && (
                        <span className="flex items-center gap-1">
                          <DollarSign className="h-3 w-3" />
                          {deal.value} {deal.currency}
                        </span>
                      )}
                      {deal.companyId && companyMap.has(deal.companyId) && (
                        <span className="flex items-center gap-1">
                          <Building2 className="h-3 w-3" />
                          {companyMap.get(deal.companyId)}
                        </span>
                      )}
                      {deal.probability !== null && deal.probability !== undefined && (
                        <span>{deal.probability}% prob</span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <Badge className={`text-[10px] no-default-hover-elevate no-default-active-elevate ${STAGE_COLORS[deal.stage] || ""}`}>
                      {deal.stage.replace(/_/g, " ")}
                    </Badge>
                    {deal.brand && <Badge variant="outline" className="text-[10px]">{deal.brand}</Badge>}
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
