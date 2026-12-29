import { test } from "node:test";
import assert from "node:assert/strict";
import worker from "../worker/index.mjs";
const origin = "https://slotcraft-dev.example.workers.dev";
const env = {
  APP_ORIGIN: origin,
  FOUNDER_EMAIL: "tester@example.invalid",
  ACCESS_AUD: "dev",
  ACCESS_ISSUER: "https://team.cloudflareaccess.com",
};
test("unverified traffic cannot read the app, handbook, media or API", async () => {
  for (const path of ["/", "/docs/", "/slotcraft-512.png", "/api/pilot"]) {
    const req = new Request(origin + path, {
      headers: { "Cf-Access-Authenticated-User-Email": env.FOUNDER_EMAIL },
    });
    for (const entry of [{}, env, { ...env, LOCAL_PREVIEW: "yes" }])
      assert.equal((await worker.fetch(req, entry)).status, 403);
  }
});
test("loopback fixture blocks cross-origin API calls and GET", async () => {
  const local = { LOCAL_PREVIEW: "yes" };
  assert.equal(
    (
      await worker.fetch(
        new Request("http://localhost/api/pilot", {
          method: "POST",
          headers: { Origin: "https://example.invalid" },
        }),
        local,
      )
    ).status,
    403,
  );
  assert.equal(
    (await worker.fetch(new Request("http://localhost/api/pilot"), local))
      .status,
    405,
  );
});
