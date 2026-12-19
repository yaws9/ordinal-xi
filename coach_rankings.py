"""Build coach rankings from attributed matches, with competition-specific windows."""
from collections import defaultdict
from datetime import date
import json
from pathlib import Path

INTERNATIONAL = {'UEFA CL', 'UEFA EL', 'UEFA CONF L', 'UEFA SC', 'Fifa Club'}
TOP5 = ['england', 'italy', 'spain', 'germany', 'france']
SIX_TEN = ['portugal', 'belgium', 'netherlands', 'turkey', 'greece']
# Same groups as web/global.js leagueGroups (UEFA country ranking, Nov 2026).
LEAGUE_GROUPS = {'top-5': TOP5, 'top-10': TOP5 + SIX_TEN, 'top-6-10': SIX_TEN,
                 'rest-europe': ('albania andorra armenia austria azerbaijan belarus bosnia-herzegovina bulgaria croatia cyprus '
                                 'czech-republic denmark estonia faroe-islands finland georgia gibraltar hungary iceland ireland-republic '
                                 'israel kazakhstan kosovo latvia liechtenstein lithuania luxembourg malta moldova montenegro '
                                 'north-macedonia northern-ireland norway poland romania russia san-marino scotland serbia slovakia '
                                 'slovenia sweden switzerland ukraine wales').split()}


# Era-adjusted strength: a team's Elo minus the average of that year's 20 best-rated teams, so a
# 1985 side and a 2025 side are measured against the elite of their own time.
def development(games):
    """Team development: for every spell at one team in the window, the era-adjusted strength when
    the coach left minus the strength when he arrived, summed over spells."""
    total, spell = 0.0, None
    for g in sorted(games, key=lambda g: g[0]):
        if g[7] is None or g[8] is None:
            continue
        if spell and spell[0] == g[1]:
            spell[2] = g[8]
        else:
            if spell:
                total += spell[2] - spell[1]
            spell = [g[1], g[7], g[8]]
    if spell:
        total += spell[2] - spell[1]
    return round(total, 1)


def sustained(games):
    """Sustained excellence: average era-adjusted strength of the coach's teams over his matches."""
    vals = [g[7] for g in games if g[7] is not None]
    return round(sum(vals) / len(vals), 1) if vals else None


ELITE, RAISED_FROM = 0.0, -150.0   # 0 = the average of that year's 20 best teams


def elite_record(games):
    """Matches with his team at elite level (era-adjusted strength >= 0 before the match), the
    strongest his team ever was during his matches, and the spells that started 150+ below the
    elite and reached it."""
    elite = sum(1 for g in games if g[7] is not None and g[7] >= ELITE)
    vals = [v for g in games for v in (g[7], g[8]) if v is not None]
    best = round(max(vals), 1) if vals else None
    raised, spell = 0, None
    for g in sorted(games, key=lambda g: g[0]):
        if spell is None or spell[0] != g[1]:
            if spell and spell[1] is not None and spell[1] < RAISED_FROM and spell[2] >= ELITE:
                raised += 1
            spell = [g[1], g[7], g[8] if g[8] is not None else -1e9]
        elif g[8] is not None:
            spell[2] = max(spell[2], g[8])
    if spell and spell[1] is not None and spell[1] < RAISED_FROM and spell[2] >= ELITE:
        raised += 1
    return elite, best, raised


def shrinkage(grouped):
    """Sample-size correction for impact per match: noise variance of one match divided by the
    variance of true coach effects (method of moments over coaches with 50+ matches)."""
    allv = [g[6] for games in grouped.values() for g in games]
    mu = sum(allv) / len(allv)
    noise = sum((x - mu) ** 2 for x in allv) / len(allv)
    big = [games for games in grouped.values() if len(games) >= 50]
    means = [sum(g[6] for g in games) / len(games) for games in big]
    mm = sum(means) / len(means)
    observed = sum((x - mm) ** 2 for x in means) / len(means)
    true = observed - sum(noise / len(games) for games in big) / len(big)
    return round(noise / true) if true > 0 else 500


