# routes/documents.js — Section 17: Documents

## Section 17 — Documents

File: `routes/documents.js`

Mount in `server.js`: `app.use('/documents', require('./routes/documents'))`

```jsx
const express = require('express');
const router = express.Router();
const db = require('../db');
const { v4: uuidv4 } = require('uuid');

db.exec(`
  CREATE TABLE IF NOT EXISTS documents (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    content TEXT,
    status TEXT DEFAULT 'draft',
    owner_id TEXT,
    template INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS document_associations (
    id TEXT PRIMARY KEY,
    document_id TEXT NOT NULL,
    object_type TEXT NOT NULL,
    object_id TEXT NOT NULL,
    FOREIGN KEY(document_id) REFERENCES documents(id) ON DELETE CASCADE
  );
  CREATE TABLE IF NOT EXISTS document_views (
    id TEXT PRIMARY KEY,
    document_id TEXT NOT NULL,
    viewer_email TEXT,
    viewed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    duration_seconds INTEGER DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS document_signatures (
    id TEXT PRIMARY KEY,
    document_id TEXT NOT NULL,
    signer_name TEXT NOT NULL,
    signer_email TEXT NOT NULL,
    status TEXT DEFAULT 'pending',
    signed_at DATETIME,
    FOREIGN KEY(document_id) REFERENCES documents(id) ON DELETE CASCADE
  );
`);

// ── CREATE DOCUMENT ───────────────────────────────────────────────────────────
// POST /documents
router.post('/', (req, res) => {
  const { title, content, owner_id, template = false } = req.body;
  if (!title) return res.status(400).json({ error: 'title is required' });
  const id = uuidv4();
  db.prepare(
    `INSERT INTO documents (id, title, content, owner_id, template) VALUES (?, ?, ?, ?, ?)`
  ).run(id, title, content || null, owner_id || null, template ? 1 : 0);
  res.status(201).json({ id, title, content, owner_id, template, status: 'draft' });
});

// ── LIST DOCUMENTS ────────────────────────────────────────────────────────────
// GET /documents
router.get('/', (req, res) => {
  const { status, template, owner_id, search } = req.query;
  let query = 'SELECT * FROM documents WHERE 1=1';
  const params = [];
  if (status) { query += ' AND status = ?'; params.push(status); }
  if (template !== undefined) { query += ' AND template = ?'; params.push(template === 'true' ? 1 : 0); }
  if (owner_id) { query += ' AND owner_id = ?'; params.push(owner_id); }
  if (search) { query += ' AND title LIKE ?'; params.push(`%${search}%`); }
  query += ' ORDER BY updated_at DESC';
  const docs = db.prepare(query).all(...params);
  res.json({ documents: docs, total: docs.length });
});

// ── GET DOCUMENT ──────────────────────────────────────────────────────────────
// GET /documents/:id
router.get('/:id', (req, res) => {
  const doc = db.prepare('SELECT * FROM documents WHERE id = ?').get(req.params.id);
  if (!doc) return res.status(404).json({ error: 'Document not found' });
  const associations = db.prepare(
    'SELECT * FROM document_associations WHERE document_id = ?'
  ).all(req.params.id);
  const signatures = db.prepare(
    'SELECT * FROM document_signatures WHERE document_id = ?'
  ).all(req.params.id);
  const view_count = db.prepare(
    'SELECT COUNT(*) AS cnt FROM document_views WHERE document_id = ?'
  ).get(req.params.id).cnt;
  res.json({ ...doc, associations, signatures, view_count });
});

// ── UPDATE DOCUMENT ───────────────────────────────────────────────────────────
// PATCH /documents/:id
router.patch('/:id', (req, res) => {
  const { title, content, status } = req.body;
  const info = db.prepare(`
    UPDATE documents SET
      title = COALESCE(?, title),
      content = COALESCE(?, content),
      status = COALESCE(?, status),
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(title || null, content || null, status || null, req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: 'Document not found' });
  res.json(db.prepare('SELECT * FROM documents WHERE id = ?').get(req.params.id));
});

// ── DELETE DOCUMENT ───────────────────────────────────────────────────────────
// DELETE /documents/:id
router.delete('/:id', (req, res) => {
  const info = db.prepare('DELETE FROM documents WHERE id = ?').run(req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: 'Document not found' });
  res.json({ success: true });
});

// ── DUPLICATE / CREATE FROM TEMPLATE ──────────────────────────────────────────
// POST /documents/:id/duplicate
router.post('/:id/duplicate', (req, res) => {
  const source = db.prepare('SELECT * FROM documents WHERE id = ?').get(req.params.id);
  if (!source) return res.status(404).json({ error: 'Document not found' });
  const id = uuidv4();
  const title = req.body.title || `${source.title} (Copy)`;
  db.prepare(
    `INSERT INTO documents (id, title, content, owner_id, template) VALUES (?, ?, ?, ?, 0)`
  ).run(id, title, source.content, req.body.owner_id || source.owner_id);
  res.status(201).json({ id, title, content: source.content, status: 'draft', source_id: source.id });
});

