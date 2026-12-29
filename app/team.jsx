import Rollout from "./rollout";
import Support from "./support.jsx";
import { useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  AreaChart,
  Area,
} from "recharts";
import { Btn, Dialog, Label, Form, Field, List, Empty, exportData } from "./ui";
import { money, nowDay, shift, stamp, templates, uk } from "./model.mjs";
import { Download, Plus, ShieldCheck } from "lucide-react";
const total = (arr, k = "amount") => arr.reduce((a, r) => a + r[k], 0);
const metric = (title, val) => (
  <div className="box stat" key={title}>
    <p>{title}</p>
    <h2>{val}</h2>
  </div>
);
function Chart({ series, label, bar }) {
  const Frame = bar ? BarChart : AreaChart;
  return (
    <div className="box stack">
      <h3>{label}</h3>
      <div style={{ height: 235, width: "100%" }}>
        <ResponsiveContainer width="100%" height="100%">
          <Frame
            data={series}
            margin={{ top: 8, right: 16, left: -14, bottom: 2 }}
          >
            <defs>
              <linearGradient id="vio" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#a53083" stopOpacity={0.38} />
                <stop offset="100%" stopColor="#a53083" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="#efedf6" vertical={false} />
            <XAxis
              dataKey="name"
              axisLine={false}
              tickLine={false}
              fontSize={12}
              minTickGap={12}
            />
            <YAxis
              allowDecimals={false}
              axisLine={false}
              tickLine={false}
              fontSize={12}
            />
            <Tooltip contentStyle={{ borderRadius: 15 }} />
            {bar ? (
              <Bar
                dataKey="value"
                name={label}
                fill="#952071"
                radius={[9, 9, 0, 0]}
                maxBarSize={48}
              />
            ) : (
              <Area
                type="monotone"
                name={label}
                dataKey="value"
                stroke="#692058"
                strokeWidth={3}
                fill="url(#vio)"
                dot={{ r: 3 }}
              />
            )}
          </Frame>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
export default function Team({ d, act, open, go, refresh }) {
  const {
    ops,
    fin,
    admin,
    hr,
    members,
    team,
    ledger,
    bookings,
    venues,
    ads,
    log,
    interests,
  } = d;
  const sections = [
    ...(ops ? ["Overview", "Customers", "Partners"] : []),
    ...(fin ? ["Finance", "Payroll"] : []),
    ...(hr ? ["Employees"] : []),
    ...(ops ? ["Marketing", "Emails"] : []),
    ...(admin ? ["UK rollout", "Activity", "Support"] : []),
  ];
  const [view, set] = useState(sections[0]),
    [edit, U] = useState(null),
    [query, Q] = useState(""),
    [metricType, metricSet] = useState("Requests"),
    [duration, R] = useState(7),
    [err, E] = useState("");
  const picked = (n) => n === view;
  const rows =
    {
      Customers: members,
      Partners: venues,
      Finance: ledger,
      Payroll: ledger.filter((x) => x.category === "Payroll"),
      Employees: team,
      Marketing: ads,
      Activity: log,
      Support: d.tickets,
      Emails: Object.keys(templates).map((k) => ({
        id: k,
        name: templates[k][0],
      })),
    }[view] || [];
  const list = rows.filter((r) =>
    JSON.stringify(r).toLowerCase().includes(query.toLowerCase()),
  );
  const add = {
    Finance: "Record transaction",
    Payroll: "Record gross pay",
    Employees: admin ? "Register employee" : null,
    Marketing: "Add campaign",
  };
  const select = (name, p = {}) => {
    E("");
    U(name ? { name, p } : null);
  };
  const p = edit?.p || {};
  const people = (id) => members.find((u) => u.id === id)?.name || "Account";
  const booked = bookings.filter((b) => b.status === "Confirmed");
  const real = ledger.filter((r) => r.state === "Recorded" && !r.demo);
  const amount = (c) => total(real.filter((l) => l.category === c));
  const recent = (r) => r.day >= shift(nowDay(), -29) && r.day <= nowDay();
  const runRate =
    real
      .filter(recent)
      .reduce(
        (a, r) => a + (r.category === "Income" ? r.amount : -r.amount),
        0,
      ) - total(ads.filter(recent), "cost");
  const simulated = total(
    ledger.filter((l) => l.state === "Recorded" && l.demo),
  );
  const history = Array.from({ length: duration }, (_, i) => {
    const date = shift(nowDay(), i - duration + 1);
    return {
      name: date.slice(8) + "/" + date.slice(5, 7),
      value:
        metricType === "Registrations"
          ? members.filter((m) => uk(new Date(m.joined)).startsWith(date))
              .length
          : (metricType === "Requests" ? bookings : booked).filter((b) =>
              uk(new Date(b.created)).startsWith(date),
            ).length,
    };
  });
  const sessions = (
    interests.length
      ? [...interests]
          .sort((a, b) => b.n - a.n)
          .slice(0, 6)
          .map((a) => a.kind)
      : ["Swimming", "Yoga", "Tennis", "Strength"]
  ).map((name) => ({
    name,
    value: interests.find((a) => a.kind === name)?.n || 0,
  }));
  const save = async (op, data) => {
    const ok = await act(op, data, "Record updated");
    if (ok) select(null);
    else
      E(
        "Could not save. Check the details, including duplicate records. Close for the server message.",
      );
    return ok;
  };
  return (
    <>
      <div className="title row">
        <div>
          <h1>Team workspace</h1>
          <p>UK pilot · {d.me.role} access · Includes test activity</p>
        </div>
        <div className="line">
          {admin && (
            <Btn onClick={() => go("Policies")}>
              <ShieldCheck size={16} />
              Launch checks
            </Btn>
          )}
          <Btn primary onClick={() => go("Partner studio")}>
            Partner studio
          </Btn>
        </div>
      </div>
      <div className="tabs">
        {sections.map((s) => (
          <Btn
            key={s}
            primary={picked(s)}
            onClick={() => {
              set(s);
              Q("");
            }}
          >
            {s}
          </Btn>
        ))}
      </div>
      {picked("UK rollout") && admin ? (
        <Rollout d={d} act={act} />
      ) : picked("Support") && admin ? (
        <Support mode="Team" {...{ d, act, go, refresh }} />
      ) : picked("Overview") ? (
        <div className="stack">
          <div className="stats">
            {metric(
              "Customer accounts",
              members.filter((m) => m.role === "Customer").length,
            )}
            {metric(
              "Test subscriptions",
              members.filter((m) => m.plan !== "Free").length,
            )}
            {metric(
              "Active venues",
              venues.filter((v) => v.status === "Active").length,
            )}
            {metric("Places confirmed", booked.length)}
          </div>
          <div className="row">
            <h2>Activity</h2>
            <div className="line">
              <select
                aria-label="Activity metric"
                value={metricType}
                onChange={(e) => metricSet(e.target.value)}
              >
                {["Requests", "Registrations", "Confirmed"].map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
              <Btn onClick={() => R(duration === 7 ? 30 : 7)}>
                Last {duration} days
              </Btn>
            </div>
          </div>
          <div className="split">
            <Chart label={metricType + " by date"} series={history} />
            <Chart label="Active routines by interest" series={sessions} bar />
          </div>
          <div className="row">
            <h2>Latest partner updates</h2>
            <Btn onClick={() => set("Partners")}>Manage partners</Btn>
          </div>
          {venues.slice(0, 5).map((v) => (
            <List
              key={v.id}
              title={v.name}
              sub={
                v.city + " · " + stamp(v.updated) + (v.demo ? " · Sample" : "")
              }
            >
              <Label>{v.status}</Label>
              <b>
                {
                  d.slots.filter(
                    (s) =>
                      s.venue === v.id &&
                      s.status === "Open" &&
                      s.day >= nowDay(),
                  ).length
                }{" "}
                upcoming
              </b>
            </List>
          ))}
        </div>
      ) : (
        <div className="stack">
          {picked("Finance") && (
            <>
              <div className="stats">
                {metric("Income", money(amount("Income")))}
                {metric(
                  "Expenses incl. campaigns",
                  money(amount("Expense") + total(ads, "cost")),
                )}
                {metric(
                  "Net after gross pay",
                  money(
                    amount("Income") -
                      amount("Expense") -
                      total(ads, "cost") -
                      amount("Payroll"),
                  ),
                )}
                {metric("Test receipts · excluded", money(simulated))}
                {metric("Next 30 days if the last 30 repeat", money(runRate))}
              </div>
              <Chart
                label="Recorded totals (£)"
                bar
                series={["Income", "Expense", "Payroll"]
                  .map((c) => ({ name: c, value: amount(c) / 100 }))
                  .concat({
                    name: "Campaigns",
                    value: total(ads, "cost") / 100,
                  })}
              />
              <p>
                Internal records only, up to the latest 1,000 transactions.
                Campaign spend is counted automatically. No live charges,
                transfers or accounting submissions.
              </p>
            </>
          )}
          {picked("Marketing") && (
            <>
              <div className="stats">
                {metric("Spend", money(total(ads, "cost")))}
                {metric("Impressions", total(ads, "views"))}
                {metric("Clicks", total(ads, "clicks"))}
                {metric("Registrations", total(ads, "conversions"))}
              </div>
              <Chart
                label="Registrations by campaign"
                bar
                series={ads.map((a) => ({
                  name: a.label,
                  value: a.conversions,
                }))}
              />
              <p>
                Figures entered by the team. This does not run ads or contact
                customers.
              </p>
            </>
          )}
          {picked("Payroll") && (
            <>
              <div className="stats">
                {metric(
                  "Annual salaries",
                  money(
                    total(
                      team.filter((t) => t.active),
                      "salary",
                    ),
                  ),
                )}
                {metric("Recorded gross pay", money(amount("Payroll")))}
              </div>
              <p>
                Record gross pay once per employee per month. Excludes PAYE,
                pensions, payslips, bank transfers and HMRC filings.
              </p>
            </>
          )}
          {picked("Employees") && (
            <p>
              Use test data. Access follows the registered sign-in email. Staff
              must also be granted site access separately. No invitations are
              sent.
            </p>
          )}
          {picked("Activity") && (
            <p>
              Recent authenticated app visits and changes. Identity provider
              sign-in attempts are separate.
            </p>
          )}
          {picked("Emails") && (
            <p>
              Automated email designs ·{" "}
              {d.mailLive
                ? "Delivery enabled for opted-in users."
                : "Preview mode. Delivery is disabled in the private pilot."}
            </p>
          )}
          <div className="row">
            <h2>
              {view} · {list.length}
            </h2>
            <div className="line">
              {view !== "Emails" && (
                <Btn onClick={() => exportData(view, list)}>
                  <Download size={16} />
                  Export JSON
                </Btn>
              )}
              {add[view] && (
                <Btn primary onClick={() => select(view)}>
                  <Plus size={16} />
                  {add[view]}
                </Btn>
              )}
            </div>
          </div>
          <input
            type="search"
            aria-label={"Search " + view}
            placeholder={"Search " + view.toLowerCase()}
            value={query}
            onChange={(e) => Q(e.target.value)}
          />
          {!list.length && (
            <Empty
              title="No matching records"
              text="New entries will appear here."
            />
          )}
          {list.map((r) => {
            const control = (name, op, extra = {}) => (
              <Btn
                onClick={() =>
                  select("Confirm change", {
                    op,
                    id: r.id,
                    title: name,
                    extra,
                    subject: r.name || r.label,
                  })
                }
              >
                {name}
              </Btn>
            );
            const item = (title, sub, c) => (
              <List key={r.id} title={title} sub={sub}>
                {c}
              </List>
            );
            if (picked("Customers"))
              return item(
                r.name,
                r.email + " · " + r.role + " · Last visit " + stamp(r.last),
                <>
                  <Label>
                    {r.plan} · {r.active ? "Active" : "Paused"}
                  </Label>
                  {admin &&
                    r.role !== "Owner" &&
                    control(r.active ? "Pause" : "Restore", "account")}
                </>,
              );
            if (picked("Partners"))
              return item(
                r.name,
                r.address +
                  ", " +
                  r.city +
                  " · " +
                  people(r.owner) +
                  " · " +
                  stamp(r.updated),
                <>
                  <Label>
                    {r.demo ? "Sample · " : ""}
                    {r.status}
                  </Label>
                  {r.status !== "Active" &&
                    control("Approve", "venue", { status: "Active" })}
                  {r.status === "Active"
                    ? control("Pause", "venue", { status: "Paused" })
                    : r.status !== "Rejected" &&
                      control("Reject", "venue", { status: "Rejected" })}
                </>,
              );
            if (picked("Employees"))
              return item(
                r.name,
                r.job +
                  " · " +
                  r.email +
                  " · " +
                  r.role +
                  " · " +
                  money(r.salary) +
                  "/year",
                <>
                  <Label>{r.active ? "Active" : "Inactive"}</Label>
                  {admin && (
                    <>
                      <Btn onClick={() => select("Employees", r)}>Edit</Btn>
                      {control(r.active ? "Deactivate" : "Restore", "access")}
                    </>
                  )}
                </>,
              );
            if (picked("Activity"))
              return item(r.name, r.event, <Label>{stamp(r.created)}</Label>);
            if (picked("Marketing"))
              return item(
                r.label,
                r.day +
                  " · " +
                  money(r.cost) +
                  " · " +
                  r.views +
                  " views · " +
                  r.clicks +
                  " clicks",
                <Label>{r.conversions} sign-ups</Label>,
              );
            if (picked("Emails"))
              return item(
                r.name,
                r.id,
                <Btn
                  onClick={() =>
                    open("Email", {
                      kind: r.id,
                      detail:
                        r.id === "Receipt"
                          ? "Personal · £12 · Test receipt PS–001"
                          : r.id === "Match"
                            ? "Morning Lane Swim · Tomorrow at 07:30 · Riverside Baths"
                            : "",
                    })
                  }
                >
                  Preview
                </Btn>,
              );
            return item(
              r.label + " · " + money(r.amount),
              [
                r.demo ? "Test receipt" : r.category,
                r.day,
                r.person ? people(r.person) : "",
                r.state,
              ]
                .filter(Boolean)
                .join(" · "),
              r.category === "Stripe test"
                ? r.state === "Recorded" &&
                    d.stripe &&
                    control("Refund Stripe test and cancel", "stripeRefund")
                : r.state === "Recorded" &&
                    control(
                      r.demo ? "Simulate refund" : "Reverse entry",
                      "reverse",
                    ),
            );
          })}
        </div>
      )}
      {edit && (
        <Dialog
          title={add[edit.name] || edit.name}
          close={() => select(null)}
          error={err}
        >
          {edit.name === "Confirm change" && (
            <>
              <p>
                {p.title} · {p.subject}. This action will be recorded in team
                activity.
              </p>
              <Btn primary onClick={() => save(p.op, { id: p.id, ...p.extra })}>
                Confirm
              </Btn>
            </>
          )}
          {edit.name === "Employees" && (
            <Form
              save="Save employee"
              onSave={(f) =>
                save("staff", { ...f, id: p.id, salary: +f.salary })
              }
            >
              <Field label="Name" name="name" value={p.name} />
              <Field
                label="Verified sign-in email"
                name="email"
                type="email"
                readOnly={!!p.id}
                value={p.email}
              />
              <Field label="Job title" name="job" value={p.job} />
              <Field
                label="Annual salary (£)"
                name="salary"
                step=".01"
                min="0"
                type="number"
                value={p.id ? p.salary / 100 : ""}
              />
              <Field
                label="Access"
                name="role"
                items={["No access", "Operations", "Finance", "People"]}
                value={p.role}
              />
            </Form>
          )}
          {["Finance", "Payroll"].includes(edit.name) && (
            <Form
              save="Record"
              onSave={(f) =>
                save("entry", {
                  ...f,
                  category: f.category || "Payroll",
                  amount: +f.amount,
                })
              }
            >
              {edit.name === "Payroll" ? (
                <label>
                  Employee
                  <select name="label" required>
                    <option value="">Select employee</option>
                    {team
                      .filter((x) => x.active)
                      .map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name} · {money(Math.round(t.salary / 12))} monthly
                        </option>
                      ))}
                  </select>
                </label>
              ) : (
                <>
                  <Field
                    name="category"
                    label="Type"
                    items={["Expense", "Income"]}
                  />
                  <Field name="label" label="Description" />
                </>
              )}
              <Field
                name="amount"
                label="Amount (£)"
                type="number"
                min=".01"
                step=".01"
              />
              <Field name="day" label="Date" type="date" value={nowDay()} />
            </Form>
          )}
          {edit.name === "Marketing" && (
            <Form
              save="Save campaign"
              onSave={(f) =>
                save("campaign", {
                  ...f,
                  views: +f.views,
                  clicks: +f.clicks,
                  conversions: +f.conversions,
                  cost: +f.cost,
                })
              }
            >
              <Field label="Campaign" name="label" />
              <Field label="Date" name="day" type="date" value={nowDay()} />
              <Field
                label="Spend (£)"
                type="number"
                name="cost"
                min="0"
                step=".01"
              />
              {["views", "clicks", "conversions"].map((a, i) => (
                <Field
                  key={a}
                  name={a}
                  label={["Impressions", "Clicks", "Registrations"][i]}
                  type="number"
                  min="0"
                />
              ))}
            </Form>
          )}
        </Dialog>
      )}
    </>
  );
}
