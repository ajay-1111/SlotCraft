import { useState, useEffect } from "react";
import {
  LifeBuoy,
  Plus,
  ChevronRight,
  MessagesSquare,
  Building2,
  CheckCircle2,
  RefreshCw,
} from "lucide-react";
import { Btn, Title, Field, Empty, Form, Label } from "./ui";
import { ticketRef, topics, states } from "./support.mjs";
import { stamp } from "./model.mjs";

export default function Support({ d, act, go, mode, refresh }) {
  const team = mode === "Team",
    biz = mode === "Business";
  const [sel, pick] = useState(""),
    [create, show] = useState(false),
    [filter, F] = useState("All"),
    [search, Q] = useState(""),
    [group, G] = useState("All"),
    [checked, C] = useState(Date.now()),
    [offline, O] = useState(false);
  const owned = d.venues.filter((v) => v.owner === d.me.id);
  const rows = d.tickets
    .filter((t) => team || (t.person === d.me.id && t.channel === mode))
    .sort((a, b) => (b.updated || b.created) - (a.updated || a.created));
  const active = rows.find((t) => t.id === sel);
  const results = rows.filter(
    (t) =>
      (filter === "All" || filter === t.status) &&
      (group === "All" || group === t.channel) &&
      [ticketRef(t), t.subject, t.kind, t.body, t.venueName, t.requester]
        .join(" ")
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  );
  const pending = rows.filter(
    (t) => !["Closed", "Resolved"].includes(t.status),
  ).length;
  useEffect(() => {
    let stop = false,
      waiting = false;
    async function sync() {
      if (waiting || document.hidden) return;
      waiting = true;
      try {
        const ok = await refresh(() => !stop);
        if (!stop && ok) {
          C(Date.now());
          O(false);
        }
      } catch {
        if (!stop) O(true);
      } finally {
        waiting = false;
      }
    }
    const interval = setInterval(sync, 5000);
    document.addEventListener("visibilitychange", sync);
    return () => {
      stop = true;
      clearInterval(interval);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);
  function choose(id) {
    pick(id);
    show(false);
  }
  async function update(t, reply, status) {
    return await act(
      team ? "reply" : "followup",
      { id: t.id, revision: t.revision, reply, status },
      "Conversation updated",
    );
  }
  return (
    <div className="stack support">
      <Title
        name={
          team ? "Support inbox" : biz ? "Business support" : "Customer support"
        }
        text={
          team
            ? "Respond to customers and partner businesses."
            : biz
              ? "Help with listings, availability and venue requests."
              : "Help with bookings, memberships and privacy."
        }
      >
        {!team && (
          <>
            <Btn
              onClick={() => go(biz ? "Help & privacy" : "Business support")}
            >
              {biz ? "Customer support" : "Business support"}
            </Btn>
            <Btn
              primary
              onClick={() => {
                pick("");
                show(true);
              }}
            >
              <Plus />
              New request
            </Btn>
          </>
        )}
      </Title>
      <div className="supportstrip row">
        <span>
          <MessagesSquare /> <strong>{pending}</strong> active   ·  {" "}
          {rows.length - pending} resolved or closed
        </span>
        <small role="status">
          <RefreshCw />{" "}
          {offline
            ? "Disconnected · retrying"
            : "Checks every 5 seconds · " +
              new Date(checked).toLocaleTimeString("en-GB")}
        </small>
      </div>
      <div className="desk">
        <section className="box stack caseList">
          <input
            type="search"
            placeholder="Search tickets or reference"
            value={search}
            aria-label="Search tickets"
            onChange={(e) => Q(e.target.value)}
          />
          <div className="line">
            <select
              aria-label="Filter ticket status"
              value={filter}
              onChange={(e) => F(e.target.value)}
            >
              {["All", ...states].map((x) => (
                <option value={x} key={x}>
                  {x === "All" ? "All statuses" : x}
                </option>
              ))}
            </select>
            {team && (
              <select
                value={group}
                aria-label="Filter support channel"
                onChange={(e) => G(e.target.value)}
              >
                <option value="All">All channels</option>
                <option>Customer</option>
                <option>Business</option>
              </select>
            )}
          </div>
          {!results.length && (
            <p>
              {rows.length
                ? "No matching requests."
                : "Your requests will appear here."}
            </p>
          )}
          {results.map((t) => (
            <button
              key={t.id}
              className={"caseRow " + (sel === t.id ? "selected" : "")}
              onClick={() => choose(t.id)}
            >
              <span>
                {ticketRef(t)} · {stamp(t.updated || t.created)}
              </span>
              <strong>{t.subject || t.kind}</strong>
              <span>
                {team ? t.channel + " · " : ""}
                {t.status} <ChevronRight />
              </span>
            </button>
          ))}
        </section>
        {create && !team ? (
          <section className="box stack">
            <h2>How can we help?</h2>
            {biz && !owned.length ? (
              <>
                <p>
                  Register a venue first. For help joining, use Customer
                  support.
                </p>
                <Btn primary onClick={() => go("Partner studio")}>
                  Partner studio
                </Btn>
              </>
            ) : (
              <Form
                save="Submit request"
                onSave={async (f) => {
                  if (
                    await act(
                      "ticket",
                      { ...f, channel: mode },
                      "Request received",
                    )
                  ) {
                    show(false);
                    F("All");
                    Q("");
                    return true;
                  }
                }}
              >
                {biz && (
                  <label>
                    Venue
                    <select name="venue" required>
                      {owned.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.name}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <Field label="Topic" items={topics} name="kind" />
                <Field label="Subject" name="subject" minLength={3} />
                <Field
                  label="What happened?"
                  name="body"
                  type="textarea"
                  minLength={4}
                  maxLength={1400}
                />
                <p>
                  Leave out card details, passwords, information about children
                  and sensitive documents.
                </p>
              </Form>
            )}
            <Btn onClick={() => show(false)}>Cancel</Btn>
          </section>
        ) : active ? (
          <section key={active.id} className="box stack">
            <div className="row">
              <span>
                {ticketRef(active)} · {active.kind}
              </span>
              <Label>{active.status}</Label>
            </div>
            <h2>{active.subject || active.kind}</h2>
            <p>
              {team ? active.requester + " · " : ""}
              {active.venueName || active.channel}
            </p>
            <div className="thread" aria-live="polite">
              {[
                {
                  by: "Requester",
                  time: active.created,
                  body: active.body,
                  status: "Open",
                },
                ...(active.history !== "[]"
                  ? JSON.parse(active.history)
                  : active.reply
                    ? [{ by: "Team", body: active.reply, status: "Reply" }]
                    : []),
              ].map((m, i) => (
                <section className={m.by === "Team" ? "answer" : ""} key={i}>
                  <strong>
                    {m.by === "Team"
                      ? "SlotCraft support"
                      : team
                        ? active.requester
                        : "You"}
                  </strong>
                  <p>{m.body}</p>
                  <small>
                    {m.status}
                    {m.time ? " · " + stamp(m.time) : ""}
                  </small>
                </section>
              ))}
            </div>
            <Form
              clear
              save={
                team
                  ? "Post update"
                  : ["Closed", "Resolved"].includes(active.status)
                    ? "Reopen with a reply"
                    : "Send reply"
              }
              onSave={(f) => update(active, f.reply, f.status)}
            >
              {team && (
                <Field
                  key={active.revision}
                  label="New status"
                  items={active.status === "Closed" ? ["Open"] : states}
                  value={active.status === "Closed" ? "Open" : "In progress"}
                  name="status"
                />
              )}
              <Field
                type="textarea"
                name="reply"
                label={team ? "Public response" : "Your message"}
                minLength={2}
                maxLength={1400}
              />
            </Form>
            {!team && active.status === "Resolved" && (
              <Btn
                onClick={() =>
                  update(active, "I confirm this is resolved.", "Closed")
                }
              >
                <CheckCircle2 />
                Close ticket
              </Btn>
            )}
          </section>
        ) : (
          <Empty
            title={
              rows.length
                ? "Select a conversation"
                : "Every update in one place"
            }
            text={
              team
                ? "Open a ticket to view its history and change its status."
                : "Follow each response, add information and reopen a resolved request."
            }
          >
            {!team && (
              <Btn onClick={() => show(true)}>
                <LifeBuoy />
                Get help
              </Btn>
            )}
          </Empty>
        )}
      </div>
    </div>
  );
}
