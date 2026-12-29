const { pages, version } = window.edition;
const $ = (s) => document.querySelector(s);
const page = (id) => pages.find((p) => p.id === id);
const icons = {
  start: "M3 11l9-8 9 8v10h-6v-7H9v7H3z",
  dev: "M14 4h7v7l-9 9-4-4-4-4zM8 16l-4 4M14 10h.1",
  walkthrough: "M4 12l5 5L20 6",
  brd: "M5 3h10l4 4v14H5zM9 9h3m-3 4h6m-6 4h6",
  roadmap: "M5 21V3m0 1h14l-3 4 3 4H5",
  hld: "M3 7l9-4 9 4-9 4zM3 12l9 4 9-4M3 17l9 4 9-4",
  lld: "M8 6l-6 6 6 6m8-12 6 6-6 6M14 3l-4 18",
  api: "M7 7l-5 5 5 5m10-10 5 5-5 5M9 12h6",
  data: "M4 6c0-4 16-4 16 0s-16 4-16 0v12c0 4 16 4 16 0V6M4 12c0 4 16 4 16 0",
  integrations:
    "M9 15l6-6m-5-1L14 4c5-4 10 2 6 6l-4 4m-2 2-4 4c-5 4-10-2-6-6l4-4",
  security: "M12 2l8 3v6c0 5-3 8-8 11-5-3-8-6-8-11V5zM9 12l2 2 4-5",
  qa: "M4 4h16v16H4zM8 12l3 3 5-6",
  runbook: "M2 12h5l3-8 4 16 3-8h5",
  decisions: "M5 3h14v18l-7-4-7 4z",
  changes: "M6 3v18M18 3v4c0 6-12 2-12 9M3 6l3-3 3 3",
  ownership: "M4 21V6l8-3 8 3v15M2 21h20M8 9h1m6 0h1M8 13h1m6 0h1M10 21v-4h4v4",
  history: "M3 10a9 9 0 1 1 2 8M3 4v6h6m3-3v6l4 2",
};
const svg = (id) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' +
  icons[id] +
  '"/></svg>';
const repo = "https://github.com/ajay-1111/SlotCraft/";
let group;
$(".release").textContent = "v" + version;
$("#nav").innerHTML = pages
  .map((p) => {
    const head =
      group === p.group || p.id === "start" ? "" : "<h3>" + p.group + "</h3>";
    group = p.group;
    return head + '<a href="#' + p.id + '">' + svg(p.id) + p.label + "</a>";
  })
  .join("");
const hero =
  '<section class="hero"><span class="eyebrow">UK PILOT &nbsp; / &nbsp; DEVELOPMENT</span><h1>SlotCraft handbook<span>.</span></h1><p>From the first booking to the next release.</p><a class="cta" href="#dev">Set up Dev</a><a class="soft" href="#walkthrough">Test the app</a></section>';
const tiles =
  '<h2 class="heading">Core documents</h2><div class="grid">' +
  ["brd", "hld", "lld", "roadmap"]
    .map((id, i) => {
      const p = page(id);
      return (
        '<a class="card c' +
        i +
        '" href="#' +
        id +
        '"><i>' +
        svg(id) +
        "</i><span><b>" +
        p.label +
        "</b><small>" +
        p.summary +
        "</small></span></a>"
      );
    })
    .join("") +
  "</div>";
