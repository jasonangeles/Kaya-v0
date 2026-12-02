// Keeps the free Supabase project from being auto-paused.
// Supabase pauses free projects after ~7 days without real API activity. Vercel Cron calls this
// once a day (see vercel.json), and it makes one tiny database read through Supabase's REST API.
// Row Level Security means the anon key reads nothing, but the request still reaches Postgres,
// which is what counts as activity.
export default async function handler(req, res) {
  // If CRON_SECRET is set in Vercel, only Vercel Cron (which sends it) can trigger this.
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.authorization !== `Bearer ${secret}`) {
    return res.status(401).json({ ok: false });
  }

  const url = (process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const key = (process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || '').trim();
  if (!url || !key) return res.status(500).json({ ok: false, error: 'Supabase env vars missing' });

  try {
    const r = await fetch(`${url}/rest/v1/kaya_data?select=user_id&limit=1`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
    });
    return res.status(r.ok ? 200 : 502).json({ ok: r.ok, status: r.status, at: new Date().toISOString() });
  } catch (e) {
    return res.status(502).json({ ok: false, error: String(e) });
  }
}
