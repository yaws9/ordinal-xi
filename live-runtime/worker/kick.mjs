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
  if (age < 150 * MIN) return {skipped: 'fresh', ageMin: Math.round(age / MIN)};
  const st = await env.BUCKET.get(STATE).then(o => o ? o.json() : {}).catch(() => ({}));
  if (st.at && now - st.at < 30 * MIN) return {skipped: 'recent_kick'};
  const r = await fetch(`https://api.github.com/repos/${REPO}/actions/workflows/season-sim.yml/dispatches`, {method: 'POST',
    headers: {authorization: 'Bearer ' + env.GH_DISPATCH_TOKEN, accept: 'application/vnd.github+json', 'user-agent': 'ordinal-xi-worker', 'content-type': 'application/json'},
    body: JSON.stringify({ref: 'main'})});
  const prev = await env.BUCKET.get(STATE).then(o => o ? o.json() : {}).catch(() => ({}));
  await env.BUCKET.put(STATE, JSON.stringify({...prev, at: now, status: r.status, ageMin: Math.round(age / MIN)}));
  return {kicked: r.status, ageMin: Math.round(age / MIN)};
}
