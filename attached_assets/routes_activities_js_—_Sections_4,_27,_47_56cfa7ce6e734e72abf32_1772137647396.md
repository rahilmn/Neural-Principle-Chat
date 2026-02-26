# routes/activities.js — Sections 4, 27, 47

Covers **Section 4** (HubSpot Activities), **Section 27** (Apollo Activities), and **Section 47** (Pipedrive Activities) — calls, emails, meetings, notes, tasks.

```jsx
// routes/activities.js
const express = require('express');
const router = express.Router();
const db = require('../db');
const { v4: uuidv4 } = require('uuid');

// ── § 4.1 / 47.9  Log a Call ──────────────────────────────
// POST /activities/call
// Body: { outcome, duration, direction, notes, contact_id, company_id, deal_id, recording_url }
router.post('/call', (req, res) => {
  const { outcome, duration, direction = 'outbound', notes, contact_id, company_id, deal_id } = req.body;
  const id = uuidv4();
  db.prepare(`
    INSERT INTO activities (id, type, subject, description, outcome, duration, direction, done, linked_contact_id, linked_company_id, linked_deal_id)
    VALUES (?, 'call', ?, ?, ?, ?, ?, 1, ?, ?, ?)
  `).run(id, notes || 'Call', notes, outcome, duration, direction, contact_id, company_id, deal_id);
  res.status(201).json({ id });
});

// ── § 4.3 / 27.5  Send / Log a One-to-One Email ──────────
// POST /activities/email
// Body: { to, subject, body, contact_id, company_id, deal_id, tracked }
router.post('/email', (req, res) => {
  const { to, subject, body, contact_id, company_id, deal_id, tracked = false } = req.body;
  const id = uuidv4();
  db.prepare(`
    INSERT INTO activities (id, type, subject, description, done, linked_contact_id, linked_company_id, linked_deal_id)
    VALUES (?, 'email', ?, ?, 1, ?, ?, ?)
  `).run(id, subject, body, contact_id, company_id, deal_id);
  res.status(201).json({ id, tracked });
});

// ── § 4.5 / 47.1  Schedule / Log a Meeting ───────────────
// POST /activities/meeting
// Body: { title, start_date, end_date, location, description, attendees, outcome, contact_id, company_id, deal_id, owner_id }
router.post('/meeting', (req, res) => {
  const { title, start_date, end_date, location, description, outcome, contact_id, company_id, deal_id, owner_id } = req.body;
  const id = uuidv4();
  db.prepare(`
    INSERT INTO activities (id, type, subject, description, outcome, due_date, owner_id, linked_contact_id, linked_company_id, linked_deal_id, done)
    VALUES (?, 'meeting', ?, ?, ?, ?, ?, ?, ?, ?, 0)
  `).run(id, title, `${description || ''}\nLocation: ${location || ''}`, outcome, start_date, owner_id, contact_id, company_id, deal_id);
  res.status(201).json({ id });
});

// ── § 4.6 / 27.1 / 47.10  Add a Note ────────────────────
// POST /activities/note
// Body: { text, contact_id, company_id, deal_id, pinned }
router.post('/note', (req, res) => {
  const { text, contact_id, company_id, deal_id } = req.body;
  const id = uuidv4();
  db.prepare(`
    INSERT INTO activities (id, type, subject, description, done, linked_contact_id, linked_company_id, linked_deal_id)
    VALUES (?, 'note', 'Note', ?, 1, ?, ?, ?)
  `).run(id, text, contact_id, company_id, deal_id);
  res.status(201).json({ id });
});

// ── § 4.7 / 27.2 / 47.1  Create a Task ──────────────────
// POST /activities/task
// Body: { subject, type, due_date, priority, owner_id, notes, reminder_mins, contact_id, company_id, deal_id }
router.post('/task', (req, res) => {
  const { subject, type = 'to-do', due_date, priority = 'medium', owner_id, notes, contact_id, company_id, deal_id } = req.body;
  const id = uuidv4();
  db.prepare(`
    INSERT INTO activities (id, type, subject, description, due_date, priority, owner_id, done, linked_contact_id, linked_company_id, linked_deal_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?)
  `).run(id, type, subject, notes, due_date, priority, owner_id, contact_id, company_id, deal_id);
  res.status(201).json({ id });
});

// ── § 4.8 / 27.3 / 47.4  Complete / Update a Task ───────
// PATCH /activities/:id/complete
router.patch('/:id/complete', (req, res) => {
  db.prepare(`UPDATE activities SET done=1 WHERE id=?`).run(req.params.id);
  res.json({ completed: true });
});

// ── § 47.5  Edit an Activity ─────────────────────────────
// PATCH /activities/:id
router.patch('/:id', (req, res) => {
  const activity = db.prepare('SELECT id FROM activities WHERE id=?').get(req.params.id);
  if (!activity) return res.status(404).json({ error: 'not_found' });
  const allowed = ['subject','description','outcome','duration','due_date','priority','owner_id','linked_contact_id','linked_company_id','linked_deal_id'];
  const updates = []; const params = [];
  for (const key of allowed) {
    if (req.body[key] !== undefined) { updates.push(`${key}=?`); params.push(req.body[key]); }
  }
  if (!updates.length) return res.status(400).json({ error: 'no_fields' });
  params.push(req.params.id);
  db.prepare(`UPDATE activities SET ${updates.join(',')} WHERE id=?`).run(...params);
  res.json({ updated: true });
});

// ── § 47.6  Delete an Activity ───────────────────────────
// DELETE /activities/:id
router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM activities WHERE id=?').run(req.params.id);
  res.json({ deleted: true });
});

// ── § 47.2 / 47.3  List Activities (calendar / list view) 
// GET /activities?type=&due_date_from=&due_date_to=&owner_id=&done=&contact_id=&deal_id=
router.get('/', (req, res) => {
  const { type, due_date_from, due_date_to, owner_id, done, contact_id, deal_id, limit = 50, offset = 0 } = req.query;
  let query = 'SELECT * FROM activities WHERE 1=1';
  const params = [];
  if (type) { query += ' AND type=?'; params.push(type); }
  if (due_date_from) { query += ' AND due_date >= ?'; params.push(due_date_from); }
  if (due_date_to) { query += ' AND due_date <= ?'; params.push(due_date_to); }
  if (owner_id) { query += ' AND owner_id=?'; params.push(owner_id); }
  if (done !== undefined) { query += ' AND done=?'; params.push(Number(done)); }
  if (contact_id) { query += ' AND linked_contact_id=?'; params.push(contact_id); }
  if (deal_id) { query += ' AND linked_deal_id=?'; params.push(deal_id); }
  query += ' ORDER BY due_date ASC LIMIT ? OFFSET ?'; params.push(Number(limit), Number(offset));
  res.json(db.prepare(query).all(...params));
});

// ── § 47.8  Create Custom Activity Types ─────────────────
// stored in a simple in-memory or properties table
// POST /activities/types
// Body: { name, icon }
const customTypes = []; // extend to DB as needed
router.post('/types', (req, res) => {
  const { name, icon } = req.body;
  if (!name) return res.status(400).json({ error: 'name required' });
  customTypes.push({ name, icon });
  res.status(201).json({ name, icon });
});

router.get('/types', (req, res) => {
  const defaults = ['call','email','meeting','note','task','deadline'];
  res.json([...defaults.map(n => ({ name: n })), ...customTypes]);
});

// ── § 47.11  Bulk Schedule Activities ────────────────────
// POST /activities/bulk-schedule
// Body: { record_ids, record_type: 'contact'|'deal', activity: { type, subject, due_date, owner_id } }
router.post('/bulk-schedule', (req, res) => {
  const { record_ids, record_type, activity } = req.body;
  const created = [];
  for (const rid of record_ids) {
    const id = uuidv4();
    const contactId = record_type === 'contact' ? rid : null;
    const dealId = record_type === 'deal' ? rid : null;
    db.prepare(`
      INSERT INTO activities (id, type, subject, due_date, owner_id, done, linked_contact_id, linked_deal_id)
      VALUES (?, ?, ?, ?, ?, 0, ?, ?)
    `).run(id, activity.type, activity.subject, activity.due_date, activity.owner_id, contactId, dealId);
    created.push(id);
  }
  res.status(201).json({ created });
});

module.exports = router;
```