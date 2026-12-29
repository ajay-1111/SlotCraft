import { z } from "zod";
export const states = [
  "Open",
  "In progress",
  "Waiting for you",
  "Resolved",
  "Closed",
];
export const topics = [
  "Help",
  "Booking",
  "Availability",
  "Billing",
  "Refund",
  "Privacy request",
  "Complaint",
  "Close account",
  "Accessibility",
];
export const ticketRef = (t) => "PS-" + t.id.slice(0, 8).toUpperCase();
export async function support({
  op,
  q,
  person,
  admin,
  one,
  required,
  statement,
  queue,
  notice,
  now,
  uid,
}) {
  async function notifyOwner(ref) {
    const owner = await one(
      "SELECT id FROM people WHERE role='Owner' AND active=1 LIMIT 1",
    );
    if (owner && owner.id !== person) notice(owner.id, "NewCase", ref);
  }
  const body = z.string().trim().min(2).max(1400);
  if (op === "ticket") {
    const input = z
      .object({
        channel: z.enum(["Customer", "Business"]).default("Customer"),
        kind: z.enum(topics),
        body: body.min(4),
        subject: z.string().trim().min(3).max(85).optional(),
      })
      .parse(q);
    const venue =
      input.channel === "Business"
        ? z.string().min(1).max(65).parse(q.venue)
        : "";
    if (venue)
      required(
        await one(
          "SELECT id FROM venues WHERE id=? AND owner=?",
          venue,
          person,
        ),
        "Choose a venue you registered.",
      );
    const id = uid();
    queue.push(
      statement(
        "INSERT INTO tickets(id,person,kind,body,reply,created,channel,venue,subject,updated) VALUES(?,?,?,?,'',?,?,?,?,?)",
        id,
        person,
        input.kind,
        input.body,
        now,
        input.channel,
        venue,
        input.subject || input.kind,
        now,
      ),
    );
    notice(
      person,
      "Support",
      ticketRef({ id }) + " · " + input.channel + " · Open",
    );
    await notifyOwner(ticketRef({ id }) + " · " + input.channel);
    return;
  }
  const id = z.string().min(1).max(65).parse(q.id);
  const t = await one("SELECT * FROM tickets WHERE id=?", id);
  const team = op === "reply";
  required(t && (team ? admin : t.person === person));
  const version = z
    .number()
    .int()
    .nonnegative()
    .parse(q.revision ?? 0);
  required(
    version === t.revision,
    "This conversation changed. Review the latest update and retry.",
    409,
  );
  const text = body.parse(q.reply);
  let status;
  if (team) {
    status = z.enum(states).parse(q.status || "In progress");
    required(
      t.status !== "Closed" || status === "Open",
      "Reopen the ticket before responding.",
      409,
    );
  } else {
    required(!q.status || ["Open", "Closed"].includes(q.status));
    if (q.status === "Closed")
      required(
        t.status === "Resolved",
        "Only a resolved case can be closed.",
        409,
      );
    status =
      q.status === "Closed"
        ? "Closed"
        : ["Resolved", "Closed", "Open"].includes(t.status)
          ? "Open"
          : "In progress";
  }
  const history = JSON.parse(t.history);
  if (!history.length && t.reply)
    history.push({
      by: "Team",
      body: t.reply,
      status: "Previous response",
      time: null,
    });
  history.push({
    by: team ? "Team" : "Requester",
    body: text,
    status,
    time: now,
  });
  const r = await statement(
    "UPDATE tickets SET history=?,status=?,updated=?,revision=revision+1,reply=? WHERE id=? AND revision=?",
    JSON.stringify(history),
    status,
    now,
    team ? text : t.reply,
    id,
    version,
  ).run();
  required(
    r.meta.changes,
    "Another reply arrived. Review it before sending.",
    409,
  );
  if (!team) await notifyOwner(ticketRef(t) + " · " + status);
  notice(
    t.person,
    status === "Resolved"
      ? "Resolution"
      : status === "Closed"
        ? "Closed"
        : team
          ? "Reply"
          : "Followup",
    ticketRef(t) + " · " + status,
  );
}
