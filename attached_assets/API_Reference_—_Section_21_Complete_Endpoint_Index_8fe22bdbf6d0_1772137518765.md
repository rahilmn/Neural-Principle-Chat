# API Reference — Section 21: Complete Endpoint Index

## Section 21 — API Reference

Base URL: `http://localhost:3000`

All request bodies: `Content-Type: application/json`

---

## Contacts — `/contacts`

| Method | Path | Description |
| --- | --- | --- |
| POST | `/contacts` | Create contact |
| GET | `/contacts` | List / search contacts |
| GET | `/contacts/:id` | Get contact |
| PATCH | `/contacts/:id` | Update contact |
| DELETE | `/contacts/:id` | Delete contact |
| POST | `/contacts/:id/merge` | Merge duplicate |
| POST | `/contacts/:id/follow` | Follow contact |
| PATCH | `/contacts/:id/marketing-status` | Set marketing status |
| GET | `/contacts/:id/subscriptions` | Get subscriptions |
| PATCH | `/contacts/:id/subscriptions` | Update subscriptions |
| POST | `/contacts/bulk` | Bulk create/update |
| PATCH | `/contacts/:id/owner` | Change owner |

---

## Companies — `/companies`

| Method | Path | Description |
| --- | --- | --- |
| POST | `/companies` | Create company |
| GET | `/companies` | List / search companies |
| GET | `/companies/:id` | Get company |
| PATCH | `/companies/:id` | Update company |
| DELETE | `/companies/:id` | Delete company |
| POST | `/companies/:id/merge` | Merge duplicate |
| POST | `/companies/:id/follow` | Follow company |
| POST | `/companies/bulk` | Bulk create/update |

---

## Deals — `/deals`

| Method | Path | Description |
| --- | --- | --- |
| POST | `/deals` | Create deal |
| GET | `/deals` | List / search deals |
| GET | `/deals/:id` | Get deal |
| PATCH | `/deals/:id` | Update deal |
| DELETE | `/deals/:id` | Delete deal |
| PATCH | `/deals/:id/stage` | Move to stage |
| POST | `/deals/:id/won` | Mark won |
| POST | `/deals/:id/lost` | Mark lost |
| POST | `/deals/:id/reopen` | Reopen deal |
| POST | `/deals/:id/merge` | Merge duplicate |
| GET | `/deals/:id/line-items` | Get line items |
| POST | `/deals/:id/line-items` | Add line item |
| DELETE | `/deals/:id/line-items/:lineItemId` | Remove line item |
| POST | `/deals/bulk` | Bulk create/update |
| POST | `/deals/:id/recalc` | Recalculate amount |
| GET | `/deals/rotting` | List rotting deals |

---

## Activities — `/activities`

| Method | Path | Description |
| --- | --- | --- |
| POST | `/activities` | Log activity (call/email/meeting/note/task) |
| GET | `/activities` | List activities |
| GET | `/activities/:id` | Get activity |
| PATCH | `/activities/:id` | Edit activity |
| DELETE | `/activities/:id` | Delete activity |
| POST | `/activities/:id/complete` | Complete task |
| POST | `/activities/types` | Create custom type |
| GET | `/activities/types` | List custom types |
| POST | `/activities/bulk-schedule` | Bulk schedule |

---

## Associations — `/associations`

| Method | Path | Description |
| --- | --- | --- |
| POST | `/associations` | Create association |
| GET | `/associations` | Get associations |
| DELETE | `/associations` | Remove association |
| GET | `/associations/timeline/:objectType/:objectId` | Cross-object timeline |
| POST | `/associations/auto-by-domain` | Auto-associate by domain |

---

## Import — `/import`

| Method | Path | Description |
| --- | --- | --- |
| POST | `/import/contacts` | Import contacts CSV |
| POST | `/import/companies` | Import companies CSV |
| POST | `/import/deals` | Import deals CSV |
| GET | `/import/history` | Import history |
| GET | `/import/history/:id` | Import detail + errors |

---

## Export — `/export`

| Method | Path | Description |
| --- | --- | --- |
| GET | `/export/contacts` | Export contacts CSV |
| GET | `/export/companies` | Export companies CSV |
| GET | `/export/deals` | Export deals CSV |

---

## Pipelines — `/pipelines`

| Method | Path | Description |
| --- | --- | --- |
| POST | `/pipelines` | Create pipeline |
| GET | `/pipelines` | List pipelines |
| GET | `/pipelines/:id` | Get pipeline + stages |
| PATCH | `/pipelines/:id` | Update pipeline |
| DELETE | `/pipelines/:id` | Delete pipeline |
| POST | `/pipelines/:id/stages` | Add stage |
| PATCH | `/pipelines/:id/stages/:stageId` | Update stage |
| DELETE | `/pipelines/:id/stages/:stageId` | Delete stage |
| POST | `/pipelines/:id/stages/:stageId/automation` | Set stage automation |
| POST | `/pipelines/switch` | Move deal to different pipeline |

