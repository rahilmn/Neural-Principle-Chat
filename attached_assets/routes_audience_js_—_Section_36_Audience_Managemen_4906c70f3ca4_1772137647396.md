# routes/audience.js — Section 36: Audience Management

## Section 36 — Audience Management

File: `routes/audience.js`

Mount in `server.js`: `app.use('/audience', require('./routes/audience'))`

```jsx
const express = require('express');
const router = express.Router();
const db = require('../db');
const { v4: uuidv4 } = require('uuid');

db.exec(`
  CREATE TABLE IF NOT EXISTS audience_segments (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    type TEXT DEFAULT 'dynamic',
    filter_rules TEXT,
    member_count INTEGER DEFAULT 0,
    status TEXT DEFAULT 'active',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS segment_members (
    segment_id TEXT NOT NULL,
    contact_id TEXT NOT NULL,
    added_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY(segment_id, contact_id)
  );
  CREATE TABLE IF NOT EXISTS audience_suppressions (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    reason TEXT DEFAULT 'unsubscribed',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS subscription_preferences (
    contact_id TEXT NOT NULL,
    category TEXT NOT NULL,
    subscribed INTEGER DEFAULT 1,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY(contact_id, category)
  );
`);

// ── CREATE SEGMENT
router.post('/segments', (req, res) => {
  const { name, description, type = 'dynamic', filter_rules } = req.body;
  if (!name) return res.status(400).json({ error: 'name required' });
  const id = uuidv4();
  db.prepare(`INSERT INTO audience_segments (id, name, description, type, filter_rules) VALUES (?,?,?,?,?)`)
    .run(id, name, description||null, type, filter_rules ? JSON.stringify(filter_rules) : null);
  res.status(201).json({ id, name, type, status: 'active', member_count: 0 });
});

// ── LIST SEGMENTS
router.get('/segments', (req, res) => {
  const { type, status } = req.query;
  let q = 'SELECT * FROM audience_segments WHERE 1=1'; const p = [];
  if (type)   { q += ' AND type=?';   p.push(type); }
  if (status) { q += ' AND status=?'; p.push(status); }
  const segs = db.prepare(q + ' ORDER BY name ASC').all(...p);
  res.json({ segments: segs.map(s => ({ ...s, filter_rules: s.filter_rules ? JSON.parse(s.filter_rules) : null })) });
});

// ── GET SEGMENT
router.get('/segments/:id', (req, res) => {
  const s = db.prepare('SELECT * FROM audience_segments WHERE id=?').get(req.params.id);
  if (!s) return res.status(404).json({ error: 'Segment not found' });
  const members = db.prepare(`
    SELECT sm.contact_id, sm.added_at FROM segment_members sm
    WHERE sm.segment_id = ? LIMIT 100
  `).all(req.params.id);
  res.json({ ...s, filter_rules: s.filter_rules ? JSON.parse(s.filter_rules) : null, members });
});

// ── UPDATE SEGMENT
router.patch('/segments/:id', (req, res) => {
  const { name, description, filter_rules, status } = req.body;
  const info = db.prepare(`UPDATE audience_segments SET
    name=COALESCE(?,name), description=COALESCE(?,description),
    filter_rules=COALESCE(?,filter_rules), status=COALESCE(?,status),
    updated_at=CURRENT_TIMESTAMP WHERE id=?`)
    .run(name||null, description||null, filter_rules ? JSON.stringify(filter_rules) : null, status||null, req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: 'Segment not found' });
  res.json(db.prepare('SELECT * FROM audience_segments WHERE id=?').get(req.params.id));
});

// ── DELETE SEGMENT
router.delete('/segments/:id', (req, res) => {
  if (db.prepare('DELETE FROM audience_segments WHERE id=?').run(req.params.id).changes === 0)
    return res.status(404).json({ error: 'Segment not found' });
  res.json({ success: true });
});

// ── ADD MEMBERS  Body: { contact_ids: [] }
router.post('/segments/:id/members', (req, res) => {
  const { contact_ids } = req.body;
  if (!Array.isArray(contact_ids)) return res.status(400).json({ error: 'contact_ids[] required' });
  const ins = db.prepare(`INSERT OR IGNORE INTO segment_members (segment_id, contact_id) VALUES (?,?)`);
  db.transaction(ids => ids.forEach(cid => ins.run(req.params.id, cid)))(contact_ids);
  const cnt = db.prepare('SELECT COUNT(*) AS cnt FROM segment_members WHERE segment_id=?').get(req.params.id).cnt;
  db.prepare('UPDATE audience_segments SET member_count=?, updated_at=CURRENT_TIMESTAMP WHERE id=?').run(cnt, req.params.id);
  res.json({ segment_id: req.params.id, added: contact_ids.length, total_members: cnt });
});

// ── REMOVE MEMBERS
router.delete('/segments/:id/members', (req, res) => {
  const { contact_ids } = req.body;
  if (!Array.isArray(contact_ids)) return res.status(400).json({ error: 'contact_ids[] required' });
  const del = db.prepare('DELETE FROM segment_members WHERE segment_id=? AND contact_id=?');
  db.transaction(ids => ids.forEach(cid => del.run(req.params.id, cid)))(contact_ids);
  const cnt = db.prepare('SELECT COUNT(*) AS cnt FROM segment_members WHERE segment_id=?').get(req.params.id).cnt;
  db.prepare('UPDATE audience_segments SET member_count=?, updated_at=CURRENT_TIMESTAMP WHERE id=?').run(cnt, req.params.id);
  res.json({ segment_id: req.params.id, removed: contact_ids.length, total_members: cnt });
});

// ── EVALUATE DYNAMIC SEGMENT
// POST /audience/segments/:id/evaluate
router.post('/segments/:id/evaluate', (req, res) => {
  const seg = db.prepare('SELECT * FROM audience_segments WHERE id=?').get(req.params.id);
  if (!seg) return res.status(404).json({ error: 'Segment not found' });
  if (seg.type !== 'dynamic') return res.status(400).json({ error: 'Only dynamic segments can be evaluated' });
  const rules = seg.filter_rules ? JSON.parse(seg.filter_rules) : {};
  let q = 'SELECT id FROM contacts WHERE 1=1'; const p = [];
  if (rules.email_domain)    { q += ' AND email LIKE ?';           p.push(`%@${rules.email_domain}`); }
  if (rules.country)         { q += ' AND country = ?';             p.push(rules.country); }
  if (rules.owner_id)        { q += ' AND owner_id = ?';            p.push(rules.owner_id); }
  if (rules.lifecycle_stage) { q += ' AND lifecycle_stage = ?';     p.push(rules.lifecycle_stage); }
  const matching = db.prepare(q).all(...p).map(r => r.id);
  db.transaction((ids) => {
    db.prepare('DELETE FROM segment_members WHERE segment_id=?').run(seg.id);
    const ins = db.prepare('INSERT INTO segment_members (segment_id, contact_id) VALUES (?,?)');
    ids.forEach(cid => ins.run(seg.id, cid));
    db.prepare('UPDATE audience_segments SET member_count=?, updated_at=CURRENT_TIMESTAMP WHERE id=?').run(ids.length, seg.id);
  })(matching);
  res.json({ segment_id: seg.id, member_count: matching.length, evaluated: true });
});

// ── SUPPRESSION LIST
// POST /audience/suppressions
router.post('/suppressions', (req, res) => {
  const { email, reason = 'unsubscribed' } = req.body;
  if (!email) return res.status(400).json({ error: 'email required' });
  try {
    db.prepare('INSERT INTO audience_suppressions (id, email, reason) VALUES (?,?,?)').run(uuidv4(), email, reason);
    res.status(201).json({ email, reason, suppressed: true });
  } catch { res.status(409).json({ error: 'Email already suppressed' }); }
});

router.get('/suppressions', (req, res) => {
  const rows = db.prepare('SELECT * FROM audience_suppressions ORDER BY created_at DESC').all();
  res.json({ suppressions: rows, total: rows.length });
});

router.delete('/suppressions/:email', (req, res) => {
  const info = db.prepare('DELETE FROM audience_suppressions WHERE email=?').run(decodeURIComponent(req.params.email));
  if (info.changes === 0) return res.status(404).json({ error: 'Not found' });
  res.json({ success: true });
});

// ── SUBSCRIPTION PREFERENCES
// PUT /audience/preferences  Body: { contact_id, preferences: { marketing: true, product: false } }
router.put('/preferences', (req, res) => {
  const { contact_id, preferences } = req.body;
  if (!contact_id || !preferences) return res.status(400).json({ error: 'contact_id and preferences required' });
  const upsert = db.prepare(`
    INSERT INTO subscription_preferences (contact_id, category, subscribed, updated_at)
    VALUES (?,?,?,CURRENT_TIMESTAMP)
    ON CONFLICT(contact_id, category) DO UPDATE SET subscribed=excluded.subscribed, updated_at=CURRENT_TIMESTAMP
  `);
  db.transaction(prefs => Object.entries(prefs).forEach(([cat, val]) => upsert.run(contact_id, cat, val ? 1 : 0)))(preferences);
  res.json({ contact_id, preferences });
});

router.get('/preferences/:contactId', (req, res) => {
  const rows = db.prepare('SELECT category, subscribed FROM subscription_preferences WHERE contact_id=?').all(req.params.contactId);
  const prefs = {};
  rows.forEach(r => { prefs[r.category] = !!r.subscribed; });
  res.json({ contact_id: req.params.contactId, preferences: prefs });
});

// ── AUDIENCE GROWTH STATS
router.get('/stats', (req, res) => {
  const total_contacts  = db.prepare('SELECT COUNT(*) AS cnt FROM contacts').get().cnt;
  const total_segments  = db.prepare('SELECT COUNT(*) AS cnt FROM audience_segments').get().cnt;
  const suppressed      = db.prepare('SELECT COUNT(*) AS cnt FROM audience_suppressions').get().cnt;
  const new_this_month  = db.prepare(`SELECT COUNT(*) AS cnt FROM contacts WHERE created_at >= date('now','start of month')`).get().cnt;
  res.json({ total_contacts, total_segments, suppressed, new_this_month });
});

module.exports = router;
```