#!/bin/bash
# Ordinal XI -> Cloudflare: one-time setup (DEPLOY.md steps 1-3).
# Run on the Mac:  bash ~/Projects/ordinal-xi/setup-cloudflare.sh
# Safe to re-run: every step skips what is already done.
set -uo pipefail
cd "$(dirname "$0")"
LOG="$PWD/setup-cloudflare.log"
: > "$LOG"
step() { printf '\n\033[1;36m==> %s\033[0m\n' "$*"; echo "==> $*" >> "$LOG"; }
need() { printf '\033[1;33m>>> SENDEN: %s\033[0m\n' "$*"; }
ok()   { printf '\033[1;32m✓ %s\033[0m\n' "$*"; echo "OK $*" >> "$LOG"; }
die()  { printf '\033[1;31m✗ %s\033[0m\n' "$*"; echo "FAIL $*" >> "$LOG"; exit 1; }

step "1/6 Araçlar ve testler"
command -v node >/dev/null || die "Node yok. 'brew install node' ile kur, sonra tekrar çalıştır."
NODE_MAJOR=$(node -p 'process.versions.node.split(".")[0]')
NODE_MINOR=$(node -p 'process.versions.node.split(".")[1]')
if [ "$NODE_MAJOR" -lt 22 ] || { [ "$NODE_MAJOR" -eq 22 ] && [ "$NODE_MINOR" -lt 13 ]; }; then
  die "Node $(node -v) eski, 22.13+ gerekli. 'brew upgrade node' yap, sonra tekrar çalıştır."
fi
ok "Node $(node -v)"
npm install >>"$LOG" 2>&1 || die "npm install başarısız (ayrıntı: setup-cloudflare.log)"
ok "wrangler kuruldu"
if [ ! -x .venv/bin/python ]; then python3 -m venv .venv >>"$LOG" 2>&1 || die "python venv kurulamadı"; fi
.venv/bin/python -m pip install -q -r media/requirements.txt >>"$LOG" 2>&1 || die "Python paketleri kurulamadı"
export PATH="$PWD/.venv/bin:$PATH"
npm test >>"$LOG" 2>&1 || die "Testler geçmedi (ayrıntı: setup-cloudflare.log)"
ok "Testler geçti"

step "2/6 Cloudflare girişi"
if npx wrangler whoami 2>&1 | grep -qi "You are logged in"; then
  ok "Zaten giriş yapılmış"
else
  need "Tarayıcı açılacak. Cloudflare hesabın yoksa önce orada ücretsiz hesap aç, sonra 'Allow' de."
  npx wrangler login || die "Giriş yapılamadı"
fi
npx wrangler whoami 2>&1 | grep -iE "logged in|Account ID|│" | tee -a "$LOG"

step "3/6 R2 deposu (ordinal-xi-live)"
while true; do
  OUT=$(npx wrangler r2 bucket create ordinal-xi-live 2>&1); echo "$OUT" >> "$LOG"
  if echo "$OUT" | grep -qiE "created|already exists|already own"; then ok "R2 deposu hazır"; break; fi
  echo "$OUT" | tail -5
  need "R2 etkin değil gibi. https://dash.cloudflare.com → sol menü R2 → 'Purchase/Enable R2' (ücretsiz plan; kart isteyebilir)."
  read -r -p "R2'yi etkinleştirince Enter'a bas (vazgeçmek için Ctrl+C)... " _
done

step "4/6 İlk yayın"
python3 build_cloudflare.py >>"$LOG" 2>&1 || die "build_cloudflare.py başarısız"
while true; do
  npx wrangler deploy 2>&1 | tee -a "$LOG" /tmp/oxi-deploy.txt
  [ "${PIPESTATUS[0]}" -eq 0 ] && break
  LINK=$(grep -oE 'https://dash\.cloudflare\.com/[a-f0-9]+/workers/onboarding' /tmp/oxi-deploy.txt | tail -1)
  [ -n "$LINK" ] || die "Yayın başarısız (log'a bak)"
  need "workers.dev alt alan adı gerekiyor. Şu sayfayı aç, kısa bir ad seç (ör. kullanıcı adın) ve kaydet:"
  echo "   $LINK"
  open "$LINK" 2>/dev/null || true
  read -r -p "Kaydettikten sonra Enter'a bas (Ctrl+C ile vazgeç)... " _
