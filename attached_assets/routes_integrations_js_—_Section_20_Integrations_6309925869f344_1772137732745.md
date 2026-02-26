# routes/integrations.js — Section 20: Integrations

## Section 20 — Integrations

File: `routes/integrations.js`

Mount in `server.js`: `app.use('/integrations', require('./routes/integrations'))`

```jsx
const express = require('express');
const router = express.Router();
const db = require('../db');
const { v4: uuidv4 } = require('uuid');

db.exec(`
  CREATE TABLE IF NOT EXISTS integrations (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    type TEXT NOT NULL,
    status TEXT DEFAULT 'disconnected',
    config TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS integration_logs (
    id TEXT PRIMARY KEY,
    integration_id TEXT NOT NULL,
    event TEXT NOT NULL,
    payload TEXT,
    status TEXT DEFAULT 'success',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(integration_id) REFERENCES integrations(id) ON DELETE CASCADE
  );
  CREATE TABLE IF NOT EXISTS webhooks (
    id TEXT PRIMARY KEY,
    integration_id TEXT,
    url TEXT NOT NULL,
    events TEXT NOT NULL,
    secret TEXT,
    active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// ── LIST AVAILABLE INTEGRATION TYPES ─────────────────────────────────────────
// GET /integrations/catalog
router.get('/catalog', (req, res) => {
  res.json({
    catalog: [
      { type: 'gmail',       name: 'Gmail',           category: 'email' },
      { type: 'outlook',     name: 'Outlook',         category: 'email' },
      { type: 'slack',       name: 'Slack',           category: 'messaging' },
      { type: 'zapier',      name: 'Zapier',          category: 'automation' },
      { type: 'stripe',      name: 'Stripe',          category: 'payments' },
      { type: 'quickbooks',  name: 'QuickBooks',      category: 'accounting' },
      { type: 'calendly',    name: 'Calendly',        category: 'scheduling' },
      { type: 'typeform',    name: 'Typeform',        category: 'forms' },
      { type: 'linkedin',    name: 'LinkedIn Sales',  category: 'prospecting' },
      { type: 'clearbit',    name: 'Clearbit',        category: 'enrichment' },
    ]
  });
});

// ── CONNECT INTEGRATION ───────────────────────────────────────────────────────
// POST /integrations/connect
// Body: { name, type, config: { api_key, oauth_token, ... } }
router.post('/connect', (req, res) => {
  const { name, type, config } = req.body;
  if (!name || !type) return res.status(400).json({ error: 'name and type required' });
  const id = uuidv4();
  db.prepare(`
    INSERT INTO integrations (id, name, type, status, config)
    VALUES (?, ?, ?, 'connected', ?)
  `).run(id, name, type, config ? JSON.stringify(config) : null);
  // Log connect event
  db.prepare(`INSERT INTO integration_logs (id, integration_id, event, status) VALUES (?, ?, 'connected', 'success')`)
    .run(uuidv4(), id);
  res.status(201).json({ id, name, type, status: 'connected' });
});

// ── LIST CONNECTED INTEGRATIONS ───────────────────────────────────────────────
// GET /integrations
router.get('/', (req, res) => {
  const { type, status } = req.query;
  let query = 'SELECT id, name, type, status, created_at, updated_at FROM integrations WHERE 1=1';
  const params = [];
  if (type)   { query += ' AND type = ?';   params.push(type); }
  if (status) { query += ' AND status = ?'; params.push(status); }
  const rows = db.prepare(query).all(...params);
  res.json({ integrations: rows, total: rows.length });
});

// ── GET INTEGRATION ───────────────────────────────────────────────────────────
// GET /integrations/:id
router.get('/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM integrations WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Integration not found' });
  const logs = db.prepare(
    'SELECT * FROM integration_logs WHERE integration_id = ? ORDER BY created_at DESC LIMIT 20'
  ).all(req.params.id);
  res.json({
    ...row,
    config: row.config ? JSON.parse(row.config) : null,
    recent_logs: logs
  });
});

