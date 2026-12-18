// Standalone Cloudflare Worker entry.
// - Static atlas files are served by Workers Static Assets before this code runs;
//   only /api/* reaches the Worker (see wrangler.jsonc run_worker_first).
// - The cron trigger wakes every 5 minutes. planner.mjs decides whether a provider
//   request is due, so most wakes cost one R2 read and no provider call.
import {liveRoute,refresh} from './live.mjs';
import {dbRoute} from './api-db.mjs';
import {withShareCard} from './share.mjs';

export default {
  async fetch(request, env) {
    const db = await dbRoute(request, env);
    if (db) return db;
    const live = await liveRoute(request, env, {publicMode: true});
    if (live) return live;
    if (env.ASSETS) return withShareCard(request, await env.ASSETS.fetch(request), env);
    return new Response('Not found', {status: 404});
  },
  async scheduled(controller, env, ctx) {
    ctx.waitUntil(refresh(env, controller.scheduledTime).then(result => {
      // Visible in Workers Logs; idle wakes are not logged.
      if (result.cached && !result.error) return;
      if (result.error) console.error(JSON.stringify({event: 'refresh', ...result}));
      else console.log(JSON.stringify({event: 'refresh', ...result}));
    }));
  },
};
