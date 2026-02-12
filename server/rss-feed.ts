import RssParser from "rss-parser";
import crypto from "node:crypto";
import { storage } from "./storage";
import { runIngestionAgent, type IngestionEvent } from "./ingestion-agent";
import { RSS_TOPICS, type RssTopic } from "@shared/schema";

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
    .replace(/&#x2F;/g, "/");
}

const GOOGLE_NEWS_RSS_BASE = "https://news.google.com/rss/search";

function buildFeedUrl(topic: string): string {
  const query = encodeURIComponent(`"${topic}" when:7d`);
  return `${GOOGLE_NEWS_RSS_BASE}?q=${query}&hl=en-US&gl=US&ceid=US:en`;
}

function hashLink(link: string): string {
  return crypto.createHash("sha256").update(link.trim().toLowerCase()).digest("hex").slice(0, 32);
}

export type FetchResult = {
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
};

let lastFetchTime: Date | null = null;
let isFetching = false;
let fetchInterval: ReturnType<typeof setInterval> | null = null;

export async function fetchRssForTopic(topic: RssTopic): Promise<FetchResult> {
  const result: FetchResult = { topic, fetched: 0, newArticles: 0, duplicates: 0, errors: [] };
  const url = buildFeedUrl(topic);

  try {
    const feed = await parser.parseURL(url);
    result.fetched = feed.items?.length ?? 0;

    for (const item of feed.items ?? []) {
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
          summary = summary.replace(/<[^>]*>/g, "").trim();
        }
        if (!summary && link) {
          summary = await fetchSummaryFromUrl(link);
        }

        await storage.createRssArticle({
          guid,
          linkHash: linkH,
          title: item.title || "Untitled",
          link,
          summary: summary ? summary.slice(0, 2000) : null,
          description: description.slice(0, 2000),
          content: fullContent.slice(0, 10000),
          pubDate,
          source: item.creator || item.source?.name || feed.title || "Google News",
          topic,
          status: "new",
          embedConversationId: null,
          rawXml: null,
        });

        result.newArticles++;
      } catch (err: any) {
        result.errors.push(`Item error: ${err?.message ?? "unknown"}`);
      }
    }
  } catch (err: any) {
    result.errors.push(`Feed fetch error for "${topic}": ${err?.message ?? "unknown"}`);
  }

  return result;
}

export async function fetchAllFeeds(): Promise<FetchResult[]> {
  if (isFetching) return [];
  isFetching = true;

  const results: FetchResult[] = [];
  try {
    for (const topic of RSS_TOPICS) {
      const result = await fetchRssForTopic(topic);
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

  return {
    lastFetch: lastFetchTime,
    isFetching,
    totalArticles: all.length,
    newCount,
    embeddedCount,
    topics: [...RSS_TOPICS],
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
