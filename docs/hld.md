# High-level design

**Author** · Ajay Reddy Gopu

## HLD 01 · Deployment topology

The browser and installable web app share the same React screens. A single Cloudflare Worker protects the application, static assets, documentation and JSON API. D1 is the system of record for the Dev environment. The diagrams below describe the portable GitHub build.

| Boundary | What crosses it | Control |
| --- | --- | --- |
| Browser to Access | HTTPS request and team identity | Exact hostname, invited identities, session expiry |
| Access to Worker | Signed assertion on each request | Validate signature, issuer, audience, expiry and user identity before serving assets |
| Worker to D1 | Bound SQL statements | Derive actor and capabilities server-side. Scope returned rows |
| Worker to external providers | Test checkout, optional email sink, aggregate scores | Credentials stay in runtime secrets. Only mapped venues use rating APIs |
| GitHub Actions to Cloudflare | Approved commit and pending migrations | Dev environment, branch gate, scoped token and opt-in switch |

## Component ownership

| Component | Responsibility | Failure boundary |
| --- | --- | --- |
| app/page.jsx, directory.jsx, launch.jsx | Shell, discovery, local planner, account and partner controls | Refresh stale views. Avoid claiming success before the server responds |
| worker/index.mjs | Access verification, origin checks, static files and request dispatch | Deny unverified requests, including direct asset URLs |
| app/service.mjs | Account bootstrap, permissions, inventory, operations and messages | Reject invalid or unauthorised transitions |
| app/model.mjs, scheduling.mjs, nearby.mjs | Preference ranking, UK calendar and proximity calculations | Advisory results only. Confirm the slot again on write |
| app/team.jsx and support modules | Reporting, workforce and ticket workflows | Restrict exact role and requester visibility |
| app/stripe.mjs, mail.mjs, reviews.mjs | External service adapters | Mock or disabled until the operator supplies appropriate settings |
| docs and scripts/docs.mjs | Handbook generated from reviewed Markdown | A broken internal document link should fail the build |

## Request lifecycle

1. The visitor opens the stable hostname. Access verifies the invitation. The Worker validates the signed user claim before returning HTML.
2. The client posts an open command. The service loads the current account and role, returns the onboarding screen if needed, and returns a scoped view after acceptance.
3. The browser ranks eligible slots. A booking sends the ID and observed version. The server checks current capacity and availability in the write.
4. The next view reflects server state. Notifications are loaded in the app. The optional email adapter attempts eligible messages. Provider outages must be treated separately from booking success.

## Quality attributes and capacity

| Attribute | Design today | Proposed graduation criterion |
| --- | --- | --- |
| Integrity | Unique reservation and save indexes, guarded updates, batched move | No oversell in repeated last-place load tests on a disposable hosted database |
| Privacy | Origin checks, account role checks, optional services off | Test every role pair and review logs for data minimisation |
| Availability | One Worker and D1, foreground refresh | Demonstrate restore and degraded-provider behaviour before onboarding venues |
| Performance | Static assets, client ranking, capped data reads | Measure p95 and payload size with a realistic catalogue before setting a service objective |
| Accessibility | Native controls, system fonts, reduced motion | Keyboard, screen reader, large text, zoom and touch review |
| Cost | Common backend for application and handbook | Review request, database and email usage per active tester weekly |

The main refresh runs about every 30 seconds. Visible support views check about every five seconds. At 20 continuously active clients this can mean roughly 2,400 general refreshes per hour plus 720 per open support view. A refresh may issue many queries. Instrument rows read, replace broad snapshots with scoped endpoints and add cursor pagination before opening large cohorts.

## Deliberate constraints

The portable build uses React, Vite, a Worker and SQLite-compatible D1. The Worker supplies verified identity and sign-in routes to the booking service. Search and recommendations run locally. Dev requires neither a separate cache nor a native client. Migration to a separate geospatial store or mobile client requires measured demand and a new design decision.

The network does not currently provide guaranteed real-time updates or atomic transactions with external systems. There is no live billing webhook processor, durable outbound queue, clinical workflow or national inventory feed. See [future scope](roadmap.md).
