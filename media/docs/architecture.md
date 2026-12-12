# Entegrasyon ve işletim tasarımı

## Mevcut projeye bağlanma

İncelenen checkout: Ordinal XI. `model.py` arşiv snapshot'larını, `team_form.py` form toplamlarını, `coach_rankings.py` antrenör özetlerini, `build_live_runtime.py` web dağıtımını üretir. `live-runtime/worker/live.mjs` API-Football verisini R2'de saklar. Yerel checkout'ta önceden var olan değişiklikler korunmuştur; eklenen modül dağıtılmamıştır.

Yeni hook, başarıyla tamamlanmış ve tutarlı arşiv üretiminin SONUNA konur: snapshot + matches + form + ihtiyaç varsa cup/coach dosyaları aynı üretimden gelmelidir. `build_completed` olayı başarısız veya kısmi build için gönderilmez. Mevcut scriptlere otomatik hook eklenmedi; başlangıç komutları README'de. Üretimde build staging dizini + manifest + atomik pointer geçişi kullanın; bu sırada extractor değişen klasörü okumamalıdır.

Canlı sonuç güncellemesi ikinci tetik kaynağıdır ama ayrı content kind taşır. Şu an başlangıç extractor yalnızca tarihsel export'u okur. Canlı akış için ek adapter, kaynak `updatedAt`, stale/error, fixture ID ve kesin sonuç kurallarını doğrulamalıdır. Sağlayıcıyı yeniden sorgulamak yerine mevcut R2 snapshot'ını okuyun; böylece API kotası iki kez tüketilmez.

## Akış

```mermaid
flowchart TD
  A["Başarılı arşiv üretimi"] --> B["Kod: aday seçimi ve hash"]
  B --> C{"Yeni olay veya format?"}
  C -->|Hayır| D["Dur"]
  C -->|Evet| E["Kalıcı iş kuyruğu"]
  E --> F["Architect: tek JSON plan"]
  F --> G["Şema ve kaynak doğrulaması"]
  G --> H["İsteğe bağlı küçük metin görevleri"]
  H --> I["TTS ve ölçülmüş altyazı"]
  I --> J["Kod: FFmpeg render ve kalite kontrol"]
  J --> K["Hazır içerik arşivi"]
```

İki akıllı katman architect ve worker'dır. Veri seçimi, iş bölme, sayı kopyalama, altyazı biçimleme ve render deterministiktir. Basit şablonlar worker gerektirmez; yalnızca platform metni isteyen görevler model çağırır.

## Alternatifler ve seçim

- FFmpeg + kart PNG: mevcut Python repo ile küçük başlangıç, CPU render, bağımsız servis. Bu pakette çalışıyor. Remotion: animasyon/React bileşenleri arttığında uygun alternatif; ayrı Node/Chromium render işi ve kilitli bağımlılıklar gerektirir. Mevcut Worker'ın içine uzun video render işi koymayın.
- Yerel SQLite: başlangıç outbox'ı için yeterli; birden fazla makine için paylaşılmaz. Üretimde D1/Postgres benzeri transaction destekli durum deposu + queue kullanın. R2 büyük plan/MP4/WAV nesneleri içindir.
- En gelişmiş architect ve ucuz worker model kimlikleri ortam ayarıdır. Bu pakette sağlayıcı/hesap erişimi olmadığı için model ismi, fiyat veya “en güncel model” iddiası sabitlenmemiştir. Adapter strict JSON destekliyorsa şemayı gönderir; sağlayıcının schema alt kümesini ayrıca denetler. Her durumda yerel validator çalışır.

## Olay ve maliyet sözleşmesi

`source_hash = sha256(canonical(rule, mode, entity, as_of, window, facts))`.
`planning_job_id = sha256(source_hash, format_version, locale)`.
`worker_task_id = sha256(minimal task payload)`; üretimde prompt/model sürümünü cache anahtarına ayrıca ekleyin.

Veri dosyasının tarih damgasının değişmesi tek başına LLM tetiklemez. Yeni içerik adayı yoksa çağrı sıfırdır. Yeni format yalnızca uygun/güncel seçilmiş adaylar için yeni job oluşturur. Architect sistem promptu değiştiğinde format_version artırılır. Tam arşiv modele gönderilmez: en fazla 8 aday seçilir, her model isteği tek aday taşır. `max_candidates` batch sınırıdır, günlük bütçe değildir.

