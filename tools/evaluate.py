"""One evaluation for every accuracy number on the Method page.

Replays the club archive with the production update rules and scores each match's pre-match
1X2 estimate (draw = r·4E(1−E), r from web/draw-clubs.json). Every published figure — the
headline table, the season table, the calibration chart and the model-test table — is computed
here, from the same replay and the same set of matches:

  * club matches from 1 January 2015 on, shootouts excluded,
  * both clubs with at least 10 earlier matches in the archive.

Periods (fixed Dec 2026): 2015–2020 tuning, 2021–2023 model selection, 2024–2026 check only.
Before writing, the production replay is compared with the expectations stored in web/matches
(the published archive). The run stops if they differ, so the tested model is the published one.

Usage: python tools/evaluate.py SRC/games.parquet
  -> web/method/backtest.json and web/method/experiments.json
"""
import glob, hashlib, json, math, sys
from collections import defaultdict, deque
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from results_archive import install_games
from model import CUP_HOME, SEASON_PULL, margin_weight

WEB = ROOT / 'web'
DRAW = {int(k): v for k, v in json.loads((WEB / 'draw-clubs.json').read_text()).items()}
CUPS = {'UEFA CL', 'UEFA EL', 'UEFA CONF L'}
TOP5 = {'england', 'spain', 'germany', 'italy', 'france'}
TOP10 = TOP5 | {'portugal', 'belgium', 'netherlands', 'turkey', 'greece'}
FROM = 2015
PERIODS = {'tune': (2015, 2020), 'select': (2021, 2023), 'check': (2024, 2100)}
MODEL_VERSION = 'ordinal-xi-archive-v4'
V2 = {'cup_home': CUP_HOME, 'margin': True}
V3 = {**V2, 'regress': 0.10}
# Season boundaries per league, as model.py found and published them (web/league-seasons.json).
BREAKS = json.loads((WEB / 'league-seasons.json').read_text()) if (WEB / 'league-seasons.json').exists() else {}
PRODUCTION = {**V2, 'regress': SEASON_PULL, 'pull': 'division', 'breaks': BREAKS}
# Gate: clubs that change division must not be systematically over- or underrated. Mean (actual -
# expected score) over their first 10 league matches in the new division, for promoted and for
# relegated clubs; a model outside +-0.04 is not published (v3 was at -0.065 for promoted clubs).
GATE = 0.04
ident = lambda t: hashlib.sha1(t.encode()).hexdigest()[:16]


def load(club_file):
    import duckdb
    con = duckdb.connect()
    install_games(con, club_file)
    return con.sql("""
    select date_trunc('week',date)::date as week_start, date, home_ident, away_ident, home_country, away_country,
           competition, level, gh, ga, full_time
    from (select distinct * from raw)
    where nullif(trim(home),'') is not null and nullif(trim(away),'') is not null and home_ident is not null
      and away_ident is not null and gh>=0 and ga>=0 and full_time in ('F','E','P') and date>='1950-01-01'
    order by week_start,date,home_ident,away_ident""").fetchall()


def break_months(rows):
    """Each league's off-season month, from the data: the month before the one in which clubs new to
    the division (promoted, relegated, or back after 150+ days away from it) most often play their
    first match in it. This follows the real season boundary even where a winter break is longer
    than the summer one; leagues with too little evidence keep July."""
    seen, firsts = {}, defaultdict(lambda: [0] * 13)
    for r in rows:
        if r[7] != 'national' or not r[6] or r[1].year < 1995: continue
        for t in (r[2], r[3]):
            k = (t, r[6]); prev = seen.get(k)
            if prev is not None and (r[1] - prev).days > 150: firsts[r[6]][r[1].month] += 1
            seen[k] = r[1]
    return {c: (max(range(1, 13), key=lambda m: v[m]) - 2) % 12 + 1 for c, v in firsts.items() if sum(v) >= 10}


def league_season(day, brk):
    return day.year if day.month > brk else day.year - 1


