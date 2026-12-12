"""Read existing Ordinal XI exports. No network, model calls or Elo recalculation."""
import argparse
import hashlib
import json
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]

def digest(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True, ensure_ascii=False, separators=(',', ':'), allow_nan=False).encode()).hexdigest()

def read(path):
    return json.loads(Path(path).read_text())

def extract(web, config, today, previous=None):
    meta = read(web / 'meta.json')
    events, warnings, baselines = [], [], {}
    for mode in ('clubs', 'nations'):
        year = max(meta[mode], key=int)
        snapshot_path = f'{mode}-{year}.json'
        snap = read(web / snapshot_path)
        age = (today - date.fromisoformat(snap['date'])).days
        rows = snap['rows']
        if len({r[6] for r in rows}) != len(rows):
            raise ValueError('Duplicate team IDs in '+snapshot_path)
        if any(len(r) != 7 for r in rows):
            raise ValueError('Snapshot contract changed')
        # Competition ranking: ties share rank, IDs provide stable display order.
        sorted_rows = sorted(rows, key=lambda r: (-r[2], r[6]))
        ranks = {r[6]: 1+sum(x[2] > r[2] for x in rows) for r in rows}
        baseline = {'date': snap['date'], 'rows': {r[6]: {'elo':r[2], 'rank':ranks[r[6]]} for r in rows}}
        baselines[mode] = baseline
        if age < 0 or age > config['max_age_days'][mode]:
            warnings.append(f'{mode}: stale/future snapshot {snap["date"]}; events suppressed')
            continue
        forms = read(web / 'form' / mode / f'{year}.json')
        old = (previous or {}).get(mode)
        comparable = old and old['date'] < snap['date'] and set(old['rows']) == set(baseline['rows'])
        if old and not comparable:
            warnings.append(f'{mode}: rank/threshold comparison suppressed (date or universe mismatch)')
        for row in sorted_rows:
            name, country, elo, form20, count, home_advantage, team_id = row
            form = forms.get(team_id)
            if not form:
                continue
            history_path = f'matches/{mode}/{team_id}.json'
            matches = read(web / history_path)
            matches = [m for m in matches if m[0] <= snap['date']]
            if not matches or (date.fromisoformat(snap['date'])-date.fromisoformat(matches[-1][0])).days > config['max_age_days'][mode]:
                continue
            def add(rule, score, facts, window):
                payload = {'rule':rule, 'mode':mode, 'entity_id':team_id, 'entity_name':name,
                           'as_of':snap['date'], 'window':window, 'facts':facts}
                key = digest(payload)
                events.append({**payload, 'event_id':key, 'source_hash':key, 'priority':round(score,4)})
            def fact(key, label, value, unit, source):
                return {'id':key, 'label':label, 'value':value, 'unit':unit,
                        'display':str(value), 'source':'web/'+source, 'source_date':snap['date']}
            for n, index, cutoff in [(5,1,config['min_form5_abs']),(20,3,config['min_form20_abs'])]:
                if form[0] >= n and len(matches) >= n and abs(form[index]) >= cutoff:
                    actual = round(sum(m[6] for m in matches[-n:]),4)
                    if abs(actual-form[index]) > .001:
                        raise ValueError('Form and match exports disagree: '+team_id)
                    add(f'form{n}',abs(actual)/cutoff,[fact(f'{team_id}-form{n}',f'{name}: son {n} maç kendi Elo değişimi',actual,'elo',f'form/{mode}/{year}.json')],f'last_{n}_recorded_matches')
            if comparable and team_id in old['rows']:
                before = old['rows'][team_id]
                move = before['rank']-ranks[team_id]
                if abs(move) >= config['rank_move_min']:
                    add('rank_move',abs(move)/config['rank_move_min'],[
                        fact(team_id+'-rank','Model sırası',ranks[team_id],'rank',snapshot_path),
                        fact(team_id+'-move',old['date']+' sonrası sıra değişimi',move,'places',snapshot_path)],old['date']+'..'+snap['date'])
                for threshold in config['elo_thresholds']:
                    if before['elo'] < threshold <= elo or elo < threshold <= before['elo']:
                        add('threshold',2,[fact(team_id+'-elo',name+' Elo',elo,'elo',snapshot_path),fact(team_id+'-threshold','Aşılan eşik',threshold,'elo',snapshot_path)],old['date']+'..'+snap['date'])
    # One subject per batch; deterministic priority, top-K context cap.
    selected, seen = [], set()
    for event in sorted(events,key=lambda e:(-e['priority'],e['event_id'])):
        key=(event['mode'],event['entity_id'])
        if key in seen: continue
        seen.add(key); selected.append(event)
        if len(selected) >= config['max_candidates']: break
    return {'events':selected,'warnings':warnings,'baseline':baselines}

if __name__ == '__main__':
    p=argparse.ArgumentParser();p.add_argument('--web',type=Path,default=ROOT/'web');p.add_argument('--today',default=date.today().isoformat());p.add_argument('--previous',type=Path);p.add_argument('--out',type=Path,required=True)
    a=p.parse_args();result=extract(a.web,read(ROOT/'media/config.json'),date.fromisoformat(a.today),read(a.previous) if a.previous else None)
    a.out.parent.mkdir(parents=True,exist_ok=True);a.out.write_text(json.dumps(result,ensure_ascii=False,indent=2));print(f'{len(result["events"])} candidates; {len(result["warnings"])} warnings')
