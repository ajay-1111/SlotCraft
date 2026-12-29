<div align="center">

<img src="public/slotcraft-mark.png" width="78" alt="SlotCraft symbol">

# SlotCraft

**Author** · Ajay Reddy Gopu

**Your time. Your town. Sorted.**

One place to find a local slot, manage a change and plan the time around it.

[![Dev workflow](https://github.com/ajay-1111/SlotCraft/actions/workflows/dev.yml/badge.svg?branch=Dev)](https://github.com/ajay-1111/SlotCraft/actions)
![Stage](https://img.shields.io/badge/Stage-Dev%20pilot-74195d)
![Runtime](https://img.shields.io/badge/Node.js-24-a0237d)
![Region](https://img.shields.io/badge/Region-UK-fab567)

[**Set up Dev**](docs/dev.md) · [**Browse the handbook**](docs/start.md) · [**Test the app**](docs/walkthrough.md) · [**Release history**](CHANGELOG.md)

<img src="public/slotcraft-town.webp" alt="A riverside high street in warm evening light" width="100%">

</div>

## A morning with SlotCraft

A swim starts at 07:30. A nearby café has space at 07:40. Can you walk there, enjoy a coffee and return before the session ends? The guide checks both walks, adds a five-minute buffer and estimates the parking cost. Every reservation remains a deliberate choice.

| Discover | Plan | Operate |
| --- | --- | --- |
| 296 services in 17 sectors | Routines and availability alerts | Partner publishing and approval |
| Fictional Leeds examples | Request, confirm, move or cancel | Ticket timelines and role-based dashboards |
| Nearby options within 1–2 miles | Calendar export and saved services | Membership simulations and optional test adapters |

> **Dev only.** The repository is public. The hosted team application requires an invitation. Use synthetic data. No live payments, clinical records, production deployments or customer invitations are enabled.

## Start on a Mac or PC

Install Git and Node.js 24. In a terminal run the following commands.

```bash
git clone --branch Dev --single-branch https://github.com/ajay-1111/SlotCraft.git
cd SlotCraft
npm ci
npm run check
npm run dev
```

Open the local address printed by Wrangler, usually http://127.0.0.1:8787. The handbook lives at **/docs/** on the same host. The local owner is simulated. Stop with Control+C and restart to rebuild after changes. Keep the preview on loopback.

## Give the team a test URL

1. Read the [step-by-step setup guide](docs/dev.md). Create an isolated Cloudflare account or scope and D1 database.
2. Protect the GitHub Dev environment and add the scoped deployment credential. Leave the opt-in switch off until ready.
3. Deploy to the Dev Worker. Configure Cloudflare Access and verify an anonymous user cannot reach data.
4. Run the [two-account walkthrough](docs/walkthrough.md). Then enable [Stripe sandbox or the test inbox](docs/integrations.md) separately.

## Handbook

| Product | Engineering | Delivery |
| --- | --- | --- |
| [Business requirements](docs/brd.md) | [High-level design](docs/hld.md) | [Dev setup](docs/dev.md) |
| [Future scope](docs/roadmap.md) | [Low-level design](docs/lld.md) | [Acceptance tests](docs/qa.md) |
| [First walkthrough](docs/walkthrough.md) | [API contract](docs/api.md) | [Security and privacy](docs/security.md) |
| [Decision record](docs/decisions.md) | [Data dictionary](docs/data.md) | [Operations and recovery](docs/runbook.md) |
| [Change control](docs/changes.md) | [Provider configuration](docs/integrations.md) | [Security reporting](SECURITY.md) |

The website is generated from the same Markdown files. Edit the source, run `npm run docs`, review the built pages and submit a single pull request with the change. The application and handbook are packaged together. Use file history to follow any requirement across releases.

## Engineering map

| Path | Contents |
| --- | --- |
| app/ | React UI, ranking, scheduling, services, membership and policies |
| worker/ | Cloudflare Access boundary, assets and API |
| db/ and drizzle/ | Schema and ordered migrations |
| docs/ | Requirements, designs, operations and visual theme |
| scripts/ | Handbook generation and restricted deployment |
| tests/ | Node tests with SQLite and simulated providers |
| .github/ | CI/CD, code ownership and review templates |

## Project boundaries

This portable React and Worker build uses the pilot’s shared screens and booking logic. It does not copy the original private database or rely on its trusted identity headers. Ask SlotCraft uses local ranking and search rules. The web app can be added to the home screen. Native app-store releases, real payouts, automated renewals, verified national inventory and live parking feeds are future work.

See [contribution guidelines](CONTRIBUTING.md) before submitting changes. After registration, follow the [company account handover](docs/ownership.md) before using business services for live operations. Public visibility does not grant a licence to redistribute proprietary work. Third-party packages retain their respective licences.
