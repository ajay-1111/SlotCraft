"use client";
import { useState as state, useEffect, useRef } from "react";
import {
  Search,
  Bell,
  Heart,
  Clock3,
  CalendarDays,
  CalendarCheck,
  MapPin,
  ChevronDown,
  ChevronRight,
  SlidersHorizontal,
  X,
  Plus,
  Settings,
  Building2,
  ShieldCheck,
  LogOut,
  User,
  Check,
  Repeat2,
  Sparkles,
  Compass,
  Sun,
  Leaf,
  Waves,
  Volleyball,
  Dumbbell,
  Mail,
  HelpCircle,
  LifeBuoy,
  Bookmark,
  Wallet,
  Download,
  Menu,
  RefreshCw,
  Star,
  ArrowUpRight,
  TriangleAlert,
} from "lucide-react";
import {
  kinds as defaultKinds,
  days,
  weekday,
  weekend,
  rank,
  matches,
  nowDay,
  future,
  shift,
  money,
  stamp,
  displayDay,
  templates,
  emailHTML,
  plans,
  uk,
} from "./model.mjs";
import {
  Shortcuts,
  Directory,
  SlotFinder,
  icons,
  groups,
  Rules,
  BookingExtras,
} from "./directory";
import { photo, clean, keywords } from "./catalogue.mjs";
import policies from "./policies.json";
import { Nearby, GuideEditor } from "./nearby.jsx";
import Support from "./support.jsx";
import Team from "./team";
import {
  Btn,
  Form,
  Field,
  List,
  Switch,
  Label,
  Empty,
  Title,
  Dialog,
  exportData,
  price,
} from "./ui";

