# routes/deals.js — Sections 3, 25, 45

Covers **Section 3** (HubSpot Deal Management), **Section 25** (Apollo Deal Management), and **Section 45** (Pipedrive Deal Management) — including line items, products, rotting, forecast, and won/lost.

```jsx
// routes/deals.js
const express = require('express');
const router = express.Router();
const db = require('../db');
const { v4: uuidv4 } = require('uuid');

// ── § 3.1 / 25.1 / 45.1  Create Deal ─────────────────────
// POST /deals
// Body: { name, pipeline_id, stage_id, amount, close_date, owner_id, contact_id, company_id }
router.post('/', (req, res) => {
  const { name, pipeline_id, stage_id, amount, close_date, owner_id, contact_id, company_id } = req.body;
  if (!name) return res.status(400).json({ error: 'name is required' });

  // auto-set probability from stage
  const stage = stage_id ? db.prepare('SELECT probability FROM pipeline_stages WHERE id = ?').get(stage_id) : null;

  const id = uuidv4();
  db.prepare(`
    INSERT INTO deals (id, name, pipeline_id, stage_id, amount, close_date, owner_id, probability)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, name, pipeline_id, stage_id, amount || 0, close_date, owner_id, stage?.probability || 0);

  // § 3.2  auto-associate contact / company
  if (contact_id) db.prepare(`INSERT OR IGNORE INTO associations (id, from_type, from_id, to_type, to_id) VALUES (?, 'deal', ?, 'contact', ?)`).run(uuidv4(), id, contact_id);
  if (company_id) db.prepare(`INSERT OR IGNORE INTO associations (id, from_type, from_id, to_type, to_id) VALUES (?, 'deal', ?, 'company', ?)`).run(uuidv4(), id, company_id);

  res.status(201).json({ id });
});

// ── § 3.3 / 25.2 / 45.3  View / Open Deal Record ─────────
// GET /deals/:id
router.get('/:id', (req, res) => {
  const deal = db.prepare('SELECT * FROM deals WHERE id = ?').get(req.params.id);
  if (!deal) return res.status(404).json({ error: 'not_found' });

  const line_items = db.prepare(`
    SELECT li.*, p.name as product_name FROM line_items li
    LEFT JOIN products p ON p.id = li.product_id
    WHERE li.deal_id = ?
  `).all(req.params.id);

  const associations = db.prepare(`SELECT * FROM associations WHERE from_type='deal' AND from_id=?`).all(req.params.id);

  // § 45.15  rotting: days since last activity
  const lastActivity = db.prepare(`SELECT created_at FROM activities WHERE linked_deal_id = ? ORDER BY created_at DESC LIMIT 1`).get(req.params.id);
  const stage = deal.stage_id ? db.prepare('SELECT rotting_days FROM pipeline_stages WHERE id = ?').get(deal.stage_id) : null;
  let rotting = false;
  if (lastActivity && stage?.rotting_days) {
    const diffDays = (Date.now() - new Date(lastActivity.created_at)) / 86400000;
    rotting = diffDays > stage.rotting_days;
  }

  res.json({ ...deal, line_items, associations, rotting });
});

// ── § 3.3  List / Filter Deals ────────────────────────────
// GET /deals?pipeline_id=&stage_id=&status=&owner_id=
router.get('/', (req, res) => {
  const { pipeline_id, stage_id, status, owner_id, limit = 50, offset = 0 } = req.query;
  let query = 'SELECT * FROM deals WHERE 1=1';
  const params = [];
  if (pipeline_id) { query += ' AND pipeline_id = ?'; params.push(pipeline_id); }
  if (stage_id) { query += ' AND stage_id = ?'; params.push(stage_id); }
  if (status) { query += ' AND status = ?'; params.push(status); }
  if (owner_id) { query += ' AND owner_id = ?'; params.push(owner_id); }
  query += ' LIMIT ? OFFSET ?'; params.push(Number(limit), Number(offset));
  res.json(db.prepare(query).all(...params));
});

