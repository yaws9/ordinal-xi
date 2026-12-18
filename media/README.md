# Ordinal XI otonom içerik başlangıcı

Mevcut Python + statik JSON + Cloudflare Worker/R2 projesine ek modül. Kaynak uyumu yerel gerçek dosyalar üzerinde doğrulandı. Bu paket şema, prompt, deterministik aday çıkarıcı, yerel planlama outbox'ı ve çalışır FFmpeg önizleme renderer'ı içerir. Model sağlayıcısı, TTS, bulut consumer ve sosyal hesap yayın bağlantıları henüz bağlı değildir. Otomatik yayın kapalıdır.

## 1. Klasör yapısı

```text
media/
  data/extract.py             # web/ verisi -> adaylar + baseline
  planner/system_prompt.txt  # architect sözleşmesi
  planner/validate.py         # JSON Schema + zaman/referans kontrolü
  planner/queue.py            # SQLite idempotent outbox
  workers/scene_system_prompt.txt
  workers/platform_system_prompt.txt
  workers/template_system_prompt.txt
  workers/split.py            # küçük görev paketleri
  renderer/render.py         # kartlar, SRT, MP4; optional WAV
  schemas/plan_schema.json
  schemas/scene_text_schema.json
  schemas/platform_copy_schema.json
  docs/content_rules.md
  docs/architecture.md
  examples/{candidates,plan,tasks}.json
  tests/test_pipeline.py
  config.json
  requirements.txt
```

## 2. Veri sözleşmesi

`schemas/plan_schema.json`: Draft 2020-12, her nesnede `additionalProperties:false`, tüm alanlar zorunlu. Olay/versiyon kimlikleri, veri tarihi, kaynağa bağlı sayısal kartlar, hook, sahneler, ses metni, sahne içi altyazı frame'leri ve dört platform uyarlaması tanımlı. JSON Schema tek başına sahnelerin toplam süresini, referans bütünlüğünü ve aynı olaya bağlı gerçekleri denetleyemez; `validate.py` bunları ek olarak denetler.

## 3–4. Promptlar

Architect prompt `planner/system_prompt.txt`; sahne ve platform mikro görevleri `workers/` altında. Şablon parametresi doldurma bir LLM görevi değildir; `template_system_prompt.txt` bunu kayıt altına alan uygulama notudur. Tam planı bütün worker'lara göndermek yerine `split.py` her göreve yalnızca gerekli metin ve gerçekleri verir. Platform başına yeni video anlatımı yerine ortak ses kullanılır.

## 5. İçerik kuralları

`docs/content_rules.md` gerçek alan eşlemesini, eşikleri, kapsam koşullarını ve hangi dedektörlerin hazır olduğunu içerir.

## Çalıştırma — repository kökünden

```bash
python -m pip install -r media/requirements.txt
python -m media.data.extract --out media/runtime/candidates.json
python -m media.planner.queue media/runtime/candidates.json --db media/runtime/jobs.sqlite
python -m media.planner.validate media/examples/plan.json
python -m unittest discover -s media/tests -v
python -m media.renderer.render media/examples/plan.json --out media/runtime/preview
```

`ffmpeg`, `ffprobe`, DejaVu Sans ve FFmpeg subtitles/libass desteği gerekir. Testler örneğin üretildiği 2026-12-08 tarihini sabitler. `examples/plan.json` gerçek veriden deterministik hazırlanmış örnektir; architect modeli çağrılmış gibi sunulmaz. `silent-preview.mp4` seslendirmesizdir; tahmini altyazı zamanlarını kullanır.

İkinci veri üretiminde önceki çıktının yalnızca `baseline` nesnesini ayrı JSON olarak saklayıp `--previous` ile verin. Arşiv yıllarını günlük snapshot sanmayın. Baseline'ı tüm adaylar kalıcı outbox'a yazıldıktan sonra atomik değiştirin; işlem başarısız olursa eski baseline korunmalıdır.

Sesli render için `--audio-manifest path.json`: her sahneye `{scene_id,wav,text,captions:[{start_frame,end_frame,text}]}`. WAV dosyası TTS'den, captions aynı sesin ölçülmüş hizalamasından gelir. `text` planın narration alanıyla birebir aynı olmalı. Ses sahneye sığmazsa renderer durur; orchestrator sahneyi ve devamındaki start_frame'leri yeniden zamanlayıp planı tekrar doğrulamalı. Şu an otomatik TTS/hizalama adaptörü yoktur.

Renderer ilk sürümde Türkçe/Latin alfabe ve tek master video için tasarlanmıştır. Arapça RTL/font biçimlendirmesi, platforma özel yeniden kurgu ve uzun metinlerin otomatik düzenlenmesi üretim öncesinde ayrı uygulanmalıdır. Kart taşması hata verir. Şemadaki platform güvenli alanları başlangıç profilleridir; dış platformların güncel teknik üst sınırları oldukları iddia edilmez.

## Yayın öncesi kontrol (zorunlu)
`python3 -m media.pipeline verify SLUG` — başlık, sahne yazıları, seslendirme ve paylaşım metnindeki
her sayı veriden gelmeli; arşiv tarihi canlı siteyle aynı olmalı; "bugün" değerleri canlı Elo'dan en
fazla 15 puan sapabilir. "verified" yazmadan hiçbir video ya da gönderi paylaşılmaz.
