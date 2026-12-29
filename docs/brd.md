# Business requirements document

**Author** · Ajay Reddy Gopu

## BRD 01 · Business case

People arranging a local activity need a reliable time, a price and practical information about the trip. Independent providers need to fill released capacity without handling the same questions repeatedly. SlotCraft puts those tasks in a shared view. The product promise is measurable time saved between finding an activity and having a usable plan.

**Sponsor** — Founder. **Decision owner** — Product. **Users** — Adult customers, independent venues, operators, finance and people staff. **Release boundary** — UK development pilot, fictional data, no admissions or real charges. This document is a review baseline, awaiting stakeholder sign-off.

## Scope and business rules

- One reservation consumes one published unit. The listing states whether that unit represents a person, table, bay or collection window. A request holds capacity until decided or cancelled.
- Providers own accuracy, opening hours, availability and fulfilment. A suggestion never authorises leaving a dependant unsupervised. Display estimates and distinguish them from verified prices.
- The team approves partner venues. Only active venues publish to discovery. Do not market coverage by counting empty service types.
- Prices are GBP. The example annual plans are Free, Personal £12, Plus £24 and Family £39. Values are test assumptions. No partner payout, tax invoice or revenue recognition follows from a demo receipt.
- Defer NHS, major chains, sensitive health bookings and unrestricted consumer sign-up. Do not use any personal child, patient, payroll or bank record for testing.

## Requirements and acceptance

| ID | Need | Acceptance evidence | Status |
| --- | --- | --- | --- |
| BR-01 | Search locally by service, day and price | A customer sees future open sessions in their city and can follow a missing service | Pilot |
| BR-02 | Reserve one place safely | Two people attempt the final place. One wins and the other receives a conflict | Automated |
| BR-03 | Make changes without losing a booking | A move to a full target leaves the original intact. Successful moves preserve status | Automated |
| BR-04 | Suggest a realistic nearby break | A café fits both walks and five minutes spare. A parking estimate covers the whole visit | Automated |
| BR-05 | Learn timing preferences | Saves, requests and enabled routines affect ranking. Search excludes known clashes | Pilot |
| BR-06 | Let businesses control availability | A pending venue cannot publish. Approved owners change capacity, notices, guides and confirmation mode | Pilot |
| BR-07 | Handle support transparently | A requester sees a timeline, stale replies fail, unrelated users cannot read it | Automated |
| BR-08 | Separate operational roles | Finance sees the ledger. Ordinary visitors cannot create employees or issue refunds | Automated in part |
| BR-09 | Test subscriptions safely | A replayed verified test payment creates one receipt. Non-test keys are refused | Mock provider |
| BR-10 | Maintain records and consent | Export own data, change notification choices and raise a privacy request | Manual review |
| BR-11 | Maintain an auditable release | Dev change includes source, migration impact, handbook, tests, approval and rollback | Process |
| BR-12 | Enable external proof and navigation | Approved mappings give separate provider scores. Travel links are suppressed on sample locations | Configuration needed |

## Assumptions to prove

These are proposed experiments and thresholds. Do not present them as results. Recruit test participants with consent after the privacy review. Collect anonymous timings separately. The current product does not instrument the full funnel.

| Hypothesis | Experiment | Decision threshold |
| --- | --- | --- |
| We save meaningful time | 20 adults plan the same activity and stop with usual tools and with SlotCraft. Alternate task order | Median time falls at least 30% with no increase in mistakes |
| Supply is fresh enough | Five independent venues compare 100 listings with actual diaries for two weeks | At least 95 match. Pause a venue on repeated discrepancies |
| Nearby suggestions are practical | Walk 20 sample routes at the listed times, including an accessible route | At least 18 fit the return window. Suppress any unsafe suggestion |
| Alerts add value | Count confirmed bookings after requested alerts and cancellations over four weeks | Review conversion and opt-outs before changing frequency |
| Subscription value is credible | Show an explicit price to 30 returning testers and record stated intent separately from payment | Run a paid trial only after legal and billing approval. Model net margin before scaling |

## Release decision

Product reviews task completion, complaints and listing freshness. Engineering reviews concurrent booking tests and recovery evidence. Security reviews identities, suppliers and retention. Finance signs off reconciliation separately. Any unauthorised access, oversold unit or real payment stops the pilot. No approval is implied by a passing build.
