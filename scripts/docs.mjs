import {
  readFileSync as read,
  writeFileSync as write,
  mkdirSync,
  copyFileSync,
} from "node:fs";
import { marked } from "marked";
const out = "dist/docs/";
mkdirSync(out, { recursive: true });
const files = JSON.parse(read("docs/manifest.json"));
const version = JSON.parse(read("package.json")).version;
const ids = files.map((a) => a[0]);
if (new Set(ids).size !== ids.length) throw Error("Duplicate handbook page");
const pages = files.map(([id, group, label, title, summary, role]) => {
  const path = id === "history" ? "CHANGELOG.md" : "docs/" + id + ".md";
  const source = read(path, "utf8").replace(/^# [^\n]+\n/, "");
  const html = marked
    .parse(source, { gfm: true })
    .replace(/href="([\w-]+)\.md"/g, (_, target) => {
      if (!ids.includes(target))
        throw Error("Broken link to " + target + " from " + id);
      return 'href="#' + target + '"';
    });
  if (/<script|javascript:|<iframe|onerror=/i.test(html))
    throw Error("Unexpected active content: " + path);
  return {
    id,
    group,
    label,
    title,
    summary,
    role,
    path,
    html,
    words: source.split(/\s+/).length,
  };
});
for (const filename of ["index.html", "style.css", "site.js"])
  copyFileSync("docs/theme/" + filename, out + filename);
for (const filename of [
  "slotcraft-mark.png",
  "slotcraft-town.webp",
  "slotcraft-64.png",
])
  copyFileSync("public/" + filename, out + filename);
write(
  out + "edition.js",
  "window.edition = " + JSON.stringify({ version, pages }) + ";\n",
);
console.log("Built " + pages.length + " handbook pages, edition " + version);
