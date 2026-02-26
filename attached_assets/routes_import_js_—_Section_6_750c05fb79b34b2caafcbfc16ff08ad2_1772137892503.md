# routes/import.js — Section 6

Covers **Section 6** — CSV import for Contacts, Companies, and Deals, with column mapping, deduplication, and multi-object support.

```jsx
// routes/import.js
const express = require('express');
const router = express.Router();
const multer = require('multer');
const { parse } = require('csv-parse/sync');
const fs = require('fs');
const db = require('../db');
const { v4: uuidv4 } = require('uuid');

const upload = multer({ dest: '/tmp/' });

// ── § 6.1 / 6.2  Import Contacts (Quick + Advanced) ──────
// POST /import/contacts
// multipart: file=CSV, body: { mapping: {csv_col: crm_field}, update_existing: true }
router.post('/contacts', upload.single('file'), (req, res) => {
  const mapping = JSON.parse(req.body.mapping || '{}');
  const update_existing = req.body.update_existing !== 'false';
  const raw = fs.readFileSync(req.file.path);
  const rows = parse(raw, { columns: true, skip_empty_lines: true });

  const results = { created: 0, updated: 0, skipped: 0 };

  for (const row of rows) {
    // apply column mapping
    const mapped = {};
    for (const [csv_col, crm_field] of Object.entries(mapping)) {
      if (row[csv_col] !== undefined) mapped[crm_field] = row[csv_col];
    }
    // fallback: try common column names directly
    const email = mapped.email || row.email || row.Email;
    if (!email) { results.skipped++; continue; }

    const first_name = mapped.first_name || row.first_name || row['First Name'] || '';
    const last_name  = mapped.last_name  || row.last_name  || row['Last Name']  || '';
    const phone      = mapped.phone      || row.phone      || row.Phone         || null;
    const job_title  = mapped.job_title  || row.job_title  || row['Job Title']  || null;

    // § 6.1  deduplication by email
    const existing = db.prepare('SELECT id FROM contacts WHERE email=?').get(email);
    if (existing && update_existing) {
      db.prepare(`UPDATE contacts SET first_name=?,last_name=?,phone=?,job_title=?,updated_at=datetime('now') WHERE id=?`)
        .run(first_name, last_name, phone, job_title, existing.id);
      results.updated++;
    } else if (!existing) {
      const id = uuidv4();
      db.prepare(`INSERT INTO contacts (id,first_name,last_name,email,phone,job_title) VALUES (?,?,?,?,?,?)`)
        .run(id, first_name, last_name, email, phone, job_title);
      // auto-associate by domain
      const domain = email.split('@')[1];
      if (domain) {
        const co = db.prepare('SELECT id FROM companies WHERE domain=?').get(domain);
        if (co) db.prepare(`INSERT OR IGNORE INTO associations (id,from_type,from_id,to_type,to_id) VALUES (?,'contact',?,'company',?)`)
          .run(uuidv4(), id, co.id);
      }
      results.created++;
    } else {
      results.skipped++;
    }
  }
  fs.unlinkSync(req.file.path);
  res.json(results);
});

// ── § 6.3  Import Companies ───────────────────────────────
// POST /import/companies
// multipart: file=CSV, body: { mapping }
router.post('/companies', upload.single('file'), (req, res) => {
  const mapping = JSON.parse(req.body.mapping || '{}');
  const raw = fs.readFileSync(req.file.path);
  const rows = parse(raw, { columns: true, skip_empty_lines: true });
  const results = { created: 0, updated: 0, skipped: 0 };

  for (const row of rows) {
    const mapped = {};
    for (const [k, v] of Object.entries(mapping)) { if (row[k] !== undefined) mapped[v] = row[k]; }

    const name   = mapped.name   || row.name   || row['Company Name']   || row['Organization Name'];
    const domain = mapped.domain || row.domain || row['Company Domain'] || row.Domain;
    if (!name) { results.skipped++; continue; }

    const existing = domain ? db.prepare('SELECT id FROM companies WHERE domain=?').get(domain) : null;
    if (existing) {
      db.prepare(`UPDATE companies SET name=?,updated_at=datetime('now') WHERE id=?`).run(name, existing.id);
      results.updated++;
    } else {
      db.prepare(`INSERT INTO companies (id,name,domain,industry,phone,address) VALUES (?,?,?,?,?,?)`)
        .run(uuidv4(), name, domain,
          mapped.industry || row.industry || row.Industry || null,
          mapped.phone    || row.phone    || row.Phone    || null,
          mapped.address  || row.address  || row.Address  || null);
      results.created++;
    }
  }
  fs.unlinkSync(req.file.path);
  res.json(results);
});

// ── § 6.4  Import Deals ───────────────────────────────────
// POST /import/deals
// multipart: file=CSV, body: { mapping, pipeline_id }
router.post('/deals', upload.single('file'), (req, res) => {
  const mapping      = JSON.parse(req.body.mapping || '{}');
  const pipeline_id  = req.body.pipeline_id || null;
  const raw = fs.readFileSync(req.file.path);
  const rows = parse(raw, { columns: true, skip_empty_lines: true });
  const results = { created: 0, skipped: 0 };

  for (const row of rows) {
    const mapped = {};
    for (const [k, v] of Object.entries(mapping)) { if (row[k] !== undefined) mapped[v] = row[k]; }

    const name  = mapped.name  || row.name  || row['Deal Name']  || row.Name;
    const stage = mapped.stage || row.stage || row['Deal Stage'] || row.Stage;
    if (!name) { results.skipped++; continue; }

    const stage_row = stage ? db.prepare(`SELECT id,probability FROM pipeline_stages WHERE name=? AND pipeline_id=?`).get(stage, pipeline_id) : null;

    const id = uuidv4();
    db.prepare(`INSERT INTO deals (id,name,pipeline_id,stage_id,amount,close_date,probability) VALUES (?,?,?,?,?,?,?)`)
      .run(id, name, pipeline_id, stage_row?.id || null,
        parseFloat(mapped.amount || row.amount || row.Amount || '0') || 0,
        mapped.close_date || row.close_date || row['Close Date'] || null,
        stage_row?.probability || 0);

    // auto-associate contact by email if provided
    const email = mapped.contact_email || row.contact_email || row['Contact Email'];
    if (email) {
      const contact = db.prepare('SELECT id FROM contacts WHERE email=?').get(email);
      if (contact) db.prepare(`INSERT OR IGNORE INTO associations (id,from_type,from_id,to_type,to_id) VALUES (?,'deal',?,'contact',?)`)
        .run(uuidv4(), id, contact.id);
    }
    results.created++;
  }
  fs.unlinkSync(req.file.path);
  res.json(results);
});

module.exports = router;
```