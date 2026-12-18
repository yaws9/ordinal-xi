"""Ordinal XI media pipeline. Deterministic steps only; agents are called for words.

  python -m media.pipeline next              # ranked backlog (optimizer)
  python -m media.pipeline brief SLUG        # compact facts for the scriptwriter agent
  python -m media.pipeline check SLUG        # validate a script against the facts
  python -m media.pipeline video SLUG [tr en] # Remotion videos, timed to narration when present
  python -m media.pipeline render SLUG       # TR + EN videos + post copy -> runtime/out/SLUG/
"""
from __future__ import annotations
import json, sys
from pathlib import Path
from media.stories.data import player_story
from media.video.story import render, check, fill
from media import optimize

HERE = Path(__file__).parent
OUT = HERE / 'runtime/out'
BUILDERS = {'player_career': player_story}

def story_for(slug):
    item = next(i for i in json.loads((HERE / 'stories/backlog.json').read_text())['items'] if i['slug'] == slug)
    return BUILDERS[item['kind']](slug), item

def brief(slug) -> dict:
    """What the scriptwriter sees: facts only (no chart series), ~1k tokens."""
    story, item = story_for(slug)
    return {'slug': slug, 'kind': item['kind'], 'features': item['features'], 'facts': story['facts'],
            'placeholders': sorted(story['facts']), 'rules': 'Write {fact} placeholders for every number; no digits in text. One scene per spell plus hook, career, cta. TR and EN.'}

def props(slug, lang) -> dict:
    """Everything the Remotion composition needs, numbers already filled from facts."""
    from media.video.story import club_color, LABELS
    from media.stories.data import week_of
    story, item = story_for(slug)
    script = json.loads((HERE / f'stories/scripts/{slug}.json').read_text())
    check(script, story['facts'])
    f = lambda t: fill(t, story['facts'], lang)
    spells = []
    for s in story['spells']:
        c = story['colors'][s['club']]
        a, b = week_of(s['from']), week_of(s['to'])
        spells.append({k: s[k] for k in ('club_name', 'country', 'year_from', 'year_to', 'ongoing', 'elo_start', 'elo_end', 'elo_delta', 'elo_peak', 'peak_year', 'rank_start', 'rank_end', 'won', 'drawn', 'lost')}
                      | {'primary': c[0], 'secondary': c[1], 'line': '#%02X%02X%02X' % club_color(c),
                         'series': s['series'], 'own': [p for p in s['series'] if a <= p[0] <= b],
                         'coaches': sorted(sorted([c for c in s['coaches'] if c['matches'] >= 5], key=lambda c: -c['matches'])[:3], key=lambda c: c['from'])})
    board = sorted([dict(c, club_name=s['club_name'], line=sp['line']) for s, sp in zip(story['spells'], spells) for c in s['coaches'] if c['matches'] >= 10], key=lambda c: -c['elo_delta'])
    facts = story['facts']
    return {'slug': slug, 'lang': lang, 'title': f(script['title'][lang]), 'subject': story['facts']['player'][lang],
            'coachBoard': board, 'peakCoach': {k: facts.get(k) for k in ('peak_coach', 'peak_coach_club', 'peak_coach_years', 'best_coach', 'best_coach_delta')},
            'labels': LABELS[lang], 'spells': spells,
            'scenes': [voiced(slug, lang, {'id': sc['id'], 'type': sc['type'], 'spell': sc.get('spell'), 'seconds': sc['seconds'],
                        'big': f(sc.get('big', {}).get(lang, '')), 'small': f(sc.get('small', {}).get(lang, '')), 'text': f(sc['text'][lang])}) for sc in script['scenes']]}

MIN_SCENE = {'text': 2.6, 'spell': 3.4, 'career': 3.0, 'coach': 3.4}
def voiced(slug, lang, scene):
    """With narration (media/voice/out/SLUG-LANG/manifest.json) a scene lasts as long as its voice."""
    m = HERE / f'voice/out/{slug}-{lang}/manifest.json'
    if m.exists():
        v = json.loads(m.read_text()).get('scenes', {}).get(scene['id'])
        if v:
            scene['voice'] = {'src': f"voice/{slug}-{lang}-{scene['id']}.wav", 'seconds': v['seconds'], 'file': v['wav']}
            scene['seconds'] = round(max(MIN_SCENE[scene['type']], v['seconds'] + 0.72), 2)
    return scene

