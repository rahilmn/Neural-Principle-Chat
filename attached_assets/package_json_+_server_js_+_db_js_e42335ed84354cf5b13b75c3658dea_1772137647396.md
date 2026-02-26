# package.json + server.js + db.js

# package.json

```json
{
  "name": "crm-api",
  "version": "1.0.0",
  "description": "Full B2B CRM REST API",
  "main": "server.js",
  "scripts": {
    "start": "node server.js"
  },
  "dependencies": {
    "express": "^4.18.2",
    "better-sqlite3": "^9.4.3",
    "multer": "^1.4.5-lts.1",
    "csv-parse": "^5.5.3",
    "uuid": "^9.0.0",
    "cors": "^2.8.5"
  }
}
```

---

# server.js

```jsx
const express = require('express');
const cors = require('cors');
const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ── Route mounts ──────────────────────────────────────────
app.use('/contacts',      require('./routes/contacts'));
app.use('/companies',     require('./routes/companies'));
app.use('/deals',         require('./routes/deals'));
app.use('/activities',    require('./routes/activities'));
app.use('/associations',  require('./routes/associations'));
app.use('/import',        require('./routes/import'));
app.use('/export',        require('./routes/export'));
app.use('/pipelines',     require('./routes/pipelines'));
app.use('/workflows',     require('./routes/workflows'));
app.use('/sequences',     require('./routes/sequences'));
app.use('/email',         require('./routes/email_calendar'));
app.use('/quotes',        require('./routes/quotes'));
app.use('/lists',         require('./routes/lists'));
app.use('/reports',       require('./routes/reports'));
app.use('/forecasting',   require('./routes/forecasting'));
app.use('/playbooks',     require('./routes/playbooks'));
app.use('/documents',     require('./routes/documents'));
app.use('/deduplication', require('./routes/deduplication'));
app.use('/properties',    require('./routes/properties'));
app.use('/integrations',  require('./routes/integrations'));
app.use('/leads',         require('./routes/leads'));
app.use('/accounts',      require('./routes/accounts'));
app.use('/enrichment',    require('./routes/enrichment'));
app.use('/campaigns',     require('./routes/campaigns'));
app.use('/automations',   require('./routes/automations'));
app.use('/audience',      require('./routes/audience'));
app.use('/templates',     require('./routes/templates'));
app.use('/admin',         require('./routes/admin'));

// Health check
app.get('/', (req, res) => res.json({ status: 'CRM API running' }));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`CRM API listening on port ${PORT}`));
```

---

# db.js

