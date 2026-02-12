import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Rss,
  RefreshCw,
  ArrowRight,
  ExternalLink,
  Loader2,
  CheckCircle,
  AlertCircle,
  Clock,
  Newspaper,
  Globe,
  Plus,
  Trash2,
  Settings2,
  ToggleLeft,
  ToggleRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { RssArticle, RssFeed } from "@shared/schema";
import { RSS_TOPICS } from "@shared/schema";

type FeedStatus = {
  lastFetch: string | null;
  isFetching: boolean;
  totalArticles: number;
  newCount: number;
  embeddedCount: number;
  topics: string[];
  feedCount: number;
};

type FetchResult = {
  feedId?: number;
  feedName?: string;
  topic: string;
  fetched: number;
  newArticles: number;
  duplicates: number;
  errors: string[];
};

export default function RssNewsFeed() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [topicFilter, setTopicFilter] = useState<string>("all");
  const [showFeedManager, setShowFeedManager] = useState(false);
  const [newFeedName, setNewFeedName] = useState("");
  const [newFeedUrl, setNewFeedUrl] = useState("");
  const [newFeedTopic, setNewFeedTopic] = useState("general");
  const [addFeedOpen, setAddFeedOpen] = useState(false);

  const statusQuery = useQuery<FeedStatus>({
    queryKey: ["/api/rss/status"],
    refetchInterval: 10000,
  });

  const articlesQuery = useQuery<RssArticle[]>({
    queryKey: ["/api/rss/articles", statusFilter, topicFilter],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (topicFilter !== "all") params.set("topic", topicFilter);
      const url = `/api/rss/articles${params.toString() ? "?" + params.toString() : ""}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch articles");
      return res.json();
    },
  });

  const feedsQuery = useQuery<RssFeed[]>({
    queryKey: ["/api/rss/feeds"],
  });

  const fetchMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/rss/fetch");
      return res.json();
    },
    onSuccess: (data: { fetchResults: FetchResult[] }) => {
      const totalNew = data.fetchResults.reduce((s, r) => s + r.newArticles, 0);
      toast({ title: "RSS Fetch Complete", description: `Found ${totalNew} new articles across all feeds.` });
      qc.invalidateQueries({ queryKey: ["/api/rss/articles"] });
      qc.invalidateQueries({ queryKey: ["/api/rss/status"] });
    },
    onError: (err: Error) => {
      toast({ title: "Fetch Failed", description: err.message, variant: "destructive" });
    },
  });

  const embedMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/rss/embed");
      return res.json();
    },
    onSuccess: (data: { embedded: number; errors: string[] }) => {
      toast({ title: "Embedding Complete", description: `Embedded ${data.embedded} articles into the knowledge graph.` });
      qc.invalidateQueries({ queryKey: ["/api/rss/articles"] });
      qc.invalidateQueries({ queryKey: ["/api/rss/status"] });
    },
    onError: (err: Error) => {
      toast({ title: "Embed Failed", description: err.message, variant: "destructive" });
    },
  });

  const fetchAndEmbedMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/rss/fetch-and-embed");
      return res.json();
    },
    onSuccess: (data: { fetchResults: FetchResult[]; embedResult: { embedded: number; errors: string[] } }) => {
      const totalNew = data.fetchResults.reduce((s, r) => s + r.newArticles, 0);
      toast({
        title: "Fetch & Embed Complete",
        description: `Found ${totalNew} new articles, embedded ${data.embedResult.embedded} into the knowledge graph.`,
      });
      qc.invalidateQueries({ queryKey: ["/api/rss/articles"] });
      qc.invalidateQueries({ queryKey: ["/api/rss/status"] });
    },
    onError: (err: Error) => {
      toast({ title: "Failed", description: err.message, variant: "destructive" });
    },
  });

  const addFeedMutation = useMutation({
    mutationFn: async (data: { name: string; url: string; topic: string }) => {
      const res = await apiRequest("POST", "/api/rss/feeds", data);
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Feed Added", description: "New RSS feed has been added to your radar." });
      qc.invalidateQueries({ queryKey: ["/api/rss/feeds"] });
      qc.invalidateQueries({ queryKey: ["/api/rss/status"] });
      setNewFeedName("");
      setNewFeedUrl("");
      setNewFeedTopic("general");
      setAddFeedOpen(false);
    },
    onError: (err: Error) => {
      toast({ title: "Failed to Add Feed", description: err.message, variant: "destructive" });
    },
  });

  const toggleFeedMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: number; isActive: boolean }) => {
      const res = await apiRequest("PATCH", `/api/rss/feeds/${id}`, { isActive });
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/rss/feeds"] });
      qc.invalidateQueries({ queryKey: ["/api/rss/status"] });
    },
  });

  const deleteFeedMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await apiRequest("DELETE", `/api/rss/feeds/${id}`);
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Feed Removed" });
      qc.invalidateQueries({ queryKey: ["/api/rss/feeds"] });
      qc.invalidateQueries({ queryKey: ["/api/rss/status"] });
    },
    onError: (err: Error) => {
      toast({ title: "Failed to Remove", description: err.message, variant: "destructive" });
    },
  });

  const status = statusQuery.data;
  const articles = articlesQuery.data ?? [];
  const feeds = feedsQuery.data ?? [];
  const isAnyLoading = fetchMutation.isPending || embedMutation.isPending || fetchAndEmbedMutation.isPending;

  const statusBadge = (s: string) => {
    switch (s) {
      case "new": return <Badge variant="secondary" className="text-[10px]" data-testid={`badge-status-${s}`}><Clock className="h-2.5 w-2.5 mr-0.5" />New</Badge>;
      case "embedded": return <Badge variant="default" className="text-[10px] bg-green-600" data-testid={`badge-status-${s}`}><CheckCircle className="h-2.5 w-2.5 mr-0.5" />Embedded</Badge>;
      case "error": return <Badge variant="destructive" className="text-[10px]" data-testid={`badge-status-${s}`}><AlertCircle className="h-2.5 w-2.5 mr-0.5" />Error</Badge>;
      case "skipped": return <Badge variant="outline" className="text-[10px]" data-testid={`badge-status-${s}`}>Skipped</Badge>;
      default: return <Badge variant="outline" className="text-[10px]">{s}</Badge>;
    }
  };

  const handleAddFeed = () => {
    if (!newFeedName.trim() || !newFeedUrl.trim()) {
      toast({ title: "Missing Fields", description: "Please provide both a name and URL for the feed.", variant: "destructive" });
      return;
    }
    addFeedMutation.mutate({ name: newFeedName.trim(), url: newFeedUrl.trim(), topic: newFeedTopic });
  };

  return (
    <div className="h-full flex flex-col overflow-hidden">
      <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-border/50 shrink-0 flex-wrap">
        <div className="flex items-center gap-2">
          <Rss className="h-5 w-5 text-primary" />
          <h1 className="text-lg font-semibold" data-testid="text-rss-title">News Feed</h1>
          {status && (
            <span className="text-xs text-muted-foreground" data-testid="text-rss-summary">
              {status.totalArticles} articles ({status.newCount} new, {status.embeddedCount} embedded) | {status.feedCount} active feeds
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          <Button
            size="sm"
            variant={showFeedManager ? "default" : "outline"}
            onClick={() => setShowFeedManager(!showFeedManager)}
            data-testid="btn-toggle-feed-manager"
          >
            <Settings2 className="h-3.5 w-3.5" />
            Manage Feeds
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => fetchMutation.mutate()}
            disabled={isAnyLoading}
            data-testid="btn-rss-fetch"
          >
            {fetchMutation.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
            Fetch Articles
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => embedMutation.mutate()}
            disabled={isAnyLoading || (status?.newCount ?? 0) === 0}
            data-testid="btn-rss-embed"
          >
            {embedMutation.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ArrowRight className="h-3.5 w-3.5" />}
            Embed New
          </Button>
          <Button
            size="sm"
            onClick={() => fetchAndEmbedMutation.mutate()}
            disabled={isAnyLoading}
            data-testid="btn-rss-fetch-embed"
          >
            {fetchAndEmbedMutation.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Globe className="h-3.5 w-3.5" />}
            Fetch & Embed
          </Button>
        </div>
      </div>

      {showFeedManager && (
        <div className="border-b border-border/50 bg-muted/20">
          <div className="flex items-center justify-between px-4 py-2 border-b border-border/30">
            <div className="flex items-center gap-2">
              <Newspaper className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium">RSS Feed Sources ({feeds.length})</span>
            </div>
            <Dialog open={addFeedOpen} onOpenChange={setAddFeedOpen}>
              <DialogTrigger asChild>
                <Button size="sm" data-testid="btn-add-feed">
                  <Plus className="h-3.5 w-3.5" />
                  Add Feed
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add RSS Feed</DialogTitle>
                </DialogHeader>
                <div className="space-y-3 pt-2">
                  <div>
                    <Label htmlFor="feed-name">Feed Name</Label>
                    <Input
                      id="feed-name"
                      placeholder="e.g. ET B2B Technology"
                      value={newFeedName}
                      onChange={(e) => setNewFeedName(e.target.value)}
                      data-testid="input-feed-name"
                    />
                  </div>
                  <div>
                    <Label htmlFor="feed-url">RSS URL</Label>
                    <Input
                      id="feed-url"
                      placeholder="https://example.com/rss/feed"
                      value={newFeedUrl}
                      onChange={(e) => setNewFeedUrl(e.target.value)}
                      data-testid="input-feed-url"
                    />
                  </div>
                  <div>
                    <Label htmlFor="feed-topic">Topic Category</Label>
                    <Select value={newFeedTopic} onValueChange={setNewFeedTopic}>
                      <SelectTrigger data-testid="select-feed-topic">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {RSS_TOPICS.map((t) => (
                          <SelectItem key={t} value={t} className="capitalize">
                            {t}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <Button
                    className="w-full"
                    onClick={handleAddFeed}
                    disabled={addFeedMutation.isPending}
                    data-testid="btn-submit-feed"
                  >
                    {addFeedMutation.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
                    Add Feed
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
          <div className="max-h-[240px] overflow-y-auto px-4 py-2 space-y-1">
            {feedsQuery.isLoading ? (
              <div className="flex items-center justify-center py-4 text-muted-foreground text-sm">
                <Loader2 className="h-4 w-4 animate-spin mr-2" /> Loading feeds...
              </div>
            ) : feeds.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">No feeds configured. Add one to get started.</p>
            ) : (
              feeds.map((feed) => (
                <div
                  key={feed.id}
                  className="flex items-center justify-between gap-2 py-1.5 px-2 rounded-md hover-elevate"
                  data-testid={`feed-item-${feed.id}`}
                >
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <button
                      onClick={() => toggleFeedMutation.mutate({ id: feed.id, isActive: !feed.isActive })}
                      className="shrink-0"
                      data-testid={`btn-toggle-feed-${feed.id}`}
                    >
                      {feed.isActive ? (
                        <ToggleRight className="h-5 w-5 text-green-500" />
                      ) : (
                        <ToggleLeft className="h-5 w-5 text-muted-foreground" />
                      )}
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className={`text-sm font-medium truncate ${!feed.isActive ? "text-muted-foreground line-through" : ""}`}>
                          {feed.name}
                        </span>
                        <Badge variant="outline" className="text-[10px] capitalize">{feed.topic}</Badge>
                      </div>
                      <p className="text-[10px] text-muted-foreground truncate">{feed.url}</p>
                    </div>
                  </div>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => {
                      if (confirm("Remove this feed?")) {
                        deleteFeedMutation.mutate(feed.id);
                      }
                    }}
                    data-testid={`btn-delete-feed-${feed.id}`}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                  </Button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {status && (
        <div className="flex items-center gap-3 px-4 py-2 border-b border-border/30 bg-muted/30 shrink-0 flex-wrap">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Newspaper className="h-3.5 w-3.5" />
            Topics:
          </div>
          <div className="flex items-center gap-1 flex-wrap">
            <Badge
              variant={topicFilter === "all" ? "default" : "outline"}
              className="text-[10px] cursor-pointer"
              onClick={() => setTopicFilter("all")}
              data-testid="filter-topic-all"
            >
              All
            </Badge>
            {status.topics.map((t) => (
              <Badge
                key={t}
                variant={topicFilter === t ? "default" : "outline"}
                className="text-[10px] cursor-pointer capitalize"
                onClick={() => setTopicFilter(t)}
                data-testid={`filter-topic-${t}`}
              >
                {t}
              </Badge>
            ))}
          </div>
          <div className="ml-auto flex items-center gap-1">
            {(["all", "new", "embedded", "error"] as const).map((s) => (
              <Badge
                key={s}
                variant={statusFilter === s ? "default" : "outline"}
                className="text-[10px] cursor-pointer capitalize"
                onClick={() => setStatusFilter(s)}
                data-testid={`filter-status-${s}`}
              >
                {s}
              </Badge>
            ))}
          </div>
          {status.lastFetch && (
            <span className="text-[10px] text-muted-foreground ml-2" data-testid="text-last-fetch">
              Last fetch: {new Date(status.lastFetch).toLocaleString()}
            </span>
          )}
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        {articlesQuery.isLoading ? (
          <div className="flex items-center justify-center py-12 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading articles...
          </div>
        ) : articles.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Rss className="h-10 w-10 text-muted-foreground/50 mb-3" />
            <p className="text-sm text-muted-foreground mb-1">No articles found</p>
            <p className="text-xs text-muted-foreground/70 mb-4">
              Click "Fetch Articles" to pull the latest news from your RSS feeds
            </p>
            <Button
              size="sm"
              onClick={() => fetchMutation.mutate()}
              disabled={isAnyLoading}
              data-testid="btn-rss-fetch-empty"
            >
              <RefreshCw className="h-3.5 w-3.5 mr-1" />
              Fetch Articles
            </Button>
          </div>
        ) : (
          articles.map((article) => (
            <Card key={article.id} className="p-3" data-testid={`rss-article-${article.id}`}>
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                    {statusBadge(article.status)}
                    {article.topic && (
                      <Badge variant="outline" className="text-[10px] capitalize" data-testid={`badge-topic-${article.id}`}>
                        {article.topic}
                      </Badge>
                    )}
                    {article.summarySource && (
                      <Badge
                        variant="outline"
                        className={`text-[10px] ${article.summarySource === "gpt-web-search" ? "border-blue-500/50 text-blue-500" : ""}`}
                        data-testid={`badge-source-type-${article.id}`}
                      >
                        {article.summarySource === "gpt-web-search" ? "AI Summary" : "Feed Summary"}
                      </Badge>
                    )}
                    {article.source && (
                      <span className="text-[10px] text-muted-foreground truncate max-w-[150px]" data-testid={`text-source-${article.id}`}>
                        {article.source}
                      </span>
                    )}
                  </div>
                  <h3 className="text-sm font-medium leading-snug mb-1 line-clamp-2" data-testid={`text-title-${article.id}`}>
                    {article.title}
                  </h3>
                  {(article.summary || article.description) && (
                    <p className="text-xs text-muted-foreground line-clamp-3" data-testid={`text-summary-${article.id}`}>
                      {article.summary || article.description}
                    </p>
                  )}
                  {article.details && (
                    <p className="text-xs text-muted-foreground/80 mt-1 line-clamp-3 border-l-2 border-primary/30 pl-2" data-testid={`text-details-${article.id}`}>
                      {article.details}
                    </p>
                  )}
                  <div className="flex items-center gap-2 mt-1.5 text-[10px] text-muted-foreground/70">
                    {article.pubDate && (
                      <span data-testid={`text-date-${article.id}`}>
                        {new Date(article.pubDate).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                </div>
                {article.link && (
                  <a
                    href={article.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shrink-0"
                    data-testid={`link-article-${article.id}`}
                  >
                    <Button size="icon" variant="ghost">
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Button>
                  </a>
                )}
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
