"""Animated vertical story video (1080x1920, 30 fps) from story facts + a placeholder script.

Deterministic: no model calls. Scripts reference facts ({s3.elo_delta_signed});
fill() substitutes them, check() refuses any number typed into a script.
Audio is optional: with a voice manifest each scene lasts as long as its speech.
"""
from __future__ import annotations
import json, math, re, subprocess, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
FONTS = ROOT / 'web/fonts'
W, H, FPS = 1080, 1920, 30
BG, PAPER, GOLD, MUTED, UP, DOWN = (16, 45, 37), (244, 239, 223), (195, 170, 117), (150, 170, 160), (111, 196, 140), (226, 120, 98)
SAFE_X0, SAFE_X1 = 84, 948           # right side kept clear of platform buttons
font = lambda i, s: ImageFont.truetype(str(FONTS / f'ordinal-{i}.ttf'), s)
SERIF, SERIF_B, SANS, SANS_SB, SANS_B = (lambda s: font(1, s)), (lambda s: font(2, s)), (lambda s: font(5, s)), (lambda s: font(7, s)), (lambda s: font(8, s))
LABELS = {
 'tr': {'rank': 'Dünya sırası', 'elo': 'Elo', 'record': 'G-B-M', 'now': 'bugün', 'career': 'Kariyer boyunca kulüplerinin Elo puanı', 'follow': 'Takip et', 'source': 'Veri: Ordinal XI Elo arşivi'},
 'en': {'rank': 'World rank', 'elo': 'Elo', 'record': 'W-D-L', 'now': 'now', 'career': 'Elo of his clubs across the career', 'follow': 'Follow', 'source': 'Data: Ordinal XI Elo archive'},
}
PLACE = re.compile(r'\{([a-z0-9_.]+)\}')

def check(script: dict, facts: dict) -> None:
    """Every number on screen or in the caption comes from facts: narration, big/small scene
    text, the title and the post copy are all scanned (hashtags excepted)."""
    def scan(where, text):
        for key in PLACE.findall(text):
            if key not in facts:
                raise ValueError(f'{where}: unknown fact {{{key}}}')
        if re.search(r'\d', PLACE.sub('', text)):
            raise ValueError(f'{where}: numbers must come from facts, not the script: {text!r}')
    for lang, text in script.get('title', {}).items(): scan(f'title/{lang}', text)
    for lang, copy in script.get('copy', {}).items():
        if copy.get('caption'): scan(f'copy/{lang}', copy['caption'])
    for scene in script['scenes']:
        for field in ('text', 'big', 'small'):
            for lang, text in scene.get(field, {}).items():
                scan(f'{scene["id"]}/{field}/{lang}', text)

def fill(text: str, facts: dict, lang: str) -> str:
    def value(m):
        v = facts[m.group(1)]
        return v.get(lang, '') if isinstance(v, dict) else str(v)
    return PLACE.sub(value, text)

ease = lambda t: 1 - (1 - max(0, min(1, t))) ** 3
hexrgb = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
def club_color(colors):
    """Readable line colour on the dark background: white kits use their second colour."""
    c1, c2 = hexrgb(colors[0]), hexrgb(colors[1])
    lum = lambda c: 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]
    if lum(c1) > 235: return c2 if 70 < lum(c2) < 235 else (205, 205, 205)
    return c1 if lum(c1) > 60 else (c2 if lum(c2) > 60 else GOLD)

def text_center(d, y, s, f, fill=PAPER):
    w = d.textlength(s, font=f)
    d.text(((SAFE_X0 + SAFE_X1) / 2 - w / 2, y), s, font=f, fill=fill)

def wrap(d, s, f, width):
    lines, line = [], ''
    for word in s.split():
        test = (line + ' ' + word).strip()
        if d.textlength(test, font=f) <= width or not line:
            line = test
        else:
            lines.append(line); line = word
    return lines + ([line] if line else [])

def caption(d, text, t):
    """Narration shown in pages of a few words, timed across the scene."""
    words = text.split()
    if not words:
        return
    pages = [' '.join(words[i:i + 6]) for i in range(0, len(words), 6)]
    page = pages[min(len(pages) - 1, int(t * len(pages)))]
    f = SANS_SB(50)
    lines = wrap(d, page, f, SAFE_X1 - SAFE_X0 - 60)
    y = 1400
    for line in lines[:2]:
        w = d.textlength(line, font=f)
        x = (SAFE_X0 + SAFE_X1) / 2 - w / 2
        d.rounded_rectangle((x - 22, y - 6, x + w + 22, y + 64), 12, fill=(8, 24, 20))
        d.text((x, y), line, font=f, fill=PAPER)
        y += 78

