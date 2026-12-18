"""Share cards (Open Graph images, 1200x630) for the home page and every rated club, drawn from
the latest archive snapshot. Written to web/cards/ at deploy time (not committed).
Usage: python tools/build_cards.py [live-elo.json]
With the live Elo (GET /api/elo/live) the cards show today's provisional ratings; the deploy
workflow fetches it, and runs daily so shared cards stay current."""
import json
from datetime import date, timedelta
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / 'web'
OUT = WEB / 'cards'
W, H = 1200, 630
GREEN, DEEP, GOLD, CREAM, MUTED = (23, 59, 50), (15, 40, 34), (201, 164, 92), (246, 241, 230), (170, 190, 178)
F = lambda n, s: ImageFont.truetype(str(WEB / 'fonts' / f'ordinal-{n}.ttf'), s)
SERIF, SANS, SANSB = 2, 6, 8
EPOCH = date(1975, 12, 29)
COUNTRY = {'england': 'England', 'korea-republic': 'South Korea', 'united-states': 'USA', 'czech-republic': 'Czechia',
           'bosnia-herzegovina': 'Bosnia and Herzegovina', 'saudi-arabia': 'Saudi Arabia', 'northern-ireland': 'Northern Ireland',
           'ireland-republic': 'Ireland', 'china-pr': 'China', 'south-africa': 'South Africa', 'north-macedonia': 'North Macedonia'}
country_name = lambda c: COUNTRY.get(c, c.replace('-', ' ').title())
_l = Image.open(WEB / 'brand' / 'ordinal-xi.png').convert('RGBA').resize((64, 64))
logo = Image.new('RGBA', _l.size, CREAM + (0,)); logo.putalpha(_l.getchannel('A'))   # cream mark on the dark band

def base(subtitle):
    im = Image.new('RGB', (W, H), GREEN)
    d = ImageDraw.Draw(im)
    d.rectangle([0, H - 70, W, H], fill=DEEP)
    im.paste(logo, (60, H - 67), logo)
    d.text((140, H - 52), 'ORDINAL XI', font=F(SERIF, 34), fill=CREAM)
    d.text((W - 60, H - 35), subtitle, font=F(SANS, 24), fill=MUTED, anchor='rm')
    return im, d

def fit(d, text, n, size, width):
    while size > 30 and d.textlength(text, font=F(n, size)) > width: size -= 4
    return F(n, size)

def spark(d, points, box):
    x0, y0, x1, y1 = box
    if len(points) < 2: return
    lo, hi = min(points), max(points); hi = hi if hi > lo else lo + 1
    xy = [(x0 + (x1 - x0) * i / (len(points) - 1), y1 - (y1 - y0) * (v - lo) / (hi - lo)) for i, v in enumerate(points)]
    d.line(xy, fill=GOLD, width=5, joint='curve')
    d.ellipse([xy[-1][0] - 8, xy[-1][1] - 8, xy[-1][0] + 8, xy[-1][1] + 8], fill=GOLD)
    d.text((x0, y1 + 14), f'{lo:.0f}', font=F(SANS, 22), fill=MUTED)
    d.text((x0, y0 - 34), f'{hi:.0f}', font=F(SANS, 22), fill=MUTED)

def main(live_path=None):
    meta = json.loads((WEB / 'meta.json').read_text())
    snap = json.loads((WEB / f"clubs-{meta['clubs'][-1]}.json").read_text())
    day = snap['date']
    # Same rows as the worker's ratings.mjs (league rows plus cup participants), so ranks agree.
    rows = sorted({r[6]: r for r in snap['rows'] + list(snap.get('cupRatings', {}).values())}.values(), key=lambda r: -r[2])
    live = {}
    if live_path:
        try:
            lc = json.loads(Path(live_path).read_text())['clubs']
            live = {r[6]: r[2] for r in lc['rows']}; day = lc.get('through') or day
            rows = sorted(([*r[:2], live.get(r[6], r[2]), *r[3:]] for r in rows), key=lambda r: -r[2])
        except Exception as e:
            print('live Elo unavailable, archive values used:', e)
    (OUT / 'clubs').mkdir(parents=True, exist_ok=True)
    by_country = {}
    for r in rows: by_country.setdefault(r[1], []).append(r)
    since = date.fromisoformat(day) - timedelta(days=5 * 365)
    for world, r in enumerate(rows, 1):
        name, country, elo, cid = r[0], r[1], r[2], r[6]
        local = by_country[country].index(r) + 1
        im, d = base(f'Elo · {day}')
        d.text((60, 60), country_name(country).upper(), font=F(SANSB, 28), fill=GOLD)
        d.text((60, 100), name, font=fit(d, name, SERIF, 92, 1080), fill=CREAM)
        d.text((60, 255), f'{elo:.0f}', font=F(SANSB, 140), fill=CREAM)
        d.text((60, 430), f'#{local} in {country_name(country)}   ·   #{world} in the world', font=F(SANS, 34), fill=CREAM)
        hist = WEB / 'history' / 'clubs' / f'{cid}.json'
        if hist.exists():
            pts = [v / 10 for w, v in json.loads(hist.read_text()) if EPOCH + timedelta(weeks=w) >= since] + ([elo] if cid in live else [])
            spark(d, pts, (640, 290, 1140, 470))
            d.text((1140, 255), 'last 5 years', font=F(SANS, 22), fill=MUTED, anchor='ra')
        im.save(OUT / 'clubs' / f'{cid}.png', optimize=False)
    # Home card: the world top 5.
    im, d = base(f'Club Elo ratings · {day}')
    d.text((60, 60), 'FOOTBALL RATINGS & HISTORY', font=F(SANSB, 28), fill=GOLD)
    d.text((60, 100), 'The world’s strongest clubs', font=F(SERIF, 76), fill=CREAM)
    for i, r in enumerate(rows[:5]):
        y = 230 + i * 64
        d.text((60, y + 4), f'{i + 1}', font=F(SANSB, 40), fill=GOLD)
        d.text((120, y + 4), r[0], font=F(SANS, 40), fill=CREAM)
        d.text((W - 60, y + 4), f'{r[2]:.0f}', font=F(SANSB, 40), fill=CREAM, anchor='ra')
    im.save(OUT / 'home.png', optimize=False)
    print(len(rows), 'club cards,', day)

if __name__ == '__main__':
    import sys
    main(sys.argv[1] if len(sys.argv) > 1 else None)
