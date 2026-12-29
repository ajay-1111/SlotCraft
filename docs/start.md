# Start here

**Author** · Ajay Reddy Gopu

## Choose a starting point

A parent has a 45-minute swimming lesson in the diary. Can they fit in a coffee, walk back in time and see the parking cost before they set off? SlotCraft brings those decisions into one booking flow.

| Your role | Start with | Finish with |
| --- | --- | --- |
| Founder or partner lead | [Business requirements](brd.md) | [Sequenced rollout](roadmap.md) |
| First person setting up access | [Dev setup](dev.md) | [Payments and email](integrations.md) |
| Tester or support agent | [First walkthrough](walkthrough.md) | [Acceptance checks](qa.md) |
| Developer | [High-level design](hld.md) | [Detailed behaviour](lld.md), [API](api.md) and [data](data.md) |
| Company owner | [Account handover](ownership.md) | [Dev hosting](dev.md) and recovery checks |
| Release reviewer | [Security](security.md) | [Recovery](runbook.md) and [change control](changes.md) |

## What this edition covers

This is the first portable Dev baseline. It uses UK time, pounds and fictional examples in Leeds. The directory contains 296 service types in 17 sectors. A catalogue entry is a search option. It becomes reservable only when an active venue publishes capacity.

The website and home-screen app share a React client. A Worker checks team identity, runs server-side rules and uses D1 storage. The original private pilot continues separately. No personal records, passwords, live provider accounts or deployment history move between them.

> Use synthetic records only. The source and handbook are designed for a public repository. Keep team addresses, bank details, customer data, screenshots of real profiles and incident evidence out of Git.

## How to read the status

**Implemented** means code exists for the pilot. **Tested locally** means a repeatable check ran against a local fixture. **Requires configuration** needs a separate service or account. **Proposed** describes a future decision. The release notes record which checks still require a hosted team.
