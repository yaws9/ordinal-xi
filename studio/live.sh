#!/bin/bash
# Live site data without a browser: ./live.sh /api/db/sim/39 "/api/fixtures?date=2026-12-28"  -> out-live/*.json
# Runs the repo's read-only fetch-data workflow and downloads its result.
set -e; R=yaws9/ordinal-xi; cd "$(dirname "$0")"; T=$(date -u +%Y-%m-%dT%H:%M:%SZ)
gh api -X POST repos/$R/actions/workflows/fetch-data.yml/dispatches -f ref=social-videos -f "inputs[paths]=$*"
for i in $(seq 40); do sleep 6; read -r ID ST CO < <(gh api "repos/$R/actions/workflows/fetch-data.yml/runs?created=>=$T&per_page=1" -q '.workflow_runs[0]|"\(.id) \(.status) \(.conclusion)"'); [ "$ST" = completed ] && break; done
[ "$CO" = success ] || { echo "fetch-data: ${ST:-no run} ${CO}" >&2; exit 1; }
rm -rf out-live; mkdir out-live; A=$(gh api repos/$R/actions/runs/$ID/artifacts -q '.artifacts[0].id'); gh api repos/$R/actions/artifacts/$A/zip > out-live/d.zip; cd out-live; unzip -qo d.zip; rm d.zip; ls -la
