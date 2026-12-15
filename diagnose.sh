#!/bin/bash
# Ordinal XI health check: D1 contents, control record, recent worker errors. Read-only.
cd "$(dirname "$0")"
q() { npx wrangler d1 execute ordinal-xi-db --remote --json --command "$1" 2>/dev/null | python3 -c 'import json,sys; d=json.load(sys.stdin); print(json.dumps(d[0]["results"]))' ; }
echo "== D1 fixtures";  q "SELECT COUNT(*) n, MIN(day) first, MAX(day) last FROM fixtures"
echo "== D1 by day (last 20)"; q "SELECT day, COUNT(*) n, SUM(status IN ('FT','AET','PEN')) ft FROM fixtures GROUP BY day ORDER BY day DESC LIMIT 20"
echo "== D1 sync_days";  q "SELECT day, fetched_at FROM sync_days ORDER BY day DESC LIMIT 15"
echo "== D1 teams/leagues/coaches"; q "SELECT (SELECT COUNT(*) FROM teams) teams,(SELECT COUNT(*) FROM leagues) leagues,(SELECT COUNT(*) FROM coaches) coaches"
echo "== control.json"
npx wrangler r2 object get ordinal-xi-live/football/control.json --remote --pipe 2>/dev/null | python3 -c 'import json,sys; d=json.load(sys.stdin); [d.pop(k,None) for k in ("gapDone",)]; print(json.dumps(d)[:2500])'
echo "== deployments"; npx wrangler deployments list 2>/dev/null | tail -12
