# Ordinal XI — Kendi Cloudflare hesabına taşıma

Bu rehber, siteyi ve canlı güncellemeyi ChatGPT Sites'tan senin ücretsiz Cloudflare hesabına taşır. Bitince güncelleme Cloudflare'in bulutunda kendi kendine çalışır. Mac'in kapalı olabilir, ChatGPT'ye de gerek kalmaz.

## Ne değişti (v43'e göre)

- **Bağımsız Worker girişi** (`live-runtime/worker/standalone.mjs`): Sites giriş katmanı ve vinext kabuğu olmadan çalışır. Statik atlas doğrudan `web/` klasöründen sunulur. Worker yalnızca `/api/*` isteklerinde çalışır.
- **15 dakikalık Cloudflare zamanlayıcısı:** API'nin çağrılıp çağrılmayacağına her seferinde `cadence.mjs` karar verir. 4 veya daha fazla aktif maç varsa 15 dakikada bir, 1–3 maç varsa 20 dakikada bir, sakin zamanlarda saatte bir. Günlük bütçe 88 istek. Maç yokken zamanlayıcının uyanması API kotası harcamaz.
- **Ziyaretçiler kota harcayamaz:** Herkese açık sitede `GET` istekleri sadece okur. Elle yenileme (`POST /api/fixtures/refresh`) yalnızca `REFRESH_TOKEN` ile çalışır.
- **Ücretsiz plan için hızlandırma:** Takım adı eşleştirmesi önceden indekslendi (40–65 ms yerine yaklaşık 2 ms). Maç tahminleri tek bir indeks dosyasında tutuluyor, böylece yoğun bir günde R2 işlem sayısı 148'den 29'a indi. Hesaplama sonuçları değişmedi. Bunu 32 eski test ile 5 yeni test doğruluyor.
- **GitHub Actions** (`.github/workflows/deploy.yml`): her push'ta testleri çalıştırır, `main` dalını Cloudflare'e yayınlar.

## 1. Mac'te projeyi hazırla

```bash
cd ~/Projects/ordinal-xi
npm install          # sadece wrangler kurulur, Next/vinext gerekmez
npm test             # 37 Worker + 8 medya testi geçmeli
```

## 2. Cloudflare hesabı (ücretsiz)

1. https://dash.cloudflare.com/sign-up adresinden hesap aç.
2. Panelde **R2**'yi bir kez etkinleştir. Etkinleştirirken kart bilgisi isteyebilir. Ücretsiz kota içinde kaldığın sürece ücret alınmaz.
3. Terminalde:

```bash
npx wrangler login                                 # tarayıcıda onay ver
npx wrangler r2 bucket create ordinal-xi-live
npx wrangler secret put API_FOOTBALL_KEY           # API-Football anahtarını yapıştır
openssl rand -hex 32                               # çıkan değeri kopyala ve bir yere kaydet
npx wrangler secret put REFRESH_TOKEN              # o değeri yapıştır
npm run deploy
```

`deploy` sonunda bir adres basar: `https://ordinal-xi.<hesap-adın>.workers.dev`.

## 3. Doğrula

```bash
URL=https://ordinal-xi.<hesap-adın>.workers.dev
curl -s $URL/api/fixtures | head -c 400     # JSON gelmeli
npx wrangler tail                           # canlı kayıtlar; 15 dk içinde "event":"refresh" görünür
```

Elle yenileme (token terminal geçmişine yazılmasın diye `read -s` kullanılıyor):

```bash
read -s TOKEN && curl -s -X POST -H "Authorization: Bearer $TOKEN" $URL/api/fixtures/refresh
```

## 4. ChatGPT görevini kapat (sıra önemli)

Cloudflare'deki ilk başarılı `refresh` kaydını gördükten hemen sonra ChatGPT'deki **"Ordinal XI maçlarını güncelle"** görevini kapat. İki sistem aynı API-Football anahtarını kullanır ve her biri kendi 88'lik bütçesini ayrı sayar. İkisi birlikte çalışırsa sağlayıcının günlük kotası aşılır.

ChatGPT Sites'taki eski site, sen kapatana kadar yayında kalır. Yeni adres doğrulanana kadar ona dokunma.

## 5. GitHub: Mac'ten bağımsız otomatik yayın

1. GitHub'da **özel** bir depo aç (`ordinal-xi`) ve push et:
   ```bash
   git remote add origin git@github.com:<kullanıcı-adın>/ordinal-xi.git
   git push -u origin main
   ```
2. Cloudflare → My Profile → API Tokens → **"Edit Cloudflare Workers"** şablonuyla bir token oluştur.
3. GitHub deposu → Settings → Secrets and variables → Actions bölümüne şunları ekle:
   - `CLOUDFLARE_API_TOKEN`: oluşturduğun token
   - `CLOUDFLARE_ACCOUNT_ID`: Cloudflare panelinin sağ tarafında yazar

Bundan sonra `main` dalına yapılan her push önce test edilir, sonra otomatik yayınlanır.

## Bilinen sınırlar ve açık işler

