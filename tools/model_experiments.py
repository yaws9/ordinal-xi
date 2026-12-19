"""Model experiments: does a change improve the archive Elo's predictions?

Replays the club archive with the production update rules (K = 12, per-club adaptive home edge,
10% league share in cross-border cup matches, weekly batches) and one change at a time, and scores
every match's pre-match 1X2 estimate (draw = r·4E(1−E), r from web/draw-clubs.json) with Brier and
log loss. Scores are given for 2015–2026, for 2024–2026 only (never used to choose any parameter),
for European cups only and for the first 6 weeks of each season.

Usage: python tools/model_experiments.py SRC/games.parquet  -> web/method/experiments.json
"""
import json, math, sys
from collections import defaultdict, deque
from datetime import date
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from results_archive import install_games

WEB = Path(__file__).resolve().parents[1] / 'web'
DRAW = {int(k): v for k, v in json.loads((WEB / 'draw-clubs.json').read_text()).items()}
CUPS = {'UEFA CL', 'UEFA EL', 'UEFA CONF L'}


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


def run(rows, cup_home=0.0, margin=False, regress=0.0, penalties=False):
    rating, league = defaultdict(float), defaultdict(float)
    home_hist = defaultdict(lambda: deque(maxlen=20))
    seen = defaultdict(int)
    score = defaultdict(lambda: [0, 0.0, 0.0])
    week, team_ch, league_ch, resid = None, defaultdict(float), defaultdict(float), []
    season = None

    def flush():
        for t, d in team_ch.items(): rating[t] += d
        for l, d in league_ch.items(): league[l] += d
        for t, e in resid: home_hist[t].append(e)
        team_ch.clear(); league_ch.clear(); resid.clear()

    for wk, day, h, a, hc, ac, comp, level, gh, ga, ft in rows:
        if wk != week:
            flush(); week = wk
            # Season start (1 July): ratings pulled toward the league level by `regress`.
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
        # Score the pre-match estimate (both clubs already played 10+ archived matches).
        if day.year >= 2015 and seen[h] >= 10 and seen[a] >= 10 and ft != 'P':
            r = DRAW.get(day.year, 0.26); d = 4 * r * e * (1 - e); p = [e - d / 2, d, 1 - e - d / 2]
            o = 0 if gh > ga else 1 if gh == ga else 2
            brier = sum((p[i] - (i == o)) ** 2 for i in range(3)); ll = -math.log(max(p[o], 1e-9))
            keys = ['all'] + (['2024+'] if day.year >= 2024 else []) + (['cups'] if comp in CUPS else [])
            if (day.month in (7, 8) or (day.month == 9 and day.day <= 15)) and level != 'international': keys.append('season start')
            for k in keys:
                sc = score[k]; sc[0] += 1; sc[1] += brier; sc[2] += ll
        mult = 1.0
        if margin and gh != ga and ft != 'P':
            g = abs(gh - ga); mult = 1 if g == 1 else 1.5 if g == 2 else (11 + g) / 8
        gain = 12 * (y - e) * mult
        shared = gain * 0.1 if cross else 0.0
        team_ch[h] += gain - shared; team_ch[a] -= gain - shared
        league_ch[hc] += shared; league_ch[ac] -= shared
        seen[h] += 1; seen[a] += 1
        if level == 'national':
            resid.append((h, y - 1 / (1 + 10 ** (-(diff - home + 65) / 400))))
    flush()
    return {k: {'matches': v[0], 'brier': round(v[1] / v[0], 5), 'logLoss': round(v[2] / v[0], 5)} for k, v in score.items()}


def main(src):
    rows = load(src)
    variants = [('current model', {}),
                ('home edge 30 in European cups', {'cup_home': 30}), ('home edge 50 in European cups', {'cup_home': 50}), ('home edge 65 in European cups', {'cup_home': 65}),
                ('goal margin counts', {'margin': True}),
                ('5% pull to league level each season', {'regress': 0.05}), ('10% pull each season', {'regress': 0.10}), ('20% pull each season', {'regress': 0.20}),
                ('shootout matches rated as draws', {'penalties': True})]
    out = []
    for name, kw in variants:
        res = run(rows, **kw)
        out.append({'variant': name, **kw, 'scores': res})
        print(name, {k: (v['brier'], v['logLoss']) for k, v in res.items()}, flush=True)
    base = out[0]['scores']
    for v in out:
        v['vsCurrent'] = {k: round(v['scores'][k]['brier'] - base[k]['brier'], 5) for k in base if k in v['scores']}
    (WEB / 'method').mkdir(exist_ok=True)
    (WEB / 'method' / 'experiments.json').write_text(json.dumps({'date': date.today().isoformat(), 'variants': out}, separators=(',', ':')))


if __name__ == '__main__':
    main(sys.argv[1])
