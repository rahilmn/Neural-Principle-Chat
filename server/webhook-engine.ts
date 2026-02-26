import type { Request, Response } from "express";
import crypto from "node:crypto";
import { storage } from "./storage";
import { db, pool } from "./db";
import { sql } from "drizzle-orm";

const TABLE_WHITELIST = new Set<string>();

export async function refreshTableWhitelist() {
  const entries = await storage.listTableRegistry();
  TABLE_WHITELIST.clear();
  for (const e of entries) TABLE_WHITELIST.add(e.tableName);
}

function applyFieldMapping(data: Record<string, unknown>, mapping: Record<string, string> | null): Record<string, unknown> {
  if (!mapping || Object.keys(mapping).length === 0) return data;
  const result: Record<string, unknown> = {};
  for (const [sourceField, targetField] of Object.entries(mapping)) {
    if (sourceField in data) {
      result[targetField] = data[sourceField];
    }
  }
  return result;
}

function interpolateTemplate(template: string, data: Record<string, unknown>): string {
  return template.replace(/\{\{(\w+(?:\.\w+)*)\}\}/g, (_match, path: string) => {
    const parts = path.split(".");
    let val: any = data;
    for (const p of parts) {
      if (val == null) return "";
      val = val[p];
    }
    return val != null ? String(val) : "";
  });
}

function generateHmacSignature(payload: string, secret: string): string {
  return crypto.createHmac("sha256", secret).update(payload).digest("hex");
}

function validateAuth(req: Request, webhook: any): boolean {
  if (webhook.authType === "none") return true;
  const config = webhook.authConfig || {};
  if (webhook.authType === "basic") {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith("Basic ")) return false;
    const decoded = Buffer.from(authHeader.slice(6), "base64").toString();
    const [user, pass] = decoded.split(":");
    return user === config.username && pass === config.password;
  }
  if (webhook.authType === "header") {
    const headerName = (config.headerName || "x-api-key").toLowerCase();
    return req.headers[headerName] === config.headerValue;
  }
  if (webhook.authType === "hmac") {
    const sigHeader = (config.signatureHeader || "x-webhook-signature").toLowerCase();
    const signature = req.headers[sigHeader];
    if (!signature || !webhook.secret) return false;
    const body = typeof req.body === "string" ? req.body : JSON.stringify(req.body);
    const expected = generateHmacSignature(body, webhook.secret);
    return signature === expected || signature === `sha256=${expected}`;
  }
  return false;
}

export async function handleIncomingWebhook(req: Request, res: Response) {
  const path = req.params.path;
  const startTime = Date.now();

  try {
    const webhook = await storage.getWebhookByPath(path);
    if (!webhook) return res.status(404).json({ message: "Webhook not found" });
    if (webhook.direction !== "incoming") return res.status(404).json({ message: "Webhook not found" });
    if (webhook.httpMethod !== "ANY" && webhook.httpMethod !== req.method) {
      return res.status(405).json({ message: `Method ${req.method} not allowed. Expected ${webhook.httpMethod}` });
    }

    if (!validateAuth(req, webhook)) {
      await storage.createWebhookDelivery({
        webhookId: webhook.id,
        direction: "incoming",
        event: "auth_failed",
        payload: {},
        responseStatus: 401,
        responseBody: "Unauthorized",
        duration: Date.now() - startTime,
        success: false,
      });
      return res.status(401).json({ message: "Unauthorized" });
    }

    const incomingData = req.method === "GET" ? (req.query as Record<string, unknown>) : (req.body || {});
    const mappedData = applyFieldMapping(incomingData, webhook.fieldMapping);

    let writeResult: any = null;
    if (webhook.targetTable && TABLE_WHITELIST.has(webhook.targetTable)) {
      try {
        const columns = Object.keys(mappedData);
        if (columns.length > 0) {
          const tableName = webhook.targetTable.replace(/[^a-z0-9_]/gi, "");
          const colNames = columns.map(c => `"${c.replace(/[^a-z0-9_]/gi, "")}"`).join(", ");
          const placeholders = columns.map((_, i) => `$${i + 1}`).join(", ");
          const values = columns.map(c => mappedData[c]);
          const query = `INSERT INTO "${tableName}" (${colNames}) VALUES (${placeholders}) RETURNING *`;
          const result = await pool.query(query, values);
          writeResult = result.rows;
        }
      } catch (writeErr: any) {
        await storage.createWebhookDelivery({
          webhookId: webhook.id,
          direction: "incoming",
          event: "data_write",
          payload: mappedData,
          responseStatus: 500,
          responseBody: writeErr.message,
          duration: Date.now() - startTime,
          success: false,
        });
        return res.status(422).json({ message: "Failed to write data", error: writeErr.message });
      }
    }

    const duration = Date.now() - startTime;
    await storage.createWebhookDelivery({
      webhookId: webhook.id,
      direction: "incoming",
      event: "received",
      payload: mappedData,
      requestHeaders: Object.fromEntries(Object.entries(req.headers).filter(([, v]) => typeof v === "string")) as Record<string, string>,
      requestBody: incomingData as Record<string, unknown>,
      responseStatus: 200,
      responseBody: "OK",
      duration,
      success: true,
    });

    await storage.updateWebhook(webhook.id, { lastTriggeredAt: new Date(), failCount: 0 });

    if (webhook.responseMode === "lastNode" && writeResult) {
      return res.json({ success: true, data: writeResult, received: mappedData });
    }
    return res.json({ success: true, message: "Webhook received", received: Object.keys(mappedData).length + " fields" });
  } catch (err: any) {
    console.error("[WEBHOOK] Incoming error:", err.message);
    return res.status(500).json({ message: "Internal webhook error" });
  }
}

