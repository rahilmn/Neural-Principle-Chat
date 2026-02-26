# routes/properties.js — Section 19: Custom Properties

## Section 19 — Custom Properties

File: `routes/properties.js`

Mount in `server.js`: `app.use('/properties', require('./routes/properties'))`

```jsx
const express = require('express');
const router = express.Router();
const db = require('../db');
const { v4: uuidv4 } = require('uuid');

db.exec(`
  CREATE TABLE IF NOT EXISTS custom_properties (
    id TEXT PRIMARY KEY,
    object_type TEXT NOT NULL,
    name TEXT NOT NULL,
    label TEXT NOT NULL,
    field_type TEXT NOT NULL DEFAULT 'text',
    options TEXT,
    required INTEGER DEFAULT 0,
    searchable INTEGER DEFAULT 1,
    group_name TEXT DEFAULT 'Custom',
    sort_order INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS property_values (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL,
    object_id TEXT NOT NULL,
    value TEXT,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(property_id, object_id),
    FOREIGN KEY(property_id) REFERENCES custom_properties(id) ON DELETE CASCADE
  );
  CREATE TABLE IF NOT EXISTS property_groups (
    id TEXT PRIMARY KEY,
    object_type TEXT NOT NULL,
    name TEXT NOT NULL,
    label TEXT NOT NULL,
    sort_order INTEGER DEFAULT 0
  );
`);

// ── CREATE PROPERTY ──────────────────────────────────────────────────────────
// POST /properties
// Body: { object_type, name, label, field_type, options[], required, group_name }
router.post('/', (req, res) => {
  const {
    object_type, name, label, field_type = 'text',
    options, required = false, group_name = 'Custom', sort_order = 0
  } = req.body;
  if (!object_type || !name || !label)
    return res.status(400).json({ error: 'object_type, name, label required' });
  // Check for duplicate name within same object_type
  const dupe = db.prepare(
    'SELECT id FROM custom_properties WHERE object_type = ? AND name = ?'
  ).get(object_type, name);
  if (dupe) return res.status(409).json({ error: 'Property name already exists for this object type' });
  const id = uuidv4();
  db.prepare(`
    INSERT INTO custom_properties
      (id, object_type, name, label, field_type, options, required, group_name, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id, object_type, name, label, field_type,
    options ? JSON.stringify(options) : null,
    required ? 1 : 0, group_name, sort_order
  );
  res.status(201).json({ id, object_type, name, label, field_type, options, required, group_name, sort_order });
});

// ── LIST PROPERTIES BY OBJECT TYPE ──────────────────────────────────────────
// GET /properties/:objectType
router.get('/:objectType', (req, res) => {
  const rows = db.prepare(
    'SELECT * FROM custom_properties WHERE object_type = ? ORDER BY group_name, sort_order'
  ).all(req.params.objectType);
  const props = rows.map(r => ({
    ...r,
    options: r.options ? JSON.parse(r.options) : null,
    required: !!r.required
  }));
  res.json({ object_type: req.params.objectType, properties: props, total: props.length });
});

// ── GET SINGLE PROPERTY ──────────────────────────────────────────────────────
// GET /properties/detail/:id
router.get('/detail/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM custom_properties WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Property not found' });
  res.json({ ...row, options: row.options ? JSON.parse(row.options) : null, required: !!row.required });
});

// ── UPDATE PROPERTY ──────────────────────────────────────────────────────────
// PATCH /properties/detail/:id
router.patch('/detail/:id', (req, res) => {
  const { label, options, required, group_name, sort_order } = req.body;
  const info = db.prepare(`
    UPDATE custom_properties SET
      label      = COALESCE(?, label),
      options    = COALESCE(?, options),
      required   = COALESCE(?, required),
      group_name = COALESCE(?, group_name),
      sort_order = COALESCE(?, sort_order)
    WHERE id = ?
  `).run(
    label || null,
    options !== undefined ? JSON.stringify(options) : null,
    required !== undefined ? (required ? 1 : 0) : null,
    group_name || null,
    sort_order !== undefined ? sort_order : null,
    req.params.id
  );
  if (info.changes === 0) return res.status(404).json({ error: 'Property not found' });
  const row = db.prepare('SELECT * FROM custom_properties WHERE id = ?').get(req.params.id);
  res.json({ ...row, options: row.options ? JSON.parse(row.options) : null });
});