0 token yalnızca deterministik veri/filtre/render adımlarının LLM token tüketimini ifade eder. CPU, storage, veri API'si ve TTS maliyeti olabilir. Başlangıç architect üst limiti 5000 output token, worker 450; en fazla iki deneme. Üretim consumer'ı çağrıdan önce günlük bütçeyi atomik rezerve etmeli, gerçek input/output usage ve ücretleri kaydetmeli, bütçe bitince kuyruğu duraklatmalıdır. Prompt caching isteğe bağlıdır; maliyet hesabında garanti varsayılmaz.

## Üretim consumer durum makinesi — tasarım, henüz bağlı değil

`pending -> planning -> validated -> adapting -> voicing -> rendering -> ready`.
Hata: `retry_wait` (en fazla 2 model denemesi), sonra `dead_letter`. Kaynak düzeltmesi: önceki job için `superseded`. Yayın bağlanırsa `ready -> publishing -> published`; hedef platform+plan sürümüyle ayrı idempotency anahtarı.

Consumer job'u transaction ile lease sahibi ve süre sonu yazarak claim eder. Ağ timeout'unda model çıktısı kaydedilmiş mi kontrol etmeden kör tekrar çağırmaz. Planı validate edip immutable hash ile depolar. Kaynak facts birebir eşleşmezse reddeder. Yalnızca format hatası düzeltme isteğinde ilk planın tamamını tekrar göndermek yerine hata yollarını ve küçük bağlamı gönderir; ikinci başarısızlık otomatik durur.

Başlangıç SQLite tablosu yalnızca idempotent pending outbox sağlar; claim, lease, retry ve dış API consumer burada uygulanmış gibi değerlendirilmemelidir. Model/TTS sırları sunucu ortamında tutulur; plan veya prompt içine konmaz. Yayın entegrasyonu bu teslimatın parçası değildir.

## Worker ve ses kuralları

Worker bütün planı değiştiremez. `scene_text` yalnızca tek sahnenin headline/narration alanlarını, `platform_copy` yalnızca platform metnini döndürür. Sayısal kartlar immutable facts'ten deterministik doldurulur. Worker çıktıları kendi şemaları, ID ve uzunluk sınırlarıyla kontrol edilmelidir; anlamsal doğruluk sadece JSON Schema ile ispatlanamaz. Yeni sayısal iddia veya kapsam değişikliğinde reddetme/inceleme gerekir. TTS öncesinde son narration sabitlenir.

Architect altyazı zamanları tahminidir. Final ses üzerinden TTS sağlayıcısının word timestamps'i veya forced alignment alınır; scene-local integer frame'e çevrilir. Süre uzarsa bütün timeline deterministik yeniden düzenlenir; 60 saniyeyi aşarsa metin kısaltma görevi, ardından TTS tekrar gerekir. Ses hızını gizlice artırarak sığdırmayın. Başlangıç renderer per-scene WAV ve measured-caption manifestini kabul eder, fakat hizalamayı kendisi hesaplamaz.

## Render ve yayın kapıları

1080×1920, 30 fps, H.264/yuv420p, ses varsa AAC/48kHz/stereo. Başlangıç master aynı sahne sırasını dört platformda kullanır. Platform profilleri uygulama tercihleridir; karakter ve güvenli alan değerleri platformların resmi maksimumları değildir. X toplam metni başlık+açıklama+etiket+ayraçlarla birlikte tüketici tarafından sınırlandırılır.

Kalite kontrol: boyut/FPS/süre ffprobe; kart taşması; altyazı çakışması; ses süresi; eksik asset; source/hash/fact ID; dil/font. Tüm çıktıların test edilmesi için render makinesinde font ve FFmpeg sürümleri sabitlenmelidir. Latin dışı diller ve farklı platform safe area düzenleri devreye alınmadan gerçek cihaz önizlemesi gerekir.

Otomatik sosyal yayın yerine `ready` dosyaları üretilir. Üretim yayını için hesap yetkileri, platform API consumer'ları, retry ve düzeltme/silme politikası ayrı bağlanır. Bu aşamada herhangi bir sosyal hesapta paylaşım yapılmaz.
