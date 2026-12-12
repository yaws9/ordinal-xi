# Adaptive feed and provisional live Elo

Feed is deployed with an existing hourly cloud schedule; exact permanent archive rebuild is not automated.

- Target competitions: Premier League 39, La Liga 140, Serie A 135, Bundesliga 78, Ligue 1 61, Süper Lig 203, Champions League 2, Europa League 3, Conference League 848. Senior national competition allowlist in cadence.mjs must be checked against the account's provider catalogue before activation.
- Four or more active target matches: 15 minutes when budget permits; one to three: 20 minutes. Quiet period: rediscover fixtures hourly, with UTC quota reset. Reserve four requests; when remaining quota cannot support frequency, slow down.
- Existing provider budget remains 88/day. Calls cover all fixtures on one date; optional backfill and fixture discovery consume additional calls. Additional calls are now reserved durably before contacting the provider. Provider 429 stops calls until UTC reset.
- Existing refresh endpoint still needs an unattended 15-minute scheduler. Adaptive nextAttempt prevents every scheduler tick from spending an API request. No scheduler has been activated by this change.
- Completed FT/AET fixtures feed an immutable-baseline replay; duplicate provider fixture IDs replace rather than accumulate. Last seven days are revisited. Older corrections need explicit historical reconciliation.
- GET /api/elo/live returns separately labelled provisional sequential ratings; existing historical ranking pages are unchanged. This is not a faithful replacement for model.py's weekly batching and adaptive home-advantage updates.
- National matches without verified neutral-venue metadata are skipped. Unmapped teams are reported, not guessed. PEN fixtures are excluded, consistent with current archive policy.
- Baseline export currently contains rounded ratings; the complete model state (team/league components, rolling home residuals and week-batch state) is needed for exact incremental parity. Live ledger also needs complete fixtures since baseline; first-run seven-day backfill does not establish that completeness for old national baselines.

Before production activation: export full model checkpoint; import all missing finalized results from checkpoint; resolve provider IDs and national neutral venues; parity-test incremental updates against Python replay; then integrate live rankings into UI and media events, deploy, and attach scheduler. Current change is a tested foundation, not an activated autonomous system.

Validation: node --test live-runtime/worker/cadence.test.mjs live-runtime/worker/live.test.mjs live-runtime/worker/predictions.test.mjs (16 passed).

## Reconciliation update

`build_permanent_manifest.py` exports actual archived match fingerprints and ratings on every site build. The refresh writer compares the previous provisional snapshot on baseline advancement. Same cutoff, every applied match proven, and every rating equal at displayed 0.1 precision are all required for `verified/cleanupEligible`. Any mismatch is retained in R2 audit and reconciliation reports. Audit evidence and the fixture ledger are never destructively deleted; only the active provisional view is rebased. GET `/api/elo/live` and `/live-elo/` expose status. Permanent model rebuilding itself is still the existing Python pipeline, not automatically run by the score Worker.

## 10 December reliability fixes
Optional-date failures are reported separately from current-day status. Failed calls count toward the shared budget. Yesterday is revisited with catch-up work; selected recent dates can be prioritized on the next eligible refresh. Structured error categories distinguish quota, authentication, plan restrictions and timeout. Fixture-day buckets are explicitly UTC; displayed kickoff and update times are local. Unknown team matches include names and dates for review.
