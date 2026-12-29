import { groups } from "./directory";
import { Btn, Form, Field, Label } from "./ui";
import { future } from "./model.mjs";
const sources = [
  [
    "Better|better.org.uk",
    "Playfinder|playfinder.com",
    "InVentry|inventry.co.uk",
  ],
  ["ClassPass|classpass.com", "Bookwhen|bookwhen.com"],
  ["Fresha|fresha.com", "Treatwell|treatwell.co.uk", "Booksy|booksy.com"],
  [
    "OpenTable|opentable.co.uk",
    "TheFork|thefork.co.uk",
    "DesignMyNight · Collins|designmynight.com",
    "Dojo|dojo.tech",
  ],
  [
    "Eventbrite|eventbrite.co.uk",
    "Ticketmaster|ticketmaster.co.uk",
    "Fever|feverup.com",
  ],
  ["Happity|happity.co.uk", "ClassForKids|classforkids.io"],
  ["Patient Access|patientaccess.com", "NHS App|nhs.uk/nhs-app/"],
  [
    "JustPark|justpark.com/uk/event-parking",
    "RingGo|ringgo.co.uk",
    "PayByPhone|paybyphone.co.uk",
    "Google Maps|maps.google.com",
    "Apple Maps|maps.apple.com",
    "Waze|waze.com",
  ],
  ["BookMyGarage|bookmygarage.com/mot/"],
  ["Checkatrade|checkatrade.com"],
  ["Rover|rover.com/uk/"],
  ["Tutorful|tutorful.co.uk", "Bookwhen|bookwhen.com"],
  ["Shopify|shopify.com/uk"],
  ["Calendly|calendly.com"],
  ["Tagvenue|tagvenue.com"],
  ["Bookalet|bookalet.co.uk"],
  ["Hallmaster|hallmaster.co.uk"],
];
const checks = [
  "Allocate courts and lanes by time. Test recurring releases and waitlists.",
  "Ask instructors for spare class capacity and cancellation windows.",
  "Start with one practitioner per service and allow reset time.",
  "Define party size in the listing. Check arrival windows and table queues.",
  "Start with general admission. Reserved seats and ticket scanning need separate controls.",
  "Verify the organiser, age rules and adult supervision before listing.",
  "Keep health entirely fictional. Do not collect medical details.",
  "Obtain operator permission. Check each tariff, maximum stay, restrictions and last verification time.",
  "Reserve a workshop bay and confirm expected collection time.",
  "Offer estimates first. Confirm travel area and access privately.",
  "Check insurance, licence requirements and suitability before confirming.",
  "Check tutor qualifications and supervision. Begin with adult workshops.",
  "Only independent shops. A window does not reserve stock.",
  "Check adviser credentials and handle documents outside the pilot.",
  "Verify exclusive use, setup time, cleaning and deposits.",
  "Start with guided walks. Multi-night availability needs a separate inventory model.",
  "Confirm step-free access, volunteer availability and room capacity.",
];
export default function Rollout({ d, act }) {
  const list = groups(d.extras);
  return (
    <div className="stack">
      <div className="box stack">
        <h2>UK rollout</h2>
        <p>
          29 December 2026 · {list.reduce((n, g) => n + g.items.length, 0)}{" "}
          services. Launch with independent venues in one area. Check real
          inventory before consumer marketing. Links are market references only.
        </p>
        <p>
          ClassPass spans fitness and beauty. JustPark already pairs events and
          parking. Test whether customers save time by seeing a break that fits
          both walks, the return buffer and parking cost together.
        </p>
        <p>
          Deferred — NHS, major supermarket networks including Tesco and
          Sainsbury’s, large chains and restricted inventory. External ratings
          require separate permission from{" "}
          <a href="https://developers.google.com/my-business/content/review-data">
            Google
          </a>{" "}
          and <a href="https://developers.trustpilot.com/">Trustpilot</a>.
        </p>
      </div>
      {list.map((g, i) => {
        const slots = d.slots.filter(
          (s) =>
            g.items.includes(s.kind) &&
            future(s) &&
            s.venueStatus === "Active" &&
            s.status === "Open" &&
            s.remaining > 0,
        );
        return (
          <details className="box" key={g.name}>
            <summary>
              <b>{g.name}</b> · {g.items.length} services ·{" "}
              {slots.filter((s) => !s.demo).length} partner slots ·{" "}
              {slots.filter((s) => s.demo).length} samples
            </summary>
            <div className="stack group">
              <div className="line">
                <Label>
                  {i === 6
                    ? "Deferred"
                    : [0, 1, 2, 3, 4, 7, 11].includes(i)
                      ? "Start"
                      : "Review first"}
                </Label>
                {g.unit}
              </div>
              <p>{checks[i] || "Validate the booking unit with the venue."}</p>
              <p>{g.items.join(" · ")}</p>
              <div className="line">
                {sources[i]?.map((ref) => {
                  const [name, url] = ref.split("|");
                  return (
                    <a
                      key={url}
                      href={"https://" + url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {name}
                    </a>
                  );
                })}
              </div>
            </div>
          </details>
        );
      })}
      <div className="box">
        <Form
          save="Add service"
          onSave={(f) => act("category", f, "Service added")}
          clear
        >
          <Field
            label="New bookable service"
            name="name"
            placeholder="Start with a capital letter"
            maxLength={30}
          />
        </Form>
      </div>
    </div>
  );
}
