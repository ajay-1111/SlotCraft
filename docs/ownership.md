# Company account handover

**Author** · Ajay Reddy Gopu

## When to start

The current repository and test accounts are temporary. Start the transfer once the company is registered and controls its business domain and email. Until then, use fictional records and sandbox services. Registration alone does not move any account.

Ajay Reddy Gopu coordinates the handover. Keep a private register of the service, current administrator, company account, billing contact, recovery method, transfer date, evidence and remaining actions. Store credentials in the company vault. Keep addresses and recovery material out of public issues.

## Establish business identities

1. Confirm the registered name and domain. Set up company billing, domain renewal and a recovery route that still works if business email is unavailable.
2. Give each person an individual business identity. Route support, finance and security mail to monitored company inboxes. Require multifactor authentication. Test access and recovery before changing ownership.
3. Create a GitHub organisation controlled by the company. Assign named administrators and a second trusted owner when available. Give teams the permissions their work requires. Each contributor uses their own account and verified work address. Never share a login.
4. For every supplier, use the registered business identity for ownership, contracts, billing, renewal and recovery. Where a supplier requires a named representative, record their authority privately.

## Transfer GitHub without losing history

1. Disable DEV_DEPLOY and wait for active jobs to finish. Record the Dev and main commit IDs, tags, open work, rules and current permissions. Make a private recovery copy of Git data. Inventory automated access separately.
2. Check the organisation can accept a transfer. Leave the destination repository name free. Use the existing repository’s Settings → General → Transfer ownership. Follow [GitHub’s transfer instructions](https://docs.github.com/en/repositories/creating-and-managing-repositories/transferring-a-repository).
3. Compare branch tips and tags with the recorded values. Confirm issue history, pull requests, member roles, repository visibility, branch rules and Dev environment protections. Review connected apps, deploy keys, webhooks and secrets. Revoke obsolete access and replace credentials.
4. Change local Git remotes. Update CODEOWNERS, README badges, clone examples, handbook links, the workflow repository condition, the deployment script and its tests in one reviewed change. Search the repository for the former owner. Keep both deployment restrictions tied to the exact new repository.
5. Verify that the former repository and unrelated forks cannot deploy. Confirm Dev checks run under the new owner before enabling the deployment switch. Keep main untouched during the Dev move.

## Move the services

| Service | Company action | Evidence to collect |
| --- | --- | --- |
| Domain and email | Confirm registrant, administrators, DNS, billing and recovery. Verify the sending domain and group inboxes | Independent sign-in, recovery drill and delivered test email |
| Hosting and database | Use a company Cloudflare account. Where transfer is unavailable, provision a new Worker, Access application and isolated D1 database | Successful migrations, verified audience and denied anonymous request |
| Sign-in and roles | Set FOUNDER_EMAIL to the verified business identity. Recreate invited roles against the new identity provider and revoke old sessions | Owner, partner and customer views tested separately |
| GitHub Actions | Reissue the scoped deploy token, confirm the account and database IDs and check environment reviewers | Successful verification and one approved Dev deployment |
| Billing | Use a company Stripe account with separate test credentials. Confirm ownership and billing contacts before requesting live services | Sandbox checkout, cancellation and refund reconciled |
| Messaging and partners | Reissue sending and supplier credentials, verify the sender domain, redirect callbacks and keep testing in the shared test inbox | Delivery and failure tests, callback URLs and usage alerts checked |
| Documentation | Regenerate the handbook from the transferred repository and serve it under the company-controlled host | Source and history links resolve under the new owner |
| Other services | Inventory monitoring, backups, design assets, app stores and any new suppliers | Company administrators can restore access and receive renewal notices |

## Acceptance and recovery

Run the [team walkthrough](walkthrough.md) with business accounts. Test handbook access, refused sign-in, one booking, one cancellation and one support conversation. Verify that a second authorised administrator can recover access. Check each service for remaining personal billing or recovery dependencies.

If any check fails, keep deployment disabled. Retain the previous protected environment for recovery and resolve the failing service before switching traffic. Avoid making writes to two databases. When checks pass, revoke superseded personal access, rotate remaining credentials and sign off the private register. Record the date and release in the change log without publishing account information.