- **CPU sınırı:** Ücretsiz planda çağrı başına 10 ms CPU sınırı var. Yoğun bir maç gününde yaptığım yerel ölçüm yaklaşık 8 ms çıktı, yani sınıra yakın. Kayıtlarda `exceeded CPU` görülürse Workers Paid planı (ayda 5 dolar) bu sınırı kaldırır.
- **Sıfırdan başlayan canlı veri:** Sites'taki R2 içeriği (fikstür defteri, denetim kayıtları) yeni hesaba taşınamaz. Canlı defter boş başlar. Taşıma 7 gün içinde yapılırsa son 7 günü geriye doğru tarayıp yeniden doldurur. Arşivin başlangıç tarihi 6 Aralık.
- `AUTOMATIC_UPDATES.md`'deki açık maddeler hâlâ geçerli. Millî maç listesi sağlayıcı kataloğuyla karşılaştırılmalı. Kalıcı model ile tam eşitlik için checkpoint gerekiyor.
- Haftalık tarihsel yeniden üretim, ham veri dosyaları (`games.parquet`, `results.csv` vb.) depoya veya buluta konduktan sonra GitHub Actions'a eklenecek.

## Dünya veritabanı (D1) ve kota planı — Aralık 2026

- **Veritabanı:** Cloudflare D1 `ordinal-xi-db` (`migrations/` şeması, CI her yayından önce uygular). API'nin gördüğü dünyadaki bütün maçlar, takımlar ve ligler saklanır; satırlar yalnızca değiştiklerinde yeniden yazılır. Hedef turnuvalardaki takımların hoca kayıtları (`coaches`, `coach_career`) haftalık sırayla güncellenir.
- **Planlayıcı (`live-runtime/worker/planner.mjs`):** zamanlayıcı 5 dakikada bir uyanır, her uyanışta en fazla bir API isteği yapılır. Öncelik: bugünün fikstürü → canlı hedef maçlar (kalan bütçe kalan maç süresine yayılır, en sık 5 dk) → 3 saatte bir yeniden tarama, dünün düzeltmeleri, önümüzdeki 7 gün → yalnızca artan kota: hocalar ve geçmiş günler (dönüşümlü). Simülasyon: yoğun cumartesi 84 istek, gol ortalama 4,9 dk'da sitede.
- **R2:** gün dosyaları artık yalnızca hedef ligleri tutar (küçük, hızlı); dünya geneli D1'de. Haftalık görünüm tek dosya (`football/week.json`).
- **Yeni API:** `/api/db/status`, `/api/db/leagues`, `/api/db/league/:id?season=`, `/api/db/team/:id`, `/api/db/search?q=`, `/api/db/day/:tarih`. Hepsi salt okunur ve tarayıcı önbelleklidir.
- **Yeni sayfalar:** `/world/` (lig rehberi ve arama), `/world/league/?id=`, `/world/team/?id=`. `/live/` artık her tarihi veritabanından gösterir.
- **Ücretsiz plan sınırları:** D1 günde 100 bin satır yazımına izin verir (indeksler dahil). Yeni bir dünya günü yaklaşık 12-15 bin yazım tutar; geçmiş taraması 60 bin yazımda durur (günde yaklaşık 3-4 geçmiş gün). Veritabanı hata verirse skor akışı R2 üzerinden devam eder, hata `/api/db/status` içinde `databaseError` olarak görünür. Daha hızlı geçmiş için Workers Paid (ayda 5 $) yazım sınırını ayda 50 milyona çıkarır.
- **Geçmiş sınırı:** API planı eski sezonlara izin vermezse tarama o tarihte durur ve `history.blocked` olarak raporlanır; kota boşa harcanmaz.
- **Canlı Elo sitede:** Worker, arşiv tarihinden (kulüpler: `permanent.clubs.date`) sonraki bütün bitmiş hedef lig maçlarını D1'den alıp Elo'yu yeniden oynatır (`/api/elo/live`). `web/global.js`, en son yılın `clubs-YYYY.json` / `nations-YYYY.json` dosyasını yüklenirken bu geçici puanlarla günceller ve yeniden sıralar; sıralama, lig, kupa ve takım sayfaları bunu otomatik kullanır. Eski yıllar ve haftalık grafikler arşivden gelir. Arşiv tarihi ile dün arasındaki eksik günler kotada öncelikli çekilir. Aynı isimli kulüpler (Liverpool, Nacional, Al Ittihad) lig ülkesine göre eşleştirilir. Millî maçlar tarafsız saha bilgisi olmadığı için hâlâ atlanır.


## Feed outage 7–13 Dec 2026 (fixed)

The free API-Football plan only serves yesterday, today and tomorrow, and answers anything
else with a "plan" or "requests per minute" error. The worker misread those as a spent daily
quota and stopped for the day, every day. Fixed in `live.mjs` (error classes, back-off for
out-of-window jobs, provider error text in `/api/db/status`). The missed weekend of
2–13 Dec (150 finals: domestic, UCL, UEL, UECL; 2–6 Dec were inside the archive date but missing from it) was recovered from published results, each checked
against two sources, in `live-runtime/worker/manual-results.mjs`.
