# API reference

**Author** · Ajay Reddy Gopu

## Transport contract

Use POST /api/pilot from the signed-in application with Content-Type application/json and X-SlotCraft set to 1. The Worker checks the browser Origin. The application rejects cross-site fetch metadata and unrecognised operations. Do not expose this endpoint as a general-purpose partner API.

The command is the **op** property. Never pass an email to impersonate the actor. Fields marked version hold the server’s integer updated value. Read them from the latest response, not the browser clock. A successful write normally returns the new scoped state. Other forms include onboarding, a redirect to a verified provider, a ticket inbox or mapped scores.

## Worked example

Read the catalogue, select a session, then submit its current version. The example values below are fictional and cannot be reused as real records.

```json
{"op":"open"}
```

```json
{"op":"request","id":"sample-session","version":1798524000000}
```

```json
{"op":"move","id":"request-id","sourceVersion":1798524000000,"target":"other-session","version":1798524150000}
```

The request command takes a **slot** ID. The move command takes a **request** ID and a target slot ID. The response contains the authoritative bookings list. Inspect the status before offering a calendar file.

## Command inventory

| Commands | Primary inputs | Scope and output |
| --- | --- | --- |
| open, state, join | join uses name, agree and optional mail | Visitor bootstrap, profile or current snapshot |
| settings | name and prefs with interests, city, alerts, mail and news | Own preferences |
| save, read | slot id and on, or message id including all | Own saved list and alerts |
| routine, toggle, remove | kind, days array, city, time and optional id for edits | Own routines only |
| apply, venue | application name, city, address and agree, or venue id and status | Applicant submits. Operations approves, pauses or rejects |
| guide, rules | venue, version and location plus points, or instant, cutoff and rota | Venue owner or operations |
| slot, cancelSlot | venue, title, kind, day, time, duration, capacity, price and edit version, or slot id | Active venue creates or updates. Existing agreements restrict changes |
| request, move, decision | See examples. Decision uses id and status | Customer requests, moves or cancels. Venue decides |
| rating, scores | confirmed request id and score 1–5, or venue id | Completed visit or external aggregate lookup |
| subscribe, reverse | plan or ledger id | Simulated membership and authorised reversal |
| stripeCheckout, stripeSync, stripePortal, stripeExpire, stripeRefund | Plan and consent for checkout. Stored server-side billing reference for reconciliation | Test only. A refund requires finance permissions |
| ticket, reply, followup, inbox | channel, kind, subject, body and optional venue. Replies carry id, revision, reply and status as applicable | Requester or owner |
| staff, access, account | Staff name, email, job, salary and role or target id | Owner controls staff and customer access |
| entry, campaign | Ledger category, label, day and amount or campaign cost, views, clicks and conversions | Finance or operations |
| category, examples | name for a new service | Owner only. Additional sample sessions are fictional |

## Errors and retry policy

| Result | Meaning | Client response |
| --- | --- | --- |
| 400 or 413 | Invalid field, date, operation or size | Correct the input. Do not retry unchanged |
| 401 or 403 | Missing or expired identity, wrong origin or insufficient permission | Sign in again or verify the assigned role. Stop on a persistent denial |
| 405 | Wrong HTTP method | Use the app’s POST transport |
| 409 | Stale data, conflict or unmet provider precondition | Fetch the latest state and show exactly what changed |
| Unexpected error or lost response | Side effects might already exist | Read back the booking or billing record before any retry |

The transport has no general idempotency key. A duplicate insert can be rejected even if the first request succeeded. Add contract versioning, pagination, rate limits and explicit request IDs before third-party access. The executable examples in tests/pilot.test.mjs are the authoritative fixtures.
