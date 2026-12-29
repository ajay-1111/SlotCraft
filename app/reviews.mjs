// Server-only opt-in. Only manually verified venue IDs map to provider locations.
// Do not forward an account name, request ID, or reviewer details to the client.
export async function reviewScores(env, id, send = fetch) {
  if (!env.REVIEW_LOCATIONS) return [];
  let link;
  try {
    link = JSON.parse(env.REVIEW_LOCATIONS)[id];
  } catch {
    return [];
  }
  if (!link) return [];
  const calls = [];
  async function request(source, url, headers, extract) {
    try {
      const r = await send(url, {
        headers,
        redirect: "error",
        signal: AbortSignal.timeout(2700),
      });
      if (!r.ok) return null;
      const [score, count] = extract(await r.json());
      if (
        Number.isFinite(score) &&
        score >= 1 &&
        score <= 5 &&
        Number.isInteger(count) &&
        count > 0
      )
        return { source, score, count };
    } catch {}
    return null;
  }
  if (
    env.GBP_ACCESS_TOKEN &&
    /^accounts\/\d+\/locations\/\d+$/.test(link.google)
  )
    calls.push(
      request(
        "Google",
        "https://mybusiness.googleapis.com/v4/" +
          link.google +
          "/reviews?pageSize=1",
        { Authorization: "Bearer " + env.GBP_ACCESS_TOKEN },
        (d) => [d.averageRating, d.totalReviewCount],
      ),
    );
  if (env.TRUSTPILOT_DATA_KEY && /^[a-f\d]{24}$/i.test(link.trustpilot))
    calls.push(
      request(
        "Trustpilot",
        "https://datasolutions.trustpilot.com/v1/business-units/" +
          link.trustpilot,
        { apikey: env.TRUSTPILOT_DATA_KEY },
        (d) => [d.score.trustScore, d.numberOfReviews.total],
      ),
    );
  return (await Promise.all(calls)).filter(Boolean);
}
