# routes/campaigns.js — Section 34: Email Campaigns

## Section 34 — Email Campaigns

File: `routes/campaigns.js`

Mount in `server.js`: `app.use('/campaigns', require('./routes/campaigns'))`

```jsx
const express = require('express');
const router = express.Router();
const db = require('../db');
const { v4: uuidv4 } = require('uuid');

db.exec(`
  CREATE TABLE IF NOT EXISTS campaigns (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    type TEXT DEFAULT 'email',
    status TEXT DEFAULT 'draft',
    subject TEXT,
    from_name TEXT,
    from_email TEXT,
    reply_to TEXT,
    body_html TEXT,
    body_text TEXT,
    list_id TEXT,
    scheduled_at DATETIME,
    sent_at DATETIME,
    owner_id TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS campaign_stats (
    id TEXT PRIMARY KEY,
    campaign_id TEXT NOT NULL UNIQUE,
    sent INTEGER DEFAULT 0,
    delivered INTEGER DEFAULT 0,
    opened INTEGER DEFAULT 0,
    clicked INTEGER DEFAULT 0,
    bounced INTEGER DEFAULT 0,
    unsubscribed INTEGER DEFAULT 0,
    spam_reports INTEGER DEFAULT 0,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(campaign_id) REFERENCES campaigns(id) ON DELETE CASCADE
  );
  CREATE TABLE IF NOT EXISTS campaign_events (
    id TEXT PRIMARY KEY,
    campaign_id TEXT NOT NULL,
    contact_id TEXT,
    email TEXT,
    event_type TEXT NOT NULL,
    metadata TEXT,
    occurred_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS campaign_ab_tests (
    id TEXT PRIMARY KEY,
    campaign_id TEXT NOT NULL,
    variant TEXT NOT NULL,
    subject TEXT,
    body_html TEXT,
    send_pct INTEGER DEFAULT 50,
    opens INTEGER DEFAULT 0,
    clicks INTEGER DEFAULT 0
  );
`);

// ── CREATE CAMPAIGN ──────────────────────────────────────────────────────────
router.post('/', (req, res) => {
  const { name, type = 'email', subject, from_name, from_email, reply_to,
          body_html, body_text, list_id, owner_id } = req.body;
  if (!name) return res.status(400).json({ error: 'name is required' });
  const id = uuidv4();
  db.prepare(`
    INSERT INTO campaigns (id, name, type, subject, from_name, from_email, reply_to,
      body_html, body_text, list_id, owner_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, name, type, subject||null, from_name||null, from_email||null,
          reply_to||null, body_html||null, body_text||null, list_id||null, owner_id||null);
  db.prepare(`INSERT INTO campaign_stats (id, campaign_id) VALUES (?, ?)`)
    .run(uuidv4(), id);
  res.status(201).json({ id, name, type, status: 'draft' });
});

// ── LIST CAMPAIGNS
router.get('/', (req, res) => {
  const { type, status, owner_id } = req.query;
  let q = 'SELECT c.*, cs.sent, cs.opened, cs.clicked FROM campaigns c LEFT JOIN campaign_stats cs ON cs.campaign_id = c.id WHERE 1=1';
  const p = [];
  if (type)     { q += ' AND c.type = ?';     p.push(type); }
  if (status)   { q += ' AND c.status = ?';   p.push(status); }
  if (owner_id) { q += ' AND c.owner_id = ?'; p.push(owner_id); }
  q += ' ORDER BY c.created_at DESC';
  res.json({ campaigns: db.prepare(q).all(...p) });
});

// ── GET CAMPAIGN
router.get('/:id', (req, res) => {
  const c = db.prepare('SELECT * FROM campaigns WHERE id = ?').get(req.params.id);
  if (!c) return res.status(404).json({ error: 'Campaign not found' });
  const stats = db.prepare('SELECT * FROM campaign_stats WHERE campaign_id = ?').get(req.params.id);
  const ab = db.prepare('SELECT * FROM campaign_ab_tests WHERE campaign_id = ?').all(req.params.id);
  res.json({ ...c, stats, ab_variants: ab });
});

// ── UPDATE CAMPAIGN
router.patch('/:id', (req, res) => {
  const fields = ['name','subject','from_name','from_email','reply_to','body_html','body_text','list_id','status','scheduled_at'];
  const upd = {};
  fields.forEach(f => { if (req.body[f] !== undefined) upd[f] = req.body[f]; });
  if (!Object.keys(upd).length) return res.status(400).json({ error: 'No fields to update' });
  const set = Object.keys(upd).map(f => `${f} = ?`).join(', ');
  const info = db.prepare(`UPDATE campaigns SET ${set}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`)
    .run(...Object.values(upd), req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: 'Campaign not found' });
  res.json(db.prepare('SELECT * FROM campaigns WHERE id = ?').get(req.params.id));
});

// ── DELETE CAMPAIGN
router.delete('/:id', (req, res) => {
  const info = db.prepare('DELETE FROM campaigns WHERE id = ?').run(req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: 'Campaign not found' });
  res.json({ success: true });
});

