# Log (newest first)
| Posted (Istanbul) | Video | Type | Views IG / TT / FB / X | Note |
|---|---|---|---|---|
| scheduled 6 Jan 13:00 | Bayern or Dortmund: one coach won it with both | rivalry, two cars on a motorway | | not on Facebook yet; data to 2 Jan, no match of either club in the fixtures to 5 Jan |
| scheduled 6 Jan 00:30 | Guess the derby | derby quiz, two lines and two scarves | | not on Facebook yet; REFRESH in the run of 5 Jan |
| scheduled 5 Jan 20:30 | Beşiktaş or Trabzonspor: 17 lead changes | rivalry, a ship on a map | | not on Facebook yet; Trabzonspor play the Super Cup at the same minute, so never move it later without a refresh |
| scheduled 5 Jan 17:00 | Boca or River: 30+ lead changes | rivalry, a ball on a pitch | | not on Facebook yet; no match of either club before it |
| scheduled 5 Jan 00:30 | Celtic or Rangers, one scarf | rivalry, a knitted scarf | | not on Facebook yet; REFRESH on 4 Jan (derby 3 Jan 15:00) |
| scheduled 4 Jan 20:30 | What year is it? | year quiz | | not on Facebook yet; timeless |
| scheduled 4 Jan 17:00 | Milan or Inter: who rules Milan? | one city, stadium seats | | not on Facebook yet; REFRESH on 4 Jan before noon (Milan play 2 Jan, Inter 3 Jan) |
| scheduled 4 Jan 13:00 | Ajax, PSV or Feyenoord: Peter Bosz did it twice | three rivals, towers and a crown | | not on Facebook yet; no Dutch match before it |
| scheduled 3 Jan 00:30 | Which club was stronger? | scale quiz | | Facebook 7 Jan 17:00; timeless |
| scheduled 3 Jan 17:00 | United or Liverpool: 50 years, 27 weeks apart | short duel, 14 s, counters | | not on Facebook; numbers to 30 Dec |
| scheduled 2 Jan 20:30 | Real Madrid or Barcelona, decade by decade | short duel, 14 s, flip cards | | not on Facebook |
| scheduled 1 Jan 17:00 | Galatasaray or Fenerbahçe | short duel, 14 s, tug of war | | not on Facebook |
| scheduled 2 Jan 17:00 | Guardiola's City had a problem: Tottenham | every match, two goals | | not on Facebook; match on 3 Jan 19:30; check that City v Spurs is not moved |
| scheduled 2 Jan 13:00 | Six coaches, six rebuilds | mountain climb | | Facebook 5 Jan 13:00 |
| scheduled 2 Jan 00:30 | Can you finish the score? | score quiz | | Facebook 4 Jan 17:00 |
| scheduled 1 Jan 20:30 | Who rules London? | one city, on a map | | Facebook 4 Jan 13:00 |
| scheduled 3 Jan 13:00 | England v Spain, every European Cup match | country v country | | moved to make room for the short duels; Facebook 3 Jan 17:00 |
| scheduled 1 Jan 00:30 | Happy New Year: who wins the league in 2027? | new year forecast | | Facebook too; REFRESH the numbers on 31 Dec |
| scheduled 31 Dec 20:30 | The 2026 club awards | awards | | Facebook too |
| scheduled 31 Dec 17:00 | 2026: up or down? | up or down | | not on Facebook; replaced on 30 Dec (Como passed Hull as biggest climber); numbers to 29 Dec, true as dated, refresh optional |
| scheduled 31 Dec 13:00 | The five biggest shocks of 2026 | calendar | | Facebook too; check the matches of 26-30 Dec |
| 31 Dec 00:30 | Which coach had the strongest team? | skyline | | Facebook 2 Jan 17:00 |
| scheduled 1 Jan 13:00 | What year were you born? | born in | | moved from 31 Dec; Facebook 3 Jan 13:00 |
| 30 Dec 20:30 | Winner stays on: greatest teams | winner stays on | | yes given; Facebook 2 Jan 13:00 |
| 30 Dec 17:00 | Who rules Istanbul? | one city | 835 / / / | yes given; Facebook 1 Jan |
| dropped by the owner | Being a Man United fan | fan mood | | Instagram and TikTok; before Sunderland, 22:30 |
| dropped by the owner | Last club in the ring: giants of Europe | ball ring | | Instagram and TikTok |
| 30 Dec 00:31 | Five rivalries, fifty years | rivalry | 1306 / / / | data to 14 Dec |
| 29 Dec 20:29 | Hull City: from nearly the third tier to 9th | match preview | 145 / / / | Instagram and TikTok only (Facebook is full); kick-off 22:30 |
| 28 Dec 21:27 | Last club in the ring | ball ring | 171 / 214 / / | random draw |
| 29 Dec 13:03 | Guess the club, three rounds | guess the club | 952 / 138 / / | |
| 29 Dec 01:35 | Being a Man City fan | fan mood | 541 / 352 / / | new narrator |
| 30 Dec 13:00 | Who ruled world football? | ranking race | 132 / / / | data to 14 Dec |
| 28 Dec 19:05 | Best goal difference in the league: Brighton | level ladder | 126 / 353 / / | X left to the owner |
| 28 Dec 00:35 | Palace 1-1 Arsenal: is the race back on? | after the match | 122 / 383 / / | not on X |
| 27 Dec 21:45 | Man United 2-0 Forest: safe now? | after the match | 30 / 87 / / | not on X |
| 27 Dec 17:20 | What is Ordinal XI | intro | 124 / 83 / / | not on X |
| 27 Dec 16:20 | Arsenal at Crystal Palace | preview | 67 / 64 / / | |
| 27 Dec 16:20 | Man United v Forest | preview | 123 / 472 / / | |