---

## Workflows — `/workflows`

| Method | Path | Description |
| --- | --- | --- |
| POST | `/workflows` | Create workflow |
| GET | `/workflows` | List workflows |
| GET | `/workflows/:id` | Get workflow |
| PATCH | `/workflows/:id` | Update workflow |
| DELETE | `/workflows/:id` | Delete workflow |
| POST | `/workflows/:id/actions` | Add action |
| POST | `/workflows/:id/activate` | Activate |
| POST | `/workflows/:id/deactivate` | Deactivate |
| POST | `/workflows/:id/enroll` | Enroll object |
| GET | `/workflows/:id/performance` | Performance metrics |

---

## Sequences — `/sequences`

| Method | Path | Description |
| --- | --- | --- |
| POST | `/sequences` | Create sequence |
| GET | `/sequences` | List sequences |
| GET | `/sequences/:id` | Get sequence |
| PATCH | `/sequences/:id` | Update sequence |
| DELETE | `/sequences/:id` | Delete sequence |
| POST | `/sequences/:id/steps` | Add step |
| PATCH | `/sequences/:id/steps/:stepId` | Edit step |
| DELETE | `/sequences/:id/steps/:stepId` | Delete step |
| POST | `/sequences/:id/enroll` | Enroll contact |
| POST | `/sequences/enrollments/:id/unenroll` | Unenroll |
| POST | `/sequences/enrollments/:id/pause` | Pause |
| POST | `/sequences/enrollments/:id/resume` | Resume |
| GET | `/sequences/:id/performance` | Performance metrics |

---

## Email & Calendar — `/email`

| Method | Path | Description |
| --- | --- | --- |
| POST | `/email/accounts` | Connect email account |
| GET | `/email/accounts` | List accounts |
| POST | `/email/send` | Send tracked email |
| GET | `/email/inbox` | List inbox messages |
| POST | `/email/calendar/connect` | Connect calendar |
| GET | `/email/calendar/events` | List events |
| POST | `/email/scheduling-pages` | Create scheduling page |
| GET | `/email/scheduling-pages` | List scheduling pages |
| POST | `/email/templates` | Create template |
| GET | `/email/templates` | List templates |
| POST | `/email/snippets` | Create snippet |
| GET | `/email/snippets` | List snippets |

---

## Quotes & Products — `/quotes`

| Method | Path | Description |
| --- | --- | --- |
| POST | `/quotes/products` | Create product |
| GET | `/quotes/products` | List products |
| PATCH | `/quotes/products/:id` | Update product |
| DELETE | `/quotes/products/:id` | Delete product |
| POST | `/quotes` | Create quote |
| GET | `/quotes` | List quotes |
| GET | `/quotes/:id` | Get quote |
| PATCH | `/quotes/:id` | Update quote |
| DELETE | `/quotes/:id` | Delete quote |
| POST | `/quotes/:id/publish` | Publish quote |
| POST | `/quotes/:id/payment-link` | Create payment link |
| POST | `/quotes/:id/sign` | Mark as signed |

---

## Lists — `/lists`

| Method | Path | Description |
| --- | --- | --- |
| POST | `/lists` | Create list |
| GET | `/lists` | List all lists |
| GET | `/lists/:id` | Get list + members |
| PATCH | `/lists/:id` | Update list |
| DELETE | `/lists/:id` | Delete list |
| POST | `/lists/:id/members` | Add members |
| DELETE | `/lists/:id/members` | Remove members |
| POST | `/lists/:id/evaluate` | Evaluate smart list |
| POST | `/lists/bulk-action` | Bulk action on list |

---

## Reports — `/reports`

| Method | Path | Description |
| --- | --- | --- |
| POST | `/reports/dashboards` | Create dashboard |
| GET | `/reports/dashboards` | List dashboards |
| GET | `/reports/sales-home` | Sales home metrics |
| GET | `/reports/pipeline-conversion` | Pipeline funnel |
| GET | `/reports/activities` | Activity report |
| GET | `/reports/email-engagement` | Email engagement |
| GET | `/reports/campaign/:id` | Campaign report |
| GET | `/reports/audience-growth` | Audience growth |
| POST | `/reports/custom` | Run custom report |

---

## Forecasting — `/forecasting`

