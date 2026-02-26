# routes/enrichment.js — Section 29: Data Enrichment

## Section 29 — Data Enrichment

File: `routes/enrichment.js`

Mount in `server.js`: `app.use('/enrichment', require('./routes/enrichment'))`

> **Note:** This module simulates enrichment responses. In production, swap the `simulateEnrichment` helper with real API calls to Clearbit, Apollo, [Hunter.io](http://Hunter.io), etc.
> 

```jsx
const express = require('express');
const router = express.Router();
const db = require('../db');
const { v4: uuidv4 } = require('uuid');

db.exec(`
  CREATE TABLE IF NOT EXISTS enrichment_jobs (
    id TEXT PRIMARY KEY,
    object_type TEXT NOT NULL,
    object_id TEXT NOT NULL,
    provider TEXT DEFAULT 'manual',
    status TEXT DEFAULT 'pending',
    result TEXT,
    fields_updated TEXT,
    error TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    completed_at DATETIME
  );
`);

// ── SIMULATE ENRICHMENT (replace with real API in production) ──────────────────
const simulateEnrichment = (objectType, objectData) => {
  if (objectType === 'contact') {
    return {
      job_title: objectData.job_title || 'VP of Engineering',
      linkedin_url: `https://linkedin.com/in/${(objectData.first_name || 'user').toLowerCase()}`,
      twitter_handle: `@${(objectData.first_name || 'user').toLowerCase()}`,
      location: 'San Francisco, CA',
      bio: 'Experienced professional in technology and growth.',
      avatar_url: 'https://example.com/avatar.jpg'
    };
  }
  if (objectType === 'company') {
    return {
      industry: objectData.industry || 'Software',
      size: objectData.size || '51-200',
      annual_revenue: objectData.annual_revenue || 5000000,
      description: 'A leading software company.',
      founded_year: 2010,
      linkedin_url: `https://linkedin.com/company/${(objectData.name || 'company').toLowerCase().replace(/\s+/g, '-')}`,
      tech_stack: ['React', 'Node.js', 'PostgreSQL']
    };
  }
  return {};
};

