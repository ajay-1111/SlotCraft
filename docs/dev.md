# Team hosting guide

**Author** · Ajay Reddy Gopu

## Choose who can see what

A public GitHub repository lets anyone inspect the source. Hosting is optional for solo development. For a team, a stable HTTPS address means everyone tests the same commit, sees the same bookings and can reproduce cross-account problems. This also gives Stripe a return address.

Use one Cloudflare Worker called **slotcraft-dev**, one D1 database of the same name and one Access application. Protect the whole hostname, including the handbook, API and assets. The source remains public. Your testers do not need GitHub or Cloudflare administrator accounts.

> The current private pilot remains separate. None of its data or sign-in sessions transfers. Follow the checkpoints in order. Never make a repository public just to host a site.

Before registration, keep these resources limited to development. After registration, complete the [company account handover](ownership.md) and use business identities for each new service.

## 1. Run it on your Mac

Install Git and Node.js 24 LTS from [Node.js](https://nodejs.org/en/download). Open Terminal and run each line in order.

```bash
git clone --branch Dev --single-branch https://github.com/ajay-1111/SlotCraft.git
cd SlotCraft
node --version
npm ci
npm run check
npm run dev
```

Open the local address printed by Wrangler, normally http://127.0.0.1:8787. Append /docs/ for the handbook. Press Control+C to stop. Restart after changing files. The local server creates a simulated owner and a separate local database under .wrangler. It disables external providers. Never expose this preview through a tunnel or LAN interface.

**Checkpoint** — Discover opens, All categories shows 296 services, and Account opens Team. If the local port is busy, stop the previous Wrangler process first. If dependencies fail, check Node 24 and run npm ci from the folder containing package-lock.json.

## 2. Prepare GitHub

1. Open [the repository](https://github.com/ajay-1111/SlotCraft). Switch the branch selector to **Dev** with that exact spelling. Leave main unchanged.
2. In Settings → Actions → General, allow GitHub-authored actions including checkout and setup-node. Keep default workflow permissions read-only. Check the Actions tab for **SlotCraft Dev**.
3. Under Settings → Environments, create **Dev**. Choose selected deployment branches and tags. Add a branch rule for **Dev** only. Add a required reviewer once another maintainer is available. Avoid locking the sole maintainer out of approvals.
4. Under Settings → Rules → Rulesets, add a branch ruleset targeting Dev. Require pull requests, block force pushes and deletion, and require the **verify** check after its first run. Select a reviewer who can actually approve changes. Protect main separately against accidental pushes.
5. Enable secret scanning and push protection under repository security settings where available. Use private vulnerability reporting. Review any changes to workflows, dependencies, scripts and CODEOWNERS before approving a deployment.

**Checkpoint** — A pull request into Dev runs checks without a deploy job using secrets. The deployment job remains skipped while the opt-in repository variable is absent. The Actions tab may default to main. Inspect the Dev commit’s checks directly if necessary.

## 3. Create the Cloudflare resources

1. Sign in to the [Cloudflare dashboard](https://dash.cloudflare.com/). Prefer an account dedicated to Dev. Enable MFA, configure your workers.dev subdomain, and set usage notifications where available. No custom domain is needed.
2. Open Storage & databases → D1 SQL Database → Create database. Name it **slotcraft-dev**. Copy the database UUID. Confirm the account ID on the account overview. Keep these values out of committed files.
3. Under My Profile → API Tokens, create a scoped token using the Workers edit template as a starting point. Limit it to this Dev account. Grant Workers Scripts Edit and D1 Edit, plus account read permissions only if the dashboard requires them. No zone management, DNS editing, global API key or billing access is required for this workers.dev deployment. Set an expiry and a rotation owner.
4. Check that the account does not already host an unrelated Worker with the same name. Confirm the D1 UUID belongs to the empty Dev database. The deploy script checks the shape of the UUID, not the identity of the remote database.

## 4. Enter GitHub settings

Use the repository’s **Settings → Environments → Dev** for the first three rows. Enter values directly in GitHub. The final switch belongs under **Settings → Secrets and variables → Actions → Variables** at repository level because the job condition runs before it enters the environment.

| Name | Location | Value |
| --- | --- | --- |
| CLOUDFLARE_API_TOKEN | Dev environment secret | Scoped token from step 3 |
| CLOUDFLARE_ACCOUNT_ID | Dev environment variable | 32-character account ID |
| D1_DATABASE_ID | Dev environment variable | UUID for slotcraft-dev |
| DEV_DEPLOY | Repository Actions variable | enabled, only when ready to deploy |

Do not put the founder email, provider keys or user identities into these fields. Runtime configuration belongs in Cloudflare. Do not use the VITE_ prefix for any private value.

## 5. Trigger the first deployment

Enable DEV_DEPLOY. A variable change alone does not create a push. Make a small real change on a short branch, for example updating the Dev checklist date in docs/changes.md and the change log. Open a pull request with **base Dev**. Review the diff and merge after verify passes. With an unprotected initial Dev branch, a maintainer can instead trigger the first run like this.

```bash
git switch Dev
git pull --ff-only origin Dev
git commit --allow-empty -m "Start the gated Dev deployment"
git push origin Dev
```

Open Actions → SlotCraft Dev → the commit. Verify installs from the lock file, tests, builds both sites, checks Wrangler packaging and applies migrations locally. Deploy rebuilds that commit, applies pending Dev migrations remotely and deploys the Worker with existing variables preserved. The two steps do not form one atomic transaction.

**Checkpoint** — The Worker appears at https://slotcraft-dev.YOUR-SUBDOMAIN.workers.dev. Until the Access settings are complete, the Worker should return **403 Private development environment**. A visible app at this stage is a stop condition. Disable the route and investigate.

## 6. Restrict access to your team

1. In Cloudflare Zero Trust, set a team name. Configure your organisation’s identity provider with MFA, or use one-time PIN for a small invited group. Choose an inbox each tester controls.
2. Open Workers & Pages → slotcraft-dev → Domains or Settings → Domains & Routes. Enable Cloudflare Access on the stable workers.dev URL. Select Manage Cloudflare Access. If the shortcut is absent, create a self-hosted Access application for the exact hostname including all paths.
3. Create one **Allow** policy with the exact founder and invited tester email addresses. Remove broad default rules. Avoid Everyone, Bypass and unrestricted email domains. Use a short session, for example eight hours. Keep preview URLs disabled.
4. Copy the application audience tag (AUD) and the team domain. The issuer has the form https://YOUR-TEAM.cloudflareaccess.com with no trailing slash. Use the audience of this specific application.
5. In Workers & Pages → slotcraft-dev → Settings → Variables and Secrets, add the following runtime values. Choose **Deploy** to apply them. Keep LOCAL_PREVIEW absent from every hosted environment.

| Name | Type | Value |
| --- | --- | --- |
| APP_ORIGIN | Text | Exact HTTPS workers.dev origin from step 5, no trailing slash |
| ACCESS_ISSUER | Text | Team issuer URL, no path or trailing slash |
| ACCESS_AUD | Text | Application AUD tag |
| FOUNDER_EMAIL | Secret | Exact invited email of the one owner |
| MAIL_MODE | Text | off |

**Checkpoint** — In a private browser window an anonymous visitor gets a sign-in challenge. A non-member must not see any app data. The invited owner signs in, sees Team, and opens the handbook at /docs/. If authentication succeeds but the Worker returns 403, check the full origin, issuer, application AUD and owner setting. Never turn validation off to fix a 403.

## 7. Invite testers and assign duties

Add each tester to the Access policy. Ask them to sign in and accept the pilot terms. A standard profile starts as Customer. For a partner, register a fictional venue in Partner studio. Approve it from Team → Partners using a second account. For staff, the owner adds the matching email in Team → Employees, assigns one role and uses fictional HR values. Confirm the user refreshes and sees only the intended sections.

Run the [two-account walkthrough](walkthrough.md). Keep simulated payments and email previews until it passes. Then follow [provider setup](integrations.md). Test mobile access in Safari and Chrome, including a return from Stripe and an expired Access session.

## 8. Keep Dev under control

To stop new deployments, delete DEV_DEPLOY or set it to disabled. This leaves the existing site running. To stop access, deny the Access policy, revoke sessions and disable the route if necessary. Follow [recovery](runbook.md) for a failed release. No TEST or production environment is created by this workflow.

Check the current [Workers](https://developers.cloudflare.com/workers/platform/pricing/) and [D1](https://developers.cloudflare.com/d1/platform/pricing/) quotas before inviting testers. Polling, database scans, emails, logs and GitHub runner minutes all consume resources. Review usage after one day and one week. Free-tier availability is not a cost guarantee.

## Official setup references

- [GitHub environment protection](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments)
- [Cloudflare GitHub Actions setup](https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/)
- [D1 migrations](https://developers.cloudflare.com/d1/reference/migrations/)
- [Workers development domains](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/)
- [Access policies](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/self-hosted-public-app/)
- [One-time PIN](https://developers.cloudflare.com/cloudflare-one/integrations/identity-providers/one-time-pin/)
- [JWT verification](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/)
