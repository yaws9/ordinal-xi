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
MODEL_VERSION = 'ordinal-xi-archive-v3'
V2 = {'cup_home': CUP_HOME, 'margin': True}
PRODUCTION = {**V2, 'regress': SEASON_PULL}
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


def replay(rows, cup_home=0.0, margin=False, regress=0.0, penalties=False, margin_cap=None):
    """Pre-match estimates of every scored match: (day, competition, home E, outcome 0/1/2, home ident, away ident)."""
    rating, league = defaultdict(float), defaultdict(float)
    home_hist = defaultdict(lambda: deque(maxlen=20))
    seen = defaultdict(int)
    out = []
    week, team_ch, league_ch, resid, season = None, defaultdict(float), defaultdict(float), [], None

    def flush():
        for t, d in team_ch.items(): rating[t] += d
        for l, d in league_ch.items(): league[l] += d
        for t, e in resid: home_hist[t].append(e)
        team_ch.clear(); league_ch.clear(); resid.clear()

    for wk, day, h, a, hc, ac, comp, level, gh, ga, ft in rows:
        if wk != week:
            flush(); week = wk
            s = day.year if day.month >= 7 else day.year - 1
            if regress and season is not None and s != season:
                for t in rating: rating[t] *= 1 - regress
            season = s
        if ft == 'P' and not penalties:
            continue
        y = 0.5 if ft == 'P' else (1 + (gh > ga) - (gh < ga)) / 2
        cross = level == 'international' and hc != ac
        home = 65.0
        if level == 'international':
            home = cup_home
        elif home_hist[h]:
            home += max(-30, min(30, 200 * sum(home_hist[h]) / (20 + len(home_hist[h]))))
        diff = rating[h] - rating[a] + league[hc] - league[ac] + home
        e = 1 / (1 + 10 ** (-diff / 400))
        if day.year >= FROM and seen[h] >= 10 and seen[a] >= 10 and ft != 'P':
            out.append((day.isoformat(), comp, e, 0 if gh > ga else 1 if gh == ga else 2, h, a))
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


def groups_of(day, comp):
    y = int(day[:4])
    keys = ['all'] + [k for k, (a, b) in PERIODS.items() if a <= y <= b]
    if comp in CUPS: keys.append('cups')
    if comp in TOP10: keys.append('top10')
    if comp in TOP5: keys.append('top5')
    m, d = int(day[5:7]), int(day[8:10])
    if (m in (7, 8) or (m == 9 and d <= 15)) and comp not in CUPS: keys.append('season start')
    return keys


def score(preds, prior=None):
    acc = defaultdict(lambda: [0, 0, 0.0, 0.0, 0.0])        # matches, hits, brier, log loss, base-rate brier
    years = defaultdict(lambda: [0, 0, 0.0, 0.0, 0.0])
    for day, comp, e, o, _, _ in preds:
        p = probs(day, e)
        b = sum((p[i] - (i == o)) ** 2 for i in range(3)); ll = -math.log(max(p[o], 1e-9))
        hit = max(range(3), key=lambda i: p[i]) == o
        nb = sum((prior[i] - (i == o)) ** 2 for i in range(3)) if prior else 0.0
        for row in [acc[k] for k in groups_of(day, comp)] + [years[day[:4]]]:
            row[0] += 1; row[1] += hit; row[2] += b; row[3] += ll; row[4] += nb
    fmt = lambda r: {'matches': r[0], 'hitRate': round(r[1] / r[0], 4), 'brier': round(r[2] / r[0], 5),
                     'logLoss': round(r[3] / r[0], 5), **({'baselineBrier': round(r[4] / r[0], 5)} if prior else {})}
    return {k: fmt(v) for k, v in acc.items()}, {k: fmt(v) for k, v in sorted(years.items())}


