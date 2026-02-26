# routes/playbooks.js — Section 16: Playbooks

## Section 16 — Playbooks

File: `routes/playbooks.js`

Mount in `server.js`: `app.use('/playbooks', require('./routes/playbooks'))`

```jsx
const express = require('express');
const router = express.Router();
const db = require('../db');
const { v4: uuidv4 } = require('uuid');

// Ensure tables exist
db.exec(`
  CREATE TABLE IF NOT EXISTS playbooks (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    type TEXT DEFAULT 'sales',
    status TEXT DEFAULT 'draft',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS playbook_steps (
    id TEXT PRIMARY KEY,
    playbook_id TEXT NOT NULL,
    step_order INTEGER NOT NULL,
    title TEXT NOT NULL,
    content TEXT,
    step_type TEXT DEFAULT 'task',
    required INTEGER DEFAULT 0,
    FOREIGN KEY(playbook_id) REFERENCES playbooks(id) ON DELETE CASCADE
  );
  CREATE TABLE IF NOT EXISTS playbook_enrollments (
    id TEXT PRIMARY KEY,
    playbook_id TEXT NOT NULL,
    object_type TEXT NOT NULL,
    object_id TEXT NOT NULL,
    current_step INTEGER DEFAULT 1,
    status TEXT DEFAULT 'active',
    enrolled_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    completed_at DATETIME
  );
  CREATE TABLE IF NOT EXISTS playbook_step_completions (
    id TEXT PRIMARY KEY,
    enrollment_id TEXT NOT NULL,
    step_id TEXT NOT NULL,
    completed_by TEXT,
    note TEXT,
    completed_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// ── CREATE PLAYBOOK ──────────────────────────────────────────────────────────
// POST /playbooks
router.post('/', (req, res) => {
  const { name, description, type = 'sales' } = req.body;
  if (!name) return res.status(400).json({ error: 'name is required' });
  const id = uuidv4();
  const stmt = db.prepare(
    `INSERT INTO playbooks (id, name, description, type) VALUES (?, ?, ?, ?)`
  );
  stmt.run(id, name, description || null, type);
  res.status(201).json({ id, name, description, type, status: 'draft' });
});

// ── LIST PLAYBOOKS ───────────────────────────────────────────────────────────
// GET /playbooks
router.get('/', (req, res) => {
  const { type, status } = req.query;
  let query = 'SELECT * FROM playbooks WHERE 1=1';
  const params = [];
  if (type) { query += ' AND type = ?'; params.push(type); }
  if (status) { query += ' AND status = ?'; params.push(status); }
  query += ' ORDER BY created_at DESC';
  const playbooks = db.prepare(query).all(...params);
  res.json({ playbooks, total: playbooks.length });
});

// ── GET PLAYBOOK ─────────────────────────────────────────────────────────────
// GET /playbooks/:id
router.get('/:id', (req, res) => {
  const playbook = db.prepare('SELECT * FROM playbooks WHERE id = ?').get(req.params.id);
  if (!playbook) return res.status(404).json({ error: 'Playbook not found' });
  const steps = db.prepare(
    'SELECT * FROM playbook_steps WHERE playbook_id = ? ORDER BY step_order'
  ).all(req.params.id);
  res.json({ ...playbook, steps });
});

// ── UPDATE PLAYBOOK ──────────────────────────────────────────────────────────
// PATCH /playbooks/:id
router.patch('/:id', (req, res) => {
  const playbook = db.prepare('SELECT * FROM playbooks WHERE id = ?').get(req.params.id);
  if (!playbook) return res.status(404).json({ error: 'Playbook not found' });
  const { name, description, type, status } = req.body;
  db.prepare(`
    UPDATE playbooks SET
      name = COALESCE(?, name),
      description = COALESCE(?, description),
      type = COALESCE(?, type),
      status = COALESCE(?, status),
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(name || null, description || null, type || null, status || null, req.params.id);
  res.json(db.prepare('SELECT * FROM playbooks WHERE id = ?').get(req.params.id));
});

// ── DELETE PLAYBOOK ──────────────────────────────────────────────────────────
// DELETE /playbooks/:id
router.delete('/:id', (req, res) => {
  const info = db.prepare('DELETE FROM playbooks WHERE id = ?').run(req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: 'Playbook not found' });
  res.json({ success: true });
});

// ── ADD STEP ─────────────────────────────────────────────────────────────────
// POST /playbooks/:id/steps
router.post('/:id/steps', (req, res) => {
  const playbook = db.prepare('SELECT * FROM playbooks WHERE id = ?').get(req.params.id);
  if (!playbook) return res.status(404).json({ error: 'Playbook not found' });
  const { title, content, step_type = 'task', required = false } = req.body;
  if (!title) return res.status(400).json({ error: 'title is required' });
  const maxOrder = db.prepare(
    'SELECT COALESCE(MAX(step_order),0) AS mx FROM playbook_steps WHERE playbook_id = ?'
  ).get(req.params.id).mx;
  const id = uuidv4();
  db.prepare(`
    INSERT INTO playbook_steps (id, playbook_id, step_order, title, content, step_type, required)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(id, req.params.id, maxOrder + 1, title, content || null, step_type, required ? 1 : 0);
  res.status(201).json({ id, playbook_id: req.params.id, step_order: maxOrder + 1, title, content, step_type, required });
});

// ── REORDER STEPS ────────────────────────────────────────────────────────────
// PUT /playbooks/:id/steps/reorder
// Body: { order: [stepId1, stepId2, ...] }
router.put('/:id/steps/reorder', (req, res) => {
  const { order } = req.body;
  if (!Array.isArray(order)) return res.status(400).json({ error: 'order must be an array of step IDs' });
  const update = db.prepare(
    'UPDATE playbook_steps SET step_order = ? WHERE id = ? AND playbook_id = ?'
  );
  const reorder = db.transaction((ids) => {
    ids.forEach((stepId, idx) => update.run(idx + 1, stepId, req.params.id));
  });
  reorder(order);
  res.json({ success: true, new_order: order });
});

// ── UPDATE STEP ──────────────────────────────────────────────────────────────
// PATCH /playbooks/:id/steps/:stepId
router.patch('/:id/steps/:stepId', (req, res) => {
  const { title, content, step_type, required } = req.body;
  const info = db.prepare(`
    UPDATE playbook_steps SET
      title = COALESCE(?, title),
      content = COALESCE(?, content),
      step_type = COALESCE(?, step_type),
      required = COALESCE(?, required)
    WHERE id = ? AND playbook_id = ?
  `).run(title || null, content || null, step_type || null,
         required !== undefined ? (required ? 1 : 0) : null,
         req.params.stepId, req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: 'Step not found' });
  res.json(db.prepare('SELECT * FROM playbook_steps WHERE id = ?').get(req.params.stepId));
});

// ── DELETE STEP ──────────────────────────────────────────────────────────────
// DELETE /playbooks/:id/steps/:stepId
router.delete('/:id/steps/:stepId', (req, res) => {
  const info = db.prepare(
    'DELETE FROM playbook_steps WHERE id = ? AND playbook_id = ?'
  ).run(req.params.stepId, req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: 'Step not found' });
  res.json({ success: true });
});

// ── ENROLL OBJECT ─────────────────────────────────────────────────────────────
// POST /playbooks/:id/enroll
// Body: { object_type: 'contact'|'deal'|'company', object_id }
router.post('/:id/enroll', (req, res) => {
  const playbook = db.prepare('SELECT * FROM playbooks WHERE id = ?').get(req.params.id);
  if (!playbook) return res.status(404).json({ error: 'Playbook not found' });
  const { object_type, object_id } = req.body;
  if (!object_type || !object_id) return res.status(400).json({ error: 'object_type and object_id required' });
  // Check for existing active enrollment
  const existing = db.prepare(`
    SELECT * FROM playbook_enrollments
    WHERE playbook_id = ? AND object_type = ? AND object_id = ? AND status = 'active'
  `).get(req.params.id, object_type, object_id);
  if (existing) return res.status(409).json({ error: 'Already enrolled', enrollment: existing });
  const id = uuidv4();
  db.prepare(`
    INSERT INTO playbook_enrollments (id, playbook_id, object_type, object_id)
    VALUES (?, ?, ?, ?)
  `).run(id, req.params.id, object_type, object_id);
  res.status(201).json({ id, playbook_id: req.params.id, object_type, object_id, current_step: 1, status: 'active' });
});

// ── GET ENROLLMENTS ───────────────────────────────────────────────────────────
// GET /playbooks/:id/enrollments
router.get('/:id/enrollments', (req, res) => {
  const enrollments = db.prepare(
    `SELECT e.*, p.name AS playbook_name
     FROM playbook_enrollments e
     JOIN playbooks p ON p.id = e.playbook_id
     WHERE e.playbook_id = ?
     ORDER BY e.enrolled_at DESC`
  ).all(req.params.id);
  res.json({ enrollments, total: enrollments.length });
});

// ── COMPLETE STEP ─────────────────────────────────────────────────────────────
// POST /playbooks/enrollments/:enrollmentId/complete-step
// Body: { step_id, completed_by, note }
router.post('/enrollments/:enrollmentId/complete-step', (req, res) => {
  const enrollment = db.prepare(
    'SELECT * FROM playbook_enrollments WHERE id = ?'
  ).get(req.params.enrollmentId);
  if (!enrollment) return res.status(404).json({ error: 'Enrollment not found' });
  const { step_id, completed_by, note } = req.body;
  if (!step_id) return res.status(400).json({ error: 'step_id is required' });
  const completionId = uuidv4();
  db.prepare(`
    INSERT INTO playbook_step_completions (id, enrollment_id, step_id, completed_by, note)
    VALUES (?, ?, ?, ?, ?)
  `).run(completionId, req.params.enrollmentId, step_id, completed_by || null, note || null);
  // Advance current step
  const totalSteps = db.prepare(
    'SELECT COUNT(*) AS cnt FROM playbook_steps WHERE playbook_id = ?'
  ).get(enrollment.playbook_id).cnt;
  const nextStep = enrollment.current_step + 1;
  const newStatus = nextStep > totalSteps ? 'completed' : 'active';
  db.prepare(`
    UPDATE playbook_enrollments SET
      current_step = ?,
      status = ?,
      completed_at = CASE WHEN ? = 'completed' THEN CURRENT_TIMESTAMP ELSE completed_at END
    WHERE id = ?
  `).run(nextStep > totalSteps ? totalSteps : nextStep, newStatus, newStatus, req.params.enrollmentId);
  res.json({
    enrollment_id: req.params.enrollmentId,
    step_completed: step_id,
    status: newStatus,
    current_step: nextStep > totalSteps ? totalSteps : nextStep
  });
});

// ── UNENROLL ──────────────────────────────────────────────────────────────────
// DELETE /playbooks/enrollments/:enrollmentId
router.delete('/enrollments/:enrollmentId', (req, res) => {
  const info = db.prepare(
    `UPDATE playbook_enrollments SET status = 'unenrolled' WHERE id = ?`
  ).run(req.params.enrollmentId);
  if (info.changes === 0) return res.status(404).json({ error: 'Enrollment not found' });
  res.json({ success: true, status: 'unenrolled' });
});

// ── PLAYBOOK PERFORMANCE ──────────────────────────────────────────────────────
// GET /playbooks/:id/performance
router.get('/:id/performance', (req, res) => {
  const total_enrolled = db.prepare(
    'SELECT COUNT(*) AS cnt FROM playbook_enrollments WHERE playbook_id = ?'
  ).get(req.params.id).cnt;
  const completed = db.prepare(
    `SELECT COUNT(*) AS cnt FROM playbook_enrollments WHERE playbook_id = ? AND status = 'completed'`
  ).get(req.params.id).cnt;
  const active = db.prepare(
    `SELECT COUNT(*) AS cnt FROM playbook_enrollments WHERE playbook_id = ? AND status = 'active'`
  ).get(req.params.id).cnt;
  const completion_rate = total_enrolled > 0 ? ((completed / total_enrolled) * 100).toFixed(1) : '0.0';
  // Step completion breakdown
  const steps = db.prepare(
    'SELECT * FROM playbook_steps WHERE playbook_id = ? ORDER BY step_order'
  ).all(req.params.id);
  const step_stats = steps.map(step => {
    const completions = db.prepare(
      'SELECT COUNT(*) AS cnt FROM playbook_step_completions WHERE step_id = ?'
    ).get(step.id).cnt;
    return { step_id: step.id, title: step.title, completions };
  });
  res.json({
    playbook_id: req.params.id,
    total_enrolled,
    completed,
    active,
    completion_rate: `${completion_rate}%`,
    step_stats
  });
});

module.exports = router;
```