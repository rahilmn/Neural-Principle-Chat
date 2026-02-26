# routes/automations.js — Section 35: Marketing Automations

## Section 35 — Marketing Automations

File: `routes/automations.js`

Mount in `server.js`: `app.use('/automations', require('./routes/automations'))`

```jsx
const express = require('express');
const router = express.Router();
const db = require('../db');
const { v4: uuidv4 } = require('uuid');

db.exec(`
  CREATE TABLE IF NOT EXISTS automations (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    trigger_type TEXT NOT NULL,
    trigger_config TEXT,
    status TEXT DEFAULT 'inactive',
    enrolled_count INTEGER DEFAULT 0,
    completed_count INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS automation_steps (
    id TEXT PRIMARY KEY,
    automation_id TEXT NOT NULL,
    step_order INTEGER NOT NULL,
    action_type TEXT NOT NULL,
    action_config TEXT,
    delay_hours INTEGER DEFAULT 0,
    FOREIGN KEY(automation_id) REFERENCES automations(id) ON DELETE CASCADE
  );
  CREATE TABLE IF NOT EXISTS automation_enrollments (
    id TEXT PRIMARY KEY,
    automation_id TEXT NOT NULL,
    object_type TEXT NOT NULL,
    object_id TEXT NOT NULL,
    current_step INTEGER DEFAULT 1,
    status TEXT DEFAULT 'active',
    enrolled_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    completed_at DATETIME
  );
  CREATE TABLE IF NOT EXISTS automation_run_log (
    id TEXT PRIMARY KEY,
    automation_id TEXT NOT NULL,
    enrollment_id TEXT,
    step_id TEXT,
    action_type TEXT,
    result TEXT DEFAULT 'success',
    ran_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// ── CREATE
router.post('/', (req, res) => {
  const { name, description, trigger_type, trigger_config } = req.body;
  if (!name || !trigger_type) return res.status(400).json({ error: 'name and trigger_type required' });
  const id = uuidv4();
  db.prepare(`INSERT INTO automations (id, name, description, trigger_type, trigger_config) VALUES (?, ?, ?, ?, ?)`)
    .run(id, name, description||null, trigger_type, trigger_config ? JSON.stringify(trigger_config) : null);
  res.status(201).json({ id, name, trigger_type, status: 'inactive' });
});

// ── LIST
router.get('/', (req, res) => {
  const { status, trigger_type } = req.query;
  let q = 'SELECT * FROM automations WHERE 1=1'; const p = [];
  if (status)       { q += ' AND status = ?';       p.push(status); }
  if (trigger_type) { q += ' AND trigger_type = ?'; p.push(trigger_type); }
  res.json({ automations: db.prepare(q + ' ORDER BY created_at DESC').all(...p) });
});

// ── GET
router.get('/:id', (req, res) => {
  const a = db.prepare('SELECT * FROM automations WHERE id = ?').get(req.params.id);
  if (!a) return res.status(404).json({ error: 'Automation not found' });
  const steps = db.prepare('SELECT * FROM automation_steps WHERE automation_id = ? ORDER BY step_order').all(req.params.id);
  res.json({ ...a,
    trigger_config: a.trigger_config ? JSON.parse(a.trigger_config) : null,
    steps: steps.map(s => ({ ...s, action_config: s.action_config ? JSON.parse(s.action_config) : null }))
  });
});

// ── UPDATE
router.patch('/:id', (req, res) => {
  const fields = ['name','description','trigger_type','trigger_config','status'];
  const upd = {};
  fields.forEach(f => { if (req.body[f] !== undefined) upd[f] = f === 'trigger_config' ? JSON.stringify(req.body[f]) : req.body[f]; });
  if (!Object.keys(upd).length) return res.status(400).json({ error: 'Nothing to update' });
  const info = db.prepare(`UPDATE automations SET ${Object.keys(upd).map(f=>`${f}=?`).join(',')}, updated_at=CURRENT_TIMESTAMP WHERE id=?`)
    .run(...Object.values(upd), req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: 'Automation not found' });
  res.json(db.prepare('SELECT * FROM automations WHERE id=?').get(req.params.id));
});

// ── DELETE
router.delete('/:id', (req, res) => {
  if (db.prepare('DELETE FROM automations WHERE id=?').run(req.params.id).changes === 0)
    return res.status(404).json({ error: 'Automation not found' });
  res.json({ success: true });
});

// ── ADD STEP
// POST /automations/:id/steps  Body: { action_type, action_config, delay_hours }
router.post('/:id/steps', (req, res) => {
  const { action_type, action_config, delay_hours = 0 } = req.body;
  if (!action_type) return res.status(400).json({ error: 'action_type required' });
  const maxOrder = db.prepare('SELECT COALESCE(MAX(step_order),0) AS mx FROM automation_steps WHERE automation_id=?').get(req.params.id).mx;
  const id = uuidv4();
  db.prepare(`INSERT INTO automation_steps (id, automation_id, step_order, action_type, action_config, delay_hours) VALUES (?,?,?,?,?,?)`)
    .run(id, req.params.id, maxOrder+1, action_type, action_config ? JSON.stringify(action_config) : null, delay_hours);
  res.status(201).json({ id, automation_id: req.params.id, step_order: maxOrder+1, action_type, delay_hours });
});

// ── UPDATE STEP
router.patch('/:id/steps/:stepId', (req, res) => {
  const { action_type, action_config, delay_hours } = req.body;
  const info = db.prepare(`UPDATE automation_steps SET
    action_type=COALESCE(?,action_type),
    action_config=COALESCE(?,action_config),
    delay_hours=COALESCE(?,delay_hours)
    WHERE id=? AND automation_id=?`)
    .run(action_type||null, action_config ? JSON.stringify(action_config) : null, delay_hours!==undefined?delay_hours:null, req.params.stepId, req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: 'Step not found' });
  res.json(db.prepare('SELECT * FROM automation_steps WHERE id=?').get(req.params.stepId));
});