export async function fireWebhook(webhookId: number, event: string, payload: Record<string, unknown>, retryCount = 0): Promise<void> {
  const startTime = Date.now();
  const webhook = await storage.getWebhook(webhookId);
  if (!webhook || !webhook.isActive) return;

  let body: string;
  if (webhook.bodyTemplate) {
    body = interpolateTemplate(webhook.bodyTemplate, payload);
  } else {
    body = JSON.stringify({ event, data: payload, timestamp: new Date().toISOString() });
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "User-Agent": "Powerweave-Webhook/1.0",
    ...((webhook.headers as Record<string, string>) || {}),
  };

  if (webhook.secret) {
    headers["X-Webhook-Signature"] = `sha256=${generateHmacSignature(body, webhook.secret)}`;
  }

  if (webhook.authType === "basic" && webhook.authConfig) {
    const cfg = webhook.authConfig as any;
    headers["Authorization"] = `Basic ${Buffer.from(`${cfg.username}:${cfg.password}`).toString("base64")}`;
  } else if (webhook.authType === "header" && webhook.authConfig) {
    const cfg = webhook.authConfig as any;
    headers[cfg.headerName || "X-Api-Key"] = cfg.headerValue || "";
  }

  let url = webhook.url;
  if (webhook.queryParams && Object.keys(webhook.queryParams).length > 0) {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(webhook.queryParams as Record<string, string>)) {
      params.set(k, interpolateTemplate(v, payload));
    }
    url += (url.includes("?") ? "&" : "?") + params.toString();
  }

  let responseStatus: number | null = null;
  let responseBody = "";
  let success = false;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);

    const resp = await fetch(url, {
      method: webhook.httpMethod || "POST",
      headers,
      body: ["GET", "HEAD", "DELETE"].includes(webhook.httpMethod || "POST") ? undefined : body,
      signal: controller.signal,
    });

    clearTimeout(timeout);
    responseStatus = resp.status;
    responseBody = await resp.text().catch(() => "");
    success = resp.ok;
  } catch (err: any) {
    responseBody = err.message || "Request failed";
    success = false;
  }

  const duration = Date.now() - startTime;

  await storage.createWebhookDelivery({
    webhookId: webhook.id,
    direction: "outgoing",
    event,
    payload,
    requestHeaders: headers,
    requestBody: (() => { try { return JSON.parse(body); } catch { return { raw: body.slice(0, 5000) }; } })(),
    responseStatus,
    responseBody: responseBody.slice(0, 10000),
    duration,
    retryCount,
    success,
  });

  if (success) {
    await storage.updateWebhook(webhook.id, { lastTriggeredAt: new Date(), failCount: 0 });
  } else {
    const newFailCount = (webhook.failCount || 0) + 1;
    await storage.updateWebhook(webhook.id, { lastTriggeredAt: new Date(), failCount: newFailCount });

    const retryPolicy = webhook.retryPolicy as { maxRetries: number; retryInterval: number; backoffMultiplier: number } | null;
    if (retryPolicy && retryCount < retryPolicy.maxRetries) {
      const delay = retryPolicy.retryInterval * Math.pow(retryPolicy.backoffMultiplier || 2, retryCount);
      setTimeout(() => {
        fireWebhook(webhookId, event, payload, retryCount + 1).catch(console.error);
      }, delay * 1000);
    }
  }
}

