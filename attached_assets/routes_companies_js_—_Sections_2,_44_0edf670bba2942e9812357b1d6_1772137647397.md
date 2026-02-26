# routes/companies.js — Sections 2, 44

Covers **Section 2** (HubSpot Company Management) and **Section 44** (Pipedrive Organization Management).

```jsx
// routes/companies.js
const express = require('express');
const router = express.Router();
const db = require('../db');
const { v4: uuidv4 } = require('uuid');

// ── § 2.1 / 44.1  Create Company / Organization ───────────
// POST /companies
// Body: { name, domain, industry, phone, address, owner_id }
router.post('/', (req, res) => {
  const { name, domain, industry, phone, address, owner_id } = req.body;
  if (!name) return res.status(400).json({ error: 'name is required' });

  const id = uuidv4();
  db.prepare(`
    INSERT INTO companies (id, name, domain, industry, phone, address, owner_id)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(id, name, domain, industry, phone, address, owner_id);

  res.status(201).json({ id });
});

// ── § 2.2 / 44.2  View / Open Company Record ──────────────
// GET /companies/:id
router.get('/:id', (req, res) => {
  const company = db.prepare('SELECT * FROM companies WHERE id = ?').get(req.params.id);
  if (!company) return res.status(404).json({ error: 'not_found' });

  const contacts = db.prepare(`
    SELECT c.* FROM contacts c
    JOIN associations a ON a.from_id = c.id AND a.from_type='contact' AND a.to_type='company' AND a.to_id = ?
  `).all(req.params.id);

  const deals = db.prepare(`
    SELECT d.* FROM deals d
    JOIN associations a ON a.from_id = d.id AND a.from_type='deal' AND a.to_type='company' AND a.to_id = ?
  `).all(req.params.id);

  res.json({ ...company, contacts, deals });
});

// ── § 2.2  List / Search Companies ────────────────────────
// GET /companies?q=&industry=&owner_id=
router.get('/', (req, res) => {
  const { q, industry, owner_id, limit = 50, offset = 0 } = req.query;
  let query = 'SELECT * FROM companies WHERE 1=1';
  const params = [];
  if (q) { query += ' AND (name LIKE ? OR domain LIKE ?)'; params.push(`%${q}%`, `%${q}%`); }
  if (industry) { query += ' AND industry = ?'; params.push(industry); }
  if (owner_id) { query += ' AND owner_id = ?'; params.push(owner_id); }
  query += ' LIMIT ? OFFSET ?';
  params.push(Number(limit), Number(offset));
  res.json(db.prepare(query).all(...params));
});

// ── § 2.3 / 44.3  Edit Company Properties ─────────────────
// PATCH /companies/:id
router.patch('/:id', (req, res) => {
  const company = db.prepare('SELECT id FROM companies WHERE id = ?').get(req.params.id);
  if (!company) return res.status(404).json({ error: 'not_found' });

  const allowed = ['name','domain','industry','phone','address','owner_id'];
  const updates = [];
  const params = [];
  for (const key of allowed) {
    if (req.body[key] !== undefined) { updates.push(`${key} = ?`); params.push(req.body[key]); }
  }
  if (updates.length === 0) return res.status(400).json({ error: 'no_valid_fields' });
  updates.push(`updated_at = datetime('now')`);
  params.push(req.params.id);
  db.prepare(`UPDATE companies SET ${updates.join(', ')} WHERE id = ?`).run(...params);
  res.json({ updated: true });
});

// ── § 2.4 / 44.4  Delete Company ──────────────────────────
// DELETE /companies/:id
router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM companies WHERE id = ?').run(req.params.id);
  res.json({ deleted: true });
});

// ── § 2.5 / 44.5  Merge Duplicate Companies ───────────────
// POST /companies/:id/merge
// Body: { duplicate_id }
router.post('/:id/merge', (req, res) => {
  const { duplicate_id } = req.body;
  // re-link associations from duplicate → primary
  db.prepare(`UPDATE associations SET from_id = ? WHERE from_type='company' AND from_id = ?`).run(req.params.id, duplicate_id);
  db.prepare(`UPDATE associations SET to_id = ? WHERE to_type='company' AND to_id = ?`).run(req.params.id, duplicate_id);
  db.prepare(`UPDATE activities SET linked_company_id = ? WHERE linked_company_id = ?`).run(req.params.id, duplicate_id);
  db.prepare('DELETE FROM companies WHERE id = ?').run(duplicate_id);
  res.json({ merged: true, surviving_id: req.params.id });
});

// ── § 2.6  Follow / Unfollow a Company ────────────────────
router.post('/:id/follow', (req, res) => {
  const { user_id } = req.body;
  db.prepare(`INSERT OR IGNORE INTO associations (id, from_type, from_id, to_type, to_id, label) VALUES (?, 'user', ?, 'company', ?, 'follower')`)
    .run(uuidv4(), user_id, req.params.id);
  res.json({ following: true });
});

router.delete('/:id/follow', (req, res) => {
  const { user_id } = req.body;
  db.prepare(`DELETE FROM associations WHERE from_type='user' AND from_id=? AND to_type='company' AND to_id=? AND label='follower'`)
    .run(user_id, req.params.id);
  res.json({ following: false });
});

// ── § 2.7 / 44.8  Bulk Actions on Companies ───────────────
// POST /companies/bulk
// Body: { ids: [], action: 'assign_owner'|'edit_property'|'delete', payload: {} }
router.post('/bulk', (req, res) => {
  const { ids, action, payload } = req.body;
  if (!ids?.length) return res.status(400).json({ error: 'ids_required' });
  const ph = ids.map(() => '?').join(',');

  if (action === 'assign_owner') {
    db.prepare(`UPDATE companies SET owner_id = ? WHERE id IN (${ph})`).run(payload.owner_id, ...ids);
  } else if (action === 'delete') {
    db.prepare(`DELETE FROM companies WHERE id IN (${ph})`).run(...ids);
  } else if (action === 'edit_property') {
    const allowed = ['industry','address','phone'];
    if (!allowed.includes(payload.field)) return res.status(400).json({ error: 'field_not_allowed' });
    db.prepare(`UPDATE companies SET ${payload.field} = ? WHERE id IN (${ph})`).run(payload.value, ...ids);
  } else {
    return res.status(400).json({ error: 'unknown_action' });
  }
  res.json({ affected: ids.length });
});

module.exports = router;
```