def check_published(preds):
    """The production replay must reproduce the expectations stored in the published archive."""
    stored = {}
    for f in glob.glob(str(WEB / 'matches/clubs/*.json')):
        me = Path(f).stem
        for m in json.loads(Path(f).read_text()):
            if m[0] >= f'{FROM}' and m[3] == 'H' and m[8] is not None:
                stored[(m[0], me, m[10])] = m[8]
    worst, compared = 0.0, 0
    for day, _, e, _, h, a in preds:
        s = stored.get((day, ident(h), ident(a)))
        if s is not None:
            compared += 1; worst = max(worst, abs(s - e))
    print(f'published archive check: {compared} matches compared, largest difference {worst:.4f}')
    if compared < 0.5 * len(stored) or worst > 0.01:
        sys.exit('evaluate.py: the replay does not reproduce the published archive; nothing written')
    return compared


VARIANTS = [
    ('model v1', {}),
    ('home edge 30 in European cups', {'cup_home': 30}),
    ('home edge 50 in European cups', {'cup_home': 50}),
    ('home edge 65 in European cups', {'cup_home': 65}),
    ('goal margin counts', {'margin': True}),
    ('model v2', V2),
    ('v2 with goal weight capped at 1.5', {**V2, 'margin_cap': 1.5}),
    ('v2 with goal weight capped at 1.25', {**V2, 'margin_cap': 1.25}),
    ('v2 + 5% pull to league level each season', {**V2, 'regress': 0.05}),
    ('v2 + 10% pull each season (model v3)', PRODUCTION),
    ('v2 + 15% pull each season', {**V2, 'regress': 0.15}),
    ('v2 + 20% pull each season', {**V2, 'regress': 0.20}),
    ('v3 + shootouts rated as draws', {**PRODUCTION, 'penalties': True}),
]


def main(src):
    rows = load(src)
    prod = replay(rows, **PRODUCTION)
    compared = check_published(prod)
    counts = [0, 0, 0]
    for p in prod: counts[p[3]] += 1
    prior = [c / len(prod) for c in counts]
    groups, years = score(prod, prior)
    buckets = defaultdict(lambda: [0, 0.0, 0.0]); pred_draw = 0.0
    for day, _, e, o, _, _ in prod:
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
        'archive': {'clubMatches': len(every), 'clubs': len(glob.glob(str(WEB / 'matches/clubs/*.json'))), 'firstYear': 1976},
    }
    keys = {(x[0], x[4], x[5]) for x in prod}
    def per_match(preds):
        return [sum((p[i] - (i == o)) ** 2 for i in range(3)) for day, _, e, o, _, _ in preds for p in [probs(day, e)]]
    variants, first = [], None
    for name, kw in VARIANTS:
        preds = prod if kw == PRODUCTION else [x for x in replay(rows, **kw) if (x[0], x[4], x[5]) in keys]
        res = groups if kw == PRODUCTION else score(preds)[0]
        b = per_match(preds)
        if first is None: first = b
        # Paired difference against model v1 on the same matches: mean and 95% interval half-width.
        sig = {}
        acc = defaultdict(lambda: [0, 0.0, 0.0])
        for (day, comp, *_), x, y in zip(preds, b, first):
            for k in groups_of(day, comp):
                a = acc[k]; a[0] += 1; a[1] += x - y; a[2] += (x - y) ** 2
        for k, (n, s1, s2) in acc.items():
            m = s1 / n; sd = math.sqrt(max(s2 / n - m * m, 0))
            sig[k] = round(1.96 * sd / math.sqrt(n), 5)
        variants.append({'variant': name, **{k: v for k, v in kw.items()}, 'scores': res, 'ci95': sig})
        print(name, {k: res[k]['brier'] for k in ('all', 'tune', 'select', 'check', 'cups')}, flush=True)
    base = variants[0]['scores']
    for v in variants:
        v['vsV1'] = {k: round(v['scores'][k]['brier'] - base[k]['brier'], 5) for k in base if k in v['scores']}
    assert all(v['scores']['all']['matches'] == len(prod) for v in variants), 'variants scored on different matches'
    (WEB / 'method').mkdir(exist_ok=True)
    (WEB / 'method' / 'backtest.json').write_text(json.dumps(backtest, separators=(',', ':')))
    (WEB / 'method' / 'experiments.json').write_text(json.dumps({'date': date.today().isoformat(), 'model': MODEL_VERSION,
        'matchSet': backtest['matchSet'], 'periods': backtest['periods'], 'variants': variants}, separators=(',', ':')))


if __name__ == '__main__':
    main(sys.argv[1])
