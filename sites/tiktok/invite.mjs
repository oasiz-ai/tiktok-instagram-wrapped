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
    const row = await db.prepare("SELECT phase FROM control WHERE id=1 AND started<=? AND ends>? AND phase IN ('check','live')")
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
  const match = /^(check|live)\.([ab])\.(\d{7,9})\.([a-z_]+)$/.exec(await request.text());
  if (!match || !EVENTS.has(match[4])) return empty(400);
  const [, phase, arm, bucket, event] = match;
  const slot = Number(bucket);
  if (slot > current || slot <= current - 288) return empty(400);
  // The column name is drawn exclusively from EVENTS. Only counters are stored.
  const result = await db.prepare(`INSERT INTO counts (phase, slot, arm, ${event})
    SELECT phase, ?, ?, 1 FROM control WHERE id=1 AND phase=? AND started < ? AND ends > ?
    ON CONFLICT(phase,slot,arm) DO UPDATE SET ${event}=${event}+1`)
    .bind(slot, arm, phase, (slot + 1) * 300, time).run();
  return empty(result.meta.changes ? 204 : 409);
}

// Operational tripwires only. Never pick a winner from sequential peeks.
export function harm(rows) {
  const a = rows.find(row => row.arm === "a");
  const b = rows.find(row => row.arm === "b");
  const n = a?.seen || 0, m = b?.seen || 0;
  if (n + m >= 300 && Math.abs(n-m) > 4.5 * Math.sqrt(n+m)) return "imbalanced assignment";
  if (Math.min(n,m) < 100) return "";
  for (const key of ["card","preview","action","any_tap","failed"]) {
    if (a[key] > n || b[key] > m) return "inconsistent counts";
    const ra = a[key] / n, rb = b[key] / m;
    const p = (a[key]+b[key]) / (n+m);
    const noise = Math.sqrt(p * (1-p) * (1/n + 1/m));
    const drop = key === "failed" ? rb-ra : ra-rb;
    const limit = key === "card" ? 0.02 : key === "failed" ? 0.005 : ra * 0.1;
    if (drop > limit && drop > 4 * noise) return "regression " + key;
  }
  return "";
}

export async function review(db, time = now()) {
  const slot = Math.floor(time / 300);
  const state = await db.prepare("SELECT phase, ends FROM control WHERE id=1").first();
  if (!state || !["check","live"].includes(state.phase)) return;
  const { phase } = state;
  if (time >= state.ends) {
    await db.prepare("UPDATE control SET phase='closed', reason='scheduled end' WHERE id=1 AND phase=?").bind(phase).run();
    return;
  }
  // Leave at least 10 minutes for the recap and share sheet to finish.
  const { results } = await db.prepare(`SELECT arm, sum(seen) seen, sum(card) card, sum(any_tap) any_tap,
    sum(preview) preview, sum(action) action, sum(failed) failed
    FROM counts WHERE phase=? AND slot < ? GROUP BY arm`).bind(phase,slot-2).all();
  const reason = harm(results);
  const queries = [db.prepare("INSERT OR REPLACE INTO reviews(slot,phase,summary,decision) VALUES(?,?,?,?)")
    .bind(slot,phase,JSON.stringify(results),reason || "observe")];
  if (reason) queries.push(db.prepare("UPDATE control SET phase='paused', reason=? WHERE id=1 AND phase=?").bind(reason,phase));
  await db.batch(queries);
}