// ── DELETE PROPERTY ──────────────────────────────────────────────────────────
// DELETE /properties/detail/:id
router.delete('/detail/:id', (req, res) => {
  const info = db.prepare('DELETE FROM custom_properties WHERE id = ?').run(req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: 'Property not found' });
  res.json({ success: true });
});

// ── SET PROPERTY VALUE ───────────────────────────────────────────────────────
// PUT /properties/values
// Body: { property_id, object_id, value }
router.put('/values', (req, res) => {
  const { property_id, object_id, value } = req.body;
  if (!property_id || !object_id)
    return res.status(400).json({ error: 'property_id and object_id required' });
  const prop = db.prepare('SELECT * FROM custom_properties WHERE id = ?').get(property_id);
  if (!prop) return res.status(404).json({ error: 'Property not found' });
  const id = uuidv4();
  db.prepare(`
    INSERT INTO property_values (id, property_id, object_id, value, updated_at)
    VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(property_id, object_id)
    DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP
  `).run(id, property_id, object_id, value !== undefined ? String(value) : null);
  res.json({ property_id, object_id, value });
});

// ── GET PROPERTY VALUES FOR OBJECT ───────────────────────────────────────────
// GET /properties/values/:objectId
router.get('/values/:objectId', (req, res) => {
  const rows = db.prepare(`
    SELECT cp.name, cp.label, cp.field_type, cp.group_name, pv.value
    FROM property_values pv
    JOIN custom_properties cp ON cp.id = pv.property_id
    WHERE pv.object_id = ?
    ORDER BY cp.group_name, cp.sort_order
  `).all(req.params.objectId);
  res.json({ object_id: req.params.objectId, values: rows });
});

// ── BULK SET VALUES ───────────────────────────────────────────────────────────
// POST /properties/values/bulk
// Body: { object_id, values: [{ property_id, value }] }
router.post('/values/bulk', (req, res) => {
  const { object_id, values } = req.body;
  if (!object_id || !Array.isArray(values))
    return res.status(400).json({ error: 'object_id and values[] required' });
  const upsert = db.prepare(`
    INSERT INTO property_values (id, property_id, object_id, value, updated_at)
    VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(property_id, object_id)
    DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP
  `);
  const tx = db.transaction((vals) => {
    vals.forEach(({ property_id, value }) => {
      upsert.run(uuidv4(), property_id, object_id, value !== undefined ? String(value) : null);
    });
  });
  tx(values);
  res.json({ success: true, object_id, updated: values.length });
});

// ── PROPERTY GROUPS ───────────────────────────────────────────────────────────
// POST /properties/groups
router.post('/groups', (req, res) => {
  const { object_type, name, label, sort_order = 0 } = req.body;
  if (!object_type || !name || !label)
    return res.status(400).json({ error: 'object_type, name, label required' });
  const id = uuidv4();
  db.prepare(
    `INSERT INTO property_groups (id, object_type, name, label, sort_order) VALUES (?, ?, ?, ?, ?)`
  ).run(id, object_type, name, label, sort_order);
  res.status(201).json({ id, object_type, name, label, sort_order });
});

// GET /properties/groups/:objectType
router.get('/groups/:objectType', (req, res) => {
  const groups = db.prepare(
    'SELECT * FROM property_groups WHERE object_type = ? ORDER BY sort_order'
  ).all(req.params.objectType);
  res.json({ groups, total: groups.length });
});

module.exports = router;
```