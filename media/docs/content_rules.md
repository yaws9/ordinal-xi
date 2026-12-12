# Ordinal XI içerik kuralları

8 Aralık 2026 incelemesi. Aşağıdaki eşikler editoryal başlangıç ayarlarıdır; performans ölçümüyle değiştirilebilir. Ligler arasında veri kapsamı eşit varsayılmaz. Her içerikte veri tarihi, ölçüm aralığı ve model kapsamı gösterilir.

| Öncelik / içerik | Gerçek kaynak ve hesap | Yayın eşiği / koşulu | Başlangıç kodu |
|---|---|---|---|
| 1. Form sıçraması / düşüşü | `web/form/{mode}/{year}.json`; `[count,F5,F10,F20,F50,F100]` | En az 5 kayıtlı maç, `abs(F5)>=15`; maç arşivi toplamıyla doğrula | Var |
| 2. Uzun form değişimi | Aynı kaynaktaki F20 | En az 20 maç, `abs(F20)>=35`; F5 ile aynı takımın ikinci videosunu bastır | Var |
| 3. Model sırası yükselen/düşen | İki ayrı üretimden `clubs-YYYY.json` / `nations-YYYY.json` satırları | En az 5 sıra; aynı mode, aynı takım kümesi, ileri tarih; eşit Elo aynı sıra | Var; önceki kayıt gerekli |
| 4. Elo eşiği | İki üretimde `row[2]` | 1800/1900/2000/2100 yukarı veya aşağı geçiş; salt eşiğin üzerinde olmak yetmez | Var; önceki kayıt gerekli |
| 5. İlk 10/25/50'ye giriş | İki snapshot model sırası | Önce `rank>N`, sonra `rank<=N`; örneklem değişmemiş olmalı | Tasarım; ek dedektör gerekli |
| 6. Sürpriz sonuç | `web/matches/{mode}/{id}.json`; `m[8]` maç öncesi beklenen skor, `m[4:6]` skor | Kazanmış ve E<=0.30; yalnızca yeni kesinleşmiş arşiv maçı; iki takım açısından tekrar sayma | Tasarım |
| 7. Kayıtlı dönemin zirvesi/dibi | `web/history/{mode}/{id}.json`; sıkıştırılmış haftalık Elo serisi | Eski maksimum/minimumu aşma; başlangıç tarihi ve seri kapsamı şart. Yıllık snapshot maksimumu tüm zamanların rekoru değildir | Tasarım |
| 8. ŞL / Avrupa / Konferans güç sırası | `web/cups/{slug}/power.json`, yıl içindeki `rows=[name,id,elo,form20]` | Aynı sezon katılımcıları, aynı veri tarihi; mevcut UEFA tablolarında 36 üyeyi doğrula | Tasarım |
| 9. Lig güç değişimi | `snapshot.leagueMembers` ve Elo | Üyelik farkını ayrı açıkla; sabit üyeler ortalaması ile üyelik etkisini ayır; ülke alanını lig üyeliği sanma | Tasarım |
| 10. Teknik direktör performansı | `web/coach-data/ranking-clubs.json`, `rows.year/five/all/form` | >=10 atanmış maç; karşılaştırmada aynı pencere ve atama kapsamı; beklenen puan ile impact ayrı | Tasarım |
| 11. Beklentinin üstünde puan | Teknik direktör satırı `[id,n,w,d,expectedPoints,impact,lastDate]` | `(3*w+d-expectedPoints)/n`; bunu `impact/n` ile karıştırma | Tasarım |
| 12. Haftanın güçlü eşleşmesi | Canlı Worker'ın sakladığı maç öncesi prediction + fixture | Gelecek maç, doğru takım ID eşleşmesi, tahmin tarihi ve arşiv Elo tarihi görünür; kesin kazanan söylemi yok | Tasarım |

## Doğrulanan alan anlamları

- `web/clubs-YYYY.json` / `nations-YYYY.json`: `rows=[name,country,elo,form20,played,homeAdvantage,teamId]`. `row[3]` haftalık/yıllık değişim DEĞİLDİR. `row[5]` yüzde veya kazanma olasılığı DEĞİLDİR.
- `model.py` son 20 maçı deque ile tutar; Elo, takım ve ülke/lig katkısını birlikte içerir. Form/match `own` toplamı tüm Elo değişimine eşit olmak zorunda değildir.
- Maç satırı `[date,opponent,competition,venue,gf,ga,ownDelta,sharedDelta,expectedScore,cross,opponentId]`. `E = P(win)+0.5*P(draw)`; E'yi yüzde kazanma şansı diye kullanma.
- Coach impact = `12*(outcome-E)`; maçın gerçek Elo değişimi değildir. National K/cap farklıdır.
- Kaynaklar: `model.py: snapshot/run`, `team_form.py: build_forms`, `coach_rankings.py: summarize/build_rankings`, `live-runtime/worker/live.mjs: compact/refresh/liveRoute`.
- Okunan yerel sürüm: kulüpler 2026-12-06, millî takımlar 2026-11-17. Bu tarihler içerikte korunur.

## Seçim, kalite ve tekrar kontrolü

Önce güncellik: kulüp 14 gün, millî 60 gün (ayar). Son maçın güncelliği de kontrol edilir. Aday önceliği `abs(metric)/threshold`, eşik geçişi 2 puan; eşitlikte sabit olay kimliği. Her takım için batch başına bir aday, toplam 8 aday. Üretim sıklığı için ayrıca kalıcı 24 saat takım/konu cooldown eklenmesi önerilir; mevcut outbox yalnızca aynı olay/format/dil tekrarını kesin engeller.

İlk çalıştırma güncel form hikâyeleri çıkarabilir; önceki snapshot yokken sıra değişimi veya eşik geçişi uydurmaz. Aynı tarihli düzeltmeler karşılaştırma haberi üretmez; düzeltilen form yeni source_hash yaratır. Üretimde eski videoyla `supersedes` ilişkilendirilip yayın kuyruğu yeniden gözden geçirilmelidir.

Şampiyonlar Ligi, Avrupa, Konferans, Premier League ve Süper Lig için ayrı segment kotaları ikinci aşamada eklenebilir. Başlangıç seçicisi global normalize öncelik kullanır; küçük millî takımların büyük form değişimleri de seçilebilir. “Dünyanın en çok yükseleni” ancak tüm karşılaştırılan evren aynı kapsamda tarandıysa söylenebilir.

Canlı feed `FT/AET/PEN` durumları tek başına Elo kanıtı sayılmaz. Özellikle penaltı serisi geçmiş modelde dışlanabildiği için sonuçlar mevcut tarihsel üretimden geçmeden Elo videosu oluşturulmaz. Eksik teknik direktör atamaları doldurulmadan antrenör karşılaştırması yapılmaz. Eski sezon backfill'i güncel maç haberi değildir.
