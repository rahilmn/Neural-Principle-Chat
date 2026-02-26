# routes/deduplication.js — Section 18: Deduplication

## Section 18 — Deduplication

File: `routes/deduplication.js`

Mount in `server.js`: `app.use('/deduplication', require('./routes/deduplication'))`

```jsx
const express = require('express');
const router = express.Router();
const db = require('../db');
const { v4: uuidv4 } = require('uuid');

db.exec(`
  CREATE TABLE IF NOT EXISTS dedup_reviews (
    id TEXT PRIMARY KEY,
    object_type TEXT NOT NULL,
    record_a_id TEXT NOT NULL,
    record_b_id TEXT NOT NULL,
    similarity_score REAL DEFAULT 0,
    status TEXT DEFAULT 'pending',
    merged_into TEXT,
    reviewed_by TEXT,
    reviewed_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// ── FIND DUPLICATES — CONTACTS ─────────────────────────────────────────────
// GET /deduplication/contacts
// Finds contacts sharing the same email or same first+last name.
router.get('/contacts', (req, res) => {
  const byEmail = db.prepare(`
    SELECT a.id AS a_id, b.id AS b_id,
           a.email AS email,
           'email' AS match_field, 1.0 AS score
    FROM contacts a
    JOIN contacts b ON a.email = b.email AND a.id < b.id
    WHERE a.email IS NOT NULL
  `).all();

  const byName = db.prepare(`
    SELECT a.id AS a_id, b.id AS b_id,
           a.first_name || ' ' || a.last_name AS name,
           'name' AS match_field, 0.8 AS score
    FROM contacts a
    JOIN contacts b
      ON a.first_name = b.first_name
     AND a.last_name  = b.last_name
     AND a.id < b.id
    WHERE a.email IS NULL OR b.email IS NULL OR a.email != b.email
  `).all();

  const duplicates = [...byEmail, ...byName];
  res.json({ object_type: 'contact', duplicates, total: duplicates.length });
});

// ── FIND DUPLICATES — COMPANIES ────────────────────────────────────────────
// GET /deduplication/companies
router.get('/companies', (req, res) => {
  const byDomain = db.prepare(`
    SELECT a.id AS a_id, b.id AS b_id,
           a.domain AS domain,
           'domain' AS match_field, 1.0 AS score
    FROM companies a
    JOIN companies b ON a.domain = b.domain AND a.id < b.id
    WHERE a.domain IS NOT NULL
  `).all();

  const byName = db.prepare(`
    SELECT a.id AS a_id, b.id AS b_id,
           a.name AS name,
           'name' AS match_field, 0.9 AS score
    FROM companies a
    JOIN companies b
      ON LOWER(a.name) = LOWER(b.name)
     AND a.id < b.id
    WHERE a.domain IS NULL OR b.domain IS NULL OR a.domain != b.domain
  `).all();

  const duplicates = [...byDomain, ...byName];
  res.json({ object_type: 'company', duplicates, total: duplicates.length });
});

// ── CREATE REVIEW ──────────────────────────────────────────────────────────
// POST /deduplication/reviews
// Body: { object_type, record_a_id, record_b_id, similarity_score }
router.post('/reviews', (req, res) => {
  const { object_type, record_a_id, record_b_id, similarity_score = 0 } = req.body;
  if (!object_type || !record_a_id || !record_b_id)
    return res.status(400).json({ error: 'object_type, record_a_id, record_b_id required' });
  const id = uuidv4();
  db.prepare(`
    INSERT INTO dedup_reviews (id, object_type, record_a_id, record_b_id, similarity_score)
    VALUES (?, ?, ?, ?, ?)
  `).run(id, object_type, record_a_id, record_b_id, similarity_score);
  res.status(201).json({ id, object_type, record_a_id, record_b_id, similarity_score, status: 'pending' });
});

// ── LIST REVIEWS ───────────────────────────────────────────────────────────
// GET /deduplication/reviews
router.get('/reviews', (req, res) => {
  const { object_type, status } = req.query;
  let query = 'SELECT * FROM dedup_reviews WHERE 1=1';
  const params = [];
  if (object_type) { query += ' AND object_type = ?'; params.push(object_type); }
  if (status) { query += ' AND status = ?'; params.push(status); }
  query += ' ORDER BY similarity_score DESC, created_at DESC';
  const reviews = db.prepare(query).all(...params);
  res.json({ reviews, total: reviews.length });
});

// ── DISMISS PAIR ───────────────────────────────────────────────────────────
// POST /deduplication/reviews/:id/dismiss
router.post('/reviews/:id/dismiss', (req, res) => {
  const info = db.prepare(`
    UPDATE dedup_reviews SET status = 'dismissed', reviewed_by = ?, reviewed_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(req.body.reviewed_by || null, req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: 'Review not found' });
  res.json({ review_id: req.params.id, status: 'dismissed' });
});

// ── MERGE CONTACTS ─────────────────────────────────────────────────────────
// POST /deduplication/merge/contacts
// Body: { winner_id, loser_id, reviewed_by }
// Winner record is kept; loser is deleted after copying missing fields.
routeruter.post('/merge/contacts', (req, res) => {
  const { winner_id, loser_id, reviewed_by } = req.body;
  if (!winner_id || !loser_id) return res.status(400).json({ error: 'winner_id and loser_id required' });

  const winner = db.prepare('SELECT * FROM contacts WHERE id = ?').get(winner_id);
  const loser  = db.prepare('SELECT * FROM contacts WHERE id = ?').get(loser_id);
  if (!winner || !loser) return res.status(404).json({ error: 'One or both contacts not found' });

  const merge = db.transaction(() => {
    // Fill missing fields on winner from loser
    const fields = ['phone', 'company', 'job_title', 'address', 'city', 'state', 'country', 'website', 'notes'];
    const updates = {};
    fields.forEach(f => { if (!winner[f] && loser[f]) updates[f] = loser[f]; });
    if (Object.keys(updates).length > 0) {
      const setClauses = Object.keys(updates).map(f => `${f} = ?`).join(', ');
      db.prepare(`UPDATE contacts SET ${setClauses}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`)
        .run(...Object.values(updates), winner_id);
    }
    // Re-associate activities, deals, lists to winner
    db.prepare(`UPDATE activities   SET contact_id = ? WHERE contact_id = ?`).run(winner_id, loser_id);
    db.prepare(`UPDATE deal_contacts SET contact_id = ? WHERE contact_id = ?`).run(winner_id, loser_id).catch?.(() => {});
    // Delete loser
    db.prepare('DELETE FROM contacts WHERE id = ?').run(loser_id);
    // Mark dedup review as merged
    db.prepare(`
      UPDATE dedup_reviews
      SET status = 'merged', merged_into = ?, reviewed_by = ?, reviewed_at = CURRENT_TIMESTAMP
      WHERE (record_a_id = ? AND record_b_id = ?) OR (record_a_id = ? AND record_b_id = ?)
    `).run(winner_id, reviewed_by || null, winner_id, loser_id, loser_id, winner_id);
  });
  merge();
  res.json({ success: true, winner_id, loser_id, action: 'merged' });
});

// ── MERGE COMPANIES ────────────────────────────────────────────────────────
// POST /deduplication/merge/companies
router.post('/merge/companies', (req, res) => {
  const { winner_id, loser_id, reviewed_by } = req.body;
  if (!winner_id || !loser_id) return res.status(400).json({ error: 'winner_id and loser_id required' });

  const winner = db.prepare('SELECT * FROM companies WHERE id = ?').get(winner_id);
  const loser  = db.prepare('SELECT * FROM companies WHERE id = ?').get(loser_id);
  if (!winner || !loser) return res.status(404).json({ error: 'One or both companies not found' });

  const merge = db.transaction(() => {
    const fields = ['domain', 'industry', 'size', 'city', 'state', 'country', 'phone', 'website', 'description'];
    const updates = {};
    fields.forEach(f => { if (!winner[f] && loser[f]) updates[f] = loser[f]; });
    if (Object.keys(updates).length > 0) {
      const setClauses = Object.keys(updates).map(f => `${f} = ?`).join(', ');
      db.prepare(`UPDATE companies SET ${setClauses}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`)
        .run(...Object.values(updates), winner_id);
    }
    // Re-associate contacts and deals
    db.prepare(`UPDATE contacts SET company_id = ? WHERE company_id = ?`).run(winner_id, loser_id);
    db.prepare(`UPDATE deals    SET company_id = ? WHERE company_id = ?`).run(winner_id, loser_id);
    db.prepare('DELETE FROM companies WHERE id = ?').run(loser_id);
    db.prepare(`
      UPDATE dedup_reviews
      SET status = 'merged', merged_into = ?, reviewed_by = ?, reviewed_at = CURRENT_TIMESTAMP
      WHERE (record_a_id = ? AND record_b_id = ?) OR (record_a_id = ? AND record_b_id = ?)
    `).run(winner_id, reviewed_by || null, winner_id, loser_id, loser_id, winner_id);
  });
  merge();
  res.json({ success: true, winner_id, loser_id, action: 'merged' });
});

// ── DEDUP STATS ────────────────────────────────────────────────────────────
// GET /deduplication/stats
router.get('/stats', (req, res) => {
  const pending  = db.prepare(`SELECT COUNT(*) AS cnt FROM dedup_reviews WHERE status = 'pending'`).get().cnt;
  const merged   = db.prepare(`SELECT COUNT(*) AS cnt FROM dedup_reviews WHERE status = 'merged'`).get().cnt;
  const dismissed = db.prepare(`SELECT COUNT(*) AS cnt FROM dedup_reviews WHERE status = 'dismissed'`).get().cnt;
  res.json({ pending, merged, dismissed, total: pending + merged + dismissed });
});

module.exports = router;
```