# routes/accounts.js — Sections 24 & 33: Accounts

## Sections 24 & 33 — Accounts

File: `routes/accounts.js`

Mount in `server.js`: `app.use('/accounts', require('./routes/accounts'))`

> **Note:** Accounts are the B2B "parent" record (like a Salesforce Account). They map closely to companies but carry contract and hierarchy metadata.
> 

```jsx
const express = require('express');
const router = express.Router();
const db = require('../db');
const { v4: uuidv4 } = require('uuid');

db.exec(`
  CREATE TABLE IF NOT EXISTS accounts (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    domain TEXT,
    industry TEXT,
    size TEXT,
    annual_revenue REAL DEFAULT 0,
    phone TEXT,
    website TEXT,
    address TEXT,
    city TEXT,
    state TEXT,
    country TEXT,
    owner_id TEXT,
    parent_account_id TEXT,
    type TEXT DEFAULT 'customer',
    status TEXT DEFAULT 'active',
    tier TEXT DEFAULT 'standard',
    health_score INTEGER DEFAULT 50,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS account_contacts (
    account_id TEXT NOT NULL,
    contact_id TEXT NOT NULL,
    role TEXT,
    PRIMARY KEY(account_id, contact_id)
  );
  CREATE TABLE IF NOT EXISTS account_notes (
    id TEXT PRIMARY KEY,
    account_id TEXT NOT NULL,
    content TEXT NOT NULL,
    author_id TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(account_id) REFERENCES accounts(id) ON DELETE CASCADE
  );
`);

// ── CREATE ACCOUNT ──────────────────────────────────────────────────────────
// POST /accounts
router.post('/', (req, res) => {
  const {
    name, domain, industry, size, annual_revenue = 0,
    phone, website, address, city, state, country,
    owner_id, parent_account_id, type = 'customer', tier = 'standard'
  } = req.body;
  if (!name) return res.status(400).json({ error: 'name is required' });
  const id = uuidv4();
  db.prepare(`
    INSERT INTO accounts
      (id, name, domain, industry, size, annual_revenue, phone, website,
       address, city, state, country, owner_id, parent_account_id, type, tier)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, name, domain || null, industry || null, size || null,
          annual_revenue, phone || null, website || null, address || null,
          city || null, state || null, country || null, owner_id || null,
          parent_account_id || null, type, tier);
  res.status(201).json({ id, name, type, tier, status: 'active' });
});

// ── LIST ACCOUNTS ────────────────────────────────────────────────────────────
// GET /accounts
router.get('/', (req, res) => {
  const { type, status, tier, owner_id, search, page = 1, limit = 50 } = req.query;
  let query = 'SELECT * FROM accounts WHERE 1=1';
  const params = [];
  if (type)     { query += ' AND type = ?';     params.push(type); }
  if (status)   { query += ' AND status = ?';   params.push(status); }
  if (tier)     { query += ' AND tier = ?';     params.push(tier); }
  if (owner_id) { query += ' AND owner_id = ?'; params.push(owner_id); }
  if (search)   { query += ' AND name LIKE ?';  params.push(`%${search}%`); }
  const offset = (parseInt(page) - 1) * parseInt(limit);
  query += ' ORDER BY name ASC LIMIT ? OFFSET ?';
  params.push(parseInt(limit), offset);
  const accounts = db.prepare(query).all(...params);
  res.json({ accounts, page: parseInt(page), limit: parseInt(limit) });
});

// ── GET ACCOUNT ─────────────────────────────────────────────────────────────
// GET /accounts/:id
router.get('/:id', (req, res) => {
  const account = db.prepare('SELECT * FROM accounts WHERE id = ?').get(req.params.id);
  if (!account) return res.status(404).json({ error: 'Account not found' });
  // Contacts associated
  const contacts = db.prepare(`
    SELECT c.id, c.first_name, c.last_name, c.email, ac.role
    FROM account_contacts ac
    JOIN contacts c ON c.id = ac.contact_id
    WHERE ac.account_id = ?
  `).all(req.params.id);
  // Deals
  const deals = db.prepare(
    `SELECT id, name, amount, status, stage_id FROM deals WHERE company_id = ? OR contact_id IN
     (SELECT contact_id FROM account_contacts WHERE account_id = ?)
     LIMIT 20`
  ).all(req.params.id, req.params.id);
  // Child accounts
  const children = db.prepare(
    'SELECT id, name, type, tier FROM accounts WHERE parent_account_id = ?'
  ).all(req.params.id);
  const notes = db.prepare(
    'SELECT * FROM account_notes WHERE account_id = ? ORDER BY created_at DESC'
  ).all(req.params.id);
  res.json({ ...account, contacts, deals, child_accounts: children, notes });
});

