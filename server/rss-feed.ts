import RssParser from "rss-parser";
import crypto from "node:crypto";
import { storage } from "./storage";
import { runIngestionAgent, type IngestionEvent } from "./ingestion-agent";
import type { RssFeed } from "@shared/schema";

const parser = new RssParser({
  timeout: 15000,
  headers: {
    "User-Agent": "Powerweave-RSS-Agent/1.0",
  },
});

async function fetchSummaryFromUrl(url: string): Promise<string | null> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { "User-Agent": "Powerweave-RSS-Agent/1.0" },
      redirect: "follow",
    });
    clearTimeout(timeout);
    if (!res.ok) return null;

    const html = await res.text();

    const ogDesc = html.match(/<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i)?.[1]
      || html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:description["']/i)?.[1];
    if (ogDesc) return decodeHtmlEntities(ogDesc).slice(0, 2000);

    const metaDesc = html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i)?.[1]
      || html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+name=["']description["']/i)?.[1];
    if (metaDesc) return decodeHtmlEntities(metaDesc).slice(0, 2000);

    return null;
  } catch {
    return null;
  }
}

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&#x2F;/g, "/")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1");
}

function hashLink(link: string): string {
  return crypto.createHash("sha256").update(link.trim().toLowerCase()).digest("hex").slice(0, 32);
}

export type FetchResult = {
  feedId: number;
  feedName: string;
  topic: string;
  fetched: number;
  newArticles: number;
  duplicates: number;
  errors: string[];
};

export type RssFeedStatus = {
  lastFetch: Date | null;
  isFetching: boolean;
  totalArticles: number;
  newCount: number;
  embeddedCount: number;
  topics: string[];
  feedCount: number;
};

let lastFetchTime: Date | null = null;
let isFetching = false;
let fetchInterval: ReturnType<typeof setInterval> | null = null;

export async function fetchRssForFeed(feed: RssFeed): Promise<FetchResult> {
  const result: FetchResult = {
    feedId: feed.id,
    feedName: feed.name,
    topic: feed.topic,
    fetched: 0,
    newArticles: 0,
    duplicates: 0,
    errors: [],
  };

  try {
    const feedData = await parser.parseURL(feed.url);
    result.fetched = feedData.items?.length ?? 0;

    for (const item of feedData.items ?? []) {
      try {
        const guid = item.guid || item.link || item.title || "";
        const link = item.link || "";
        if (!guid && !link) continue;

        const linkH = hashLink(link || guid);

        const existingByGuid = await storage.getRssArticleByGuid(guid);
        if (existingByGuid) {
          result.duplicates++;
          continue;
        }
        const existingByHash = await storage.getRssArticleByLinkHash(linkH);
        if (existingByHash) {
          result.duplicates++;
          continue;
        }

        const pubDate = item.pubDate ? new Date(item.pubDate) : null;
        const description = item.contentSnippet || item.content || item.summary || "";
        const fullContent = item["content:encoded"] || item.content || description;

        let summary: string | null = item.summary || item.contentSnippet || null;
        if (summary) {
          summary = decodeHtmlEntities(summary.replace(/<[^>]*>/g, "")).trim();
        }
        if (!summary && link) {
          summary = await fetchSummaryFromUrl(link);
        }

        await storage.createRssArticle({
          guid,
          linkHash: linkH,
          title: decodeHtmlEntities(item.title || "Untitled"),
          link,
          summary: summary ? summary.slice(0, 2000) : null,
          description: decodeHtmlEntities(description).slice(0, 2000),
          content: decodeHtmlEntities(fullContent).slice(0, 10000),
          pubDate,
          source: item.creator || (item as any).source?.name || feedData.title || feed.name,
          topic: feed.topic,
          status: "new",
          embedConversationId: null,
          rawXml: null,
        });

        result.newArticles++;
      } catch (err: any) {
        result.errors.push(`Item error: ${err?.message ?? "unknown"}`);
      }
    }

    await storage.updateRssFeed(feed.id, { lastFetchedAt: new Date() });
  } catch (err: any) {
    result.errors.push(`Feed fetch error for "${feed.name}" (${feed.url}): ${err?.message ?? "unknown"}`);
  }

  return result;
}

