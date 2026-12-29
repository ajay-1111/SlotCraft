import { createRemoteJWKSet, jwtVerify } from "jose";
import { handle } from "../app/service.mjs";
const deny = (code = 403) =>
  new Response("Private development environment", {
    status: code,
    headers: { "Cache-Control": "no-store" },
  });
let keys, issuer;
export async function access(request, env) {
  const site = new URL(request.url);
  if (
    !env.ACCESS_AUD ||
    !env.FOUNDER_EMAIL ||
    !/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(env.ACCESS_ISSUER) ||
    !/^https:\/\/slotcraft-dev\.[a-z0-9-]+\.workers\.dev$/.test(
      env.APP_ORIGIN,
    ) ||
    site.origin !== env.APP_ORIGIN
  )
    return null;
  const token = request.headers.get("Cf-Access-Jwt-Assertion");
  if (!token) return null;
  if (issuer !== env.ACCESS_ISSUER) {
    issuer = env.ACCESS_ISSUER;
    keys = createRemoteJWKSet(new URL(issuer + "/cdn-cgi/access/certs"));
  }
  const { payload } = await jwtVerify(token, keys, {
    issuer: env.ACCESS_ISSUER,
    audience: env.ACCESS_AUD,
    algorithms: ["RS256"],
    requiredClaims: ["exp", "email", "sub"],
  });
  if (
    typeof payload.email !== "string" ||
    !payload.email.includes("@") ||
    typeof payload.sub !== "string" ||
    !payload.sub
  )
    return null;
  return {
    userId: payload.sub,
    email: payload.email,
    displayName: payload.email.split("@")[0],
  };
}
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const local =
      env.LOCAL_PREVIEW === "yes" &&
      !env.APP_ORIGIN &&
      ["localhost", "127.0.0.1"].includes(url.hostname) &&
      url.protocol === "http:";
    const user = local ? null : await access(req, env).catch(() => null);
    if (!local && !user) return deny();
    if (url.pathname === "/api/pilot") {
      if (req.method !== "POST") return deny(405);
      if (req.headers.get("origin") !== url.origin) return deny();
      const runtime = local ? { DB: env.DB, APP_ORIGIN: url.origin } : env;
      return handle(req, {
        env: runtime,
        user,
        dev: local,
        chatGPTSignInPath: () => "/",
        chatGPTSignOutPath: () => (local ? "/" : "/cdn-cgi/access/logout"),
      });
    }
    if (!["GET", "HEAD"].includes(req.method)) return deny(405);
    const asset = await env.ASSETS.fetch(req);
    const res = new Response(asset.body, asset);
    res.headers.set("X-Content-Type-Options", "nosniff");
    res.headers.set("X-Frame-Options", "DENY");
    res.headers.set("Referrer-Policy", "no-referrer");
    res.headers.set("X-Robots-Tag", "noindex, nofollow");
    res.headers.set(
      "Content-Security-Policy",
      "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-src 'self' about:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
    );
    return res;
  },
};
