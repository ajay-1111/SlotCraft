import { plans, nowDay, money } from "./model.mjs";
// Test mode only. No PAN, wallet tokens or bank details cross the SlotCraft API.
export const configured = (env) =>
  /^sk_test_[A-Za-z0-9]+$/.test(env.STRIPE_TEST_KEY || "");
function check(
  ok,
  message = "Stripe test checkout could not be verified.",
  code = 409,
) {
  if (!ok) throw Object.assign(new Error(message), { code });
}
export async function stripe(
  env,
  path,
  params = null,
  key,
  send = fetch,
  method,
) {
  check(configured(env), "Stripe test mode has not been configured.", 409);
  const headers = {
    Authorization: "Bearer " + env.STRIPE_TEST_KEY,
    "Stripe-Version": "2024-06-20",
  };
  if (params) headers["Content-Type"] = "application/x-www-form-urlencoded";
  if (key) headers["Idempotency-Key"] = key;
  let r;
  try {
    r = await send("https://api.stripe.com/v1/" + path, {
      method: method || (params ? "POST" : "GET"),
      headers,
      body: params ? new URLSearchParams(params) : undefined,
      redirect: "error",
      signal: AbortSignal.timeout(9500),
    });
  } catch {
    check(
      false,
      "Connection interrupted. Check status before trying again.",
      503,
    );
  }
  check(
    r.ok,
    "Stripe could not complete this test. Check its dashboard before retrying.",
    502,
  );
  const data = await r.json();
  check(data.livemode !== true);
  return data;
}
export async function payment({
  op,
  q,
  env,
  person,
  fin,
  one,
  statement,
  queue,
  notice,
  now,
  send,
}) {
  const site = env.APP_ORIGIN;
  const call = (path, form, key, method) =>
    stripe(env, path, form, key, send, method);
  check(configured(env), "Stripe sandbox is disabled.");
  if (op === "stripeRefund") {
    check(fin, "Finance access required.", 403);
    const row = await one(
      "SELECT b.* FROM billing b JOIN ledger l ON l.id=b.session WHERE l.id=? AND l.state='Recorded' AND l.demo=1 AND l.category='Stripe test' AND b.state IN ('Active','Refund pending','Cancelled')",
      String(q.id),
    );
    check(
      row && row.intent?.startsWith("pi_"),
      "No eligible test charge was found.",
    );
    const refund = await call(
      "refunds",
      { payment_intent: row.intent, amount: String(row.amount) },
      "ps-refund-" + row.session,
    );
    check(
      refund.status === "succeeded" &&
        refund.currency === "gbp" &&
        refund.amount === row.amount &&
        refund.payment_intent === row.intent,
      "Refund is unconfirmed. Check Stripe before retrying.",
    );
    await statement(
      "UPDATE billing SET state='Refund pending' WHERE session=?",
      row.session,
    ).run();
    const sub = await call(
      "subscriptions/" + encodeURIComponent(row.subscription),
    );
    if (sub.status !== "canceled") {
      const stop = await call(
        "subscriptions/" + encodeURIComponent(row.subscription),
        null,
        undefined,
        "DELETE",
      );
      check(
        stop.status === "canceled",
        "Refund sent. Retry to reconcile cancellation.",
      );
    }
    queue.push(
      statement(
        "UPDATE billing SET state='Refunded',updated=? WHERE session=?",
        now,
        row.session,
      ),
      statement("UPDATE ledger SET state='Reversed' WHERE id=?", row.session),
      statement("UPDATE people SET plan='Free' WHERE id=?", row.person),
    );
    notice(
      row.person,
      "Refund",
      "Stripe test · " + money(row.amount) + " · " + refund.id,
      "",
      "refund-" + row.session,
    );
    return;
  }
  const b = await one("SELECT * FROM billing WHERE person=?", person);
  if (op === "stripePortal") {
    check(b?.customer, "Complete a Stripe test purchase first.");
    const result = await call("billing_portal/sessions", {
      customer: b.customer,
      return_url: site + "/?billing=review#Membership",
    });
    check(result.url?.startsWith("https://billing.stripe.com/"));
    return result.url;
  }
  if (op === "stripeCheckout") {
    check(
      Object.hasOwn(plans, q.plan) && plans[q.plan] > 0,
      "Choose an annual test plan.",
      400,
    );
    if (b?.state === "Pending") {
      const current = await call(
        "checkout/sessions/" + encodeURIComponent(b.session),
      );
      if (
        current.status === "open" &&
        b.plan === q.plan &&
        current.url?.startsWith("https://checkout.stripe.com/")
      )
        return current.url;
      check(false, "Check or expire your existing checkout first.");
    }
    check(
      !b || ["Cancelled", "Expired", "Refunded"].includes(b.state),
      "Manage your existing subscription in Stripe.",
    );
    const amount = plans[q.plan] * 100;
    const key = "ps-" + crypto.randomUUID();
    // Claim the account before sending the request. Retry uses the same request key on ambiguous failure.
    const claim = b
      ? await statement(
          "UPDATE billing SET state='Starting',session=?,plan=?,amount=?,updated=?,customer='',intent='',subscription='' WHERE person=? AND session=? AND state=?",
          key,
          q.plan,
          amount,
          now,
          person,
          b.session,
          b.state,
        ).run()
      : await statement(
          "INSERT OR IGNORE INTO billing VALUES(?,?,?,?,'','','','Starting',?)",
          person,
          key,
          q.plan,
          amount,
          now,
        ).run();
    check(claim.meta.changes, "A checkout is already starting.");
    return start(key, amount, q.plan);
  }
  async function start(key, amount, plan) {
    const session = await call(
      "checkout/sessions",
      {
        mode: "subscription",
        client_reference_id: key,
        success_url: site + "/?billing=review#Membership",
        cancel_url: site + "/#Membership",
        "payment_method_types[0]": "card",
        "line_items[0][quantity]": "1",
        "line_items[0][price_data][currency]": "gbp",
        "line_items[0][price_data][recurring][interval]": "year",
        "line_items[0][price_data][unit_amount]": String(amount),
        "line_items[0][price_data][product_data][name]":
          "SlotCraft " + plan + " · TEST",
      },
      key,
    );
    check(
      session.url?.startsWith("https://checkout.stripe.com/") &&
        session.id?.startsWith("cs_test_") &&
        session.livemode === false,
    );
    const updated = await statement(
      "UPDATE billing SET session=?,state='Pending',updated=? WHERE person=? AND session=? AND state='Starting'",
      session.id,
      now,
      person,
      key,
    ).run();
    check(updated.meta.changes, "Checkout has changed. Refresh Membership.");
    return session.url;
  }
  check(b, "No Stripe test to check.");
  if (b.state === "Starting") {
    check(
      now - b.updated < 23 * 3600 * 1000,
      "Checkout requires manual reconciliation in Stripe.",
    );
    return start(b.session, b.amount, b.plan);
  }
  if (["Expired", "Refunded", "Refund pending", "Cancelled"].includes(b.state))
    return;
  if (op === "stripeExpire") {
    check(b.state === "Pending", "Only pending checkouts can be expired.");
    const result = await call(
      "checkout/sessions/" + encodeURIComponent(b.session) + "/expire",
      {},
      "expire-" + b.session,
    );
    check(result.status === "expired");
    queue.push(
      statement(
        "UPDATE billing SET state='Expired',updated=? WHERE session=? AND state='Pending'",
        now,
        b.session,
      ),
    );
    return;
  }
  const s = await call(
    "checkout/sessions/" +
      encodeURIComponent(b.session) +
      "?expand[]=subscription.latest_invoice.payment_intent",
  );
  check(
    s.id === b.session && s.livemode === false && s.mode === "subscription",
  );
  if (s.status === "expired") {
    queue.push(
      statement(
        "UPDATE billing SET state='Expired',updated=? WHERE session=? AND state='Pending'",
        now,
        b.session,
      ),
    );
    return;
  }
  check(
    s.status === "complete" &&
      s.payment_status === "paid" &&
      s.currency === "gbp" &&
      s.amount_total === b.amount &&
      s.customer,
    "No verified payment yet. Resume checkout or check again.",
  );
  const sub = s.subscription;
  check(
    sub?.id &&
      sub.customer === s.customer &&
      (!b.subscription || b.subscription === sub.id),
  );
  if (sub.status === "canceled") {
    queue.push(
      statement(
        "UPDATE billing SET state='Cancelled',updated=? WHERE session=? AND state NOT IN ('Refund pending','Refunded')",
        now,
        b.session,
      ),
      statement(
        "UPDATE people SET plan='Free' WHERE id=? AND EXISTS(SELECT 1 FROM billing WHERE session=? AND state='Cancelled')",
        person,
        b.session,
      ),
    );
    notice(person, "Ended", "Stripe test subscription", "", "end-" + b.session);
    return;
  }
  const intent = sub.latest_invoice?.payment_intent;
  check(
    sub.status === "active" &&
      intent?.status === "succeeded" &&
      intent.amount_received === b.amount &&
      intent.currency === "gbp" &&
      intent.customer === s.customer &&
      intent.id?.startsWith("pi_"),
  );
  if (b.state === "Active") return;
  queue.push(
    statement(
      "UPDATE billing SET state='Active',customer=?,subscription=?,intent=?,updated=? WHERE session=? AND state='Pending'",
      s.customer,
      sub.id,
      intent.id,
      now,
      b.session,
    ),
    statement(
      "INSERT OR IGNORE INTO ledger SELECT session,'Stripe test',plan,amount,?,person,1,'Recorded' FROM billing WHERE session=? AND state='Active'",
      nowDay(),
      b.session,
    ),
    statement(
      "UPDATE people SET plan=? WHERE id=? AND EXISTS(SELECT 1 FROM billing WHERE session=? AND state='Active')",
      b.plan,
      person,
      b.session,
    ),
  );
  notice(
    person,
    "Receipt",
    "Stripe test · " + b.plan + " · " + money(b.amount) + " · " + nowDay(),
    "",
    "paid-" + b.session,
  );
}