def chrome(d, title, lang):
    d.text((SAFE_X0, 120), 'ORDINAL XI', font=SANS_B(30), fill=GOLD)
    d.text((SAFE_X0, 160), title, font=SANS(30), fill=MUTED)
    d.text((SAFE_X0, 1660), LABELS[lang]['source'], font=SANS(26), fill=MUTED)

def line_chart(d, box, series, t, color, lo=None, hi=None, segments=None):
    x0, y0, x1, y1 = box
    pts = [p for p in series if p[1] is not None]
    if len(pts) < 2:
        return
    lo = lo if lo is not None else min(p[1] for p in pts) - 15
    hi = hi if hi is not None else max(p[1] for p in pts) + 15
    a, b = pts[0][0], pts[-1][0]
    X = lambda w: x0 + (w - a) / max(1, b - a) * (x1 - x0)
    Y = lambda v: y1 - (v - lo) / max(1, hi - lo) * (y1 - y0)
    for g in range(4):  # gridlines with values
        v = lo + (hi - lo) * g / 3
        y = Y(v)
        d.line((x0, y, x1, y), fill=(36, 70, 60), width=2)
        d.text((x1 - 90, y - 34), f'{v:.0f}', font=SANS(26), fill=MUTED)
    upto = a + (b - a) * ease(t)
    seg_colors = segments or [(a, b, color)]
    for sa, sb, col in seg_colors:
        seg = [(X(w), Y(v)) for w, v in pts if sa <= w <= min(sb, upto)]
        if len(seg) > 1:
            d.line(seg, fill=col, width=9, joint='curve')
    last = [p for p in pts if p[0] <= upto]
    if last:
        w, v = last[-1]
        d.ellipse((X(w) - 13, Y(v) - 13, X(w) + 13, Y(v) + 13), fill=PAPER)

def scene_spell(img, d, s, t, lang, colors, idx, total):
    c1, c2 = [hexrgb(c) for c in colors]
    d.rectangle((0, 230, W, 246), fill=c1)
    d.rectangle((0, 246, W, 254), fill=c2)
    d.text((SAFE_X0, 290), f'{idx}/{total}', font=SANS_SB(34), fill=GOLD)
    name = s['club_name']
    f = SERIF_B(112 if len(name) < 14 else 92)
    d.text((SAFE_X0, 330), name, font=f, fill=PAPER)
    years = f"{s['year_from']} – {LABELS[lang]['now'] if s['ongoing'] else s['year_to']}"
    d.text((SAFE_X0, 470), years, font=SANS(46), fill=MUTED)
    k = ease(t / 0.7)
    elo = s['elo_start'] + (s['elo_end'] - s['elo_start']) * k
    d.text((SAFE_X0, 560), LABELS[lang]['elo'], font=SANS_SB(34), fill=GOLD)
    d.text((SAFE_X0, 600), f'{elo:.0f}', font=SANS_B(150), fill=PAPER)
    if t > 0.55:
        delta = s['elo_delta']
        chip = f"{delta:+d}"
        col = UP if delta > 0 else DOWN if delta < 0 else MUTED
        x = SAFE_X0 + d.textlength(f"{s['elo_end']}", font=SANS_B(150)) + 30
        d.rounded_rectangle((x, 650, x + 40 + d.textlength(chip, font=SANS_B(64)), 740), 16, fill=col)
        d.text((x + 20, 655), chip, font=SANS_B(64), fill=BG)
    d.text((SAFE_X0, 790), f"{LABELS[lang]['rank']}: {s['rank_start']}  →  {s['rank_end'] if t > 0.45 else '…'}", font=SANS_SB(46), fill=PAPER)
    line_chart(d, (SAFE_X0, 900, SAFE_X1, 1240), s['series'], t / 0.85, club_color(colors))
    rec = f"{LABELS[lang]['record']}  {s['won']}-{s['drawn']}-{s['lost']}"
    d.text((SAFE_X0, 1290), rec, font=SANS(38), fill=MUTED)

def scene_text(d, big, small, t):
    f = SERIF_B(104)
    lines = wrap(d, big, f, SAFE_X1 - SAFE_X0)
    y = 560 - len(lines) * 60
    for i, line in enumerate(lines):
        a = ease((t - i * 0.08) / 0.3)
        text_center(d, y + i * 120 + (1 - a) * 30, line, f, tuple(int(BG[j] + (PAPER[j] - BG[j]) * a) for j in range(3)))
    if small:
        text_center(d, y + len(lines) * 120 + 40, small, SANS(44), MUTED)

