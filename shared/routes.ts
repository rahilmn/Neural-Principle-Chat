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
      input: z.undefined(),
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
        content: z.string().min(1),
      }),
      responses: {
        200: z.object({
          ok: z.literal(true),
        }),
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
    nodes: {
      list: {
        method: "GET" as const,
        path: "/api/graph/nodes",
        input: z
          .object({
            type: z.string().optional(),
            q: z.string().optional(),
          })
          .optional(),
        responses: {
          200: z.array(z.custom<GraphNode>()),
        },
      },
      create: {
        method: "POST" as const,
        path: "/api/graph/nodes",
        input: insertGraphNodeSchema,
        responses: {
          201: z.custom<GraphNode>(),
          400: errorSchemas.validation,
        },
      },
      update: {
        method: "PATCH" as const,
        path: "/api/graph/nodes/:id",
        input: insertGraphNodeSchema.partial(),
        responses: {
          200: z.custom<GraphNode>(),
          400: errorSchemas.validation,
          404: errorSchemas.notFound,
        },
      },
      delete: {
        method: "DELETE" as const,
        path: "/api/graph/nodes/:id",
        responses: {
          204: z.void(),
          404: errorSchemas.notFound,
        },
      },
    },
    edges: {
      list: {
        method: "GET" as const,
        path: "/api/graph/edges",
        input: z
          .object({
            from: z.string().optional(),
            to: z.string().optional(),
            predicate: z.string().optional(),
          })
          .optional(),
        responses: {
          200: z.array(z.custom<GraphEdge>()),
        },
      },
      create: {
        method: "POST" as const,
        path: "/api/graph/edges",
        input: insertGraphEdgeSchema,
        responses: {
          201: z.custom<GraphEdge>(),
          400: errorSchemas.validation,
        },
      },
      delete: {
        method: "DELETE" as const,
        path: "/api/graph/edges/:id",
        responses: {
          204: z.void(),
          404: errorSchemas.notFound,
        },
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

export type ConversationsResponse = z.infer<typeof api.conversations.list.responses[200]>;
export type ConversationResponse = z.infer<typeof api.conversations.get.responses[200]>;
export type ConversationCreateInput = z.infer<typeof api.conversations.create.input>;
export type ConversationSendInput = z.infer<typeof api.conversations.sendMessage.input>;

export type OntologyUpsertInput = z.infer<typeof api.ontology.upsert.input>;

export type GraphSnapshot = z.infer<typeof api.graph.snapshot.responses[200]>;
export type GraphNodeCreateInput = z.infer<typeof api.graph.nodes.create.input>;
export type GraphNodeUpdateInput = z.infer<typeof api.graph.nodes.update.input>;
export type GraphEdgeCreateInput = z.infer<typeof api.graph.edges.create.input>;
export type GraphParseInput = z.infer<typeof api.graph.parse.input>;

export type ValidationError = z.infer<typeof errorSchemas.validation>;
export type NotFoundError = z.infer<typeof errorSchemas.notFound>;
export type InternalError = z.infer<typeof errorSchemas.internal>;