def tier(comp):
    return int(comp.rsplit('-', 1)[1]) if comp[-2:-1] == '-' and comp[-1].isdigit() else 1


def replay(rows, cup_home=0.0, margin=False, regress=0.0, penalties=False, margin_cap=None, pull='country', moves=None, breaks=None, drop=0.0, since=None):
    """pull='country' (v3): every club's own rating x(1-regress) on 1 July, i.e. toward its country's level.
    pull='division' (v4): at the first league match of its league's new season, a club moves `regress` of
    the way toward the average of its current division (seasons follow each league's own calendar).
    pull='previous': the same toward the division it played in last season. `moves`, if a list, collects
    (direction, expected, actual) for the first 10 league matches after a change of division."""
    """Pre-match estimates of every scored match: (day, competition, home E, outcome 0/1/2, home ident, away ident,
    kind, home country, away country); kind is 'cross' for a match between clubs of two countries, 'lower' for a
    domestic match below the top division, else ''. `since` (default FROM) is the first year scored."""
    since = since or FROM
    rating, league = defaultdict(float), defaultdict(float)
    home_hist = defaultdict(lambda: deque(maxlen=20))
    seen = defaultdict(int)
    out = []
    week, team_ch, league_ch, resid, season = None, defaultdict(float), defaultdict(float), [], None
    div, lsid, members, moved = {}, {}, defaultdict(set), {}

    def flush():
        for t, d in team_ch.items(): rating[t] += d
        for l, d in league_ch.items(): league[l] += d
        for t, e in resid: home_hist[t].append(e)
        team_ch.clear(); league_ch.clear(); resid.clear()

    for wk, day, h, a, hc, ac, comp, level, gh, ga, ft in rows:
        if wk != week:
            flush(); week = wk
            s = day.year if day.month >= 7 else day.year - 1
            if regress and pull == 'country' and season is not None and s != season:
                for t in rating: rating[t] *= 1 - regress
            season = s
        if ft == 'P' and not penalties:
            continue
        if level == 'national' and comp and (pull != 'country' or moves is not None):
            for t in (h, a):
                sid = league_season(day, (breaks or {}).get(comp, 6))
                prev = div.get(t)
                if prev != comp:
                    if prev is not None:
                        members[prev].discard(t)
                        moved[t] = [1 if tier(comp) < tier(prev) else -1 if tier(comp) > tier(prev) else 0, 0]
                        # Relegated clubs lose players: `drop` of the way to the new division's average at once.
                        if drop and tier(comp) > tier(prev):
                            others = [rating[o] for o in members[comp]]
                            if others:
                                m = sum(others) / len(others)
                                rating[t] = m + (1 - drop) * (rating[t] - m)
                    members[comp].add(t); div[t] = comp
                if regress and pull != 'country' and lsid.get(t) is not None and sid != lsid[t]:
                    ref = members[comp] if pull == 'division' else members.get(prev or comp, members[comp])
                    others = [rating[o] for o in ref if o != t]
                    if others:
                        m = sum(others) / len(others)
                        rating[t] = m + (1 - regress) * (rating[t] - m)
                lsid[t] = sid
        y = 0.5 if ft == 'P' else (1 + (gh > ga) - (gh < ga)) / 2
        cross = level == 'international' and hc != ac
        home = 65.0
        if level == 'international':
            home = cup_home
        elif home_hist[h]:
            home += max(-30, min(30, 200 * sum(home_hist[h]) / (20 + len(home_hist[h]))))
        diff = rating[h] - rating[a] + league[hc] - league[ac] + home
        e = 1 / (1 + 10 ** (-diff / 400))
        if day.year >= since and seen[h] >= 10 and seen[a] >= 10 and ft != 'P':
            kind = 'cross' if cross else 'lower' if level == 'national' and comp and tier(comp) > 1 else ''
            out.append((day.isoformat(), comp, e, 0 if gh > ga else 1 if gh == ga else 2, h, a, kind, hc, ac))
        if moves is not None and level == 'national' and ft != 'P':
            for t, ex, res in ((h, e, y), (a, 1 - e, 1 - y)):
                mv = moved.get(t)
                if mv and mv[0] and mv[1] < 10 and day.year >= FROM:
                    moves.append((mv[0], ex, res)); mv[1] += 1
        mult = margin_weight(gh, ga) if margin and ft != 'P' else 1.0
        if margin_cap: mult = min(mult, margin_cap)
        gain = 12 * (y - e) * mult
        shared = gain * 0.1 if cross else 0.0
        team_ch[h] += gain - shared; team_ch[a] -= gain - shared
        league_ch[hc] += shared; league_ch[ac] -= shared
        seen[h] += 1; seen[a] += 1
        if level == 'national':
            resid.append((h, y - 1 / (1 + 10 ** (-(diff - home + 65) / 400))))
    flush()
    return out


