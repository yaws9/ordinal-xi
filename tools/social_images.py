"""Ready-to-post social images from The Daily Ordinal (tools/daily.mjs output).

Every image carries one real number from the site, the source line and the site address. Written
by the season-sim workflow next to daily.json and published to R2 (served at /api/db/social/...);
the unlisted /social/ page lists them with a suggested caption for each account.

Usage: python tools/social_images.py daily.json OUT_DIR
  -> OUT_DIR/<n>.png (1080x1350, the 4:5 portrait that Instagram, Threads, X and TikTok photo posts
     all show uncropped) and OUT_DIR/index.json
"""
import json, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / 'web'
W, H = 1080, 1350
SIZES = {'post': (1080, 1350), 'story': (1080, 1920), 'x': (1600, 900)}
GREEN, DEEP, GOLD, CREAM, MUTED = (23, 59, 50), (15, 40, 34), (201, 164, 92), (246, 241, 230), (170, 190, 178)
F = lambda n, s: ImageFont.truetype(str(WEB / 'fonts' / f'ordinal-{n}.ttf'), s)
SERIF, SANS, SANSB = 2, 6, 8
KIND = {'RECORD': 'NEW RECORD', 'UPSET': 'UPSET OF THE WEEK', 'TITLE RACE': 'TITLE RACE', 'RISING': 'RISING',
        'DECLINING': 'FALLING', 'MILESTONE': 'TOP OF EUROPE', 'OVERTAKE': 'OVERTAKE', 'LOW': 'LOW POINT', 'BIG MATCH': 'MATCH OF THE WEEK'}
TAGS = {'RECORD': '#football #elo #record', 'UPSET': '#football #upset #elo', 'TITLE RACE': '#football #titlerace #simulation',
        'RISING': '#football #elo #form', 'DECLINING': '#football #elo #form', 'MILESTONE': '#football #elo #ranking', 'OVERTAKE': '#football #elo #ranking', 'LOW': '#football #elo #history',
        'BIG MATCH': '#football #matchday #elo'}
_l = Image.open(WEB / 'brand' / 'ordinal-xi.png').convert('RGBA').resize((96, 96))
LOGO = Image.new('RGBA', _l.size, CREAM + (0,)); LOGO.putalpha(_l.getchannel('A'))


def wrap(d, text, font, width):
    lines, line = [], ''
    for word in text.split():
        test = (line + ' ' + word).strip()
        if d.textlength(test, font=font) <= width: line = test
        else: lines.append(line); line = word
    if line: lines.append(line)
    return lines


def frame(kind, stamp):
    global W, H
    im = Image.new('RGB', (W, H), GREEN)
    d = ImageDraw.Draw(im)
    d.rectangle([0, H - 150, W, H], fill=DEEP)
    im.paste(LOGO, (72, H - 123), LOGO)
    d.text((186, H - 102), 'ORDINAL XI', font=F(SERIF, 44), fill=CREAM)
    d.text((W - 72, H - 76), 'ordinalxi.com', font=F(SANS, 32), fill=MUTED, anchor='rm')
    d.text((72, 96), KIND.get(kind, kind), font=F(SANSB, 34), fill=GOLD)
    d.line([72, 152, 252, 152], fill=GOLD, width=4)
    d.text((72, H - 196), stamp, font=F(SANS, 26), fill=MUTED)
    return im, d


