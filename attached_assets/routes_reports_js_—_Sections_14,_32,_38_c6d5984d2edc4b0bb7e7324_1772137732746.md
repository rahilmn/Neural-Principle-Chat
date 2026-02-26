# routes/reports.js — Sections 14, 32, 38

Covers **Section 14** (HubSpot Reporting), **Section 32** (Apollo Analytics), and **Section 38** (Mailchimp Reports) — pre-built dashboards, custom reports, sales analytics, activity reports, and campaign reports.

```jsx
// routes/reports.js
const express = require('express');
const router = express.Router();
const db = require('../db');

// ── § 14.1 / 32.1  Pre-Built Dashboards ───────────────────
// GET /reports/dashboards
// Returns a list of available dashboards
router.get('/dashboards', (req, res) => {
  res.json([
    { name: 'Sales Home',         url: '/reports/sales-home' },
    { name: 'Deal Pipeline',      url: '/reports/pipeline' },
    { name: 'Activity Report',    url: '/reports/activity' },
    { name: 'Email Engagement',   url: '/reports/email-engagement' },
    { name: 'Prospecting Activity', url: '/reports/prospecting' },
    { name: 'Revenue Forecast',   url: '/reports/forecast' }
  ]);
});

// ── § 14.4 / 32.4  Sales Analytics ───────────────────────
// GET /reports/sales-home?owner_id=&pipeline_id=&date_from=&date_to=
router.get('/sales-home', (req, res) => {
  const { owner_id, pipeline_id, date_from, date_to } = req.query;

  let dealsQ = 'SELECT * FROM deals WHERE 1=1';
  const dp = [];
  if (owner_id)    { dealsQ += ' AND owner_id=?';    dp.push(owner_id); }
  if (pipeline_id) { dealsQ += ' AND pipeline_id=?'; dp.push(pipeline_id); }
  if (date_from)   { dealsQ += ' AND created_at>=?'; dp.push(date_from); }
  if (date_to)     { dealsQ += ' AND created_at<=?'; dp.push(date_to); }

  const deals = db.prepare(dealsQ).all(...dp);
  const won   = deals.filter(d => d.status === 'won');
  const open  = deals.filter(d => d.status === 'open');
  const lost  = deals.filter(d => d.status === 'lost');

  res.json({
    total_deals:    deals.length,
    deals_won:      won.length,
    deals_lost:     lost.length,
    deals_open:     open.length,
    total_revenue:  won.reduce((s, d) => s + d.amount, 0),
    open_pipeline:  open.reduce((s, d) => s + d.amount, 0),
    weighted_pipeline: open.reduce((s, d) => s + d.amount * (d.probability / 100), 0)
  });
});

// ── § 14.3 / 32.3  Pipeline Conversion Report ────────────
// GET /reports/pipeline?pipeline_id=
router.get('/pipeline', (req, res) => {
  const { pipeline_id } = req.query;
  const stages = pipeline_id
    ? db.prepare('SELECT * FROM pipeline_stages WHERE pipeline_id=? ORDER BY stage_order ASC').all(pipeline_id)
    : db.prepare('SELECT * FROM pipeline_stages ORDER BY stage_order ASC').all();

  const result = stages.map(stage => {
    const deals = db.prepare('SELECT * FROM deals WHERE stage_id=?').all(stage.id);
    return {
      stage_name: stage.name,
      stage_id:   stage.id,
      deal_count: deals.length,
      total_value: deals.reduce((s, d) => s + d.amount, 0),
      weighted_value: deals.reduce((s, d) => s + d.amount * (stage.probability / 100), 0)
    };
  });

  res.json(result);
});

// ── § 14.3 / 32.3  Activity Report ───────────────────────
// GET /reports/activity?owner_id=&type=&date_from=&date_to=
router.get('/activity', (req, res) => {
  const { owner_id, type, date_from, date_to } = req.query;
  let q = 'SELECT type, COUNT(*) as count FROM activities WHERE 1=1';
  const params = [];
  if (owner_id)  { q += ' AND owner_id=?';    params.push(owner_id); }
  if (type)      { q += ' AND type=?';         params.push(type); }
  if (date_from) { q += ' AND created_at>=?';  params.push(date_from); }
  if (date_to)   { q += ' AND created_at<=?';  params.push(date_to); }
  q += ' GROUP BY type';
  const summary = db.prepare(q).all(...params);

  // per-rep breakdown
  let repQ = 'SELECT owner_id, COUNT(*) as count FROM activities WHERE 1=1';
  const repParams = [...params];
  if (date_from) {} // already in params
  repQ += ' GROUP BY owner_id';
  const byRep = db.prepare(
    `SELECT owner_id, COUNT(*) as count FROM activities WHERE 1=1${owner_id?' AND owner_id=?':''}${type?' AND type=?':''}${date_from?' AND created_at>=?':''}${date_to?' AND created_at<=?':''} GROUP BY owner_id`
  ).all(...params);

  res.json({ by_type: summary, by_rep: byRep });
});

// ── § 32.2  Email Engagement Report ─────────────────────
// GET /reports/email-engagement
router.get('/email-engagement', (req, res) => {
  const emailActivities = db.prepare(`SELECT * FROM activities WHERE type='email'`).all();
  res.json({
    total_sent: emailActivities.length,
    // In a real CRM, track opens/clicks via webhook callbacks
    note: 'Integrate with email provider webhooks to track opens and clicks'
  });
});

// ── § 38.1  Campaign Report ─────────────────────────────
// GET /reports/campaigns/:campaign_id
router.get('/campaigns/:campaign_id', (req, res) => {
  const campaign = db.prepare('SELECT * FROM campaigns WHERE id=?').get(req.params.campaign_id);
  if (!campaign) return res.status(404).json({ error: 'not_found' });

  // audience size
  const audience_size = campaign.audience_id
    ? db.prepare(`SELECT COUNT(*) AS c FROM audience_members WHERE audience_id=? AND status='subscribed'`).get(campaign.audience_id)?.c || 0
    : 0;

  res.json({
    campaign_id: campaign.id,
    name: campaign.name,
    status: campaign.status,
    total_sent: audience_size,
    // Extend with real open/click tracking via event logs
    open_rate: null,
    click_rate: null,
    unsubscribes: null,
    bounces: null
  });
});

// ── § 38.10  Audience Growth Report ─────────────────────
// GET /reports/audience-growth?audience_id=
router.get('/audience-growth', (req, res) => {
  const { audience_id } = req.query;
  let q = `SELECT DATE(created_at) as date, COUNT(*) as new_subscribers
           FROM audience_members WHERE status='subscribed'`;
  const params = [];
  if (audience_id) { q += ' AND audience_id=?'; params.push(audience_id); }
  q += ' GROUP BY DATE(created_at) ORDER BY date ASC';
  res.json(db.prepare(q).all(...params));
});

// ── § 14.3  Custom Report ───────────────────────────────
// POST /reports/custom
// Body: { object: 'contacts'|'deals'|'activities', measures, dimensions, filters }
router.post('/custom', (req, res) => {
  const { object, measures = ['count'], dimensions = [], filters = [] } = req.body;
  const tableMap = { contacts: 'contacts', deals: 'deals', activities: 'activities' };
  const table = tableMap[object];
  if (!table) return res.status(400).json({ error: 'invalid object' });

  const selectParts = [];
  for (const d of dimensions) selectParts.push(`${d}`);
  if (measures.includes('count')) selectParts.push('COUNT(*) as count');
  if (measures.includes('sum_amount') && object === 'deals') selectParts.push('SUM(amount) as sum_amount');

  let q = `SELECT ${selectParts.join(',')} FROM ${table} WHERE 1=1`;
  const params = [];
  for (const f of filters) {
    q += ` AND ${f.field}=?`; params.push(f.value);
  }
  if (dimensions.length) q += ` GROUP BY ${dimensions.join(',')}`;

  res.json(db.prepare(q).all(...params));
});

module.exports = router;
```