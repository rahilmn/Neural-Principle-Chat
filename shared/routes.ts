import { z } from "zod";
import {
  insertConversationSchema,
  insertMessageSchema,
  insertGraphEdgeSchema,
  insertGraphNodeSchema,
  insertOntologyDocumentSchema,
  parseIntoOwlRequestSchema,
  type Conversation,
  type ConversationWithMessagesResponse,
  type ConversationsListResponse,
  type GraphEdge,
  type GraphNode,
  type GraphSnapshotResponse,
  type OntologyDocument,
  type ParseIntoOwlResponse,
  type RssArticle,
  type RssFeed,
  insertRssFeedSchema,
} from "./schema";

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

export const api = {
  conversations: {
    list: {
      method: "GET" as const,
      path: "/api/conversations",
      input: z.object({ type: z.string().optional() }).optional(),
      responses: {
        200: z.array(z.custom<Conversation>()),
      },
    },
    get: {
      method: "GET" as const,
      path: "/api/conversations/:id",
      responses: {
        200: z.custom<ConversationWithMessagesResponse>(),
        404: errorSchemas.notFound,
      },
    },
    create: {
      method: "POST" as const,
      path: "/api/conversations",
      input: insertConversationSchema.partial().extend({
        title: z.string().optional(),
        type: z.enum(["query", "analyze"]).default("query"),
      }),
      responses: {
        201: z.custom<Conversation>(),
        400: errorSchemas.validation,
      },
    },
    delete: {
      method: "DELETE" as const,
      path: "/api/conversations/:id",
      responses: {
        204: z.void(),
        404: errorSchemas.notFound,
      },
    },
    sendMessage: {
      method: "POST" as const,
      path: "/api/conversations/:id/messages",
      input: z.object({
        content: z.string().optional(),
        multimedia: z.object({
          type: z.enum(["image", "voice", "file"]),
          data: z.string(),
          filename: z.string().optional(),
        }).optional(),
      }),
      responses: {
        200: z.object({ ok: z.literal(true) }),
        400: errorSchemas.validation,
        404: errorSchemas.notFound,
      },
    },
  },

  ontology: {
    get: {
      method: "GET" as const,
      path: "/api/ontology",
      responses: {
        200: z.custom<OntologyDocument>(),
        404: errorSchemas.notFound,
      },
    },
    upsert: {
      method: "POST" as const,
      path: "/api/ontology",
      input: insertOntologyDocumentSchema,
      responses: {
        201: z.custom<OntologyDocument>(),
        400: errorSchemas.validation,
      },
    },
  },

  graph: {
    snapshot: {
      method: "GET" as const,
      path: "/api/graph/snapshot",
      responses: {
        200: z.custom<GraphSnapshotResponse>(),
      },
    },
    parse: {
      method: "POST" as const,
      path: "/api/graph/parse",
      input: parseIntoOwlRequestSchema,
      responses: {
        200: z.custom<ParseIntoOwlResponse>(),
        400: errorSchemas.validation,
      },
    },
  },

  rss: {
    list: {
      method: "GET" as const,
      path: "/api/rss/articles",
      responses: {
        200: z.array(z.custom<RssArticle>()),
      },
    },
    status: {
      method: "GET" as const,
      path: "/api/rss/status",
      responses: {
        200: z.object({
          lastFetch: z.string().nullable(),
          isFetching: z.boolean(),
          totalArticles: z.number(),
          newCount: z.number(),
          embeddedCount: z.number(),
          topics: z.array(z.string()),
          feedCount: z.number(),
        }),
      },
    },
    fetch: {
      method: "POST" as const,
      path: "/api/rss/fetch",
      responses: {
        200: z.object({
          fetchResults: z.array(z.object({
            feedId: z.number(),
            feedName: z.string(),
            topic: z.string(),
            fetched: z.number(),
            newArticles: z.number(),
            duplicates: z.number(),
            errors: z.array(z.string()),
          })),
        }),
      },
    },
    embed: {
      method: "POST" as const,
      path: "/api/rss/embed",
      responses: {
        200: z.object({
          embedded: z.number(),
          errors: z.array(z.string()),
        }),
      },
    },
    fetchAndEmbed: {
      method: "POST" as const,
      path: "/api/rss/fetch-and-embed",
      responses: {
        200: z.object({
          fetchResults: z.array(z.object({
            feedId: z.number(),
            feedName: z.string(),
            topic: z.string(),
            fetched: z.number(),
            newArticles: z.number(),
            duplicates: z.number(),
            errors: z.array(z.string()),
          })),
          embedResult: z.object({
            embedded: z.number(),
            errors: z.array(z.string()),
          }),
        }),
      },
    },
    feeds: {
      method: "GET" as const,
      path: "/api/rss/feeds",
      responses: {
        200: z.array(z.custom<RssFeed>()),
      },
    },
    createFeed: {
      method: "POST" as const,
      path: "/api/rss/feeds",
      request: insertRssFeedSchema,
      responses: {
        200: z.custom<RssFeed>(),
      },
    },
    updateFeed: {
      method: "PATCH" as const,
      path: "/api/rss/feeds/:id",
      responses: {
        200: z.custom<RssFeed>(),
      },
    },
    deleteFeed: {
      method: "DELETE" as const,
      path: "/api/rss/feeds/:id",
      responses: {
        200: z.object({ ok: z.boolean() }),
      },
    },
  },
};

export function buildUrl(
  path: string,
  params?: Record<string, string | number>
): string {
  let url = path;
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      url = url.replace(`:${key}`, String(value));
    }
  }
  return url;
}
