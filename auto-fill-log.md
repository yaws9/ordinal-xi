# Otomatik veri doldurma günlüğü

En yeni çalışma üstte; son 30 çalışma tutulur.

## 2026-12-31
- **Hoca dönemleri (Mısır 2026-27, 20 kulüp, 209 boş maç; `coach-merges.json` spans, bağlantılar orada):** sezon başı listeleri Vetogate ve Kolelkoora (30 Temmuz), ayrılıklar Cairo24, Egypt Telegraph, Cairo Mubasher, Youm7 (28-30 Aralık); yeni hocalar Al-Ahram, Masrawy, Maspero, Yallakora, Dar Al-Hilal. Petrojet – Ahmed Abdel Raouf ayrıca `changes.json`'da.
- **Düzeltilen (5 maç):** Norwich – Philippe Clement tedavi izninde; Ryan Garry (geçici) 5-19 Aralık (premierleaguenewsnow, Genius2Play, kulüp sitesi). Çorum FK – Menderes Özarslan (geçici) 20 Aralık (DHA, Kamu3); `providerLag` eklendi.
- **Yeni değişiklik:** Norwich – Jon Dahl Tomasson, ilk maçı 29 Aralık Charlton 1-0 (Sky Sports, My Football Writer).
- **Eksik 4 sonuç bulundu, `verified-current-results.csv`'de, sitede 1 Ocak arşiv yenilemesinden sonra görünür:** Mısır 11. hafta: ZED 5-2 Petrojet (14 Aralık), Al Qanah 0-2 Al Ittihad ve El Gouna 1-1 Abou Qir (15 Aralık), Al Mokawloon 1-3 Modern (16 Aralık). Kaynak Youm7 (aynı haftanın arşivdeki 6 maçıyla 0 fark), ayrıca dongqiudi, kooratlive, Cairo Mubasher, egy2day. El Gouna skoru yalnız Youm7'de.
- **Kontrol edilen ligler:** İngiltere (Wikipedia Premier League, Championship, League Two, 26-27 Aralık; bettingodds, BBC listesi ve League One sayfası okunamadı), Belçika (voetbalprimeur, 30 Aralık), Serie A (Sky Italia, 26 Aralık), Bundesliga (Wikipedia, 20 Aralık), La Liga (bet365, 15 Aralık), Hollanda (VoetbalNieuws, 30 Aralık), Süper Lig (Wikipedia, 21 Aralık), Portekiz (DN, 8 Aralık), İskoçya (yalnız Dundee), Mısır. Ligue 1 sayfası Eylül'den kalma, Yunanistan okunmadı.
- **İlk maçı bekleyenler:** Club Brugge Schreuder, Çorum FK Stanković, Bristol City Ramsey, Oxford United (Appleton bekleniyor), Lecce Calabro, NEC Titz, Toluca Alonso, Tigres Nunes. Kasımpaşa hocasız (Schreuder 30 Aralık'ta ayrıldı).
- **Açık:** Abou Qir 19 Ekim (o günkü hoca belli değil); Oxford 29 Aralık (yardımcılar yönetti, tek kaynak); National Bank ve El Gouna'nın yeni hocası. Brezilya: ayrılık listeleri bulundu (Band, 2 Kasım; 365scores, 9 Kasım; Revista Oeste, 10 Kasım), yeni hocaların adları ve ilk maçları yok, yazılmadı.
- **Denetim:** çalışma öncesi (30 Aralık 22:55 UTC) tamamen yeşil.

## 2026-12-28
- **Eklenen (380 boş maç, dolu satır değişmedi):** 2026-27 hocaları Suudi Arabistan (7 kulüp, 94 maç) ve Meksika (17 kulüp, 286 maç); her dönem iki kaynakla (`coach-merges.json` spans, 31 dönem; bağlantılar orada). Kaynaklar: Wikipedia lig sayfaları; ikinci kaynak Goal, ysscores, spl.com.sa, Slaati, ClaroSports, Crónica, Excélsior, Infobae, ESPN Deportes, Nación Fútbol, SDP Noticias.
- **Yeni değişiklikler (26 Aralık):** Ipswich – O'Neil 20 Aralık'ta ayrıldı, Sone Aluko (geçici; Vanguard, Soccernet NG). Rotherham – Bruce ayrıldı, Steve McClaren (geçici; Northern Echo/Yahoo, The League Paper).
- **Kontrol edilen ligler:** İngiltere (bettingodds casualties, 27 Aralık 08:00), Belçika (voetbalprimeur, 18 Aralık; arşivle aynı), Serie A (Sky Italia, 26 Aralık), Hollanda (VoetbalNieuws, 16 Aralık), Suudi Arabistan, Meksika. Okunamadı: La Liga, Bundesliga, Ligue 1, Portekiz, Yunanistan listeleri. Süper Lig sayfası eskiydi (3 Kasım).
- **İlk maçı kayıtlı değil, oynayınca `add_coach_change.mjs` ile yazılacak:** Lecce Calabro (26 Aralık), NEC Titz (10 Ocak), Toluca Diego Alonso ve Tigres Tiago Nunes (Clausura 2027). Dundee ve Ipswich kalıcı hoca arıyor.
- **Açık:** Atlas 18 ve 26 Temmuz (geçici Omar Flores, tek kaynak); Toluca 3 ve 6 Aralık (Mohamed'in yönettiğini söyleyen maç sonrası kaynak yok).
- **Bulgu:** arşivde Meksika Apertura 2026 çeyrek finalinden Toluca–Atlas ve León–Cruz Azul eşleşmeleri (4 maç, Kasım sonu) yok.
- **Denetim:** önceki koşunun tek hatası (27 Aralık 21:35 UTC) sağlayıcının dakikalık istek sınırıydı; veri hatası değil.
- **Yayın sonrası denetimde çıkan iki uyarı giderildi:** Almanya, İtalya, İspanya ve Türkiye'nin kış arası tarihleri `tools/audit.mjs` içine eklendi (ligler ara verdi, eksik maç yok); Ipswich için sağlayıcı hâlâ O'Neil gösteriyor (`providerLag`).

## 2026-12-25 — Season 2026-27 coaches: Scotland, Austria, Denmark, Switzerland, Poland, Norway, Sweden, Czech Republic
- **553 empty matches filled, 11 wrong ones corrected, two sources each (`coach-merges.json` spans).** The run of 24 Dec had filled 385 of the same matches on its own; both agreed on every coach except the Djurgården job share. No empty coach rows are left for these leagues since July 2026.
- **Wrong before, corrected:** OB (Zorniger and Lanig after 30 Jul: Thomasberg), Śląsk Wrocław (Šimundža in December: Golem since 4 Nov), Sparta Praha (Blaža in December: Deila since 27 Nov), Sønderjyske 7 Dec (Abdirahman: Simon Poulsen, interim), Rosenborg December (Alexandersson: Tettey, interim).
- **Closed:** Hibernian 19 Sep (John Potter, interim: club statement and Irish News).
- **Merged:** Luca Privitelli Gian / Gian-Luca Privitelli (Thun).
- **Shared jobs, credited to one name:** Lyngby (Jespersen with Bjelland), Viking (Aarsheim with Jensen).
- **Appointed, first match still to come:** Sønderjyske Eskesen (from January), Pardubice Hapal (16 Dec), Rosenborg Cleverley (20 Dec), Djurgården Saunders (2027). Record them with `add_coach_change.mjs` when they play.
- **Not checked yet for 2026-27:** Saudi Arabia, Americas.

## 2026-12-24
- **Eklenen (385 maç, hepsi boştu, dolu satır değişmedi):** 2026-27 hocaları İsveç (16 kulüp) ve İskoçya (10 kulüp), her dönem iki kaynakla (`coach-merges.json` spans, 29 dönem). Kaynaklar: Wikipedia lig sayfalarının hoca değişikliği tabloları; ikinci kaynak kulüp siteleri, allsvenskan.se, Fotbollskanalen, Fotbolltransfers, FotbollDirekt, Bollsvenskan, Flashscore, Sky Sports, Irish News, The Courier.
- **Yeni değişiklikler:** Dundee – Pressley 15 Aralık'ta ayrıldı, 19 Aralık Motherwell maçında David Longwell (geçici; dundeefc.co.uk, wccpress). Djurgården – Honkavaara 10 Kasım'da ayrıldı, sezonu Ábel Lőrincz ile Agon Mehmeti birlikte bitirdi (Fotbollskanalen).
- **Kontrol edilen ligler:** İngiltere (bettingodds casualties, 23 Aralık 22:00: 20 Aralık'tan sonra yeni ayrılık yok), Belçika (voetbalprimeur, 18 Aralık: 12 değişiklik), İsveç, İskoçya. Süper Lig ve ilk beş ligin listeleri eskiydi (16 Aralık, 11 Kasım); onlar için denetimin sağlayıcı karşılaştırması yeşil.
- **Sonuç:** eklenmedi; 23 Aralık 22:08 UTC denetimi tamamen yeşil.
- **Açık:** Hibernian 19 Eylül (geçici hoca John Potter, tek kaynak: Sky). Rotherham (McClaren), Ipswich: yeni hocanın ilk maçı oynanmadı. Lommel – Lee Johnson 2027 başında New York City'ye gidiyor.
- **Bulgu:** İsveç, İskoçya, Avusturya gibi liglerde arşivde Ekim 2025 – Haziran 2026 arası lig maçı yok (ayrıntı `PLAN.md`).
- **Not:** `DATA-AGENT.md`'deki tekrar komutu arşiv kurulumundan sonra 460/203/0 veriyor: kalan 257 maç artık arşivde (hepsi aynı skorla bulundu). `live-elo.test.mjs` içindeki güncel biçimi 460/460/0, geçiyor.

## 2026-12-23 — Season 2026-27 coaches: England, Netherlands, Belgium, Greece
- **339 matches reassigned or filled, two sources each (`coach-merges.json` spans).** No empty coach rows are left for 2026-27 in these leagues except the Bristol Rovers game of 1 Dec (interim trio, no single head coach named).
- **Wrong before, corrected:** Peterborough (Duff, was never there: Savage), Bradford City (Duff), Sheffield Wednesday (Challinor from 8 Nov), Blackburn (Johnson, interim), Swansea (Williams, then Alexandersson), Watford (Mariappa, then Iordănescu), Blackpool (Thompson, then Binnion), Bristol Rovers (Evatt from 12 Dec), Swindon 1 Dec, Bristol City opener, PEC Zwolle (interim after 13 Oct), Go Ahead Eagles opener, Sparta Rotterdam (assistant's rows).
- **Merged:** Lee-Roy Echteld / Leeroy Echteld.
- **Lesson:** the same coach before and after a gap is not proof he was in charge in between: five EFL clubs had changed coach and the archive carried the old one past the change. EFL has no coach data at the provider: compare with a full list of departures (bettingodds casualties, BBC ins and outs) at each run.
- **Not checked yet for 2026-27:** Scotland, Austria, Denmark, Switzerland, Poland, Norway, Sweden, Czech Republic, Saudi Arabia, Americas.

## 2026-12-22 — Coaches credited from the season opener although appointed later
- **How found:** provider start dates of 182 Top-10-league clubs compared with the first match credited to each coach since July 2026.
- **Corrected, two sources each (43 matches):** Gençlerbirliği Aug–Oct 2026 Diyadin (was Storck), Çorum FK Aug–Sep 2026 Uçar (was Burak Yılmaz), Samsunspor Aug–10 Oct 2026 Fink (was Bjelica), Amedspor 19 Feb–26 Apr 2026 Bakkal and 2 May Küçükbayrak, interim (was Altıparmak).
- **Filled:** Çorum FK 5 Mar 2025 (Özbalta's last) and 9 Mar–10 May 2025 (Tuncay Şanlı): 11 matches.
- **Checked, archive right (provider wrong or late):** Juventus (Spalletti), Auxerre (Still), Werder Bremen (Thioune since Feb).

## 2026-12-22 — Coach coverage, Süper Lig clubs' 1. Lig seasons (batch 2)
- **Filled from two sources each:** Gençlerbirliği 2023-25 (Kaloğlu, Karatepe, Eroğlu), Erzurumspor 2022-25 (Bilazer, Kutlu, Özbalta), Çorum FK 2023-26 (Tam, Özbalta, Tam, Çavuş, Eroğlu, Uçar), Amedspor 2024-26 (Yanal, Çetin, Altıparmak, Kaloğlu): 289 matches.
- **Corrected (sourced spell wins over the archive):** Çorum FK Jan–Jun 2026 was all Tahsin Tam; it was Eroğlu to 13 Feb, then Uçar (19 matches). Amedspor 9 Jan–15 Feb 2026 was Altıparmak; it was Kaloğlu (6 matches). Amedspor from 19 Feb 2026 is left as it was (no source for who followed Kaloğlu).
- **Left unassigned:** Gençlerbirliği Oct 2022–Mar 2023 (Aksoy, Dalcı; no dates); Erzurumspor 2021-22 and Feb 2023 (break); Çorum Mar–May 2025 (Tuncay Şanlı's start date); changeover weeks (Amedspor 3 Nov 2024, 4 Oct 2025; Çorum 2025 caretaker days).

## 2026-12-22 — Coach coverage, Süper Lig clubs' 1. Lig seasons (batch 1)
- **Filled from two sources each:** Eyüpspor 2021-23 (Zafer Turan, Hamzaoğlu, Üzülmez, Zafer Turan again), Kocaelispor 2021-22 (Akçay, Altıparmak), Samsunspor 2021-23 (Altıparmak, Çapa, Bektaş), Göztepe 2022-24 (Altay, Ekrem Dağ, Koković, Stoilov): 98 matches, none previously assigned overwritten.
- **Left unassigned (no two sources for the date):** Eyüpspor 21 Feb 2022, 13 and 26 Mar 2023 (changeover weeks); Kocaelispor May 2022 (coach after Altıparmak) and 22 Dec 2024; Samsunspor May 2022 (Çapa's exit date).

## 2026-12-22 (2. çalışma)
- **Canlı veri:** plan Pro, geçmiş imleci 2026-10-23 (değişmedi), 20 Aralık'a kadar günler tamam; 8 ve 10 Aralık yeniden deneme listesinde. Dakika başı sınır hatası sürüyor (son 09:05 UTC). Son denetim (22 Ara 12:14 UTC) tamamen yeşil.
- **Eklenen hoca (1):** Northampton Town – Stuart Maynard, 8 Aralık'ta atandı (Wikipedia 2026-27 sezon sayfası, bet365 haber 8 Ara); Hogg 2 Aralık'ta gönderilmişti (karlobag, azat.tv). Arşivdeki 12 Ara Barnet 0-1 maçı Hogg'dan Maynard'a taşındı (`coach-merges.json` spans), sonraki maçlar için `changes.json`.
- **Sonuç:** eklenmedi; denetim tüm lig haftalarını ve biten maçları kapsanmış gösteriyor.
- **Açık:** Rotherham (McClaren), Ipswich, Lecce, Volos, Elche: yeni hocanın ilk maçı henüz oynanmadı. Wikipedia EFL hoca listesi açılamadı (erişim izni yanıtsız).

## 2026-12-22
- **Canlı veri:** plan Pro, geçmiş imleci 2026-10-23 (değişmedi), 20 Aralık'a kadar tüm günler tamam; 8 ve 10 Aralık yeniden deneme listesinde. Dakika başı sınır hatası sürüyor (son 01:30 UTC, sim işi). Son denetim (21 Ara 23:47 UTC) tamamen yeşil.
- **Eklenen hoca (1):** Plymouth Argyle – Kevin Nancekivell (geçici), ilk maçı 19 Ara Plymouth 2-2 Mansfield; Cleverley Rosenborg'a gitti (ITV 20 Ara, newsbeep/Plymouth Herald).
- **Sonuç:** eklenmedi; denetim tüm lig haftalarını ve biten maçları kapsanmış gösteriyor.
- **Açık:** Rotherham (McClaren), Ipswich, Lecce, Volos, Elche: yeni hocanın ilk maçı henüz oynanmadı. Wikipedia sezon sayfaları bu çalışmada açılamadı (erişim izni), başka hoca değişikliği taranamadı.

## 2026-12-21 (3. çalışma)
- **Canlı veri:** plan Pro, geçmiş imleci 2026-10-23 (değişmedi), 24 Ekim–19 Aralık arası günler tamam. Dakika başı sınır hatası sürüyor (son 12:15 UTC); 8 ve 10 Aralık yeniden denenecek.
- **Denetim hatası "Current coach matches the provider" (7 kulüp) düzeltildi**, 69 maç kaynaklı dönemlerle yeniden atandı (`coach-merges.json` spans): Eyüpspor – Mustafa Dalcı 12 Ekim Göztepe maçından (Türkgün, Eyüpsultan Haber, AA); Gaziantep FK – Volkan Demirel 21 Kasım Gençlerbirliği maçından (Timeturk, İstiklal/AA); Iraklis – Walter Mazzarri 22 Ağustos'tan (Corriere dello Sport, sport-fm, agones); Kalamata – Panagiotis Christofileas 22 Ağustos'tan (Tharros, Fosonline); Kifisia – Sebastián Leto 30 Ağustos'tan (aek1924, SDNA, Gazzetta); Volos – Kostas Bratsos 23 Ağu–25 Eki, Juan Carlos Garrido 2 Kasım'dan (kulüp sitesi, in.gr, sport-fm).
- **Sağlayıcı gecikmesi (`providerLag`):** Atromitos (Vokolos Kasım 2025'te ayrıldı, hoca Kerkez) ve Kifisia (Panagiotaras değil, Leto).
- **Sonuç:** eklenmedi; denetim tüm lig haftalarını ve biten maçları kapsanmış gösteriyor.
- **Açık:** "The Daily Ordinal misses 1 result": Worker simülasyonu yalnızca Top 10 liglerindeki sonuçla hemen, diğer sonuçlarda 150 dakikada bir başlatıyor (`kick.mjs`), denetim ise 60 dakika bekliyor. Veri hatası değil, kod değiştirilmedi. Yeni hocası resmî olmayanlar: Volos (Garrido 21 Ara'da ayrıldı, Pantelidis favori), Lecce (Liverani adı geçiyor). Iraklis'te Mazzarri'nin ayrılığı yalnızca bir başlıkta. Elche – Coudet'nin ilk maçı oynanmadı.

## 2026-12-21 (2. çalışma)
- **Canlı veri:** plan Pro, geçmiş imleci 2026-10-23, son başarılı çağrı 21 Aralık. Dakika başı sınır hatası sürüyor. Günlük D1 okuma sınırı 20 Aralık'ta aşılmıştı (24 saatte 6,7 milyon satır, sınır 5 milyon), gece sıfırlandı; durum çıktısında artık veritabanı hatası yok.
- **Meksika boşluğu kendiliğinden dolmayacaktı:** imleç yalnızca `gapFloor()` tarihine (şu an 2026-11-17) kadar geri gider ve onu geçtiği için durdu. Canlı tekrar da arşivin son Meksika maçından (11 Aralık) eski sonuçları siler; bu yüzden `manual-results.mjs` burada işe yaramaz. Apertura 2026'nın eksik 119 maçı (17 Temmuz–23 Ekim) arşiv kaynağına, `verified-current-results.csv`'ye yazıldı. **Sitede bir sonraki arşiv yeniden kurulumunda (1 Ocak) görünür.**
- **Kanıt:** colombia.com 17 haftayı listeliyor; `add_results`: 17 ortak maç, 0 fark. gidstats.com okunabilen haftalarda aynı skorları veriyor. Ekleme sonrası 17 kulübün her birinde tam 16 maç var, çift kayıt yok. Yeniden kurulum bir kopyada denendi (kulüp ayırma adımı hariç): hatasız, testler geçti.
- **Denetim hatası "One key per coach" (73) düzeltildi:** Altach ve Atromitos ilk kaynaklı dönemleriyle dizine girince eski anahtarları adsız kaldı. Klaus Schmidt, Miroslav Klose, Leonidas Vokolos adlandırıldı; Georgios/Giorgos Paraschos birleştirildi. `merge_coaches.py` artık adsız anahtarı bildiriyor.
- **Hocalar:** Feyenoord – Sipke Hulshoff (geçici, 20 Ara Twente 1-4; NL Times, ANP). Rennes – Sébastien Tambouret (geçici, 29 Kas–13 Ara, 4 maç Haise'den alındı) ve Walid Regragui (ilk maçı 20 Ara Sablé, kupa). Silkeborg – Morten Dahm Kjærgaard ve Randers – Rasmus Bertelsen, sezon başından itibaren.
- **Eksik:** Atlante'nin 17 maçı (canlı puan listesinde yok) ve Clausura 2026'nın Mayıs'ta kalan Pumas/Atlas eleme maçları ile finali. Lecce (Di Francesco 20 Ara'da ayrıldı), Ipswich (O'Neil 20 Ara), Plymouth (Cleverley Rosenborg'a, geçici Nancekivell), Rotherham (McClaren), Elche (Coudet): yeni hocanın ilk maçı oynanmadı veya kaynakta yok. Çorum FK'nin yeni hocası 19 Ara'da hâlâ belli değildi. Sağlayıcı Rennes'te Haise'yi, Feyenoord'da van Bronckhorst'u gösteriyor (`providerLag`).
- **Denetim:** Ligue 1'in resmî kış arası (14 Ara–1 Oca, LFP takvimi) "Every league weekend is covered" kontrolünde boşluk sayılmıyor.

## 2026-12-21
- **Hoca satırları kaynakla dolduruldu:** önceki çalışmada kaldırılan 161 satırın 156'sı yeniden yazıldı (78 dönem, 75 takım, her biri iki bağımsız yayıncıyla; `coach-merges.json` spans). Dönemler bu sezonun başından (en erken 1 Temmuz) başlatıldığı için toplam 550 maç atandı. Bilinmeyen değişiklikler: Kilmarnock (McCann → geçici Doolan → 7 Ara'dan David Gray), Aberdeen Mario Frick, Hibernian Marink Reedijk, St. Mirren Craig McLeish, St. Johnstone Simo Valakari, Lincoln geçici Shaun Pearson; Botafogo Tite, Corinthians Seedorf, Fluminense Marcão, Grêmio Renato Gaúcho, Inter Eduardo Baptista, Vitória Rafael Lacerda, Remo Thiago Carpini; Al Ahly Sami Komsan, Al Nassr Postecoglou, Al Ahli Pušić, Al Ittihad Wissing, Abha Pirija ve Ben Zekri; Austria Wien Uhlig, Basel Jokanović, GC Janssen, Lausanne Magnin, Altach Zarić; Baník Skuhravý, Sigma Monroy, Liberec Fodrek, Slovácko Jelínek, Widzew Stolarski.
- **Takım eşleme hatası (genel):** tek aday başka bir puanlı ligin kulübüyse artık eşlenmiyor (`lookupClub`, test eklendi). Kıbrıs "Aris" Aris Selanik'e, Romanya "Rapid" Rapid Wien'e, Kolombiya "Fortaleza" Brezilya Fortaleza'sına yazılıyordu; `provider-results.csv`'den 5 satır çıkarıldı. Galler, Lihtenştayn, Kanada ve Yeni Zelanda kulüpleri etkilenmiyor.
- **Eksik:** Randers (5 Ara) ve Silkeborg (6 Ara) için iki kaynak bulunamadı (Silkeborg'da kaynaklar çelişiyor). Aris'in Kıbrıs satırları arşiv yeniden kurulumunda kalkacak. Excelsior 12 Ara: baş antrenör den Uil hasta, kenarda yardımcı Verhaar vardı; den Uil yazıldı.

## 2026-12-20 (2. çalışma)
- **Canlı veri:** plan Pro, geçmiş imleci 2026-10-23 (değişmedi, birkaç gündür ilerlemiyor; Meksika'nın Nisan boşluğu elle doldurulmadı). Dakika başı sınır hatası sürüyor; 8 ve 10 Aralık yeniden denenecek. Son denetim (12:27 UTC) tamamen yeşil.
- **İsim düzeltmesi:** API-Football'un "Dundee Utd" adı Dundee'ye eşleniyordu; `live-elo.mjs` alias eklendi. Dundee United'ın 2, 5 ve 12 Aralık maçları (Rangers 3-0, Aberdeen 1-2, St. Mirren 0-2) Dundee'ye de yazılmıştı; `provider-results.csv`'den 3 yanlış satır çıkarıldı (sağlayıcı 1556722/1556724/1556731; Dundee'nin o günkü kendi maçları 1556718/1556726/1556734). Arşivdeki çift satırlar bir sonraki arşiv yeniden kurulumunda kalkar.
- **Hoca taşıma hatası:** `tools/remap_coach_rows.py` önceki hocayı maç arası boşluğa göre taşıyordu; eski arşivin hocasız satırları atlanınca yıllar önceki hoca Aralık maçlarına yazılıyordu (Kilmarnock'a McInnes, St. Johnstone'a 2021'den Callum Davidson). Artık 60 gün son bilinen hocadan sayılıyor (profile.js ile aynı). Kaynaksız taşınmış 161 satır (77 takım, Kasım–Aralık) kaldırıldı; spans/verified/changes ile desteklenen satırlar korundu.
- **Hoca dönemleri (Estoril, 11 maç):** Vasco Matos 7 Ağu–10 Eki (8 lig maçı, 2B 6M; RTP, Lusa/dnoticias), Sérgio Raimundo Moreirense ve Porto maçları (A Bola 3 Kas, Flashscore), João Gião 29 Kas Gil Vicente'den (A Bola atama ve maç raporu, Flashscore/Lusa).
- **Sonuç:** eklenmedi. Estoril–Marítimo (8 Kas) hava nedeniyle ertelendi, yeni tarih resmî değil (Flashscore, dailysports).
- **Eksik:** Rotherham – McClaren (geçici) ilk maçı henüz oynanmadı. Kaldırılan 161 satırın gerçek hocaları (ör. Kilmarnock, Aberdeen, Suudi ve Brezilya kulüpleri) kaynakla yeniden doldurulmalı. Elche – Coudet ilk maçı Ocak'ta.

## 2026-12-20
- **Canlı veri:** plan Pro, geçmiş imleci 2026-10-23 (değişmedi; Meksika'nın Nisan boşluğuna gelmedi, elle doldurulmadı). Son başarılı çağrı 20 Aralık 00:30 UTC; dakika başı sınır hatası sürüyor; 8 ve 10 Aralık yeniden denenecek. Son denetimde tek ❌: "Current coach matches the provider" (Académico Viseu, Marítimo).
- **Düzeltme:** Académico Viseu'nun hoca tablosu hiç yoktu, bu yüzden Bruno Pinheiro dönemi uygulanmıyordu; `tools/merge_coaches.py` artık kaynaklı dönemden tablo oluşturuyor (14 maç Pinheiro'ya). Marítimo – João Pereira (34 yaşında, ilk maçı 12 Ara Marítimo 1-2 Rio Ave; flashscore, RTP, A Bola) ayrı anahtarla (`joao-pereira-maritimo`) eklendi, eski `joao-pereira` (Sporting/Casa Pia/Alanyaspor) ile birleştirilmedi; sağlayıcı hâlâ van der Gaag gösterdiği için `providerLag`.
- **Eklenen hoca (1):** KV Mechelen – Bernd Hollerbach, ilk maçı 19 Ara SK Beveren 1-1 Mechelen (radioreflex, voetbalnieuws).
- **Sonuç:** eklenmedi; denetim tüm lig haftalarını kapsanmış gösteriyor, canlı site buradan açılamadı.
- **Eksik:** Elche – Coudet ilk maçı muhtemelen 3 Ocak (bugün Contreras yönetiyor). Rotherham – Bruce 19 Ara'da gönderildi, McClaren geçici; ilk maç henüz oynanmadı. Málaga – Paco López ilk maçı 20 Aralık. Mechelen 13 Aralık Union maçı hâlâ Vanderbiest'e yazılı (iki geçici hoca).

## 2026-12-19 (2. çalışma)
- **Canlı veri:** plan Pro, geçmiş imleci 2026-10-23 (değişmedi; Meksika'nın Nisan boşluğuna henüz gelmedi). Son başarılı çağrı 12:30 UTC; dakika başı sınır hatası sürüyor; 8 ve 10 Aralık yeniden denenecek. Denetimde tek ❌: "Current coach matches the provider" (12 kulüp); sezon simülasyonu artık yeşil.
- **Sonuç:** eklenmedi; denetim tüm lig haftalarını kapsanmış gösteriyor.
- **Hoca dönemleri (41 maç düzeltildi, `coach-merges.json` spans):** Sporting – Paulo Fonseca 7 Kasım'dan (Record, maxifoot, topmercato); Nacional – Alexandre Santos (6 Eyl–20 Eki, RTP x2) ve João Henriques 1 Kasım'dan (A Bola x2, DN); Vitória SC – Tiago Margarido (sezon başı–6 Ara) ve Álvaro Pacheco 9 Ara'dan (A Bola, RTP, DN); Estoril – João Gião (Aralık maçları; Flashscore, DN); Marítimo – Mitchell van der Gaag (sezon başı–4 Ara; Record, RTP, dnoticias). Académico Viseu – Bruno Pinheiro `changes.json`'a eklendi (A Bola 18 Haz ve 10 Ara).
- **Sağlayıcı gecikmesi (`providerLag`):** Groningen (Goedkoop yalnızca bir maç; Lukkien), Heerenveen (yazım), Utrecht (Otten), Fiorentina (Vanoli), Westerlo (Buyens), OH Leuven (Kuyt), Sporting (Fonseca), Vitória SC (Pacheco), Estoril (sağlayıcıdaki Leandro Pires bir oyuncu).
- **Eksik:** Marítimo 12 Aralık Rio Ave maçı hâlâ José Gomes'e yazılı; João Pereira (34 yaşında, 10 Ara'da tanıtıldı) mevcut `joao-pereira` anahtarı iki kişiyi karıştırdığı için eklenmedi. Estoril'de Vasco Matos ve Sérgio Raimundo dönemleri yalnızca hafta numarasıyla bilindiği için yazılmadı. Académico Viseu'de Pedro Bessa geçici hoca olduğu bir başlıkta geçiyor, doğrulanamadı.

## 2026-12-19
- **Canlı veri:** plan Pro, geçmiş imleci 2026-10-23 (Meksika'nın Nisan sonrası boşluğuna henüz gelmedi, elle doldurulmadı). Son başarılı çağrı 19 Aralık ~01:05 UTC; dakika başı sınır hatası sürüyor; 8 ve 10 Aralık günleri yeniden denenecek. Son denetim (18 Aralık 22:53) tamamen yeşil.
- **Sonuç:** eklenmedi; denetim tüm lig haftalarını kapsanmış gösteriyor, canlı site sandbox'tan açılamadı.
- **Hoca dönemleri (7 takım, 8 maç düzeltildi; arşivde görevden alınan hocaya yazılmıştı):** Bristol City – Louis Carey (geçici, 12 Aralık West Ham), Westerlo – Yoni Buyens (geçici, 13 Aralık Club Brugge), Antwerp – Jelle Coen (geçici, 12 Aralık La Louvière), OH Leuven – Dirk Kuyt (11 Aralık Genk), Rochdale – Carl Magnay (geçici, 28 Kasım ve 1 Aralık) ve Ian Henderson (geçici, 12 Aralık Exeter), Swindon – Andy Woodman (12 Aralık Fleetwood). Her biri iki kaynakla, `coach-merges.json` spans içinde.
- **Eksik:** Mechelen 13 Aralık Union 0-4 maçı Vanderbiest'e yazılı, ama iki geçici hoca (Van Handenhoven, Magerman) yönetti, Hollerbach maçtan sonra geldi; tek anahtar seçilemedi. Swindon 28 Kasım ve 1 Aralık maçlarının geçici hocası bulunamadı. Bristol City'de Javi Gracia, Antwerp ve Westerlo'da kalıcı hoca henüz resmî değil. Çorum FK hâlâ hocasız (Fatih Tekke yalnızca görüşme). Málaga – Paco López ilk maçı 20 Aralık.

## 2026-12-18 (2. çalışma)
- **Eklenen sonuç (1):** Meksika, Clausura 2026 yarı final rövanşı: Guadalajara 1-2 Cruz Azul (16 Mayıs 19:07 yerel, 17 Mayıs 01:07 UTC, Estadio Jalisco). Arşivle ortak maç yok; skor dört kaynakta aynı (cronica.com.mx, espndeportes, tudn, ESPN maç sayfası). Toplam 4-3, kayıtlı 2-2 ilk maçla uyuşuyor.
- **Hoca:** Çorum FK – Burak Yılmaz 16 Aralık'ta ayrıldı; Fatih Tekke ile görüşüldüğü yazılıyor (milligazete), resmî açıklama yok, eklenmedi. Málaga – Paco López ilk maçı 20 Aralık (henüz oynanmadı).
- **Canlı veri:** son başarılı sağlayıcı çağrısı 18 Aralık ~09:55 UTC; dakika başı sınır hatası sürüyor. Denetim iş akışı hâlâ takım sayfası isteğinde 503 ile rapor üretmeden çöküyor.
- **Eksik:** Meksika'da sırada final (Cruz Azul ile Pumas–Pachuca kazananı). Marítimo – João Pereira anahtarı önce ayrılmalı.

## 2026-12-18
- **Eklenen sonuç (1):** Meksika, Clausura 2026 yarı final ilk maçı: Cruz Azul 2-2 Guadalajara (13 Mayıs 20:00 yerel, 14 Mayıs 02:00 UTC). Arşivle ortak maç yok; skor üç bağımsız kaynakta aynı (cronica.com.mx, espndeportes, record.com.mx). Diğer yarı final (Pumas–Pachuca) eklenmedi, Pumas puanlı değil.
- **Eklenen hoca (1):** Gençlerbirliği – Çağdaş Atan, ilk maçı 13 Aralık Kocaelispor 2-1 Gençlerbirliği (haberkenti: "Çağdaş Atan'ın ilk maçında"; sporx maç sayfası, beIN açıklaması).
- **Canlı veri:** sağlayıcı 12 Kasım – 16 Aralık arasını tamamlamış görünüyor; dakika başı sınır hatası sürüyor (bugün 19 istek). Canlı site sandbox'tan açılamadı, denetim dosyalardan ve 16 Aralık sorun kaydından yapıldı; oradaki maddeler önceki çalışmada çözülmüştü.
- **Eksik:** Málaga – Paco López ilk maçını 20 Aralık'ta Rayo'ya karşı oynayacak (Francis Bravo'nun son maçı 15 Aralık kupa, Europa 1-0 Málaga). Çorum FK'de Burak Yılmaz'ın yerine gelen hâlâ belli değil. Marítimo – João Pereira anahtarı önce ayrılmalı. Meksika'da sırada yarı final rövanşı (Guadalajara–Cruz Azul, 16/17 Mayıs).

## 2026-12-17 (2. çalışma)
- **Eklenen sonuç (2):** Meksika, Clausura 2026 çeyrek final rövanşları: Guadalajara 2-0 Tigres (9 Mayıs yerel, 10 Mayıs UTC; rpp.pe, cronica.com.mx), Pachuca 2-0 Toluca (10 Mayıs; telemundo, unotv, abcnoticias). Toplam skorlar (3-3 ve 3-0) kayıtlı ilk maçlarla uyuşuyor. Arşivle ortak maç olmadığı için her skor iki bağımsız kaynakla alındı.
- **Hoca dönemleri (5 takım, 653 maç düzeltildi):** Dnipro (Ramos, Markevych), Slavia Praha (Trpišovský, Aralık 2017'den beri), Midtjylland (Thorup), Young Boys (Rueda), Dinamo Zagreb (Čačić, Jurčić, Ivanković, Z. Mamić; 2012–2013). Kaynaklar `coach-merges.json` spans içinde; Markevych ve Thorup'un bitiş tarihleri yalnızca Wikipedia'dan.
- **Canlı veri:** 14 Kasım – 15 Aralık günlerinin hepsi tamamlanmış görünüyor. Sağlayıcı 17 Aralık'ta tekrar tekrar "günlük istek sınırı doldu" diyor (Pro sınırı 7.500, bizim kullanım 133); son başarılı çağrı 10:45 UTC.
- **Denetim:** son çalışmalar rapor üretmeden çöküyor (takım sayfası isteği 503); bu yüzden canlı site denetlenemedi.
- **Eksik, hoca:** Gençlerbirliği – Çağdaş Atan (anlaşma 8 Aralık, ilk maçı doğrulanamadı); Çorum FK – Burak Yılmaz 16 Aralık'ta ayrıldı, yerine gelen belli değil; Marítimo – João Pereira anahtarı önce ayrılmalı. Premier League, LaLiga, Serie A ve Championship hoca listeleri açılamadı.
- **Eksik, Meksika:** sırada yarı finaller (Pumas–Pachuca, Cruz Azul–Guadalajara); Pumas puanlı değil.
- **Milli maçlar:** arşivin kapsadığı büyük turnuvalarda 17 Kasım'a kadar eksik görülmedi; hazırlık maçları ve bölgesel kupalar arşivde yok.

## 2026-12-17
- **Eklenen sonuç (2):** Meksika, Clausura 2026 çeyrek final ilk maçları: Tigres 3-1 Guadalajara (2 Mayıs), Toluca 0-1 Pachuca (3 Mayıs yerel, 4 Mayıs UTC). Kanıt: her skor en az iki kaynakta aynı (tusbuenasnoticias, adn40 / abcnoticias, tvazteca). TUDN 17. hafta ile arşiv: 3 ortak maç, 0 fark. abcnoticias Tigres ilk maçını 2-0 yazıyor; diğer üç kaynak 3-1 dediği, N+ toplamı 3-3 verdiği için 3-1 alındı.
- **Eklenen hoca (3):** Lincoln City – Alan Sheehan (9 Aralık), Elche – Pepe Contreras, geçici (11 Aralık), Málaga – Francis Bravo, geçici (12 Aralık).
- **İsim düzeltmesi:** canlı verideki "Al-Qadisiyah FC" arşivdeki Al-Qadsiah'a bağlandı; 11 ve 15 Aralık maçları takım sayfasında Elo almıyordu. Denetimdeki diğer 5 maçta rakip puanlı değil (Lokomotiva Zagreb, Omonia Aradippou, Hapoel Haifa, Karmiotissa, Puskás).
- **Eksik, Meksika:** Çeyrek finalin Pumas ve Atlas maçları eklenmedi, iki kulüp puanlı değil. Arşiv Pumas maçlarını Tigres'e, Atlas maçlarını Guadalajara'ya yazmış (iki kulüpte 1986'dan beri yaklaşık 1.280 ve 1.300 kez 0–1 gün arayla çift maç; ör. 25 Nisan Pachuca 0-2 Pumas ve América 0-1 Atlas); arşivde düzeltilmeli. Sırada çeyrek final rövanşları var.
- **Eksik, hoca:** Marítimo – João Pereira (12 Aralık): `joao-pereira` anahtarı iki ayrı hocayı karıştırıyor (Casa Pia ile Sporting/Alanyaspor), önce ayrılmalı. Gençlerbirliği – Çağdaş Atan: ilk maç tarihi doğrulanamadı. Málaga – Paco López: ilk maçı henüz oynanmadı.
- **Arşiv tarihinden önceki değişiklikler (araç kapsamı dışında):** Rennes, Union Berlin, Watford, Alanyaspor, Gaziantep FK.
- **Yapılmadı:** "One head coach at a time" çiftleri (34 takım) ve milli maç karşılaştırması; günlük sayfa sınırı doldu.