// ── ASSOCIATE TO OBJECT ────────────────────────────────────────────────────────
// POST /documents/:id/associate
// Body: { object_type, object_id }
router.post('/:id/associate', (req, res) => {
  const { object_type, object_id } = req.body;
  if (!object_type || !object_id) return res.status(400).json({ error: 'object_type and object_id required' });
  // Prevent duplicate association
  const existing = db.prepare(
    'SELECT * FROM document_associations WHERE document_id = ? AND object_type = ? AND object_id = ?'
  ).get(req.params.id, object_type, object_id);
  if (existing) return res.status(409).json({ error: 'Association already exists', association: existing });
  const id = uuidv4();
  db.prepare(
    `INSERT INTO document_associations (id, document_id, object_type, object_id) VALUES (?, ?, ?, ?)`
  ).run(id, req.params.id, object_type, object_id);
  res.status(201).json({ id, document_id: req.params.id, object_type, object_id });
});

// ── REMOVE ASSOCIATION ─────────────────────────────────────────────────────────
// DELETE /documents/:id/associate
router.delete('/:id/associate', (req, res) => {
  const { object_type, object_id } = req.body;
  const info = db.prepare(
    'DELETE FROM document_associations WHERE document_id = ? AND object_type = ? AND object_id = ?'
  ).run(req.params.id, object_type, object_id);
  if (info.changes === 0) return res.status(404).json({ error: 'Association not found' });
  res.json({ success: true });
});

// ── TRACK VIEW ─────────────────────────────────────────────────────────────────
// POST /documents/:id/track-view
// Body: { viewer_email, duration_seconds }
router.post('/:id/track-view', (req, res) => {
  const { viewer_email, duration_seconds = 0 } = req.body;
  const id = uuidv4();
  db.prepare(
    `INSERT INTO document_views (id, document_id, viewer_email, duration_seconds) VALUES (?, ?, ?, ?)`
  ).run(id, req.params.id, viewer_email || null, duration_seconds);
  res.status(201).json({ id, document_id: req.params.id, viewer_email, duration_seconds });
});

// ── VIEW ANALYTICS ─────────────────────────────────────────────────────────────
// GET /documents/:id/analytics
router.get('/:id/analytics', (req, res) => {
  const views = db.prepare('SELECT * FROM document_views WHERE document_id = ? ORDER BY viewed_at DESC').all(req.params.id);
  const total_views = views.length;
  const unique_viewers = new Set(views.map(v => v.viewer_email).filter(Boolean)).size;
  const avg_duration = total_views > 0
    ? (views.reduce((s, v) => s + v.duration_seconds, 0) / total_views).toFixed(1)
    : 0;
  res.json({ document_id: req.params.id, total_views, unique_viewers, avg_duration_seconds: avg_duration, views });
});

// ── REQUEST SIGNATURE ──────────────────────────────────────────────────────────
// POST /documents/:id/request-signature
// Body: { signer_name, signer_email }
router.post('/:id/request-signature', (req, res) => {
  const { signer_name, signer_email } = req.body;
  if (!signer_name || !signer_email) return res.status(400).json({ error: 'signer_name and signer_email required' });
  const id = uuidv4();
  db.prepare(
    `INSERT INTO document_signatures (id, document_id, signer_name, signer_email) VALUES (?, ?, ?, ?)`
  ).run(id, req.params.id, signer_name, signer_email);
  res.status(201).json({ id, document_id: req.params.id, signer_name, signer_email, status: 'pending' });
});

// ── MARK SIGNED ────────────────────────────────────────────────────────────────
// POST /documents/signatures/:signatureId/sign
router.post('/signatures/:signatureId/sign', (req, res) => {
  const info = db.prepare(
    `UPDATE document_signatures SET status = 'signed', signed_at = CURRENT_TIMESTAMP WHERE id = ?`
  ).run(req.params.signatureId);
  if (info.changes === 0) return res.status(404).json({ error: 'Signature request not found' });
  res.json({ signature_id: req.params.signatureId, status: 'signed' });
});

// ── PUBLISH / SEND DOCUMENT ────────────────────────────────────────────────────
// POST /documents/:id/publish
router.post('/:id/publish', (req, res) => {
  const info = db.prepare(
    `UPDATE documents SET status = 'published', updated_at = CURRENT_TIMESTAMP WHERE id = ?`
  ).run(req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: 'Document not found' });
  // In production: generate shareable link, send email, etc.
  const share_url = `https://your-domain.com/doc/${req.params.id}`;
  res.json({ document_id: req.params.id, status: 'published', share_url });
});

module.exports = router;
```