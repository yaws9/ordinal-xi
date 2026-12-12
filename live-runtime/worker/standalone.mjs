// Standalone Cloudflare Worker entry (no ChatGPT Sites layer).
// - Static atlas files are served by Workers Static Assets before this code runs;
//   only /api/* reaches the Worker (see wrangler.jsonc run_worker_first).
// - The cron trigger wakes the feed every 15 minutes. refresh() consults the stored
//   nextAttempt from cadence.mjs, so a quiet tick costs one R2 read and no provider call.
import {liveRoute,refresh} from './live.mjs';

export default {
  async fetch(request, env) {
    const live = await liveRoute(request, env, {publicMode: true});
    if (live) return live;
    if (env.ASSETS) return env.ASSETS.fetch(request);
    return new Response('Not found', {status: 404});
  },
  async scheduled(controller, env, ctx) {
    ctx.waitUntil(refresh(env, controller.scheduledTime).then(result => {
      // Visible in Workers Logs; only failures need attention.
      if (result.error) console.error(JSON.stringify({event: 'refresh', ...result}));
      else console.log(JSON.stringify({event: 'refresh', ...result}));
    }));
  },
};
