import { services } from "./catalogue.mjs";
export const kinds = services;
export const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const plans = { Free: 0, Personal: 12, Plus: 24, Family: 39 };
export const money = (n) =>
  new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
    minimumFractionDigits: n % 100 ? 2 : 0,
  }).format(n / 100);
export function uk(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/London",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const v = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return v.year + "-" + v.month + "-" + v.day + "T" + v.hour + ":" + v.minute;
}
export const nowDay = () => uk().slice(0, 10);
export const shift = (d, n) =>
  new Date(Date.parse(d + "T12:00:00Z") + 86400000 * n)
    .toISOString()
    .slice(0, 10);
export const weekday = (d) => days[new Date(d + "T12:00:00Z").getUTCDay()];
export const weekend = (d) => ["Sat", "Sun"].includes(weekday(d));
export const displayDay = (d) =>
  new Date(d + "T12:00:00Z").toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "Europe/London",
  });
export const stamp = (n) =>
  new Date(n).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/London",
  });
export const future = (s) => s.day + "T" + s.time > uk();
export const mins = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
export const matches = (r, s) =>
  !!r.enabled &&
  r.city.toLowerCase() === s.city.toLowerCase() &&
  r.kind === s.kind &&
  r.days.split(",").includes(weekday(s.day)) &&
  Math.abs(mins(r.time) - mins(s.time)) <= 60;
