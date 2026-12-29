import { mins, weekday, weekend, uk } from "./model.mjs";
import { keywords, clean } from "./catalogue.mjs";
export function localDate(s) {
  const str = s.day + "T" + s.time,
    base = Date.parse(str + ":00Z");
  return new Date(uk(new Date(base)) === str ? base : base - 3600000);
}
export function calendar(s) {
  const start = localDate(s);
  const iso = (d) => d.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const escape = (v) =>
    v
      .replaceAll("\\", "\\\\")
      .replace(/[\n\r]+/g, " ")
      .replace(/[,;]/g, (c) => "\\" + c);
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//SlotCraft//UK Pilot//EN",
    "BEGIN:VEVENT",
    "UID:" + escape(s.id) + "@slotcraft.invalid",
    "DTSTAMP:" + iso(new Date()),
    "DTSTART:" + iso(start),
    "DTEND:" + iso(new Date(+start + s.duration * 60000)),
    "SUMMARY:Pilot - " + escape(s.title),
    "LOCATION:" + escape(s.place + ", " + s.city),
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
export function suggest(text, slots, blocked) {
  const q = clean(text);
  const day = q.match(
    /\b(mon|tue|wed|thu|fri|sat|sun)(?:day|sday|nesday|rsday|urday)?\b/,
  )?.[1];
  const price = q.match(
    /(?:£|under |below |up to |max )\s*([0-9]+(?:\.[0-9]+)?)/,
  );
  const words = q
    .replace(
      /\b(my|me|i|find|show|a|an|the|want|for|this|next|on|under|below|up|to|at|max|in|book|please|free|weekends?|weekdays?|evening|morning|afternoon|today|tomorrow|mon(day)?|tue(sday)?|wed(nesday)?|thu(rsday)?|fri(day)?|sat(urday)?|sun(day)?)\b|[£0-9.?!,]/g,
      " ",
    )
    .split(/\s+/)
    .filter(Boolean);
  const today = uk().slice(0, 10);
  return slots.filter((s) => {
    const search =
      keywords(s.kind) + " " + clean(s.title + " " + s.place + " " + s.city);
    if (!words.every((w) => search.includes(w))) return false;
    if (day && weekday(s.day).toLowerCase() !== day) return false;
    if (
      (q.includes("today") && s.day !== today) ||
      (q.includes("tomorrow") &&
        Date.parse(s.day) - Date.parse(today) !== 86400000)
    )
      return false;
    if (
      (q.includes("weekend") && !weekend(s.day)) ||
      (q.includes("weekday") && weekend(s.day))
    )
      return false;
    if (
      (q.includes("morning") && s.time >= "12:00") ||
      (q.includes("evening") && s.time < "17:00") ||
      (q.includes("afternoon") && (s.time < "12:00" || s.time >= "17:00"))
    )
      return false;
    if (
      (price &&
        (q.includes("under") || q.includes("below")
          ? s.price >= 100 * +price[1]
          : s.price > 100 * +price[1])) ||
      (q.includes("free") && s.price)
    )
      return false;
    return !blocked.some(
      (b) =>
        b.day === s.day &&
        mins(b.time) < mins(s.time) + s.duration &&
        mins(s.time) < mins(b.time) + b.duration,
    );
  });
}
