import {kickSimulation} from './kick.mjs';
// Standalone Cloudflare Worker entry.
// - Static atlas files are served by Workers Static Assets before this code runs;
//   only /api/* reaches the Worker (see wrangler.jsonc run_worker_first).
// - The cron trigger wakes every 5 minutes. planner.mjs decides whether a provider
//   request is due, so most wakes cost one R2 read and no provider call.
import {liveRoute,refresh} from './live.mjs';
import {dbRoute} from './api-db.mjs';
import {withShareCard} from './share.mjs';

// Old team addresses (/team/?type=clubs&id=...) move permanently to the readable ones
// (/teams/<slug>/, /nations/<slug>/) when such a page exists; year and language carry over.
let slugs = null;
export async function readableAddress(request, env) {
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.pathname !== '/team/' || !url.searchParams.get('id')) return null;
  try {
    slugs ??= await (await env.ASSETS.fetch(new Request(url.origin + '/slugs.json'))).json();
  } catch { return null; }
  const type = url.searchParams.get('type') === 'nations' ? 'nations' : 'clubs';
  const slug = slugs?.[type]?.[url.searchParams.get('id')];
  if (!slug) return null;
  const to = new URL((type === 'clubs' ? '/teams/' : '/nations/') + slug + '/', url.origin);
  for (const k of ['year', 'lang']) if (url.searchParams.get(k)) to.searchParams.set(k, url.searchParams.get(k));
  return Response.redirect(to.toString(), 301);
}

export default {
  async fetch(request, env) {
    const db = await dbRoute(request, env);
    if (db) return db;
    const live = await liveRoute(request, env, {publicMode: true});
    if (live) return live;
    if (env.ASSETS) {
      const moved = await readableAddress(request, env);
      if (moved) return moved;
      return withShareCard(request, await env.ASSETS.fetch(request), env);
    }
    return new Response('Not found', {status: 404});
  },
  async scheduled(controller, env, ctx) {
    ctx.waitUntil(kickSimulation(env, controller.scheduledTime).then(r => { if (r.kicked) console.log(JSON.stringify({event: 'kick-sim', ...r})); }).catch(() => {}));
    ctx.waitUntil(refresh(env, controller.scheduledTime).then(result => {
      // Visible in Workers Logs; idle wakes are not logged.
      if (result.cached && !result.error) return;
      if (result.error) console.error(JSON.stringify({event: 'refresh', ...result}));
      else console.log(JSON.stringify({event: 'refresh', ...result}));
    }));
  },
};