def scene_career(d, story, t, lang):
    d.text((SAFE_X0, 300), LABELS[lang]['career'], font=SANS_SB(44), fill=PAPER)
    series, segs = [], []
    for s in story['spells']:
        own = [p for p in s['series'] if _w(s['from']) <= p[0] <= _w(s['to'])]
        if own:
            col = club_color(story['colors'][s['club']])
            segs.append((own, col)); series += own
    x0, y0, x1, y1 = SAFE_X0, 420, SAFE_X1, 1120
    lo, hi = min(p[1] for p in series) - 15, max(p[1] for p in series) + 15
    a, b = series[0][0], series[-1][0]
    X = lambda w: x0 + (w - a) / max(1, b - a) * (x1 - x0)
    Y = lambda v: y1 - (v - lo) / max(1, hi - lo) * (y1 - y0)
    for g in range(4):
        v = lo + (hi - lo) * g / 3; y = Y(v)
        d.line((x0, y, x1, y), fill=(36, 70, 60), width=2); d.text((x1 - 90, y - 34), f'{v:.0f}', font=SANS(26), fill=MUTED)
    upto = a + (b - a) * ease(t / 0.8)
    for own, col in segs:   # each club drawn on its own: no false joins between clubs
        pts = [(X(w), Y(v)) for w, v in own if w <= upto]
        if len(pts) > 1: d.line(pts, fill=col, width=9, joint='curve')
    y = 1160
    for i, s in enumerate(story['spells']):
        col = club_color(story['colors'][s['club']])
        cx, cy = SAFE_X0 + (i % 2) * 440, y + (i // 2) * 52
        d.rectangle((cx, cy + 12, cx + 24, cy + 36), fill=col)
        end = LABELS[lang]['now'] if s['ongoing'] else s['year_to'][2:]
        d.text((cx + 38, cy), f"{s['club_name'][:18]} {s['year_from'][2:]}–{end}", font=SANS(30), fill=PAPER)

def _w(day):
    from media.stories.data import week_of
    return week_of(day)

def render(story: dict, script: dict, lang: str, out: Path, audio: dict | None = None, preview_every: int = 0) -> Path:
    facts = story['facts']; check(script, facts)
    scenes = []
    for sc in script['scenes']:
        dur = sc['seconds']
        if audio and sc['id'] in audio:
            dur = max(dur, audio[sc['id']]['seconds'] + 0.45)
        scenes.append((sc, round(dur * FPS)))
    out.parent.mkdir(parents=True, exist_ok=True)
    total = sum(n for _, n in scenes)
    cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-']
    if audio:
        cmd += ['-i', str(audio['_track'])]
    else:
        cmd += ['-f', 'lavfi', '-t', f'{total / FPS:.2f}', '-i', 'anullsrc=r=48000:cl=stereo']
    cmd += ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', str(out)]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    title = fill(script['title'][lang], facts, lang)
    spells = [s for s in story['spells']]
    frame_no = 0
    for sc, n in scenes:
        text = fill(sc['text'][lang], facts, lang)
        for i in range(n):
            t = i / max(1, n - 1)
            img = Image.new('RGB', (W, H), BG); d = ImageDraw.Draw(img)
            chrome(d, title, lang)
            if sc['type'] == 'spell':
                k = sc['spell']
                scene_spell(img, d, spells[k - 1], t, lang, story['colors'][spells[k - 1]['club']], k, len(spells))
            elif sc['type'] == 'career':
                scene_career(d, story, t, lang)
            else:
                scene_text(d, fill(sc.get('big', {}).get(lang, ''), facts, lang), fill(sc.get('small', {}).get(lang, ''), facts, lang), t)
            caption(d, text, t)
            proc.stdin.write(img.tobytes())
            if preview_every and frame_no % preview_every == 0:
                img.resize((W // 3, H // 3)).save(out.with_name(f'{out.stem}-f{frame_no:04d}.png'))
            frame_no += 1
    proc.stdin.close(); proc.wait()
    if proc.returncode:
        raise RuntimeError('ffmpeg failed')
    return out

if __name__ == '__main__':
    from media.stories.data import player_story
    slug, lang, out = sys.argv[1], sys.argv[2], Path(sys.argv[3])
    story = player_story(slug)
    script = json.loads((ROOT / f'media/stories/scripts/{slug}.json').read_text())
    render(story, script, lang, out, preview_every=int(sys.argv[4]) if len(sys.argv) > 4 else 0)
    print(out)