| Method | Path | Description |
| --- | --- | --- |
| GET | `/forecasting` | View forecast by period |
| GET | `/forecasting/quarter` | Quarterly forecast |
| POST | `/forecasting/submit` | Submit commit/best-case |
| POST | `/forecasting/goals` | Set goals/quotas |
| GET | `/forecasting/goals` | List goals |

---

## Playbooks — `/playbooks`

| Method | Path | Description |
| --- | --- | --- |
| POST | `/playbooks` | Create playbook |
| GET | `/playbooks` | List playbooks |
| GET | `/playbooks/:id` | Get playbook + steps |
| PATCH | `/playbooks/:id` | Update playbook |
| DELETE | `/playbooks/:id` | Delete playbook |
| POST | `/playbooks/:id/steps` | Add step |
| PUT | `/playbooks/:id/steps/reorder` | Reorder steps |
| PATCH | `/playbooks/:id/steps/:stepId` | Update step |
| DELETE | `/playbooks/:id/steps/:stepId` | Delete step |
| POST | `/playbooks/:id/enroll` | Enroll object |
| GET | `/playbooks/:id/enrollments` | List enrollments |
| POST | `/playbooks/enrollments/:id/complete-step` | Complete step |
| DELETE | `/playbooks/enrollments/:id` | Unenroll |
| GET | `/playbooks/:id/performance` | Performance metrics |

---

## Documents — `/documents`

| Method | Path | Description |
| --- | --- | --- |
| POST | `/documents` | Create document |
| GET | `/documents` | List documents |
| GET | `/documents/:id` | Get document |
| PATCH | `/documents/:id` | Update document |
| DELETE | `/documents/:id` | Delete document |
| POST | `/documents/:id/duplicate` | Duplicate / use template |
| POST | `/documents/:id/associate` | Associate to object |
| DELETE | `/documents/:id/associate` | Remove association |
| POST | `/documents/:id/track-view` | Track view event |
| GET | `/documents/:id/analytics` | View analytics |
| POST | `/documents/:id/request-signature` | Request signature |
| POST | `/documents/signatures/:id/sign` | Mark signed |
| POST | `/documents/:id/publish` | Publish / share |

---

## Deduplication — `/deduplication`

| Method | Path | Description |
| --- | --- | --- |
| GET | `/deduplication/contacts` | Find duplicate contacts |
| GET | `/deduplication/companies` | Find duplicate companies |
| POST | `/deduplication/reviews` | Create review pair |
| GET | `/deduplication/reviews` | List reviews |
| POST | `/deduplication/reviews/:id/dismiss` | Dismiss pair |
| POST | `/deduplication/merge/contacts` | Merge contacts |
| POST | `/deduplication/merge/companies` | Merge companies |
| GET | `/deduplication/stats` | Dedup stats |

---

## Properties — `/properties`

| Method | Path | Description |
| --- | --- | --- |
| POST | `/properties` | Create custom property |
| GET | `/properties/:objectType` | List properties for type |
| GET | `/properties/detail/:id` | Get property |
| PATCH | `/properties/detail/:id` | Update property |
| DELETE | `/properties/detail/:id` | Delete property |
| PUT | `/properties/values` | Set property value |
| GET | `/properties/values/:objectId` | Get values for object |
| POST | `/properties/values/bulk` | Bulk set values |
| POST | `/properties/groups` | Create property group |
| GET | `/properties/groups/:objectType` | List groups |

---

## Integrations — `/integrations`

| Method | Path | Description |
| --- | --- | --- |
| GET | `/integrations/catalog` | List available integration types |
| POST | `/integrations/connect` | Connect integration |
| GET | `/integrations` | List connected integrations |
| GET | `/integrations/:id` | Get integration + logs |
| PATCH | `/integrations/:id` | Update config |
| DELETE | `/integrations/:id` | Disconnect |
| POST | `/integrations/:id/test` | Test connection |
| GET | `/integrations/:id/logs` | Get logs |
| POST | `/integrations/webhooks` | Create webhook |
| GET | `/integrations/webhooks` | List webhooks |
| PATCH | `/integrations/webhooks/:id` | Update webhook |
| DELETE | `/integrations/webhooks/:id` | Delete webhook |

---

## Error Format

All errors return JSON:

```json
{ "error": "Human readable message" }
```

HTTP status codes used: `200`, `201`, `400`, `404`, `409`, `500`

---

## Quick Start

```bash
# Install dependencies
npm install

# Start server
node server.js

# Test
curl -X POST http://localhost:3000/contacts \
  -H 'Content-Type: application/json' \
  -d '{"first_name":"Jane","last_name":"Doe","email":"jane@example.com"}'
```