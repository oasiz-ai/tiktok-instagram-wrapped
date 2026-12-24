const EVENTS = new Set(["seen","card","story_tap","card_tap","any_tap","preview","shared","save","copied","action","failed"]);
const headers = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };
const empty = status => new Response(null, { status, headers });
const now = () => Math.floor(Date.now() / 1000);

// The public endpoint returns a switch, never the results. A missing DB means original copy.
export async function handleInvite(request, db) {
  const url = new URL(request.url);
  if (!db || url.search) return empty(404);
  const time = now();
  const current = Math.floor(time / 300);
  if (request.method === "GET" && url.pathname === "/_tw/invite") {
    const row = await db.prepare("SELECT phase FROM experiments WHERE phase='ac' AND status='live' AND started<=? AND ends>?")
      .bind(time, time).first();
    return Response.json({ phase: row?.phase ?? "off", slot: current }, { headers });
  }
  if (request.method !== "POST" || url.pathname !== "/_tw/count") return empty(404);
  // Require an explicit, non-simple same-origin request. No CORS, cookies or free-form fields.
  const origin = request.headers.get("Origin");
  if (request.headers.get("X-Wrapped") !== "invite-27" ||
      (origin && origin !== "null" && origin !== url.origin) ||
      (request.headers.get("Sec-Fetch-Site") ?? "same-origin") !== "same-origin") return empty(403);
  const size = Number(request.headers.get("Content-Length"));
  if (!(size > 0 && size <= 48)) return empty(413);
  const match = /^(ac|live)\.([abc])\.(\d{7,9})\.([a-z_]+)$/.exec(await request.text());
  if (!match || !EVENTS.has(match[4])) return empty(400);
  const [, phase, arm, bucket, event] = match;
  if ((phase === "ac" && arm === "b") || (phase === "live" && arm === "c")) return empty(400);
  const slot = Number(bucket);
  if (slot > current || slot <= current - 288) return empty(400);
  // In-flight stories may finish the previous round for 15 minutes. Only slots
  // opened before its cutoff are eligible, and all such events stay in 'live'.
  const source = phase === "live"
    ? `SELECT 'live' FROM control WHERE id=1 AND phase IN ('live','closed')
       AND started < ? AND ends >= ? AND ends + 900 > ?`
    : `SELECT phase FROM experiments WHERE phase='ac' AND status='live'
       AND started < ? AND ends >= ? AND ends > ?`;
  // The column name is drawn exclusively from EVENTS. Only counters are stored.
  const result = await db.prepare(`INSERT INTO counts (phase, slot, arm, ${event})
    SELECT ?, ?, ?, 1 WHERE EXISTS (${source})
    ON CONFLICT(phase,slot,arm) DO UPDATE SET ${event}=${event}+1`)
    .bind(phase, slot, arm, (slot + 1) * 300, slot * 300, time).run();
  return empty(result.meta.changes ? 204 : 409);
}

// Operational tripwires only. Never pick a winner from sequential peeks.
export function harm(rows) {
  const a = rows.find(row => row.arm === "a");
  const c = rows.find(row => row.arm === "c");
  const n = a?.seen || 0, m = c?.seen || 0;
  if (n + m >= 300 && Math.abs(n-m) > 4.5 * Math.sqrt(n+m)) return "imbalanced assignment";
  if (Math.min(n,m) < 100) return "";
  for (const key of ["card","preview","action","any_tap","failed"]) {
    if (a[key] > n || c[key] > m) return "inconsistent counts";
    const ra = a[key] / n, rc = c[key] / m;
    const p = (a[key]+c[key]) / (n+m);
    const noise = Math.sqrt(p * (1-p) * (1/n + 1/m));
    const drop = key === "failed" ? rc-ra : ra-rc;
    const limit = key === "card" ? 0.02 : key === "failed" ? 0.005 : ra * 0.1;
    if (drop > limit && drop > 4 * noise) return "regression " + key;
  }
  return "";
}

export async function review(db, time = now()) {
  const slot = Math.floor(time / 300);
  const state = await db.prepare("SELECT phase, ends FROM experiments WHERE phase='ac' AND status='live'").first();
  if (!state) return;
  const { phase } = state;
  if (time >= state.ends) {
    await db.prepare("UPDATE experiments SET status='closed', reason='scheduled end' WHERE status='live' AND phase=?").bind(phase).run();
    return;
  }
  // Leave at least 10 minutes for the recap and share sheet to finish.
  const { results } = await db.prepare(`SELECT arm, sum(seen) seen, sum(card) card, sum(any_tap) any_tap,
    sum(preview) preview, sum(action) action, sum(failed) failed
    FROM counts WHERE phase=? AND slot < ? GROUP BY arm`).bind(phase,slot-2).all();
  const reason = harm(results);
  const queries = [db.prepare("INSERT OR IGNORE INTO reviews(slot,phase,summary,decision) VALUES(?,?,?,?)")
    .bind(slot,phase,JSON.stringify(results),reason || "observe")];
  if (reason) queries.push(db.prepare("UPDATE experiments SET status='paused', reason=? WHERE status='live' AND phase=?").bind(reason,phase));
  await db.batch(queries);
}
