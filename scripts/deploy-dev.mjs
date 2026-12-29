import { readFileSync, writeFileSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";
export function prepare(e) {
  if (
    e.GITHUB_REPOSITORY !== "ajay-1111/SlotCraft" ||
    e.GITHUB_REF !== "refs/heads/Dev" ||
    e.GITHUB_EVENT_NAME !== "push" ||
    e.DEV_DEPLOY !== "enabled"
  )
    throw Error("Only enabled Dev pushes may deploy");
  if (
    !/^[a-f0-9]{32}$/i.test(e.CLOUDFLARE_ACCOUNT_ID) ||
    !e.CLOUDFLARE_API_TOKEN
  )
    throw Error("Set Cloudflare account credentials");
  if (
    !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(e.D1_DATABASE_ID) ||
    /^00000000-/.test(e.D1_DATABASE_ID)
  )
    throw Error("Set the D1 UUID for slotcraft-dev");
  const cfg = JSON.parse(readFileSync("wrangler.json", "utf8"));
  if (
    cfg.name !== "slotcraft-dev" ||
    cfg.preview_urls !== false ||
    cfg.assets.run_worker_first !== true ||
    cfg.d1_databases.length !== 1 ||
    cfg.d1_databases[0].database_name !== "slotcraft-dev" ||
    cfg.routes ||
    cfg.route
  )
    throw Error("Unexpected Dev target");
  cfg.d1_databases[0].database_id = e.D1_DATABASE_ID;
  return cfg;
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const config = prepare(process.env),
    file = ".wrangler-dev.json";
  writeFileSync(file, JSON.stringify(config), { flag: "wx", mode: 0o600 });
  try {
    for (const args of [
      ["d1", "migrations", "apply", "DB", "--remote"],
      ["deploy", "--keep-vars"],
    ]) {
      const run = spawnSync(
        process.execPath,
        ["node_modules/wrangler/bin/wrangler.js", ...args, "--config", file],
        { stdio: ["ignore", "inherit", "inherit"] },
      );
      if (run.status !== 0)
        throw Error("Wrangler failed. Inspect the Dev deployment log.");
    }
  } finally {
    rmSync(file, { force: true });
  }
}
