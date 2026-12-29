# Verification and acceptance plan

**Author** · Ajay Reddy Gopu

## Definition of done

A change has a linked requirement, focused tests, a reviewed diff, updated documentation, a deployment decision and a rollback method. The author records a commit and environment for each result. Reviewers approve only the tested scope.

## Repeatable verification

```bash
npm ci
npm test
npm run build
npm run db:local
npm run db:local
npm run check
```

The Node suite uses temporary SQLite databases and stubbed provider responses. Local Wrangler migration checks use a separate database. The dry run packages the Worker without changing a hosted resource. None of these is evidence of a successful cloud session, bank transaction or wallet authorisation.

## Traceability

| Test | Requirement | Check | Evidence |
| --- | --- | --- | --- |
| QA-01 | BR-01, BR-05 | All 17 groups represented. Search, empty results and a daylight-saving example | pilot.test.mjs and browser |
| QA-02 | BR-02 | Two competing users, capacity one, duplicate request and stale version | pilot.test.mjs |
| QA-03 | BR-03 | Full-target conflict, successful move, cancellation, reopening and alert deduplication | pilot.test.mjs |
| QA-04 | BR-04 | 1–2 mile filter, opening times, return buffer and tariff rounding | pilot.test.mjs and real route review pending |
| QA-05 | BR-06, BR-08 | Venue approval, staff withdrawal, private rota, salary and finance isolation | pilot.test.mjs |
| QA-06 | BR-07 | Ticket visibility, stale revision, resolution and reopen | pilot.test.mjs |
| QA-07 | BR-09 | Replay, wrong account, sandbox refund, receipt, live-key rejection | Mock tests. Hosted sandbox pending |
| QA-08 | BR-10 | Export, withdrawal and privacy ticket follow-through | Manual, full lifecycle pending |
| QA-09 | BR-11 | Deny missing credentials and invalid deployment targets | access.test.mjs and deploy.test.mjs |
| QA-10 | BR-12 | Ratings returned without reviewer details, missing mapping and outage | Mock tests. Vendor approval pending |

## Manual device matrix

Run the [walkthrough](walkthrough.md) on a small iPhone in Safari, Android Chrome, a tablet in both orientations, and desktop Safari, Chrome and Edge. Check 320, 390, 768 and 1440 CSS pixels. Include the home-screen install, launch skip, reduced motion, calendar import, long service labels, virtual keyboard, browser back and slow networks.

Use keyboard-only navigation. Check visible focus and return after modal dismissal. Test VoiceOver or TalkBack, 200% text enlargement, colour contrast and a support reply without relying on colour. Confirm that the handbook search, direct section links and print output remain readable.

## Resilience exercises

In disposable Dev data, vary connection speed, expire a session during a booking and drop a response after a write. Refresh before repeating. Run parallel requests for the last slot and confirm the database still satisfies the [integrity queries](data.md). Test stale guide edits, tariff changes and support edits. Record timestamp, result, expected invariant and follow-up issue.

## Exit checklist

- No unresolved access leak, overbooking, real charge, unexpected external email or data loss.
- Owner and separate tester complete the same commit’s walkthrough. Capture actual and expected outcomes.
- Deployment and rollback rehearsed on disposable resources. No unreviewed migration.
- Product, engineering, security and support agree the pilot boundary and next review date. Record a separate release decision before any production launch.
