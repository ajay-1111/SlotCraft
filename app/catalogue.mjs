// A service describes what a single reservation holds. External networks do not supply these slots.
export const sectors = [
  [
    "Sport & leisure",
    0,
    "Place or court",
    "Swimming|Tennis|Padel|Squash|Badminton|Football pitch|Cricket nets|Golf tee time|Driving range|Climbing|Bouldering|Basketball|Netball|Table tennis|Bowling|Ice skating|Horse riding|Kayaking|Sailing|Archery|Sports club|Swimming lessons",
  ],
  [
    "Fitness & movement",
    1,
    "Class or instructor",
    "Yoga|Strength|Gym|Pilates|Reformer Pilates|Dance|Spin|Boxing|Martial arts|Personal training|Running club|Bootcamp|Aqua aerobics|Barre|Tai chi|Fitness assessment",
  ],
  [
    "Hair, beauty & wellness",
    6,
    "Appointment",
    "Salon|Barber|Hair colour|Blow dry|Braiding|Nail salon|Pedicure|Brow shaping|Lash extensions|Make-up|Waxing|Facial|Massage|Spa|Sauna|Steam room|Meditation|Sound bath|Tattoo|Piercing",
  ],
  [
    "Food & drink",
    5,
    "Table or arrival window",
    "Café|Dining|Pub|Bar|Breakfast|Lunch|Brunch|Afternoon tea|Sunday roast|Private dining|Tasting menu|Food tour|Brewery tour|Wine tasting|Table queue|Supper club|Karaoke bar|Takeaway collection",
  ],
  [
    "Events & entertainment",
    7,
    "Admission",
    "Events|Concert|Live gig|Festival|Theatre|Comedy|Cinema|Nightclub|Quiz night|Museum|Exhibition|Gallery|Escape room|Mini golf|Arcade|Karaoke|Bingo|Live sport|Community event|VR experience",
  ],
  [
    "Families & children",
    10,
    "Place or family session",
    "Baby swim|Toddler group|Baby sensory|Playgroup|Soft play|Kids club|Holiday club|After-school club|Family workshop|Birthday party|Trampoline park|Adventure playground|Dance school|Drama club|Junior coaching|Music group|Parent class",
  ],
  [
    "Independent health",
    9,
    "Demo only",
    "Private GP|Private dentist|Dental hygienist|Optician|Hearing test|Physiotherapy|Osteopathy|Chiropractic|Podiatry|Counselling|Psychotherapy|Pharmacy|Health check|Travel clinic|Dietitian|Sports therapy|Speech therapy",
  ],
  [
    "Parking & transport",
    8,
    "Bay or departure",
    "Parking|On-site parking|Paid parking|Street parking|Event parking|Airport parking|Driveway parking|Accessible bay|EV charging|Bike storage|Taxi|Airport transfer|Minibus hire|Coach trip|Bike hire|Car hire|Car club",
  ],
  [
    "Motoring & repairs",
    12,
    "Workshop slot",
    "MOT|Car service|Tyre fitting|Wheel alignment|Vehicle diagnostics|Windscreen repair|Car wash|Valeting|Detailing|Bodywork|Test drive|Motorcycle service|Bicycle repair|Mobile mechanic|Van service",
  ],
  [
    "Home & garden",
    13,
    "Visit or quotation",
    "Cleaning|End of tenancy clean|Carpet cleaning|Window cleaning|Gardening|Landscape design|Tree surgery|Plumber|Electrician|Carpenter|Decorator|Handyperson|Locksmith|Boiler service|Appliance repair|Pest control|Waste collection|Removals|Furniture assembly|Home survey",
  ],
  [
    "Pets & animals",
    11,
    "Appointment or walk",
    "Dog grooming|Dog walking|Pet sitting|Dog day care|Kennel visit|Cattery visit|Vet|Dog training|Pet photography|Cat grooming|Secure dog field|Pet transport",
  ],
  [
    "Learning & crafts",
    10,
    "Lesson or workshop",
    "Tutoring|Language lesson|Driving lesson|Music lesson|Singing lesson|Piano lesson|Guitar lesson|Coding class|Cooking class|Baking class|Pottery|Painting class|Sewing class|Floristry|Photography class|First aid course|Adult education|Exam preparation",
  ],
  [
    "Retail & collections",
    4,
    "Collection or delivery window",
    "Shop|Groceries|Click and collect|Grocery delivery|Farm shop|Florist|Personal shopping|Tailoring|Bridal fitting|Jewellery consultation|Furniture showroom|Kitchen design|Phone repair|Computer repair|Dry cleaning|Laundry collection|Parcel collection|Refill shop",
  ],
  [
    "Business & advice",
    14,
    "Consultation",
    "Accountant|Bookkeeper|Solicitor|Notary|Mortgage adviser|Financial adviser|Tax adviser|Insurance broker|Career coach|Recruiter|Business mentor|IT support|Design consultation|Translation|Estate agent|Property viewing|Coworking desk",
  ],
  [
    "Rooms & creative hire",
    14,
    "Room or equipment",
    "Meeting room|Conference room|Community hall|Party venue|Wedding venue|Dance studio|Music studio|Recording studio|Podcast studio|Photo studio|Rehearsal room|Private office|Workshop space|Sports hall|Equipment hire|Photography|Videography|DJ consultation",
  ],
  [
    "Travel & experiences",
    15,
    "Arrival or tour",
    "Walking tour|Guided hike|Boat trip|Sightseeing|Day trip|Heritage site|Farm visit|Zoo|Aquarium|Theme park|Hotel day room|B&B check-in|Campsite arrival|Holiday cottage arrival|Luggage storage|Tour guide|Travel agent",
  ],
  [
    "Community & daily life",
    14,
    "Visit or place",
    "Library room|Library computer|Community group|Social club|Senior activities|Volunteering session|Repair café|Local market stall|Community kitchen|Advice centre|Charity workshop|Recycling visit|Accessibility support|Neighbourhood walk",
  ],
].map(([name, image, unit, list]) => ({
  name,
  image,
  unit,
  items: list.split("|"),
}));
export const services = [
  ...new Set([
    "Swimming",
    "Yoga",
    "Tennis",
    "Strength",
    ...sectors.flatMap((g) => g.items),
  ]),
];
export const sectorFor = (kind) => sectors.find((g) => g.items.includes(kind));
export const photo = (kind) =>
  ({ Swimming: 0, Yoga: 1, Tennis: 2, Strength: 3, Café: 4 })[kind] ??
  sectorFor(kind)?.image ??
  14;
