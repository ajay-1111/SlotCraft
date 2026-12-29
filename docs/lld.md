# Low-level design

**Author** · Ajay Reddy Gopu

## LLD 01 · Identity and request handling

The root adapter inspects the origin and Access assertion before reaching the app. On an explicitly enabled loopback HTTP preview only, the test identity is simulated. In hosted mode the Worker validates the Access JWT through jose and the issuer’s rotating public key set. Only the verified subject and email determine identity.

The service accepts a JSON command and limits the raw text to 14,000 characters. A user ID already linked to a different email or a conflicting email mapping fails closed. The owner comes from FOUNDER_EMAIL. Active staff records provide the remaining roles. The caller cannot promote itself by submitting a role in join.

## Booking state machine

| From | Command and precondition | To | Capacity effect |
| --- | --- | --- | --- |
| No row or Cancelled | request, active venue, current version, open future session, capacity available | Requested or Confirmed according to instant mode | Consume one |
| Requested | Venue confirms a future open session | Confirmed | Unchanged |
| Requested | Venue declines | Declined | Release one |
| Requested or Confirmed | Customer cancels, subject to confirmed notice | Cancelled | Release one |
| Active | Venue cancels entire session | Cancelled | Session closes |
| Active | Move to compatible available slot | Old Cancelled, target retains previous status | One released and one consumed |

**Remaining capacity** equals published capacity minus Requested and Confirmed rows. The check belongs to the conditional insert. On conflict of slot and person, only a Cancelled row is eligible for reuse. A stale version or lost race returns 409. Do not increment the displayed count optimistically.

**Move** reads the caller’s active request and both slots. Check distinct IDs, venue, kind, price, duration, dates, versions and notice period. A D1 batch conditionally inserts or reactivates the target and then updates the source only if SQLite changes() reports one affected row. The response inspects the second statement. Validate this dependency in the hosted environment. No two independent client requests should implement a move.

The booking write and subsequent message and audit writes can complete separately. After a transport failure, refresh My plans before retrying. A durable outbox and reconciliation are required before reliance on guaranteed delivery.

## Scheduling and discovery

- A slot begins at or after 03:00 UK time, up to 365 days ahead. Duration is 5–480 minutes. Capacity is 1–500 units. GBP inputs are rounded to integer pence.
- A routine stores a city, category, weekday set and local time. Matching allows an inclusive 60-minute difference on the same day. A person can create up to 50 routines.
- Ranking starts each activity at one, adds five for an explicit interest, two for a save and three for an active request. It uses smoothed weekday and time-band frequencies. A matching routine adds a large priority bonus. Ties use day and time.
- Ask SlotCraft recognises supported terms for weekdays, weekends, budget and time bands. It removes clashes with existing active reservations in its suggestions. It is a local parser and ranking function. Ordinary search can still show overlapping slots.
- Calendar export converts the local start to UTC and adds the duration. Test winter, summer and clock-change weekends. Calendar imports do not automatically synchronise subsequent changes.

## A worked journey

For a 07:30–08:15 swim, a 07:40 coffee lasting 20 minutes ends at 08:00. With a four-minute return walk and a five-minute buffer, the customer is back by 08:09. A visit ending at 08:10 would be too late. When supervision is required, the customer must stay on site.

Distance uses the great-circle distance of the supplied coordinates. Estimated walking time is the distance in miles multiplied by 24, rounded up. The search radius is one or two miles. Check opening hours and fit before pairing. Demo matches use city, venue name, date and sample status. Replace names with verified venue IDs and accessible road routes before partner launch.

For a £2 hourly tariff charged per started hour, a 45-minute visit plus two eight-minute walks and five minutes spare takes 66 minutes. Round up to two hours, giving £4. This is an estimate. Parking caps, closures and enforcement rules require verification.

## Support, mail and reporting

A ticket starts Open. Staff can move it to In progress, Waiting for you or Resolved. Only a resolved case can be closed by the requester. A new reply can reopen it. Persist updates with the observed revision in the WHERE condition. A stale edit must be reloaded.

Emails are claimed conditionally from Preview, then marked Email pending, Email accepted or Email unconfirmed. Provider acceptance does not prove delivery. The Dev sink redirects opted-in email to one approved mailbox. The finance view excludes simulated entries and repeats the previous 30-day recorded result as a scenario. It does not predict future sales.

## Engineering limits to address

A request can hold capacity indefinitely. The product needs an expiry policy, reminders and a race-safe release job. Venue rules can change after a customer has read them. Snapshot the accepted notice terms per booking before a paid launch. State responses have caps and some unbounded joins. Test old plans, large catalogues and stale clients before replacing the current read model.
