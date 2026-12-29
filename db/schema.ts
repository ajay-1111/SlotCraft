import {
  sqliteTable as table,
  text,
  integer,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
const id = () => text("id").primaryKey(),
  s = (k: string) => text(k).notNull(),
  n = (k: string) => integer(k).notNull();
export const people = table("people", {
  id: id(),
  email: s("email").unique(),
  name: s("name"),
  role: s("role"),
  joined: n("joined"),
  last: n("last"),
  settings: s("settings"),
  plan: s("plan"),
  active: n("active"),
});
export const venues = table("venues", {
  id: id(),
  owner: s("owner"),
  name: s("name"),
  city: s("city"),
  address: s("address"),
  status: s("status"),
  updated: n("updated"),
  demo: n("demo"),
});
export const slots = table("slots", {
  id: id(),
  venue: s("venue"),
  title: s("title"),
  kind: s("kind"),
  day: s("day"),
  time: s("time"),
  duration: n("duration"),
  price: n("price"),
  capacity: n("capacity"),
  status: s("status"),
  updated: n("updated"),
});
export const requests = table(
  "requests",
  {
    id: id(),
    slot: s("slot"),
    person: s("person"),
    status: s("status"),
    created: n("created"),
  },
  (t) => [uniqueIndex("one_request").on(t.slot, t.person)],
);
export const routines = table("routines", {
  id: id(),
  person: s("person"),
  kind: s("kind"),
  days: s("days"),
  time: s("time"),
  city: s("city"),
  enabled: n("enabled"),
});
export const saved = table(
  "saved",
  { person: s("person"), slot: s("slot") },
  (t) => [uniqueIndex("one_save").on(t.slot, t.person)],
);
export const messages = table("messages", {
  id: id(),
  person: s("person"),
  kind: s("kind"),
  subject: s("subject"),
  body: s("body"),
  created: n("created"),
  seen: n("seen"),
  delivery: s("delivery"),
  slot: s("slot"),
});
export const ledger = table("ledger", {
  id: id(),
  category: s("category"),
  label: s("label"),
  amount: n("amount"),
  day: s("day"),
  person: s("person"),
  demo: n("demo"),
  state: s("state"),
});
export const staff = table("staff", {
  id: id(),
  name: s("name"),
  email: s("email").unique(),
  job: s("job"),
  salary: n("salary"),
  role: s("role"),
  active: n("active"),
});
export const audit = table("audit", {
  id: id(),
  person: s("person"),
  event: s("event"),
  created: n("created"),
});
export const campaigns = table("campaigns", {
  id: id(),
  label: s("label"),
  cost: n("cost"),
  views: n("views"),
  clicks: n("clicks"),
  conversions: n("conversions"),
  day: s("day"),
});
export const tickets = table("tickets", {
  id: id(),
  person: s("person"),
  kind: s("kind"),
  body: s("body"),
  reply: s("reply"),
  created: n("created"),

  channel: s("channel").default("Customer"),
  venue: s("venue").default(""),
  subject: s("subject").default(""),
  status: s("status").default("Open"),
  history: s("history").default("[]"),
  revision: n("revision").default(0),
  updated: n("updated").default(0),
});
export const guides = table("guides", {
  venue: text("venue").primaryKey(),
  data: s("data"),
  updated: n("updated"),
});
export const billing = table("billing", {
  person: text("person").primaryKey(),
  session: s("session").unique(),
  plan: s("plan"),
  amount: n("amount"),
  customer: s("customer"),
  subscription: s("subscription"),
  intent: s("intent"),
  state: s("state"),
  updated: n("updated"),
});
export const extraKinds = table("extra_kinds", { id: id() });
export const bookingRules = table("booking_rules", {
  id: id(),
  instant: n("instant"),
  cutoff: n("cutoff"),
  rota: s("rota"),
  updated: n("updated"),
});
export const feedback = table("feedback", {
  id: id(),
  venue: s("venue"),
  score: n("score"),
});