def probs(day, e):
    r = DRAW.get(int(day[:4]), 0.26); d = 4 * r * e * (1 - e)
    return [e - d / 2, d, 1 - e - d / 2]


def groups_of(day, comp, kind=''):
    y = int(day[:4])
    keys = ['all'] + [k for k, (a, b) in PERIODS.items() if a <= y <= b]
    if comp in CUPS: keys.append('cups')
    if comp in TOP10: keys.append('top10')
    if comp in TOP5: keys.append('top5')
    if kind: keys.append(kind)
    m, d = int(day[5:7]), int(day[8:10])
    if (m in (7, 8) or (m == 9 and d <= 15)) and comp not in CUPS: keys.append('season start')
    return keys


def score(preds, prior=None):
    acc = defaultdict(lambda: [0, 0, 0.0, 0.0, 0.0])        # matches, hits, brier, log loss, base-rate brier
    years = defaultdict(lambda: [0, 0, 0.0, 0.0, 0.0])
    fav = [0, 0.0, 0.0]                                  # favourite (E or 1-E >= 0.70): matches, expected, actual
    for day, comp, e, o, _, _, kind, *_ in preds:
        p = probs(day, e)
        if max(e, 1 - e) >= 0.7:
            fav[0] += 1; fav[1] += max(e, 1 - e); fav[2] += (1, .5, 0)[o] if e >= .5 else (0, .5, 1)[o]
        b = sum((p[i] - (i == o)) ** 2 for i in range(3)); ll = -math.log(max(p[o], 1e-9))
        hit = max(range(3), key=lambda i: p[i]) == o
        nb = sum((prior[i] - (i == o)) ** 2 for i in range(3)) if prior else 0.0
        for row in [acc[k] for k in groups_of(day, comp, kind)] + [years[day[:4]]]:
            row[0] += 1; row[1] += hit; row[2] += b; row[3] += ll; row[4] += nb
    fmt = lambda r: {'matches': r[0], 'hitRate': round(r[1] / r[0], 4), 'brier': round(r[2] / r[0], 5),
                     'logLoss': round(r[3] / r[0], 5), **({'baselineBrier': round(r[4] / r[0], 5)} if prior else {})}
    out = {k: fmt(v) for k, v in acc.items()}
    out['favourites'] = {'matches': fav[0], 'expected': round(fav[1] / fav[0], 4), 'actual': round(fav[2] / fav[0], 4)}
    return out, {k: fmt(v) for k, v in sorted(years.items())}


def move_bias(mv):
    out = {}
    for d, key in ((1, 'promoted'), (-1, 'relegated')):
        x = [r - e for dd, e, r in mv if dd == d]
        if x:
            m = sum(x) / len(x); sd = math.sqrt(sum((v - m) ** 2 for v in x) / len(x))
            out[key] = {'matches': len(x), 'bias': round(m, 4), 'ci95': round(1.96 * sd / math.sqrt(len(x)), 4)}
    return out


