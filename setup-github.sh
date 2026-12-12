#!/bin/bash
# Ordinal XI -> GitHub: private repo + automatic deploy (DEPLOY.md step 5).
# Run on the Mac:  bash ~/Projects/ordinal-xi/setup-github.sh   (safe to re-run)
set -uo pipefail
cd "$(dirname "$0")"
LOG="$PWD/setup-github.log"; : > "$LOG"
ACCOUNT_ID=47f861ddbf6ca208bdd1bc909e65bf4f
step() { printf '\n\033[1;36m==> %s\033[0m\n' "$*"; echo "==> $*" >> "$LOG"; }
need() { printf '\033[1;33m>>> SENDEN: %s\033[0m\n' "$*"; }
ok()   { printf '\033[1;32m✓ %s\033[0m\n' "$*"; echo "OK $*" >> "$LOG"; }
die()  { printf '\033[1;31m✗ %s\033[0m\n' "$*"; echo "FAIL $*" >> "$LOG"; exit 1; }

step "1/5 GitHub CLI"
if ! command -v gh >/dev/null; then
  if command -v brew >/dev/null; then brew install gh || die "gh kurulamadı"
  else die "Homebrew yok. https://cli.github.com adresinden macOS kurulum dosyasını (.pkg) indir ve kur, Terminal'i kapatıp aç, bu script'i tekrar çalıştır."; fi
fi
ok "$(gh --version | head -1)"

step "2/5 GitHub girişi"
if ! gh auth status >/dev/null 2>&1; then
  need "Ekranda 8 haneli bir kod çıkacak. Enter'a basınca tarayıcı açılır; kodu girip 'Authorize' de."
  gh auth login --hostname github.com --git-protocol https --web || die "GitHub girişi başarısız"
fi
gh auth setup-git >>"$LOG" 2>&1
LOGIN=$(gh api user --jq .login) || die "GitHub kullanıcısı okunamadı"
UID_GH=$(gh api user --jq .id)
REPO="$LOGIN/ordinal-xi"
ok "GitHub: $LOGIN"

step "3/5 Özel depo ($REPO)"
git config user.name  >/dev/null || git config user.name "$LOGIN"
git config user.email >/dev/null || git config user.email "$UID_GH+$LOGIN@users.noreply.github.com"
git add -A
git diff --cached --quiet || git commit -q -m "Add one-time Cloudflare and GitHub setup scripts" || die "git commit başarısız"
if ! gh repo view "$REPO" >/dev/null 2>&1; then
  gh repo create ordinal-xi --private >>"$LOG" 2>&1 || die "Depo oluşturulamadı"
fi
git remote get-url origin >/dev/null 2>&1 || git remote add origin "https://github.com/$REPO.git"
[ "$(gh repo view "$REPO" --json visibility --jq .visibility)" = "PRIVATE" ] || die "Depo özel değil! Durdum."
ok "Depo hazır ve özel: https://github.com/$REPO"

step "4/5 Cloudflare anahtarları GitHub'a"
gh secret set CLOUDFLARE_ACCOUNT_ID -R "$REPO" --body "$ACCOUNT_ID" >>"$LOG" 2>&1 || die "Account ID kaydedilemedi"
ok "CLOUDFLARE_ACCOUNT_ID"
if gh secret list -R "$REPO" | grep -q CLOUDFLARE_API_TOKEN; then
  ok "CLOUDFLARE_API_TOKEN zaten var"
else
  open "https://dash.cloudflare.com/profile/api-tokens" 2>/dev/null || true
  need "Açılan sayfada: 'Create Token' → 'Edit Cloudflare Workers' satırında 'Use template' →"
  echo "    Account Resources: Include / (hesabın)   Zone Resources: Include / All zones"
  echo "    → 'Continue to summary' → 'Create Token' → çıkan token'ı kopyala."
  while true; do
    need "Token'ı buraya yapıştırıp Enter'a bas (ekranda görünmez):"
    read -r -s CFT; echo
    V=$(curl -s -H "Authorization: Bearer $CFT" "https://api.cloudflare.com/client/v4/user/tokens/verify")
    echo "$V" | grep -q '"status":"active"' && break
    V=$(curl -s -H "Authorization: Bearer $CFT" "https://api.cloudflare.com/client/v4/accounts/$ACCOUNT_ID/tokens/verify")
    echo "$V" | grep -q '"status":"active"' && break
    echo "! Bu token doğrulanamadı, tekrar dene."
  done
  printf '%s' "$CFT" | gh secret set CLOUDFLARE_API_TOKEN -R "$REPO" >>"$LOG" 2>&1 || die "Token kaydedilemedi"
  unset CFT
  ok "CLOUDFLARE_API_TOKEN"
fi

step "5/5 Push ve ilk otomatik yayın"
BEFORE=$(gh run list -R "$REPO" -L1 --json databaseId --jq '.[0].databaseId // 0' 2>/dev/null || echo 0)
git push -u origin main 2>&1 | tail -3 | tee -a "$LOG"
[ "${PIPESTATUS[0]}" -eq 0 ] || die "Push başarısız"
if git rev-parse "origin/main" >/dev/null 2>&1 && [ "$BEFORE" != "0" ] && \
   [ "$(git rev-parse HEAD)" = "$(gh run list -R "$REPO" -L1 --json headSha --jq '.[0].headSha')" ]; then
  gh workflow run test-and-deploy -R "$REPO" >>"$LOG" 2>&1   # nothing new to push: run it by hand
fi
echo "GitHub'da test + yayın başlıyor (2-4 dk)..."
for i in $(seq 1 20); do
  RUN=$(gh run list -R "$REPO" -L1 --json databaseId --jq '.[0].databaseId // 0')
  [ "$RUN" != "0" ] && [ "$RUN" != "$BEFORE" ] && break; sleep 3
done
[ "$RUN" != "$BEFORE" ] || die "GitHub Actions çalışması başlamadı"
gh run watch "$RUN" -R "$REPO" --exit-status --interval 10
STATUS=$?
gh run view "$RUN" -R "$REPO" >>"$LOG" 2>&1
[ $STATUS -eq 0 ] || { gh run view "$RUN" -R "$REPO" --log-failed 2>&1 | tail -40 >>"$LOG"; die "Otomatik yayın başarısız"; }
ok "Otomatik yayın başarılı: https://github.com/$REPO/actions/runs/$RUN"
printf '\n\033[1;32mBitti.\033[0m Claude'\''a "bitti" yaz.\n'
