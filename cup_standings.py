"""Build the active UEFA league-phase tables from the archived final scores."""
from collections import Counter, defaultdict
import csv
import json
from pathlib import Path

ROOT = Path(__file__).parent
COMPETITIONS = {
    'UEFA CL': ('champions-league', 'uefachampionsleague', 5),
    'UEFA EL': ('europa-league', 'uefaeuropaleague', 5),
    'UEFA CONF L': ('conference-league', 'uefaconferenceleague', 4),
}


def standings(fixtures, matchdays):
    results = defaultdict(Counter)
    opponents = defaultdict(list)
    for match in fixtures:
        h, a = ('Sunderland AFC' if match[side]=='Sunderland Afc' else match[side]
                for side in ('home','away'))
        gh, ga = int(match['gh']), int(match['ga'])
        for team, other, scored, conceded in [(h,a,gh,ga), (a,h,ga,gh)]:
            r = results[team]
            r.update(played=1, wins=int(scored>conceded), draws=int(scored==conceded),
                     losses=int(scored<conceded), scored=scored, conceded=conceded,
                     points=3*int(scored>conceded)+int(scored==conceded))
            if team == a:
                r.update(away_goals=scored, away_wins=int(scored>conceded))
            opponents[team].append(other)
    assert len(results)==36 and all(r['played']==matchdays for r in results.values())

    def performance(r):
        return (r['points'],r['scored']-r['conceded'],r['scored'])

    def keys(team):
        r=results[team]
        strength=[performance(results[other]) for other in opponents[team]]
        return (*performance(r),r['away_goals'],r['wins'],r['away_wins'],
                *(sum(x) for x in zip(*strength)))

    sorted_teams = sorted(results, key=lambda team:(tuple(-x for x in keys(team)),team.casefold()))
    rows=[]
    previous=None
    for position,team in enumerate(sorted_teams,1):
        current=keys(team)
        if current!=previous:
            rank=position
        r=results[team]
        rows.append([rank,team,*(r[k] for k in ('played','wins','draws','losses','scored','conceded')),
                     r['scored']-r['conceded'],r['points']])
        previous=current
    return rows


if __name__ == '__main__':
    with (ROOT/'uefa-results-2026.csv').open() as f:
        results=list(csv.DictReader(f))
    for code,(slug,site,matchdays) in COMPETITIONS.items():
        fixtures=[r for r in results if r['competition']==code and r['date']>='2026-09-01']
        table=standings(fixtures,matchdays)
        output={'season':'2026/27','year':'2026','through':max(r['date'] for r in fixtures),
                'source':f'https://www.uefa.com/{site}/standings/','rows':table}
        (ROOT/'web/cups'/slug/'standings.json').write_text(json.dumps(output,ensure_ascii=False,separators=(',',':')))
        print(slug,len(table),table[0],sum(r[2] for r in table)//2)
