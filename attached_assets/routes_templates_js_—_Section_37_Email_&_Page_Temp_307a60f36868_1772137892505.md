# routes/templates.js — Section 37: Email & Page Templates

## Section 37 — Email & Landing Page Templates

File: `routes/templates.js`

Mount in `server.js`: `app.use('/templates', require('./routes/templates'))`

```jsx
const express = require('express');
const router = express.Router();
const db = require('../db');
const { v4: uuidv4 } = require('uuid');

db.exec(`
  CREATE TABLE IF NOT EXISTS templates (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    type TEXT NOT NULL,
    category TEXT,
    subject TEXT,
    body TEXT,
    preview_text TEXT,
    thumbnail_url TEXT,
    variables TEXT,
    is_public INTEGER DEFAULT 0,
    owner_id TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS template_versions (
    id TEXT PRIMARY KEY,
    template_id TEXT NOT NULL,
    version INTEGER NOT NULL,
    subject TEXT,
    body TEXT,
    saved_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(template_id) REFERENCES templates(id) ON DELETE CASCADE
  );
  CREATE TABLE IF NOT EXISTS template_usage (
    id TEXT PRIMARY KEY,
    template_id TEXT NOT NULL,
    used_in_type TEXT,
    used_in_id TEXT,
    used_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// ── CREATE TEMPLATE
// POST /templates
// Body: { name, type, category, subject, body, preview_text, variables, is_public, owner_id }
// type: 'email' | 'landing_page' | 'sms' | 'push'
router.post('/', (req, res) => {
  const { name, type, category, subject, body, preview_text, thumbnail_url, variables, is_public = false, owner_id } = req.body;
  if (!name || !type) return res.status(400).json({ error: 'name and type required' });
  const id = uuidv4();
  db.prepare(`
    INSERT INTO templates (id, name, type, category, subject, body, preview_text, thumbnail_url, variables, is_public, owner_id)
    VALUES (?,?,?,?,?,?,?,?,?,?,?)
  `).run(id, name, type, category||null, subject||null, body||null, preview_text||null,
    thumbnail_url||null, variables ? JSON.stringify(variables) : null, is_public ? 1 : 0, owner_id||null);
  // Save initial version
  db.prepare(`INSERT INTO template_versions (id, template_id, version, subject, body) VALUES (?,?,?,?,?)`)
    .run(uuidv4(), id, 1, subject||null, body||null);
  res.status(201).json({ id, name, type });
});

// ── LIST TEMPLATES
router.get('/', (req, res) => {
  const { type, category, is_public, owner_id, search } = req.query;
  let q = 'SELECT id, name, type, category, subject, preview_text, thumbnail_url, is_public, owner_id, created_at, updated_at FROM templates WHERE 1=1';
  const p = [];
  if (type)      { q += ' AND type=?';      p.push(type); }
  if (category)  { q += ' AND category=?';  p.push(category); }
  if (is_public !== undefined) { q += ' AND is_public=?'; p.push(is_public === 'true' ? 1 : 0); }
  if (owner_id)  { q += ' AND owner_id=?';  p.push(owner_id); }
  if (search)    { q += ' AND name LIKE ?';  p.push(`%${search}%`); }
  res.json({ templates: db.prepare(q + ' ORDER BY updated_at DESC').all(...p) });
});

// ── GET TEMPLATE
router.get('/:id', (req, res) => {
  const t = db.prepare('SELECT * FROM templates WHERE id=?').get(req.params.id);
  if (!t) return res.status(404).json({ error: 'Template not found' });
  const usage_count = db.prepare('SELECT COUNT(*) AS cnt FROM template_usage WHERE template_id=?').get(req.params.id).cnt;
  res.json({ ...t, variables: t.variables ? JSON.parse(t.variables) : [], usage_count });
});

// ── UPDATE TEMPLATE
router.patch('/:id', (req, res) => {
  const t = db.prepare('SELECT * FROM templates WHERE id=?').get(req.params.id);
  if (!t) return res.status(404).json({ error: 'Template not found' });
  const { name, category, subject, body, preview_text, thumbnail_url, variables, is_public } = req.body;
  db.prepare(`UPDATE templates SET
    name=COALESCE(?,name), category=COALESCE(?,category),
    subject=COALESCE(?,subject), body=COALESCE(?,body),
    preview_text=COALESCE(?,preview_text), thumbnail_url=COALESCE(?,thumbnail_url),
    variables=COALESCE(?,variables), is_public=COALESCE(?,is_public),
    updated_at=CURRENT_TIMESTAMP WHERE id=?`)
    .run(name||null, category||null, subject||null, body||null, preview_text||null,
      thumbnail_url||null, variables ? JSON.stringify(variables) : null,
      is_public !== undefined ? (is_public ? 1 : 0) : null, req.params.id);
  // Save new version
  const maxVer = db.prepare('SELECT COALESCE(MAX(version),0) AS mx FROM template_versions WHERE template_id=?').get(req.params.id).mx;
  db.prepare('INSERT INTO template_versions (id, template_id, version, subject, body) VALUES (?,?,?,?,?)')
    .run(uuidv4(), req.params.id, maxVer + 1, subject || t.subject, body || t.body);
  res.json(db.prepare('SELECT * FROM templates WHERE id=?').get(req.params.id));
});

// ── DELETE TEMPLATE
router.delete('/:id', (req, res) => {
  if (db.prepare('DELETE FROM templates WHERE id=?').run(req.params.id).changes === 0)
    return res.status(404).json({ error: 'Template not found' });
  res.json({ success: true });
});

// ── DUPLICATE TEMPLATE
router.post('/:id/duplicate', (req, res) => {
  const t = db.prepare('SELECT * FROM templates WHERE id=?').get(req.params.id);
  if (!t) return res.status(404).json({ error: 'Template not found' });
  const newId = uuidv4();
  db.prepare(`INSERT INTO templates (id, name, type, category, subject, body, preview_text, thumbnail_url, variables, is_public, owner_id)
    VALUES (?,?,?,?,?,?,?,?,?,?,?)`)
    .run(newId, `${t.name} (Copy)`, t.type, t.category, t.subject, t.body, t.preview_text,
      t.thumbnail_url, t.variables, 0, t.owner_id);
  db.prepare('INSERT INTO template_versions (id, template_id, version, subject, body) VALUES (?,?,?,?,?)')
    .run(uuidv4(), newId, 1, t.subject, t.body);
  res.status(201).json({ id: newId, name: `${t.name} (Copy)`, type: t.type });
});

// ── PREVIEW — RENDER VARIABLES INTO TEMPLATE
// POST /templates/:id/preview  Body: { variables: { first_name: 'John', ... } }
router.post('/:id/preview', (req, res) => {
  const t = db.prepare('SELECT * FROM templates WHERE id=?').get(req.params.id);
  if (!t) return res.status(404).json({ error: 'Template not found' });
  const vars = req.body.variables || {};
  let rendered_subject = t.subject || '';
  let rendered_body    = t.body    || '';
  Object.entries(vars).forEach(([key, val]) => {
    const re = new RegExp(`\\{\\{\\s*${key}\\s*\\}\\}`, 'g');
    rendered_subject = rendered_subject.replace(re, String(val));
    rendered_body    = rendered_body.replace(re, String(val));
  });
  res.json({ template_id: req.params.id, rendered_subject, rendered_body });
});

// ── VARIABLE EXTRACTION — detect  varName  placeholders in body/subject
router.get('/:id/variables', (req, res) => {
  const t = db.prepare('SELECT subject, body FROM templates WHERE id=?').get(req.params.id);
  if (!t) return res.status(404).json({ error: 'Template not found' });
  const combined = `${t.subject || ''} ${t.body || ''}`;
  const matches = [...combined.matchAll(/\{\{\s*(\w+)\s*\}\}/g)].map(m => m[1]);
  const unique = [...new Set(matches)];
  res.json({ template_id: req.params.id, variables: unique });
});

// ── VERSION HISTORY
router.get('/:id/versions', (req, res) => {
  const versions = db.prepare('SELECT * FROM template_versions WHERE template_id=? ORDER BY version DESC').all(req.params.id);
  res.json({ template_id: req.params.id, versions });
});

// ── RESTORE VERSION
router.post('/:id/versions/:versionId/restore', (req, res) => {
  const ver = db.prepare('SELECT * FROM template_versions WHERE id=? AND template_id=?').get(req.params.versionId, req.params.id);
  if (!ver) return res.status(404).json({ error: 'Version not found' });
  const t = db.prepare('SELECT * FROM templates WHERE id=?').get(req.params.id);
  // Save current as new version before restoring
  const maxVer = db.prepare('SELECT COALESCE(MAX(version),0) AS mx FROM template_versions WHERE template_id=?').get(req.params.id).mx;
  db.prepare('INSERT INTO template_versions (id, template_id, version, subject, body) VALUES (?,?,?,?,?)')
    .run(uuidv4(), req.params.id, maxVer + 1, t.subject, t.body);
  db.prepare('UPDATE templates SET subject=?, body=?, updated_at=CURRENT_TIMESTAMP WHERE id=?')
    .run(ver.subject, ver.body, req.params.id);
  res.json({ template_id: req.params.id, restored_version: ver.version });
});

// ── RECORD USAGE
// POST /templates/:id/usage  Body: { used_in_type, used_in_id }
router.post('/:id/usage', (req, res) => {
  const { used_in_type, used_in_id } = req.body;
  db.prepare('INSERT INTO template_usage (id, template_id, used_in_type, used_in_id) VALUES (?,?,?,?)')
    .run(uuidv4(), req.params.id, used_in_type||null, used_in_id||null);
  res.json({ recorded: true });
});

module.exports = router;
```