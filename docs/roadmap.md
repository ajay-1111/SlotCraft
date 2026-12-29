# Roadmap and future scope

**Author** · Ajay Reddy Gopu

## Delivery order

This is a proposal for prioritisation. No future feature in this register should be advertised as available. Each row requires an assigned owner, an issue, acceptance criteria, privacy review and a rollback plan.

| ID | Initiative | Dependency and acceptance |
| --- | --- | --- |
| F-01 | Hosted team pilot | Configure Dev, verify rejected identities, second-account booking and rollback |
| F-02 | Safe reservation expiry | Agree hold duration by business type. Concurrent expiry and confirmation cannot both win |
| F-03 | Reliable notifications | Transactional outbox, unique delivery keys, retries, bounce handling, quiet hours and closed-app push |
| F-04 | Data quality and speed | Stable venue IDs, freshness badges, indexed scoped reads, cursor pagination and load testing |
| F-05 | Independent partner onboarding | Verify ownership, terms, insurance where relevant, access needs and inventory freshness in one district |
| F-06 | Better nearby planning | Walking routes, accessible paths, actual opening exceptions, tariff validity and maximum-stay logic |
| F-07 | Provider integrations | Contracts, permission, attribution, token rotation, quota limits, outage fallback and revocation |
| F-08 | Payment readiness | Signed webhooks, replay defence, reconciliation, tax review, disputes, renewals, refunds and payout controls |
| F-09 | Privacy operations | Retention jobs, verified erasure, full export, preference audit and supplier deletion evidence |
| F-10 | Booking concierge | Compare suggestions with the existing search results for accuracy and relevance. Require explicit consent before any write and show cost limits |
| F-11 | Native apps | Prove demand for native functions, share contracts, test deep links, secure storage and store release paths |
| F-12 | Sector-specific engines | Seated events, nights, equipment, deposits, staff calendars and stock reservations each require distinct inventory rules |

## Milestone gates

**Team-only Dev** — Complete F-01, measure the booking journey and collect a prioritised defect list. Use only fictional inventory.

**Invited independent venues** — Address expiry, reliability, privacy and inventory integrity first. Recruit a small cohort in a compact UK area before spending on acquisition. Review each business category for safeguarding, licensing and cancellation issues. Test the business portal with a real operator before onboarding others.

**Consumer pilot** — Confirm sufficient fresh supply and support coverage. Measure actual time saved against [the assumptions](brd.md). Keep a non-paying trial until payment and compliance gates are approved. Monitor partner repeat use and cancellations before increasing spend.

**Scale** — Increase coverage one district at a time. Measure latency, data transfer, provider cost, acquisition cost and retention by cohort. Split infrastructure only when a specific constraint has been measured.

## Commercial model to validate

For each plan calculate annual gross receipts as paid accounts multiplied by annual price. Subtract applicable tax, payment fees, refunds, sponsorship credits, service-provider usage and support to estimate contribution. Subtract staffing, insurance, hosting and acquisition to estimate operating result. Separate annual cash collection from revenue recognition. Do not treat sample subscribers as demand.

At the illustrative £24 annual tier, 1,000 paid accounts would generate £24,000 in gross annual billings before those costs. A £1 million gross run rate at the same price requires 41,667 paid accounts. This is arithmetic, not a forecast.

## Explicitly deferred

NHS and clinical workflows, major supermarket and national chain slot engines, autonomous cancellation, unattended real-money transactions and government identity integrations remain outside this release. Reopen each only with evidence of authorised access, operational ownership and an approved risk assessment.