// ── UPDATE ACCOUNT ───────────────────────────────────────────────────────────
// PATCH /accounts/:id
router.patch('/:id', (req, res) => {
  const fields = [
    'name','domain','industry','size','annual_revenue','phone','website',
    'address','city','state','country','owner_id','parent_account_id',
    'type','status','tier','health_score'
  ];
  const updates = {};
  fields.forEach(f => { if (req.body[f] !== undefined) updates[f] = req.body[f]; });
  if (Object.keys(updates).length > 0) {
    const setClauses = Object.keys(updates).map(f => `${f} = ?`).join(', ');
    const info = db.prepare(
      `UPDATE accounts SET ${setClauses}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`
    ).run(...Object.values(updates), req.params.id);
    if (info.changes === 0) return res.status(404).json({ error: 'Account not found' });
  }
  res.json(db.prepare('SELECT * FROM accounts WHERE id = ?').get(req.params.id));
});

// ── DELETE ACCOUNT ───────────────────────────────────────────────────────────
// DELETE /accounts/:id
router.delete('/:id', (req, res) => {
  const info = db.prepare('DELETE FROM accounts WHERE id = ?').run(req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: 'Account not found' });
  res.json({ success: true });
});

// ── ADD CONTACT TO ACCOUNT ───────────────────────────────────────────────────
// POST /accounts/:id/contacts
router.post('/:id/contacts', (req, res) => {
  const { contact_id, role } = req.body;
  if (!contact_id) return res.status(400).json({ error: 'contact_id required' });
  try {
    db.prepare(
      `INSERT INTO account_contacts (account_id, contact_id, role) VALUES (?, ?, ?)`
    ).run(req.params.id, contact_id, role || null);
    res.status(201).json({ account_id: req.params.id, contact_id, role });
  } catch (e) {
    res.status(409).json({ error: 'Contact already associated' });
  }
});

// ── REMOVE CONTACT FROM ACCOUNT ──────────────────────────────────────────────
// DELETE /accounts/:id/contacts/:contactId
router.delete('/:id/contacts/:contactId', (req, res) => {
  const info = db.prepare(
    'DELETE FROM account_contacts WHERE account_id = ? AND contact_id = ?'
  ).run(req.params.id, req.params.contactId);
  if (info.changes === 0) return res.status(404).json({ error: 'Association not found' });
  res.json({ success: true });
});

// ── ADD NOTE ─────────────────────────────────────────────────────────────────
// POST /accounts/:id/notes
router.post('/:id/notes', (req, res) => {
  const { content, author_id } = req.body;
  if (!content) return res.status(400).json({ error: 'content required' });
  const id = uuidv4();
  db.prepare(
    `INSERT INTO account_notes (id, account_id, content, author_id) VALUES (?, ?, ?, ?)`
  ).run(id, req.params.id, content, author_id || null);
  res.status(201).json({ id, account_id: req.params.id, content, author_id });
});

// ── UPDATE HEALTH SCORE ───────────────────────────────────────────────────────
// PATCH /accounts/:id/health
router.patch('/:id/health', (req, res) => {
  const { health_score } = req.body;
  if (health_score === undefined) return res.status(400).json({ error: 'health_score required' });
  const info = db.prepare(
    `UPDATE accounts SET health_score = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`
  ).run(Math.min(100, Math.max(0, parseInt(health_score))), req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: 'Account not found' });
  res.json({ account_id: req.params.id, health_score });
});

// ── ACCOUNT HIERARCHY ─────────────────────────────────────────────────────────
// GET /accounts/:id/hierarchy
router.get('/:id/hierarchy', (req, res) => {
  const account = db.prepare('SELECT * FROM accounts WHERE id = ?').get(req.params.id);
  if (!account) return res.status(404).json({ error: 'Account not found' });
  const parent = account.parent_account_id
    ? db.prepare('SELECT id, name, type, tier FROM accounts WHERE id = ?').get(account.parent_account_id)
    : null;
  const children = db.prepare(
    'SELECT id, name, type, tier FROM accounts WHERE parent_account_id = ?'
  ).all(req.params.id);
  res.json({ account: { id: account.id, name: account.name }, parent, children });
});

// ── ACCOUNT SUMMARY / 360 VIEW ───────────────────────────────────────────────
// GET /accounts/:id/summary
router.get('/:id/summary', (req, res) => {
  const account = db.prepare('SELECT * FROM accounts WHERE id = ?').get(req.params.id);
  if (!account) return res.status(404).json({ error: 'Account not found' });
  const contact_count = db.prepare(
    'SELECT COUNT(*) AS cnt FROM account_contacts WHERE account_id = ?'
  ).get(req.params.id).cnt;
  const open_deals = db.prepare(
    `SELECT COUNT(*) AS cnt, COALESCE(SUM(amount),0) AS pipeline
     FROM deals WHERE company_id = ? AND status = 'open'`
  ).get(req.params.id);
  const won_deals = db.prepare(
    `SELECT COUNT(*) AS cnt, COALESCE(SUM(amount),0) AS revenue
     FROM deals WHERE company_id = ? AND status = 'won'`
  ).get(req.params.id);
  res.json({
    account: { id: account.id, name: account.name, tier: account.tier, health_score: account.health_score },
    contact_count,
    open_deals: open_deals.cnt,
    pipeline_value: open_deals.pipeline,
    won_deals: won_deals.cnt,
    total_revenue: won_deals.revenue
  });
});

module.exports = router;
```