// Smoothed preference frequencies adapt to bookings and saves. Explicit constraints always take priority.
export function rank(slots, routines, interests, saved, requests, now = uk()) {
  const w = Object.fromEntries(
    [...new Set([...kinds, ...slots.map((s) => s.kind)])].map((k) => [
      k,
      1 + (interests.includes(k) ? 5 : 0),
    ]),
  );
  const bookings = new Set(
    requests
      .filter((b) => ["Requested", "Confirmed"].includes(b.status))
      .map((b) => b.slot),
  );
  // Categorical model with additive smoothing over activity, day type and hour band.
  const history = slots.filter(
    (s) => saved.includes(s.id) || bookings.has(s.id),
  );
  const counts = {},
    totals = {};
  const features = (s) => [
    weekend(s.day) ? "weekend" : "weekday",
    s.time < "12:00" ? "morning" : s.time < "17:00" ? "afternoon" : "evening",
  ];
  for (const s of history) {
    const weight =
      (saved.includes(s.id) ? 2 : 0) + (bookings.has(s.id) ? 3 : 0);
    w[s.kind] += weight;
    totals[s.kind] = (totals[s.kind] || 0) + weight;
    for (const f of features(s)) {
      const key = s.kind + f;
      counts[key] = (counts[key] || 0) + weight;
    }
  }
  const unavailable = new Set(
    requests.filter((b) => b.status === "Declined").map((b) => b.slot),
  );
  const active = slots.filter(
    (s) =>
      s.status === "Open" &&
      s.remaining > 0 &&
      s.day + "T" + s.time > now &&
      !bookings.has(s.id) &&
      !unavailable.has(s.id),
  );
  const score = (s) => {
    const n = totals[s.kind] || 0;
    const learned = features(s).reduce(
      (acc, f, i) => (acc * (1 + (counts[s.kind + f] || 0))) / (n + i + 2),
      w[s.kind],
    );
    return Math.log(learned) + (routines.some((r) => matches(r, s)) ? 100 : 0);
  };
  return active.sort(
    (a, b) =>
      score(b) - score(a) || (a.day + a.time).localeCompare(b.day + b.time),
  );
}
export const templates = {
  Welcome: [
    "Welcome to SlotCraft",
    "Start with something you enjoy. Set a routine and we’ll watch for sessions that fit.",
  ],
  SignIn: [
    "Your SlotCraft account was opened",
    "If you don’t recognise this activity, review your sign-in security and contact us through Help & privacy.",
  ],
  Routine: [
    "Your routine is ready",
    "We’ll look out for your preferred time, plus or minus an hour.",
  ],
  Reopened: [
    "A place just opened up",
    "Good timing! A spot has become available. Check availability before making plans.",
  ],
  Match: [
    "A little room for you",
    "A new session fits your routine. Take a look while places are available.",
  ],
  Weekend: [
    "Your weekend has an opening",
    "A little time to yourself? This weekend session fits your plans.",
  ],
  Requested: [
    "Request received",
    "Your venue will review your request. Please wait for confirmation before travelling.",
  ],
  Confirmed: [
    "You’re on the list",
    "Your venue confirmed your place. Check the latest session details before you leave.",
  ],
  Declined: [
    "This session didn’t work out",
    "Your venue couldn’t confirm this request. Explore another time from Discover.",
  ],
  Cancelled: [
    "A change to your plans",
    "This session or request has been cancelled. Check Discover for alternatives.",
  ],
  Updated: [
    "Your session has changed",
    "Please review the new time and details before setting off.",
  ],
  Partner: [
    "Venue application received",
    "Your business details are with our team. We’ll update you here after review.",
  ],
  Venue: [
    "Venue status changed",
    "Open Partner studio to review your venue and its sessions.",
  ],
  Receipt: [
    "Your plan receipt",
    "Keep this summary for your records. This is a simulated transaction. No money was collected.",
  ],
  Refund: [
    "Refund recorded",
    "Your pilot receipt has been reversed. No money has moved.",
  ],
  Ended: [
    "Your plan has ended",
    "Your account is now on the free plan. No further charges will apply.",
  ],
  Renewal: [
    "Your annual plan is coming up for renewal",
    "Review the renewal date, price and cancellation options in Membership. This is a template preview.",
  ],
  PaymentFailed: [
    "Your payment needs attention",
    "Check your membership status directly inside SlotCraft. Our team will never ask for your card details by email.",
  ],
  Reminder: [
    "See you soon",
    "Please check the latest session time, location and venue updates before heading out.",
  ],
  Support: [
    "Your request is logged",
    "We’ve recorded your message. Follow it in Customer support or Business support.",
  ],
  NewCase: [
    "Support inbox update",
    "A ticket has been submitted or updated. Open Team and select Support to review it.",
  ],
  Resolution: [
    "A solution is ready",
    "Please review the response in support. You can close the ticket or reply to reopen it.",
  ],
  Followup: [
    "We have your follow-up",
    "Your message is on the conversation timeline. We’ll let you know when the team responds.",
  ],
  Closed: [
    "Your support ticket is closed",
    "You can revisit the full history or reopen your request by replying.",
  ],
  Reply: [
    "A reply from our team",
    "Your request has been updated. Open your support portal to read the reply.",
  ],
  Team: [
    "Your team access changed",
    "Please check your account menu for the workspaces available to you.",
  ],
};
const clean = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
export function emailHTML(kind, detail = "", name = "there", site = "") {
  const [heading, body] = templates[kind];
  return (
    '<!doctype html><html lang="en-GB"><body style="margin:0;background:#f4f2fd;color:#211936;font:16px/1.6 Arial,sans-serif;padding:24px 12px"><div style="margin:auto;max-width:510px;background:white;border-radius:26px;overflow:hidden"><div style="padding:22px 28px;background:#61154c;color:white;font-size:23px;font-weight:bold"><img alt="" width="34" height="34" style="vertical-align:middle;margin-right:9px;background:white;border-radius:50%;padding:3px" src="' +
    clean(site) +
    '/slotcraft-mark.png">SlotCraft</div><div style="padding:26px"><small>UK PRIVATE PILOT</small><h1 style="line-height:1.16;font-size:28px">' +
    clean(heading) +
    "</h1><p>Hi " +
    clean(name) +
    ",</p><p>" +
    clean(body) +
    "</p>" +
    (detail
      ? '<p style="padding:18px;background:#f4f2fd;border-radius:16px">' +
        clean(detail) +
        "</p>"
      : "") +
    '<p style="margin:32px 0"><a style="background:#741053;color:white;padding:14px 22px;border-radius:40px;text-decoration:none" href="' +
    clean(site) +
    '/#Alerts">Open SlotCraft</a></p><small>You can manage optional alerts under Settings. For support, choose Help &amp; privacy.</small></div></div></body></html>'
  );
}
