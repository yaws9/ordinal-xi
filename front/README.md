# ordinalxi.com front door (temporary)

The domain was registered on 19 Dec 2026 in the Cloudflare account of ordinalxi.football@gmail.com,
while the site (Worker `ordinal-xi`, R2, D1, cron, secrets) runs in the yaws99 account. A custom
domain can only point at a Worker of its own account, so the Worker `ordinalxi-front` in the domain's
account forwards every request to https://ordinal-xi.yaws99.workers.dev (www → apex 301; share-card
meta URLs rewritten to ordinalxi.com). Source: front/index.mjs (deployed from the dashboard API).

Cost: every request counts on the front account's Workers plan (Free: 100k/day).

To remove it (from 29 Dec 2026, Cloudflare allows moving a registration after 10 days):
1. In the yaws99 account add ordinalxi.com as a website (Free plan).
2. In the front account: Registrar → ordinalxi.com → Configuration → Move domain → target account id.
3. Accept in the yaws99 account, then add to wrangler.jsonc:
   "routes": [{ "pattern": "ordinalxi.com", "custom_domain": true }, { "pattern": "www.ordinalxi.com", "custom_domain": true }]
   (the CI token also needs Zone:Read and Workers Routes:Edit for the zone), and delete ordinalxi-front.
