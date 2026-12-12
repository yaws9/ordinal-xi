"""Build cup archives from the same two result files used by model.py."""
import csv
import json
import sys
from collections import defaultdict
from hashlib import sha1
from pathlib import Path

from results_archive import install_games

root = Path(__file__).parent / 'web'
cups = {'Copa Lib':'libertadores', 'UEFA CL':'champions-league', 'UEFA EL':'europa-league',
        'UEFA CONF L':'conference-league', 'FIFA World Cup':'world-cup', 'UEFA Euro':'euro'}
rows = {key: [] for key in cups}
members = {key: defaultdict(dict) for key in cups}
league_phase = {'UEFA CL', 'UEFA EL', 'UEFA CONF L'}

def add_member(competition, year, name, identity):
    if year >= '1976':
        key = sha1(identity.encode()).hexdigest()[:16] if identity else name
        members[competition][year][key] = name

national_only = sys.argv[1] == '--nations-only'
if not national_only:
    import duckdb

    connection = duckdb.connect()
    install_games(connection, sys.argv[1])
    for cup, day, home, away, home_id, away_id, gh, ga, end, shootout in connection.execute("""
        select distinct competition,date,home,away,home_ident,away_ident,gh,ga,full_time,
            (select u.shootout from updates u where u.date::date=raw.date and u.competition=raw.competition
            and u.home_ident=raw.home_ident and u.away_ident=raw.away_ident and u.full_time='P'
            and u.gh::integer=raw.gh and u.ga::integer=raw.ga and nullif(u.shootout,'') is not null
            order by ends_with(u.filename, '/historical-results-backfill.csv') desc, u.shootout limit 1) as shootout from raw
        where competition in ('UEFA CL','UEFA EL','UEFA CONF L','Copa Lib') and home is not null and away is not null and date is not null and gh>=0 and ga>=0
        and full_time in ('F','E','P','A') order by date,home,away
    """).fetchall():
        rows[cup].append([str(day)[:10],home,away,None if end=='P' and not shootout else gh,None if end=='P' and not shootout else ga,end]+([shootout] if shootout else []))
        if cup not in league_phase or day.year != 2026 or day.month >= 9:
            for name, identity in ((home, home_id), (away, away_id)):
                add_member(cup, str(day.year), name, identity)
with open(sys.argv[2]) as f:
    for r in csv.DictReader(f):
        if r['tournament'] in rows and all(r[k].isdigit() for k in ('home_score','away_score')):
            rows[r['tournament']].append([r['date'],r['home_team'],r['away_team'],int(r['home_score']),int(r['away_score']),''])
            for name in (r['home_team'], r['away_team']):
                add_member(r['tournament'], r['date'][:4], name, name)
for code, slug in cups.items():
    if national_only and not rows[code]:
        continue
    folder=root/'cups'/slug
    folder.mkdir(exist_ok=True,parents=True)
    (folder/'results.json').write_text(json.dumps(sorted(rows[code]),ensure_ascii=False,separators=(',',':')))
    mode = 'nations' if code in {'FIFA World Cup','UEFA Euro'} else 'clubs'
    power = {}
    for year, teams in sorted(members[code].items()):
        snapshot_path = root/f'{mode}-{year}.json'
        if not snapshot_path.exists():
            continue
        snapshot = json.loads(snapshot_path.read_text())
        ratings = {r[6]:r for r in snapshot['rows']} | snapshot.get('cupRatings', {})
        table = [[name, key, *ratings[key][2:4]] if key in ratings else [name, None, None, None]
                 for key, name in teams.items()]
        table.sort(key=lambda r:(r[2] is None, -(r[2] or 0), r[0].casefold()))
        power[year] = {'date':snapshot['date'], 'rows':table}
    (folder/'power.json').write_text(json.dumps(power,ensure_ascii=False,separators=(',',':')))
    print(slug,len(rows[code]),rows[code][0][0],rows[code][-1][0])
