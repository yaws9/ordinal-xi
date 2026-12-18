# Elo Atlas
Historical club and men's national-team rankings. The static website source is in web/.
To rebuild everything (Elo, match files, coach tables, worker data), run tools/rebuild_archive.sh
[live-elo.json]; it downloads both public sources and needs duckdb==1.3.2. The archive-rebuild
workflow does this monthly: finals the live Elo applied (GET /api/elo/live) are written to
provider-results.csv first, so they become permanent and the live baseline moves forward.
Coach tables follow rows by fingerprint (tools/remap_coach_rows.py). Verified 2026-12-18: the
rebuild reproduces the published archive (every rating within 0.1).
The model alone: python model.py games.parquet results.csv.
Inputs are schochastics/football-data (data/results/games.parquet, ODC-By 1.0)
and martj42/international_results (results.csv, CC0). Source files are supplied separately.
Archive season completeness, neutral venues, official rounds, promoted clubs, withdrawn fixtures and national competition eligibility need further reconciliation.
The prototype groups results by calendar week. Club identifiers and countries follow the source.
National team names follow the source. Only matches labelled Friendly are filtered as friendlies.
Club international venue bonus is zero pending venue enrichment. Domestic records use the host designation in the source.
Snapshots show the last completed weekly batch within each archive year. Most recent snapshots use available results.
The match scenario uses the rounded snapshot and is a calculator; there is no live provider integration.

