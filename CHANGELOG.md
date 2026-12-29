# Release history

**Author** · Ajay Reddy Gopu

## Unreleased

No subsequent change recorded. Add new entries here with requirement, issue, impact, test evidence and migration notes.

## 0.1.1 · 29 December 2026

- **BR-11** — Added document attribution checks, policy bylines and a handover plan for company accounts.
- Separated sign-in callbacks from the original host and removed the unused reference adapter. The Worker continues to verify signed access claims.
- No database migration, account transfer or production deployment. Roll back the application and handbook together if sign-in or document rendering fails.

## 0.1.0 · 29 December 2026

**Scope** — First portable SlotCraft development baseline. This is an internal test release.

- **BR-01 to BR-06** — Discovery across 17 sectors and 296 service types, local recommendations, bookings, moves, routines, calendar export, partner tools, parking estimates and 27 fictional venues.
- **BR-07 to BR-10** — Ticket timelines, scoped team dashboard, financial simulations, Stripe sandbox adapter, email templates, shared test inbox option and draft policies.
- **BR-11** — Dev-only CI, conditional deployment, Worker identity checks, Markdown handbook, versioned requirements and operational procedures.
- **BR-12** — Optional approved provider ratings and non-demo navigation. No live provider data included.

**Migration** — Apply SQL files 0000 through 0002 in order to a fresh Dev D1 database. The original private pilot is separate.

**Verification scope** — Local automated tests and build checks use synthetic data. Hosted Access identities, sandbox payments, actual email delivery and mobile devices require separate acceptance. No infrastructure deployment approval is implied.

**Rollback** — For a first deployment, disable access and further deployment if verification fails. Preserve D1. On later releases choose a known compatible Worker and follow the recovery runbook.
