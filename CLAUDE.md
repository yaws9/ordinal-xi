# Ordinal XI

Elo ratings for football clubs and national teams since 1976, live scores, season simulation.
Static site in `web/` plus a Cloudflare Worker (`/api/*`, 5-minute cron). Public: https://ordinalxi.com.

The owner's general working rules are in his own `~/.claude/CLAUDE.md`; this file holds only what is
specific to Ordinal XI and wins where the two differ. Cloud sessions and scheduled runs may not load
his file. For them: write to him in short, plain Turkish, change only what was asked, verify by
running, and close with at most 6 lines (changed, how verified, still open, needed from him).

Code, comments and commit messages are in English. The repository is public: no keys, tokens or
personal data in files, issues or commits.

## Read first
- Work that spans sessions, what is left and when: `PLAN.md` (update it when you finish or find something)
- Filling results and coaches, accepted sources, coach spells: `tools/DATA-AGENT.md`
- Investigating a failed audit: `.claude/agents/data-auditor.md`
- Videos: `media/docs/` and the other files in `.claude/agents/`
- Past data decisions and their sources: `auto-fill-log.md`
- `README.md`, `DEPLOY.md` and `AUTOMATIC_UPDATES.md` hold history; their schedules and quotas are
  partly out of date. Where they differ from code or workflows, the code is right.

## Data flow
1. **Archive (Python, monthly).** Two public files (`games.parquet`, `results.csv`) plus the result
   CSVs listed in `results_archive.py` → `model.py`, `competitions.py` → `web/clubs-<year>.json`,
   `web/matches/`, `web/history/`, `web/cups/`. `tools/rebuild_archive.sh` runs the whole chain.
2. **Coaches.** `web/coach-data/teams/<id>.json` maps a match's *row number* in
   `web/matches/clubs/<id>.json` to a coach key. Sourced spells in `coach-merges.json` win over it;
   changes after the archive date live in `web/coach-data/changes.json`.
3. **Bridge.** `build_cloudflare.py` copies archive ratings and match fingerprints into the Worker.
4. **Live (Worker).** The cron calls API-Football as `planner.mjs` decides; `live.mjs` stores days in
   R2 and fixtures in D1; `live-elo.mjs` replays finals after the archive date on top of the archive.
5. **Simulation and The Daily.** `season-sim.yml` (every 2 h) runs `tools/simulate.mjs`, then
   `tools/daily.mjs`, and writes to R2. No commit, no deploy.
6. **Back to 1.** The rebuild exports live finals to `provider-results.csv`, so they become permanent.

The domain ordinalxi.com is a custom domain of the Worker (dashboard: Domains & Routes), not in the config.

## Commands
```bash
npm ci && python3 -m pip install -r media/requirements.txt
npm test                              # Worker tests + media tests
python3 build_cloudflare.py           # after any change to archive ratings or matches; commit its output
python3 tools/merge_coaches.py        # after editing coach-merges.json; safe to repeat
node tools/audit.mjs                  # data audit, reads the live site
tools/rebuild_archive.sh live.json    # full rebuild; duckdb==1.3.2, needs the live site
```
Build and quality gate, always on a fresh copy (`build_seo.py` rewrites tracked HTML):
```bash
rm -rf /tmp/oxi && cp -r . /tmp/oxi && cd /tmp/oxi && python3 tools/build_history_rankings.py && \
  python3 tools/build_seo.py && node tools/qa.mjs
```

## Do not edit by hand
| Files | Made by |
|---|---|
| `web/clubs-*.json`, `web/nations-*.json`, `web/meta.json`, `web/matches/`, `web/history/` | `model.py` |
| `web/cups/*/results.json` | `competitions.py` |
| `web/coverage/index.html` | `coverage.py` |
| `web/coach-data/` except `changes.json` | `tools/merge_coaches.py`, `coach_rankings.py`, rebuild |
| `web/method/backtest.json`, `experiments.json`, `basic-elo.json` | `tools/evaluate.py`, `tools/basic_elo.py` |
| `web/peaks-clubs.json` | `tools/build_peaks.py` |
| `ratings.mjs`, `permanent.mjs`, `verified-results.mjs` in `live-runtime/worker/` | `build_cloudflare.py` |
| `live-runtime/worker/coverage-ends.mjs` | `tools/build_coverage.py` |
| `provider-results.csv`, `club-splits.csv` | rebuild tools; delete a wrong row, never invent one |
| `web/teams/`, sitemap, cards, Ordinal Index files | deploy; ignored by git |

