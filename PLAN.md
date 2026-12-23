# Plan

Goal: every number on ordinalxi.com is right, sourced and current. This file lists only work that
spans sessions. When an item is finished, delete it here; sources and details go to `auto-fill-log.md`.
Last updated: 2026-12-23.

## Next
- **Coaches 2026-27, eight leagues:** Scotland, Austria, Denmark, Switzerland, Poland, Norway, Sweden,
  Czech Republic. Done when: every match has a coach backed by two sources or is listed as open, and
  `data-audit` is green. Then Saudi Arabia and the Americas.

## Dated
- **From 29 Dec 2026:** move ordinalxi.com to the site's Cloudflare account and remove the front Worker
  (`front/README.md`; the owner confirms in both accounts). Done when: the domain answers without `front/`.
- **1 Jan 2027:** monthly archive rebuild. Done when: `data-audit` is green after `season-sim` has run,
  and no coach change was lost (compare `changes.json` before and after).
- **After 3 Jan 2027:** decide on model v5 with `tools/evaluate.py`.

## Later
- Süper Lig coach history 1980-2010 has gaps.
- `README.md`, `DEPLOY.md` and `live-runtime/worker/AUTOMATIC_UPDATES.md` describe old schedules and quotas.

## Open, no source yet
- Bristol Rovers, 1 Dec 2026: an interim trio, no single head coach named.
- KV Mechelen, 13 Dec 2026: two interim coaches, credited to Vanderbiest.