def story(h, stamp):
    im, d = frame(h['kind'], stamp)
    title, text = h['title']['en'], h['text']['en']
    size = 84 if H > W else 70
    while size > 48:
        tl = wrap(d, title, F(SERIF, size), W - 144)
        if len(tl) <= 4: break
        size -= 6
    y = 210
    for line in tl:
        d.text((72, y), line, font=F(SERIF, size), fill=CREAM); y += int(size * 1.12)
    y += 40
    width = W - 144 if H > W else int(W * 0.55)
    for line in wrap(d, text, F(SANS, 40), width)[:7 if H > W else 4]:
        d.text((72, y), line, font=F(SANS, 40), fill=(220, 230, 223)); y += 56
    fig = h.get('figure')
    if fig:
        if H > W:   # portrait and story: the number below the text
            top = max(y + 60, H - 510 - (H - 1350) // 2)
            d.text((72, top), fig['value'], font=F(SERIF, 190), fill=GOLD)
            d.text((76, top + 220), fig['label'], font=F(SANS, 36), fill=MUTED)
        else:       # landscape: the number on the right
            d.text((W - 72, 300), fig['value'], font=F(SERIF, 170), fill=GOLD, anchor='ra')
            for i, line in enumerate(wrap(d, fig['label'], F(SANS, 32), int(W * 0.32))[:2]):
                d.text((W - 72, 500 + 42 * i), line, font=F(SANS, 32), fill=MUTED, anchor='ra')
    return im


def table(kind, title, rows, stamp):
    im, d = frame(kind, stamp)
    d.text((72, 200), title, font=F(SERIF, 72), fill=CREAM)
    y = 340
    for i, (name, value, up) in enumerate(rows[:6 if H > W else 3]):
        d.text((72, y), f'{i + 1}', font=F(SANS, 40), fill=MUTED)
        d.text((140, y), name, font=fit(d, name, 46, 700), fill=CREAM)
        d.text((W - 72, y + 4), value, font=F(SANSB, 44), fill=(140, 214, 160) if up else (232, 140, 120), anchor='ra')
        d.line([72, y + 86, W - 72, y + 86], fill=(52, 86, 74), width=2)
        y += 118 if H > W else 100
    return im


def fit(d, text, size, width):
    while size > 28 and d.textlength(text, font=F(SANS, size)) > width: size -= 2
    return F(SANS, size)


def main(daily_path, out_dir):
    daily = json.loads(Path(daily_path).read_text())
    out = Path(out_dir); out.mkdir(parents=True, exist_ok=True)
    stamp = 'Elo through ' + daily.get('eloThrough', '') + ' · model v4'
    items = []
    def save(make, kind, caption, href):
        # One item, three sizes: 4:5 post (n.png), 9:16 story (n-story.png), 16:9 for X (n-x.png).
        global W, H
        n = len(items) + 1
        for name, (w, h) in SIZES.items():
            W, H = w, h
            make().save(out / (f'{n}.png' if name == 'post' else f'{n}-{name}.png'), optimize=False)
        W, H = SIZES['post']
        items.append({'file': f'{n}.png', 'story': f'{n}-story.png', 'x': f'{n}-x.png', 'kind': kind, 'caption': caption, 'link': 'https://ordinalxi.com' + (href or '/')})
    for h in daily.get('headlines', []):
        if not h.get('title'):
            continue
        cap = f"{h['title']['en']}. {h['text']['en']}\n\nFull ratings: ordinalxi.com\n{TAGS.get(h['kind'], '#football #elo')}"
        save(lambda h=h: story(h, stamp), h['kind'], cap, h.get('href'))
    r = [(m['name'], f"+{m['change']:.1f}", True) for m in daily.get('risers', [])]
    if len(r) >= 3:
        save(lambda: table('RISING', 'Biggest risers · 7 days', r, stamp), 'RISING',
             'Biggest Elo risers of the last 7 days: ' + ', '.join(f'{n} {v}' for n, v, _ in r[:5]) + '.\n\nordinalxi.com\n#football #elo #form', '/')
    f = [(m['name'], f"−{-m['change']:.1f}", False) for m in daily.get('fallers', [])]
    if len(f) >= 3:
        save(lambda: table('DECLINING', 'Biggest fallers · 7 days', f, stamp), 'DECLINING',
             'Biggest Elo falls of the last 7 days: ' + ', '.join(f'{n} {v}' for n, v, _ in f[:5]) + '.\n\nordinalxi.com\n#football #elo #form', '/')
    races = sorted(daily.get('titleRaces', []), key=lambda x: x['p'])[:6]
    if races:
        rows = [(f"{x['name']}: {x['leader']}", f"{x['p'] * 100:.0f}%", True) for x in races]
        save(lambda: table('TITLE RACE', 'Title chances', rows, stamp), 'TITLE RACE',
             'Title chances from 20,000 simulated seasons: ' + '; '.join(f"{x['name']} {x['leader']} {x['p'] * 100:.0f}%" for x in races) + '.\n\nordinalxi.com/sim/\n#football #titlerace', '/sim/')
    (out / 'index.json').write_text(json.dumps({'generatedAt': daily.get('generatedAt'), 'eloThrough': daily.get('eloThrough'), 'items': items}, ensure_ascii=False))
    print(f'social images: {len(items)}')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