export async function fetchAllFeeds(): Promise<FetchResult[]> {
  if (isFetching) return [];
  isFetching = true;

  const results: FetchResult[] = [];
  try {
    const feeds = await storage.listRssFeeds();
    const activeFeeds = feeds.filter(f => f.isActive);
    for (const feed of activeFeeds) {
      const result = await fetchRssForFeed(feed);
      results.push(result);
    }
    lastFetchTime = new Date();
  } finally {
    isFetching = false;
  }

  return results;
}

export async function embedNewArticles(): Promise<{ embedded: number; errors: string[] }> {
  const newArticles = await storage.listRssArticles({ status: "new" });
  let embedded = 0;
  const errors: string[] = [];

  for (const article of newArticles) {
    try {
      const conv = await storage.createConversation({
        title: `RSS: ${article.title.slice(0, 60)}`,
        type: "analyze",
      });

      const contentForEmbed = [
        `NEWS ARTICLE — Topic: ${article.topic}`,
        `Title: ${article.title}`,
        `Source: ${article.source || "Unknown"}`,
        `Published: ${article.pubDate ? article.pubDate.toISOString() : "Unknown"}`,
        `Link: ${article.link}`,
        article.summary ? `Summary: ${article.summary}` : "",
        ``,
        article.content || article.description || "",
      ].filter(Boolean).join("\n");

      await storage.createMessage({
        conversationId: conv.id,
        role: "user",
        content: contentForEmbed,
      });

      const chunks: string[] = [];
      const gen = runIngestionAgent(contentForEmbed, "rss-feed");
      for await (const event of gen) {
        if (event.type === "token") chunks.push(event.content);
        if (event.type === "error") errors.push(`Embed error for "${article.title}": ${event.message}`);
      }

      const fullResponse = chunks.join("");
      await storage.createMessage({
        conversationId: conv.id,
        role: "assistant",
        content: fullResponse || "Ingestion complete.",
      });

      await storage.updateRssArticleStatus(article.id, "embedded", conv.id);
      embedded++;
    } catch (err: any) {
      errors.push(`Failed to embed "${article.title}": ${err?.message ?? "unknown"}`);
      try {
        await storage.updateRssArticleStatus(article.id, "error");
      } catch {}
    }
  }

  return { embedded, errors };
}

export async function fetchAndEmbed(): Promise<{ fetchResults: FetchResult[]; embedResult: { embedded: number; errors: string[] } }> {
  const fetchResults = await fetchAllFeeds();
  const embedResult = await embedNewArticles();
  return { fetchResults, embedResult };
}

export async function getFeedStatus(): Promise<RssFeedStatus> {
  const all = await storage.listRssArticles();
  const newCount = all.filter(a => a.status === "new").length;
  const embeddedCount = all.filter(a => a.status === "embedded").length;
  const feeds = await storage.listRssFeeds();
  const topicsArr = all.map(a => a.topic).filter(Boolean) as string[];
  feeds.forEach(f => topicsArr.push(f.topic));
  const topicsSet = new Set(topicsArr);

  return {
    lastFetch: lastFetchTime,
    isFetching,
    totalArticles: all.length,
    newCount,
    embeddedCount,
    topics: Array.from(topicsSet).sort(),
    feedCount: feeds.filter(f => f.isActive).length,
  };
}

export function startPeriodicFetch(intervalMinutes: number = 60) {
  if (fetchInterval) clearInterval(fetchInterval);
  fetchInterval = setInterval(async () => {
    console.log("[RSS] Periodic fetch triggered");
    try {
      const result = await fetchAndEmbed();
      const totalNew = result.fetchResults.reduce((s, r) => s + r.newArticles, 0);
      console.log(`[RSS] Fetched ${totalNew} new articles, embedded ${result.embedResult.embedded}`);
    } catch (err: any) {
      console.error("[RSS] Periodic fetch error:", err?.message);
    }
  }, intervalMinutes * 60 * 1000);
  console.log(`[RSS] Periodic fetch scheduled every ${intervalMinutes} minutes`);
}