// ── ENRICH CONTACT ──────────────────────────────────────────────────────────
// POST /enrichment/contacts/:id
router.post('/contacts/:id', (req, res) => {
  const contact = db.prepare('SELECT * FROM contacts WHERE id = ?').get(req.params.id);
  if (!contact) return res.status(404).json({ error: 'Contact not found' });

  const provider = req.body.provider || 'clearbit';
  const jobId = uuidv4();

  // Create job record
  db.prepare(`
    INSERT INTO enrichment_jobs (id, object_type, object_id, provider, status)
    VALUES (?, 'contact', ?, ?, 'running')
  `).run(jobId, req.params.id, provider);

  // Simulate enrichment
  const enriched = simulateEnrichment('contact', contact);
  const fieldsToUpdate = {};
  if (!contact.job_title && enriched.job_title) fieldsToUpdate.job_title = enriched.job_title;
  // In production: update additional fields like linkedin_url, twitter_handle, etc.
  // These would be stored in property_values table for custom fields

  if (Object.keys(fieldsToUpdate).length > 0) {
    const setClauses = Object.keys(fieldsToUpdate).map(f => `${f} = ?`).join(', ');
    db.prepare(`UPDATE contacts SET ${setClauses}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`)
      .run(...Object.values(fieldsToUpdate), req.params.id);
  }

  // Mark job complete
  db.prepare(`
    UPDATE enrichment_jobs SET
      status = 'completed',
      result = ?,
      fields_updated = ?,
      completed_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(
    JSON.stringify(enriched),
    JSON.stringify(Object.keys(fieldsToUpdate)),
    jobId
  );

  res.json({
    job_id: jobId,
    contact_id: req.params.id,
    provider,
    status: 'completed',
    enriched_data: enriched,
    fields_updated: Object.keys(fieldsToUpdate)
  });
});

// ── ENRICH COMPANY ──────────────────────────────────────────────────────────
// POST /enrichment/companies/:id
router.post('/companies/:id', (req, res) => {
  const company = db.prepare('SELECT * FROM companies WHERE id = ?').get(req.params.id);
  if (!company) return res.status(404).json({ error: 'Company not found' });

  const provider = req.body.provider || 'clearbit';
  const jobId = uuidv4();

  db.prepare(`
    INSERT INTO enrichment_jobs (id, object_type, object_id, provider, status)
    VALUES (?, 'company', ?, ?, 'running')
  `).run(jobId, req.params.id, provider);

  const enriched = simulateEnrichment('company', company);
  const fieldsToUpdate = {};
  if (!company.industry && enriched.industry) fieldsToUpdate.industry = enriched.industry;
  if (!company.size && enriched.size) fieldsToUpdate.size = enriched.size;
  if (!company.annual_revenue && enriched.annual_revenue) fieldsToUpdate.annual_revenue = enriched.annual_revenue;
  if (!company.description && enriched.description) fieldsToUpdate.description = enriched.description;

  if (Object.keys(fieldsToUpdate).length > 0) {
    const setClauses = Object.keys(fieldsToUpdate).map(f => `${f} = ?`).join(', ');
    db.prepare(`UPDATE companies SET ${setClauses}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`)
      .run(...Object.values(fieldsToUpdate), req.params.id);
  }

  db.prepare(`
    UPDATE enrichment_jobs SET
      status = 'completed',
      result = ?,
      fields_updated = ?,
      completed_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(
    JSON.stringify(enriched),
    JSON.stringify(Object.keys(fieldsToUpdate)),
    jobId
  );

  res.json({
    job_id: jobId,
    company_id: req.params.id,
    provider,
    status: 'completed',
    enriched_data: enriched,
    fields_updated: Object.keys(fieldsToUpdate)
  });
});

// ── BULK ENRICH CONTACTS ─────────────────────────────────────────────────────
// POST /enrichment/bulk/contacts
// Body: { contact_ids: [...], provider }
router.post('/bulk/contacts', (req, res) => {
  const { contact_ids, provider = 'clearbit' } = req.body;
  if (!Array.isArray(contact_ids)) return res.status(400).json({ error: 'contact_ids[] required' });

  const results = [];
  const tx = db.transaction((ids) => {
    ids.forEach(cid => {
      const contact = db.prepare('SELECT * FROM contacts WHERE id = ?').get(cid);
      if (!contact) { results.push({ contact_id: cid, status: 'not_found' }); return; }
      const enriched = simulateEnrichment('contact', contact);
      const jobId = uuidv4();
      db.prepare(`
        INSERT INTO enrichment_jobs (id, object_type, object_id, provider, status, result, completed_at)
        VALUES (?, 'contact', ?, ?, 'completed', ?, CURRENT_TIMESTAMP)
      `).run(jobId, cid, provider, JSON.stringify(enriched));
      results.push({ contact_id: cid, job_id: jobId, status: 'completed' });
    });
  });
  tx(contact_ids);
  res.json({ results, total: results.length });
});

// ── LOOKUP BY EMAIL (find/enrich by email without existing record) ──────────────
// GET /enrichment/lookup?email=xxx
router.get('/lookup', (req, res) => {
  const { email, domain } = req.query;
  if (!email && !domain) return res.status(400).json({ error: 'email or domain required' });
  // Simulate lookup
  const result = email ? {
    email,
    first_name: email.split('@')[0].split('.')[0],
    last_name: email.split('@')[0].split('.')[1] || '',
    company: domain || email.split('@')[1].split('.')[0],
    job_title: 'Founder',
    linkedin_url: `https://linkedin.com/in/${email.split('@')[0]}`,
    confidence: 0.87
  } : {
    domain,
    name: domain.split('.')[0],
    industry: 'Technology',
    size: '11-50',
    annual_revenue: 2000000,
    founded_year: 2015,
    confidence: 0.95
  };
  res.json({ query: { email, domain }, result });
});

// ── LIST ENRICHMENT JOBS ──────────────────────────────────────────────────────
// GET /enrichment/jobs
router.get('/jobs', (req, res) => {
  const { object_type, status, provider } = req.query;
  let query = 'SELECT * FROM enrichment_jobs WHERE 1=1';
  const params = [];
  if (object_type) { query += ' AND object_type = ?'; params.push(object_type); }
  if (status)      { query += ' AND status = ?';      params.push(status); }
  if (provider)    { query += ' AND provider = ?';    params.push(provider); }
  query += ' ORDER BY created_at DESC LIMIT 100';
  const jobs = db.prepare(query).all(...params);
  res.json({ jobs: jobs.map(j => ({ ...j, result: j.result ? JSON.parse(j.result) : null })), total: jobs.length });
});

// ── GET JOB STATUS ───────────────────────────────────────────────────────────
// GET /enrichment/jobs/:id
router.get('/jobs/:id', (req, res) => {
  const job = db.prepare('SELECT * FROM enrichment_jobs WHERE id = ?').get(req.params.id);
  if (!job) return res.status(404).json({ error: 'Job not found' });
  res.json({ ...job, result: job.result ? JSON.parse(job.result) : null });
});

module.exports = router;
```