Use `tools/add_results.mjs` for `manual-results.mjs` and `tools/add_coach_change.mjs` for
`changes.json`; both are dry runs without `--write`. Never change a key in `slugs.json`: public
addresses depend on it.

## Proof rule
- Never guess a score, date or coach. No proof means the field stays empty and the gap is reported.
- Two independent sources for each coach spell, and for each score unless the source passes the
  overlap test in `tools/DATA-AGENT.md`. Store the URLs with the entry.
- The same coach before and after a gap does not prove he was in charge in between.
- A claim on the site (accuracy, records) needs a script that reproduces it from the repository.

## Done means
| Change | Passes when |
|---|---|
| Worker or tool code | `npm test`; a fixed bug has a test in `live-runtime/worker/*.test.mjs` |
| Site page or script | quality gate above, then the page opened on a phone width (390 px) in TR and EN |
| Match, score or Elo data | `npm test`, then `data-audit` green; a new class of data error has a check in `tools/audit.mjs` |
| Coach data | `python3 tools/merge_coaches.py`, the club's coach list read back, then `data-audit` green |

## Publish and check
1. Commit, `git fetch && git rebase origin/main` (a scheduled data agent also pushes), run the tests.
2. `git push origin HEAD:main` **publishes the site**: `test-and-deploy` runs tests, build, `qa.mjs`,
   then deploys. So show the owner what changes and wait for his yes before every push. Standing
   approval exists only for the scheduled data-fill task (sourced data and the fixes it needs) and the
   repository's own workflows. Never force-push or rewrite pushed history.
3. `data-audit`, `mobile` (with `consistency.mjs`) and `layout-shift` then run on the live site.
   Wait for all of them; a green deploy alone is not proof.
4. Open the changed page or `/api/...` answer on the live site and compare it with what was intended.
5. `health.yml` and the audit open an issue on failure and close it on recovery. GitHub skips most of
   the 30-minute health runs, so an open issue can be hours old: check the feed before acting on it.

After an archive rebuild the audit can fail on "Records agree with the live Elo" until `season-sim`
has rewritten The Daily. Run `season-sim`, then `data-audit`, before looking for a bug.

## Known traps
- **Row numbers move.** Changing match rows without `tools/remap_coach_rows.py` puts coaches on the
  wrong matches. Use `rebuild_archive.sh`, not single steps.
- **CSV fixes wait for a rebuild.** Correcting a source CSV changes nothing on the site until then.
- **The rebuild carries the last coach forward** for up to 60 days, so an unrecorded change stays wrong.
- **Namesakes and aliases** (Aris, Rapid, Dundee / Dundee United) count a match twice or for the
  wrong club. Name matching is only in `live-elo.mjs` (`aliases`, `lookupClub`); add a test.
- **R2 day files hold only the followed leagues**; all other fixtures are in D1. Code that reads only
  the day file misses matches in play.
- **D1 free plan: 5 million rows read a day.** No joins over whole tables per request; the live feed
  must keep working when D1 refuses.
- **API-Football's per-minute limit** is hit even at low use. One `provider_rate_limited` is not an outage.
- **Match row field 9 is the inter-league flag**, not penalties. Shoot-outs never count for Elo.
- **Requests are limited to 100,000 a day** (Workers Free). Crawlers on `?id=` addresses once used them up
  (28-29 Dec 2026: HTTP 429); a WAF rule and `robots.txt` hold them back. Check both before blaming code.
- **Cloud sessions** may not reach the live site: use a browser or the `fetch-data` workflow.
