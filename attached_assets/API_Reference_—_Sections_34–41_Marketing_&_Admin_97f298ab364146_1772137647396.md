# API Reference — Sections 34–41: Marketing & Admin

## Section 41 — API Reference: Sections 34–41

Full endpoint index for all routes introduced in Sections 34–41.

---

### Section 34 — Email Campaigns (`/campaigns`)

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/campaigns` | Create campaign |
| GET | `/campaigns` | List campaigns (filter: status, type) |
| GET | `/campaigns/:id` | Get campaign + stats |
| PATCH | `/campaigns/:id` | Update campaign |
| DELETE | `/campaigns/:id` | Delete campaign |
| POST | `/campaigns/:id/send` | Send / schedule campaign |
| POST | `/campaigns/:id/pause` | Pause active campaign |
| POST | `/campaigns/:id/resume` | Resume paused campaign |
| POST | `/campaigns/:id/cancel` | Cancel campaign |
| POST | `/campaigns/:id/duplicate` | Duplicate campaign |
| POST | `/campaigns/:id/recipients` | Add recipients |
| GET | `/campaigns/:id/recipients` | List recipients |
| DELETE | `/campaigns/:id/recipients/:contactId` | Remove recipient |
| POST | `/campaigns/:id/events` | Record delivery event |
| GET | `/campaigns/:id/events` | List campaign events |
| GET | `/campaigns/:id/performance` | Campaign performance stats |

---

### Section 35 — Marketing Automations (`/automations`)

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/automations` | Create automation |
| GET | `/automations` | List automations (filter: status, trigger_type) |
| GET | `/automations/:id` | Get automation + actions + conditions |
| PATCH | `/automations/:id` | Update automation |
| DELETE | `/automations/:id` | Delete automation |
| POST | `/automations/:id/activate` | Activate automation |
| POST | `/automations/:id/deactivate` | Deactivate automation |
| POST | `/automations/:id/actions` | Add action step |
| PATCH | `/automations/:id/actions/:actionId` | Update action step |
| DELETE | `/automations/:id/actions/:actionId` | Delete action step |
| POST | `/automations/:id/conditions` | Add enrollment condition |
| POST | `/automations/:id/enroll` | Enroll object (contact/deal/etc.) |
| DELETE | `/automations/enrollments/:enrollmentId` | Unenroll |
| POST | `/automations/enrollments/:enrollmentId/execute` | Execute next action (simulate trigger) |
| GET | `/automations/:id/performance` | Enrollment stats + recent logs |

---

### Section 36 — Audience Management (`/audience`)

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/audience/segments` | Create segment (static or dynamic) |
| GET | `/audience/segments` | List segments (filter: type, status) |
| GET | `/audience/segments/:id` | Get segment + member list |
| PATCH | `/audience/segments/:id` | Update segment |
| DELETE | `/audience/segments/:id` | Delete segment |
| POST | `/audience/segments/:id/members` | Add contacts to segment |
| DELETE | `/audience/segments/:id/members` | Remove contacts from segment |
| POST | `/audience/segments/:id/evaluate` | Re-evaluate dynamic segment rules |
| POST | `/audience/suppressions` | Add email to suppression list |
| GET | `/audience/suppressions` | List suppressed emails |
| DELETE | `/audience/suppressions/:email` | Remove email from suppression |
| PUT | `/audience/preferences` | Set subscription preferences for contact |
| GET | `/audience/preferences/:contactId` | Get contact's subscription preferences |
| GET | `/audience/stats` | Audience growth stats |

---

### Section 37 — Templates (`/templates`)

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/templates` | Create template (email, landing_page, sms, push) |
| GET | `/templates` | List templates (filter: type, category, is_public, owner_id, search) |
| GET | `/templates/:id` | Get template + usage count |
| PATCH | `/templates/:id` | Update template (auto-saves version) |
| DELETE | `/templates/:id` | Delete template |
| POST | `/templates/:id/duplicate` | Duplicate template |
| POST | `/templates/:id/preview` | Render template with variable substitution |
| GET | `/templates/:id/variables` | Extract `varName` placeholders |
| GET | `/templates/:id/versions` | List version history |
| POST | `/templates/:id/versions/:versionId/restore` | Restore a previous version |
| POST | `/templates/:id/usage` | Record template usage |

---

### Sections 38–39 — Analytics & Integrations

> Covered by existing route files:
> 

> - **Section 38** → `routes/reports.js` (`/reports`) — see API Reference Sections 14/32/38
> 

> - **Section 39** → `routes/integrations.js` (`/integrations`) — see API Reference Sections 20/39
> 

---

### Section 40 — Admin (`/admin`)

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/admin/users` | Create user |
| GET | `/admin/users` | List users (filter: status, role_id) |
| GET | `/admin/users/:id` | Get user + role + permissions |
| PATCH | `/admin/users/:id` | Update user |
| DELETE | `/admin/users/:id` | Delete user |
| POST | `/admin/users/:id/deactivate` | Deactivate user |
| POST | `/admin/users/:id/reactivate` | Reactivate user |
| GET | `/admin/users/:id/can` | Check permission (`?resource=&action=`) |
| POST | `/admin/roles` | Create role |
| GET | `/admin/roles` | List roles |
| GET | `/admin/roles/:id` | Get role + permissions + assigned users |
| DELETE | `/admin/roles/:id` | Delete role (non-system only) |
| PUT | `/admin/roles/:id/permissions` | Set role permissions (full replace) |
| POST | `/admin/teams` | Create team |
| GET | `/admin/teams` | List teams |
| GET | `/admin/teams/:id` | Get team + members |
| POST | `/admin/teams/:id/members` | Add members to team |
| DELETE | `/admin/teams/:id/members/:userId` | Remove member from team |
| GET | `/admin/settings` | Get workspace settings |
| PUT | `/admin/settings` | Update workspace settings |
| POST | `/admin/users/:userId/api-keys` | Generate API key |
| GET | `/admin/users/:userId/api-keys` | List user's API keys |
| DELETE | `/admin/users/:userId/api-keys/:keyId` | Revoke API key |
| GET | `/admin/audit` | Query audit log (filter: user_id, action, resource) |

---

### DB Tables Introduced in Sections 34–40

| Table | Section |
| --- | --- |
| `campaigns`, `campaign_recipients`, `campaign_events` | 34 |
| `automations`, `automation_actions`, `automation_conditions`, `automation_enrollments`, `automation_logs` | 35 |
| `audience_segments`, `segment_members`, `audience_suppressions`, `subscription_preferences` | 36 |
| `templates`, `template_versions`, `template_usage` | 37 |
| `admin_users`, `admin_roles`, `role_permissions`, `workspace_settings`, `audit_logs`, `api_keys`, `teams`, `team_members` | 40 |