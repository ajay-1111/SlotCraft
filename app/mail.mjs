import { calendar } from "./scheduling.mjs";
import { templates, emailHTML } from "./model.mjs";
// Server-only. All three values must be deliberately provisioned after pilot review.
export const enabled = (env) =>
  Boolean(
    env.MAIL_MODE === "sink" &&
    env.RESEND_API_KEY &&
    env.MAIL_FROM &&
    env.MAIL_SINK &&
    env.APP_ORIGIN,
  );
export async function deliver(env, ids, statement, send = fetch) {
  if (!enabled(env)) return;
  for (const id of ids) {
    const msg = await statement(
      `SELECT m.*,p.name,p.email FROM messages m JOIN people p ON m.person=p.id
 WHERE m.id=? AND p.active=1 AND json_extract(p.settings,'$.mail')=1 AND m.delivery='Preview'
 AND (m.kind NOT IN ('Weekend','Match','Reopened') OR json_extract(p.settings,'$.alerts')=1)`,
      id,
    ).first();
    if (!msg) continue;
    const claimed = await statement(
      "UPDATE messages SET delivery='Email pending' WHERE id=? AND delivery='Preview'",
      id,
    ).run();
    if (!claimed.meta.changes) continue;
    let state = "Email unconfirmed";
    try {
      const place =
        msg.kind === "Confirmed" && msg.slot
          ? await statement(
              "SELECT s.*,v.name place,v.city FROM slots s JOIN venues v ON v.id=s.venue JOIN requests r ON r.slot=s.id WHERE s.id=? AND r.person=? AND r.status='Confirmed'",
              msg.slot,
              msg.person,
            ).first()
          : null;
      const res = await send("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + env.RESEND_API_KEY,
          "Idempotency-Key": id,
        },
        signal: AbortSignal.timeout(4500),
        body: JSON.stringify({
          from: env.MAIL_FROM,
          to: [env.MAIL_SINK],
          subject: "[SlotCraft Dev] " + msg.subject,
          ...(place
            ? {
                attachments: [
                  {
                    filename: "SlotCraft.ics",
                    content: btoa(
                      String.fromCharCode(
                        ...new TextEncoder().encode(calendar(place)),
                      ),
                    ),
                  },
                ],
              }
            : {}),
          text: msg.body,
          html: emailHTML(
            msg.kind,
            msg.body.slice(templates[msg.kind][1].length).trim(),
            msg.name.split(" ")[0],
            env.APP_ORIGIN,
          ),
        }),
      });
      if (res.ok) state = "Email accepted";
    } catch {}
    await statement(
      "UPDATE messages SET delivery=? WHERE id=?",
      state,
      id,
    ).run();
  }
}
