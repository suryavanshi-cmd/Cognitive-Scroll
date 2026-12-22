export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).end();
  const { code, expected, payload } = req.body ?? {};
  if (
    typeof code !== "string" ||
    !/^[a-f0-9]{40}$/.test(code) ||
    JSON.stringify(payload ?? null).length > 260000
  )
    return res.status(400).json({ error: "invalid" });
  try {
    const r = await fetch(
      process.env.SUPABASE_URL + "/rest/v1/rpc/brainscroll_pilot_v1",
      {
        method: "POST",
        headers: {
          apikey: process.env.SUPABASE_PUBLISHABLE_KEY,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ code, expected, payload }),
        signal: AbortSignal.timeout(8000),
      },
    );
    if (!r.ok) throw Error();
    return res.status(200).json(await r.json());
  } catch {
    return res.status(503).json({ error: "offline" });
  }
}
