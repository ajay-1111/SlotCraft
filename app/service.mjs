import { reviewScores } from "./reviews.mjs";
import { samples, sectorFor } from "./catalogue.mjs";
import { localDate } from "./scheduling.mjs";
import { payment, configured } from "./stripe.mjs";
import { miles, placeTypes } from "./nearby.mjs";
import { support } from "./support.mjs";
import {
  uk,
  nowDay,
  shift,
  weekday,
  weekend,
  future,
  kinds,
  days,
  matches,
  displayDay,
  plans,
  templates,
  money,
  emailHTML,
} from "./model.mjs";
import { z } from "zod";
import { deliver, enabled } from "./mail.mjs";
const reply = (data, status = 200) =>
  Response.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store, private",
      "X-Content-Type-Options": "nosniff",
    },
  });
const required = (
  x,
  msg = "You don’t have access to this action.",
  code = 403,
) => {
  if (!x) throw Object.assign(new Error(msg), { code });
};
const str = z.string().trim().min(1).max(85),
  id = z.string().min(1).max(65),
  day = z.string().date(),
  time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  pounds = z
    .number()
    .min(0)
    .max(10000000)
    .transform((v) => Math.round(v * 100)),
  uid = () => crypto.randomUUID();
const options = z.object({
  interests: z.array(z.string()).max(400),
  mail: z.boolean(),
  alerts: z.boolean(),
  news: z.boolean(),
  city: str,
});
const base = {
  interests: [],
  city: "Leeds",
  alerts: true,
  mail: false,
  news: false,
};
const specific = (q) => z.object({ id }).parse(q).id;
const slotSql = `SELECT s.*,v.name as place,v.city,v.address,v.demo,v.status as venueStatus,
 s.capacity-(SELECT count(*) FROM requests b WHERE b.slot=s.id AND b.status IN ('Requested','Confirmed')) as remaining
 FROM slots s JOIN venues v ON v.id=s.venue`;
