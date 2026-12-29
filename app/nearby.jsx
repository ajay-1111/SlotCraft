import { useState } from "react";
import {
  Coffee,
  Utensils,
  ShoppingBag,
  Car,
  MapPinned,
  Trash2,
  Plus,
  ArrowUpRight,
} from "lucide-react";
import { pair } from "./nearby.mjs";
import { recommend, placeTypes, exampleGuide } from "./nearby.mjs";
import { Btn, Label, Field, Form } from "./ui";
import { stamp, money } from "./model.mjs";
export function Nearby({ d, slot, available, choice }) {
  const [radius, R] = useState(1),
    [filter, F] = useState("All");
  const guide =
    d.guides[slot.venue] || (slot.demo ? exampleGuide(slot.venue) : null);
  const list = guide ? recommend(guide, slot, radius, filter) : [];
  return (
    <section className="nearby stack">
      <div className="row">
        <h3>
          <MapPinned /> Around the venue
        </h3>
        {guide && (
          <div className="segments">
            {[1, 2].map((n) => (
              <button key={n} aria-pressed={radius === n} onClick={() => R(n)}>
                {n} mi
              </button>
            ))}
          </div>
        )}
      </div>
      {!guide ? (
        <p>
          This venue hasn’t shared a local guide yet. Ask the venue about
          parking before you travel.
        </p>
      ) : (
        <>
          <p>
            {guide.sample || slot.demo
              ? "Fictional examples · Don’t use for travel."
              : "Venue guide · Updated " + stamp(guide.updated)}{" "}
            Suggestions fit around your {slot.duration}-minute session where
            possible.
          </p>
          <div className="line chips">
            {[
              "All",
              "Café",
              "Restaurant",
              "Shop",
              "Entertainment",
              "Pub",
              "Parking",
            ].map((x) => (
              <Btn
                key={x}
                primary={filter === x}
                aria-pressed={filter === x}
                onClick={() => F(x)}
              >
                {x}
              </Btn>
            ))}
          </div>
          {!list.length && (
            <p>No listings in this range. Try another category or radius.</p>
          )}
          {list
            .filter((p) => p.name !== slot.place)
            .map((p, i) => {
              const other = pair(p, slot, available);
              const Icon = p.parking
                ? Car
                : p.kind === "Shop"
                  ? ShoppingBag
                  : p.kind === "Café"
                    ? Coffee
                    : Utensils;
              return (
                <article className="poi" key={p.name + i}>
                  <div className="spot">
                    <Icon />
                  </div>
                  <div>
                    <strong>{p.name}</strong>
                    <p>
                      {p.kind} ·{" "}
                      {p.distance < 0.01
                        ? "On site"
                        : p.distance.toFixed(2) + " mi"}
                    </p>
                    <p>{p.note}</p>
                    {p.estimate !== null && (
                      <p>
                        Estimated {money(p.estimate)} including both walks and 5
                        min spare, billed by started hour.
                      </p>
                    )}
                    {other && (
                      <Btn onClick={() => choice(other)}>
                        View {other.time} · {money(other.price)}
                      </Btn>
                    )}
                    {!p.parking && (
                      <small>
                        {p.open === false
                          ? "Outside listed hours"
                          : p.fits
                            ? "May fit your break"
                            : "Allow extra time"}{" "}
                        · ~{p.walk} min walk each way
                      </small>
                    )}
                    {!guide.sample && !slot.demo && (
                      <div className="line">
                        <a
                          target="_blank"
                          rel="noreferrer"
                          href={
                            "https://www.google.com/maps/search/?api=1&query=" +
                            encodeURIComponent(p.lat + "," + p.lng)
                          }
                        >
                          Google Maps
                        </a>
                        <a
                          href={
                            "https://maps.apple.com/?daddr=" +
                            p.lat +
                            "," +
                            p.lng
                          }
                          rel="noreferrer"
                          target="_blank"
                        >
                          Apple Maps
                        </a>
                        <a
                          href={
                            "https://waze.com/ul?ll=" +
                            p.lat +
                            "," +
                            p.lng +
                            "&navigate=yes"
                          }
                          rel="noreferrer"
                          target="_blank"
                        >
                          Waze
                        </a>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          <small>
            Distances are straight-line estimates. Check walking routes, opening
            hours, supervision rules, parking terms and prices before setting
            out. Stay on site when supervision is required.
          </small>
        </>
      )}
    </section>
  );
}
export function GuideEditor({ venue, d, act }) {
  const old =
    d.guides[venue.id] || (venue.demo ? exampleGuide(venue.id) : null);
  const [points, P] = useState(
    (old?.points || []).map((x, i) => ({ ...x, key: i })),
  );
  const [key, K] = useState(100);
  function fields(p, prefix = "") {
    return (
      <div className="twocol">
        {["lat", "lng"].map((n, i) => (
          <Field
            key={n}
            name={prefix + n}
            value={p?.[n]}
            label={i ? "Longitude" : "Latitude"}
            type="number"
            step="any"
            min={i ? -9 : 49}
            max={i ? 3 : 61}
          />
        ))}
      </div>
    );
  }
  return (
    <Form
      save="Save local guide"
      onSave={(f) =>
        act(
          "guide",
          {
            venue: venue.id,
            version: old?.updated || 0,
            lat: +f.lat,
            lng: +f.lng,
            points: points.map((p) => {
              const pre = p.key + "-";
              const get = (k) => f[pre + k];
              const kind = get("kind"),
                site = kind === "On-site parking";
              return {
                name: get("name"),
                kind,
                note: get("note"),
                hourly:
                  kind.includes("parking") && get("hourly")
                    ? +get("hourly")
                    : undefined,
                lat: site ? +f.lat : +get("lat"),
                lng: site ? +f.lng : +get("lng"),
                start: get("start") || "",
                end: get("end") || "",
              };
            }),
          },
          "Guide updated",
        )
      }
    >
      <h3>{venue.name}</h3>
      <p>
        Enter the venue’s UK coordinates. List verified public places within two
        miles, including parking fees and restrictions. Use no private
        addresses.
      </p>
      {fields(old)}
      {points.map((p) => (
        <section key={p.key} className="stack nearby">
          <div className="row">
            <h3>Local listing</h3>
            <Btn onClick={() => P(points.filter((x) => x.key !== p.key))}>
              <Trash2 />
              Remove
            </Btn>
          </div>
          <Field name={p.key + "-name"} value={p.name} label="Place name" />
          <Field
            name={p.key + "-kind"}
            items={placeTypes}
            value={p.kind}
            label="Category"
            onChange={(e) =>
              P(
                points.map((x) =>
                  x.key === p.key ? { ...x, kind: e.target.value } : x,
                ),
              )
            }
          />
          {p.kind?.includes("parking") && (
            <Field
              label="Rate per started hour (£, optional)"
              type="number"
              min={0}
              max={999}
              step="0.01"
              required={false}
              name={p.key + "-hourly"}
              value={p.hourly}
            />
          )}
          {p.kind !== "On-site parking" && fields(p, p.key + "-")}
          <Field
            label="Details, prices or restrictions"
            name={p.key + "-note"}
            value={p.note}
            maxLength={160}
          />
          <div className="twocol">
            <Field
              label="Opens (optional)"
              type="time"
              required={false}
              name={p.key + "-start"}
              value={p.start}
            />
            <Field
              label="Closes (optional)"
              type="time"
              required={false}
              name={p.key + "-end"}
              value={p.end}
            />
          </div>
        </section>
      ))}
      {points.length < 16 && (
        <Btn
          onClick={() => {
            P([...points, { key }]);
            K(key + 1);
          }}
        >
          <Plus />
          Add a place
        </Btn>
      )}
    </Form>
  );
}
