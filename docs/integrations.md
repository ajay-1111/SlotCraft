# Payments, email and reviews

**Author** · Ajay Reddy Gopu

## Default configuration

The app runs without third-party credentials. Membership starts in simulation, messages remain in the app, and nearby data comes from fictional examples or partner guides. Enable only one provider at a time in the **slotcraft-dev Worker → Settings → Variables and Secrets**. Never commit keys, paste them into a ticket or place them in a browser variable.

## Stripe sandbox

1. Create a dedicated [Stripe sandbox](https://docs.stripe.com/testing). Check its label before copying anything. Do not connect a bank account for this exercise.
2. In that sandbox, open the [customer portal configuration](https://docs.stripe.com/customer-management/configure-portal). Enable cancellation. Disable plan switching and other unsupported changes. Verify the selected cancellation timing.
3. Store the sandbox secret key as **STRIPE_TEST_KEY** in Cloudflare. The adapter accepts the sk_test_ prefix and uses hosted Checkout. There is no publishable browser key or active webhook endpoint in this version.
4. Confirm APP_ORIGIN is the exact protected site URL. Each checkout creates an annual GBP subscription from server-defined plan prices. Success returns to /?billing=review#Membership. Cancellation returns to /#Membership.
5. Use a disposable test identity. Select Personal and follow Stripe’s testing instructions. Check that Membership changes only after the server confirms the provider response. Reload twice and verify one ledger entry. Repeat the cancellation and decline cases.
6. As Finance or Owner, test reversing the eligible sandbox receipt. Verify both the payment and subscription state in the same Stripe sandbox. A partial failure needs manual reconciliation before retrying.

**Boundary** — This tests the initial membership payment. It does not pay partner businesses or charge for appointments. The app pins Stripe API version 2024-06-20. Confirm compatibility in sandbox. Wallet availability depends on the account, device, wallet and provider settings. Do not claim successful Apple Pay or Google Pay testing until each device path is verified.

## Resend test inbox

Leave MAIL_MODE set to off for normal testing. To exercise email delivery, verify a sending subdomain in [Resend](https://resend.com/domains). Apply the DNS records supplied for that subdomain. Create a [sending-only API key](https://resend.com/docs/dashboard/api-keys/introduction) scoped to it.

| Setting | Type | Purpose |
| --- | --- | --- |
| RESEND_API_KEY | Secret | Isolated Dev sending credential |
| MAIL_FROM | Text | Verified sender address on the Dev subdomain |
| MAIL_SINK | Secret | Single approved internal testing inbox |
| MAIL_MODE | Text | Set to sink last. Any other value leaves delivery off |

Use a fictional profile and opt into email. Create and confirm a new booking. Check the Dev inbox, subject prefix, calendar attachment and link back to the correct domain. Repeat with email disabled. Nothing should be sent for that account. Email accepted means the provider accepted the request. Verify the inbox separately. [Resend test destinations](https://resend.com/docs/dashboard/emails/send-test-emails) can simulate delivery outcomes without reaching an individual.

The shared inbox can see details for all opted-in testers. Tell them before enabling it. Never use real visit information. Switch MAIL_MODE off before troubleshooting. Do not replay an unconfirmed message without checking its provider ID. No durable retry or bounce processor exists.

## External ratings and directions

Do not turn on external reviews during a fictional-data trial. After provider authorisation, map only verified non-demo venue IDs in the REVIEW_LOCATIONS secret. Each entry can have google and trustpilot fields. The Google value follows accounts/{id}/locations/{id}. Trustpilot uses a 24-character business unit identifier. Use GBP_ACCESS_TOKEN and TRUSTPILOT_DATA_KEY respectively as separate secrets. Neither user tokens nor customer request details belong in the mapping.

The adapters request aggregate scores and counts. An unavailable source is omitted. Verify permission, attribution, token renewal, quota and display rules before activating. Read [Google Business Profile reviews](https://developers.google.com/my-business/reference/rest/v4/accounts.locations.reviews/list) and [Trustpilot Data Solutions](https://developers.trustpilot.com/data-solutions-api).

Directions open the map application chosen by the user for a non-demo listing. There is no live parking occupancy API. Every displayed hourly estimate depends on partner inputs. Before adding an operator feed agree location IDs, freshness windows, fallback text, billing rules and an outage policy.

## Rotation drill

Make a replacement in the supplier dashboard. Update the one Worker secret, redeploy settings, run a synthetic probe and revoke the old key. Record the date and owner without the value. If exposure is suspected, revoke first, isolate the affected service and follow the [incident procedure](runbook.md).
