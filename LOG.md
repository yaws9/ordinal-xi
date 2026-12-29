# Log (newest first)
| Posted (Istanbul) | Video | Type | Views IG / TT / FB / X | Note |
|---|---|---|---|---|
| waiting for a yes, 30 Dec 17:00 | Five rivalries, fifty years | rivalry | | data to 14 Dec |
| waiting for a yes, 29 Dec 20:30 | Hull City: from nearly the third tier to 9th | match preview | | Instagram and TikTok only (Facebook is full); kick-off 22:30 |
| 28 Dec 21:27 | Last club in the ring | ball ring | | random draw |
| scheduled 29 Dec 13:00 | Guess the club, three rounds | guess the club | | |
| 29 Dec 01:35 | Being a Man City fan | fan mood | | new narrator |
| scheduled 30 Dec 13:00 | Who ruled world football? | ranking race | | data to 14 Dec |
| 28 Dec 19:05 | Best goal difference in the league: Brighton | level ladder | | X left to the owner |
| 28 Dec 00:35 | Palace 1-1 Arsenal: is the race back on? | after the match | 117 / 216 / / | not on X |
| 27 Dec 21:45 | Man United 2-0 Forest: safe now? | after the match | 26 / 81 / / | not on X |
| 27 Dec 17:20 | What is Ordinal XI | intro | 119 / 83 / / | not on X |
| 27 Dec 16:20 | Arsenal at Crystal Palace | preview | | |
| 27 Dec 16:20 | Man United v Forest | preview | | |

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
- 29 Dec: new looks: a tower of league places with a camera that follows one club (Hull), and split screens whose border moves year by year (rivalries). Rangers have no rating for 139 weeks (lower divisions): leave such weeks out and say so. Write "Fenerbahcheh" for the narrator. Free slot: 30 Dec 20:30, Instagram and TikTok.
- 29 Dec: views were not read: the analytics tools are not free to use and this run had no browser on the profile pages. The views column stays open.
