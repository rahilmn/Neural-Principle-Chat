# routes/leads.js — Sections 22 & 42: Lead Management

## Sections 22 & 42 — Lead Management

File: `routes/leads.js`

Mount in `server.js`: `app.use('/leads', require('./routes/leads'))`

```jsx
const express = require('express');
const router = express.Router();
const db = require('../db');
const { v4: uuidv4 } = require('uuid');

db.exec(`
  CREATE TABLE IF NOT EXISTS leads (
    id TEXT PRIMARY KEY,
    first_name TEXT,
    last_name TEXT,
    email TEXT,
    phone TEXT,
    company TEXT,
    job_title TEXT,
    source TEXT DEFAULT 'manual',
    status TEXT DEFAULT 'new',
    score INTEGER DEFAULT 0,
    owner_id TEXT,
    converted INTEGER DEFAULT 0,
    converted_contact_id TEXT,
    converted_deal_id TEXT,
    converted_at DATETIME,
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS lead_activities (
    id TEXT PRIMARY KEY,
    lead_id TEXT NOT NULL,
    type TEXT NOT NULL,
    description TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(lead_id) REFERENCES leads(id) ON DELETE CASCADE
  );
  CREATE TABLE IF NOT EXISTS lead_scores (
    id TEXT PRIMARY KEY,
    lead_id TEXT NOT NULL,
    action TEXT NOT NULL,
    points INTEGER NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// ── CREATE LEAD ──────────────────────────────────────────────────────────────
// POST /leads
router.post('/', (req, res) => {
  const {
    first_name, last_name, email, phone, company,
    job_title, source = 'manual', owner_id, notes
  } = req.body;
  const id = uuidv4();
  db.prepare(`
    INSERT INTO leads
      (id, first_name, last_name, email, phone, company, job_title, source, owner_id, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, first_name || null, last_name || null, email || null, phone || null,
          company || null, job_title || null, source, owner_id || null, notes || null);
  // Log creation activity
  db.prepare(
    `INSERT INTO lead_activities (id, lead_id, type, description) VALUES (?, ?, 'created', 'Lead created')`
  ).run(uuidv4(), id);
  res.status(201).json({ id, first_name, last_name, email, status: 'new', score: 0 });
});

// ── LIST LEADS ────────────────────────────────────────────────────────────────
// GET /leads
router.get('/', (req, res) => {
  const { status, source, owner_id, converted, search, min_score, page = 1, limit = 50 } = req.query;
  let query = 'SELECT * FROM leads WHERE 1=1';
  const params = [];
  if (status)    { query += ' AND status = ?';    params.push(status); }
  if (source)    { query += ' AND source = ?';    params.push(source); }
  if (owner_id)  { query += ' AND owner_id = ?';  params.push(owner_id); }
  if (converted !== undefined) { query += ' AND converted = ?'; params.push(converted === 'true' ? 1 : 0); }
  if (min_score) { query += ' AND score >= ?';   params.push(parseInt(min_score)); }
  if (search)    { query += ' AND (first_name LIKE ? OR last_name LIKE ? OR email LIKE ? OR company LIKE ?)'; const s = `%${search}%`; params.push(s, s, s, s); }
  const offset = (parseInt(page) - 1) * parseInt(limit);
  query += ' ORDER BY score DESC, created_at DESC LIMIT ? OFFSET ?';
  params.push(parseInt(limit), offset);
  const leads = db.prepare(query).all(...params);
  res.json({ leads, page: parseInt(page), limit: parseInt(limit) });
});

// ── GET LEAD ────────────────────────────────────────────────────────────────
// GET /leads/:id
router.get('/:id', (req, res) => {
  const lead = db.prepare('SELECT * FROM leads WHERE id = ?').get(req.params.id);
  if (!lead) return res.status(404).json({ error: 'Lead not found' });
  const activities = db.prepare(
    'SELECT * FROM lead_activities WHERE lead_id = ? ORDER BY created_at DESC'
  ).all(req.params.id);
  const score_log = db.prepare(
    'SELECT * FROM lead_scores WHERE lead_id = ? ORDER BY created_at DESC'
  ).all(req.params.id);
  res.json({ ...lead, activities, score_log });
});

// ── UPDATE LEAD ──────────────────────────────────────────────────────────────
// PATCH /leads/:id
router.patch('/:id', (req, res) => {
  const lead = db.prepare('SELECT * FROM leads WHERE id = ?').get(req.params.id);
  if (!lead) return res.status(404).json({ error: 'Lead not found' });
  const fields = ['first_name','last_name','email','phone','company','job_title','source','status','owner_id','notes'];
  const updates = {};
  fields.forEach(f => { if (req.body[f] !== undefined) updates[f] = req.body[f]; });
  if (Object.keys(updates).length > 0) {
    const setClauses = Object.keys(updates).map(f => `${f} = ?`).join(', ');
    db.prepare(`UPDATE leads SET ${setClauses}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`)
      .run(...Object.values(updates), req.params.id);
  }
  res.json(db.prepare('SELECT * FROM leads WHERE id = ?').get(req.params.id));
});

// ── DELETE LEAD ──────────────────────────────────────────────────────────────
// DELETE /leads/:id
router.delete('/:id', (req, res) => {
  const info = db.prepare('DELETE FROM leads WHERE id = ?').run(req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: 'Lead not found' });
  res.json({ success: true });
});

// ── CONVERT LEAD ───────────────────────────────────────────────────────────
// POST /leads/:id/convert
// Creates a Contact + optionally a Deal from the lead.
// Body: { create_deal, deal_name, pipeline_id, stage_id, amount }
router.post('/:id/convert', (req, res) => {
  const lead = db.prepare('SELECT * FROM leads WHERE id = ?').get(req.params.id);
  if (!lead) return res.status(404).json({ error: 'Lead not found' });
  if (lead.converted) return res.status(409).json({ error: 'Lead already converted' });

  const convert = db.transaction(() => {
    // Create contact
    const contactId = uuidv4();
    db.prepare(`
      INSERT INTO contacts (id, first_name, last_name, email, phone, company, job_title, owner_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      contactId, lead.first_name, lead.last_name, lead.email,
      lead.phone, lead.company, lead.job_title, lead.owner_id
    );

    let dealId = null;
    if (req.body.create_deal) {
      dealId = uuidv4();
      const dealName = req.body.deal_name || `${lead.first_name || ''} ${lead.last_name || ''} Deal`.trim();
      db.prepare(`
        INSERT INTO deals (id, name, contact_id, pipeline_id, stage_id, amount, owner_id)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(
        dealId, dealName, contactId,
        req.body.pipeline_id || null,
        req.body.stage_id   || null,
        req.body.amount     || 0,
        lead.owner_id
      );
    }

    // Mark lead as converted
    db.prepare(`
      UPDATE leads SET
        converted = 1,
        converted_contact_id = ?,
        converted_deal_id = ?,
        converted_at = CURRENT_TIMESTAMP,
        status = 'converted',
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(contactId, dealId, req.params.id);

    db.prepare(
      `INSERT INTO lead_activities (id, lead_id, type, description) VALUES (?, ?, 'converted', ?)`
    ).run(uuidv4(), req.params.id, `Converted to contact${dealId ? ' and deal' : ''}`);

    return { contactId, dealId };
  });

  const { contactId, dealId } = convert();
  res.json({
    success: true,
    lead_id: req.params.id,
    contact_id: contactId,
    deal_id: dealId
  });
});

// ── SCORE LEAD ──────────────────────────────────────────────────────────────
// POST /leads/:id/score
// Body: { action, points }
router.post('/:id/score', (req, res) => {
  const lead = db.prepare('SELECT * FROM leads WHERE id = ?').get(req.params.id);
  if (!lead) return res.status(404).json({ error: 'Lead not found' });
  const { action, points } = req.body;
  if (!action || points === undefined)
    return res.status(400).json({ error: 'action and points required' });
  db.prepare(
    `INSERT INTO lead_scores (id, lead_id, action, points) VALUES (?, ?, ?, ?)`
  ).run(uuidv4(), req.params.id, action, points);
  // Recalculate total score
  const total = db.prepare(
    'SELECT COALESCE(SUM(points), 0) AS total FROM lead_scores WHERE lead_id = ?'
  ).get(req.params.id).total;
  db.prepare(
    `UPDATE leads SET score = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`
  ).run(total, req.params.id);
  res.json({ lead_id: req.params.id, action, points, new_total_score: total });
});

// ── ASSIGN OWNER ───────────────────────────────────────────────────────────
// PATCH /leads/:id/assign
router.patch('/:id/assign', (req, res) => {
  const { owner_id } = req.body;
  if (!owner_id) return res.status(400).json({ error: 'owner_id required' });
  const info = db.prepare(
    `UPDATE leads SET owner_id = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`
  ).run(owner_id, req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: 'Lead not found' });
  db.prepare(
    `INSERT INTO lead_activities (id, lead_id, type, description) VALUES (?, ?, 'assigned', ?)`
  ).run(uuidv4(), req.params.id, `Assigned to ${owner_id}`);
  res.json({ lead_id: req.params.id, owner_id });
});

// ── LOG LEAD ACTIVITY ────────────────────────────────────────────────────────
// POST /leads/:id/activities
router.post('/:id/activities', (req, res) => {
  const { type, description } = req.body;
  if (!type) return res.status(400).json({ error: 'type required' });
  const id = uuidv4();
  db.prepare(
    `INSERT INTO lead_activities (id, lead_id, type, description) VALUES (?, ?, ?, ?)`
  ).run(id, req.params.id, type, description || null);
  res.status(201).json({ id, lead_id: req.params.id, type, description });
});

// ── BULK CREATE LEADS ─────────────────────────────────────────────────────────
// POST /leads/bulk
router.post('/bulk', (req, res) => {
  const { leads } = req.body;
  if (!Array.isArray(leads)) return res.status(400).json({ error: 'leads[] required' });
  const insert = db.prepare(`
    INSERT INTO leads (id, first_name, last_name, email, phone, company, job_title, source, owner_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const tx = db.transaction((rows) => {
    return rows.map(l => {
      const id = uuidv4();
      insert.run(
        id, l.first_name || null, l.last_name || null, l.email || null,
        l.phone || null, l.company || null, l.job_title || null,
        l.source || 'bulk', l.owner_id || null
      );
      return { id, email: l.email };
    });
  });
  const created = tx(leads);
  res.status(201).json({ created, total: created.length });
});

// ── LEAD STATS ──────────────────────────────────────────────────────────────
// GET /leads/stats
router.get('/stats/summary', (req, res) => {
  const total      = db.prepare('SELECT COUNT(*) AS cnt FROM leads').get().cnt;
  const converted  = db.prepare(`SELECT COUNT(*) AS cnt FROM leads WHERE converted = 1`).get().cnt;
  const by_status  = db.prepare(`SELECT status, COUNT(*) AS cnt FROM leads GROUP BY status`).all();
  const by_source  = db.prepare(`SELECT source, COUNT(*) AS cnt FROM leads GROUP BY source`).all();
  const avg_score  = db.prepare('SELECT AVG(score) AS avg FROM leads').get().avg;
  res.json({
    total,
    converted,
    conversion_rate: total > 0 ? `${((converted / total) * 100).toFixed(1)}%` : '0.0%',
    avg_score: avg_score ? avg_score.toFixed(1) : 0,
    by_status,
    by_source
  });
});

module.exports = router;
```