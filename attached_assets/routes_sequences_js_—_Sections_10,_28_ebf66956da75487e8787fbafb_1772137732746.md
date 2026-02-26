# routes/sequences.js — Sections 10, 28

Covers **Section 10** (HubSpot Sequences) and **Section 28** (Apollo Sequences) — create, add steps, A/B variants, enroll contacts, unenroll, monitor performance, pause/cancel, and rule-sets.

```jsx
// routes/sequences.js
const express = require('express');
const router = express.Router();
const db = require('../db');
const { v4: uuidv4 } = require('uuid');

// ── § 10.1 / 28.8  Create a Sequence ─────────────────────
// POST /sequences
// Body: { name, steps: [{ type, delay_days, subject, body, variants }], sending_window, randomize }
router.post('/', (req, res) => {
  const { name, steps = [] } = req.body;
  if (!name) return res.status(400).json({ error: 'name required' });
  const id = uuidv4();
  db.prepare(`INSERT INTO sequences (id,name) VALUES (?,?)`).run(id, name);

  for (let i = 0; i < steps.length; i++) {
    const s = steps[i];
    db.prepare(`INSERT INTO sequence_steps (id,sequence_id,step_order,type,delay_days,subject,body) VALUES (?,?,?,?,?,?,?)`)
      .run(uuidv4(), id, i, s.type || 'automated_email', s.delay_days ?? 1, s.subject || '', s.body || '');
  }
  res.status(201).json({ id });
});

// ── § 10.1 / 28.8  Add Step to Sequence ──────────────────
// POST /sequences/:id/steps
// Body: { type, delay_days, subject, body, variants }
router.post('/:id/steps', (req, res) => {
  const { type = 'automated_email', delay_days = 1, subject, body } = req.body;
  const maxOrder = db.prepare('SELECT COALESCE(MAX(step_order),0)+1 AS m FROM sequence_steps WHERE sequence_id=?').get(req.params.id);
  const sid = uuidv4();
  db.prepare(`INSERT INTO sequence_steps (id,sequence_id,step_order,type,delay_days,subject,body) VALUES (?,?,?,?,?,?,?)`)
    .run(sid, req.params.id, maxOrder.m, type, delay_days, subject || '', body || '');
  res.status(201).json({ id: sid });
});

// ── § 10.2 / 28.10  Enroll a Contact in a Sequence ───────
// POST /sequences/:id/enroll
// Body: { contact_id, starting_step }
router.post('/:id/enroll', (req, res) => {
  const { contact_id, starting_step = 0 } = req.body;
  if (!contact_id) return res.status(400).json({ error: 'contact_id required' });

  // check not already enrolled
  const existing = db.prepare(`SELECT id FROM sequence_enrollments WHERE sequence_id=? AND contact_id=? AND status='active'`)
    .get(req.params.id, contact_id);
  if (existing) return res.status(409).json({ error: 'already_enrolled', enrollment_id: existing.id });

  const id = uuidv4();
  db.prepare(`INSERT INTO sequence_enrollments (id,sequence_id,contact_id,current_step,status) VALUES (?,?,?,?,'active')`)
    .run(id, req.params.id, contact_id, starting_step);
  res.status(201).json({ id });
});

// ── § 10.3 / 28.12  Unenroll / Cancel a Contact ──────────
// DELETE /sequences/:id/enroll/:contact_id
router.delete('/:id/enroll/:contact_id', (req, res) => {
  db.prepare(`UPDATE sequence_enrollments SET status='cancelled' WHERE sequence_id=? AND contact_id=?`)
    .run(req.params.id, req.params.contact_id);
  res.json({ unenrolled: true });
});

// ── § 28.12  Pause a Contact's Sequence ──────────────────
// POST /sequences/:id/enroll/:contact_id/pause
router.post('/:id/enroll/:contact_id/pause', (req, res) => {
  db.prepare(`UPDATE sequence_enrollments SET status='paused' WHERE sequence_id=? AND contact_id=?`)
    .run(req.params.id, req.params.contact_id);
  res.json({ paused: true });
});

// POST /sequences/:id/enroll/:contact_id/resume
router.post('/:id/enroll/:contact_id/resume', (req, res) => {
  db.prepare(`UPDATE sequence_enrollments SET status='active' WHERE sequence_id=? AND contact_id=?`)
    .run(req.params.id, req.params.contact_id);
  res.json({ resumed: true });
});

// ── § 28.9  Set Sequence Rules ────────────────────────────
// PATCH /sequences/:id/rules
// Body: { rules: [{ condition, action }] }
router.patch('/:id/rules', (req, res) => {
  try { db.exec(`ALTER TABLE sequences ADD COLUMN rules TEXT DEFAULT '[]'`); } catch (_) {}
  db.prepare(`UPDATE sequences SET rules=? WHERE id=?`)
    .run(JSON.stringify(req.body.rules || []), req.params.id);
  res.json({ rules_set: true });
});

// ── § 28.11  Monitor Sequence Performance ────────────────
// GET /sequences/:id/performance
router.get('/:id/performance', (req, res) => {
  const enrollments = db.prepare(`SELECT * FROM sequence_enrollments WHERE sequence_id=?`).all(req.params.id);
  const byStatus = enrollments.reduce((acc, e) => {
    acc[e.status] = (acc[e.status] || 0) + 1;
    return acc;
  }, {});
  const steps = db.prepare('SELECT * FROM sequence_steps WHERE sequence_id=? ORDER BY step_order ASC').all(req.params.id);
  res.json({ total_enrolled: enrollments.length, by_status: byStatus, steps });
});

// ── § 28.13  Create / Update Email Template (in sequence) ─
// PATCH /sequences/:id/steps/:step_id
// Body: { subject, body, delay_days }
router.patch('/:id/steps/:step_id', (req, res) => {
  const { subject, body, delay_days, type } = req.body;
  const updates = []; const params = [];
  if (subject    !== undefined) { updates.push('subject=?');    params.push(subject); }
  if (body       !== undefined) { updates.push('body=?');       params.push(body); }
  if (delay_days !== undefined) { updates.push('delay_days=?'); params.push(delay_days); }
  if (type       !== undefined) { updates.push('type=?');       params.push(type); }
  if (!updates.length) return res.status(400).json({ error: 'no_fields' });
  params.push(req.params.step_id);
  db.prepare(`UPDATE sequence_steps SET ${updates.join(',')} WHERE id=?`).run(...params);
  res.json({ updated: true });
});

// ── List Sequences ────────────────────────────────────────
// GET /sequences
router.get('/', (req, res) => {
  const seqs = db.prepare('SELECT * FROM sequences').all();
  const result = seqs.map(s => ({
    ...s,
    steps: db.prepare('SELECT * FROM sequence_steps WHERE sequence_id=? ORDER BY step_order ASC').all(s.id)
  }));
  res.json(result);
});

// GET /sequences/:id
router.get('/:id', (req, res) => {
  const seq = db.prepare('SELECT * FROM sequences WHERE id=?').get(req.params.id);
  if (!seq) return res.status(404).json({ error: 'not_found' });
  const steps = db.prepare('SELECT * FROM sequence_steps WHERE sequence_id=? ORDER BY step_order ASC').all(req.params.id);
  res.json({ ...seq, steps });
});

// DELETE /sequences/:id
router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM sequence_steps WHERE sequence_id=?').run(req.params.id);
  db.prepare('DELETE FROM sequence_enrollments WHERE sequence_id=?').run(req.params.id);
  db.prepare('DELETE FROM sequences WHERE id=?').run(req.params.id);
  res.json({ deleted: true });
});

module.exports = router;
```