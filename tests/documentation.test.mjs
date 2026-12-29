import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const read = (path) => readFileSync(path, "utf8");
const author = "Ajay Reddy Gopu";

test("each handbook document has a single byline and an entry in the contents", () => {
  const chapters = JSON.parse(read("docs/manifest.json"))
    .filter(([id]) => id !== "history")
    .map(([id]) => id + ".md");
  const files = readdirSync("docs").filter((name) => name.endsWith(".md"));
  assert.deepEqual(files.sort(), chapters.sort());
  const sources = [
    "README.md",
    "CONTRIBUTING.md",
    "SECURITY.md",
    "CHANGELOG.md",
    ...files.map((name) => "docs/" + name),
  ];
  for (const path of sources) {
    const lines = read(path).split("\n");
    const title = lines.findIndex((line) => line.startsWith("# "));
    assert.ok(title >= 0, path);
    assert.equal(lines[title + 2], "**Author** · " + author, path);
    assert.equal(
      lines.filter((line) => line.startsWith("**Author**")).length,
      1,
      path,
    );
  }
  assert.ok(
    read("docs/theme/index.html").includes(
      '<meta name="author" content="' + author + '"',
    ),
  );
});

test("policy documents and change templates carry the agreed attribution", () => {
  for (const policy of JSON.parse(read("app/policies.json")))
    assert.equal(policy.author, author, policy.title);
  for (const path of [
    ".github/ISSUE_TEMPLATE/change.md",
    ".github/pull_request_template.md",
  ])
    assert.ok(read(path).includes("**Template author** · " + author), path);
});
