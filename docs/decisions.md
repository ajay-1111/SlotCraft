# Architecture decisions

**Author** · Ajay Reddy Gopu

## ADR 001 · A portable Dev environment

**Accepted for Dev.** The private pilot assumes a hosting provider that supplies authenticated identity. A public endpoint cannot safely accept the same unsigned identity headers from a browser. The GitHub build uses the shared React screens and booking service with a Vite entry point and Cloudflare Access. The Worker validates signed assertions even for the handbook and assets.

This gives the team its own test environment without sharing the original database. It requires an Access policy and separate user onboarding. Revisit if consumer self-registration becomes a requirement. Do not extend the Dev allowlist into a consumer identity system.

## ADR 002 · One deployable unit and D1

**Accepted for Dev.** App, API and handbook are delivered together. Static pages and React assets come from one build. A D1 binding holds relational state. Conditional SQL protects capacity. The alternate architecture was a separate API service, PostgreSQL and a distributed cache.

The selected approach reduces infrastructure to manage while testing. It lacks road routing, general spatial indexes and an independent job system. Review workload, query volume, lock contention, provider reliability and migration constraints before scaling. No decision has been made to run production on this architecture.

## ADR 003 · Simulate money first

**Accepted for Dev.** Plan selection and reversal work without external accounts. Optional hosted Stripe sandbox Checkout can be enabled separately. The server determines plan and amount. A redirect alone never proves payment. Keep real charging and payouts disabled until signed events, renewal processing, reconciliation, disputes and legal terms are operational.

## ADR 004 · Deterministic suggestions

**Accepted for Dev.** Use local filtering, smoothed ranking, bounded walking estimates and explicit instructions. The team can reproduce a recommendation and measure whether a suggestion fits. There is no autonomous booking process. Assess any replacement ranking service against the same test cases. Keep personal information out of external requests by default.

## ADR 005 · Documentation follows code

**Accepted for Dev.** Keep Markdown, a navigation manifest, theme, diagrams and generator beside the code. The build validates local links and compiles a static handbook. A handbook released with the Worker always comes from the same source commit. A separately hosted preview is a point-in-time copy. Update it explicitly when required.

## New decision template

Copy the structure below into a new numbered section. Never silently replace a superseded decision.

- Identifier, date, owner, status and linked requirement
- Problem, constraints and options evaluated against the same criteria
- Decision and consequences for testing, operations, cost and users
- Rollback or migration route, review trigger and superseding reference