def summarize(grouped, through):
    end = date.fromisoformat(through)

    def cutoff(years):
        try:
            return end.replace(year=end.year - years).isoformat()
        except ValueError:
            return end.replace(year=end.year - years, day=28).isoformat()

    cuts = {'year': cutoff(1), 'five': cutoff(5)}
    periods = {key: [] for key in ('year', 'five', 'all', 'form')}
    for coach, games in grouped.items():
        games.sort()
        windows = {key: [g for g in games if g[0] > start] for key, start in cuts.items()}
        windows.update(all=games, form=games[-20:])
        for key, items in windows.items():
            if items:
                periods[key].append([
                    coach, len(items), sum(g[3] for g in items), sum(g[4] for g in items),
                    round(sum(g[5] for g in items), 6), round(sum(g[6] for g in items), 6), items[-1][0],
                    development(items), sustained(items), *elite_record(items)
                ])
    return {'through': through, 'after': cuts, 'rows': periods}


def build_rankings(dist):
    def read(path):
        return json.loads(path.read_text())

    def write(name, data):
        (out / name).write_text(json.dumps(data, separators=(',', ':')))

    out = dist / 'coach-data'
    indexed = set(read(out / 'index.json')['teams'])
    combined = defaultdict(list)
    scopes, shrink = {}, {}
    epoch, week = date(1975, 12, 29), 7
    for mode in ('clubs', 'nations'):
        rates = read(dist / f'draw-{mode}.json')
        top20 = {}
        for f in dist.glob(f'{mode}-[12][0-9][0-9][0-9].json'):
            elos = sorted((r[2] for r in read(f)['rows']), reverse=True)[:20]
            if elos:
                top20[f.stem.split('-')[1]] = sum(elos) / len(elos)
        def strength(series, day, after=False):
            # Weekly closes: before a match, the previous week's close; after it, its own week's close.
            w = (date.fromisoformat(day) - epoch).days // week - (0 if after else 1)
            v = series.get(w)
            top = top20.get(day[:4])
            return None if v is None or top is None else v / 10 - top
        grouped = defaultdict(list)
        competitions = defaultdict(lambda: defaultdict(list))
        last = ''
        for team, _, _ in read(dist / 'history' / mode / 'teams.json'):
            matches = read(dist / 'matches' / mode / f'{team}.json')
            if matches:
                last = max(last, matches[-1][0])
            if team not in indexed:
                continue
            # League groups: domestic top-flight matches in the group's leagues, plus the European
            # club competitions of a club that played in one of those leagues that season (±1 year).
            group_years = {code: {m[0][:4] for m in matches if m[2] in countries} for code, countries in LEAGUE_GROUPS.items()} if mode == 'clubs' else {}
            hist_path = dist / 'history' / mode / f'{team}.json'
            series = dict(map(tuple, read(hist_path))) if hist_path.exists() else {}
            for index, coach in read(out / 'teams' / f'{team}.json').items():
                day, _, competition, _, scored, conceded, _, _, e, _ = matches[int(index)][:10]
                draw = 4 * rates[day[:4]] * e * (1 - e)
                win, tie = scored > conceded, scored == conceded
                g = abs(scored - conceded)
                # The rating change the model gave: clubs K=12 with the goal-margin weight, national teams 32 capped at ±20.
                y = win + 0.5 * tie
                impact = max(-20, min(20, 32 * (y - e))) if mode == 'nations' else 12 * (y - e) * (1 if g <= 1 else 1.5 if g == 2 else (11 + g) / 8)
                game = (day, team, int(index), win, tie, 3 * e - draw / 2, impact, strength(series, day), strength(series, day, True))
                grouped[coach].append(game)
                combined[coach].append(game)
                if competition:
                    competitions[competition][coach].append(game)
                for code, years in group_years.items():
                    y = int(day[:4])
                    if competition in LEAGUE_GROUPS[code] or (competition in INTERNATIONAL and {str(y - 1), str(y), str(y + 1)} & years):
                        competitions[code][coach].append(game)
        data = summarize(grouped, last)
        shrink[mode] = data['shrink'] = shrinkage(grouped)
        scopes[mode] = {key: data[key] for key in ('through', 'after', 'shrink')}
        data['competitions'] = {}
        for number, name in enumerate(sorted(competitions)):
            file = f'competition-{mode}-{number}.json'
            data['competitions'][name] = file
            write(file, {**summarize(competitions[name], last), 'shrink': shrink[mode]})
        write(f'ranking-{mode}.json', data)
    combined_ranking = summarize(combined, max(scope['through'] for scope in scopes.values()))
    combined_ranking['scopes'] = scopes
    combined_ranking['shrink'] = shrink['clubs']
    write('ranking-combined.json', combined_ranking)


if __name__ == '__main__':
    build_rankings(Path(__file__).parent / 'web')