## Lessons
- "Which level are you" ladders and self-mocking fan humour did far better in the reference posts than a plain bar race.
- "Guess the club" (Leeds) was not posted: Leeds lost on 26 Dec, so "highest ever" was no longer true. Records are checked on the posting day.
- Two clubs are called Liverpool in the archive; `make.py` takes the one with the higher peak.
- The live feed can stop minutes before full time when the data provider limits us; it recovers at the next try (`nextAttempt` in the feed). Plan about 30 minutes from the final whistle to the video.
- 28 Dec: post numbers could not be read in the daily run; the views column stays empty until they can. `live.sh` fails as a whole when one path gives 404 (a sim that does not exist): ask only for known ones.
- A yes that arrives at the planned minute is refused as "in the past": clear the time in the draft, then publish.
- Next subjects: Man City's gap to Arsenal after round 18 (29-30 Dec), Hull City in the top half, the relegation fight around Palace, Coventry and Ipswich.
- Views above were read on 28 Dec 19:00 from the profile pages in the browser (Instagram `/reels/`, TikTok profile). The two previews had 118 and 65 on Instagram, 149 (United) and 62 (Arsenal) on TikTok.
- Owner, 28 Dec: the videos are too alike. Never two videos of the same type in a row. New look: `lines` with `dur`, `VIDEO.raw`, `narr` for the voice (see the three 28 Dec folders).
- Check a club's curve for gaps before a line video (Deportivo has no data 2018-2026). Captions must not give the answer away.
- Owner, 28 Dec: the old narrator (Kokoro `bm_george`) sounded bad, and the voice must be free. New default: Supertonic speaker 5 (`st:5`, MIT licence), speed 1.06-1.1. Above 1.2 it swallows short sentences. Pocket TTS misread words. He likes it; every video gets it. He also wants more videos a day, short of looking like spam.
- Owner, 28 Dec 22:58: the new narrator is still not good enough. The mix was fixed (even lines, music further down under speech, one fixed gain); he then chose Qwen3-TTS "Aiden" (Apache 2.0) from samples, see `studio/narrate.py`. The automatic naturalness score could not tell liked from disliked voices, so his ear decides. It misreads now and then in long passages: record line by line and read back.
- 29 Dec: new looks: a tower of league places with a camera that follows one club (Hull), and split screens whose border moves year by year (rivalries). Rangers have no rating for 139 weeks (lower divisions): leave such weeks out and say so. Write "Fenerbahcheh" for the narrator. 
- 29 Dec: views were not read: the analytics tools are not free to use and this run had no browser on the profile pages. The views column stays open.
- Views read on 29 Dec 20:25 from the profile pages in the browser. Best so far: fan mood (538 on Instagram within 19 hours) and the quiz (425 within 7 hours); the old look had 30 to 126. The owner wants as many videos a day as possible without looking like spam, in different styles: four slots a day.
- Owner, 29 Dec 21:08: of the new videos he likes only the rivalry one. No second rounds of the fan mood or the ball ring; look for new ideas in the direction of the rivalry film (two colours, one moving border, quick answers). Foreign names must be pronounced right: list spellings under `try` in script.json and read the IPA lines in the narrate log.
- Spellings that the narrator says right (checked in IPA): Beshiktash (Beşiktaş); Eye-ax (Ajax), Fay-en-ord (Feyenoord), Seltic (Celtic), Galatasah-rye (Galatasaray), Fenerbahche / Fenerbahcheh (Fenerbahçe). "Dortmund" comes out unclear.
- Six ideas in the rivalry direction were sketched for the owner on 29 Dec (one city three clubs, tug of war, winner stays on, born in, when did Manchester change colour, league v league); he chose one city, winner stays on, born in and league v league (now real European Cup results: our rating has England ahead nearly always, a dull and doubtful story). Free slots start 31 Dec 17:00.
- 29 Dec: Istanbul video rebuilt at the owner's request: the ruler of a time is the club with the highest rating then (not the share of years); ends on the current leader. Use this rule for the next cities.
- Owner, 29 Dec 22:17: share everything in order, every day the maximum number of videos, all different. The team now schedules without asking for each video (limits in `TEAM.md`).
- Owner, 29 Dec 22:36: Thursday 31 Dec is all New Year videos, and he wants videos about the best coaches. The five films are made; free slots start 1 Jan 20:30. More coach films are wanted (coach v coach, who improved his club most). The archive misses years of some coaches (Mourinho: Porto, Chelsea to early 2007, half of Inter), so never compare totals or win rates without checking their matches per club; the strongest team holds up.
- Refresh on 31 Dec before 12:30, after the matches of 30 Dec: `live.sh` with the six league sims, `ASOF='30 Dec 2026' python3 videos/prep-newyear.py`, check that every narrated up or down and every favourite still holds, render, replace the video in the scheduled post. The coordinator session of 29 Dec does this itself; the daily run leaves it alone.
- Owner, 29 Dec 23:57: check after every video whether the voice came out right. `make.py` now does this on the finished mp4; the ten narrated films already scheduled all pass.
- More spellings (IPA): Zee-dahn (Zidane), Gwar-dee-ola (Guardiola), Al Hee-lahl (Al Hilal). Fine as written: Mourinho, Ancelotti, Valverde, Klopp, Luis Enrique, Augsburg, Bodo Glimt.
- 30 Dec: free slots start 2 Jan 20:30 (Instagram, TikTok) and 5 Jan 17:00 (Facebook). Views were not read (no browser on the profile pages).
- 30 Dec: after Hull 0-5 Leeds, Hull (+97) are no longer the biggest climbers of 2026: Como (+100) are. The narrator now says "Up! And way up." and the banner says WHAT A YEAR. A weekly value is the rating at the END of its week, so that film runs from 4 Jan, not 1 Jan: keep "4 Jan" in the source line when it is refreshed.
- "Which coach improved his club most of all?" cannot be claimed: many English climbs since 1976 have no coach in the archive (Watford, Wimbledon, Wigan, Swindon). Compare named coaches only and ask who is missing.
- Unbeaten runs are not safe either: the archive's runs for FCSB and Bayern differ from the known ones. Do not use before it is explained.
- Test a threshold (favourite = above 50%) on unrounded values.
- Ideas kept: the football capital of Europe (best two clubs per city), champions of England who never met.
- Owner, 30 Dec 16:33: why do the videos stop at 14 December? The archive is monthly and the films printed the first day of its last week. Fixed in `hist.py` and `make.py` (58 clubs compared with the site: no difference). "Winner stays on" and "Who rules London?" were rebuilt to 30 Dec. London needs one more refresh on 1 Jan before 20:30.
- Instagram views read on 30 Dec 18:45 (free: the Insights page of the project account in the browser; it has no watch time). Two or three known rivals in one frame, a quiz and fan mood reach 541 to 1,306; Istanbul had 835 after 1 h 40 min. A plain ranking race, previews and a single club's story stay at 125 to 180. All views come from non-followers; 35 interactions and no shares in total, so the films are seen but not passed on.
- 30 Dec 20:45: the three short duels are data-driven (`videos/prep-duels.py`); more pairs need only a new entry. Free slots now: 3 Jan 00:30, 3 Jan 20:30 and later (Instagram, TikTok); Facebook from 5 Jan 17:00.
- Owner, 30 Dec 20:30: no decades format; longer, better films; rivalries told by the coaches; a long top ten of all UEFA clubs since 1976. Four films made with `videos/acts.py` (`words` writes the lines, `data` lays out the acts from the recorded voice; it stops when an act no longer agrees with the data). The short duels of 30 Dec are replaced and must not be posted.
- Schedule of the four (Instagram, TikTok): gala-fener-coaches 1 Jan 17:00; clasico-coaches 2 Jan 20:30; united-liverpool-coaches 3 Jan 17:00; uefa-top-ten 3 Jan 20:30. Free slots after that: 3 Jan 00:30, then from 4 Jan 13:00.
- REFRESH on the posting day, before noon: `live.sh`, `python3 videos/acts.py data`, `make.py`, replace the media in the scheduled post. Read the "And today?" line of each film first: Barcelona lead Madrid by only 26 points and Arsenal lead Barcelona by 21, so one round can make the line false. If the leader changed, record a new line; do not post the old one.
- Facebook for these four is not scheduled yet: put the refreshed files there, two a day, from 5 Jan 17:00.
- Narrator: "Real Madrid" as the first words of a film comes out as "Braille"; start with the other club. "Then Pep Guardiola returns" is right, "Guardiola again" is not.
- 31 Dec 09:30: the four New Year films were refreshed to 30 Dec and replaced in their posts (same times). Burnley 4 wins in 43, Arsenal 87% for the title; "Way down" moved from Chelsea (-49) to Napoli (-66). No top-five-league or Champions League result of 21-30 Dec belongs in the five shocks.
- 31 Dec 11:45, daily run: every post of the last day went out (Instagram, TikTok, Facebook). The next 24 hours were full, so three films were made for the next free slots; a fourth was left out, no subject was strong enough under the trial rules. Free now: 4 Jan 20:30, then from 5 Jan 00:30 (Instagram, TikTok); Facebook 5 Jan 17:00, 6 Jan 13:00 and 17:00, 7 Jan 13:00 are kept for the four coach films, then the Dutch and Milan films from 8 Jan.
- London was rebuilt with the evening matches of 30 Dec and replaced in its post; no London club plays before 1 Jan 20:30. A film made on the evening of a matchday says `ASOF` = that day but misses the late matches: United or Liverpool and the top ten were also made at 21:27 on 30 Dec, so refresh both on 3 Jan. Clasico: no Spanish match before 2 Jan 20:30.
- `acts.py` has two new options: `exact=True` for a duel (short spells of the lead are shown) and kind `trio` (three clubs). `words` now takes slugs too, so that it does not rewrite the finished films.
- Control failed the Dutch film once: "never more than a few months" ignored that the archive starts in Dec 1975 while the films start in Dec 1976 (Feyenoord led for about 14 months). For "never" and "longest", count from the first week of the archive. "One coach took two of them" also read as unique; Leo Beenhakker did it too.
- Spellings (IPA): Lee-on (Lyon; "Lyon" alone comes out as "lion"), Boss (Bosz), Gay-rets (Gerets), Yoll (Jol). Fine as written: Sacchi, Trapattoni, Mancini, Allegri, van Gaal. A one-word answer needs about 0.3 s after the impact sound, or the effect hides it.
- Views were not read on 31 Dec (the analytics tools cost credits and this run had no browser on the profile pages).
- 1 Jan 11:55, daily run: every post of the last day went out. The next 24 hours and all slots to 4 Jan 17:00 were full, so three films were made for the next free ones. Galatasaray or Fenerbahçe is now also on Facebook, 5 Jan 17:00 (Facebook slots then free: 6 Jan 13:00 and 17:00, 7 Jan 13:00 for the other coach films). Free now (Instagram, TikTok): 5 Jan 13:00, 5 Jan 20:30, then from 6 Jan.
- REFRESH of the scarf on 4 Jan: `live.sh /api/elo/live`, check that Rangers v Celtic of 3 Jan is in `applied`, `acts.py data 2027-01-05-celtic-or-rangers`, `make.py`, look at the last frames, replace the media in the post before 00:30. Today Celtic 1,688, Rangers 1,656. If Rangers lead, put the recorded line "And today? Rangers!" in `acts.py`; "And today? Seltic, by a hair." is recorded too.
- Best subject for 5 Jan 13:00: Leeds United have been above Manchester United since 23 Nov 2026, for the first time since August 1992 (1,890 v 1,873 on 1 Jan). Both play before it (Leeds v Everton 1 Jan 23:00, Brighton v United 2 Jan 15:30), so make it on 3 or 4 Jan and only if it is still true. That is why the slot was left empty.
- Control failed Boca or River once: "on our rating Boca are still ahead" (after the 2018 final) was true for the half-year average only, River led the weekly rating. A spoken sentence about "our rating" must hold for the weekly value too.
- `acts.py`: a fifth value in an act = seconds the film rests on that week (short reigns flashed past their own card); weeks without a rating are allowed (Rangers 2013-16). `slimCard` is in `lib.js`.
- The archive has no coaches for Scotland before 2005 nor for Argentina before 2026: names there need two web sources. Other rivalries with many changes of the lead: Beşiktaş v Trabzonspor (17), Roma v Lazio (17), Benfica, Porto, Sporting (21). No story: Juventus v Torino (never changes).
- Spelling (IPA): Posta-cog-loo (Postecoglou). Fine as written: Bianchi, Maradona, Libertadores, O'Neill, Gerrard.
- Views were not read on 1 Jan (the analytics tools are not used, no browser in this run).
- 1 Jan 12:00: all films scheduled to 5 Jan were rendered again with the lower cover and the follow line, and replaced in their posts, except four that get a data refresh first and still hold the old file: Clasico (2 Jan), United or Liverpool and top ten (3 Jan), Celtic or Rangers (4 Jan). Gala v Fener and London hold the data of 1 Jan (no change since 30 Dec). Instagram profile: new name, bio and category label. Views on 1 Jan 11:25: five rivalries 1,300, Istanbul 1,100, guess the club 953, City fan 541, strongest teams by coach 345, champions 2027 203-247 after 11 hours.
- 2 Jan 11:45, daily run: every post of the last day went out. The next 24 hours and all slots to 5 Jan 17:00 were full, except 5 Jan 13:00 (kept for Leeds above Manchester United, to be made on 3 or 4 Jan), so three films were made for the next free ones. Clasico was rebuilt to 2 Jan with the new cover and replaced in its post; City v Spurs still holds (kick-off 3 Jan 19:30). Free now (Instagram, TikTok): 5 Jan 13:00, 6 Jan 17:00 and later.
- REFRESH on 3 Jan before noon: United or Liverpool and the top ten (`acts.py data`, `make.py`, replace the media).
- REFRESH of the derby quiz on 5 Jan: `live.sh /api/elo/live`, `python3 videos/2027-01-06-guess-the-derby/prep.py`, `make.py`. Matches of 5 Jan end after it, so the date must be 4 Jan: make it in the morning run.
- Fixed in `lib.js`: on the last week the big year came from the Monday of the week (28 Dec: "2026" beside "to 2 Jan 2027"). It is now the year of `ASOF` (`yearOn`). Ratings round half up, as on the site. The Facebook copy of Galatasaray or Fenerbahçe (5 Jan 17:00) still holds the old file: replace it.
- One coach on both sides (Bosz, Güneş, Hitzfeld) is now told three times: leave that idea alone for a while.
- Spellings (IPA): Shenol Goonesh (Şenol Güneş), Ott-mar Hits-feld (Hitzfeld). Fine as written: Beshiktash, Trabzonspor, Dortmund, Bayern, Betis, Lazio, Sevilla.
- Views were not read on 2 Jan (the analytics tools cost credits, no browser in this run).