export const clean = (text) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
export function keywords(kind) {
  const synonyms = {
    Swimming: "swim pool lanes leisure centre",
    Dining: "restaurant reserve table food dinner",
    Salon: "hairdresser haircut",
    Parking: "car park charges tariffs",
    Events: "tickets entertainment",
    Gym: "fitness centre",
    MOT: "garage",
    Café: "coffee pastry cake",
    Tutoring: "tutor maths",
    Groceries: "supermarket independent supermarket collection",
  };
  return clean(
    kind + " " + (synonyms[kind] || "") + " " + (sectorFor(kind)?.name || ""),
  );
}
export const samples = [
  ["Café", "Little Finch Coffee", "Coffee & pastry", "07:40", 20, 450],
  ["Parking", "Station Square", "Two-hour parking bay", "07:00", 120, 400],
  ["Dining", "Olive Yard Kitchen", "Dinner for two", "18:00", 90, 0],
  ["Salon", "The Violet Room", "Cut & finish", "10:00", 45, 3200],
  ["Events", "Mill Yard Live", "Jazz at the mill", "19:30", 90, 1500],
  ["Soft play", "Peach House", "Family play session", "11:00", 60, 700],
  ["Optician", "Ember Eyewear", "Frame fitting demo", "15:00", 20, 0],
  ["MOT", "Canal Motor Works", "MOT test", "09:30", 60, 4500],
  ["Cleaning", "House & Hearth", "Home cleaning visit", "10:30", 120, 4000],
  ["Dog grooming", "Copper Paws", "Wash & brush", "13:00", 45, 2600],
  ["Pottery", "Clay Loft", "Throw your first bowl", "14:00", 90, 2950],
  [
    "Click and collect",
    "The Paper Nook",
    "Collect a book order",
    "15:00",
    10,
    0,
  ],
  ["Meeting room", "Quarry Studios", "Meeting room for six", "12:00", 60, 1800],
  ["Walking tour", "Arcade Walks", "Victorian arcades tour", "11:30", 75, 1200],
  ["Social club", "Bridge Hall", "Board games afternoon", "14:00", 90, 200],
  ["Accountant", "Ledger House", "Introductory call", "09:00", 30, 0],
  ["Pub", "The Copper Bell", "Sunday lunch table", "12:30", 90, 0],
  ["Barber", "North Lane Cuts", "Short back & sides", "10:00", 30, 1800],
  ["Tutoring", "Chalk House", "Maths coaching", "16:00", 50, 2400],
  [
    "Grocery delivery",
    "Orchard Grocers",
    "Local delivery window",
    "17:00",
    60,
    300,
  ],
  ["Concert", "The Foundry Stage", "Acoustic night", "20:00", 90, 1800],
  ["Padel", "Bridge Courts", "Indoor court", "12:00", 60, 2400],
  ["Spa", "Solstice Rooms", "Private sauna", "17:30", 45, 2200],
];
