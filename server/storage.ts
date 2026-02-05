import { eq, ilike, or } from "drizzle-orm";
import { db } from "./db";
import {
  conversations,
  messages,
  ontologyDocuments,
  graphNodes,
  graphEdges,
  type Conversation,
  type Message,
  type OntologyDocument,
  type GraphNode,
  type GraphEdge,
  type CreateConversationRequest,
  type CreateMessageRequest,
  type CreateOntologyDocumentRequest,
  type CreateGraphNodeRequest,
  type CreateGraphEdgeRequest,
  type UpdateGraphNodeRequest,
} from "@shared/schema";

export interface IStorage {
  // Conversations
  listConversations(): Promise<Conversation[]>;
  getConversation(id: number): Promise<Conversation | undefined>;
  createConversation(input: CreateConversationRequest): Promise<Conversation>;
  deleteConversation(id: number): Promise<void>;

  // Messages
  listMessages(conversationId: number): Promise<Message[]>;
  createMessage(input: CreateMessageRequest): Promise<Message>;

  // Ontology
  getOntology(): Promise<OntologyDocument | undefined>;
  upsertOntology(input: CreateOntologyDocumentRequest): Promise<OntologyDocument>;

  // Graph
  getGraphSnapshot(): Promise<{ nodes: GraphNode[]; edges: GraphEdge[] }>;
  listNodes(filter?: { type?: string; q?: string }): Promise<GraphNode[]>;
  createNode(input: CreateGraphNodeRequest): Promise<GraphNode>;
  updateNode(id: number, updates: UpdateGraphNodeRequest): Promise<GraphNode>;
  deleteNode(id: number): Promise<void>;

  listEdges(filter?: {
    from?: string;
    to?: string;
    predicate?: string;
  }): Promise<GraphEdge[]>;
  createEdge(input: CreateGraphEdgeRequest): Promise<GraphEdge>;
  deleteEdge(id: number): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async listConversations(): Promise<Conversation[]> {
    return await db.select().from(conversations).orderBy(conversations.createdAt);
  }

  async getConversation(id: number): Promise<Conversation | undefined> {
    const [row] = await db
      .select()
      .from(conversations)
      .where(eq(conversations.id, id));
    return row;
  }

  async createConversation(input: CreateConversationRequest): Promise<Conversation> {
    const [row] = await db.insert(conversations).values(input).returning();
    return row;
  }

  async deleteConversation(id: number): Promise<void> {
    await db.delete(conversations).where(eq(conversations.id, id));
  }

  async listMessages(conversationId: number): Promise<Message[]> {
    return await db
      .select()
      .from(messages)
      .where(eq(messages.conversationId, conversationId))
      .orderBy(messages.createdAt);
  }

  async createMessage(input: CreateMessageRequest): Promise<Message> {
    const [row] = await db.insert(messages).values(input).returning();
    return row;
  }

  async getOntology(): Promise<OntologyDocument | undefined> {
    const [row] = await db
      .select()
      .from(ontologyDocuments)
      .orderBy(ontologyDocuments.createdAt);
    return row;
  }

  async upsertOntology(
    input: CreateOntologyDocumentRequest,
  ): Promise<OntologyDocument> {
    const existing = await this.getOntology();
    if (existing) {
      const [row] = await db
        .update(ontologyDocuments)
        .set({
          title: input.title,
          sourceFilename: input.sourceFilename ?? null,
          rawText: input.rawText,
        })
        .where(eq(ontologyDocuments.id, existing.id))
        .returning();
      return row;
    }

    const [row] = await db.insert(ontologyDocuments).values(input).returning();
    return row;
  }

  async getGraphSnapshot(): Promise<{ nodes: GraphNode[]; edges: GraphEdge[] }> {
    const [nodes, edges] = await Promise.all([
      db.select().from(graphNodes),
      db.select().from(graphEdges),
    ]);
    return { nodes, edges };
  }

  async listNodes(filter?: { type?: string; q?: string }): Promise<GraphNode[]> {
    if (!filter?.type && !filter?.q) {
      return await db.select().from(graphNodes);
    }

    const conditions: any[] = [];
    if (filter?.type) conditions.push(eq(graphNodes.type, filter.type));
    if (filter?.q) {
      const q = `%${filter.q}%`;
      conditions.push(or(ilike(graphNodes.label, q), ilike(graphNodes.iri, q)));
    }

    const where = conditions.length === 1 ? conditions[0] : (or as any)(...conditions);
    return await db.select().from(graphNodes).where(where);
  }

  async createNode(input: CreateGraphNodeRequest): Promise<GraphNode> {
    const [row] = await db.insert(graphNodes).values(input).returning();
    return row;
  }

  async updateNode(id: number, updates: UpdateGraphNodeRequest): Promise<GraphNode> {
    const [row] = await db
      .update(graphNodes)
      .set(updates)
      .where(eq(graphNodes.id, id))
      .returning();
    return row;
  }

  async deleteNode(id: number): Promise<void> {
    await db.delete(graphNodes).where(eq(graphNodes.id, id));
    // edges are not FK constrained; cascade manually
    await db.delete(graphEdges).where(eq(graphEdges.fromNodeIri, String(id)) as any);
    await db.delete(graphEdges).where(eq(graphEdges.toNodeIri, String(id)) as any);
  }

  async listEdges(filter?: {
    from?: string;
    to?: string;
    predicate?: string;
  }): Promise<GraphEdge[]> {
    if (!filter?.from && !filter?.to && !filter?.predicate) {
      return await db.select().from(graphEdges);
    }

    const conditions: any[] = [];
    if (filter?.from) conditions.push(eq(graphEdges.fromNodeIri, filter.from));
    if (filter?.to) conditions.push(eq(graphEdges.toNodeIri, filter.to));
    if (filter?.predicate) conditions.push(eq(graphEdges.predicate, filter.predicate));

    const where = conditions.length === 1 ? conditions[0] : (or as any)(...conditions);
    return await db.select().from(graphEdges).where(where);
  }

  async createEdge(input: CreateGraphEdgeRequest): Promise<GraphEdge> {
    const [row] = await db.insert(graphEdges).values(input).returning();
    return row;
  }

  async deleteEdge(id: number): Promise<void> {
    await db.delete(graphEdges).where(eq(graphEdges.id, id));
  }
}

export const storage = new DatabaseStorage();
