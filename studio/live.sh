#!/bin/bash
# Live site data without a browser: ./live.sh /api/db/sim/39 "/api/fixtures?date=2026-12-28"  -> ../live/*.json
# Runs fetch-data on this branch, waits for it and pulls. Commit your own work first.
set -e; R=yaws9/ordinal-xi; cd "$(dirname "$0")/.."; T=$(date -u +%Y-%m-%dT%H:%M:%SZ)
gh api -X POST repos/$R/actions/workflows/fetch-data.yml/dispatches -f ref=social-videos -f "inputs[paths]=$*"
for i in $(seq 40); do sleep 6; read -r ST CO < <(gh api "repos/$R/actions/workflows/fetch-data.yml/runs?created=>=$T&per_page=1" -q '.workflow_runs[0]|"\(.status) \(.conclusion)"'); [ "$ST" = completed ] && break; done
[ "$CO" = success ] || { echo "fetch-data: ${ST:-no run} ${CO}" >&2; exit 1; }
git pull -q --rebase origin social-videos; ls -la live