// ── DELETE STEP
router.delete('/:id/steps/:stepId', (req, res) => {
  if (db.prepare('DELETE FROM automation_steps WHERE id=? AND automation_id=?').run(req.params.stepId, req.params.id).changes === 0)
    return res.status(404).json({ error: 'Step not found' });
  res.json({ success: true });
});

// ── ACTIVATE / DEACTIVATE
router.post('/:id/activate',   (req, res) => setStatus(req, res, 'active'));
router.post('/:id/deactivate', (req, res) => setStatus(req, res, 'inactive'));
function setStatus(req, res, status) {
  const info = db.prepare(`UPDATE automations SET status=?, updated_at=CURRENT_TIMESTAMP WHERE id=?`).run(status, req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: 'Automation not found' });
  res.json({ automation_id: req.params.id, status });
}

// ── ENROLL
// POST /automations/:id/enroll  Body: { object_type, object_id }
router.post('/:id/enroll', (req, res) => {
  const auto = db.prepare('SELECT * FROM automations WHERE id=?').get(req.params.id);
  if (!auto) return res.status(404).json({ error: 'Automation not found' });
  if (auto.status !== 'active') return res.status(409).json({ error: 'Automation must be active to enroll' });
  const { object_type, object_id } = req.body;
  if (!object_type || !object_id) return res.status(400).json({ error: 'object_type and object_id required' });
  const id = uuidv4();
  db.prepare(`INSERT INTO automation_enrollments (id, automation_id, object_type, object_id) VALUES (?,?,?,?)`)
    .run(id, req.params.id, object_type, object_id);
  db.prepare(`UPDATE automations SET enrolled_count=enrolled_count+1, updated_at=CURRENT_TIMESTAMP WHERE id=?`).run(req.params.id);
  res.status(201).json({ enrollment_id: id, automation_id: req.params.id, object_type, object_id, status: 'active' });
});

// ── RUN NEXT STEP (simulate execution)
// POST /automations/enrollments/:enrollmentId/run-step
router.post('/enrollments/:enrollmentId/run-step', (req, res) => {
  const enrollment = db.prepare('SELECT * FROM automation_enrollments WHERE id=?').get(req.params.enrollmentId);
  if (!enrollment) return res.status(404).json({ error: 'Enrollment not found' });
  const step = db.prepare(
    'SELECT * FROM automation_steps WHERE automation_id=? AND step_order=?'
  ).get(enrollment.automation_id, enrollment.current_step);
  if (!step) {
    db.prepare(`UPDATE automation_enrollments SET status='completed', completed_at=CURRENT_TIMESTAMP WHERE id=?`).run(req.params.enrollmentId);
    db.prepare(`UPDATE automations SET completed_count=completed_count+1 WHERE id=?`).run(enrollment.automation_id);
    return res.json({ status: 'completed', message: 'All steps executed' });
  }
  // Log the run
  db.prepare(`INSERT INTO automation_run_log (id, automation_id, enrollment_id, step_id, action_type) VALUES (?,?,?,?,?)`)
    .run(uuidv4(), enrollment.automation_id, req.params.enrollmentId, step.id, step.action_type);
  // Advance step
  const totalSteps = db.prepare('SELECT COUNT(*) AS cnt FROM automation_steps WHERE automation_id=?').get(enrollment.automation_id).cnt;
  const next = enrollment.current_step + 1;
  const newStatus = next > totalSteps ? 'completed' : 'active';
  db.prepare(`UPDATE automation_enrollments SET current_step=?, status=?, completed_at=CASE WHEN ?='completed' THEN CURRENT_TIMESTAMP ELSE NULL END WHERE id=?`)
    .run(next > totalSteps ? totalSteps : next, newStatus, newStatus, req.params.enrollmentId);
  res.json({ step_executed: step.action_type, current_step: next, status: newStatus });
});

// ── PERFORMANCE
router.get('/:id/performance', (req, res) => {
  const a = db.prepare('SELECT * FROM automations WHERE id=?').get(req.params.id);
  if (!a) return res.status(404).json({ error: 'Not found' });
  const active = db.prepare(`SELECT COUNT(*) AS cnt FROM automation_enrollments WHERE automation_id=? AND status='active'`).get(req.params.id).cnt;
  res.json({
    automation_id: req.params.id, name: a.name,
    enrolled: a.enrolled_count, completed: a.completed_count, active,
    completion_rate: a.enrolled_count > 0 ? `${((a.completed_count/a.enrolled_count)*100).toFixed(1)}%` : '0.0%'
  });
});

module.exports = router;
```