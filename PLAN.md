# Plan

Goal: every number on ordinalxi.com is right, sourced and current. This file lists only work that
spans sessions. When an item is finished, delete it here; sources and details go to `auto-fill-log.md`.
Last updated: 2026-12-26.

## Next
- **Coaches 2026-27, Saudi Arabia and the Americas.** Done when: every match has a coach backed by two
  sources or is listed as open, and `data-audit` is green.

## Dated
- **From 29 Dec 2026:** move ordinalxi.com to the site's Cloudflare account and remove the front Worker
  (`front/README.md`; the owner confirms in both accounts). Done when: the domain answers without `front/`.
- **1 Jan 2027:** monthly archive rebuild. Done when: `data-audit` is green after `season-sim` has run,
  and no coach change was lost (compare `changes.json` before and after).
- **After 3 Jan 2027:** decide on model v5 by the rule on `/method/#next-model` (written 25 Dec 2026). First:
  list the candidates publicly, and let `tools/evaluate.py` report cups and top five for 2015-2023 alone.

## Later
- **League matches missing in 30 leagues:** the archive has no domestic matches between Oct 2025 and Jun 2026
  for every followed league outside the bigger ones (Sweden, Scotland, Austria, Greece, Poland, Argentina...),
  so their Elo skips most of a season. `web/coverage/` shows it as "may be the season break". Needs a results
  source and the owner's decision.
- Ideas from the reviews of 26 Dec 2026, not started, the owner decides: "what changed for my club this week"
  (title chance after a win, draw and defeat in the next match, most useful rival slips; proposed as the next job), one club in two different years, a daily
  summary for favourites, a club's ten strongest periods, visitor statistics (needs a change to the privacy page).
- Süper Lig coach history 1980-2010 has gaps.
- `README.md`, `DEPLOY.md` and `live-runtime/worker/AUTOMATIC_UPDATES.md` describe old schedules and quotas.

## Open, no source yet
- Bristol Rovers, 1 Dec 2026: an interim trio, no single head coach named.
- KV Mechelen, 13 Dec 2026: two interim coaches, credited to Vanderbiest.