// ── § 3.4 / 45.4  Edit Deal Properties ────────────────────
// PATCH /deals/:id
router.patch('/:id', (req, res) => {
  const deal = db.prepare('SELECT id FROM deals WHERE id = ?').get(req.params.id);
  if (!deal) return res.status(404).json({ error: 'not_found' });

  const allowed = ['name','pipeline_id','stage_id','amount','close_date','owner_id','probability'];
  const updates = [];
  const params = [];
  for (const key of allowed) {
    if (req.body[key] !== undefined) {
      updates.push(`${key} = ?`);
      params.push(req.body[key]);
      // auto-update probability when stage changes
      if (key === 'stage_id') {
        const stage = db.prepare('SELECT probability FROM pipeline_stages WHERE id = ?').get(req.body[key]);
        if (stage) { updates.push('probability = ?'); params.push(stage.probability); }
      }
    }
  }
  updates.push(`updated_at = datetime('now')`);
  params.push(req.params.id);
  db.prepare(`UPDATE deals SET ${updates.join(', ')} WHERE id = ?`).run(...params);
  res.json({ updated: true });
});

// ── § 3.5 / 45.5  Move Deal Through Stages ────────────────
// POST /deals/:id/move-stage
// Body: { stage_id }
router.post('/:id/move-stage', (req, res) => {
  const { stage_id } = req.body;
  const stage = db.prepare('SELECT * FROM pipeline_stages WHERE id = ?').get(stage_id);
  if (!stage) return res.status(404).json({ error: 'stage_not_found' });
  db.prepare(`UPDATE deals SET stage_id = ?, probability = ?, updated_at = datetime('now') WHERE id = ?`)
    .run(stage_id, stage.probability, req.params.id);
  res.json({ stage_id, probability: stage.probability });
});

// ── § 3.6 / 45.6  Mark Deal as Won ───────────────────────
// POST /deals/:id/won
router.post('/:id/won', (req, res) => {
  db.prepare(`UPDATE deals SET status='won', probability=100, updated_at=datetime('now') WHERE id=?`).run(req.params.id);
  res.json({ status: 'won' });
});

// ── § 3.6 / 45.7  Mark Deal as Lost ──────────────────────
// POST /deals/:id/lost
// Body: { lost_reason }
router.post('/:id/lost', (req, res) => {
  db.prepare(`UPDATE deals SET status='lost', lost_reason=?, probability=0, updated_at=datetime('now') WHERE id=?`)
    .run(req.body.lost_reason, req.params.id);
  res.json({ status: 'lost' });
});

// ── § 45.8  Reopen a Closed Deal ─────────────────────────
// POST /deals/:id/reopen
// Body: { stage_id }
router.post('/:id/reopen', (req, res) => {
  db.prepare(`UPDATE deals SET status='open', stage_id=?, lost_reason=NULL, updated_at=datetime('now') WHERE id=?`)
    .run(req.body.stage_id, req.params.id);
  res.json({ status: 'open' });
});

// ── § 3.7 / 45.9  Delete Deal ────────────────────────────
// DELETE /deals/:id
router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM line_items WHERE deal_id = ?').run(req.params.id);
  db.prepare('DELETE FROM deals WHERE id = ?').run(req.params.id);
  res.json({ deleted: true });
});

// ── § 3.8 / 45.10  Merge Duplicate Deals ─────────────────
// POST /deals/:id/merge
// Body: { duplicate_id }
router.post('/:id/merge', (req, res) => {
  const { duplicate_id } = req.body;
  db.prepare(`UPDATE activities SET linked_deal_id=? WHERE linked_deal_id=?`).run(req.params.id, duplicate_id);
  db.prepare(`UPDATE line_items SET deal_id=? WHERE deal_id=?`).run(req.params.id, duplicate_id);
  db.prepare(`UPDATE associations SET from_id=? WHERE from_type='deal' AND from_id=?`).run(req.params.id, duplicate_id);
  db.prepare('DELETE FROM deals WHERE id = ?').run(duplicate_id);
  res.json({ merged: true, surviving_id: req.params.id });
});

