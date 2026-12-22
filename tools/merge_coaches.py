"""Apply coach-merges.json to web/coach-data, then rebuild the rankings.

full: every match of a spelling moves to the canonical coach; the old slug becomes an alias
(old links keep working) and the spelling is recorded in coach-identities.json for rebuilds.
team: only the matches at one team move (a short name used by several people).
Idempotent: running it again changes nothing.
"""
import glob, json, os, sys
from pathlib import Path
root = Path(__file__).resolve().parents[1]
D = root / 'web' / 'coach-data'
rd = lambda p: json.loads(Path(p).read_text())
def wr(p, d): Path(p).write_text(json.dumps(d, ensure_ascii=False, separators=(',', ':')))
cfg = rd(root / 'coach-merges.json')
index = rd(D / 'index.json')
names, aliases = index['names'], index.setdefault('aliases', {})
pdir = D / 'people'
def person(s):
    p = pdir / f'{s}.json'
    return rd(p) if p.exists() else {'teams': {}, 'career': [], 'wiki': None}
moved = 0
def move_team(src, dst, team_id):
    """Move src's matches at team_id to dst in people files and the team's assignment table."""
    global moved
    a, b = person(src), person(dst)
    if team_id not in a['teams']:
        return
    mode, tname, idx = a['teams'].pop(team_id)
    cur = b['teams'].setdefault(team_id, [mode, tname, []])
    cur[2] = sorted(set(cur[2]) | set(idx))
    t = D / 'teams' / f'{team_id}.json'
    if t.exists():
        tab = rd(t)
        for k, v in tab.items():
            if v == src:
                tab[k] = dst; moved += 1
        wr(t, tab)
    wr(pdir / f'{dst}.json', b); wr(pdir / f'{src}.json', a)
    return tname
cup_renames = []  # (src, dst, team name or None)
for src, dst in cfg['full'].items():
    if src not in names and not (pdir / f'{src}.json').exists():
        continue
    for team_id in list(person(src)['teams']):
        move_team(src, dst, team_id)
    a, b = person(src), person(dst)
    if not b.get('wiki') and a.get('wiki'): b['wiki'] = a['wiki']
    if not b.get('career') and a.get('career'): b['career'] = a['career']
    wr(pdir / f'{dst}.json', b)
    (pdir / f'{src}.json').unlink(missing_ok=True)
    old_name = names.pop(src, None)
    aliases[src] = dst
    for k, v in list(aliases.items()):
        if v == src: aliases[k] = dst
    cup_renames.append((src, dst, None))
    ids = root / 'coach-identities.json'
    ident = rd(ids)
    entry = ident.setdefault(dst, [names.get(dst, dst), []])
    if old_name and old_name not in entry[1] and old_name != entry[0]:
        entry[1].append(old_name)
    ids.write_text(json.dumps(ident, ensure_ascii=False, indent=1))
for src, team_name, dst in cfg['team']:
    team_id = next((k for k, v in person(src)['teams'].items() if v[1] == team_name), None)
    if not team_id:
        continue
    move_team(src, dst, team_id)
    cup_renames.append((src, dst, team_name))
    if not person(src)['teams']:
        (pdir / f'{src}.json').unlink(missing_ok=True); names.pop(src, None); aliases[src] = dst
# spans: [team_id, from, to, coach, source] - a dated head-coach spell from sources wins over
# whatever the archive assigned at that team in that window (wrong year-only career fills).
for team_id, start, end, dst, _src in cfg.get('spans', []):
    t = D / 'teams' / f'{team_id}.json'
    mp = root / 'web' / 'matches' / 'clubs' / f'{team_id}.json'
    if not mp.exists():
        continue
    # A club with no coach table yet (no archive coach at all) gets one from its sourced spans.
    tab, games = (rd(t) if t.exists() else {}), rd(mp)
    changed = {}
    for i, m in enumerate(games):
        if start <= m[0][:10] <= end and tab.get(str(i)) != dst:
            changed[str(i)] = tab.get(str(i)); moved += 1
            if dst is None: tab.pop(str(i), None)  # sourced: no single head coach
            else: tab[str(i)] = dst
    if not changed:
        continue
    wr(t, tab)
    if team_id not in index['teams']:
        index['teams'].append(team_id); index['teams'].sort()
    for i, src in changed.items():
        if src:
            a = person(src)
            if team_id in a['teams']:
                a['teams'][team_id][2] = [x for x in a['teams'][team_id][2] if x != int(i)]
                if not a['teams'][team_id][2]: a['teams'].pop(team_id)
                wr(pdir / f'{src}.json', a)
    if dst is None: continue
    b = person(dst)
    cur = b['teams'].setdefault(team_id, ['clubs', next((x[1] for x in rd(root / 'web' / 'history' / 'clubs' / 'teams.json') if x[0] == team_id), team_id), []])
    cur[2] = sorted(set(cur[2]) | {int(i) for i in changed})
    wr(pdir / f'{dst}.json', b)
    if dst not in names: names[dst] = dst