def league_bias(preds, min_matches=300):
    """Are a country's clubs rated right against the rest of the world? Over matches between clubs of
    two countries (mostly European cups), the mean of (actual - expected score) for each country's
    clubs, overall and by decade. Near zero: the country's level is right. Negative: its clubs are
    rated too high (they score less than the ratings expect). 95% interval from the match spread."""
    acc = defaultdict(lambda: defaultdict(list))
    for day, _, e, o, _, _, kind, hc, ac in preds:
        if kind != 'cross' or not hc or not ac: continue
        r = (1, .5, 0)[o] - e
        dec = str((int(day[:4]) - 1976) // 10 * 10 + 1976)
        for c, x in ((hc, r), (ac, -r)):
            acc[c]['all'].append(x); acc[c][dec].append(x)
            if int(day[:4]) >= 2015: acc[c]['2015+'].append(x)
    def stat(x):
        m = sum(x) / len(x); sd = math.sqrt(sum((v - m) ** 2 for v in x) / len(x))
        return {'matches': len(x), 'bias': round(m, 4), 'ci95': round(1.96 * sd / math.sqrt(len(x)), 4)}
    return {c: {k: stat(v) for k, v in sorted(g.items()) if len(v) >= 30}
            for c, g in sorted(acc.items(), key=lambda kv: -len(kv[1]['all'])) if len(g['all']) >= min_matches}


def check_published(preds):
    """The production replay must reproduce the expectations stored in the published archive."""
    stored = {}
    for f in glob.glob(str(WEB / 'matches/clubs/*.json')):
        me = Path(f).stem
        for m in json.loads(Path(f).read_text()):
            if m[0] >= f'{FROM}' and m[3] == 'H' and m[8] is not None:
                stored[(m[0], me, m[10])] = m[8]
    worst, compared = 0.0, 0
    for day, _, e, _, h, a, *_ in preds:
        s = stored.get((day, ident(h), ident(a)))
        if s is not None:
            compared += 1; worst = max(worst, abs(s - e))
    print(f'published archive check: {compared} matches compared, largest difference {worst:.4f}')
    if compared < 0.5 * len(stored) or worst > 0.01:
        sys.exit('evaluate.py: the replay does not reproduce the published archive; nothing written')
    return compared


VARIANTS = [
    ('model v1', {}),
    ('home edge 65 in European cups', {'cup_home': 65}),
    ('goal margin counts', {'margin': True}),
    ('model v2', V2),
    ('model v3: 10% pull to the country level each 1 July', V3),
    ('v2 + 5% pull to the division average', {**PRODUCTION, 'regress': 0.05}),
    ('model v4: 10% pull to the division average', PRODUCTION),
    ('v2 + 15% pull to the division average', {**PRODUCTION, 'regress': 0.15}),
    ('v2 + 20% pull to the division average', {**PRODUCTION, 'regress': 0.20}),
    ('v4, pull toward last season\'s division', {**PRODUCTION, 'pull': 'previous'}),
    ('v4 + relegated clubs 20% to the new division at once', {**PRODUCTION, 'drop': 0.2}),
    ('v4 + relegated clubs 40% to the new division at once', {**PRODUCTION, 'drop': 0.4}),
    ('v4 + shootouts rated as draws', {**PRODUCTION, 'penalties': True}),
]


def outcome_calibration(preds):
    """The three published probabilities checked one by one (the table above checks only the expected
    score, which two very different forecasts can share). Since 2015, the period the live model is
    judged on: for home win, draw and away win, predicted probability in tenths against how often it
    happened; the favourite's win probability; Brier per Top-10 league against a reference that always
    predicts that league's own home/draw/away shares, from its matches before each match only."""
    recent = [p for p in preds if p[0] >= '2015']
    out = {'since': '2015', 'matches': len(recent)}
    cal = {}
    for k, name in enumerate(('home', 'draw', 'away')):
        b = defaultdict(lambda: [0, 0.0, 0])
        for day, _, e, o, *_ in recent:
            q = probs(day, e)[k]; r = b[min(9, int(q * 10))]; r[0] += 1; r[1] += q; r[2] += (o == k)
        cal[name] = [{'bucket': i, 'matches': v[0], 'predicted': round(v[1] / v[0], 4), 'actual': round(v[2] / v[0], 4)} for i, v in sorted(b.items()) if v[0] >= 50]
    fav = defaultdict(lambda: [0, 0.0, 0])
    for day, _, e, o, *_ in recent:
        p = probs(day, e); w = 0 if p[0] >= p[2] else 2; r = fav[min(9, int(p[w] * 10))]; r[0] += 1; r[1] += p[w]; r[2] += (o == w)
    cal['favourite'] = [{'bucket': i, 'matches': v[0], 'predicted': round(v[1] / v[0], 4), 'actual': round(v[2] / v[0], 4)} for i, v in sorted(fav.items()) if v[0] >= 50]
    out['calibration'] = cal
    # Reference: the league's own home/draw/away shares from its matches BEFORE each match (review Dec 2026:
    # the shares were taken from the whole period, so a 2016 match was judged with results up to 2026).
    # All archived matches of the league count towards the shares, from its first season, with one
    # added match per outcome so the first rounds are not 0 or 1.
    by, seen = defaultdict(list), defaultdict(lambda: [1, 1, 1])
    for day, comp, e, o, *_ in sorted(preds, key=lambda x: x[0]):
        if comp not in TOP10: continue
        n = seen[comp]
        if day >= '2015': by[comp].append((day, e, o, [x / sum(n) for x in n]))
        n[o] += 1
    leagues = []
    for comp, rows in by.items():
        br = sum(sum((probs(d, e)[i] - (i == o)) ** 2 for i in range(3)) for d, e, o, _ in rows) / len(rows)
        rb = sum(sum((ref[i] - (i == o)) ** 2 for i in range(3)) for _, _, o, ref in rows) / len(rows)
        leagues.append({'comp': comp, 'matches': len(rows), 'brier': round(br, 5), 'reference': round(rb, 5), 'skill': round(1 - br / rb, 4)})
    out['leagueBrier'] = sorted(leagues, key=lambda x: x['brier'])
    return {'outcomes': out}


def main(src):
    rows = load(src)
    if not BREAKS: sys.exit('evaluate.py: web/league-seasons.json missing (written by model.py)')
    moves = []
    prod = replay(rows, **PRODUCTION, moves=moves)
    compared = check_published(prod)
    counts = [0, 0, 0]
    for p in prod: counts[p[3]] += 1
    prior = [c / len(prod) for c in counts]
    groups, years = score(prod, prior)
    buckets = defaultdict(lambda: [0, 0.0, 0.0]); pred_draw = 0.0
    for day, _, e, o, *_ in prod:
        b = buckets[min(9, int(e * 10))]; b[0] += 1; b[1] += e; b[2] += (1, .5, 0)[o]
        pred_draw += probs(day, e)[1]
    every = set()
    for f in glob.glob(str(WEB / 'matches/clubs/*.json')):
        me = Path(f).stem
        for m in json.loads(Path(f).read_text()): every.add((m[0],) + tuple(sorted((me, m[10]))))
    backtest = {
        'model': MODEL_VERSION, 'evaluated': date.today().isoformat(),
        'matchSet': {'from': prod[0][0], 'through': prod[-1][0], 'matches': len(prod), 'minEarlierMatches': 10,
                     'shootouts': 'excluded', 'checkedAgainstPublished': compared},
        'periods': {k: [a, min(b, int(prod[-1][0][:4]))] for k, (a, b) in PERIODS.items()},
        'baseline': [round(x, 4) for x in prior],
        'groups': groups, 'years': years,
        'calibration': [{'bucket': k, 'matches': v[0], 'predicted': round(v[1] / v[0], 4), 'actual': round(v[2] / v[0], 4)} for k, v in sorted(buckets.items())],
        'drawRate': {'predicted': round(pred_draw / len(prod), 4), 'actual': round(counts[1] / len(prod), 4)},
        **outcome_calibration(prod),
        'archive': {'clubMatches': len(every), 'clubs': len(glob.glob(str(WEB / 'matches/clubs/*.json'))), 'firstYear': 1976},
    }
    keys = {(x[0], x[4], x[5]) for x in prod}
    def per_match(preds):
        return [sum((p[i] - (i == o)) ** 2 for i in range(3)) for day, _, e, o, *_ in preds for p in [probs(day, e)]]
    variants, first, prev_model = [], None, None
    for name, kw in VARIANTS:
        mv = moves if kw == PRODUCTION else []
        preds = prod if kw == PRODUCTION else [x for x in replay(rows, **kw, moves=mv) if (x[0], x[4], x[5]) in keys]
        res = groups if kw == PRODUCTION else score(preds)[0]
        b = per_match(preds)
        if first is None: first = b
        # Paired difference against model v1 on the same matches: mean and 95% interval half-width.
        sig = {}
        acc = defaultdict(lambda: [0, 0.0, 0.0])
        for (day, comp, _, _, _, _, kind, *_), x, y in zip(preds, b, first):
            for k in groups_of(day, comp, kind):
                a = acc[k]; a[0] += 1; a[1] += x - y; a[2] += (x - y) ** 2
        for k, (n, s1, s2) in acc.items():
            if n < 2: continue
            m = s1 / n; sd = math.sqrt(max(s2 / n - m * m, 0))
            sig[k] = round(1.96 * sd / math.sqrt(n), 5)
        # Each published model against the one before it, on the same matches (mean difference, 95% interval).
        vs_prev = None
        if name.startswith('model v') and prev_model is not None:
            acc2 = defaultdict(lambda: [0, 0.0, 0.0])
            for (day, comp, _, _, _, _, kind, *_), x, y in zip(preds, b, prev_model[1]):
                for k in groups_of(day, comp, kind):
                    a = acc2[k]; a[0] += 1; a[1] += x - y; a[2] += (x - y) ** 2
            vs_prev = {'model': prev_model[0], **{k: {'diff': round(s1 / n, 5), 'ci95': round(1.96 * math.sqrt(max(s2 / n - (s1 / n) ** 2, 0)) / math.sqrt(n), 5)}
                                                   for k, (n, s1, s2) in acc2.items() if n >= 2}}
        if name.startswith('model v'): prev_model = (name.split(':')[0], b)
        variants.append({'variant': name, **{k: v for k, v in kw.items() if k != 'breaks'}, 'scores': res, 'ci95': sig, 'moves': move_bias(mv), **({'vsPrevious': vs_prev} if vs_prev else {})})
        print(name, {k: res[k]['brier'] for k in ('all', 'tune', 'select', 'check', 'cups')}, flush=True)
    base = variants[0]['scores']
    for v in variants:
        v['vsV1'] = {k: round(v['scores'][k]['brier'] - base[k]['brier'], 5) for k in base if k in v['scores'] and 'brier' in base[k]}
    assert all(v['scores']['all']['matches'] == len(prod) for v in variants), 'variants scored on different matches'
    gate = move_bias(moves)
    if any(abs(g['bias']) > GATE for g in gate.values()):
        sys.exit(f'evaluate.py: clubs changing division are miscalibrated {gate}; nothing written')
    backtest['divisionChanges'] = {**gate, 'gate': GATE}
    # Country levels: the production rules over every cross-country club match since 1976.
    backtest['leagueBias'] = league_bias(replay(rows, **PRODUCTION, since=1976))
    for c in ('england', 'spain', 'italy', 'germany', 'france', 'portugal', 'netherlands', 'turkey'):
        b = backtest['leagueBias'].get(c, {})
        print('league bias', c, {k: (v['bias'], v['ci95'], v['matches']) for k, v in b.items()}, flush=True)
    (WEB / 'method').mkdir(exist_ok=True)
    (WEB / 'method' / 'backtest.json').write_text(json.dumps(backtest, separators=(',', ':')))
    (WEB / 'method' / 'experiments.json').write_text(json.dumps({'date': date.today().isoformat(), 'model': MODEL_VERSION,
        'matchSet': backtest['matchSet'], 'periods': backtest['periods'], 'variants': variants}, separators=(',', ':')))


if __name__ == '__main__':
    main(sys.argv[1])