// ── § 3.9 / 45.11  Add Products / Line Items to a Deal ───
// POST /deals/:id/line-items
// Body: { product_id, quantity, unit_price, discount, billing_frequency }
router.post('/:id/line-items', (req, res) => {
  const deal = db.prepare('SELECT id FROM deals WHERE id = ?').get(req.params.id);
  if (!deal) return res.status(404).json({ error: 'deal_not_found' });

  const { product_id, quantity = 1, unit_price, discount = 0, billing_frequency } = req.body;
  const product = product_id ? db.prepare('SELECT * FROM products WHERE id = ?').get(product_id) : null;
  const effective_price = unit_price ?? product?.unit_price ?? 0;

  const id = uuidv4();
  db.prepare(`
    INSERT INTO line_items (id, deal_id, product_id, quantity, unit_price, discount, billing_frequency)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(id, req.params.id, product_id, quantity, effective_price, discount, billing_frequency || product?.billing_frequency);

  // recalculate deal amount
  _recalcDealAmount(req.params.id);
  res.status(201).json({ id });
});

// ── § 3.9 / 45.12  Edit / Remove Line Item ───────────────
// PATCH /deals/:id/line-items/:item_id
router.patch('/:id/line-items/:item_id', (req, res) => {
  const { quantity, unit_price, discount } = req.body;
  const updates = []; const params = [];
  if (quantity !== undefined) { updates.push('quantity = ?'); params.push(quantity); }
  if (unit_price !== undefined) { updates.push('unit_price = ?'); params.push(unit_price); }
  if (discount !== undefined) { updates.push('discount = ?'); params.push(discount); }
  if (updates.length === 0) return res.status(400).json({ error: 'no_fields' });
  params.push(req.params.item_id);
  db.prepare(`UPDATE line_items SET ${updates.join(', ')} WHERE id = ?`).run(...params);
  _recalcDealAmount(req.params.id);
  res.json({ updated: true });
});

// DELETE /deals/:id/line-items/:item_id
router.delete('/:id/line-items/:item_id', (req, res) => {
  db.prepare('DELETE FROM line_items WHERE id = ?').run(req.params.item_id);
  _recalcDealAmount(req.params.id);
  res.json({ deleted: true });
});

// ── § 3.10 / 45.20  Bulk Actions on Deals ────────────────
// POST /deals/bulk
// Body: { ids: [], action: 'assign_owner'|'move_to_stage'|'delete', payload: {} }
router.post('/bulk', (req, res) => {
  const { ids, action, payload } = req.body;
  if (!ids?.length) return res.status(400).json({ error: 'ids_required' });
  const ph = ids.map(() => '?').join(',');

  if (action === 'assign_owner') {
    db.prepare(`UPDATE deals SET owner_id=? WHERE id IN (${ph})`).run(payload.owner_id, ...ids);
  } else if (action === 'move_to_stage') {
    db.prepare(`UPDATE deals SET stage_id=? WHERE id IN (${ph})`).run(payload.stage_id, ...ids);
  } else if (action === 'delete') {
    db.prepare(`DELETE FROM deals WHERE id IN (${ph})`).run(...ids);
  } else {
    return res.status(400).json({ error: 'unknown_action' });
  }
  res.json({ affected: ids.length });
});

// ── helpers ───────────────────────────────────────────────
function _recalcDealAmount(deal_id) {
  const items = db.prepare('SELECT quantity, unit_price, discount FROM line_items WHERE deal_id = ?').all(deal_id);
  const total = items.reduce((sum, li) => {
    const discounted = li.unit_price * (1 - (li.discount || 0) / 100);
    return sum + discounted * li.quantity;
  }, 0);
  db.prepare(`UPDATE deals SET amount = ? WHERE id = ?`).run(total, deal_id);
}

module.exports = router;
```