export async function handle(
  req,
  { env, user, dev = false, send, chatGPTSignInPath, chatGPTSignOutPath },
) {
  try {
    required(
      req.headers.get("content-type")?.startsWith("application/json") &&
        (req.headers.get("x-dayplum") === "1" ||
          req.headers.get("x-slotcraft") === "1" ||
          req.headers.get("x-planswoop") === "1") &&
        (!req.headers.get("sec-fetch-site") ||
          req.headers.get("sec-fetch-site") === "same-origin"),
      "Invalid request",
      403,
    );
    const raw = await req.text();
    required(raw.length <= 14000, "Request too large", 413);
    let q;
    try {
      q = JSON.parse(raw);
    } catch {
      return reply({ error: "Invalid JSON" }, 400);
    }
    const op = str.parse(q?.op);
    if (dev && !user)
      user = {
        userId: "preview",
        displayName: "Alex",
        email: "preview@example.invalid",
      };
    if (!user) return reply({ login: chatGPTSignInPath("/") }, 401);
    const db = env.DB,
      person = user.userId,
      email = user.email.trim().toLowerCase(),
      now = Date.now();
    const statement = (sql, ...params) =>
      params.length ? db.prepare(sql).bind(...params) : db.prepare(sql);
    const one = (...p) => statement(...p).first(),
      all = async (...p) => (await statement(...p).all()).results;
    const audit = (e) =>
      statement("INSERT INTO audit VALUES(?,?,?,?)", uid(), person, e, now);
    const assigned = await one("SELECT id FROM people WHERE email=?", email);
    required(
      !assigned || assigned.id === person,
      "This email is linked to another profile. Contact the owner.",
      403,
    );
    const existing = await one("SELECT email FROM people WHERE id=?", person);
    required(
      !existing || existing.email === email,
      "Your sign-in address changed. Ask the site owner to review your account.",
      403,
    );
    const staff = await one(
      "SELECT role,active FROM staff WHERE email=?",
      email,
    );
    const founder =
      dev || (!!env.FOUNDER_EMAIL && email === env.FOUNDER_EMAIL.toLowerCase());
    const role = founder
        ? "Owner"
        : staff?.active && staff.role !== "No access"
          ? staff.role
          : "Customer",
      admin = role === "Owner",
      ops = admin || role === "Operations",
      fin = admin || role === "Finance",
      hr = admin || role === "People";
    let me = await one("SELECT * FROM people WHERE id=?", person);
    if (!me && !founder && !["join"].includes(op))
      return reply({
        onboard: true,
        name: user.displayName,
        email,
        role,
        logout: chatGPTSignOutPath("/"),
      });
    let queue = [];
    const pendingMail = new Set(),
      mailLive = !dev && enabled(env);
    const notice = (recipient, k, detail = "", slot = "", token = uid()) => {
      const [title, content] = templates[k];
      if (mailLive) pendingMail.add(token);
      const optional = ["Match", "Weekend", "Reopened"].includes(k);
      queue.push(
        statement(
          `INSERT OR IGNORE INTO messages SELECT ?,id,?,?,?,?,0,CASE WHEN json_extract(settings,'$.mail')=1 THEN 'Preview' ELSE 'In-app' END,? FROM people WHERE id=? AND active=1 ${optional ? "AND json_extract(settings,'$.alerts')=1" : ""}`,
          token,
          k,
          title,
          content + (detail ? " " + detail : ""),
          now,
          slot,
          recipient,
        ),
      );
    };
    if (!me) {
      const name = founder
        ? user.fullName || user.displayName.split("@")[0]
        : str.parse(q.name);
      if (!founder) required(q.agree === true, "Confirm the pilot terms.", 400);
      await db.batch([
        statement(
          "INSERT OR IGNORE INTO people VALUES(?,?,?,?,?,?,?,?,1)",
          person,
          email,
          name,
          role,
          now,
          now,
          JSON.stringify({ ...base, mail: q.mail === true }),
          "Free",
        ),
        audit("Account created"),
      ]);
      me = await one("SELECT * FROM people WHERE id=?", person);
      notice(person, "Welcome", "", "", "welcome-" + person);
    }
    required(
      me?.active,
      "This account is paused. Contact the pilot administrator.",
      403,
    );
    if (me.role !== role)
      await statement(
        "UPDATE people SET role=? WHERE id=?",
        role,
        person,
      ).run();
    if (op === "open" || op === "join") {
      queue.push(
        statement("UPDATE people SET last=? WHERE id=?", now, person),
        audit("Authenticated visit"),
      );
      if (now - me.last > 3600000)
        notice(person, "SignIn", new Date(now).toUTCString());
    }
    const getTickets = () =>
      all(
        "SELECT t.*,v.name as venueName,p.name as requester FROM tickets t JOIN people p ON p.id=t.person LEFT JOIN venues v ON t.venue=v.id WHERE t.person=? OR ?=1 ORDER BY t.created DESC",
        person,
        Number(admin),
      );
    if (op === "inbox") return reply({ tickets: await getTickets(), role });
    if (op === "scores") {
      const v = await one(
        "SELECT id FROM venues WHERE id=? AND demo=0 AND status='Active'",
        specific(q),
      );
      return reply({ scores: v ? await reviewScores(env, v.id) : [] });
    }
    const extras = (await all("SELECT id FROM extra_kinds ORDER BY id")).map(
      (x) => x.id,
    );
    const kind = z.enum([...kinds, ...extras]);
    const ruleFor = async (venue) =>
      (await one("SELECT * FROM booking_rules WHERE id=?", venue)) || {
        instant: 0,
        cutoff: 0,
        updated: 0,
      };
    const venueAccess = async (v) => {
      const row = await one("SELECT * FROM venues WHERE id=?", id.parse(v));
      required(row && (ops || row.owner === person));
      return row;
    };
    const slotAccess = async (s) => {
      const row = await one(slotSql + " WHERE s.id=?", id.parse(s));
      required(row);
      await venueAccess(row.venue);
      return row;
    };
    const desc = (s) =>
      s.title +
      " · " +
      s.place +
      " · " +
      displayDay(s.day) +
      " at " +
      s.time +
      " UK time.";
    const routineUsers = async (s) => {
      const rr = await all(
        "SELECT r.* FROM routines r JOIN people p ON p.id=r.person WHERE r.enabled=1 AND r.kind=? AND r.city=? COLLATE NOCASE AND p.active=1 AND json_extract(p.settings,'$.alerts')=1",
        s.kind,
        s.city,
      );
      return new Set(rr.filter((r) => matches(r, s)).map((r) => r.person));
    };
    const pending = async (s, k, info) => {
      const rec = await all(
        "SELECT person FROM requests WHERE slot=? AND status IN ('Requested','Confirmed') UNION SELECT person FROM saved WHERE slot=?",
        s.id,
        s.id,
      );
      const targets = await routineUsers(s);
      for (const a of rec) targets.add(a.person);
      for (const who of targets) notice(who, k, info, s.id);
      return targets;
    };
    const pushMatches = async (s, exclude) => {
      const found = await routineUsers(s);
      for (const u of found)
        if (!exclude.has(u))
          notice(
            u,
            weekend(s.day) ? "Weekend" : "Match",
            desc(s),
            s.id,
            "match-" + u + "-" + s.id + "-" + s.day + "-" + s.time,
          );
    };
    // A fixed fictional catalogue for initial UX exploration. Only the owner can refresh it.
    if (
      admin &&
      ((op === "open" &&
        !(await one("SELECT id FROM venues WHERE id='craft0'"))) ||
        op === "examples")
    ) {
      for (const [
        i,
        [category, place, title, clock, duration, price],
      ] of samples.entries()) {
        const key = "craft" + i;
        queue.push(
          statement(
            "INSERT OR IGNORE INTO venues VALUES(?,?,?,?,?,?,?,1)",
            key,
            person,
            place,
            "Leeds",
            "City centre",
            "Active",
            now,
          ),
        );
        let date = shift(nowDay(), i < 2 ? 1 : 1 + (i % 6));
        if (category === "Pub")
          while (weekday(date) !== "Sun") date = shift(date, 1);
        for (const day of [date, shift(date, 7)])
          queue.push(
            statement(
              "INSERT OR IGNORE INTO slots VALUES(?,?,?,?,?,?,?,?,?,'Open',?)",
              key + "-" + day,
              key,
              title,
              category,
              day,
              clock,
              duration,
              price,
              [0, 1, 4, 5, 14, 20].includes(i) ? 6 : 1,
              now,
            ),
          );
      }
      const names = [
        "Riverside Baths",
        "Willow Studio",
        "Parkside Courts",
        "Forge Fitness",
      ];
      for (let i = 0; i < 4; i++)
        queue.push(
          statement(
            "INSERT OR IGNORE INTO venues VALUES(?,?,?,?,?,?,?,1)",
            "sample" + i,
            person,
            names[i],
            "Leeds",
            ["Riverside", "Headingley", "Roundhay", "Holbeck"][i],
            "Active",
            now,
          ),
        );
      const labels = [
        "Morning Lane Swim",
        "Slow Flow Yoga",
        "Social Tennis",
        "Strength Basics",
        "Evening Lane Swim",
        "Sunrise Yoga",
        "Tennis Doubles",
        "Weekend Strength",
        "Family Swim",
        "Restorative Yoga",
        "Tennis Skills",
        "Circuit Training",
      ];
      for (let i = 0; i < 12; i++) {
        let date = shift(nowDay(), [1, 1, 2, 2, 4, 5, 7, 8, 9, 10, 11, 13][i]);
        if (i === 7) while (!weekend(date)) date = shift(date, 1);
        let key = "demo-" + date + "-" + i;
        queue.push(
          statement(
            "INSERT OR IGNORE INTO slots VALUES(?,?,?,?,?,?,?,?,?,'Open',?)",
            key,
            "sample" + (i % 4),
            labels[i],
            kinds[i % 4],
            date,
            [
              "07:30",
              "09:00",
              "17:30",
              "18:00",
              "19:00",
              "07:00",
              "12:30",
              "10:00",
              "14:00",
              "18:30",
              "16:00",
              "09:30",
            ][i],
            [45, 60, 60, 50][i % 4],
            [550, 1050, 800, 700][i % 4],
            [6, 3, 4, 8][i % 4],
            now,
          ),
        );
      }
    }
    if (op === "category") {
      required(admin);
      const name = z
        .string()
        .trim()
        .regex(/^[A-Z][a-zA-Z &-]{1,29}$/)
        .parse(q.name);
      required(
        ![
          ...extras,
          ...kinds,
          "All activities",
          "NHS",
          "Tesco",
          "Sainsburys",
        ].some((n) => n.toLowerCase() === name.toLowerCase()) &&
          extras.length < 100,
        "Choose a different service name.",
        400,
      );
      queue.push(statement("INSERT INTO extra_kinds VALUES(?)", name));
      extras.push(name);
    } else if (op === "rules") {
      const v = await venueAccess(q.venue);
      const rule = z
        .object({
          instant: z.boolean(),
          cutoff: z.number().int().min(0).max(72),
          rota: z.string().trim().max(750),
          version: z.number().int(),
        })
        .parse(q);
      const changed = await statement(
        "INSERT INTO booking_rules VALUES(?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET instant=excluded.instant,cutoff=excluded.cutoff,rota=excluded.rota,updated=excluded.updated WHERE booking_rules.updated=?",
        v.id,
        +rule.instant,
        rule.cutoff,
        rule.rota,
        now,
        rule.version,
      ).run();
      required(changed.meta.changes, "Please refresh the venue rules.", 409);
    } else if (op === "rating") {
      const b = await one(
        "SELECT * FROM requests WHERE id=? AND person=? AND status='Confirmed'",
        specific(q),
        person,
      );
      required(b);
      const s = await one(slotSql + " WHERE s.id=?", b.slot);
      required(+localDate(s) + 60000 * s.duration <= now);
      queue.push(
        statement(
          "INSERT OR REPLACE INTO feedback VALUES(?,?,?)",
          b.id,
          s.venue,
          z.number().int().min(1).max(5).parse(q.score),
        ),
      );
    } else if (op === "settings") {
      const prefs = options
        .extend({ interests: z.array(kind).max(400) })
        .parse(q.prefs);
      queue.push(
        statement(
          "UPDATE people SET name=?,settings=? WHERE id=?",
          str.parse(q.name),
          JSON.stringify(prefs),
          person,
        ),
      );
      if (JSON.parse(me.settings).news !== prefs.news)
        queue.push(
          audit(
            prefs.news
              ? "Marketing consent given"
              : "Marketing consent withdrawn",
          ),
        );
    } else if (op === "save") {
      const key = specific(q);
      if (q.on === true) {
        required(
          await one(
            slotSql + " WHERE s.id=? AND v.status='Active' AND s.status='Open'",
            key,
          ),
        );
        queue.push(
          statement("INSERT OR IGNORE INTO saved VALUES(?,?)", person, key),
        );
      } else
        queue.push(
          statement("DELETE FROM saved WHERE person=? AND slot=?", person, key),
        );
    } else if (op === "routine") {
      const r = z
        .object({
          kind,
          days: z.array(z.enum(days)).min(1).max(7),
          time,
          city: str,
        })
        .parse(q);
      const rid = q.id ? id.parse(q.id) : uid();
      if (q.id)
        required(
          await one(
            "SELECT id FROM routines WHERE id=? AND person=?",
            rid,
            person,
          ),
        );
      else
        required(
          (
            await one(
              "SELECT COUNT(*) as n FROM routines WHERE person=?",
              person,
            )
          ).n < 50,
          "Routine limit reached",
          400,
        );
      queue.push(
        statement(
          "INSERT INTO routines VALUES(?,?,?,?,?,?,1) ON CONFLICT(id) DO UPDATE SET kind=excluded.kind,days=excluded.days,time=excluded.time,city=excluded.city,enabled=1 WHERE person=excluded.person",
          rid,
          person,
          r.kind,
          r.days.join(","),
          r.time,
          r.city,
        ),
      );
      notice(
        person,
        "Routine",
        r.kind +
          " · " +
          r.days.join(", ") +
          " · " +
          r.time +
          " in " +
          r.city +
          ".",
      );
    } else if (op === "toggle" || op === "remove") {
      queue.push(
        statement(
          op === "toggle"
            ? "UPDATE routines SET enabled=1-enabled WHERE person=? AND id=?"
            : "DELETE FROM routines WHERE person=? AND id=?",
          person,
          specific(q),
        ),
      );
    } else if (op === "read") {
      queue.push(
        statement(
          "UPDATE messages SET seen=1 WHERE person=? AND (?='all' OR id=?)",
          person,
          specific(q),
          q.id,
        ),
      );
    } else if (op === "apply") {
      const v = z
        .object({
          name: str,
          city: str,
          address: z.string().trim().min(3).max(180),
        })
        .parse(q);
      required(q.agree === true, "Confirm partner terms", 400);
      queue.push(
        statement(
          "INSERT INTO venues VALUES(?,?,?,?,?,'Pending',?,0)",
          uid(),
          person,
          v.name,
          v.city,
          v.address,
          now,
        ),
      );
      notice(person, "Partner", v.name);
    } else if (op === "venue") {
      required(ops);
      const v = await venueAccess(specific(q)),
        state = z.enum(["Active", "Paused", "Rejected"]).parse(q.status);
      queue.push(
        statement(
          "UPDATE venues SET status=?,updated=? WHERE id=?",
          state,
          now,
          v.id,
        ),
      );
      notice(v.owner, "Venue", v.name + " · " + state);
      if (state !== "Active") {
        const rows = await all(
          slotSql + " WHERE s.venue=? AND s.status='Open' AND s.day>=?",
          v.id,
          nowDay(),
        );
        for (const s of rows)
          await pending(
            s,
            "Updated",
            desc(s) +
              " Venue unavailable. Contact the venue before travelling.",
          );
      }
    } else if (op === "guide") {
      const v = await venueAccess(q.venue);
      required(
        v.status === "Active",
        "Approve the venue before adding a guide.",
        409,
      );
      const location = {
        lat: z.number().min(49).max(61),
        lng: z.number().min(-9).max(3),
      };
      const hours = z.union([time, z.literal("")]).default("");
      const data = z
        .object({
          ...location,
          points: z
            .array(
              z.object({
                ...location,
                name: str,
                kind: z.enum(placeTypes),
                hourly: z.number().min(0).max(999).optional(),
                note: z.string().trim().min(1).max(160),
                start: hours,
                end: hours,
              }),
            )
            .max(16),
        })
        .parse(q);
      for (const p of data.points) {
        if (p.kind === "On-site parking") {
          p.lat = data.lat;
          p.lng = data.lng;
        }
        required(
          miles(data, p) <= 2,
          "Every listed place must be within two miles of the venue.",
          400,
        );
        required(
          (!p.start && !p.end) || (p.start && p.end && p.start < p.end),
          "Enter both hours in opening order, or leave both empty.",
          400,
        );
      }
      const ver = z.number().int().min(0).parse(q.version);
      const sql = ver
        ? "UPDATE guides SET data=?,updated=? WHERE venue=? AND updated=?"
        : "INSERT OR IGNORE INTO guides(data,updated,venue) VALUES(?,?,?)";
      const result = await statement(
        sql,
        JSON.stringify(data),
        Math.max(now, ver + 1),
        v.id,
        ...(ver ? [ver] : []),
      ).run();
      required(
        result.meta.changes,
        "Guide changed. Close and reopen the editor.",
        409,
      );
      queue.push(
        statement("UPDATE venues SET updated=? WHERE id=?", now, v.id),
      );
    } else if (op === "slot") {
      const v = await venueAccess(q.venue);
      required(v.status === "Active", "Venue is not active", 400);
      const p = z
        .object({
          title: str,
          kind,
          day,
          time,
          duration: z.number().int().min(5).max(480),
          price: pounds,
          capacity: z.number().int().min(1).max(500),
        })
        .parse(q);
      required(
        (v.demo || sectorFor(p.kind)?.unit !== "Demo only") &&
          future(p) &&
          p.day <= shift(nowDay(), 365) &&
          p.time >= "03:00",
        "Use a future UK time from 03:00 within 365 days. Health listings are limited to fictional venues.",
        400,
      );
      const key = q.id ? id.parse(q.id) : uid(),
        s = { ...p, id: key, place: v.name, city: v.city };
      let notified = new Set(),
        hasSpace = true;
      if (q.id) {
        const old = await slotAccess(key);
        required(
          old.venue === v.id &&
            old.status === "Open" &&
            old.updated === q.version,
          "This session has changed. Refresh first.",
          409,
        );
        required(
          p.capacity >= old.capacity - old.remaining,
          "Capacity is below existing requests.",
          400,
        );
        required(
          old.remaining === old.capacity ||
            (p.price === old.price && p.kind === old.kind),
          "Cancel and relist to change the activity or price after requests.",
          400,
        );
        const result = await statement(
          `UPDATE slots SET title=?,kind=?,day=?,time=?,duration=?,price=?,capacity=?,updated=? WHERE id=? AND updated=? AND EXISTS(SELECT 1 FROM venues v WHERE v.id=slots.venue AND v.status='Active') AND ((price=? AND kind=?) OR NOT EXISTS(SELECT 1 FROM requests WHERE slot=slots.id AND status IN ('Requested','Confirmed'))) AND ?>=(SELECT COUNT(*) FROM requests WHERE slot=? AND status IN ('Requested','Confirmed'))`,
          p.title,
          p.kind,
          p.day,
          p.time,
          p.duration,
          p.price,
          p.capacity,
          Math.max(now, q.version + 1),
          key,
          q.version,
          p.price,
          p.kind,
          p.capacity,
          key,
        ).run();
        required(
          result.meta.changes,
          "Session changed while editing. Refresh.",
          409,
        );
        hasSpace = p.capacity > old.capacity - old.remaining;
        notified = await pending(old, "Updated", desc(old) + " Now " + desc(s));
      } else
        queue.push(
          statement(
            "INSERT INTO slots VALUES(?,?,?,?,?,?,?,?,?,'Open',?)",
            key,
            v.id,
            p.title,
            p.kind,
            p.day,
            p.time,
            p.duration,
            p.price,
            p.capacity,
            now,
          ),
        );
      queue.push(
        statement("UPDATE venues SET updated=? WHERE id=?", now, v.id),
      );
      if (hasSpace) await pushMatches(s, notified);
    } else if (op === "cancelSlot") {
      const s = await slotAccess(specific(q));
      required(s.status === "Open");
      await pending(s, "Cancelled", desc(s));
      queue.push(
        statement(
          "UPDATE slots SET status='Cancelled',updated=? WHERE id=?",
          now,
          s.id,
        ),
        statement("UPDATE venues SET updated=? WHERE id=?", now, s.venue),
        statement(
          "UPDATE requests SET status='Cancelled' WHERE slot=? AND status IN ('Requested','Confirmed')",
          s.id,
        ),
      );
    } else if (op === "move") {
      const b = await one(
        "SELECT * FROM requests WHERE id=? AND person=? AND status IN ('Requested','Confirmed')",
        specific(q),
        person,
      );
      required(b);
      const s = await one(slotSql + " WHERE s.id=?", b.slot),
        t = await one(slotSql + " WHERE s.id=?", id.parse(q.target));
      required(
        t &&
          s.id !== t.id &&
          s.venue === t.venue &&
          s.kind === t.kind &&
          s.price === t.price &&
          s.duration === t.duration &&
          future(s) &&
          future(t) &&
          t.updated === q.version &&
          s.updated === q.sourceVersion,
        "Please review both times again.",
        409,
      );
      const rule = await ruleFor(s.venue);
      required(
        b.status !== "Confirmed" ||
          +localDate(s) - now >= rule.cutoff * 3600000,
        "Contact the venue to change this booking.",
        409,
      );
      const updated = await db.batch([
        statement(
          `INSERT INTO requests(id,slot,person,status,created)
          SELECT ?,s.id,?,?,? FROM slots s JOIN venues v ON v.id=s.venue
          WHERE v.status='Active' AND s.id=? AND s.updated=? AND s.status='Open'
          AND s.capacity>(SELECT count(*) FROM requests WHERE slot=s.id AND status IN ('Requested','Confirmed'))
          AND EXISTS(SELECT 1 FROM requests r JOIN slots x ON x.id=r.slot WHERE r.id=? AND r.status=? AND x.updated=? AND x.status='Open')
          ON CONFLICT(slot,person) DO UPDATE SET status=excluded.status,created=excluded.created WHERE requests.status='Cancelled'`,
          uid(),
          person,
          b.status,
          now,
          t.id,
          t.updated,
          b.id,
          b.status,
          s.updated,
        ),
        statement(
          "UPDATE requests SET status='Cancelled' WHERE id=? AND changes()=1",
          b.id,
        ),
      ]);
      required(
        updated[1].meta.changes,
        "That time is unavailable. Your original reservation is unchanged.",
        409,
      );
      notice(person, "Updated", desc(t), t.id);
    } else if (op === "request") {
      const s = await one(slotSql + " WHERE s.id=?", specific(q));
      required(
        s && future(s) && q.version === s.updated,
        "This session changed. Check the latest time and price.",
        409,
      );
      const status = (await ruleFor(s.venue)).instant
        ? "Confirmed"
        : "Requested";
      const result = await statement(
        `INSERT INTO requests(id,slot,person,status,created)
 SELECT ?,s.id,?,?,? FROM slots s JOIN venues v ON s.venue=v.id
 WHERE s.id=? AND v.status='Active' AND s.status='Open' AND s.updated=? AND
 s.capacity>(SELECT count(*) FROM requests r WHERE r.slot=s.id AND r.status IN ('Requested','Confirmed'))
 ON CONFLICT(slot,person) DO UPDATE SET status=excluded.status,created=excluded.created WHERE requests.status='Cancelled'`,
        uid(),
        person,
        status,
        now,
        s.id,
        s.updated,
      ).run();
      required(
        result.meta.changes,
        "No place available or already requested. Refresh your plans.",
        409,
      );
      notice(person, status, desc(s), s.id);
    } else if (op === "decision") {
      const r = await one("SELECT * FROM requests WHERE id=?", specific(q));
      required(r);
      const state = z
        .enum(["Cancelled", "Confirmed", "Declined"])
        .parse(q.status);
      const s = await one(slotSql + " WHERE s.id=?", r.slot);
      if (
        state === "Cancelled" &&
        r.person === person &&
        r.status === "Confirmed"
      )
        required(
          +localDate(s) - now >= (await ruleFor(s.venue)).cutoff * 3600000,
          "Contact the venue for late cancellation.",
          409,
        );
      if (state === "Cancelled")
        required(
          r.person === person && ["Requested", "Confirmed"].includes(r.status),
        );
      else {
        await venueAccess(s.venue);
        required(
          r.status === "Requested" &&
            s.venueStatus === "Active" &&
            s.status === "Open" &&
            future(s),
        );
      }
      const result = await statement(
        "UPDATE requests SET status=? WHERE id=? AND status=?",
        state,
        r.id,
        r.status,
      ).run();
      required(result.meta.changes, "This request has already changed", 409);
      notice(r.person, state, desc(s), s.id);
      if (
        state !== "Confirmed" &&
        s.remaining === 0 &&
        s.status === "Open" &&
        s.venueStatus === "Active" &&
        future(s)
      ) {
        const watchers = await routineUsers(s);
        for (const row of await all(
          "SELECT person FROM saved WHERE slot=?",
          s.id,
        ))
          watchers.add(row.person);
        for (const row of await all(
          "SELECT person FROM requests WHERE slot=? AND status IN ('Requested','Confirmed','Declined')",
          s.id,
        ))
          watchers.delete(row.person);
        watchers.delete(r.person);
        for (const u of watchers)
          notice(
            u,
            "Reopened",
            desc(s),
            s.id,
            "reopen-" + r.id + "-" + r.created + "-" + u,
          );
      }
    } else if (
      [
        "stripeCheckout",
        "stripeSync",
        "stripePortal",
        "stripeExpire",
        "stripeRefund",
      ].includes(op)
    ) {
      const redirect = await payment({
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
      });
      if (redirect) {
        await audit(op).run();
        return reply({ redirect });
      }
    } else if (op === "subscribe") {
      required(
        !configured(env) &&
          !(await one(
            "SELECT 1 FROM billing WHERE person=? AND state NOT IN ('Refunded','Cancelled','Expired')",
            person,
          )),
        "Use Stripe to manage this membership.",
        409,
      );

      const plan = z.enum(Object.keys(plans)).parse(q.plan);
      required(
        plan !== me.plan && q.demo === true,
        "Select a different test plan.",
        400,
      );
      queue.push(
        statement("UPDATE people SET plan=? WHERE id=?", plan, person),
      );
      if (plan === "Free") notice(person, "Ended");
      else {
        const amount = plans[plan] * 100,
          key = uid();
        queue.push(
          statement(
            "INSERT INTO ledger VALUES(?,'Subscription',?,?,?,?,1,'Recorded')",
            key,
            plan,
            amount,
            nowDay(),
            person,
          ),
        );
        notice(
          person,
          "Receipt",
          plan +
            " annual · " +
            money(amount) +
            " · " +
            nowDay() +
            " · Ref " +
            key,
        );
      }
    } else if (op === "reverse") {
      required(fin);
      const record = await one(
        "SELECT * FROM ledger WHERE id=? AND state='Recorded'",
        specific(q),
      );
      required(record && record.category !== "Stripe test");
      queue.push(
        statement("UPDATE ledger SET state='Reversed' WHERE id=?", record.id),
      );
      if (
        record.category === "Subscription" &&
        !(await one(
          "SELECT 1 FROM billing WHERE person=? AND state='Active'",
          record.person,
        ))
      ) {
        queue.push(
          statement(
            "UPDATE people SET plan='Free' WHERE id=? AND plan=? AND ?=(SELECT id FROM ledger WHERE person=? AND category='Subscription' ORDER BY rowid DESC LIMIT 1)",
            record.person,
            record.label,
            record.id,
            record.person,
          ),
        );
        notice(
          record.person,
          "Refund",
          record.label + " · " + money(record.amount) + " · Ref " + record.id,
        );
      }
    } else if (op === "staff") {
      required(admin);
      const r = z
        .object({
          name: str,
          email: z.string().trim().email().max(160),
          job: str,
          salary: pounds,
          role: z.enum(["Operations", "Finance", "People", "No access"]),
        })
        .parse(q);
      r.email = r.email.toLowerCase();
      required(r.email !== email, "Owner access is managed separately.", 400);
      if (q.id)
        required(
          await one(
            "SELECT id FROM staff WHERE id=? AND email=?",
            q.id,
            r.email,
          ),
        );
      queue.push(
        statement(
          "INSERT INTO staff VALUES(?,?,?,?,?,?,1) ON CONFLICT(id) DO UPDATE SET name=excluded.name,job=excluded.job,salary=excluded.salary,role=excluded.role",
          q.id || uid(),
          r.name,
          r.email,
          r.job,
          r.salary,
          r.role,
        ),
      );
      queue.push(
        statement(
          "UPDATE people SET role=? WHERE email=?",
          r.role === "No access" ? "Customer" : r.role,
          r.email,
        ),
      );
      const employee = await one(
        "SELECT id FROM people WHERE email=?",
        r.email,
      );
      if (employee) notice(employee.id, "Team");
    } else if (op === "access") {
      required(admin);
      const r = await one("SELECT * FROM staff WHERE id=?", specific(q));
      required(r);
      queue.push(
        statement("UPDATE staff SET active=1-active WHERE id=?", r.id),
        statement(
          "UPDATE people SET role=? WHERE email=?",
          r.active || r.role === "No access" ? "Customer" : r.role,
          r.email,
        ),
      );
    } else if (op === "account") {
      required(admin && specific(q) !== person);
      queue.push(
        statement(
          "UPDATE people SET active=1-active WHERE id=? AND role!='Owner'",
          q.id,
        ),
      );
    } else if (op === "entry") {
      required(fin);
      const row = z
        .object({
          category: z.enum(["Income", "Expense", "Payroll"]),
          label: str,
          amount: pounds,
          day,
        })
        .parse(q);
      required(row.amount > 0, "Amount must be positive.", 400);
      if (row.category === "Payroll") {
        const emp = await one(
          "SELECT * FROM staff WHERE id=? AND active=1",
          row.label,
        );
        required(emp, "Select an active employee.", 400);
        row.label = emp.name + " · " + emp.id.slice(0, 6);
        required(
          !(await one(
            "SELECT id FROM ledger WHERE category='Payroll' AND state='Recorded' AND label=? AND substr(day,1,7)=?",
            row.label,
            row.day.slice(0, 7),
          )),
          "That employee already has a gross pay record this month.",
          409,
        );
      }
      queue.push(
        statement(
          "INSERT INTO ledger VALUES(?,?,?,?,?,'',0,'Recorded')",
          uid(),
          row.category,
          row.label,
          row.amount,
          row.day,
        ),
      );
    } else if (op === "campaign") {
      required(ops);
      const count = z.number().int().min(0).max(1e9),
        c = z
          .object({
            label: str,
            cost: pounds,
            views: count,
            clicks: count,
            conversions: count,
            day,
          })
          .parse(q);
      required(
        c.views >= c.clicks && c.clicks >= c.conversions,
        "Check impressions, clicks and registrations.",
        400,
      );
      queue.push(
        statement(
          "INSERT INTO campaigns VALUES(?,?,?,?,?,?,?)",
          uid(),
          c.label,
          c.cost,
          c.views,
          c.clicks,
          c.conversions,
          c.day,
        ),
      );
    } else if (["ticket", "reply", "followup"].includes(op)) {
      await support({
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
      });
    } else if (op === "examples") {
      required(admin);
    } else
      required(["state", "open", "join"].includes(op), "Invalid command", 400);
    if (!["state", "open", "join", "read"].includes(op))
      queue.push(
        audit(op + " " + (typeof q.id === "string" ? q.id.slice(0, 65) : "")),
      );
    if (queue.length) await db.batch(queue);
    if (mailLive)
      await deliver(env, pendingMail, statement).catch(() =>
        console.warn("Mail delivery pending"),
      );
    const actor = await one("SELECT * FROM people WHERE id=?", person);
    const venues = await all(
      ops
        ? "SELECT * FROM venues ORDER BY updated DESC"
        : "SELECT * FROM venues WHERE owner=? ORDER BY updated DESC",
      ...(ops ? [] : [person]),
    );
    const slots = await all(
      slotSql +
        ` WHERE (v.status='Active' OR v.owner=? OR ?=1 OR EXISTS(SELECT 1 FROM requests WHERE slot=s.id AND person=?)) ORDER BY day,time LIMIT 1000`,
      person,
      Number(ops),
      person,
    );
    const bookings = await all(
      `SELECT r.*,p.name,CASE WHEN s.kind='Table queue' AND r.status='Requested' THEN (SELECT COUNT(*) FROM requests x WHERE x.slot=r.slot AND x.status='Requested' AND (x.created<r.created OR (x.created=r.created AND x.id<=r.id))) END AS position FROM requests r JOIN people p ON r.person=p.id JOIN slots s ON r.slot=s.id JOIN venues v ON s.venue=v.id WHERE r.person=? OR v.owner=? OR ?=1 ORDER BY r.created DESC`,
      person,
      person,
      Number(ops),
    );
    const routines = await all("SELECT * FROM routines WHERE person=?", person);
    const saved = (
      await all("SELECT slot FROM saved WHERE person=?", person)
    ).map((x) => x.slot);
    const messages = await all(
      "SELECT * FROM messages WHERE person=? ORDER BY created DESC,rowid DESC LIMIT 100",
      person,
    );
    // Keep old messages intact in storage. Refresh only system-authored text.
    for (const message of messages) {
      const template = templates[message.kind];
      if (!template) continue;
      if (message.subject === template[0].replaceAll("SlotCraft", "Dayplum"))
        message.subject = template[0];
      const prev = template[1].replaceAll("SlotCraft", "Dayplum");
      if (message.body.startsWith(prev))
        message.body = template[1] + message.body.slice(prev.length);
      const oldPrefix = template[1].replaceAll("SlotCraft", "PlanSwoop");
      if (message.subject === template[0].replaceAll("SlotCraft", "PlanSwoop"))
        message.subject = template[0];
      if (message.body.startsWith(oldPrefix))
        message.body = template[1] + message.body.slice(oldPrefix.length);
    }
    const guides = Object.fromEntries(
      (
        await all(
          "SELECT g.* FROM guides g JOIN venues v ON v.id=g.venue WHERE v.status='Active' OR v.owner=? OR ?=1",
          person,
          Number(ops),
        )
      ).map((g) => [g.venue, { ...JSON.parse(g.data), updated: g.updated }]),
    );
    const tickets = await getTickets();
    const ledger = await all(
      "SELECT * FROM ledger WHERE person=? OR ?=1 ORDER BY rowid DESC LIMIT 1000",
      person,
      Number(fin),
    );
    const team =
      hr || fin ? await all("SELECT * FROM staff ORDER BY name") : [];
    const members = ops
      ? await all(
          "SELECT id,name,email,role,plan,active,joined,last FROM people ORDER BY joined DESC",
        )
      : [];
    const interests = ops
      ? await all(
          "SELECT kind,COUNT(*) n FROM routines WHERE enabled=1 GROUP BY kind ORDER BY n DESC",
        )
      : [];
    const log = admin
      ? await all(
          "SELECT a.*,p.name FROM audit a JOIN people p ON a.person=p.id ORDER BY created DESC LIMIT 250",
        )
      : [];
    const ads =
      ops || fin ? await all("SELECT * FROM campaigns ORDER BY day DESC") : [];
    return reply({
      mailLive,
      reviewsEnabled: !!env.REVIEW_LOCATIONS,
      extras,
      rules: Object.fromEntries(
        (await all("SELECT * FROM booking_rules")).map((r) => [
          r.id,
          {
            instant: r.instant,
            cutoff: r.cutoff,
            ...(venues.some((v) => v.id === r.id)
              ? { rota: r.rota, updated: r.updated }
              : {}),
          },
        ]),
      ),
      ratings: Object.fromEntries(
        (
          await all(
            "SELECT venue,AVG(score) value,COUNT(*) n FROM feedback GROUP BY venue",
          )
        ).map((r) => [r.venue, r]),
      ),
      guides,
      stripe: configured(env),
      billing: await one(
        "SELECT plan,state,updated FROM billing WHERE person=?",
        person,
      ),
      me: { ...actor, settings: JSON.parse(actor.settings) },
      ops,
      fin,
      admin,
      hr,
      slots,
      venues,
      bookings,
      myRatings: await all(
        "SELECT f.* FROM feedback f JOIN requests r ON r.id=f.id WHERE r.person=?",
        person,
      ),
      saved,
      routines,
      messages,
      tickets,
      ledger,
      team,
      members,
      log,
      ads,
      interests,
      logout: chatGPTSignOutPath("/"),
      loginUrl: chatGPTSignInPath("/"),
    });
  } catch (err) {
    if (err instanceof z.ZodError)
      return reply(
        {
          error:
            "Check " +
            (err.issues[0]?.path.join(" ") || "your input") +
            ". " +
            err.issues[0].message,
        },
        400,
      );
    if (Number.isInteger(err.code) && err.code >= 400 && err.code < 500)
      return reply({ error: err.message }, err.code);
    if (String(err.message).includes("UNIQUE constraint"))
      return reply(
        { error: "This record already exists. Check the email or reference." },
        409,
      );
    console.error(
      "Pilot request failed",
      err.name,
      String(err.message).split(":")[0],
    );
    return reply(
      { error: "Unable to complete this action. Refresh and try again." },
      500,
    );
  }
}