done
URL=$(grep -oE 'https://ordinal-xi\.[a-z0-9.-]+\.workers\.dev' "$LOG" | tail -1)
[ -n "$URL" ] || die "Yayın adresi bulunamadı (log'a bak)"
echo "$URL" > .wrangler/url 2>/dev/null || { mkdir -p .wrangler; echo "$URL" > .wrangler/url; }
ok "Yayında: $URL"

step "5/6 Gizli anahtarlar"
if npx wrangler secret list 2>/dev/null | grep -q API_FOOTBALL_KEY; then
  ok "API_FOOTBALL_KEY zaten var"
else
  need "API-Football anahtarını yapıştır ve Enter'a bas (ekranda görünmez):"
  read -r -s KEY; echo
  [ -n "$KEY" ] || die "Anahtar boş"
  printf '%s' "$KEY" | npx wrangler secret put API_FOOTBALL_KEY >>"$LOG" 2>&1 || die "API_FOOTBALL_KEY kaydedilemedi"
  unset KEY
  ok "API_FOOTBALL_KEY kaydedildi"
fi
TOKEN=$(security find-generic-password -s ordinal-xi-refresh-token -w 2>/dev/null || true)
if [ -z "$TOKEN" ]; then
  TOKEN=$(openssl rand -hex 32)
  security add-generic-password -a "$USER" -s ordinal-xi-refresh-token -w "$TOKEN" -U \
    || die "Token Anahtar Zinciri'ne kaydedilemedi"
  ok "REFRESH_TOKEN üretildi, Mac Anahtar Zinciri'nde 'ordinal-xi-refresh-token' adıyla saklı"
fi
printf '%s' "$TOKEN" | npx wrangler secret put REFRESH_TOKEN >>"$LOG" 2>&1 || die "REFRESH_TOKEN kaydedilemedi"
ok "REFRESH_TOKEN Cloudflare'e kaydedildi"

step "6/6 Doğrulama"
sleep 5
BODY=$(curl -s --max-time 30 "$URL/api/fixtures"); echo "GET /api/fixtures: ${BODY:0:400}" >> "$LOG"
echo "$BODY" | head -c 300; echo
echo "$BODY" | python3 -c 'import json,sys; json.load(sys.stdin)' 2>/dev/null && ok "/api/fixtures JSON döndü" || echo "! /api/fixtures JSON döndürmedi"
CODE=$(curl -s -o /tmp/oxi-refresh.json -w '%{http_code}' --max-time 120 -X POST -H "Authorization: Bearer $TOKEN" "$URL/api/fixtures/refresh")
echo "POST refresh: HTTP $CODE $(head -c 600 /tmp/oxi-refresh.json)" >> "$LOG"
head -c 300 /tmp/oxi-refresh.json; echo
[ "$CODE" = "200" ] && ok "İlk elle yenileme başarılı (HTTP 200)" || echo "! Elle yenileme HTTP $CODE döndü"
UNAUTH=$(curl -s -o /dev/null -w '%{http_code}' -X POST "$URL/api/fixtures/refresh")
echo "POST refresh without token: HTTP $UNAUTH" >> "$LOG"
[ "$UNAUTH" != "200" ] && ok "Token'sız yenileme reddediliyor (HTTP $UNAUTH)" || echo "! Token'sız yenileme kabul edildi"
unset TOKEN

printf '\n\033[1;32mBitti.\033[0m Site: %s\nClaude'\''a "bitti" yaz; log dosyasını (setup-cloudflare.log) o okuyacak.\n' "$URL"
