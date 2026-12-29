# Data dictionary

**Author** · Ajay Reddy Gopu

## Storage model

D1 uses SQLite-compatible tables. db/schema.ts defines the columns. The ordered SQL in drizzle is authoritative for deployment. Relationships below describe application joins. The current schema does not enforce every relationship with a database foreign key.

| Table | Identity and relationship | Purpose and constraint |
| --- | --- | --- |
| people | id from verified identity, unique email | Role snapshot, active flag, plan and preference JSON |
| venues | id, owner links to people | City, address, status, updated and demo flag |
| slots | id, venue links to venues | Service, local date and time, duration, pence, capacity and version |
| requests | id, unique slot plus person | Reservation status and creation time |
| routines | id and person | City, category, comma-separated weekdays, preferred time, enabled |
| saved | unique slot plus person | Bookmark membership |
| messages | id and person, optional slot | Event type, rendered subject, text, read state and delivery state |
| guides | venue primary key | Validated location, places, hours, tariff notes and version |
| booking_rules | id equals venue | Instant mode, notice hours, restricted rota text and version |
| feedback | id equals request | Venue and 1–5 score. A later rating replaces that value |
| extra_kinds | id is service name | Owner-added catalogue services |
| tickets | id, person, optional venue | Channel, status, JSON conversation, timestamps and revision |
| billing | person primary key, unique session | Provider references, plan, test amount and state |
| ledger | id with person association | Category, amount, day, state, demo marker |
| staff | id, unique email | Job, access role, salary and active indicator |
| campaigns | id | Day, cost and funnel counts |
| audit | id, actor and timestamp | Administrative activity. This is not tamper-proof storage |

## Data conventions

Store amounts as integer pence. Convert client pound values once at the service boundary. Store date and time for slots in UK local strings, event timestamps in epoch milliseconds, and ISO UTC calendar events for external import. Preserve status spelling and casing. Treat any text field as potentially sensitive.

## Change procedure

1. Edit db/schema.ts and run `npm run db:generate`. Review the SQL and Drizzle metadata together. Do not edit applied migration files.
2. Prefer additive changes and nullable columns. Use a separate bounded backfill. Document the old and new read paths and the point where rollback becomes unsafe.
3. Run `npm run db:local` twice. The second pass should apply nothing. Run the automated tests against a blank schema and a disposable prior-version fixture before promotion.
4. Record the D1 target, backup timestamp and restore owner outside Git. The Dev workflow applies pending migrations before deploying code. Database changes can survive a failed upload.
5. After deployment, verify the migration list, count key records and test a new booking. Do not commit SQL exports or database snapshots containing actual account data.

## Integrity checks

These read-only checks are intended for a disposable Dev database. An empty result is expected. Investigate before changing records.

```sql
SELECT s.id, s.capacity, COUNT(r.id) AS held
FROM slots s JOIN requests r ON r.slot = s.id
WHERE r.status IN ('Requested','Confirmed')
GROUP BY s.id, s.capacity HAVING COUNT(r.id) > s.capacity;

SELECT r.id FROM requests r
LEFT JOIN slots s ON s.id = r.slot
LEFT JOIN people p ON p.id = r.person
WHERE s.id IS NULL OR p.id IS NULL;
```

## Lifecycle gaps

The export control includes the current profile, personal bookings, ratings, routines, saves, messages, tickets and receipts available in the current state. A capped view may be incomplete. Build a complete server export and verified erasure workflow before handling formal requests at scale. Agree a retention schedule, supplier deletion procedure, backup expiry and legal hold process before collecting real records.