// ── SCHEDULE CAMPAIGN
// POST /campaigns/:id/schedule  Body: { scheduled_at }
router.post('/:id/schedule', (req, res) => {
  const { scheduled_at } = req.body;
  if (!scheduled_at) return res.status(400).json({ error: 'scheduled_at required' });
  const info = db.prepare(
    `UPDATE campaigns SET status = 'scheduled', scheduled_at = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`
  ).run(scheduled_at, req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: 'Campaign not found' });
  res.json({ campaign_id: req.params.id, status: 'scheduled', scheduled_at });
});

// ── SEND NOW (simulate)
// POST /campaigns/:id/send
router.post('/:id/send', (req, res) => {
  const campaign = db.prepare('SELECT * FROM campaigns WHERE id = ?').get(req.params.id);
  if (!campaign) return res.status(404).json({ error: 'Campaign not found' });
  if (!campaign.subject || !campaign.from_email)
    return res.status(400).json({ error: 'Campaign must have subject and from_email before sending' });

  // Get list member count
  let recipientCount = 0;
  if (campaign.list_id) {
    recipientCount = db.prepare(
      `SELECT COUNT(*) AS cnt FROM list_members WHERE list_id = ?`
    ).get(campaign.list_id)?.cnt || 0;
  }

  db.prepare(
    `UPDATE campaigns SET status = 'sent', sent_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE id = ?`
  ).run(req.params.id);
  db.prepare(
    `UPDATE campaign_stats SET sent = ?, delivered = ?, updated_at = CURRENT_TIMESTAMP WHERE campaign_id = ?`
  ).run(recipientCount, recipientCount, req.params.id);

  res.json({ campaign_id: req.params.id, status: 'sent', recipients: recipientCount });
});

// ── TRACK EVENT (open / click / bounce / unsub)
// POST /campaigns/:id/events  Body: { email, event_type, metadata }
router.post('/:id/events', (req, res) => {
  const { email, contact_id, event_type, metadata } = req.body;
  if (!event_type) return res.status(400).json({ error: 'event_type required' });
  const id = uuidv4();
  db.prepare(
    `INSERT INTO campaign_events (id, campaign_id, contact_id, email, event_type, metadata) VALUES (?, ?, ?, ?, ?, ?)`
  ).run(id, req.params.id, contact_id||null, email||null, event_type, metadata ? JSON.stringify(metadata) : null);

  // Increment stat
  const col = { opened: 'opened', clicked: 'clicked', bounced: 'bounced',
                unsubscribed: 'unsubscribed', spam: 'spam_reports' }[event_type];
  if (col) {
    db.prepare(`UPDATE campaign_stats SET ${col} = ${col} + 1, updated_at = CURRENT_TIMESTAMP WHERE campaign_id = ?`)
      .run(req.params.id);
  }
  res.status(201).json({ id, campaign_id: req.params.id, event_type });
});

// ── GET STATS / REPORT
// GET /campaigns/:id/report
router.get('/:id/report', (req, res) => {
  const stats = db.prepare('SELECT * FROM campaign_stats WHERE campaign_id = ?').get(req.params.id);
  if (!stats) return res.status(404).json({ error: 'Campaign not found' });
  const open_rate  = stats.delivered > 0 ? ((stats.opened  / stats.delivered) * 100).toFixed(1) : '0.0';
  const click_rate = stats.opened   > 0 ? ((stats.clicked / stats.opened)    * 100).toFixed(1) : '0.0';
  const bounce_rate = stats.sent    > 0 ? ((stats.bounced / stats.sent)      * 100).toFixed(1) : '0.0';
  res.json({
    campaign_id: req.params.id, ...stats,
    open_rate: `${open_rate}%`, click_rate: `${click_rate}%`, bounce_rate: `${bounce_rate}%`
  });
});

// ── A/B TEST VARIANTS
// POST /campaigns/:id/ab-test  Body: { variants: [{variant, subject, body_html, send_pct}] }
router.post('/:id/ab-test', (req, res) => {
  const { variants } = req.body;
  if (!Array.isArray(variants)) return res.status(400).json({ error: 'variants[] required' });
  const insert = db.prepare(
    `INSERT INTO campaign_ab_tests (id, campaign_id, variant, subject, body_html, send_pct) VALUES (?, ?, ?, ?, ?, ?)`
  );
  const tx = db.transaction(vs => vs.forEach(v => insert.run(uuidv4(), req.params.id, v.variant, v.subject||null, v.body_html||null, v.send_pct||50)));
  tx(variants);
  res.status(201).json({ campaign_id: req.params.id, variants_created: variants.length });
});

// ── CLONE CAMPAIGN
// POST /campaigns/:id/clone
router.post('/:id/clone', (req, res) => {
  const src = db.prepare('SELECT * FROM campaigns WHERE id = ?').get(req.params.id);
  if (!src) return res.status(404).json({ error: 'Campaign not found' });
  const id = uuidv4();
  db.prepare(`
    INSERT INTO campaigns (id, name, type, subject, from_name, from_email, reply_to,
      body_html, body_text, list_id, owner_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, `${src.name} (Copy)`, src.type, src.subject, src.from_name, src.from_email,
          src.reply_to, src.body_html, src.body_text, src.list_id, src.owner_id);
  db.prepare(`INSERT INTO campaign_stats (id, campaign_id) VALUES (?, ?)`).run(uuidv4(), id);
  res.status(201).json({ id, name: `${src.name} (Copy)`, status: 'draft', cloned_from: req.params.id });
});

module.exports = router;
```