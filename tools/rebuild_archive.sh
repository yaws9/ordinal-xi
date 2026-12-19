#!/usr/bin/env bash
# Full archive rebuild: permanent Elo, match files, coach tables and worker data from the public
# sources plus the repo's dated update CSVs. Same result as the original build (verified
# 2026-12-18: every snapshot rating within 0.1). Needs python3 with duckdb==1.3.2.
# Usage: tools/rebuild_archive.sh [live-elo.json]   (live-elo.json: GET /api/elo/live, optional)
set -euo pipefail
cd "$(dirname "$0")/.."
SRC=${SRC:-/tmp/ordinal-sources}; mkdir -p "$SRC"
[ -s "$SRC/games.parquet" ] || curl -fsSL -o "$SRC/games.parquet" https://raw.githubusercontent.com/schochastics/football-data/master/data/results/games.parquet
[ -s "$SRC/results.csv" ] || curl -fsSL -o "$SRC/results.csv" https://raw.githubusercontent.com/martj42/international_results/master/results.csv
# Finals the live Elo already applied become permanent.
if [ -n "${1:-}" ]; then python3 tools/export_provider_results.py "$1" "$SRC/games.parquet"; fi
# Archive IDs holding two clubs: matched rows move to the second club (needs the live site).
python3 tools/split_clubs.py "$SRC/games.parquet" || echo "club split skipped"
rm -rf "$SRC/old-matches"; cp -r web/matches "$SRC/old-matches"
python3 model.py "$SRC/games.parquet" "$SRC/results.csv"
python3 competitions.py "$SRC/games.parquet" "$SRC/results.csv"
python3 tools/remap_coach_rows.py "$SRC/old-matches" ${SPLITS:+--splits "$SPLITS"}
python3 tools/merge_coaches.py
python3 tools/build_cup_coaches.py
python3 coverage.py
python3 coach_rankings.py
python3 tools/build_coverage.py
python3 tools/build_peaks.py
python3 tools/evaluate.py "$SRC/games.parquet"
python3 build_cloudflare.py
