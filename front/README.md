# ordinalxi.com front door (temporary)

The domain was registered on 19 Dec 2026 in the Cloudflare account of ordinalxi.football@gmail.com,
while the site (Worker `ordinal-xi`, R2, D1, cron, secrets) runs in the yaws99 account. A custom
domain can only point at a Worker of its own account, so the Worker `ordinalxi-front` in the domain's
account forwards every request to https://ordinal-xi.yaws99.workers.dev (www → apex 301; share-card
meta URLs rewritten to ordinalxi.com). Source: front/index.mjs (deployed from the dashboard API).

Cost: every request counts on the front account's Workers plan (Free: 100k/day).

To remove it (Cloudflare allows moving a registration when it is more than 10 days old: from 30 Dec 2026).
The move deletes every setting of the old zone, so note them first. Quiet hour, no video or match running.
1. Front account: write down all DNS records, the Email Routing rules (contact@), and the site
   verification TXT records. Check that DNSSEC is off and the registrant email is verified.
2. yaws99 account: add ordinalxi.com as a website (Free plan). Enter the same records, except those that
   point at `ordinalxi-front`.
3. Front account: Domain Registration > Manage Domains > ordinalxi.com > Configuration > Move domain, with
   the account id of yaws99. Accept in the yaws99 account (within 5 days).
4. When the new zone is active: Workers > ordinal-xi > Settings > Domains & Routes > Add custom domain
   `ordinalxi.com`. Doing it in the dashboard keeps the CI token without zone rights. Run one deploy and
   check that the domain stays attached.
5. Same zone: a proxied `www` record plus a Redirect Rule www > https://ordinalxi.com (301, keep path and
   query); "Always Use HTTPS" on; Email Routing for contact@ again, its destination address confirmed.
6. Check: home, a club page, /api/, www, http, a share card (og:image on ordinalxi.com), a test mail to
   contact@, Search Console. Run data-audit and mobile. Only then delete `ordinalxi-front` and `front/`.
Going back before step 6: nothing to undo in the code; the site still answers on its workers.dev address.
