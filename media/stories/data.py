"""Story facts from the Ordinal XI archive: weekly club Elo, world rank and match records.

Every number a video shows comes from here. Scripts reference facts by key
({s2.elo_start}); they never type numbers themselves, so they cannot drift.
"""
from __future__ import annotations
import bisect, datetime as dt, json
from functools import lru_cache
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
WEB = ROOT / 'web'
EPOCH = dt.date(1975, 12, 29)

def week_of(day: str | dt.date) -> int:
    d = dt.date.fromisoformat(day) if isinstance(day, str) else day
    return (d - EPOCH).days // 7

def date_of(week: int) -> str:
    return (EPOCH + dt.timedelta(weeks=week)).isoformat()

@lru_cache(None)
def teams() -> dict[str, tuple[str, str]]:
    return {r[0]: (r[1], r[2]) for r in json.loads((WEB / 'history/clubs/teams.json').read_text())}

@lru_cache(None)
def history(club: str) -> tuple[list[int], list[float]]:
    rows = json.loads((WEB / f'history/clubs/{club}.json').read_text())
    return [r[0] for r in rows], [r[1] / 10 for r in rows]

def elo_at(club: str, week: int) -> float | None:
    weeks, elos = history(club)
    i = bisect.bisect_right(weeks, week) - 1
    return elos[i] if i >= 0 else None

@lru_cache(None)
def _active_table():
    """club -> (weeks, elos, change weeks) for clubs with archive history."""
    out = {}
    for club in teams():
        p = WEB / f'history/clubs/{club}.json'
        if p.exists():
            w, e = history(club)
            changes = [w[i] for i in range(1, len(w)) if e[i] != e[i - 1]]
            out[club] = (w, e, changes)
    return out

@lru_cache(None)
def world_rank(club: str, week: int) -> int | None:
    """Rank among clubs whose rating moved in the previous 52 weeks (active clubs)."""
    mine = elo_at(club, week)
    if mine is None:
        return None
    better = 0
    for other, (w, e, changes) in _active_table().items():
        if other == club:
            continue
        j = bisect.bisect_right(changes, week) - 1
        if j < 0 or changes[j] < week - 52:
            continue
        v = e[bisect.bisect_right(w, week) - 1]
        if v > mine:
            better += 1
    return better + 1

@lru_cache(None)
def matches(club: str) -> list:
    p = WEB / f'matches/clubs/{club}.json'
    return json.loads(p.read_text()) if p.exists() else []

def record(club: str, start: str, end: str) -> dict:
    w = d = l = gf = ga = 0
    for m in matches(club):
        if start <= m[0] < end:
            gf += m[4]; ga += m[5]
            if m[4] > m[5]: w += 1
            elif m[4] == m[5]: d += 1
            else: l += 1
    n = w + d + l
    return {'played': n, 'won': w, 'drawn': d, 'lost': l, 'goals_for': gf, 'goals_against': ga, 'win_pct': round(100 * w / n) if n else 0}

def ordinal(n):
    if n is None: return ''
    return f"{n}{'th' if 10 <= n % 100 <= 20 else {1: 'st', 2: 'nd', 3: 'rd'}.get(n % 10, 'th')}"

def spell_facts(club: str, start: str, end: str | None, today: str) -> dict:
    end = end or today
    a, b = week_of(start), week_of(end)
    weeks, elos = history(club)
    inside = [(weeks[i], elos[i]) for i in range(len(weeks)) if a <= weeks[i] <= b]
    peak_w, peak = max(inside, key=lambda x: x[1]) if inside else (a, elo_at(club, a))
    low_w, low = min(inside, key=lambda x: x[1]) if inside else (a, elo_at(club, a))
    s, e = elo_at(club, a), elo_at(club, b)
    name, country = teams()[club]
    return {
        'club': club, 'club_name': name, 'country': country, 'from': start, 'to': end, 'ongoing': end == today,
        'year_from': start[:4], 'year_to': end[:4],
        'elo_start': round(s), 'elo_end': round(e), 'elo_delta': round(e - s), 'elo_delta_signed': f'{round(e - s):+d}',
        'elo_peak': round(peak), 'peak_date': date_of(peak_w), 'peak_year': date_of(peak_w)[:4],
        'elo_low': round(low), 'rank_start': world_rank(club, a), 'rank_end': world_rank(club, b),
        'rank_start_en': ordinal(world_rank(club, a)), 'rank_end_en': ordinal(world_rank(club, b)),
        'series': [[weeks[i], round(elos[i], 1)] for i in range(len(weeks)) if a - 26 <= weeks[i] <= b + 4],
        **record(club, start, end),
    }

def player_story(slug: str, today: str | None = None) -> dict:
    subjects = json.loads((Path(__file__).parent / 'subjects.json').read_text())
    p = subjects['players'][slug]
    today = today or date_of(max(history(p['spells'][-1]['club'])[0]))
    spells = [spell_facts(s['club'], s['from'], s['to'], today) for s in p['spells']]
    facts = {'player': p['name'], 'as_of': today, 'spells': len(spells)}
    for i, s in enumerate(spells, 1):
        for k, v in s.items():
            if k != 'series':
                facts[f's{i}.{k}'] = v
    best = max(range(len(spells)), key=lambda i: spells[i]['elo_delta'])
    worst = min(range(len(spells)), key=lambda i: spells[i]['elo_delta'])
    facts.update({'best_spell': best + 1, 'worst_spell': worst + 1,
                  'career_peak': max(s['elo_peak'] for s in spells),
                  'career_peak_club': spells[max(range(len(spells)), key=lambda i: spells[i]['elo_peak'])]['club_name']})
    return {'kind': 'player_career', 'slug': slug, 'facts': facts, 'spells': spells,
            'colors': {s['club']: subjects['colors'].get(s['club'], ['#C3AA75', '#102D25']) for s in spells},
            'sources': p.get('sources', [])}

if __name__ == '__main__':
    import sys
    story = player_story(sys.argv[1] if len(sys.argv) > 1 else 'cristiano-ronaldo')
    for s in story['spells']:
        print(f"{s['club_name']:<20} {s['from']}→{s['to']}  Elo {s['elo_start']}→{s['elo_end']} ({s['elo_delta_signed']})  rank {s['rank_start']}→{s['rank_end']}  peak {s['elo_peak']} ({s['peak_year']})  {s['won']}G-{s['drawn']}B-{s['lost']}M")
