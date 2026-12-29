# Release and change control

**Author** · Ajay Reddy Gopu

## Document standards

Credit every project document to Ajay Reddy Gopu. Include the byline immediately after the title so it appears in source, handbook and printed copies. Keep approval records and commit identities separate. Use SlotCraft terminology, describe actual behaviour and distinguish planned changes from released features.

Follow the [company account handover](ownership.md) when registration is complete.

## A traceable change

The working branch is **Dev**. The existing main branch remains untouched. Create a short branch for each feature, fix or document edit. A future Test or production branch needs a separate approved workflow, database, secrets and promotion rules.

1. Record a GitHub issue with the customer problem, expected outcome and acceptance criteria. Use an existing BR or F identifier, or allocate the next number.
2. Create a branch from the latest Dev. Include the issue number, for example feature/42-hold-expiry. Link the design decision and note privacy or supplier implications.
3. Update the requirements, design, schema, operational steps and tests that the change affects. Update CHANGELOG.md under Unreleased. For a new document add an entry to docs/manifest.json and the matching Markdown file.
4. Run npm ci and npm run check. Open the handbook on the local server. Test keyboard navigation, links and print. A documentation-only change follows the same workflow.
5. Open a pull request into Dev. Describe the behaviour, evidence, migration order, rollout switch, monitoring signal and rollback. Ask for an independent review of changes to access, payment, workflows or data.
6. After merge, check the Actions result and deployed version. Run the [walkthrough](walkthrough.md) with a separate tester. Record the result and commit on the issue before closing it.

## Version policy

Use major.minor.patch. Before 1.0, increment minor for a capability or contract change and patch for compatible corrections. Document any migration and breaking behaviour explicitly. Keep the package version and release notes aligned. The handbook derives its edition from package.json. After acceptance, a maintainer can tag the tested commit as vX.Y.Z. A tag is not a deployment trigger.

## Example change record

| Field | Worked example, still proposed |
| --- | --- |
| Requirement | BR-02 and F-02, release abandoned requests |
| Product decision | Venue-configurable hold period and a clearly displayed deadline |
| Design impact | Add expiry timestamp, guarded state transition and notification job |
| Verification | Confirm at the expiry boundary, replay the job twice and check capacity |
| Rollout | Enable for one fictional venue after testing |
| Recovery | Disable the job, preserve expiry records and reconcile open requests |

## Approval responsibilities

| Change | Author prepares | Reviewer confirms |
| --- | --- | --- |
| Product behaviour | BRD and example journeys | Product owner validates outcome |
| Code and data | Detailed design, tests and migration notes | Engineering checks compatibility and rollback |
| Personal data and access | Threat and retention review | Privacy or security reviewer verifies controls |
| Billing or email | Provider test evidence | Finance or operations reconciles the outcome |
| Release | Commit, migration set, checks and owner | Release reviewer accepts or blocks promotion |

Keep dated approvals, exceptions, private evidence and unresolved defects in the appropriate restricted system. Public Git history can track the sanitised rationale without exposing the team’s credentials or customer records.