const nav = [
  ["Discover", Compass],
  ["My plans", CalendarDays],
  ["Routines", Repeat2],
  ["Saved", Heart],
];
const cats = [Waves, Leaf, Volleyball, Dumbbell];
function Brand() {
  return (
    <span className="brand">
      <img src="/slotcraft-mark.png" alt="" />
      SlotCraft
    </span>
  );
}
const opts = (arr) => arr.map((t) => <option key={t}>{t}</option>);
const emptyFilter = {
  kind: "All activities",
  when: "Any time",
  limit: "",
  date: "",
};
const listDays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const defSession = (v) => ({
  venue: v,
  title: "",
  kind: "Swimming",
  day: shift(nowDay(), 1),
  time: "08:00",
  duration: 60,
  capacity: 10,
  price: 0,
});
async function post(op, data) {
  const res = await fetch("/api/pilot", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-SlotCraft": "1" },
    body: JSON.stringify({ ...data, op }),
  });
  let body;
  try {
    body = await res.json();
  } catch {
    throw Error("Please refresh to reconnect to the pilot.");
  }
  if (!res.ok && !body.login)
    throw Object.assign(Error(body.error || "Please try again."), {
      status: res.status,
    });
  return body;
}
export default function Home() {
  const [external, externalSet] = state([]);
  const [d, set] = state(null),
    [tab, T] = state("Discover"),
    [modal, M] = state(null),
    [toast, S] = state(""),
    [busy, B] = state(false),
    [error, E] = state(""),
    [filter, F] = state(emptyFilter),
    [query, Q] = state(""),
    [period, P] = state("All"),
    [city, C] = state(""),
    [draft, D] = state(""),
    [visible, V] = state(8),
    [picked, K] = state([]),
    [partners, H] = state("Sessions"),
    [archive, A] = state(false),
    [notice, N] = state(null);
  const lock = useRef(0),
    latest = useRef(null),
    counter = useRef(0),
    timer = useRef(null);
  function flash(t) {
    S(t);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => S(""), 3800);
  }
  useEffect(() => {
    let active = true;
    externalSet([]);
    if (modal?.type === "Details" && d?.reviewsEnabled && !modal.row.demo) {
      post("scores", { id: modal.row.venue })
        .then((x) => {
          if (active) externalSet(x.scores || []);
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [modal, d?.reviewsEnabled]);
  function open(type, row = {}) {
    E("");
    M(type ? { type, row } : null);
    if (type === "Routine") K(row.days?.split(",") || ["Mon"]);
    if (type === "Search") D(query);
  }
  function go(t) {
    open(null);
    T(t);
    window.location.hash = t;
    window.scrollTo(0, 0);
    V(8);
  }
  function reset() {
    Q("");
    F(emptyFilter);
    P("All");
    V(8);
  }
  async function refresh(current) {
    if (lock.current) return false;
    const seq = counter.current;
    const r = await post("inbox", {});
    if (!current() || seq !== counter.current || lock.current) return false;
    if (!r.tickets || r.role !== d.me.role) {
      await act("state", {});
      return false;
    }
    set((prev) => (prev?.me ? { ...prev, tickets: r.tickets } : prev));
    return true;
  }
  async function act(op, data = {}, msg = "", keep = false) {
    if (lock.current) return false;
    const seq = ++counter.current;
    lock.current = seq;
    B(true);
    E("");
    try {
      const r = await post(op, data);
      if (counter.current !== seq) return false;
      if (r.redirect) {
        window.location.assign(r.redirect);
        return true;
      }
      set(r);
      if (r.me) {
        latest.current = r.messages[0]?.id || "-";
        if (!city || op === "settings") C(r.me.settings.city);
      }
      if (!keep) open(null);
      if (msg) flash(msg);
      return true;
    } catch (e) {
      E(e.message);
      return false;
    } finally {
      lock.current = 0;
      B(false);
    }
  }
  useEffect(() => {
    const allowed = [
      ...nav.map((x) => x[0]),
      "Alerts",
      "Settings",
      "Partner studio",
      "Team",
      "Membership",
      "Policies",
      "Help & privacy",
      "Business support",
    ];
    function changed() {
      let name;
      try {
        name = decodeURIComponent(location.hash.slice(1));
      } catch {}
      T(allowed.includes(name) ? name : "Discover");
      M(null);
      E("");
    }
    changed();
    addEventListener("hashchange", changed);
    if (!latest.current)
      act("open", {}, "", true).then((ok) => {
        if (
          ok &&
          new URL(location.href).searchParams.get("billing") === "review"
        ) {
          window.history.replaceState(null, "", "/#Membership");
          T("Membership");
          act("stripeSync", {}, "Stripe test status checked");
        }
      });
    if ("serviceWorker" in navigator)
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    const tick = setInterval(async () => {
      if (lock.current || !latest.current) return;
      const seq = ++counter.current;
      try {
        let r = await post("state", {});
        if (seq !== counter.current) return;
        if (!r.me) {
          latest.current = null;
          M(null);
          set(r);
          return;
        }
        const n = r.messages[0];
        set(r);
        if (n && n.id !== latest.current && !n.seen) {
          N(n);
          if (
            "Notification" in window &&
            Notification.permission === "granted" &&
            localStorage.getItem("ps-web") === "yes" &&
            "serviceWorker" in navigator
          ) {
            navigator.serviceWorker.ready
              .then((reg) =>
                reg.showNotification("SlotCraft · " + n.subject, {
                  body: n.body,
                  tag: n.id,
                  icon: "/slotcraft-192.png",
                }),
              )
              .catch(() => {});
          }
        }
        latest.current = n?.id || "-";
      } catch (e) {
        if (seq === counter.current && e.status === 403) {
          latest.current = null;
          M(null);
          set(null);
          E(e.message);
          return;
        }
        if (seq === counter.current)
          E("Updates paused. Refresh to check your access and connection.");
      }
    }, 30000);
    return () => {
      removeEventListener("hashchange", changed);
      clearInterval(tick);
    };
  }, []);
  if (!d || d.login || d.onboard)
    return (
      <main className="gate">
        <section className="box stack">
          <Brand />
          {error && (
            <>
              <p role="alert">{error}</p>
              <Btn onClick={() => location.reload()}>Retry</Btn>
            </>
          )}
          {!d && !error && <p>Finding your sessions…</p>}
          {d?.login && (
            <>
              <h1>Welcome to SlotCraft</h1>
              <a className="btn primary" target="_top" href={d.login}>
                Sign in to SlotCraft
              </a>
            </>
          )}
          {d?.onboard && (
            <>
              <h1>
                {d.role === "Customer"
                  ? "Create your profile"
                  : "Join the team"}
              </h1>
              <p>Signed in as {d.email}</p>
              <Form onSave={(f) => act("join", f)} save="Join SlotCraft">
                <Field label="Display name" name="name" value={d.name} />
                <Switch
                  name="mail"
                  label={
                    d.mailLive
                      ? "Test email to the shared Dev inbox"
                      : "Email updates (preview queue only)"
                  }
                />
                <Switch
                  name="agree"
                  required
                  label="I am 18 or over and accept the pilot terms."
                />
                <details>
                  <summary>Terms & privacy</summary>
                  <Legal />
                </details>
              </Form>
              <a target="_top" href={d.logout}>
                Sign out
              </a>
            </>
          )}
        </section>
      </main>
    );
  const {
    me,
    slots,
    messages,
    saved,
    routines,
    venues,
    bookings,
    ops,
    admin,
    fin,
    hr,
  } = d;
  const kinds = [...defaultKinds, ...d.extras];
  const select = (k) => {
    reset();
    open(null);
    if (k) F({ ...emptyFilter, kind: k });
  };
  const mine = bookings.filter((r) => r.person === me.id),
    prefs = me.settings,
    team = ops || hr || fin;
  const cities = Array.from(
    new Set([
      prefs.city,
      "Leeds",
      ...slots.filter((s) => s.venueStatus === "Active").map((s) => s.city),
      ...venues.filter((v) => v.status === "Active").map((v) => v.city),
    ]),
  );
  const pool = slots.filter((s) => s.venueStatus === "Active");
  const ranked = rank(pool, routines, prefs.interests, saved, mine);
  const available = ranked.filter((s) => s.city === city);
  const picks = available.filter(
    (s) =>
      (period === "All" || weekend(s.day) === (period === "Weekends")) &&
      (!query ||
        clean(
          [s.title, keywords(s.kind), s.place, s.address].join(" "),
        ).includes(clean(query))) &&
      (filter.kind === emptyFilter.kind || s.kind === filter.kind) &&
      (!filter.date || s.day === filter.date) &&
      (!filter.limit || s.price <= 100 * Number(filter.limit)) &&
      (filter.when === "Any time" ||
        filter.when ===
          (s.time < "12:00"
            ? "Morning"
            : s.time < "17:00"
              ? "Afternoon"
              : "Evening")),
  );
  const filters = Object.keys(filter).filter(
    (k) => filter[k] !== emptyFilter[k],
  ).length;
  const slotBy = (k) => slots.find((s) => s.id === k),
    unread = messages.filter((n) => !n.seen).length;
  const choice = (s) => {
    if (!s) {
      flash("This session is no longer listed.");
      return;
    }
    open("Details", s);
  };
  const save = (s) =>
    act(
      "save",
      { id: s.id, on: !saved.includes(s.id) },
      saved.includes(s.id) ? "Removed from saved" : "Session saved",
      true,
    );
  const row = modal?.row || {},
    type = modal?.type;
  const slot = slotBy(row.id) || row;
  const record = mine.find((b) => b.slot === slot.id);
  const sub = mine.filter((b) => {
    const s = slotBy(b.slot);
    return (
      s &&
      archive !== !!(future(s) && ["Requested", "Confirmed"].includes(b.status))
    );
  });
  const toggle = (k) => {
    K((p) => (p.includes(k) ? p.filter((a) => a !== k) : [...p, k]));
  };
  const policiesLink = <Btn onClick={() => go("Policies")}>Policies</Btn>;
  const loading = busy && (
    <div className="progress" role="status" aria-label="Saving" />
  );
  function card(s) {
    const i = photo(s.kind),
      Icon = icons[i] || MapPin,
      liked = saved.includes(s.id);
    const status = mine.find((b) => b.slot === s.id)?.status;
    const on = s.venueStatus === "Active" && s.status === "Open" && future(s);
    return (
      <article className="card" key={s.id}>
        <button
          className="bare visual"
          onClick={() => choice(s)}
          aria-label={"View " + s.title}
        >
          <img src={"/scene" + i + ".webp"} alt="" />
          <span className="badge">
            <Icon size={15} />
            {s.kind}
          </span>
        </button>
        <button
          type="button"
          className={"like " + (liked ? "liked" : "")}
          aria-label={(liked ? "Unsave " : "Save ") + s.title}
          aria-pressed={liked}
          onClick={() => save(s)}
        >
          <Heart size={19} fill={liked ? "currentColor" : "none"} />
        </button>
        <button className="bare cardtext" onClick={() => choice(s)}>
          <span className="date">
            <CalendarDays size={15} />
            {s.day === nowDay()
              ? "Today"
              : s.day === shift(nowDay(), 1)
                ? "Tomorrow"
                : displayDay(s.day)}
            <span>·</span>
            {s.time}
          </span>
          <strong>{s.title}</strong>
          <span className="place">
            <MapPin size={15} />
            {s.place}
          </span>
          <span className="row foot">
            <span>
              {!on
                ? "Unavailable"
                : status && status !== "Cancelled"
                  ? status
                  : s.remaining +
                    " " +
                    (s.remaining === 1 ? "place" : "places") +
                    " left"}
            </span>
            <b>{price(s.price)}</b>
          </span>
        </button>
      </article>
    );
  }
  const cards = (arr) => <div className="cards">{arr.map(card)}</div>;
  const next = ranked
    .filter(
      (s) => s.kind === slot.kind && s.id !== slot.id && s.city === slot.city,
    )
    .slice(0, 3);
  const accountLinks = [
    ["Settings", Settings],
    ["Membership", Wallet],
    ["Partner studio", Building2],
    ...(team ? [["Team", ShieldCheck]] : []),
    ["Help & privacy", HelpCircle],
    ["Business support", LifeBuoy],
    ["Policies", Bookmark],
  ];
  const partnerSlots = slots.filter((s) =>
    venues.some((v) => v.id === s.venue),
  );
  const planned = partnerSlots.filter((s) => future(s) && s.status === "Open");
  const requests = bookings.filter((b) =>
    partnerSlots.some((s) => s.id === b.slot),
  );
  const overview = tab === "Discover";
  return (
    <>
      <header className="header">
        <div className="wrap hl">
          <button
            className="bare"
            onClick={() => {
              reset();
              go("Discover");
            }}
          >
            <Brand />
          </button>
          <nav>
            {nav.map(([t, I]) => (
              <button
                key={t}
                className={t === tab ? "active" : ""}
                onClick={() => go(t)}
              >
                <I size={18} />
                {t}
              </button>
            ))}
          </nav>
          <div className="right">
            <button className="bare location" onClick={() => open("Location")}>
              <MapPin size={18} />
              {city}
              <ChevronDown size={15} />
            </button>
            <button
              className="icon bell"
              aria-label={"Alerts, " + unread + " unread"}
              onClick={() => go("Alerts")}
            >
              <Bell size={21} />
              {!!unread && <i />}
            </button>
            <button
              className="avatar"
              aria-label="Account and workspaces"
              onClick={() => open("Account")}
            >
              {me.name.slice(0, 1).toUpperCase()}
            </button>
          </div>
        </div>
      </header>
      {loading}
      <main className="wrap main">
        {error && !type && (
          <div className="warn row" role="alert">
            {error}
            <Btn onClick={() => location.reload()}>Refresh</Btn>
          </div>
        )}
        {overview && (
          <>
            <section className="hero">
              <div>
                <h1>
                  Find your next slot<span>.</span>
                </h1>
                <p>Book local activities, appointments and more.</p>
                <form
                  className="search"
                  onSubmit={(e) => {
                    e.preventDefault();
                    document
                      .getElementById("matches")
                      .scrollIntoView({ behavior: "smooth" });
                  }}
                >
                  <Search size={21} />
                  <input
                    value={query}
                    onChange={(e) => {
                      Q(e.target.value);
                      V(8);
                    }}
                    aria-label="Search activities or venues"
                    placeholder="Search activities or venues"
                  />
                  {query && (
                    <button
                      className="bare"
                      type="button"
                      aria-label="Clear search"
                      onClick={() => Q("")}
                    >
                      <X size={18} />
                    </button>
                  )}
                  <button className="btn primary">Search</button>
                </form>
                <button
                  className="btn ask"
                  onClick={() => open("Ask SlotCraft")}
                >
                  <Sparkles />
                  Ask SlotCraft
                </button>
              </div>
            </section>
            <Shortcuts
              open={open}
              select={select}
              current={filter.kind === emptyFilter.kind ? "" : filter.kind}
            />
            <div className="sectionrow" id="matches">
              <h2>
                {query || filters ? "Search results" : "Picked for you"}
                <Sparkles size={22} />
              </h2>
              <div className="line controls">
                <div className="segments">
                  {["All", "Weekdays", "Weekends"].map((t) => (
                    <button
                      key={t}
                      aria-pressed={t === period}
                      onClick={() => {
                        P(t);
                        V(8);
                      }}
                    >
                      {t}
                    </button>
                  ))}
                </div>
                <Btn onClick={() => open("Filters")}>
                  <SlidersHorizontal size={17} />
                  Filters{filters ? " (" + filters + ")" : ""}
                </Btn>
              </div>
            </div>
            {picks.length ? (
              cards(
                (query || filters
                  ? picks
                  : [
                      ...picks.filter(
                        (s, i) =>
                          picks.findIndex((t) => t.kind === s.kind) === i,
                      ),
                      ...picks.filter(
                        (s, i) =>
                          picks.findIndex((t) => t.kind === s.kind) !== i,
                      ),
                    ]
                ).slice(0, visible),
              )
            ) : (
              <Empty
                title="No matching sessions"
                text="Try another time or activity, or follow a routine to hear when a slot opens."
              >
                <Btn onClick={reset}>Clear filters</Btn>
                <Btn primary onClick={() => open("Routine")}>
                  Set a routine
                </Btn>
              </Empty>
            )}
            {picks.length > visible && (
              <div className="centre">
                <Btn onClick={() => V(visible + 8)}>Show more sessions</Btn>
              </div>
            )}
            <section className="banner row">
              <div>
                <h2>Have a regular slot?</h2>
                <p>Tell us once and we’ll watch for changes.</p>
              </div>
              <Btn primary onClick={() => open("Routine")}>
                <Plus size={17} />
                Add routine
              </Btn>
            </section>
          </>
        )}
        {tab === "Saved" && (
          <>
            <Title
              name="Saved sessions"
              text="Keep your favourites close. Saved sessions don’t reserve a place."
            />
            {saved.some(slotBy) ? (
              cards(slots.filter((s) => saved.includes(s.id)))
            ) : (
              <Empty
                title="Start a shortlist"
                text="Tap a heart on any session to save it here."
              >
                <Btn primary onClick={() => go("Discover")}>
                  Explore sessions
                </Btn>
              </Empty>
            )}
          </>
        )}
        {tab === "My plans" && (
          <>
            <Title
              name="My plans"
              text="Your requests and confirmed appointments in UK time."
            >
              <Btn onClick={() => A(!archive)}>
                {archive ? "Upcoming" : "Past & cancelled"}
              </Btn>
            </Title>
            <div className="stack">
              {sub.map((b) => {
                const s = slotBy(b.slot);
                return (
                  <List
                    key={b.id}
                    title={s.title}
                    sub={displayDay(s.day) + " · " + s.time + " · " + s.place}
                  >
                    <Label>
                      {b.status}
                      {b.position ? " · Queue " + b.position : ""}
                    </Label>
                    <Btn onClick={() => choice(s)}>Details</Btn>
                  </List>
                );
              })}
            </div>
            {!sub.length && (
              <Empty
                title={archive ? "No previous plans" : "Let’s plan something"}
                text="Request a session and track the venue’s response here."
              >
                <Btn primary onClick={() => go("Discover")}>
                  Discover
                </Btn>
              </Empty>
            )}
          </>
        )}
        {tab === "Routines" && (
          <>
            <Title
              name="Your routines"
              text="We’ll look for new sessions within an hour of your preferred time."
            >
              <Btn primary onClick={() => open("Routine")}>
                <Plus size={17} />
                Add routine
              </Btn>
            </Title>
            {!routines.length && (
              <Empty
                title="One less thing to check"
                text="Choose your activity, regular days and start time. We’ll do the looking."
              />
            )}
            <div className="stack">
              {routines.map((r) => (
                <section className="box stack" key={r.id}>
                  <div className="row">
                    <div>
                      <h2>
                        {r.kind} · {r.city}
                      </h2>
                      <p>
                        {r.days.split(",").join(", ")} · {r.time}
                      </p>
                    </div>
                    <Label>{r.enabled ? "Watching" : "Paused"}</Label>
                  </div>
                  <div className="line">
                    <Btn onClick={() => open("Routine", r)}>Edit</Btn>
                    <Btn onClick={() => act("toggle", { id: r.id })}>
                      {r.enabled ? "Pause" : "Resume"}
                    </Btn>
                    <Btn onClick={() => open("Remove routine", r)}>Remove</Btn>
                  </div>
                  {r.enabled === 1 &&
                    (ranked.some((s) => matches(r, s)) ? (
                      cards(ranked.filter((s) => matches(r, s)).slice(0, 4))
                    ) : (
                      <p>No current matches. We’ll keep an eye out.</p>
                    ))}
                </section>
              ))}
            </div>
          </>
        )}
        {tab === "Alerts" && (
          <>
            <Title name="Alerts" text="Changes to your week, in one place.">
              <Btn onClick={() => act("read", { id: "all" })}>
                Mark all read
              </Btn>
              <Btn onClick={() => go("Settings")}>Preferences</Btn>
            </Title>
            <div className="stack alerts">
              {messages.map((n) => (
                <List
                  key={n.id}
                  title={(n.seen ? "" : "● ") + n.subject}
                  sub={n.body + " · " + stamp(n.created)}
                >
                  <Btn
                    onClick={() => {
                      act("read", { id: n.id }, "", true);
                      open("Message", n);
                    }}
                  >
                    Open
                  </Btn>
                </List>
              ))}
            </div>
          </>
        )}
        {tab === "Partner studio" && (
          <>
            <Title
              name="Partner studio"
              text="Manage your venues, publish availability and respond to requests."
            >
              <Btn onClick={() => go("Business support")}>Business support</Btn>
              <Btn onClick={() => open("Apply")}>
                <Plus size={17} />
                Add venue
              </Btn>
              {venues.some((v) => v.status === "Active") && (
                <Btn
                  primary
                  onClick={() =>
                    open(
                      "Session",
                      defSession(venues.find((v) => v.status === "Active").id),
                    )
                  }
                >
                  <Plus size={17} />
                  New session
                </Btn>
              )}
            </Title>
            <div className="tabs">
              {["Sessions", "Requests", "Venues"].map((p, i) => (
                <Btn key={p} primary={partners === p} onClick={() => H(p)}>
                  {p} ·{" "}
                  {
                    [
                      planned.length,
                      requests.filter((r) => r.status === "Requested").length,
                      venues.length,
                    ][i]
                  }
                </Btn>
              ))}
            </div>
            <div className="stack">
              {partners === "Sessions" && (
                <>
                  {!planned.length && (
                    <Empty
                      title="No upcoming sessions"
                      text="Register a venue first. Once approved you can publish a session."
                    />
                  )}
                  {planned.map((s) => (
                    <List
                      key={s.id}
                      title={s.title + " · " + s.place}
                      sub={[
                        displayDay(s.day),
                        s.time,
                        s.remaining + " of " + s.capacity + " available",
                        price(s.price),
                        s.demo ? "Sample" : "Pilot",
                      ].join(" · ")}
                    >
                      <Btn onClick={() => open("Session", s)}>Edit</Btn>
                      <Btn onClick={() => open("Cancel session", s)}>
                        Cancel
                      </Btn>
                    </List>
                  ))}
                  {admin && (
                    <div>
                      <Btn
                        onClick={() =>
                          act(
                            "examples",
                            {},
                            "Added this week’s example sessions",
                          )
                        }
                      >
                        Add this week’s samples
                      </Btn>
                    </div>
                  )}
                </>
              )}
              {partners === "Venues" &&
                venues.map((v) => (
                  <List
                    key={v.id}
                    title={v.name}
                    sub={
                      v.address +
                      ", " +
                      v.city +
                      " · Updated " +
                      stamp(v.updated)
                    }
                  >
                    {d.ratings[v.id] && (
                      <Label>
                        {d.ratings[v.id].value.toFixed(1)} / 5 ·{" "}
                        {d.ratings[v.id].n} ratings
                      </Label>
                    )}
                    <Label>
                      {v.demo ? "Sample · " : ""}
                      {v.status}
                    </Label>
                    {v.status === "Active" && (
                      <>
                        <Btn onClick={() => open("Booking rules", v)}>
                          Rules & rota
                        </Btn>
                        <Btn onClick={() => open("Local guide", v)}>
                          Local guide
                        </Btn>
                      </>
                    )}
                    {ops && (
                      <Btn onClick={() => go("Team")}>Review in Team</Btn>
                    )}
                  </List>
                ))}
              {partners === "Requests" &&
                (!requests.length ? (
                  <Empty
                    title="No requests yet"
                    text="Incoming requests from customers appear here."
                  />
                ) : (
                  requests.map((b) => {
                    const s = slotBy(b.slot);
                    return (
                      <List
                        key={b.id}
                        title={b.name + " · " + s.title}
                        sub={
                          s.place + " · " + displayDay(s.day) + " at " + s.time
                        }
                      >
                        <Label>
                          {b.status}
                          {b.position ? " · Queue " + b.position : ""}
                        </Label>
                        {b.status === "Requested" &&
                          future(s) &&
                          ["Confirmed", "Declined"].map((st) => (
                            <Btn
                              key={st}
                              primary={st === "Confirmed"}
                              onClick={() =>
                                act(
                                  "decision",
                                  { id: b.id, status: st },
                                  "Request updated",
                                )
                              }
                            >
                              {st === "Confirmed" ? "Confirm" : "Decline"}
                            </Btn>
                          ))}
                      </List>
                    );
                  })
                ))}
            </div>
          </>
        )}
        {tab === "Team" &&
          (team ? (
            <Team {...{ d, act, open, go, refresh }} />
          ) : (
            <Empty
              title="Team access required"
              text="Use the account registered by your administrator."
            />
          ))}

        {tab === "Settings" && (
          <>
            <Title name="Settings" text={me.email}>
              <Btn onClick={() => go("Help & privacy")}>Help & privacy</Btn>
              <Btn onClick={() => go("Membership")}>Membership</Btn>
            </Title>
            <div className="split">
              <div className="box">
                <Form
                  save="Save settings"
                  onSave={(f) =>
                    act(
                      "settings",
                      {
                        name: f.name,
                        prefs: {
                          city: f.city,
                          interests: kinds.filter((k) => f[k]),
                          mail: !!f.mail,
                          news: !!f.news,
                          alerts: !!f.alerts,
                        },
                      },
                      "Your settings are saved",
                    )
                  }
                >
                  <Field name="name" label="Display name" value={me.name} />
                  <Field
                    label="Home city"
                    name="city"
                    value={prefs.city}
                    items={cities}
                  />
                  <h3>My interests</h3>
                  {groups(d.extras).map((g) => (
                    <details key={g.name}>
                      <summary>{g.name}</summary>
                      <div className="line">
                        {g.items.map((k) => (
                          <Switch
                            key={k}
                            name={k}
                            label={k}
                            checked={prefs.interests.includes(k)}
                          />
                        ))}
                      </div>
                    </details>
                  ))}
                  <h3>Notifications</h3>
                  <Switch
                    label="New matches for my routines"
                    name="alerts"
                    checked={prefs.alerts}
                  />
                  <Switch
                    label={
                      d.mailLive
                        ? "Test email to the shared Dev inbox"
                        : "Email updates (preview queue only)"
                    }
                    name="mail"
                    checked={prefs.mail}
                  />
                  <Switch
                    label="Optional product news by email"
                    name="news"
                    checked={prefs.news}
                  />
                </Form>
              </div>
              <div className="stack">
                <section className="box stack">
                  <h2>Browser alerts</h2>
                  <p>
                    Get updates while the app is open on this device. Your
                    browser controls permission.
                  </p>
                  <div className="line">
                    <Btn
                      onClick={async () => {
                        try {
                          if (
                            !("Notification" in window) ||
                            !("serviceWorker" in navigator)
                          )
                            throw Error();
                          const yes =
                            (await Notification.requestPermission()) ===
                            "granted";
                          if (yes) {
                            localStorage.setItem("ps-web", "yes");
                            const reg = await navigator.serviceWorker.ready;
                            await reg.showNotification(
                              "SlotCraft alerts are on",
                              {
                                body: "We’ll let you know if your session changes.",
                              },
                            );
                            flash("Browser alerts enabled");
                          } else
                            flash(
                              "Allow notifications in your browser settings first.",
                            );
                        } catch {
                          flash(
                            "Web alerts unavailable here. Try an installed browser or home screen app.",
                          );
                        }
                      }}
                    >
                      Enable & test
                    </Btn>
                    <Btn
                      onClick={() => {
                        localStorage.removeItem("ps-web");
                        flash("Browser alerts turned off");
                      }}
                    >
                      Turn off
                    </Btn>
                  </div>
                </section>
                <section className="box stack">
                  <h2>Your data</h2>
                  <p>
                    Download your profile, alerts, preferences, routines,
                    requests and payment previews.
                  </p>
                  <div className="line">
                    <Btn
                      onClick={() =>
                        exportData("my-slotcraft", {
                          me,
                          routines,
                          saved,
                          requests: mine,
                          ratings: d.myRatings,
                          messages,
                          tickets: d.tickets.filter((t) => t.person === me.id),
                          receipts: d.ledger.filter((t) => t.person === me.id),
                        })
                      }
                    >
                      <Download size={17} />
                      Export
                    </Btn>
                    {policiesLink}
                  </div>
                </section>
                <section className="box stack">
                  <h2>On your phone</h2>
                  <p>
                    Open this site in Safari and select Share, then Add to Home
                    Screen. On Android, use Install app or Add to Home screen in
                    Chrome. An internet connection is required.
                  </p>
                </section>
              </div>
            </div>
          </>
        )}
        {tab === "Help & privacy" && (
          <Support
            key="customer"
            mode="Customer"
            {...{ d, act, go, refresh }}
          />
        )}
        {tab === "Business support" && (
          <Support
            key="business"
            mode="Business"
            {...{ d, act, go, refresh }}
          />
        )}
        {tab === "Membership" && (
          <>
            <Title
              name="Membership"
              text="Preview annual plans. The pilot is free, all features are unlocked and no money will be taken."
            />
            <section className="banner row billingbar">
              <div>
                <h3>Stripe · {d.stripe ? "Sandbox" : "Preview only"}</h3>
                <p>
                  {d.stripe
                    ? "Use test details only. Wallet options depend on device and account settings."
                    : "Credit and debit cards, Apple Pay and Google Pay are planned through Stripe Checkout. This pilot uses simulations."}
                </p>
                {d.billing && (
                  <strong>
                    {d.billing.plan} · {d.billing.state}
                  </strong>
                )}
              </div>
              {d.stripe && d.billing && (
                <div className="line">
                  {["Starting", "Pending", "Active"].includes(
                    d.billing.state,
                  ) && (
                    <Btn
                      onClick={() =>
                        act("stripeSync", {}, "Test status checked")
                      }
                    >
                      Check status
                    </Btn>
                  )}
                  {d.billing.state === "Pending" && (
                    <Btn
                      onClick={() =>
                        act("stripeExpire", {}, "Test checkout expired")
                      }
                    >
                      Expire checkout
                    </Btn>
                  )}
                  {d.billing.state === "Active" && (
                    <Btn primary onClick={() => act("stripePortal")}>
                      Manage in Stripe
                    </Btn>
                  )}
                </div>
              )}
            </section>{" "}
            <div className="cards">
              {Object.entries(plans).map(([p, n], i) => (
                <section className="box stack" key={p}>
                  <h3>{p}</h3>
                  <h2>
                    £{n} <small>/ year</small>
                  </h2>
                  <p>
                    {
                      [
                        "Two routines",
                        "15 routines",
                        "50 routines",
                        "Up to 6 people",
                      ][i]
                    }
                  </p>
                  <Btn
                    primary={p !== me.plan}
                    disabled={
                      d.stripe
                        ? !n ||
                          ["Active", "Starting", "Refund pending"].includes(
                            d.billing?.state,
                          ) ||
                          (d.billing?.state === "Pending" &&
                            p !== d.billing.plan)
                        : p === me.plan
                    }
                    onClick={() => open("Change plan", { plan: p })}
                  >
                    {d.stripe && n
                      ? d.billing?.state === "Pending" && p === d.billing.plan
                        ? "Resume test"
                        : "Stripe test"
                      : me.plan === p
                        ? "Current plan"
                        : n
                          ? "Preview plan"
                          : "End paid plan"}
                  </Btn>
                </section>
              ))}
            </div>
            <Title name="Test receipts" />
            <div className="stack">
              {d.ledger
                .filter((l) => l.person === me.id)
                .map((r) => (
                  <List
                    key={r.id}
                    title={r.label + " · " + money(r.amount)}
                    sub={
                      r.day +
                      " · " +
                      r.state +
                      (r.category === "Stripe test"
                        ? " · Stripe test"
                        : " · Simulation")
                    }
                  >
                    <Btn
                      onClick={() =>
                        open("Email", {
                          kind: "Receipt",
                          detail:
                            r.label +
                            " · " +
                            money(r.amount) +
                            " · " +
                            r.state +
                            " · " +
                            r.id,
                        })
                      }
                    >
                      View
                    </Btn>
                  </List>
                ))}
            </div>
          </>
        )}
        {tab === "Policies" && (
          <>
            <Title
              name="Policies"
              text="UK pilot documents for review. Updated 29 December 2026."
            >
              <Btn onClick={() => go("Help & privacy")}>Help & privacy</Btn>
            </Title>
            <Legal admin={admin} />
          </>
        )}
      </main>
      <footer className="wrap">
        <span>
          Dev · Sample listings and test bookings ·{" "}
          <a href="/docs/">Handbook</a>
        </span>
        <div className="line">
          {[
            "Help & privacy",
            "Business support",
            "Partner studio",
            ...(team ? ["Team"] : []),
            "Settings",
            "Policies",
          ].map((t) => (
            <button key={t} className="bare" onClick={() => go(t)}>
              {t}
            </button>
          ))}
        </div>
      </footer>
      {type && (
        <Dialog
          title={
            {
              Details: slot.title,
              Routine: row.id ? "Edit routine" : "New routine",
              Session: row.id ? "Edit session" : "New session",
              Account: "Your account",
              Location: "Choose your city",
              Apply: "Register a venue",
              Email: "Email preview",
              Message: row.subject,
            }[type] || type
          }
          error={error}
          busy={busy}
          close={() => open(null)}
        >
          {type === "All categories" && (
            <Directory
              extras={d.extras}
              pool={available}
              {...{ select, open, city }}
            />
          )}
          {type === "Ask SlotCraft" && (
            <SlotFinder
              slots={available}
              blocked={mine
                .filter((b) => ["Requested", "Confirmed"].includes(b.status))
                .map((b) => slotBy(b.slot))
                .filter(Boolean)}
              choice={choice}
            />
          )}
          {type === "Booking rules" && <Rules venue={row} d={d} act={act} />}
          {type === "Rate your visit" && (
            <div className="line">
              {[1, 2, 3, 4, 5].map((score) => (
                <Btn
                  key={score}
                  onClick={() =>
                    act("rating", { id: row.id, score }, "Rating saved")
                  }
                >
                  {score} ★
                </Btn>
              ))}
            </div>
          )}
          {type === "Change time" && (
            <>
              <p>
                Move {slot.title} at {slot.place} from {displayDay(slot.day)} at{" "}
                {slot.time}. Choose an alternative at the same price and
                duration to confirm the change.
              </p>
              {available
                .filter(
                  (t) =>
                    t.id !== slot.id &&
                    t.venue === slot.venue &&
                    t.price === slot.price &&
                    t.duration === slot.duration &&
                    t.kind === slot.kind,
                )
                .map((t) => (
                  <Btn
                    key={t.id}
                    onClick={() =>
                      act(
                        "move",
                        {
                          id: record?.id,
                          target: t.id,
                          version: t.updated,
                          sourceVersion: slot.updated,
                        },
                        "Time changed",
                      )
                    }
                  >
                    Move to {displayDay(t.day)} · {t.time}
                  </Btn>
                ))}
              {!available.some(
                (t) =>
                  t.id !== slot.id &&
                  t.venue === slot.venue &&
                  t.price === slot.price &&
                  t.duration === slot.duration &&
                  t.kind === slot.kind,
              ) && (
                <p>
                  No matching times available. Your existing place is unchanged.
                </p>
              )}
            </>
          )}
          {type === "Account" && (
            <>
              <div className="line">
                <div className="avatar">{me.name[0].toUpperCase()}</div>
                <div>
                  <h3>{me.name}</h3>
                  <p>
                    {me.role} · {me.plan} plan
                  </p>
                </div>
              </div>
              <button
                className="menuitem"
                onClick={() => {
                  open(null);
                  window.dispatchEvent(new Event("intro"));
                }}
              >
                <Sparkles />
                Replay intro
              </button>
              {accountLinks.map(([t, I]) => (
                <button className="menuitem" key={t} onClick={() => go(t)}>
                  <I />
                  {t}
                  <ChevronRight />
                </button>
              ))}
              <a className="menuitem" href={d.logout} target="_top">
                <LogOut />
                Sign out
              </a>
            </>
          )}
          {type === "Location" && (
            <>
              {cities.map((c) => (
                <button
                  className="menuitem"
                  key={c}
                  onClick={() => {
                    C(c);
                    reset();
                    go("Discover");
                  }}
                >
                  <MapPin />
                  {c}
                  {c === city && <Check />}
                </button>
              ))}
              <p>More cities appear as partners publish sessions.</p>
            </>
          )}
          {type === "Filters" && (
            <Form
              save="Show sessions"
              onSave={(f) => {
                F(f);
                V(8);
                open(null);
              }}
            >
              <Field
                name="kind"
                label="Activity"
                items={["All activities", ...kinds]}
                value={filter.kind}
              />
              <Field
                label="Start time"
                name="when"
                items={["Any time", "Morning", "Afternoon", "Evening"]}
                value={filter.when}
              />
              <Field
                name="date"
                label="Date (optional)"
                required={false}
                type="date"
                min={nowDay()}
                value={filter.date}
              />
              <Field
                name="limit"
                label="Maximum price in £ (optional)"
                required={false}
                type="number"
                min="0"
                step=".01"
                value={filter.limit}
              />
              <Btn
                onClick={() => {
                  reset();
                  open(null);
                }}
              >
                Clear filters
              </Btn>
            </Form>
          )}
          {type === "Routine" && (
            <Form
              save="Save routine"
              onSave={(f) =>
                act(
                  "routine",
                  { ...f, days: picked, id: row.id },
                  "Your routine is set",
                )
              }
            >
              <Field
                name="kind"
                label="Activity"
                items={[...kinds].sort()}
                value={row.kind}
              />
              <Field
                name="city"
                label="City"
                items={cities}
                value={row.city || city}
              />
              <h3>Which days?</h3>
              <div className="line days">
                {listDays.map((a) => (
                  <Btn
                    aria-pressed={picked.includes(a)}
                    primary={picked.includes(a)}
                    key={a}
                    onClick={() => toggle(a)}
                  >
                    {a}
                  </Btn>
                ))}
              </div>
              <Field
                name="time"
                label="Preferred start time"
                value={row.time || "08:00"}
                type="time"
              />
              <p>
                {picked.length
                  ? "We’ll watch for sessions within an hour of this time."
                  : "Select at least one day."}
              </p>
            </Form>
          )}
          {type === "Local guide" && (
            <GuideEditor key={row.id} venue={row} {...{ act, d }} />
          )}
          {type === "Details" && (
            <>
              <img
                className="detailimg"
                src={"/scene" + photo(slot.kind) + ".webp"}
                alt=""
              />
              <div className="row">
                <h3>{slot.place}</h3>
                <b>{price(slot.price)}</b>
              </div>
              <p>
                {slot.address}, {slot.city}
              </p>
              {slot.status === "Open" && future(slot) && slot.remaining > 0 && (
                <p>
                  {routines.some((r) => matches(r, slot))
                    ? "A match for your usual " +
                      weekday(slot.day) +
                      " routine."
                    : prefs.interests.includes(slot.kind)
                      ? "You chose " +
                        slot.kind.toLowerCase() +
                        " as an interest."
                      : null}
                </p>
              )}
              <div className="line">
                <Label>
                  {displayDay(slot.day)} · {slot.time}
                </Label>
                <Label>{slot.duration} min</Label>
                <Label>{slot.remaining} places left</Label>
              </div>
              <p>
                {slot.demo ? "Fictional venue for testing. " : ""}Pilot only. No
                admission or payment. Last updated {stamp(slot.updated)}.
              </p>
              <BookingExtras {...{ d, record, slot, act, open }} />
              {external.map((x) => (
                <Label key={x.source}>
                  {x.source} · {x.score.toFixed(1)} / 5 · {x.count} reviews
                </Label>
              ))}
              {record && record.status !== "Cancelled" && (
                <Label>{record.status}</Label>
              )}
              <div className="line">
                {record &&
                ["Confirmed", "Requested"].includes(record.status) &&
                future(slot) ? (
                  <>
                    <Btn primary onClick={() => open("Change time", slot)}>
                      Change time
                    </Btn>
                    <Btn onClick={() => open("Cancel request", record)}>
                      Cancel request
                    </Btn>
                  </>
                ) : slot.updated !== row.updated ? (
                  <Btn onClick={() => choice(slot)}>
                    Details changed · Review latest
                  </Btn>
                ) : future(slot) &&
                  slot.remaining > 0 &&
                  slot.status === "Open" &&
                  slot.venueStatus === "Active" &&
                  record?.status !== "Declined" ? (
                  <Btn
                    primary
                    onClick={() =>
                      act(
                        "request",
                        { id: slot.id, version: slot.updated },
                        d.rules[slot.venue]?.instant
                          ? "Booking confirmed"
                          : "Request sent to Partner studio",
                      )
                    }
                  >
                    {d.rules[slot.venue]?.instant
                      ? "Book now"
                      : "Request a place"}
                  </Btn>
                ) : (
                  <Label>Unavailable</Label>
                )}
                <Btn onClick={() => save(slot)}>
                  {saved.includes(slot.id) ? "Unsave" : "Save"}
                </Btn>
                <Btn
                  onClick={() =>
                    open("Routine", {
                      kind: slot.kind,
                      city: slot.city,
                      time: slot.time,
                      days: weekday(slot.day),
                    })
                  }
                >
                  Set routine
                </Btn>
              </div>
              <Nearby key={slot.id} {...{ d, slot, available, choice }} />
              {!!next.length && (
                <>
                  <h3>Other times to try</h3>
                  {next.map((n) => (
                    <button
                      key={n.id}
                      className="menuitem"
                      onClick={() => choice(n)}
                    >
                      {n.title} · {displayDay(n.day)} · {n.time}
                      <ChevronRight />
                    </button>
                  ))}
                </>
              )}
            </>
          )}
          {type === "Remove routine" && (
            <>
              <p>
                Stop watching {row.kind} on {row.days} at {row.time}?
              </p>
              <Btn
                primary
                onClick={() => act("remove", { id: row.id }, "Routine removed")}
              >
                Remove routine
              </Btn>
            </>
          )}
          {type === "Cancel request" && (
            <>
              <p>This will release your place to someone else.</p>
              <Btn
                primary
                onClick={() =>
                  act(
                    "decision",
                    { id: row.id, status: "Cancelled" },
                    "Place released",
                  )
                }
              >
                Release my place
              </Btn>
            </>
          )}
          {type === "Cancel session" && (
            <>
              <p>
                Cancel {row.title} for everyone and notify customers with
                requests or saved places?
              </p>
              <Btn
                primary
                onClick={() =>
                  act("cancelSlot", { id: row.id }, "Session cancelled")
                }
              >
                Cancel and notify
              </Btn>
            </>
          )}
          {type === "Apply" && (
            <Form
              save="Submit for approval"
              onSave={async (f) => {
                if (await act("apply", f, "Application submitted")) H("Venues");
              }}
            >
              <Field label="Business name" name="name" />
              <Field label="City" name="city" value={city} />
              <Field label="Venue address" name="address" maxLength={180} />
              <Switch
                name="agree"
                label="I can represent this venue and accept the partner terms."
                required
              />
              <details>
                <summary>Read partner terms</summary>
                <Policy p={policies[4]} />
              </details>
            </Form>
          )}
          {type === "Session" && (
            <Form
              save={row.id ? "Update & notify" : "Publish session"}
              onSave={async (f) => {
                if (
                  await act(
                    "slot",
                    {
                      ...f,
                      id: row.id,
                      version: row.updated,
                      capacity: +f.capacity,
                      duration: +f.duration,
                      price: +f.price,
                    },
                    "Session saved",
                  )
                )
                  H("Sessions");
              }}
            >
              <label>
                Venue
                <select name="venue" defaultValue={row.venue}>
                  {venues
                    .filter(
                      (v) =>
                        v.status === "Active" &&
                        (!row.id || v.id === row.venue),
                    )
                    .map((v) => (
                      <option value={v.id} key={v.id}>
                        {v.name}
                      </option>
                    ))}
                </select>
              </label>
              <Field label="Title" name="title" value={row.title} />
              <Field
                label="Activity"
                name="kind"
                items={[...kinds].sort()}
                value={row.kind}
              />
              <div className="pair">
                <Field
                  label="UK date"
                  name="day"
                  type="date"
                  min={nowDay()}
                  value={row.day}
                />
                <Field
                  label="Start"
                  type="time"
                  name="time"
                  min="03:00"
                  value={row.time}
                />
                <Field
                  label="Minutes"
                  type="number"
                  min="5"
                  max="480"
                  name="duration"
                  value={row.duration}
                />
                <Field
                  label="Capacity"
                  type="number"
                  min="1"
                  max="500"
                  name="capacity"
                  value={row.capacity}
                />
              </div>
              <Field
                label="Price (£)"
                type="number"
                min="0"
                step=".01"
                name="price"
                value={row.price / 100}
              />
            </Form>
          )}
          {type === "Change plan" && d.stripe && (
            <>
              <p>
                {row.plan} · £{plans[row.plan]} per year. This opens Stripe’s
                test environment for an annual plan. Use test payment details
                only.
              </p>
              <Btn
                primary
                onClick={() => act("stripeCheckout", { plan: row.plan })}
              >
                Continue to Stripe test
              </Btn>
            </>
          )}
          {type === "Change plan" && !d.stripe && (
            <>
              <p>
                {row.plan} · £{plans[row.plan]} per year. No payment or
                automatic renewal. Changes take effect immediately in this test
                account.
              </p>
              <Btn
                primary
                onClick={() =>
                  act(
                    "subscribe",
                    { plan: row.plan, demo: true },
                    "Test membership updated",
                  )
                }
              >
                Confirm simulation
              </Btn>
            </>
          )}
          {type === "Message" && (
            <>
              <p>{row.body}</p>
              <p>
                {stamp(row.created)} ·{" "}
                {row.delivery === "Preview"
                  ? "Email preview queued"
                  : row.delivery === "In-app"
                    ? "In app"
                    : row.delivery}
              </p>
              {[
                "Support",
                "Reply",
                "Resolution",
                "Closed",
                "Followup",
              ].includes(row.kind) && (
                <Btn
                  primary
                  onClick={() =>
                    go(
                      d.tickets.some(
                        (t) =>
                          t.channel === "Business" &&
                          row.body.includes(
                            "PS-" + t.id.slice(0, 8).toUpperCase(),
                          ),
                      )
                        ? "Business support"
                        : "Help & privacy",
                    )
                  }
                >
                  Open support
                </Btn>
              )}
              {row.kind === "NewCase" && admin && (
                <Btn primary onClick={() => go("Team")}>
                  Team workspace
                </Btn>
              )}
              {slotBy(row.slot) && (
                <Btn primary onClick={() => choice(slotBy(row.slot))}>
                  Review session & alternatives
                </Btn>
              )}
              <Btn
                onClick={() =>
                  open("Email", {
                    kind: row.kind,
                    detail: row.body.slice(templates[row.kind][1].length),
                  })
                }
              >
                Preview email
              </Btn>
            </>
          )}
          {type === "Email" && (
            <iframe
              title="Email preview"
              sandbox=""
              srcDoc={emailHTML(row.kind, row.detail, me.name.split(" ")[0])}
            />
          )}
        </Dialog>
      )}
      {toast && (
        <div role="status" className="toast">
          {toast}
        </div>
      )}
      {notice && (
        <button
          className="toast"
          onClick={() => {
            N(null);
            go("Alerts");
          }}
        >
          {notice.subject} · View alerts
        </button>
      )}
    </>
  );
}
function Policy({ p }) {
  return (
    <div className="stack">
      <small>Author · {p.author}</small>
      {p.sections.map((s) => (
        <section key={s.title}>
          <h3>{s.title}</h3>
          <p>{s.body}</p>
        </section>
      ))}
      <div className="stack">
        {p.sources.map((s) => (
          <a key={s.url} href={s.url} target="_blank" rel="noreferrer">
            {s.title}
          </a>
        ))}
      </div>
    </div>
  );
}
function Legal({ admin }) {
  return (
    <div className="stack">
      {policies.slice(0, admin ? 8 : 7).map((p) => (
        <details className="box" key={p.title}>
          <summary>{p.title}</summary>
          <Policy p={p} />
        </details>
      ))}
    </div>
  );
}
