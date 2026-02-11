import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { Campaign } from "@shared/schema";
import { CAMPAIGN_STATUSES, BRANDS } from "@shared/schema";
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
import { Megaphone, Plus, Search } from "lucide-react";

const STATUS_COLORS: Record<string, string> = {
  draft: "bg-slate-500/15 text-slate-700 dark:text-slate-300",
  scheduled: "bg-blue-500/15 text-blue-700 dark:text-blue-300",
  active: "bg-green-500/15 text-green-700 dark:text-green-300",
  paused: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  completed: "bg-purple-500/15 text-purple-700 dark:text-purple-300",
};

function CreateCampaignDialog({ onCreated }: { onCreated: () => void }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [brand, setBrand] = useState("");
  const [channel, setChannel] = useState("");
  const [status, setStatus] = useState("draft");
  const [audience, setAudience] = useState("");

  const mutation = useMutation({
    mutationFn: async () => {
      const body: Record<string, unknown> = { name, status };
      if (brand) body.brand = brand;
      if (channel) body.channel = channel;
      if (audience) body.audience = audience;
      await apiRequest("POST", "/api/campaigns", body);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/campaigns"] });
      toast({ title: "Campaign created" });
      setOpen(false);
      setName("");
      setBrand("");
      setChannel("");
      setStatus("draft");
      setAudience("");
      onCreated();
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button data-testid="button-create-campaign">
          <Plus className="h-4 w-4 mr-1" />
          Add Campaign
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Campaign</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <Input
            placeholder="Campaign name *"
            value={name}
            onChange={(e) => setName(e.target.value)}
            data-testid="input-campaign-name"
          />
          <div className="flex gap-2">
            <Select value={brand} onValueChange={setBrand}>
              <SelectTrigger data-testid="select-campaign-brand">
                <SelectValue placeholder="Brand" />
              </SelectTrigger>
              <SelectContent>
                {BRANDS.map((b) => (
                  <SelectItem key={b} value={b}>{b}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger data-testid="select-campaign-status">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                {CAMPAIGN_STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>{s}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Input
            placeholder="Channel (e.g. email, linkedin, web)"
            value={channel}
            onChange={(e) => setChannel(e.target.value)}
            data-testid="input-campaign-channel"
          />
          <Input
            placeholder="Target audience"
            value={audience}
            onChange={(e) => setAudience(e.target.value)}
            data-testid="input-campaign-audience"
          />
          <Button
            className="w-full"
            onClick={() => mutation.mutate()}
            disabled={!name.trim() || mutation.isPending}
            data-testid="button-submit-campaign"
          >
            {mutation.isPending ? "Creating..." : "Create Campaign"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function CampaignsPage() {
  const [search, setSearch] = useState("");
  const { data: campaigns = [], isLoading } = useQuery<Campaign[]>({
    queryKey: ["/api/campaigns"],
  });

  const filtered = campaigns.filter((c) =>
    !search || c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.brand?.toLowerCase().includes(search.toLowerCase()) ||
    c.channel?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-4 space-y-4 h-full overflow-auto">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h1 className="text-lg font-semibold" data-testid="text-page-title">Campaigns</h1>
          <p className="text-sm text-muted-foreground">{campaigns.length} total</p>
        </div>
        <CreateCampaignDialog onCreated={() => {}} />
      </div>

      <div className="relative">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search campaigns..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
          data-testid="input-search-campaigns"
        />
      </div>

      {isLoading ? (
        <div className="text-sm text-muted-foreground">Loading...</div>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            <Megaphone className="h-8 w-8 mx-auto mb-2 opacity-40" />
            <p>No campaigns found</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3">
          {filtered.map((campaign) => (
            <Card key={campaign.id} className="hover-elevate" data-testid={`card-campaign-${campaign.id}`}>
              <CardContent className="p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-sm truncate" data-testid={`text-campaign-name-${campaign.id}`}>{campaign.name}</p>
                    <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground flex-wrap">
                      {campaign.channel && <span>{campaign.channel}</span>}
                      {campaign.audience && <span>{campaign.audience}</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <Badge className={`text-[10px] no-default-hover-elevate no-default-active-elevate ${STATUS_COLORS[campaign.status] || ""}`}>
                      {campaign.status}
                    </Badge>
                    {campaign.brand && <Badge variant="outline" className="text-[10px]">{campaign.brand}</Badge>}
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
