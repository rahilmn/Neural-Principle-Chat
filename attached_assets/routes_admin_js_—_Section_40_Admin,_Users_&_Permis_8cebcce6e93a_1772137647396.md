# routes/admin.js — Section 40: Admin, Users & Permissions

## Section 40 — Admin: Users, Roles, Permissions & Workspace Settings

File: `routes/admin.js`

Mount in `server.js`: `app.use('/admin', require('./routes/admin'))`

```jsx
const express = require('express');
const router = express.Router();
const db = require('../db');
const { v4: uuidv4 } = require('uuid');

db.exec(`
  CREATE TABLE IF NOT EXISTS admin_users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    role_id TEXT,
    status TEXT DEFAULT 'active',
    last_login DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS admin_roles (
    id TEXT PRIMARY KEY,
    name TEXT UNIQUE NOT NULL,
    description TEXT,
    is_system INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS role_permissions (
    role_id TEXT NOT NULL,
    resource TEXT NOT NULL,
    action TEXT NOT NULL,
    PRIMARY KEY(role_id, resource, action)
  );
  CREATE TABLE IF NOT EXISTS workspace_settings (
    key TEXT PRIMARY KEY,
    value TEXT,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS audit_logs (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    action TEXT NOT NULL,
    resource TEXT,
    resource_id TEXT,
    details TEXT,
    ip_address TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS api_keys (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    name TEXT NOT NULL,
    key_hash TEXT NOT NULL,
    scopes TEXT,
    last_used DATETIME,
    expires_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS teams (
    id TEXT PRIMARY KEY,
    name TEXT UNIQUE NOT NULL,
    description TEXT,
    manager_id TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS team_members (
    team_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    PRIMARY KEY(team_id, user_id)
  );
`);

// Helper — log audit event
const audit = (userId, action, resource, resourceId, details, ip) => {
  db.prepare(`INSERT INTO audit_logs (id, user_id, action, resource, resource_id, details, ip_address) VALUES (?,?,?,?,?,?,?)`)
    .run(uuidv4(), userId||null, action, resource||null, resourceId||null, details ? JSON.stringify(details) : null, ip||null);
};

// ══════════════════════════════════════════════════════
// USERS
// ══════════════════════════════════════════════════════

// POST /admin/users  Body: { email, name, role_id }
router.post('/users', (req, res) => {
  const { email, name, role_id } = req.body;
  if (!email || !name) return res.status(400).json({ error: 'email and name required' });
  const id = uuidv4();
  try {
    db.prepare(`INSERT INTO admin_users (id, email, name, role_id) VALUES (?,?,?,?)`).run(id, email, name, role_id||null);
    audit(null, 'user_created', 'admin_users', id, { email, name }, req.ip);
    res.status(201).json({ id, email, name, role_id, status: 'active' });
  } catch { res.status(409).json({ error: 'Email already exists' }); }
});

router.get('/users', (req, res) => {
  const { status, role_id } = req.query;
  let q = 'SELECT * FROM admin_users WHERE 1=1'; const p = [];
  if (status)  { q += ' AND status=?';  p.push(status); }
  if (role_id) { q += ' AND role_id=?'; p.push(role_id); }
  res.json({ users: db.prepare(q + ' ORDER BY name ASC').all(...p) });
});

router.get('/users/:id', (req, res) => {
  const u = db.prepare('SELECT * FROM admin_users WHERE id=?').get(req.params.id);
  if (!u) return res.status(404).json({ error: 'User not found' });
  const role = u.role_id ? db.prepare('SELECT * FROM admin_roles WHERE id=?').get(u.role_id) : null;
  const perms = u.role_id ? db.prepare('SELECT resource, action FROM role_permissions WHERE role_id=?').all(u.role_id) : [];
  res.json({ ...u, role, permissions: perms });
});

router.patch('/users/:id', (req, res) => {
  const { name, role_id, status } = req.body;
  const info = db.prepare(`UPDATE admin_users SET
    name=COALESCE(?,name), role_id=COALESCE(?,role_id), status=COALESCE(?,status),
    updated_at=CURRENT_TIMESTAMP WHERE id=?`).run(name||null, role_id||null, status||null, req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: 'User not found' });
  audit(null, 'user_updated', 'admin_users', req.params.id, req.body, req.ip);
  res.json(db.prepare('SELECT * FROM admin_users WHERE id=?').get(req.params.id));
});

router.delete('/users/:id', (req, res) => {
  if (db.prepare('DELETE FROM admin_users WHERE id=?').run(req.params.id).changes === 0)
    return res.status(404).json({ error: 'User not found' });
  audit(null, 'user_deleted', 'admin_users', req.params.id, null, req.ip);
  res.json({ success: true });
});

// POST /admin/users/:id/deactivate
router.post('/users/:id/deactivate', (req, res) => {
  db.prepare(`UPDATE admin_users SET status='inactive', updated_at=CURRENT_TIMESTAMP WHERE id=?`).run(req.params.id);
  audit(null, 'user_deactivated', 'admin_users', req.params.id, null, req.ip);
  res.json({ user_id: req.params.id, status: 'inactive' });
});

// POST /admin/users/:id/reactivate
router.post('/users/:id/reactivate', (req, res) => {
  db.prepare(`UPDATE admin_users SET status='active', updated_at=CURRENT_TIMESTAMP WHERE id=?`).run(req.params.id);
  audit(null, 'user_reactivated', 'admin_users', req.params.id, null, req.ip);
  res.json({ user_id: req.params.id, status: 'active' });
});

// ══════════════════════════════════════════════════════
// ROLES
// ══════════════════════════════════════════════════════

router.post('/roles', (req, res) => {
  const { name, description } = req.body;
  if (!name) return res.status(400).json({ error: 'name required' });
  const id = uuidv4();
  try {
    db.prepare(`INSERT INTO admin_roles (id, name, description) VALUES (?,?,?)`).run(id, name, description||null);
    res.status(201).json({ id, name, description });
  } catch { res.status(409).json({ error: 'Role name already exists' }); }
});

router.get('/roles', (req, res) => {
  const roles = db.prepare('SELECT * FROM admin_roles ORDER BY name').all();
  res.json({ roles });
});

router.get('/roles/:id', (req, res) => {
  const role = db.prepare('SELECT * FROM admin_roles WHERE id=?').get(req.params.id);
  if (!role) return res.status(404).json({ error: 'Role not found' });
  const perms = db.prepare('SELECT resource, action FROM role_permissions WHERE role_id=?').all(req.params.id);
  const users = db.prepare('SELECT id, name, email FROM admin_users WHERE role_id=?').all(req.params.id);
  res.json({ ...role, permissions: perms, users });
});

router.delete('/roles/:id', (req, res) => {
  const role = db.prepare('SELECT * FROM admin_roles WHERE id=?').get(req.params.id);
  if (!role) return res.status(404).json({ error: 'Role not found' });
  if (role.is_system) return res.status(403).json({ error: 'Cannot delete system role' });
  db.prepare('DELETE FROM admin_roles WHERE id=?').run(req.params.id);
  res.json({ success: true });
});

// ══════════════════════════════════════════════════════
// PERMISSIONS
// ══════════════════════════════════════════════════════

// PUT /admin/roles/:id/permissions  Body: { permissions: [{ resource, action }] }
router.put('/roles/:id/permissions', (req, res) => {
  const { permissions } = req.body;
  if (!Array.isArray(permissions)) return res.status(400).json({ error: 'permissions[] required' });
  db.transaction((perms) => {
    db.prepare('DELETE FROM role_permissions WHERE role_id=?').run(req.params.id);
    const ins = db.prepare('INSERT OR IGNORE INTO role_permissions (role_id, resource, action) VALUES (?,?,?)');
    perms.forEach(p => ins.run(req.params.id, p.resource, p.action));
  })(permissions);
  res.json({ role_id: req.params.id, permissions_set: permissions.length });
});

// GET /admin/users/:id/can?resource=contacts&action=delete
router.get('/users/:id/can', (req, res) => {
  const { resource, action } = req.query;
  const u = db.prepare('SELECT role_id FROM admin_users WHERE id=?').get(req.params.id);
  if (!u) return res.status(404).json({ error: 'User not found' });
  const allowed = u.role_id
    ? !!db.prepare('SELECT 1 FROM role_permissions WHERE role_id=? AND resource=? AND action=?').get(u.role_id, resource, action)
    : false;
  res.json({ user_id: req.params.id, resource, action, allowed });
});

// ══════════════════════════════════════════════════════
// TEAMS
// ══════════════════════════════════════════════════════

router.post('/teams', (req, res) => {
  const { name, description, manager_id } = req.body;
  if (!name) return res.status(400).json({ error: 'name required' });
  const id = uuidv4();
  db.prepare('INSERT INTO teams (id, name, description, manager_id) VALUES (?,?,?,?)').run(id, name, description||null, manager_id||null);
  res.status(201).json({ id, name });
});

router.get('/teams', (req, res) => {
  res.json({ teams: db.prepare('SELECT * FROM teams ORDER BY name').all() });
});

router.get('/teams/:id', (req, res) => {
  const team = db.prepare('SELECT * FROM teams WHERE id=?').get(req.params.id);
  if (!team) return res.status(404).json({ error: 'Team not found' });
  const members = db.prepare(`SELECT u.id, u.name, u.email FROM team_members tm JOIN admin_users u ON u.id=tm.user_id WHERE tm.team_id=?`).all(req.params.id);
  res.json({ ...team, members });
});

router.post('/teams/:id/members', (req, res) => {
  const { user_ids } = req.body;
  if (!Array.isArray(user_ids)) return res.status(400).json({ error: 'user_ids[] required' });
  const ins = db.prepare('INSERT OR IGNORE INTO team_members (team_id, user_id) VALUES (?,?)');
  db.transaction(ids => ids.forEach(uid => ins.run(req.params.id, uid)))(user_ids);
  res.json({ team_id: req.params.id, added: user_ids.length });
});

router.delete('/teams/:id/members/:userId', (req, res) => {
  db.prepare('DELETE FROM team_members WHERE team_id=? AND user_id=?').run(req.params.id, req.params.userId);
  res.json({ success: true });
});

// ══════════════════════════════════════════════════════
// WORKSPACE SETTINGS
// ══════════════════════════════════════════════════════

router.get('/settings', (req, res) => {
  const rows = db.prepare('SELECT key, value FROM workspace_settings').all();
  const settings = {};
  rows.forEach(r => {
    try { settings[r.key] = JSON.parse(r.value); } catch { settings[r.key] = r.value; }
  });
  res.json({ settings });
});

// PUT /admin/settings  Body: { settings: { company_name: 'Acme', ... } }
router.put('/settings', (req, res) => {
  const { settings } = req.body;
  if (!settings) return res.status(400).json({ error: 'settings object required' });
  const upsert = db.prepare(`INSERT INTO workspace_settings (key, value, updated_at) VALUES (?,?,CURRENT_TIMESTAMP)
    ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=CURRENT_TIMESTAMP`);
  db.transaction(s => Object.entries(s).forEach(([k, v]) => upsert.run(k, JSON.stringify(v))))(settings);
  audit(null, 'settings_updated', 'workspace_settings', null, Object.keys(settings), req.ip);
  res.json({ updated: Object.keys(settings).length });
});

// ══════════════════════════════════════════════════════
// API KEYS
// ══════════════════════════════════════════════════════

// POST /admin/users/:userId/api-keys  Body: { name, scopes, expires_at }
router.post('/users/:userId/api-keys', (req, res) => {
  const { name, scopes, expires_at } = req.body;
  if (!name) return res.status(400).json({ error: 'name required' });
  const raw_key = `crm_${uuidv4().replace(/-/g, '')}`;
  const id = uuidv4();
  // In production, hash the key before storing. Storing plain here for simplicity.
  db.prepare(`INSERT INTO api_keys (id, user_id, name, key_hash, scopes, expires_at) VALUES (?,?,?,?,?,?)`)
    .run(id, req.params.userId, name, raw_key,
      scopes ? JSON.stringify(scopes) : null, expires_at||null);
  // Return raw key only on creation — cannot be retrieved again
  res.status(201).json({ id, name, key: raw_key, scopes, expires_at });
});

router.get('/users/:userId/api-keys', (req, res) => {
  const keys = db.prepare('SELECT id, name, scopes, last_used, expires_at, created_at FROM api_keys WHERE user_id=?').all(req.params.userId);
  res.json({ api_keys: keys });
});

router.delete('/users/:userId/api-keys/:keyId', (req, res) => {
  if (db.prepare('DELETE FROM api_keys WHERE id=? AND user_id=?').run(req.params.keyId, req.params.userId).changes === 0)
    return res.status(404).json({ error: 'API key not found' });
  res.json({ revoked: true });
});

// ══════════════════════════════════════════════════════
// AUDIT LOG
// ══════════════════════════════════════════════════════

router.get('/audit', (req, res) => {
  const { user_id, action, resource, limit = 50, offset = 0 } = req.query;
  let q = 'SELECT * FROM audit_logs WHERE 1=1'; const p = [];
  if (user_id)  { q += ' AND user_id=?';  p.push(user_id); }
  if (action)   { q += ' AND action=?';   p.push(action); }
  if (resource) { q += ' AND resource=?'; p.push(resource); }
  q += ' ORDER BY created_at DESC LIMIT ? OFFSET ?'; p.push(Number(limit), Number(offset));
  const rows = db.prepare(q).all(...p);
  const total = db.prepare('SELECT COUNT(*) AS cnt FROM audit_logs').get().cnt;
  res.json({ logs: rows, total, limit: Number(limit), offset: Number(offset) });
});

module.exports = router;
```