function diagram(id) {
  const rows =
    id === "hld"
      ? [
          ["Client", "Mobile web app", "React and Vite"],
          ["Identity", "Cloudflare Access", "Signed team identity"],
          ["Application", "Dev Worker", "Assets and booking API"],
          ["Storage", "D1 database", "Inventory and accounts"],
        ]
      : id === "lld"
        ? [
            ["Read", "Select time", "ID and version"],
            ["Validate", "Check rules", "Role and availability"],
            ["Write", "Reserve one unit", "Conditional SQL"],
            ["Refresh", "Display status", "Messages and plans"],
          ]
        : [];
  return !rows.length
    ? ""
    : "<figure><figcaption>" +
        (id === "hld"
          ? "An authenticated request"
          : "A successful reservation") +
        '</figcaption><div class="flow">' +
        rows
          .map(
            ([stage, name, detail], i) =>
              '<div class="c' +
              i +
              '"><small>' +
              stage +
              "</small><b>" +
              name +
              "</b>" +
              detail +
              "</div>",
          )
          .join("") +
        "</div></figure>";
}
function menu(open) {
  document.body.classList.toggle("opened", open);
  $("#menu").setAttribute("aria-expanded", String(open));
}
function render() {
  const key = location.hash.slice(1).split("/")[0],
    p = page(key) || pages[0],
    idx = pages.indexOf(p),
    home = idx === 0;
  const next = pages[idx + 1],
    prev = pages[idx - 1];
  document.title = p.title + " · SlotCraft";
  $("#finder").close();
  menu(false);
  document.querySelectorAll("nav a").forEach((el) => {
    if (el.hash === "#" + p.id) el.setAttribute("aria-current", "page");
    else el.removeAttribute("aria-current");
  });
  const section =
    '<div class="crumb"><a href="#start">Handbook</a> / ' +
    p.group +
    "</div><h1>" +
    p.title +
    '</h1><p class="lead">' +
    p.summary +
    "</p>";
  $("#main").innerHTML =
    (home ? hero + tiles : section) +
    '<div class="tools"><span>' +
    p.role +
    " &nbsp; · &nbsp; " +
    Math.max(1, Math.ceil(p.words / 200)) +
    ' min read</span><a href="' +
    repo +
    "commits/Dev/" +
    p.path +
    '" target="_blank" rel="noreferrer">History</a><a href="' +
    repo +
    "blob/Dev/" +
    p.path +
    '" target="_blank" rel="noreferrer">Source</a><button id="print">Print / PDF</button></div><div class="layout"><article>' +
    diagram(p.id) +
    p.html +
    "</article><aside><b>On this page</b></aside></div><footer>" +
    (prev
      ? '<a href="#' + prev.id + '">Previous · ' + prev.label + "</a>"
      : "<span></span>") +
    (next
      ? '<a href="#' + next.id + '">Next · ' + next.label + "</a>"
      : '<a href="#start">Back to overview</a>') +
    "</footer>";
  document.querySelectorAll("article table").forEach((t) => {
    const wrap = document.createElement("div");
    wrap.className = "table";
    wrap.tabIndex = 0;
    t.before(wrap);
    wrap.append(t);
  });
  document.querySelectorAll("article h2").forEach((h, i) => {
    h.id = p.id + "/" + (i + 1);
    const a = document.createElement("a");
    a.href = "#" + h.id;
    a.textContent = h.textContent;
    $("aside").append(a);
  });
  document.querySelectorAll("pre").forEach((pre) => {
    const btn = document.createElement("button");
    btn.textContent = "Copy";
    btn.onclick = async () => {
      try {
        await navigator.clipboard.writeText(
          pre.querySelector("code").textContent,
        );
        btn.textContent = "Copied";
      } catch {
        btn.textContent = "Select text";
      }
    };
    pre.append(btn);
  });
  $("#print").onclick = () => window.print();
  if (key !== "main") $("#main").focus({ preventScroll: true });
  window.scrollTo(0, 0);
  if (location.hash.includes("/"))
    document.getElementById(location.hash.slice(1))?.scrollIntoView();
}
const texts = pages.map((p) => {
  const b = document.createElement("div");
  b.innerHTML = p.html;
  return (p.title + " " + p.label + " " + b.textContent).replace(/\s+/g, " ");
});
function search() {
  const term = $("#term").value.toLowerCase().trim(),
    hits = $("#hits");
  hits.replaceChildren();
  const matched = pages
    .map((p, i) => ({ p, i, at: texts[i].toLowerCase().indexOf(term) }))
    .filter((t) => t.at !== -1)
    .sort((a, b) => a.at - b.at);
  matched.forEach(({ p, i, at }) => {
    const a = document.createElement("a"),
      b = document.createElement("b"),
      s = document.createElement("small");
    a.href = "#" + p.id;
    b.textContent = p.label;
    s.textContent = term
      ? (at > 34 ? "…" : "") +
        texts[i].slice(Math.max(0, at - 34), at + 85) +
        "…"
      : p.summary;
    a.append(b, s);
    a.onclick = () => $("#finder").close();
    hits.append(a);
  });
  if (!matched.length) hits.textContent = "No matches. Try another word.";
}
$("#search").onclick = () => {
  menu(false);
  $("#term").value = "";
  search();
  $("#finder").showModal();
  $("#term").focus();
};
$("#term").oninput = search;
$("#term").onkeydown = (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    $("#hits a")?.click();
  }
};
$("#menu").onclick = () => menu(!document.body.classList.contains("opened"));
$("#shade").onclick = () => menu(false);
$("#nav").onclick = () => menu(false);
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") menu(false);
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    $("#search").click();
  }
});
window.addEventListener("hashchange", render);
render();
