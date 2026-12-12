"""Apply a reviewed fixture-specific JSON batch to the existing built coach archive.

Usage: python apply_verified_cup_coaches.py batch.json
Persist overrides in the full-rebuild CSV inputs as well as updating profiles,
match indexes and rankings. Existing conflicting assignments abort the import.
No fixture scores, dates or Elo values are modified.
"""
import csv
import json
import re
import sys
import unicodedata
from collections import Counter
from pathlib import Path
from coach_rankings import build_rankings

ROOT = Path(__file__).parent
DIST = ROOT / 'web'
def read(path):
    return json.loads(path.read_text())
def norm(name):
    text = name.lower().replace('ı','i').replace('ø','o').replace('ł','l').replace('ß','ss')
    return re.sub('[^a-z0-9]+', '-', unicodedata.normalize('NFKD', text).encode('ascii','ignore').decode()).strip('-')
def apply(batch):
    pending = {}
    def get(path, default=None):
        if path not in pending:
            pending[path] = read(path) if path.exists() else default
        return pending[path]
    index = get(DIST/'coach-data/index.json')
    aliases = dict(index.get('aliases', {}))
    aliases.update({norm(v): k for k, v in index['names'].items()})
    for key, (display, variants) in read(ROOT/'coach-identities.json').items():
        for value in [key, display, *variants]:
            aliases[norm(value)] = key
    catalog = {name: key for key, name, _ in read(DIST/'history/clubs/teams.json')}
    slugs = {'UEFA CL':'champions-league','UEFA EL':'europa-league','UEFA CONF L':'conference-league'}
    signatures = {}
    for code, folder in slugs.items():
        results = read(DIST/'cups'/folder/'results.json')
        signatures[code] = {(m[0],m[a],m[b]) for m in results for a,b in [(1,2),(2,1)]}
    csvpaths = ['verified-cup-coaches.csv','verified-coach-matches-historical.csv']
    tables = {}
    for name in csvpaths:
        with (ROOT/name).open() as f:
            reader = csv.DictReader(f)
            tables[name] = (reader.fieldnames, list(reader))
    with (ROOT/'champions-league-audit.csv').open() as f:
        reader = csv.DictReader(f)
        audit_fields, audits = reader.fieldnames, list(reader)
    added = Counter()
    seen = set()
    for row in batch:
        day, team, opponent, coach = (row[k] for k in ('date','team','opponent','coach'))
        signature = (day,team,opponent)
        code = row.get('competition', 'UEFA CL')
        cup = get(DIST/'coach-data/cups'/f'{slugs[code]}.json')
        assert signature in signatures[code], ('Missing fixture',signature)
        assert (code,signature) not in seen, ('Duplicate batch row',signature)
        seen.add((code,signature))
        assert row['source'].startswith('https://')
        key = catalog[team]
        slug = aliases.get(norm(coach),norm(coach))
        match_key = '|'.join(signature)
        assert cup.get(match_key,slug) == slug, ('Conflicting cup coach',signature)
        fresh = match_key not in cup
        cup[match_key] = slug
        index['names'].setdefault(slug,coach)
        profile = get(DIST/'coach-data/people'/f'{slug}.json',{'teams':{},'career':[],'wiki':None})
        group = profile['teams'].setdefault(key,['clubs',team,[]])
        matches = read(DIST/'matches/clubs'/f'{key}.json')
        positions = [i for i,m in enumerate(matches) if m[0]==day and m[1]==opponent and m[2]==code]
        assert len(positions)<=1, ('Ambiguous Elo match',signature)
        if positions:
            pos = positions[0]
            assignments = get(DIST/'coach-data/teams'/f'{key}.json',{})
            assert assignments.get(str(pos),slug)==slug, ('Conflicting Elo coach',signature)
            assignments[str(pos)] = slug
            group[2] = sorted(set(group[2]+[pos]))
            index['teams'] = sorted(set(index['teams']+[key]))
            record = dict(team_id=key,date=day,competition=code,coach=coach,source=row['source'])
            table = tables['verified-coach-matches-historical.csv'][1]
            existing = [r for r in table if (r['team_id'],r['date'],r['competition'])==(key,day,code)]
            assert all(aliases.get(norm(r['coach']),norm(r['coach']))==slug for r in existing)
            if not existing:table.append(record)
        record = dict(date=day,competition=code,team=team,opponent=opponent,team_id=key,coach=coach,source=row['source'])
        table=tables['verified-cup-coaches.csv'][1]
        existing=[r for r in table if (r['date'],r['team'],r['opponent'],r['competition'])==(day,team,opponent,code)]
        assert all(aliases.get(norm(r['coach']),norm(r['coach']))==slug for r in existing)
        if not existing:table.append(record)
        if fresh:
            added[code]+=1
        if fresh and code=='UEFA CL':
            seasons=[a for a in audits if a['from']<=day<=a['through']]
            assert len(seasons)==1, ('Ambiguous audit season',signature)
            audit=seasons[0]
            audit['known_coaches']=str(int(audit['known_coaches'])+1)
            assert int(audit['known_coaches'])<=int(audit['coach_slots'])
    # All matching and conflict checks finish before writing.
    for path,data in pending.items():
        path.parent.mkdir(parents=True,exist_ok=True)
        path.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')))
    for name,(fields,rows) in {**tables,'champions-league-audit.csv':(audit_fields,audits)}.items():
        with (ROOT/name).open('w',newline='') as f:
            writer=csv.DictWriter(f,fields,lineterminator='\n');writer.writeheader();writer.writerows(rows)
    build_rankings(DIST)
    print('Added coach slots:',dict(added),'total',sum(added.values()))

if __name__=='__main__':
    apply(read(Path(sys.argv[1])))
