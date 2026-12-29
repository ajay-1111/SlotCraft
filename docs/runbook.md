# Operations and recovery

**Author** · Ajay Reddy Gopu

## Monitoring plan

Start each test window by recording the Dev commit, deployment ID, migration list and test owner privately. The current pilot does not include a paging service. Use GitHub Actions, Cloudflare deployment history and request metrics, D1 usage, Team → Activity, and supplier test dashboards. Never copy raw headers, session cookies, personal details or keys to issues.

| Signal | Initial investigation trigger | First response |
| --- | --- | --- |
| Authentication | A denied user reaches data, or all invited users receive 403 | Restrict access. Check policy, issuer, origin, AUD and owner setting |
| Reservations | Any negative remaining count or missing original after failed move | Pause affected venue and run integrity checks |
| Availability | Repeated 5xx responses over five minutes | Identify last release, D1 status and failing route |
| Billing | Any live charge or discrepancy after refresh | Stop test checkouts, preserve provider references, reconcile before retry |
| Email | Any recipient outside the approved sink | Set MAIL_MODE off and revoke sending key |
| Usage | Sustained growth disproportionate to active testers | Inspect polling frequency, response caps, scans and quota dashboard |

These are proposed operational triggers. The initial target for a critical test incident is acknowledgement within 15 minutes of staffed test hours. No contractual service level is offered.

## Contain and diagnose

1. For suspected disclosure, financial impact or corruption, stop the relevant route or Access policy immediately. Disable DEV_DEPLOY to stop further releases. Revoking a key or restricting an app is distinct from pausing CI.
2. Record UTC start time, affected features, version, scope, owner, decisions and next update time in a private incident log. Preserve redacted evidence safely.
3. Distinguish Access failures from in-app role denials. Check whether unrelated routes work and whether migrations already ran. Never bypass identity checks as a workaround.
4. For potential personal data incidents, involve the privacy lead immediately. Assess risk and reporting obligations under [ICO breach guidance](https://ico.org.uk/for-organisations/report-a-breach/personal-data-breach/personal-data-breaches-a-guide/). Record the rationale and timeline privately.
5. Reproduce with synthetic data and identify the smallest reversible remedy. Communicate only verified impact to affected testers.

## Roll back the application

Identify the last successful, compatible Worker version in Cloudflare’s deployment history. Check its expected D1 schema and bindings first. Use [Worker rollback](https://developers.cloudflare.com/workers/configuration/versions-and-deployments/rollbacks/) where compatible. A code rollback does not undo migrations or reverse an external transaction. Recheck Access and provider modes. Submit a reviewed revert or corrective PR to Dev so the next push cannot recreate the incident.

## Recover the database

Before any risky change, confirm available [D1 recovery history](https://developers.cloudflare.com/d1/reference/time-travel/) and take an approved protected backup. Record the recovery point separately. Keep backups outside Git. Prefer forward repair for schema incompatibility. For suspected corruption, stop writes, preserve the current database, obtain change approval and practise restoring a disposable copy first.

Check row counts, migration versions, duplicate requests, capacity bounds, account permissions, outstanding tickets and billing references. Reconcile external actions that occurred after the recovery point. Restore access in stages and watch metrics. Measure actual recovery time and possible data loss before promising recovery objectives.

## Close the incident

Record detection, containment, recovery, what worked and what failed. Assign a named owner and due date to each corrective action. Add a regression test, update the release log and review the incident privately. Publish only a sanitised description if appropriate.
