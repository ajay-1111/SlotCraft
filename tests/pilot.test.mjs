import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
import { handle } from "../app/service.mjs";
import {
  rank,
  uk,
  weekday,
  shift,
  nowDay,
  templates,
  emailHTML,
  weekend,
} from "../app/model.mjs";
import { deliver } from "../app/mail.mjs";
function setup(send) {
  const sql = new DatabaseSync(":memory:");
  for (const f of readdirSync("drizzle")
    .filter((f) => f.endsWith(".sql"))
    .sort())
    sql.exec(readFileSync("drizzle/" + f, "utf-8"));
  function prepare(query) {
    const stmt = sql.prepare(query);
    let vals = [];
    return {
      bind(...p) {
        vals = p;
        return this;
      },
      first: () => stmt.get(...vals) || null,
      all: () => ({ results: stmt.all(...vals) }),
      run: () => ({ meta: stmt.run(...vals) }),
    };
  }
  const env = {
    APP_ORIGIN: "https://slotcraft-dev.test.workers.dev",
    FOUNDER_EMAIL: "owner@example.invalid",
    DB: {
      prepare,
      batch(q) {
        sql.exec("BEGIN");
        try {
          const ret = q.map((s) => s.run());
          sql.exec("COMMIT");
          return ret;
        } catch (e) {
          sql.exec("ROLLBACK");
          throw e;
        }
      },
    },
  };
  const post = async (
    who,
    op = "state",
    data = {},
    expected = 200,
    site = "same-origin",
  ) => {
    const req = new Request("https://site.invalid/api/pilot", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-slotcraft": "1",
        "sec-fetch-site": site,
      },
      body: JSON.stringify({ op, ...data }),
    });
    const r = await handle(req, {
      send,
      env,
      user: who
        ? { userId: who, email: who + "@example.invalid", displayName: who }
        : null,
      chatGPTSignInPath: () => "/sign-in",
      chatGPTSignOutPath: () => "/out",
    });
    const d = await r.json();
    if (expected)
      assert.equal(r.status, expected, [who, op, d.error].join(" "));
    return { ...d, http: r.status };
  };
  const join = (who) =>
    post(who, "join", { name: who, agree: true, mail: true, role: "Owner" });
  return { post, join, env, prepare, sql };
}
async function partner() {
  const ctx = setup(),
    { post, join } = ctx;
  await post("owner", "open");
  for (const who of ["pa", "bob", "caz"]) await join(who);
  const v = (
    await post("pa", "apply", {
      name: "Test Venue",
      address: "Pilot Street",
      city: "Leeds",
      agree: true,
    })
  ).venues[0];
  await post("pa", "venue", { id: v.id, status: "Active" }, 403);
  await post("owner", "venue", { id: v.id, status: "Active" });
  let day = shift(nowDay(), 2);
  while (!weekend(day)) day = shift(day, 1);
  const data = {
    venue: v.id,
    title: "Trial Yoga",
    kind: "Yoga",
    day,
    time: "09:00",
    duration: 45,
    capacity: 1,
    price: 5.75,
  };
  const routine = {
    kind: "Yoga",
    city: "Leeds",
    days: [weekday(day)],
    time: "08:00",
  };
  await post("bob", "routine", routine);
  await post("caz", "routine", routine);
  const s = (await post("pa", "slot", data)).slots.find(
    (s) => s.venue === v.id,
  );
  return { ...ctx, s, data, req: { id: s.id, version: s.updated } };
}
test("anonymous, CSRF, terms, owner impersonation and disabled accounts", async () => {
  const { post, join } = setup();
  await post(null, "open", {}, 401);
  await post("owner", "open", {}, 403, "cross-site");
  assert.ok((await post("bob", "open")).onboard);
  await post("bob", "join", { name: "bob" }, 400);
  assert.equal((await join("bob")).me.role, "Customer");
  await post("bob", "staff", {}, 403);
  await post("bob", "examples", {}, 403);
  await post("owner", "account", { id: "bob" });
  await post("bob", "state", {}, 403);
});
test("last place, venue authorisation, customer cancellation and re-request", async () => {
  const { post, req, s } = await partner();
  const a = await Promise.all(
    ["bob", "caz"].map((w) => post(w, "request", req, 0)),
  );
  assert.deepEqual(a.map((r) => r.http).sort(), [200, 409]);
  const winner = a.find((r) => r.http === 200),
    other = winner.me.id === "bob" ? "caz" : "bob";
  assert.equal(winner.slots.find((x) => x.id === s.id).remaining, 0);
  const id = winner.bookings[0].id;
  assert.equal((await post(other)).bookings.length, 0);
  await post(other, "decision", { id, status: "Confirmed" }, 403);
  await post("pa", "decision", { id, status: "Confirmed" });
  await post(other, "decision", { id, status: "Cancelled" }, 403);
  await post(winner.me.id, "decision", { id, status: "Cancelled" });
  await post(winner.me.id, "request", req);
  await post(winner.me.id, "request", req, 409);
});
test("weekend match, moving outside the routine, deduplication, stale request and cancellation", async () => {
  const { post, req, data, s } = await partner();
  assert.equal((await post("bob")).messages[0].kind, "Weekend");
  await post("bob", "save", { id: s.id, on: true });
  await post("bob", "cancelSlot", { id: s.id }, 403);
  const updated = await post("pa", "slot", { ...req, ...data, time: "14:00" });
  for (const u of ["bob", "caz"])
    assert.equal(
      (await post(u)).messages.filter((m) => m.kind === "Updated").length,
      1,
    );
  await post("bob", "request", req, 409);
  await post("bob", "request", {
    id: s.id,
    version: updated.slots.find((x) => x.id === s.id).updated,
  });
  await post("pa", "cancelSlot", { id: s.id });
  assert.equal((await post("bob")).bookings[0].status, "Cancelled");
});
test("payment simulations, private employee data, role withdrawal and duplicate gross pay", async () => {
  const { post, join } = setup();
  await join("bob");
  await join("fin");
  const p = await post("bob", "subscribe", { plan: "Personal", demo: true });
  assert.equal(p.ledger[0].amount, 1200);
  assert.equal(p.ledger[0].demo, 1);
  await post("bob", "reverse", { id: p.ledger[0].id }, 403);
  const st = (
    await post("owner", "staff", {
      name: "F",
      role: "Finance",
      job: "Accounting",
      salary: 30000,
      email: "fin@example.invalid",
    })
  ).team[0];
  assert.equal((await post("bob")).team.length, 0);
  const d = await post("fin", "reverse", { id: p.ledger[0].id });
  assert.equal(d.members.length, 0);
  assert.equal((await post("bob")).me.plan, "Free");
  const e = { category: "Payroll", label: st.id, amount: 2500, day: nowDay() };
  await post("fin", "entry", e);
  await post("fin", "entry", e, 409);
  await post("owner", "access", { id: st.id });
  await post("fin", "entry", e, 403);
  assert.equal((await post("fin")).team.length, 0);
});
test("service email opt-in, gated dispatch and single submission with a simulated provider", async () => {
  const { env, prepare, join, post } = setup();
  const m = (await join("bob")).messages[0];
  assert.equal(m.delivery, "Preview");
  const calls = [],
    stub = async (url, options) => {
      calls.push(JSON.parse(options.body));
      return { ok: true };
    };
  const send = () =>
    deliver(env, [m.id], (q, ...a) => prepare(q).bind(...a), stub);
  await send();
  assert.equal(calls.length, 0);
  Object.assign(env, {
    MAIL_MODE: "sink",
    MAIL_SINK: "test-sink@example.invalid",
    MAIL_FROM: "test@example.invalid",
    RESEND_API_KEY: "mock",
  });
  await send();
  await send();
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0].to, ["test-sink@example.invalid"]);
  assert.equal((await post("bob")).messages[0].delivery, "Email accepted");
});
test("email suite escapes names and event details", () => {
  for (const k in templates) {
    const html = emailHTML(k, "<script>", "<img>");
    assert.ok(!html.includes("<script>") && !html.includes("<img>"));
    assert.ok(html.includes("&lt;script&gt;"));
  }
});
test("UK clocks and personalised ranking exclude full and cancelled sessions", () => {
  assert.equal(uk(new Date("2026-06-01T23:01:00Z")), "2026-06-02T00:01");
  assert.equal(uk(new Date("2026-12-01T23:01:00Z")), "2026-12-01T23:01");
  const day = "2027-01-02";
  const slots = ["Swimming", "Yoga", "Strength", "Tennis"].map((kind, id) => ({
    id,
    kind,
    day,
    time: "10:00",
    city: "Leeds",
    status: id === 3 ? "Cancelled" : "Open",
    remaining: id === 2 ? 0 : 1,
  }));
  const list = rank(
    slots,
    [{ enabled: 1, days: "Sat", time: "10:15", city: "Leeds", kind: "Yoga" }],
    ["Swimming"],
    [],
    [],
    "2027-01-01T00:00",
  );
  assert.deepEqual(
    list.map((s) => s.id),
    [1, 0],
  );
});
test("a released final place alerts a matching watcher once, excluding the cancelling customer", async () => {
  const { post, req } = await partner();
  await post("caz", "save", { on: true, id: req.id });
  const r = await post("bob", "request", req);
  const b = await post("bob", "decision", {
    id: r.bookings[0].id,
    status: "Cancelled",
  });
  assert.equal(b.messages[0].kind, "Cancelled");
  assert.equal(
    (await post("caz")).messages.filter((m) => m.kind === "Reopened").length,
    1,
  );
});
test("marketing figures, consent withdrawal, private support and venue isolation", async () => {
  const { post, req } = await partner();
  await post(
    "owner",
    "campaign",
    {
      label: "Test",
      day: nowDay(),
      cost: 10,
      views: 50,
      clicks: 100,
      conversions: 0,
    },
    400,
  );
  const initial = await post("caz");
  await post("caz", "settings", {
    name: "Caz",
    prefs: { ...initial.me.settings, alerts: false, mail: false },
  });
  const ticket = (
    await post("bob", "ticket", {
      kind: "Privacy request",
      body: "Test correction",
    })
  ).tickets[0];
  assert.equal((await post("pa")).tickets.length, 0);
  await post("pa", "reply", { id: ticket.id, reply: "Test" }, 403);
  await post("owner", "reply", { id: ticket.id, reply: "Reviewed" });
  assert.equal((await post("bob")).tickets[0].reply, "Reviewed");
  await post("pa", "cancelSlot", { id: req.id });
  assert.equal(
    (await post("caz")).messages.filter((m) => m.kind === "Cancelled").length,
    0,
  );
});

