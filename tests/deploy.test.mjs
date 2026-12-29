import { test } from "node:test";
import assert from "node:assert/strict";
import { parse } from "yaml";
import { readFileSync } from "node:fs";
import { prepare } from "../scripts/deploy-dev.mjs";
test("deployment is restricted to an opted-in Dev push with explicit database", () => {
  const e = {
    DEV_DEPLOY: "enabled",
    GITHUB_EVENT_NAME: "push",
    GITHUB_REF: "refs/heads/Dev",
    GITHUB_REPOSITORY: "ajay-1111/SlotCraft",
    D1_DATABASE_ID: "abcdabcd-1234-4234-8234-123456789012",
    CLOUDFLARE_ACCOUNT_ID: "a".repeat(32),
    CLOUDFLARE_API_TOKEN: "synthetic",
  };
  const config = prepare(e);
  assert.equal(config.d1_databases[0].database_id, e.D1_DATABASE_ID);
  for (const diff of [
    { GITHUB_REF: "refs/heads/main" },
    { GITHUB_REPOSITORY: "other/SlotCraft" },
    { GITHUB_EVENT_NAME: "pull_request" },
    { DEV_DEPLOY: "" },
    { D1_DATABASE_ID: "" },
  ])
    assert.throws(() => prepare({ ...e, ...diff }));
  const yml = parse(readFileSync(".github/workflows/dev.yml", "utf8"));
  assert.deepEqual(yml.on.push.branches, ["Dev"]);
  assert.equal(yml.jobs.deploy.environment, "Dev");
  assert.equal(yml.jobs.deploy.needs, "verify");
  assert.doesNotMatch(JSON.stringify(yml.jobs.verify), /secrets\./);
});