Interface locales: en, tr, es, fr, ar (RTL), pt, de, it, nl. Rankings and profiles use country flags from Flagpedia’s public-domain PNG collection (https://flagpedia.net/download/images). The club board groups active clubs by football confederation and includes the cup participants stored in each snapshot.

Historical estimates use stored pre-match expected scores. The annual draw rate
is fitted from the prior ten calendar years in that mode, with 26/100 prior.
Draw = 4 * annualRate * E * (1-E); win = E - draw/2. Results follow the archive's
extra-time convention; not betting odds or previously published predictions.
web/fixtures.json accepts a list of {mode,league,kickoff,home,away,preMatchExpectedHome,
preMatchDrawRate}. Capture both probability inputs before kickoff and preserve
them when live scores update. An empty list indicates the feed is not connected.

National-team Elo updates use K=32 with a ±20 cap per match before weekly accumulation.
Coach tables use a common score for clubs and national teams: 12 times the difference
between the match outcome (1, 0.5, or 0) and the stored pre-match Elo expectation.
Match details also show the team's actual Elo change.

To replay just the national ratings, use `python model.py --nations-only results.csv`
followed by `python competitions.py --nations-only results.csv` and `python coach_rankings.py`.
If the match rows or their order change, rebuild coach assignments before generating rankings.

### Rebuild coach pages

After generating the Elo match archive, run `python build_coaches.py games.csv manager_appearances.csv openfootballbase_directory` with DuckDB installed. The inputs are the Transfermarkt games table, Fjelstul World Cup manager appearances and the extracted OpenFootballBase data release. Rebuild after changing the match files because the assignment tables refer to their row positions. Source links and attribution appear in `web/coach-data/SOURCES.txt`.

The club rebuild joins club-results-update.csv with the historical parquet on dated fixture identities. This supplement includes final scores from the dcaribou/transfermarkt-datasets games archive, OpenFootball 2026/27 English, Dutch and Portuguese league results, and the Turkish Football Federation's dated Süper Lig fixture pages (rounds 1–13). Coverage ends on different dates in each league. Site match histories and league pages display recorded results only.

https://github.com/dcaribou/transfermarkt-datasets
https://github.com/openfootball/football.json
https://www.tff.org/Default.aspx?pageID=198

The 2026 UEFA club competition results in uefa-results-2026.csv cover the spring conclusion of 2025/26 and the completed 2026/27 qualifiers and league-phase rounds through 26 November. Scores and tie-breaks are drawn from UEFA's results lists. The cup archive shows the match and shootout scores separately. Shootouts follow the historical Elo exclusion rule.

- Champions League: https://www.uefa.com/uefachampionsleague/news/029c-1e9a2f63fe2d-ebf9ad643892-1000/ · https://www.uefa.com/uefachampionsleague/news/02a6-20e5a8be4e63-ae971c582f8c-1000/ · https://www.uefa.com/uefachampionsleague/news/02a8-2174c9e9019d-f909a77bd77a-1000/
- Europa League: https://www.uefa.com/uefaeuropaleague/news/029c-1e9ad67620f2-05c31d01f0f4-1000/ · https://www.uefa.com/uefaeuropaleague/news/02a6-20e5db0029dd-8241a8d00925-1000/ · https://www.uefa.com/uefaeuropaleague/news/02a8-2174cafa5bb6-82bbc20c9b92-1000/
- Conference League: https://www.uefa.com/uefaconferenceleague/news/029c-1e9ad66c8169-aaecb38941a7-1000/ · https://www.uefa.com/uefaconferenceleague/news/02a6-20e5e911587f-cc10425958b3-1000/ · https://www.uefa.com/uefaconferenceleague/news/02a8-2174cb200f25-b94693ddff4e-1000/

Tier-two results in tier-two-results.csv are 2026/27 regular-season finals.
Turkey: Turkish Football Federation, https://www.tff.org/Default.aspx?pageID=142 .
England: Cornerflick, season results, https://cornerflick.com/football/leagues/championship/results (CC BY 4.0). Elo Atlas maps names to archive IDs and recalculates Elo.
Run python coverage.py after rebuilding coach assignments to update the public archive coverage page and CSV.

Historical English second-tier scores from Sean Elvidge's England League Results (https://github.com/seanelvidge/England-football-results, compilation CC BY 4.0). Elo Atlas applies its own club identifiers and ratings. The model uses second-tier games from 1950 and the site displays years from 1976. Historical Turkish second-tier scores come from TFF's 2024/25 and 2025/26 regular-season fixture archives; the 2025/26 final matchday dates were checked against the published programme. The Belgian top tier uses the historical parquet, recent scores in dcaribou/transfermarkt-datasets, and Cornerflick 2026/27 scores (CC BY 4.0, https://cornerflick.com/football/leagues/belgian-pro-league/results).

England's tiers three and four use the same Sean Elvidge match archive (CC BY 4.0), with results since 1950. The site displays calendar snapshots from 1976. Turkish second-tier rounds recovered from the federation's 2021/22, 2022/23 and 2023/24 archives are partial. Additional national-league pages use schochastics/football-data (ODC-By 1.0); coverage dates vary by league. See https://www.tff.org/default.aspx?pageid=563 and https://github.com/schochastics/football-data .

The 2026 league backfill is in league-results-2026.csv. Cornerflick results are attributed per row (CC BY 4.0); Ligue 1 dates and scores are cross-checked from UniqueScores, FootyPulse and the official Ligue 1 report for Lyon–Monaco. league-audits-2026.csv records the source windows verified against the imported fixtures. The coverage page counts actual archive games and shows documented source windows separately from unverified seasons.

Run python cup_standings.py to rebuild the active UEFA league-phase tables. They are calculated from UEFA's published 2026/27 results and include 36 teams per cup. The Libertadores archive joins the historical data with 2025 knockout scores from TyC Sports and 2026 scores from Guía Gol, Es Mi Obsesión (shootouts) and the Brazilian FA's final report. Recent Ligue 1 coach spells and Libertadores coaching appointments are attributed in verified-coach-matches-2026.csv.


Cup pages open with model Elo, from the latest archived weekly snapshot for the selected calendar year. Run `python competitions.py games.parquet results.csv` after rebuilding the snapshots to refresh the match and power tables. The current UEFA cups restrict their Elo table to the 36 league-phase participants. Earlier years and the other cups use participants observed in that calendar year's cup archive. Domestic league rankings use the last recorded league membership within 120 days of that league's latest archived result in the selected snapshot.

The MLS and A-League Men results supplement uses Cornerflick's season exports, CC BY 4.0, with the URLs in league-results-2026.csv. The MLS source label “Angola” was reconciled to LA Galaxy (see the official Galaxy match report for 7 November); two shootouts are outside the Elo archive. UEFA 2026/27 league-phase match coaches are sourced from the official full-time reports, and additional domestic coach links are sourced from Cornerflick's individual match line-ups. Match-specific sources are in verified-coach-matches-2026.csv.

### Priority archive backfill and season checks

The Coverage page lists calendar-year coach gaps for the European Cup /
Champions League, Premier League, La Liga, Bundesliga, Serie A, Ligue 1 and
Süper Lig from 1976. A season's source coverage is recorded separately from
the number of fixtures already in the Elo archive. The downloadable exception
list retains mismatched dates, score conventions and unresolved club identities.

Sources for this backfill are stored per fixture in historical-results-backfill.csv,
including the official UEFA match pages and TFF derby report, OpenFootball's
public-domain football.json results, and the Cornerflick results exports
(CC BY 4.0, data by Cornerflick). The checked season windows and source counts
are in priority-source-audits.csv. Some domestic exports cover a partial season.
Source URLs, match dates and final scores are preserved, with club names and
competition labels mapped to Elo Atlas identities.

Verified historical corrections are keyed to the exact fixture in
verified-fixture-replacements.csv. Five 2025/26 Spanish league matches listed
under Elche Ilicitano in the source belong to Elche CF. UEFA extra-time goals
are included in the final score; shootouts are recorded separately and follow
the archive's exclusion rule for Elo. Match-day coaches from UEFA team sheets
are in verified-coach-matches-historical.csv and the current-year file.

- https://www.uefa.com/uefachampionsleague/history/
- https://github.com/openfootball/football.json
- https://cornerflick.com/data
- https://creativecommons.org/licenses/by/4.0/
- https://www.laliga.com/en-GB/match/temporada-2025-2026-laliga-ea-sports-elche-cf-real-betis-1

### UCL coach reconciliation, 2 December 2026

The reviewed batch `ucl-coach-backfill-2026-12-02.json` adds 52 match-side
coach assignments, with per-row sources. Played fixtures in the stored
2007/08–2026/27 seasons now have both coaches, through the archive's existing
25 November 2026 cutoff. This does not certify coverage of future fixtures.
Touchline replacements include Mutlu Topçu (Beşiktaş–Liverpool, 24 October
2007) and Aitor Karanka (Real Madrid–Ajax, 27 September 2011).

`apply_verified_cup_coaches.py batch.json` applies exact reviewed additions
to existing built profiles, club match assignments and cup indexes, persists
the full-rebuild CSV overrides, and rebuilds coach ranking statistics. It
rejects conflicting existing assignments and is idempotent. Run coverage.py
afterwards. Fixture dates, scores and team Elo values are unchanged.

The downloadable champions-league-missing-coaches.csv includes pre-1976
and penalty-shootout fixtures, excluding documented awarded results. Its
full archive total can differ from the UEFA-matched season audit, which
excludes additional fixtures missing from UEFA's source listing. Remaining
date and status discrepancies are still listed in champions-league-review.csv.

### Ordinal XI visual identity
The platform uses the approved stadium-arch XI emblem in `web/brand/ordinal-xi.png`.
Shared design tokens, responsive layouts and RTL styles are in `web/ordinal.css`.
Cormorant Garamond headings, Source Sans 3 interface text and Noto Sans Arabic
are self-hosted in `web/fonts/`, with their SIL Open Font License notices.
All HTML pages and Python page templates load the shared brand assets.
The legacy localStorage keys and existing site URL remain stable so saved
favorites and links survive the visual rebrand. No result or Elo dataset changes.

### Automatic live feed (2026-12-05)

The site now uses a server Worker and R2 (`BUCKET`) for API-Football snapshots.
`API_FOOTBALL_KEY` is a production secret, never a browser input. `/api/fixtures`
refreshes today's UTC fixtures at most once per 20 minutes across all visitors.
A conditional R2 write reserves the attempt before calling the provider; failures
retain last-good data and are throttled. Local budget is 88 requests/day (provider
account is shared; external calls also consume its 100/day free allowance).
Every three hours one of the preceding seven UTC dates is revisited, including
postponements and corrected scores. Snapshots are retained in R2 by date.
`POST /api/fixtures/refresh` is the cloud-schedule writer. This endpoint relies on
the existing owner-private Sites access boundary; review writer authorization
before making the site public. No secrets belong in scheduled task prompts.

The live page polls the shared endpoint every minute; this does **not** mean the
provider refreshes every minute. It shows source update time and stale/errors.
Results in the live feed do not yet rebuild historical Elo/coach rankings. Those
remain generated by the historical Python pipeline. In-progress scores are never
silently treated as final Elo results.

Build: install dependencies in `live-runtime` using the Sites installer, then run
`python3 build_live_runtime.py` from the repository root. This preserves existing
Python-generated static files under `web`, copies them to the server build's
client assets, and adds the Worker output. Do not deploy as a static-only site.
Tests: `node --test live-runtime/worker/live.test.mjs`.

### Team profiles and current results — 11 December 2026

Team match histories now merge finalized cached provider results with the historical rows. `/api/fixtures/team/{clubs|nations}/{archive-id}` reads the shared ledger and latest snapshot without spending API quota. Explicitly verified finals in `web/verified-results.json` remain available even during provider outages; date cells link to their official sources. The initial recovery batch covers all 18 Champions League Matchday 6 finals (8–9 December) and Başakşehir–Fenerbahçe (5 December).

`web/profile-matches.mjs` deduplicates by date, competition, venue and canonical opponent. Exact archived results retain their original Elo and coach assignment. New or corrected results are marked as awaiting calculation; historical Elo charts, form and coach metrics retain their documented archive cutoff. These scores must not be presented as a completed permanent model rebuild. `verified-current-results.csv` is included in the next full rebuild inputs. The historical parquet and national results source are still required for that rebuild.

Validation: `node --test live-runtime/worker/*.test.mjs`; browser preview confirmed Fenerbahçe's LASK and Başakşehir rows and opponent filtering.
