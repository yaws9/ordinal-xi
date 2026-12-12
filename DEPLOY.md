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