```jsx
const Database = require('better-sqlite3');
const db = new Database('./crm.db');

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// ── Schema ────────────────────────────────────────────────
db.exec(`
  CREATE TABLE IF NOT EXISTS contacts (
    id TEXT PRIMARY KEY,
    first_name TEXT,
    last_name TEXT,
    email TEXT UNIQUE,
    phone TEXT,
    job_title TEXT,
    lifecycle_stage TEXT DEFAULT 'lead',
    owner_id TEXT,
    marketing_status TEXT DEFAULT 'marketing',
    subscription_status TEXT DEFAULT 'subscribed',
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS companies (
    id TEXT PRIMARY KEY,
    name TEXT,
    domain TEXT UNIQUE,
    industry TEXT,
    phone TEXT,
    address TEXT,
    owner_id TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS deals (
    id TEXT PRIMARY KEY,
    name TEXT,
    pipeline_id TEXT,
    stage_id TEXT,
    amount REAL DEFAULT 0,
    close_date TEXT,
    owner_id TEXT,
    status TEXT DEFAULT 'open',
    lost_reason TEXT,
    probability REAL DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS activities (
    id TEXT PRIMARY KEY,
    type TEXT,
    subject TEXT,
    description TEXT,
    outcome TEXT,
    duration INTEGER,
    direction TEXT,
    due_date TEXT,
    done INTEGER DEFAULT 0,
    priority TEXT DEFAULT 'medium',
    owner_id TEXT,
    linked_contact_id TEXT,
    linked_company_id TEXT,
    linked_deal_id TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS associations (
    id TEXT PRIMARY KEY,
    from_type TEXT,
    from_id TEXT,
    to_type TEXT,
    to_id TEXT,
    label TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS pipelines (
    id TEXT PRIMARY KEY,
    name TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS pipeline_stages (
    id TEXT PRIMARY KEY,
    pipeline_id TEXT REFERENCES pipelines(id),
    name TEXT,
    probability REAL DEFAULT 0,
    rotting_days INTEGER DEFAULT 30,
    stage_order INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS lists (
    id TEXT PRIMARY KEY,
    name TEXT,
    type TEXT DEFAULT 'static',
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS list_members (
    list_id TEXT REFERENCES lists(id),
    contact_id TEXT,
    added_at TEXT DEFAULT (datetime('now')),
    PRIMARY KEY (list_id, contact_id)
  );

  CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY,
    name TEXT,
    sku TEXT,
    unit_price REAL,
    billing_frequency TEXT DEFAULT 'one-time',
    description TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS line_items (
    id TEXT PRIMARY KEY,
    deal_id TEXT REFERENCES deals(id),
    product_id TEXT REFERENCES products(id),
    quantity REAL DEFAULT 1,
    unit_price REAL,
    discount REAL DEFAULT 0,
    billing_frequency TEXT
  );

  CREATE TABLE IF NOT EXISTS quotes (
    id TEXT PRIMARY KEY,
    deal_id TEXT REFERENCES deals(id),
    name TEXT,
    expiration_date TEXT,
    status TEXT DEFAULT 'draft',
    esignature INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS workflows (
    id TEXT PRIMARY KEY,
    name TEXT,
    type TEXT,
    trigger_type TEXT,
    active INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS sequences (
    id TEXT PRIMARY KEY,
    name TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS sequence_steps (
    id TEXT PRIMARY KEY,
    sequence_id TEXT REFERENCES sequences(id),
    step_order INTEGER,
    type TEXT,
    delay_days INTEGER DEFAULT 1,
    subject TEXT,
    body TEXT
  );

  CREATE TABLE IF NOT EXISTS sequence_enrollments (
    id TEXT PRIMARY KEY,
    sequence_id TEXT REFERENCES sequences(id),
    contact_id TEXT,
    current_step INTEGER DEFAULT 0,
    status TEXT DEFAULT 'active',
    enrolled_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS properties (
    id TEXT PRIMARY KEY,
    object_type TEXT,
    name TEXT,
    label TEXT,
    field_type TEXT,
    property_group TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS leads (
    id TEXT PRIMARY KEY,
    title TEXT,
    contact_name TEXT,
    email TEXT,
    phone TEXT,
    organization TEXT,
    source TEXT,
    value REAL,
    labels TEXT,
    owner_id TEXT,
    status TEXT DEFAULT 'open',
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS campaigns (
    id TEXT PRIMARY KEY,
    name TEXT,
    type TEXT,
    status TEXT DEFAULT 'draft',
    subject TEXT,
    preview_text TEXT,
    from_name TEXT,
    from_email TEXT,
    audience_id TEXT,
    html_content TEXT,
    send_time TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS audiences (
    id TEXT PRIMARY KEY,
    name TEXT,
    from_name TEXT,
    from_email TEXT,
    double_optin INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS audience_members (
    id TEXT PRIMARY KEY,
    audience_id TEXT REFERENCES audiences(id),
    email TEXT,
    first_name TEXT,
    last_name TEXT,
    status TEXT DEFAULT 'subscribed',
    tags TEXT DEFAULT '[]',
    groups TEXT DEFAULT '[]',
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS email_templates (
    id TEXT PRIMARY KEY,
    name TEXT,
    subject TEXT,
    html TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS automations (
    id TEXT PRIMARY KEY,
    name TEXT,
    type TEXT DEFAULT 'classic',
    status TEXT DEFAULT 'draft',
    trigger_type TEXT,
    audience_id TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE,
    name TEXT,
    role TEXT DEFAULT 'author',
    two_fa INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS playbooks (
    id TEXT PRIMARY KEY,
    name TEXT,
    content TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS documents (
    id TEXT PRIMARY KEY,
    name TEXT,
    file_path TEXT,
    tracking_link TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS integrations (
    id TEXT PRIMARY KEY,
    name TEXT,
    config TEXT DEFAULT '{}',
    connected INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now'))
  );
`);

module.exports = db;
```