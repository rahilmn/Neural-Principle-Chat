# routes/associations.js — Section 5

Covers **Section 5** — associating contacts to companies, contacts to deals, companies to deals, association labels, removal, and cross-object timeline activities.

```jsx
// routes/associations.js
const express = require('express');
const router = express.Router();
const db = require('../db');
const { v4: uuidv4 } = require('uuid');

// ── § 5.1  Associate a Contact to a Company ───────────────
// POST /associations
// Body: { from_type, from_id, to_type, to_id, label }
router.post('/', (req, res) => {
  const { from_type, from_id, to_type, to_id, label } = req.body;
  if (!from_type || !from_id || !to_type || !to_id) {
    return res.status(400).json({ error: 'from_type, from_id, to_type, to_id required' });
  }

  // prevent duplicate associations
  const existing = db.prepare(`
    SELECT id FROM associations
    WHERE from_type=? AND from_id=? AND to_type=? AND to_id=?
  `).get(from_type, from_id, to_type, to_id);

  if (existing) {
    if (label) {
      db.prepare(`UPDATE associations SET label=? WHERE id=?`).run(label, existing.id);
    }
    return res.json({ id: existing.id, updated_label: !!label });
  }

  const id = uuidv4();
  db.prepare(`
    INSERT INTO associations (id, from_type, from_id, to_type, to_id, label)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(id, from_type, from_id, to_type, to_id, label || null);

  res.status(201).json({ id });
});

// ── § 5.2  Auto-associate Contact ↔ Company by Email Domain
// This is triggered automatically on POST /contacts — see contacts.js
// POST /associations/auto-by-domain
// Body: { contact_id }
router.post('/auto-by-domain', (req, res) => {
  const contact = db.prepare('SELECT * FROM contacts WHERE id=?').get(req.body.contact_id);
  if (!contact?.email) return res.status(404).json({ error: 'contact_not_found' });

  const domain = contact.email.split('@')[1];
  const company = db.prepare('SELECT id FROM companies WHERE domain=?').get(domain);
  if (!company) return res.json({ associated: false, reason: 'no_company_with_domain' });

  const existing = db.prepare(`SELECT id FROM associations WHERE from_type='contact' AND from_id=? AND to_type='company' AND to_id=?`)
    .get(contact.id, company.id);

  if (!existing) {
    db.prepare(`INSERT INTO associations (id, from_type, from_id, to_type, to_id) VALUES (?, 'contact', ?, 'company', ?)`)
      .run(uuidv4(), contact.id, company.id);
  }

  res.json({ associated: true, company_id: company.id });
});

// ── § 5.3  Get associations for a record ─────────────────
// GET /associations?from_type=contact&from_id=xxx
// GET /associations?to_type=company&to_id=xxx
router.get('/', (req, res) => {
  const { from_type, from_id, to_type, to_id } = req.query;
  let query = 'SELECT * FROM associations WHERE 1=1';
  const params = [];
  if (from_type) { query += ' AND from_type=?'; params.push(from_type); }
  if (from_id) { query += ' AND from_id=?'; params.push(from_id); }
  if (to_type) { query += ' AND to_type=?'; params.push(to_type); }
  if (to_id) { query += ' AND to_id=?'; params.push(to_id); }
  res.json(db.prepare(query).all(...params));
});

// ── § 5.5  Add / Update Association Label ────────────────
// PATCH /associations/:id/label
// Body: { label: 'Advisor'|'Decision Maker'|'Billing Contact'|... }
router.patch('/:id/label', (req, res) => {
  const { label } = req.body;
  db.prepare('UPDATE associations SET label=? WHERE id=?').run(label, req.params.id);
  res.json({ label });
});

// ── § 5.6  Remove an Association ─────────────────────────
// DELETE /associations/:id
router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM associations WHERE id=?').run(req.params.id);
  res.json({ deleted: true });
});

// DELETE /associations?from_type=&from_id=&to_type=&to_id=
router.delete('/', (req, res) => {
  const { from_type, from_id, to_type, to_id } = req.query;
  if (!from_type || !from_id || !to_type || !to_id) return res.status(400).json({ error: 'all params required' });
  db.prepare(`DELETE FROM associations WHERE from_type=? AND from_id=? AND to_type=? AND to_id=?`)
    .run(from_type, from_id, to_type, to_id);
  res.json({ deleted: true });
});

// ── § 5.7  Cross-Object Timeline Activities ───────────────
// GET /associations/timeline/:type/:id
// Returns all activities across associated records for a given entity
router.get('/timeline/:type/:id', (req, res) => {
  const { type, id } = req.params;

  // get all associated IDs
  const assocIds = db.prepare(`
    SELECT from_id, from_type, to_id, to_type FROM associations
    WHERE (from_type=? AND from_id=?) OR (to_type=? AND to_id=?)
  `).all(type, id, type, id);

  // collect all related record IDs
  const contactIds = new Set();
  const dealIds = new Set();
  const companyIds = new Set();

  if (type === 'contact') contactIds.add(id);
  if (type === 'deal') dealIds.add(id);
  if (type === 'company') companyIds.add(id);

  for (const a of assocIds) {
    const addId = (t, i) => {
      if (t === 'contact') contactIds.add(i);
      if (t === 'deal') dealIds.add(i);
      if (t === 'company') companyIds.add(i);
    };
    addId(a.from_type, a.from_id);
    addId(a.to_type, a.to_id);
  }

  // query all activities across linked records
  let activities = [];
  if (contactIds.size) {
    const ph = [...contactIds].map(() => '?').join(',');
    activities.push(...db.prepare(`SELECT * FROM activities WHERE linked_contact_id IN (${ph})`).all(...contactIds));
  }
  if (dealIds.size) {
    const ph = [...dealIds].map(() => '?').join(',');
    activities.push(...db.prepare(`SELECT * FROM activities WHERE linked_deal_id IN (${ph})`).all(...dealIds));
  }
  if (companyIds.size) {
    const ph = [...companyIds].map(() => '?').join(',');
    activities.push(...db.prepare(`SELECT * FROM activities WHERE linked_company_id IN (${ph})`).all(...companyIds));
  }

  // deduplicate and sort
  const seen = new Set();
  activities = activities.filter(a => { if (seen.has(a.id)) return false; seen.add(a.id); return true; });
  activities.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

  res.json(activities);
});

module.exports = router;
```