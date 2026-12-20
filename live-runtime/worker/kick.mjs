// GitHub runs scheduled workflows late or not at all (20 Dec 2026: nothing from 16:20 to 19:50 UTC),
// and the health check that restarts the season simulation is itself a scheduled workflow. The
// Worker's cron runs every 5 minutes: when the published simulation is over 150 minutes old it asks
// GitHub to run season-sim.yml, at most once every 30 minutes. Needs the secret GH_DISPATCH_TOKEN
// (fine-grained token, this repository only, permission "Actions: read and write"); without it,
// nothing happens.
const REPO = 'yaws9/ordinal-xi', STATE = 'state/kick.json', MIN = 60000;
export async function kickSimulation(env, now = Date.now()) {
  if (!env.GH_DISPATCH_TOKEN || !env.BUCKET) return {skipped: 'no_token'};
  // Once per token: a harmless read proves the token works (status shown in /api/db/status).
  const st0 = await env.BUCKET.get(STATE).then(o => o ? o.json() : {}).catch(() => ({}));
  if (!st0.checked) {
    const c = await fetch(`https://api.github.com/repos/${REPO}/actions/workflows/season-sim.yml`, {headers: {authorization: 'Bearer ' + env.GH_DISPATCH_TOKEN, accept: 'application/vnd.github+json', 'user-agent': 'ordinal-xi-worker'}});
    await env.BUCKET.put(STATE, JSON.stringify({...st0, checked: now, tokenStatus: c.status}));
  }
  const sim = await env.BUCKET.head('sim/203.json');
  const age = sim ? now - sim.uploaded.getTime() : Infinity;
  const st = await env.BUCKET.get(STATE).then(o => o ? o.json() : {}).catch(() => ({}));
  if (st.at && now - st.at < 30 * MIN) return {skipped: 'recent_kick'};   // every run costs ~5 Actions minutes
  // A result already in the live Elo that a published simulation still plays: rerun now, so a
  // finished match reaches the season odds, Match Impact and The Daily within ~15 minutes.
  // Cheap first: only when the live Elo changed after the last simulation are the files read.
  const elo = await env.BUCKET.head('football/live-elo.json');
  const newer = elo && sim && elo.uploaded.getTime() > sim.uploaded.getTime();
  const stale = age >= 150 * MIN ? ['age'] : newer ? await staleFinals(env.BUCKET).catch(() => []) : [];
  if (!stale.length) return {skipped: 'fresh', ageMin: Math.round(age / MIN)};
  const r = await fetch(`https://api.github.com/repos/${REPO}/actions/workflows/season-sim.yml/dispatches`, {method: 'POST',
    headers: {authorization: 'Bearer ' + env.GH_DISPATCH_TOKEN, accept: 'application/vnd.github+json', 'user-agent': 'ordinal-xi-worker', 'content-type': 'application/json'},
    body: JSON.stringify({ref: 'main'})});
  const prev = await env.BUCKET.get(STATE).then(o => o ? o.json() : {}).catch(() => ({}));
  await env.BUCKET.put(STATE, JSON.stringify({...prev, at: now, status: r.status, ageMin: Math.round(age / MIN), reason: stale.slice(0, 5)}));
  return {kicked: r.status, ageMin: Math.round(age / MIN), reason: stale.slice(0, 5)};
}

const LEAGUES = [39, 140, 135, 78, 61, 94, 88, 144, 203, 197];
export async function staleFinals(bucket) {
  const live = await bucket.get('football/live-elo.json').then(o => o && o.json());
  const done = new Map();
  for (const a of live?.clubs?.applied || []) { const [day, h, w, gh, ga] = String(a.fingerprint).split('|'); done.set(h + '|' + w, {day, s: gh + '-' + ga}); }
  const out = [];
  for (const l of LEAGUES) {
    const s = await bucket.get('sim/' + l + '.json').then(o => o && o.json()).catch(() => null);
    if (!s) continue;
    const t = new Map(s.teams.map(x => [x.providerId, x]));
    for (const [h, a, date] of s.fixtures || []) {
      const H = t.get(h), A = t.get(a), f = H?.archiveId && A?.archiveId && done.get(H.archiveId + '|' + A.archiveId);
      if (f && Math.abs(Date.parse(f.day) - Date.parse(String(date).slice(0, 10))) <= 2 * 864e5) out.push(`${l}:${H.name} ${f.s} ${A.name}`);
    }
  }
  return out;
}