import { exampleGuide, recommend } from "../app/nearby.mjs";
test("private venue conversations, updates, stale reply, close and reopen", async () => {
  const { post, data } = await partner();
  const payload = {
    channel: "Business",
    venue: data.venue,
    kind: "Availability",
    subject: "Change hours",
    body: "Please review these hours.",
  };
  await post("bob", "ticket", payload, 403);
  const t = (await post("pa", "ticket", payload)).tickets[0];
  assert.equal(t.venueName, "Test Venue");
  assert.equal((await post("bob", "inbox")).tickets.length, 0);
  await post("bob", "followup", { id: t.id, reply: "Private data" }, 403);
  await post("owner", "reply", {
    id: t.id,
    reply: "Please check.",
    status: "Waiting for you",
  });
  await post("pa", "followup", { id: t.id, reply: "stale" }, 409);
  await post("pa", "followup", { id: t.id, reply: "Confirmed", revision: 1 });
  await post("owner", "reply", {
    id: t.id,
    reply: "Hours updated",
    status: "Resolved",
    revision: 2,
  });
  await post("pa", "followup", {
    id: t.id,
    reply: "I agree",
    status: "Closed",
    revision: 3,
  });
  await post("pa", "followup", {
    id: t.id,
    reply: "New information",
    revision: 4,
  });
  const read = (await post("owner", "inbox")).tickets[0];
  assert.equal(read.status, "Open");
  assert.equal(JSON.parse(read.history).length, 5);
});
test("distance, parking, duration, hours and partner access", async () => {
  const sample = exampleGuide("sample0"),
    slot = { duration: 45, time: "08:00" };
  const short = recommend(sample, slot, 1);
  assert.equal(short[0].kind, "Café");
  assert.equal(recommend(sample, slot, 1, "Parking").length, 3);
  assert.ok(short.every((x) => x.distance <= 1));
  assert.ok(recommend(sample, slot, 2).length > short.length);
  assert.equal(short.find((x) => x.kind === "Restaurant").open, false);
  assert.equal(recommend(sample, { ...slot, duration: 5 }, 1)[0].fits, false);
  const { post, data } = await partner();
  const guide = {
    venue: data.venue,
    lat: 53.7,
    lng: -1.5,
    version: 0,
    points: [
      {
        lat: 53.701,
        lng: -1.5,
        kind: "Café",
        name: "Example",
        note: "Café upstairs",
      },
    ],
  };
  await post("bob", "guide", guide, 403);
  await post(
    "pa",
    "guide",
    { ...guide, points: [{ ...guide.points[0], lat: 54.9 }] },
    400,
  );
  await post("pa", "guide", guide);
  await post("pa", "guide", guide, 409);
  assert.equal(
    (await post("bob")).guides[data.venue].points[0].name,
    "Example",
  );
});
test("Stripe test-only checkout, authoritative price, verification, replay, portal and refund", async () => {
  let amount = 1199,
    refunds = 0,
    cancelled = false;
  const customer = "cus_mock",
    session = "cs_test_123";
  const stub = async (url, options) => {
    const path = new URL(url).pathname;
    const r = (d) => Response.json({ livemode: false, ...d });
    if (path === "/v1/checkout/sessions") {
      assert.equal(
        options.body.get("line_items[0][price_data][unit_amount]"),
        "1200",
      );
      return r({ id: session, url: "https://checkout.stripe.com/test" });
    }
    if (path === "/v1/checkout/sessions/" + session)
      return r({
        id: session,
        mode: "subscription",
        customer,
        payment_status: "paid",
        amount_total: amount,
        currency: "gbp",
        status: "complete",
        subscription: {
          id: "sub_1",
          customer,
          status: "active",
          latest_invoice: {
            payment_intent: {
              id: "pi_1",
              customer,
              status: "succeeded",
              amount_received: amount,
              currency: "gbp",
            },
          },
        },
      });
    if (path === "/v1/billing_portal/sessions")
      return r({ url: "https://billing.stripe.com/test" });
    if (path === "/v1/refunds") {
      refunds++;
      return r({
        id: "re_mock",
        currency: "gbp",
        payment_intent: "pi_1",
        amount,
        status: "succeeded",
      });
    }
    if (path === "/v1/subscriptions/sub_1") {
      if (options.method === "DELETE") cancelled = true;
      return r({ status: cancelled ? "canceled" : "active" });
    }
    throw Error(path);
  };
  const { post, join, env } = setup(stub);
  await join("bob");
  await join("other");
  await post("owner", "open");
  const checkout = { plan: "Personal", amount: 1 };
  await post("bob", "stripeCheckout", checkout, 409);
  env.STRIPE_TEST_KEY = "sk_live_disabled";
  await post("bob", "stripeCheckout", checkout, 409);
  env.STRIPE_TEST_KEY = "sk_test_mock";
  const redirect = await post("bob", "stripeCheckout", checkout);
  assert.equal(redirect.redirect, "https://checkout.stripe.com/test");
  await post("other", "stripeSync", { id: session }, 409);
  await post("bob", "stripeSync", {}, 409);
  amount = 1200;
  await post("bob", "stripeSync");
  const paid = await post("bob", "stripeSync");
  assert.equal(paid.ledger.length, 1);
  assert.equal(paid.me.plan, "Personal");
  assert.equal(
    (await post("bob", "stripePortal")).redirect,
    "https://billing.stripe.com/test",
  );
  await post("owner", "reverse", { id: session }, 403);
  await post("bob", "stripeRefund", { id: session }, 403);
  await post("owner", "stripeRefund", { id: session });
  await post("owner", "stripeRefund", { id: session }, 409);
  assert.equal(refunds, 1);
  assert.ok(cancelled);
  assert.equal((await post("bob")).me.plan, "Free");
});