def cmd_video(slug, langs=('tr', 'en')):
    """Props + narration into the Remotion studio, then render each language."""
    import subprocess
    studio = HERE / 'remotion'; out = OUT / slug; out.mkdir(parents=True, exist_ok=True)
    if not (studio / 'node_modules').exists():
        subprocess.run(['npm', 'ci'], cwd=studio, check=True)
    for lang in langs:
        data = props(slug, lang)
        for sc in data['scenes']:          # narration, loudness-matched for social
            if sc.get('voice'):
                dst = studio / 'public' / sc['voice']['src']; dst.parent.mkdir(parents=True, exist_ok=True)
                subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', str(HERE.parent / sc['voice']['file']),
                                '-af', 'loudnorm=I=-15:TP=-1.5:LRA=9', '-ar', '48000', str(dst)], check=True)
        pp = studio / f'public/props/{slug}-{lang}.json'
        pp.write_text(json.dumps(data, ensure_ascii=False))
        subprocess.run(['npx', 'remotion', 'render', 'Story', str(out / f'{lang}.mp4'), f'--props={pp}'], cwd=studio, check=True)
    print(out)

def cmd_next():
    items = [i for i in json.loads((HERE / 'stories/backlog.json').read_text())['items'] if i['status'] in ('ready', 'pilot', 'needs_spells')]
    p = HERE / 'runtime/posterior.json'
    posterior = json.loads(p.read_text()) if p.exists() else {}
    for i in optimize.choose(items, posterior):
        print(i['slug'], i['status'])

SITE = 'https://ordinal-xi.yaws99.workers.dev'
def cmd_verify(slug, site=SITE):
    """Pre-publish check against the live site: the archive the facts were computed from is the
    one deployed, and every 'now' value (an ongoing spell) is still within 15 Elo of the live
    rating. Exit 1 on any problem; the report says what to refresh."""
    import urllib.request
    get = lambda path: json.loads(urllib.request.urlopen(site + path, timeout=30).read())
    story, _ = story_for(slug)
    script = json.loads((HERE / f'stories/scripts/{slug}.json').read_text())
    check(script, story['facts'])
    problems = []
    meta = json.loads((HERE.parent / 'web/meta.json').read_text())
    local = json.loads((HERE.parent / f"web/clubs-{meta['clubs'][-1]}.json").read_text())['date']
    deployed = get(f"/clubs-{get('/meta.json')['clubs'][-1]}.json")['date']
    if local != deployed: problems.append(f'archive date here {local}, deployed {deployed}: pull and re-render')
    live = {r[6]: r[2] for r in get('/api/elo/live')['clubs']['rows']}
    for s in story['spells']:
        if s.get('ongoing') and s['club'] in live and abs(live[s['club']] - s['elo_end']) > 15:
            problems.append(f"{s['club_name']}: video says {s['elo_end']:.0f} now, live Elo {live[s['club']]:.0f}")
    for p in problems: print('✗', p)
    print('verified' if not problems else f'{len(problems)} problem(s)')
    return not problems

def cmd_render(slug):
    story, item = story_for(slug)
    script = json.loads((HERE / f'stories/scripts/{slug}.json').read_text())
    check(script, story['facts'])
    out = OUT / slug; out.mkdir(parents=True, exist_ok=True)
    for lang in ('tr', 'en'):
        render(story, script, lang, out / f'{lang}.mp4')
        copy = script.get('copy', {}).get(lang, {})
        (out / f'{lang}.json').write_text(json.dumps({
            'slug': slug, 'lang': lang, 'title': fill(script['title'][lang], story['facts'], lang),
            'caption': fill(copy.get('caption', script['title'][lang]), story['facts'], lang),
            'hashtags': copy.get('hashtags', []), 'features': {**item['features'], 'lang': lang},
            'sources': story['sources'], 'status': 'awaiting_approval'}, ensure_ascii=False, indent=1))
    print(out)

if __name__ == '__main__':
    cmd, *args = sys.argv[1:] or ['next']
    if cmd == 'next': cmd_next()
    elif cmd == 'brief': print(json.dumps(brief(args[0]), ensure_ascii=False, indent=1))
    elif cmd == 'check':
        story, _ = story_for(args[0]); check(json.loads((HERE / f'stories/scripts/{args[0]}.json').read_text()), story['facts']); print('ok')
    elif cmd == 'render': cmd_render(args[0])
    elif cmd == 'verify': sys.exit(0 if cmd_verify(args[0], *args[1:]) else 1)
    elif cmd == 'video': cmd_video(args[0], tuple(args[1:]) or ('tr', 'en'))
    elif cmd == 'props':
        out = OUT / args[0]; out.mkdir(parents=True, exist_ok=True)
        for lang in ('tr', 'en'): (out / f'props-{lang}.json').write_text(json.dumps(props(args[0], lang), ensure_ascii=False))
        print(out)