export async function dispatchCrmEvent(tableName: string, event: string, record: Record<string, unknown>): Promise<void> {
  try {
    const hooks = await storage.getWebhooksByTableAndEvent(tableName, event);
    for (const hook of hooks) {
      const payload = hook.fieldMapping
        ? applyFieldMapping(record, hook.fieldMapping)
        : record;
      fireWebhook(hook.id, `${tableName}.${event}`, payload).catch(console.error);
    }
  } catch (err: any) {
    console.error("[WEBHOOK] Dispatch error:", err.message);
  }
}

export function seedTableRegistry() {
  const entries = [
    { tableName: "companies", displayName: "Companies", category: "crm", availableEvents: ["created", "updated", "deleted"], sampleFields: [{ name: "id", type: "serial" }, { name: "name", type: "text" }, { name: "domain", type: "text" }, { name: "industry", type: "text" }, { name: "size", type: "text" }, { name: "revenue", type: "text" }, { name: "phone", type: "text" }, { name: "website", type: "text" }, { name: "description", type: "text" }, { name: "status", type: "text" }, { name: "source", type: "text" }] },
    { tableName: "contacts", displayName: "Contacts", category: "crm", availableEvents: ["created", "updated", "deleted"], sampleFields: [{ name: "id", type: "serial" }, { name: "firstName", type: "text" }, { name: "lastName", type: "text" }, { name: "email", type: "text" }, { name: "phone", type: "text" }, { name: "title", type: "text" }, { name: "companyId", type: "integer" }, { name: "status", type: "text" }, { name: "source", type: "text" }] },
    { tableName: "deals", displayName: "Deals", category: "crm", availableEvents: ["created", "updated", "deleted"], sampleFields: [{ name: "id", type: "serial" }, { name: "title", type: "text" }, { name: "value", type: "text" }, { name: "currency", type: "text" }, { name: "stage", type: "text" }, { name: "probability", type: "integer" }, { name: "companyId", type: "integer" }, { name: "contactId", type: "integer" }, { name: "status", type: "text" }] },
    { tableName: "leads", displayName: "Leads", category: "crm", availableEvents: ["created", "updated", "deleted"], sampleFields: [{ name: "id", type: "serial" }, { name: "title", type: "text" }, { name: "value", type: "text" }, { name: "source", type: "text" }, { name: "status", type: "text" }, { name: "contactId", type: "integer" }, { name: "companyId", type: "integer" }] },
    { tableName: "campaigns", displayName: "Campaigns", category: "crm", availableEvents: ["created", "updated", "deleted"], sampleFields: [{ name: "id", type: "serial" }, { name: "name", type: "text" }, { name: "type", type: "text" }, { name: "status", type: "text" }, { name: "subject", type: "text" }, { name: "sendAt", type: "timestamp" }] },
    { tableName: "activities", displayName: "Activities", category: "crm", availableEvents: ["created", "updated", "deleted"], sampleFields: [{ name: "id", type: "serial" }, { name: "type", type: "text" }, { name: "subject", type: "text" }, { name: "description", type: "text" }, { name: "status", type: "text" }, { name: "dueDate", type: "timestamp" }, { name: "contactId", type: "integer" }, { name: "companyId", type: "integer" }, { name: "dealId", type: "integer" }] },
    { tableName: "support_tickets", displayName: "Support Tickets", category: "crm", availableEvents: ["created", "updated", "deleted"], sampleFields: [{ name: "id", type: "serial" }, { name: "subject", type: "text" }, { name: "description", type: "text" }, { name: "status", type: "text" }, { name: "priority", type: "text" }, { name: "contactId", type: "integer" }, { name: "companyId", type: "integer" }] },
    { tableName: "customer_health", displayName: "Customer Health", category: "crm", availableEvents: ["created", "updated"], sampleFields: [{ name: "id", type: "serial" }, { name: "companyId", type: "integer" }, { name: "healthScore", type: "integer" }, { name: "status", type: "text" }, { name: "riskLevel", type: "text" }] },
    { tableName: "quotes", displayName: "Quotes", category: "crm", availableEvents: ["created", "updated", "deleted"], sampleFields: [{ name: "id", type: "serial" }, { name: "title", type: "text" }, { name: "status", type: "text" }, { name: "totalAmount", type: "text" }, { name: "dealId", type: "integer" }, { name: "contactId", type: "integer" }] },
    { tableName: "contracts", displayName: "Contracts", category: "crm", availableEvents: ["created", "updated"], sampleFields: [{ name: "id", type: "serial" }, { name: "title", type: "text" }, { name: "status", type: "text" }, { name: "value", type: "text" }, { name: "companyId", type: "integer" }, { name: "startDate", type: "timestamp" }, { name: "endDate", type: "timestamp" }] },
    { tableName: "renewals", displayName: "Renewals", category: "crm", availableEvents: ["created", "updated"], sampleFields: [{ name: "id", type: "serial" }, { name: "contractId", type: "integer" }, { name: "status", type: "text" }, { name: "renewalDate", type: "timestamp" }, { name: "value", type: "text" }] },
    { tableName: "segments", displayName: "Segments", category: "crm", availableEvents: ["created", "updated", "deleted"], sampleFields: [{ name: "id", type: "serial" }, { name: "name", type: "text" }, { name: "description", type: "text" }, { name: "criteria", type: "jsonb" }] },
    { tableName: "pipelines", displayName: "Pipelines", category: "crm", availableEvents: ["created", "updated", "deleted"], sampleFields: [{ name: "id", type: "serial" }, { name: "name", type: "text" }, { name: "stages", type: "jsonb" }] },
    { tableName: "territories", displayName: "Territories", category: "crm", availableEvents: ["created", "updated", "deleted"], sampleFields: [{ name: "id", type: "serial" }, { name: "name", type: "text" }, { name: "description", type: "text" }, { name: "region", type: "text" }] },
    { tableName: "graph_nodes", displayName: "Graph Nodes", category: "ontology", availableEvents: ["created", "updated", "deleted"], sampleFields: [{ name: "id", type: "serial" }, { name: "iri", type: "text" }, { name: "label", type: "text" }, { name: "type", type: "text" }, { name: "description", type: "text" }] },
    { tableName: "graph_edges", displayName: "Graph Edges", category: "ontology", availableEvents: ["created", "deleted"], sampleFields: [{ name: "id", type: "serial" }, { name: "fromNodeIri", type: "text" }, { name: "predicate", type: "text" }, { name: "toNodeIri", type: "text" }, { name: "confidence", type: "numeric" }] },
    { tableName: "ontology_documents", displayName: "Ontology Documents", category: "ontology", availableEvents: ["created", "updated", "deleted"], sampleFields: [{ name: "id", type: "serial" }, { name: "title", type: "text" }, { name: "content", type: "text" }, { name: "source", type: "text" }] },
    { tableName: "statements", displayName: "Statements", category: "ontology", availableEvents: ["created", "updated"], sampleFields: [{ name: "id", type: "serial" }, { name: "subjectIri", type: "text" }, { name: "predicate", type: "text" }, { name: "objectValue", type: "text" }, { name: "confidence", type: "numeric" }, { name: "source", type: "text" }] },
    { tableName: "cold_call_prospects", displayName: "Cold Call Prospects", category: "sales_funnel", availableEvents: ["created", "updated", "deleted"], sampleFields: [{ name: "id", type: "serial" }, { name: "contactId", type: "integer" }, { name: "companyId", type: "integer" }, { name: "status", type: "text" }, { name: "qualificationStatus", type: "text" }, { name: "priority", type: "text" }] },
    { tableName: "cold_call_logs", displayName: "Cold Call Logs", category: "sales_funnel", availableEvents: ["created"], sampleFields: [{ name: "id", type: "serial" }, { name: "prospectId", type: "integer" }, { name: "callerId", type: "text" }, { name: "outcome", type: "text" }, { name: "duration", type: "integer" }, { name: "notes", type: "text" }] },
    { tableName: "meeting_prospects", displayName: "Meeting Prospects", category: "sales_funnel", availableEvents: ["created", "updated", "deleted"], sampleFields: [{ name: "id", type: "serial" }, { name: "contactId", type: "integer" }, { name: "companyId", type: "integer" }, { name: "meetingType", type: "text" }, { name: "status", type: "text" }] },
    { tableName: "meeting_logs", displayName: "Meeting Logs", category: "sales_funnel", availableEvents: ["created"], sampleFields: [{ name: "id", type: "serial" }, { name: "prospectId", type: "integer" }, { name: "repId", type: "text" }, { name: "meetingType", type: "text" }, { name: "outcome", type: "text" }, { name: "duration", type: "integer" }] },
    { tableName: "ecommerce_stores", displayName: "E-commerce Stores", category: "ecommerce", availableEvents: ["created", "updated", "deleted"], sampleFields: [{ name: "id", type: "serial" }, { name: "name", type: "text" }, { name: "platform", type: "text" }, { name: "domain", type: "text" }, { name: "isActive", type: "boolean" }] },
    { tableName: "ecommerce_products", displayName: "E-commerce Products", category: "ecommerce", availableEvents: ["created", "updated", "deleted"], sampleFields: [{ name: "id", type: "serial" }, { name: "storeId", type: "integer" }, { name: "title", type: "text" }, { name: "price", type: "text" }, { name: "sku", type: "text" }, { name: "inventoryQuantity", type: "integer" }] },
    { tableName: "ecommerce_orders", displayName: "E-commerce Orders", category: "ecommerce", availableEvents: ["created", "updated"], sampleFields: [{ name: "id", type: "serial" }, { name: "storeId", type: "integer" }, { name: "orderNumber", type: "text" }, { name: "totalPrice", type: "text" }, { name: "status", type: "text" }, { name: "customerEmail", type: "text" }] },
    { tableName: "abandoned_carts", displayName: "Abandoned Carts", category: "ecommerce", availableEvents: ["created", "updated"], sampleFields: [{ name: "id", type: "serial" }, { name: "storeId", type: "integer" }, { name: "customerEmail", type: "text" }, { name: "totalPrice", type: "text" }, { name: "recoveryStatus", type: "text" }] },
    { tableName: "email_messages", displayName: "Email Messages", category: "communication", availableEvents: ["created", "updated"], sampleFields: [{ name: "id", type: "serial" }, { name: "subject", type: "text" }, { name: "fromEmail", type: "text" }, { name: "toEmail", type: "text" }, { name: "status", type: "text" }, { name: "direction", type: "text" }] },
    { tableName: "call_records", displayName: "Call Records", category: "communication", availableEvents: ["created"], sampleFields: [{ name: "id", type: "serial" }, { name: "direction", type: "text" }, { name: "fromNumber", type: "text" }, { name: "toNumber", type: "text" }, { name: "duration", type: "integer" }, { name: "outcome", type: "text" }] },
    { tableName: "tags", displayName: "Tags", category: "system", availableEvents: ["created", "deleted"], sampleFields: [{ name: "id", type: "serial" }, { name: "name", type: "text" }, { name: "color", type: "text" }] },
    { tableName: "rss_articles", displayName: "RSS Articles", category: "system", availableEvents: ["created"], sampleFields: [{ name: "id", type: "serial" }, { name: "title", type: "text" }, { name: "url", type: "text" }, { name: "summary", type: "text" }, { name: "feedId", type: "integer" }] },
  ];

  return Promise.all(entries.map(e => storage.upsertTableRegistry(e)));
}