test("SlotCraft identity appears on each email, app icon and earlier welcome message", async () => {
  const manifest = JSON.parse(
    readFileSync("public/manifest.webmanifest", "utf8"),
  );
  assert.equal(manifest.name, "SlotCraft");
  assert.equal(manifest.short_name, manifest.name);
  for (const icon of manifest.icons) {
    const data = readFileSync("public" + icon.src);
    assert.equal(
      data.readUInt32BE(16) + "x" + data.readUInt32BE(20),
      icon.sizes,
    );
  }
  for (const key of Object.keys(templates)) {
    const html = emailHTML(key);
    assert.match(html, /slotcraft-mark\.png/);
    assert.match(html, /Open SlotCraft/);
    assert.doesNotMatch(html, /PlanSwoop/);
  }
  const { join, post, sql } = setup();
  await join("customer");
  sql.exec(
    "UPDATE messages SET subject='Welcome to PlanSwoop' WHERE kind='Welcome'",
  );
  const refreshed = await post("customer");
  assert.equal(refreshed.messages[0].subject, "Welcome to SlotCraft");
  assert.equal(
    sql.prepare("SELECT subject FROM messages WHERE kind='Welcome'").get()
      .subject,
    "Welcome to PlanSwoop",
  );
});
import { services, sectors, keywords } from "../app/catalogue.mjs";
import { pair } from "../app/nearby.mjs";
import { calendar, suggest } from "../app/scheduling.mjs";
test("All 17 groups have samples, extra services require the owner and health stays fictional", async () => {
  const { post, s, data } = await partner();
  const { slots } = await post("bob");
  assert.equal(services.length, 296);
  assert.equal(sectors.length, 17);
  assert.ok(sectors.every((g) => slots.some((t) => g.items.includes(t.kind))));
  assert.ok(keywords("Café").includes("coffee"));
  await post("pa", "category", { name: "Wood turning" }, 403);
  await post("owner", "category", { name: "Wood turning" });
  await post("pa", "slot", { ...data, kind: "Private GP" }, 400);
  await post("pa", "slot", { ...data, kind: "Wood turning" });
});
test("instant venue rules protect private staff notes and prevent premature ratings", async () => {
  const { post, s, data, req } = await partner();
  const rule = {
    venue: s.venue,
    instant: true,
    cutoff: 3,
    rota: "Day shift",
    version: 0,
  };
  await post("bob", "rules", rule, 403);
  await post("pa", "rules", rule);
  const booking = await post("bob", "request", req);
  assert.equal(booking.rules[s.venue].rota, undefined);
  assert.equal(booking.bookings[0].status, "Confirmed");
  await post("bob", "rating", { id: booking.bookings[0].id, score: 4 }, 403);
});
test("a full target keeps the original reservation, a free target transfers it", async () => {
  const { post, s, data, req } = await partner();
  const t = (await post("pa", "slot", { ...data, time: "15:00" })).slots.find(
    (x) => x.venue === s.venue && x.id !== s.id,
  );
  const b = (await post("bob", "request", req)).bookings[0];
  const c = (await post("caz", "request", { id: t.id, version: t.updated }))
    .bookings[0];
  const move = {
    id: b.id,
    target: t.id,
    version: t.updated,
    sourceVersion: s.updated,
  };
  await post("bob", "move", move, 409);
  assert.equal((await post("bob")).bookings[0].status, "Requested");
  await post("caz", "decision", { id: c.id, status: "Cancelled" });
  const result = await post("bob", "move", move);
  assert.equal(result.bookings.find((x) => x.id === b.id).status, "Cancelled");
  assert.equal(
    result.bookings.find((x) => x.slot === t.id).status,
    "Requested",
  );
});
test("nearby break fits both walks, parking covers the return buffer", async () => {
  const { post } = setup();
  const { slots } = await post("owner", "open");
  const s = slots.find((x) => x.title === "Morning Lane Swim");
  const rec = recommend(exampleGuide("sample0"), s, 1);
  const coffee = rec.find((p) => p.name === "Little Finch Coffee");
  assert.equal(pair(coffee, s, slots).time, "07:40");
  assert.equal(pair(coffee, { ...s, duration: 28 }, slots), undefined);
  const parking = rec.find((p) => p.name === "Station Square");
  assert.equal(parking.estimate, 400);
  assert.ok(pair(parking, s, slots));
});
test("calendar observes UK summer time, suggestions respect preferences and conflicts", () => {
  const s = {
    id: "demo",
    day: "2027-07-10",
    time: "09:00",
    duration: 45,
    kind: "Swimming",
    title: "Lanes",
    city: "Leeds",
    place: "Club",
    price: 500,
  };
  assert.ok(calendar(s).includes("DTSTART:20270710T080000Z"));
  assert.equal(suggest("weekend swim under £6", [s], []).length, 1);
  assert.equal(suggest("weekend swim under £5", [s], []).length, 0);
  assert.equal(suggest("morning", [s], [s]).length, 0);
});
import { reviewScores } from "../app/reviews.mjs";
test("review adapters only query mapped locations, discard personal fields and tolerate outages", async () => {
  const env = {
    REVIEW_LOCATIONS: JSON.stringify({
      v: { google: "accounts/7/locations/5", trustpilot: "a".repeat(24) },
    }),
    GBP_ACCESS_TOKEN: "mock",
    TRUSTPILOT_DATA_KEY: "mock",
  };
  let count = 0;
  const mock = async (url) => {
    count++;
    return Response.json(
      url.includes("google")
        ? {
            averageRating: 4.3,
            totalReviewCount: 9,
            reviews: [{ name: "Private" }],
          }
        : { score: { trustScore: 4.2 }, numberOfReviews: { total: 21 } },
    );
  };
  assert.deepEqual(await reviewScores(env, "missing", mock), []);
  assert.equal(count, 0);
  assert.deepEqual(await reviewScores(env, "v", mock), [
    { source: "Google", score: 4.3, count: 9 },
    { source: "Trustpilot", score: 4.2, count: 21 },
  ]);
  assert.deepEqual(
    await reviewScores(env, "v", async () => {
      throw Error();
    }),
    [],
  );
});