// ── UPDATE INTEGRATION CONFIG ─────────────────────────────────────────────────
// PATCH /integrations/:id
router.patch('/:id', (req, res) => {
  const { config, name, status } = req.body;
  const info = db.prepare(`
    UPDATE integrations SET
      name   = COALESCE(?, name),
      status = COALESCE(?, status),
      config = COALESCE(?, config),
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(name || null, status || null, config ? JSON.stringify(config) : null, req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: 'Integration not found' });
  res.json(db.prepare('SELECT id, name, type, status, updated_at FROM integrations WHERE id = ?').get(req.params.id));
});

// ── DISCONNECT INTEGRATION ────────────────────────────────────────────────────
// DELETE /integrations/:id
router.delete('/:id', (req, res) => {
  const info = db.prepare(
    `UPDATE integrations SET status = 'disconnected', config = NULL, updated_at = CURRENT_TIMESTAMP WHERE id = ?`
  ).run(req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: 'Integration not found' });
  db.prepare(`INSERT INTO integration_logs (id, integration_id, event, status) VALUES (?, ?, 'disconnected', 'success')`)
    .run(uuidv4(), req.params.id);
  res.json({ success: true, status: 'disconnected' });
});

// ── TEST INTEGRATION ──────────────────────────────────────────────────────────
// POST /integrations/:id/test
router.post('/:id/test', (req, res) => {
  const row = db.prepare('SELECT * FROM integrations WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Integration not found' });
  // Simulate a ping — in production call the external API here
  const success = row.status === 'connected';
  db.prepare(`INSERT INTO integration_logs (id, integration_id, event, status) VALUES (?, ?, 'test', ?)`)
    .run(uuidv4(), req.params.id, success ? 'success' : 'failed');
  res.json({ integration_id: req.params.id, test: success ? 'passed' : 'failed' });
});

// ── GET INTEGRATION LOGS ──────────────────────────────────────────────────────
// GET /integrations/:id/logs
router.get('/:id/logs', (req, res) => {
  const { limit = 50 } = req.query;
  const logs = db.prepare(
    'SELECT * FROM integration_logs WHERE integration_id = ? ORDER BY created_at DESC LIMIT ?'
  ).all(req.params.id, parseInt(limit));
  res.json({ integration_id: req.params.id, logs, total: logs.length });
});

// ── CREATE WEBHOOK ────────────────────────────────────────────────────────────
// POST /integrations/webhooks
// Body: { url, events: ['deal.created','contact.updated',...], integration_id, secret }
router.post('/webhooks', (req, res) => {
  const { url, events, integration_id, secret } = req.body;
  if (!url || !events) return res.status(400).json({ error: 'url and events required' });
  const id = uuidv4();
  db.prepare(
    `INSERT INTO webhooks (id, integration_id, url, events, secret) VALUES (?, ?, ?, ?, ?)`
  ).run(id, integration_id || null, url, JSON.stringify(events), secret || null);
  res.status(201).json({ id, url, events, active: true });
});

// ── LIST WEBHOOKS ─────────────────────────────────────────────────────────────
// GET /integrations/webhooks
router.get('/webhooks', (req, res) => {
  const rows = db.prepare('SELECT id, integration_id, url, events, active, created_at FROM webhooks').all();
  const hooks = rows.map(r => ({ ...r, events: JSON.parse(r.events), active: !!r.active }));
  res.json({ webhooks: hooks, total: hooks.length });
});

// ── UPDATE WEBHOOK ────────────────────────────────────────────────────────────
// PATCH /integrations/webhooks/:webhookId
router.patch('/webhooks/:webhookId', (req, res) => {
  const { url, events, active } = req.body;
  const info = db.prepare(`
    UPDATE webhooks SET
      url    = COALESCE(?, url),
      events = COALESCE(?, events),
      active = COALESCE(?, active)
    WHERE id = ?
  `).run(
    url || null,
    events ? JSON.stringify(events) : null,
    active !== undefined ? (active ? 1 : 0) : null,
    req.params.webhookId
  );
  if (info.changes === 0) return res.status(404).json({ error: 'Webhook not found' });
  const row = db.prepare('SELECT * FROM webhooks WHERE id = ?').get(req.params.webhookId);
  res.json({ ...row, events: JSON.parse(row.events), active: !!row.active });
});

// ── DELETE WEBHOOK ────────────────────────────────────────────────────────────
// DELETE /integrations/webhooks/:webhookId
router.delete('/webhooks/:webhookId', (req, res) => {
  const info = db.prepare('DELETE FROM webhooks WHERE id = ?').run(req.params.webhookId);
  if (info.changes === 0) return res.status(404).json({ error: 'Webhook not found' });
  res.json({ success: true });
});

// ── DISPATCH WEBHOOK (internal utility) ──────────────────────────────────────
// Called by other route modules to fire webhook events.
// Usage: require('./integrations').dispatchWebhook(db, 'deal.created', payload)
const dispatchWebhook = (dbInstance, event, payload) => {
  const hooks = dbInstance.prepare(
    `SELECT * FROM webhooks WHERE active = 1 AND events LIKE ?`
  ).all(`%"${event}"%`);
  hooks.forEach(hook => {
    // In production: use axios/node-fetch to POST to hook.url with the payload
    // For now we just log it
    dbInstance.prepare(
      `INSERT INTO integration_logs (id, integration_id, event, payload, status) VALUES (?, ?, ?, ?, 'success')`
    ).run(uuidv4(), hook.integration_id || null, event, JSON.stringify(payload));
  });
};

router.dispatchWebhook = dispatchWebhook;

module.exports = router;
```