# Stand-ins: at a team where two keys alternate (>= 5 times), a run of at most 2 matches credited
# to another coach between two matches of the same head coach (touchline ban, a UEFA-registered
# licence holder) is credited to that head coach, as Transfermarkt does. Longer runs are left for
# sourced spans.
standin = cfg.get('standin_max_run', 0)
if standin:
    for t in sorted(glob.glob(str(D / 'teams' / '*.json'))):
        team_id = Path(t).stem
        mp = root / 'web' / 'matches' / 'clubs' / f'{team_id}.json'
        if not mp.exists():
            continue
        tab, games = rd(t), rd(mp)
        seq = sorted((games[int(i)][0], int(i), k) for i, k in tab.items() if int(i) < len(games))
        flips = {}
        for a, b, c in zip(seq, seq[1:], seq[2:]):
            if a[2] == c[2] != b[2]:
                pair = tuple(sorted((a[2], b[2]))); flips[pair] = flips.get(pair, 0) + 1
        pairs = {p for p, n in flips.items() if n >= 5}
        count = {}
        for _, _, k in seq: count[k] = count.get(k, 0) + 1  # only the less-used key of a pair yields
        if not pairs:
            continue
        changed = {}
        i = 0
        while i < len(seq):
            j = i
            while j + 1 < len(seq) and seq[j + 1][2] == seq[i][2]:
                j += 1
            if 0 < i and j + 1 < len(seq) and j - i + 1 <= standin:
                head = seq[i - 1][2]
                if seq[j + 1][2] == head and tuple(sorted((head, seq[i][2]))) in pairs and count[seq[i][2]] < count[head]:
                    for k in range(i, j + 1):
                        changed[str(seq[k][1])] = (seq[k][2], head)
            i = j + 1
        if not changed:
            continue
        for idx, (src, dst) in changed.items():
            tab[idx] = dst; moved += 1
            a = person(src)
            if team_id in a['teams']:
                a['teams'][team_id][2] = [x for x in a['teams'][team_id][2] if x != int(idx)]
                if not a['teams'][team_id][2]: a['teams'].pop(team_id)
                wr(pdir / f'{src}.json', a)
            b = person(dst)
            if team_id in b['teams']:
                b['teams'][team_id][2] = sorted(set(b['teams'][team_id][2]) | {int(idx)})
                wr(pdir / f'{dst}.json', b)
        wr(t, tab)
for key, name in cfg.get('names', {}).items():
    if key in names or (pdir / f'{key}.json').exists(): names[key] = name
for cup in glob.glob(str(D / 'cups' / '*.json')):
    data, changed = rd(cup), False
    for key, coach in data.items():
        for src, dst, team in cup_renames:
            if coach == src and (team is None or key.split('|')[1] == team):
                data[key] = dst; changed = True
    if changed: wr(cup, data)
wr(D / 'index.json', index)
# A team that enters the index with its first sourced span brings its old archive keys along: each needs
# a display name (coach-merges.json names), or the audit fails with 'coach key ... has no entry'.
unnamed = {k for t in index['teams'] if (D / 'teams' / f'{t}.json').exists() for k in rd(D / 'teams' / f'{t}.json').values()} - set(names)
if unnamed: print('NO NAME (add to coach-merges.json names):', ', '.join(sorted(unnamed)))
sys.path.insert(0, str(root))
from coach_rankings import build_rankings
build_rankings(root / 'web')
print('matches reassigned:', moved, '| coaches now:', len(names))
