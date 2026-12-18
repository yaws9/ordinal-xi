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
                    round(sum(g[5] for g in items), 6), round(sum(g[6] for g in items), 6), items[-1][0]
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
    scopes = {}
    for mode in ('clubs', 'nations'):
        rates = read(dist / f'draw-{mode}.json')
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
            for index, coach in read(out / 'teams' / f'{team}.json').items():
                day, _, competition, _, scored, conceded, _, _, e, _ = matches[int(index)][:10]
                draw = 4 * rates[day[:4]] * e * (1 - e)
                win, tie = scored > conceded, scored == conceded
                impact = 12 * (win + 0.5 * tie - e)
                game = (day, team, int(index), win, tie, 3 * e - draw / 2, impact)
                grouped[coach].append(game)
                combined[coach].append(game)
                if competition:
                    competitions[competition][coach].append(game)
                for code, years in group_years.items():
                    y = int(day[:4])
                    if competition in LEAGUE_GROUPS[code] or (competition in INTERNATIONAL and {str(y - 1), str(y), str(y + 1)} & years):
                        competitions[code][coach].append(game)
        data = summarize(grouped, last)
        scopes[mode] = {key: data[key] for key in ('through', 'after')}
        data['competitions'] = {}
        for number, name in enumerate(sorted(competitions)):
            file = f'competition-{mode}-{number}.json'
            data['competitions'][name] = file
            write(file, summarize(competitions[name], last))
        write(f'ranking-{mode}.json', data)
    combined_ranking = summarize(combined, max(scope['through'] for scope in scopes.values()))
    combined_ranking['scopes'] = scopes
    write('ranking-combined.json', combined_ranking)


if __name__ == '__main__':
    build_rankings(Path(__file__).parent / 'web')
