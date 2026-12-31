# Plan

Goal: every number on ordinalxi.com is right, sourced and current. This file lists only work that
spans sessions. When an item is finished, delete it here; sources and details go to `auto-fill-log.md`.
Last updated: 2026-12-31.

## Next
- **Coaches 2026-27, USA and Canada, Brazil, Argentina** (Saudi Arabia and Mexico done 28 Dec, Egypt 31 Dec).
  Brazil: the departure lists are in `auto-fill-log.md` (31 Dec); the names and first matches of the successors are still needed. For MLS only
  Wikipedia was found so far: a second source is needed. Done when: every match has a coach backed by two
  sources or is listed as open, and `data-audit` is green.

## Dated
- **1 Jan 2027:** monthly archive rebuild. Done when: `data-audit` is green after `season-sim` has run,
  no coach change was lost (compare `changes.json` before and after), and the four Egyptian games of 14-16 Dec in
  `verified-current-results.csv` (ZED, Al Qanah, El Gouna, Al Mokawloon at home) are on the site with their coaches.
- **From 1 Jan 2027, record after the first match:** Lecce Calabro, NEC Titz (10 Jan), Club Brugge Alfred Schreuder,
  Çorum FK Dejan Stanković, Bristol City Aaron Ramsey (1 Jan), Oxford United Michael Appleton (interim, not yet confirmed),
  Toluca Diego Alonso, Tigres Tiago Nunes. No name yet: Kasımpaşa, Dundee, Ipswich, Lommel.
- **After 3 Jan 2027:** decide on model v5 by the rule on `/method/#next-model` (written 25 Dec 2026). First:
  list the candidates publicly, and let `tools/evaluate.py` report cups and top five for 2015-2023 alone.

## Later
- **League matches missing in 30 leagues:** the archive has no domestic matches between Oct 2025 and Jun 2026
  for every followed league outside the bigger ones (Sweden, Scotland, Austria, Greece, Poland, Argentina...),
  so their Elo skips most of a season. `web/coverage/` shows it as "may be the season break". Needs a results
  source and the owner's decision.
- Ideas from the reviews of 26 Dec 2026, not started, the owner decides: one club in two different years, a daily
  summary for favourites, a club's ten strongest periods, visitor statistics (needs a change to the privacy page).
- Süper Lig coach history 1980-2010 has gaps.
- `README.md`, `DEPLOY.md` and `live-runtime/worker/AUTOMATIC_UPDATES.md` describe old schedules and quotas.

## Open, no source yet
- Bristol Rovers, 1 Dec 2026: an interim trio, no single head coach named.
- KV Mechelen, 13 Dec 2026: two interim coaches, credited to Vanderbiest.
- Atlas, 18 and 26 Jul 2026 (Omar Flores, interim, Wikipedia only); Toluca, 3 and 6 Dec 2026 (no report naming the coach).
- Mexico, Apertura 2026 quarter-finals: Toluca v Atlas and Leon v Cruz Azul (4 games, late Nov) are not in the archive;
  they are older than the league's last archived match, so the live feed does not add them. Needs two sources and a rebuild.
- Abou Qir, 19 Oct 2026: coach on the day unknown (Abdel Ati left 15 Oct, Shaaban announced 18 Oct).
- Oxford United, 29 Dec 2026 at Bromley: assistants Hackett and Price led the team, one source; credited to Ramsey.
- National Bank of Egypt and El Gouna: Ayman El Ramadi (about 28 Dec) and Alaa Abdel Aal (about 29 Dec) left; no confirmed successor.