export function stopPeriodicFetch() {
  if (fetchInterval) {
    clearInterval(fetchInterval);
    fetchInterval = null;
  }
}

const DEFAULT_FEEDS: { name: string; url: string; topic: string }[] = [
  { name: "ET B2B Top Stories", url: "https://b2b.economictimes.indiatimes.com/rss/topstories", topic: "general" },
  { name: "ET B2B Recent Stories", url: "https://b2b.economictimes.indiatimes.com/rss/recentstories", topic: "general" },
  { name: "ET B2B Electronics", url: "https://b2b.economictimes.indiatimes.com/rss/electronics", topic: "electronics" },
  { name: "ET B2B Defence", url: "https://b2b.economictimes.indiatimes.com/rss/defence", topic: "defence" },
  { name: "ET B2B Startup", url: "https://b2b.economictimes.indiatimes.com/rss/startup", topic: "startup" },
  { name: "ET B2B Infra", url: "https://b2b.economictimes.indiatimes.com/rss/infra", topic: "infra" },
  { name: "ET B2B Auto", url: "https://b2b.economictimes.indiatimes.com/rss/auto", topic: "auto" },
  { name: "ET B2B Energy", url: "https://b2b.economictimes.indiatimes.com/rss/energy", topic: "energy" },
  { name: "ET B2B Health", url: "https://b2b.economictimes.indiatimes.com/rss/health", topic: "health" },
  { name: "ET B2B Telecom", url: "https://b2b.economictimes.indiatimes.com/rss/telecom", topic: "telecom" },
  { name: "ET B2B Retail", url: "https://b2b.economictimes.indiatimes.com/rss/retail", topic: "retail" },
  { name: "ET B2B BFSI", url: "https://b2b.economictimes.indiatimes.com/rss/bfsi", topic: "bfsi" },
  { name: "ET B2B Realty", url: "https://b2b.economictimes.indiatimes.com/rss/realty", topic: "realty" },
  { name: "ET B2B CSR", url: "https://b2b.economictimes.indiatimes.com/rss/csr", topic: "csr" },
  { name: "ET B2B HR", url: "https://b2b.economictimes.indiatimes.com/rss/hr", topic: "hr" },
  { name: "ET B2B Legal", url: "https://b2b.economictimes.indiatimes.com/rss/legal", topic: "legal" },
  { name: "ET B2B Government", url: "https://b2b.economictimes.indiatimes.com/rss/government", topic: "government" },
  { name: "ET B2B Entrepreneur", url: "https://b2b.economictimes.indiatimes.com/rss/entrepreneur", topic: "startup" },
  { name: "ET B2B Manufacturing", url: "https://b2b.economictimes.indiatimes.com/rss/makers", topic: "manufacturing" },
  { name: "ET B2B Packaging", url: "https://b2b.economictimes.indiatimes.com/rss/packaging", topic: "manufacturing" },
  { name: "ET B2B Steel", url: "https://b2b.economictimes.indiatimes.com/rss/steel", topic: "industry" },
  { name: "ET B2B CIO", url: "https://b2b.economictimes.indiatimes.com/rss/cio", topic: "electronics" },
  { name: "ET B2B Safety", url: "https://b2b.economictimes.indiatimes.com/rss/safety", topic: "esg" },
  { name: "ET B2B Textile", url: "https://b2b.economictimes.indiatimes.com/rss/textile", topic: "industry" },
  { name: "ET B2B CFO", url: "https://b2b.economictimes.indiatimes.com/rss/cfo", topic: "bfsi" },
  { name: "ET B2B CISO", url: "https://b2b.economictimes.indiatimes.com/rss/ciso", topic: "electronics" },
];

export async function seedDefaultFeeds(): Promise<number> {
  const existing = await storage.listRssFeeds();
  const existingUrls = new Set(existing.map(f => f.url));
  let added = 0;

  for (const feed of DEFAULT_FEEDS) {
    if (!existingUrls.has(feed.url)) {
      await storage.createRssFeed({
        name: feed.name,
        url: feed.url,
        topic: feed.topic,
        isActive: true,
      });
      added++;
    }
  }

  if (added > 0) {
    console.log(`[RSS] Seeded ${added} default feeds`);
  }

  return added;
}
