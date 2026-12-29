# Security and privacy review

**Author** · Ajay Reddy Gopu

## Identity and authorisation matrix

An invitation at Cloudflare Access controls admission. SlotCraft checks each action separately. An application role alone does not grant a network login. The owner email belongs in a Worker secret. Enforce MFA at the identity provider for privileged accounts.

| Role or relationship | Data and actions | Boundary to test |
| --- | --- | --- |
| Customer | Own plan, profile, preferences, requests, alerts, receipts and tickets | Cannot enumerate another customer’s cases or assign roles |
| Venue owner | Own venue data, rota notes, availability and incoming requests | Ownership is a relationship. No self-approval or access to other operators |
| Operations | Venue review and management, customer list, marketing, aggregate interests | Cannot administer employee permissions, refunds or owner inbox |
| Finance | Ledger, salary records needed for payroll, reversals and campaign costs | No staff access changes or partner approval |
| People | Employee records including salary | No finance ledger, partner management or staff grant capability |
| Owner | All current workspaces, account controls, support, audit and category creation | Cannot pause own account via account action. Review assignment separately |

The authenticated subject and normalised email must match their stored mapping. A changed email is a support case. Do not delete profiles to resolve it. Deactivating a staff role can leave ordinary customer access. Offboarding also requires revoking sessions and removing the Access invitation.

## Threat register

| Threat | Existing measure | Outstanding work and owner |
| --- | --- | --- |
| Identity spoofing | JWT validated against the configured issuer and audience. Wrong origins denied | Security tests real expiry, rotation, wrong tenant and session revocation |
| Wrong venue or ID | Server checks the authenticated relationship before protected actions | Engineering adds negative tests for every operation and nested response field |
| Double booking | Conditional insert, unique keys and revision checks | QA runs hosted concurrency and timeout cases |
| Secrets in public Git | Ignored local files, isolated runtime settings, test-only payments | Maintainer enables scanning and reviews every staged change and dependency update |
| Supplier outage | Explicit provider checks, email states and optional ratings | Engineering implements durable retries with backoff, reconciliation and alerts |
| Sensitive free text | Pilot terms and fictional test policy | Product restricts fields, minimises staff data and introduces automatic expiry |
| Abuse and resource exhaustion | Invite-only access and bounded inputs | Operations measures read costs, adds per-identity rate limits and load shedding |
| Stale data on shared device | API returns no-store and sign-out is available | QA verifies browser history, sign-out and role withdrawal across tabs |

## Privacy review before real users

1. Name the controller, partner responsibilities, UK privacy contact and supplier list. Inventory each personal field, purpose, legal basis, location, processors and retention period. Review international transfers with a qualified adviser.
2. Treat activity preferences and booking context as potentially sensitive. Keep real medical and children’s data out of Dev. Assess any expansion through a documented impact review before implementation.
3. Review the draft customer terms, privacy, cookies, cancellation, complaint and employee notices in app/policies.json against actual behaviour. Version the approved text and acceptance record. Separate service messages from marketing permissions.
4. Test access, correction, export, deletion and objections using a fictional record. Include support history, provider records and backup handling. Erasure currently starts with a ticket. It is not automated or certified.
5. Store security findings, real logs and approval evidence privately. Agree a response owner and escalation contacts before adding team members. Follow the [ICO design guidance](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/accountability-and-governance/guide-to-accountability-and-governance/data-protection-by-design-and-by-default/).

## Dependency and secret handling

Use the lockfile with npm ci. Review changes to package sources and lifecycle scripts. Run npm audit in an approved environment and triage advisories before release. Review action versions periodically and pin reviewed commit SHAs where possible. Never pass deploy secrets to fork pull requests. See [GitHub’s security guide](https://docs.github.com/en/actions/reference/security/secure-use).

If a credential reaches Git, revoke it immediately, check usage and notify the owner in a private channel. Removing the current line is insufficient. Coordinate any history remediation with maintainers. Never force-push shared history as an incident shortcut.
