# routes/lists.js — Sections 13, 26

Covers **Section 13** (HubSpot Lists & Segmentation) and **Section 26** (Apollo Lists) — static lists, active/smart lists, add/remove members, bulk actions.

```jsx
// routes/lists.js
const express = require('express');
const router = express.Router();
const db = require('../db');
const { v4: uuidv4 } = require('uuid');

// ── § 13.1 / 26.1  Create a Static List ──────────────────
// POST /lists
// Body: { name, type: 'static'|'active', filter_criteria (for active) }
router.post('/', (req, res) => {
  const { name, type = 'static', filter_criteria } = req.body;
  if (!name) return res.status(400).json({ error: 'name required' });
  const id = uuidv4();

  try { db.exec(`ALTER TABLE lists ADD COLUMN filter_criteria TEXT`); } catch (_) {}

  db.prepare(`INSERT INTO lists (id,name,type,filter_criteria) VALUES (?,?,?,?)`)
    .run(id, name, type, filter_criteria ? JSON.stringify(filter_criteria) : null);
  res.status(201).json({ id });
});

// GET /lists
router.get('/', (req, res) => {
  const lists = db.prepare('SELECT * FROM lists').all();
  const result = lists.map(l => ({
    ...l,
    member_count: db.prepare('SELECT COUNT(*) AS c FROM list_members WHERE list_id=?').get(l.id)?.c || 0
  }));
  res.json(result);
});

// GET /lists/:id
router.get('/:id', (req, res) => {
  const list = db.prepare('SELECT * FROM lists WHERE id=?').get(req.params.id);
  if (!list) return res.status(404).json({ error: 'not_found' });
  const members = db.prepare(`
    SELECT c.* FROM contacts c
    JOIN list_members lm ON lm.contact_id=c.id AND lm.list_id=?
  `).all(req.params.id);
  res.json({ ...list, members });
});

// PATCH /lists/:id
router.patch('/:id', (req, res) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: 'no_fields' });
  db.prepare('UPDATE lists SET name=? WHERE id=?').run(name, req.params.id);
  res.json({ updated: true });
});

// DELETE /lists/:id
router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM list_members WHERE list_id=?').run(req.params.id);
  db.prepare('DELETE FROM lists WHERE id=?').run(req.params.id);
  res.json({ deleted: true });
});

// ── § 13.3 / 26.2  Add Contacts to a List ────────────────
// POST /lists/:id/members
// Body: { contact_ids: [] }
router.post('/:id/members', (req, res) => {
  const { contact_ids = [] } = req.body;
  let added = 0;
  for (const contact_id of contact_ids) {
    try {
      db.prepare(`INSERT OR IGNORE INTO list_members (list_id,contact_id) VALUES (?,?)`)
        .run(req.params.id, contact_id);
      added++;
    } catch (_) {}
  }
  res.json({ added });
});

// ── § 13.3 / 26.3  Remove Contacts from a List ───────────
// DELETE /lists/:id/members
// Body: { contact_ids: [] }
router.delete('/:id/members', (req, res) => {
  const { contact_ids = [] } = req.body;
  const ph = contact_ids.map(() => '?').join(',');
  if (ph) {
    db.prepare(`DELETE FROM list_members WHERE list_id=? AND contact_id IN (${ph})`)
      .run(req.params.id, ...contact_ids);
  }
  res.json({ removed: contact_ids.length });
});

// ── § 13.2  Smart / Active List — Evaluate Members ────────
// POST /lists/:id/evaluate
// Applies stored filter_criteria to re-sync list members
router.post('/:id/evaluate', (req, res) => {
  const list = db.prepare('SELECT * FROM lists WHERE id=?').get(req.params.id);
  if (!list) return res.status(404).json({ error: 'not_found' });
  if (list.type !== 'active') return res.status(400).json({ error: 'only_active_lists' });

  const criteria = list.filter_criteria ? JSON.parse(list.filter_criteria) : null;
  if (!criteria) return res.json({ evaluated: true, matched: 0 });

  // Basic filter: { field, operator: 'eq'|'contains'|'gt'|'lt', value }
  let query = 'SELECT id FROM contacts WHERE 1=1';
  const params = [];
  const { field, operator, value } = criteria;
  if (field && value !== undefined) {
    if (operator === 'eq')       { query += ` AND ${field}=?`;       params.push(value); }
    if (operator === 'contains') { query += ` AND ${field} LIKE ?`;  params.push(`%${value}%`); }
    if (operator === 'gt')       { query += ` AND ${field} > ?`;     params.push(value); }
    if (operator === 'lt')       { query += ` AND ${field} < ?`;     params.push(value); }
  }

  const matched = db.prepare(query).all(...params);

  // clear and re-populate
  db.prepare('DELETE FROM list_members WHERE list_id=?').run(req.params.id);
  for (const c of matched) {
    db.prepare(`INSERT OR IGNORE INTO list_members (list_id,contact_id) VALUES (?,?)`).run(req.params.id, c.id);
  }

  res.json({ evaluated: true, matched: matched.length });
});

// ── § 26.4  Perform List-Wide Actions ──────────────────────
// POST /lists/:id/actions
// Body: { action: 'enroll_sequence'|'assign_owner'|'export'|'delete_records', payload }
router.post('/:id/actions', (req, res) => {
  const { action, payload } = req.body;
  const members = db.prepare('SELECT contact_id FROM list_members WHERE list_id=?').all(req.params.id);
  const ids = members.map(m => m.contact_id);
  if (!ids.length) return res.json({ affected: 0 });

  const ph = ids.map(() => '?').join(',');

  if (action === 'assign_owner') {
    db.prepare(`UPDATE contacts SET owner_id=? WHERE id IN (${ph})`).run(payload.owner_id, ...ids);
  } else if (action === 'delete_records') {
    db.prepare(`DELETE FROM contacts WHERE id IN (${ph})`).run(...ids);
    db.prepare('DELETE FROM list_members WHERE list_id=?').run(req.params.id);
  } else if (action === 'enroll_sequence') {
    const seq = db.prepare('SELECT id FROM sequences WHERE id=?').get(payload.sequence_id);
    if (!seq) return res.status(404).json({ error: 'sequence_not_found' });
    for (const contact_id of ids) {
      const exists = db.prepare(`SELECT id FROM sequence_enrollments WHERE sequence_id=? AND contact_id=? AND status='active'`)
        .get(payload.sequence_id, contact_id);
      if (!exists) {
        db.prepare(`INSERT INTO sequence_enrollments (id,sequence_id,contact_id,status) VALUES (?,?,?,'active')`)
          .run(uuidv4(), payload.sequence_id, contact_id);
      }
    }
  }

  res.json({ affected: ids.length });
});

module.exports = router;
```