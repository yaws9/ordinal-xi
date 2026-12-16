#!/bin/bash
# One-time setup on your Mac: push the data agent's commits every hour (tools/autopush.sh).
# Undo: launchctl unload ~/Library/LaunchAgents/com.ordinalxi.autopush.plist && rm that file.
set -e
REPO="$HOME/Projects/ordinal-xi"
PLIST="$HOME/Library/LaunchAgents/com.ordinalxi.autopush.plist"
chmod +x "$REPO/tools/autopush.sh"
mkdir -p "$HOME/Library/LaunchAgents"
cat >"$PLIST" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
 <key>Label</key><string>com.ordinalxi.autopush</string>
 <key>ProgramArguments</key><array><string>/bin/bash</string><string>$REPO/tools/autopush.sh</string></array>
 <key>EnvironmentVariables</key><dict><key>PATH</key><string>/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin</string></dict>
 <key>StartInterval</key><integer>3600</integer>
 <key>RunAtLoad</key><true/>
</dict></plist>
EOF
launchctl unload "$PLIST" 2>/dev/null || true
launchctl load "$PLIST"
echo "Kuruldu. Her saat başı kontrol eder; günlük: $REPO/.autopush.log"
