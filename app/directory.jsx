import { useState } from "react";
import {
  LayoutGrid,
  Waves,
  Leaf,
  Coffee,
  Utensils,
  Scissors,
  Ticket,
  ParkingCircle,
  Volleyball,
  Dumbbell,
  Sparkles,
  RotateCw,
} from "lucide-react";
import { sectors, keywords, clean, photo } from "./catalogue.mjs";
import { suggest, calendar, localDate } from "./scheduling.mjs";
import { Btn, Field, Form, Switch, Label } from "./ui";
import { money, displayDay } from "./model.mjs";
export const icons = [
  Waves,
  Leaf,
  Volleyball,
  Dumbbell,
  Coffee,
  Utensils,
  Scissors,
  Ticket,
  ParkingCircle,
];
export function Shortcuts({ select, open, current }) {
  return (
    <div className="shortcuts" role="group" aria-label="Filter by activity">
      <Btn primary={!current} onClick={() => open("All categories")}>
        <LayoutGrid />
        All categories
      </Btn>
      {[
        "Swimming",
        "Yoga",
        "Café",
        "Dining",
        "Salon",
        "Events",
        "Parking",
        "Tennis",
      ].map((k) => {
        const Icon = icons[photo(k)];
        return (
          <Btn
            key={k}
            primary={current === k}
            aria-pressed={current === k}
            onClick={() => select(current === k ? "" : k)}
          >
            <Icon />
            {k}
          </Btn>
        );
      })}
    </div>
  );
}
export const groups = (extras) =>
  extras.length
    ? [
        ...sectors,
        {
          name: "More local services",
          image: 14,
          unit: "Place",
          items: extras,
        },
      ]
    : sectors;
export function Directory({ extras, pool, select, open, city }) {
  const [q, set] = useState(""),
    [available, only] = useState(false);
  const totals = Object.create(null);
  for (const s of pool) totals[s.kind] = (totals[s.kind] || 0) + 1;
  const lists = groups(extras)
    .map((g) => ({
      ...g,
      items: g.items.filter(
        (k) =>
          (!available || totals[k]) &&
          clean(q)
            .split(" ")
            .every((w) => keywords(k).includes(w)),
      ),
    }))
    .filter((g) => g.items.length);
  return (
    <>
      <input
        autoFocus
        type="search"
        aria-label="Find a service"
        placeholder="Try MOT, dog grooming or coffee"
        value={q}
        onChange={(e) => set(e.target.value)}
      />
      <div className="row">
        <span>
          {lists.reduce((n, g) => n + g.items.length, 0)} services · {city}
        </span>
        <Btn
          primary={available}
          aria-pressed={available}
          onClick={() => only(!available)}
        >
          Available only
        </Btn>
      </div>
      <p>
        Pick a service to see times. Set a routine for services with no slots
        yet. Listings include pilot examples.
      </p>
      <Btn onClick={() => select("")}>Show all slots</Btn>
      {lists.map((g) => (
        <section className="group" key={g.name}>
          <h3>{g.name}</h3>
          <div className="line">
            {g.items.map((k) => (
              <Btn
                key={k}
                onClick={() =>
                  totals[k] ? select(k) : open("Routine", { kind: k, city })
                }
              >
                {!totals[k] && <RotateCw />}
                {k}
                {totals[k] ? " · " + totals[k] : ""}
              </Btn>
            ))}
          </div>
        </section>
      ))}
      {!lists.length && <p>Try another search or switch off Available only.</p>}
    </>
  );
}
export function SlotFinder({ slots, blocked, choice }) {
  const [q, set] = useState("");
  const matches = suggest(q, slots, blocked);
  return (
    <>
      <p>
        Search by activity, day, time or budget. Results reflect your saved
        activities and routines, and skip clashes with your plans.
      </p>
      <input
        autoFocus
        placeholder="Weekend swimming under £10"
        aria-label="Plan a slot"
        value={q}
        onChange={(e) => set(e.target.value)}
      />
      <div className="line">
        {["Weekend under £15", "Morning swim", "Friday evening", "Free"].map(
          (t) => (
            <Btn key={t} onClick={() => set(t)}>
              {t}
            </Btn>
          ),
        )}
      </div>
      <h3>
        {!matches.length
          ? "No fit this time. Try a different day."
          : q
            ? "These could work for you"
            : "A little time for yourself?"}
      </h3>
      {matches.slice(0, 8).map((s) => (
        <button key={s.id} className="menuitem" onClick={() => choice(s)}>
          <Sparkles />
          <span>
            {s.title}
            <br />
            <small>
              {displayDay(s.day)} · {s.time} · {money(s.price)}
            </small>
          </span>
        </button>
      ))}
      <small>
        Uses local search and preference ranking. You approve every booking.
      </small>
    </>
  );
}
export function Rules({ d, venue, act }) {
  const r = d.rules[venue.id] || {};
  return (
    <Form
      save="Save venue rules"
      onSave={(f) =>
        act(
          "rules",
          {
            venue: venue.id,
            instant: !!f.instant,
            cutoff: +f.cutoff,
            rota: f.rota,
            version: r.updated || 0,
          },
          "Rules saved",
        )
      }
    >
      <h3>{venue.name}</h3>
      <Switch
        name="instant"
        checked={!!r.instant}
        label="Confirm new bookings instantly"
      />
      <Field
        type="number"
        name="cutoff"
        label="Minimum notice to cancel or move a confirmed place (hours)"
        min={0}
        max={72}
        value={r.cutoff || 0}
      />
      <Field
        name="rota"
        label="Private staff rota notes"
        type="textarea"
        maxLength={750}
        value={r.rota || ""}
        required={false}
      />
      <p>Use shift names and times only. Avoid personal or health details.</p>
    </Form>
  );
}
export function BookingExtras({ d, record, slot, act, open }) {
  const r = d.rules[slot.venue],
    rating = d.ratings[slot.venue];
  return (
    <>
      <p>
        {r?.instant ? "Instant confirmation" : "Venue approval"} ·{" "}
        {r?.cutoff
          ? r.cutoff + " hours’ notice for confirmed changes"
          : "Cancel before the start"}
        {rating
          ? " · " +
            rating.value.toFixed(1) +
            " / 5 from " +
            rating.n +
            " SlotCraft ratings"
          : ""}
      </p>
      {record?.position && <Label>Queue position {record.position}</Label>}
      {record?.status === "Confirmed" && (
        <div className="line">
          <a
            download="SlotCraft.ics"
            href={
              "data:text/calendar;charset=utf-8," +
              encodeURIComponent(calendar(slot))
            }
          >
            Add to calendar
          </a>
          {+localDate(slot) + slot.duration * 60000 <= Date.now() && (
            <Btn onClick={() => open("Rate your visit", record)}>
              Rate your visit
            </Btn>
          )}
        </div>
      )}
    </>
  );
}
