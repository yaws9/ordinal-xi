#!/bin/bash
# Push Ordinal XI commits made by the scheduled data agent. Runs on your Mac (launchd), with your
# own git credentials. Pushes only a fast-forward of main, and only when the tests pass.
set -u
REPO="$HOME/Projects/ordinal-xi"
LOG="$REPO/.autopush.log"
cd "$REPO" || exit 0
exec >>"$LOG" 2>&1
echo "--- $(date '+%Y-%m-%d %H:%M')"
rm -f .git/*.lock .git/refs/heads/*.lock 2>/dev/null
[ "$(git rev-parse --abbrev-ref HEAD)" = "main" ] || { echo "not on main, skip"; exit 0; }
git fetch -q origin main || { echo "fetch failed"; exit 0; }
ahead=$(git rev-list --count origin/main..main)
behind=$(git rev-list --count main..origin/main)
[ "$ahead" -gt 0 ] || { echo "nothing to push"; exit 0; }
[ "$behind" -eq 0 ] || { echo "main is behind origin ($behind), not pushing"; exit 0; }
NODE=$(command -v node || echo /opt/homebrew/bin/node)
"$NODE" --test live-runtime/worker/*.test.mjs >/tmp/ordinal-autopush-test.txt 2>&1 || { echo "tests failed, not pushing"; tail -5 /tmp/ordinal-autopush-test.txt; exit 0; }
git push -q origin main && echo "pushed $ahead commit(s)"
