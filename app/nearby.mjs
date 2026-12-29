export const placeTypes = [
  "Café",
  "Restaurant",
  "Shop",
  "On-site parking",
  "Nearby parking",
  "Paid parking",
  "Entertainment",
  "Pub",
];
const coords = [
  [53.795, -1.549],
  [53.819, -1.577],
  [53.828, -1.503],
  [53.785, -1.561],
];
export function exampleGuide(id) {
  if (/^craft[0-9]+$/.test(id)) id = "sample0";
  if (!/^sample[0-3]$/.test(id)) return null;
  const [lat, lng] = coords[Number(id.slice(-1))];
  const points = [
    [
      "Little Finch Coffee",
      0,
      0.002,
      0,
      "Coffee & pastries · 06:30–18:00",
      "06:30",
      "18:00",
    ],
    [
      "Olive Yard Kitchen",
      1,
      0.005,
      0.001,
      "Light lunches · 11:00–21:00",
      "11:00",
      "21:00",
    ],
    [
      "The Paper Nook",
      2,
      0.002,
      0.008,
      "Books & gifts · 09:00–19:00",
      "09:00",
      "19:00",
    ],
    ["Venue car park", 3, 0, 0, "Free for 90 min · Validate inside"],
    ["Orchard Lane", 4, -0.003, 0.002, "Street parking · Check restrictions"],
    ["Station Square", 5, 0.004, -0.003, "£2 per hour · Pay by card"],
    [
      "Sunroom Café",
      0,
      0.018,
      0.004,
      "Breakfast & tea · 07:00–17:00",
      "07:00",
      "17:00",
    ],
    [
      "Clover Market",
      2,
      0.021,
      -0.003,
      "Groceries · 07:00–22:00",
      "07:00",
      "22:00",
    ],
  ];
  return {
    lat,
    lng,
    sample: true,
    points: points.map(([name, i, a, b, note, start, end]) => ({
      name,
      kind: placeTypes[i],
      hourly: i === 5 ? 2 : undefined,
      lat: lat + a,
      lng: lng + b,
      note,
      start,
      end,
    })),
  };
}
export function miles(a, b) {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) *
      Math.cos(b.lat * rad) *
      Math.sin(((b.lng - a.lng) * rad) / 2) ** 2;
  return 3958.76 * 2 * Math.asin(Math.min(1, Math.sqrt(h)));
}
const minutes = (s) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3));
export function recommend(guide, slot, radius = 1, filter = "All") {
  const hour = minutes(slot.time),
    preferred =
      hour < 660
        ? "Café"
        : (hour >= 690 && hour < 870) || hour >= 1050
          ? "Restaurant"
          : "Shop";
  return guide.points
    .map((p) => {
      const distance = miles(guide, p),
        parking = p.kind.includes("parking"),
        walk = Math.ceil(distance * 24);
      const cost =
        2 * walk +
        5 +
        (p.kind === "Restaurant" ? 30 : p.kind === "Shop" ? 10 : 8);
      const open =
        !p.start || !p.end
          ? null
          : hour + walk >= minutes(p.start) &&
            hour + cost - walk <= minutes(p.end);
      const fits = cost <= slot.duration && open !== false;
      return {
        ...p,
        estimate:
          parking && p.hourly != null
            ? Math.round(
                100 * p.hourly * Math.ceil((slot.duration + 2 * walk + 5) / 60),
              )
            : null,
        distance,
        parking,
        walk,
        open,
        fits,
        score: (fits ? 0 : 10) + (preferred === p.kind ? 0 : 2) + distance,
      };
    })
    .filter(
      (p) =>
        p.distance <= Math.min(2, radius) &&
        (filter === "All" ||
          (filter === "Parking" ? p.parking : p.kind === filter)),
    )
    .sort(
      (a, b) =>
        Number(a.parking) - Number(b.parking) ||
        (a.parking ? a.distance - b.distance : a.score - b.score),
    );
}
export function pair(p, slot, slots) {
  const start = minutes(slot.time),
    end = start + slot.duration;
  return slots.find((s) => {
    if (
      s.day !== slot.day ||
      s.city !== slot.city ||
      s.venue === slot.venue ||
      s.place !== p.name ||
      !!slot.demo !== !!s.demo
    )
      return false;
    const a = minutes(s.time),
      b = a + s.duration;
    if (p.parking)
      return (
        s.kind === "Parking" && a <= start - p.walk && b >= end + p.walk + 5
      );
    return (
      p.fits &&
      a >= start + p.walk &&
      b + p.walk + 5 <= end &&
      (!p.start || a >= minutes(p.start)) &&
      (!p.end || b <= minutes(p.end))
    );
  });
}
