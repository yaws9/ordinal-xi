"""Ordinal XI media pipeline. Deterministic steps only; agents are called for words.

  python -m media.pipeline next              # ranked backlog (optimizer)
  python -m media.pipeline brief SLUG        # compact facts for the scriptwriter agent
  python -m media.pipeline check SLUG        # validate a script against the facts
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

def cmd_next():
    items = [i for i in json.loads((HERE / 'stories/backlog.json').read_text())['items'] if i['status'] in ('ready', 'pilot', 'needs_spells')]
    p = HERE / 'runtime/posterior.json'
    posterior = json.loads(p.read_text()) if p.exists() else {}
    for i in optimize.choose(items, posterior):
        print(i['slug'], i['status'])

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
