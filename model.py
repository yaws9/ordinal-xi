"""Build historical Ordinal XI snapshots. Usage: python model.py clubs.parquet nations.csv"""
import csv
import json
import sys
from collections import defaultdict, deque
from datetime import date
from itertools import groupby
from hashlib import sha1
from pathlib import Path

from results_archive import install_games

DIST = Path(__file__).parent / "web"
LEAGUES = set("england spain germany italy france netherlands portugal turkey brazil mexico united-states saudi-arabia belgium argentina scotland austria switzerland denmark poland greece norway sweden romania japan korea-republic colombia chile uruguay croatia czech-republic hungary ukraine morocco south-africa egypt australia china-pr ecuador".split())
LOWER_TIERS = {'england-2', 'england-3', 'england-4', 'turkey-2'}
CLUB_CUPS = {'UEFA CL', 'UEFA EL', 'UEFA CONF L', 'Copa Lib'}
CUP_HOME = 65.
# Model v4 (Dec 2026): at its first league match of a new season, a club's own rating moves 10% of the
# way toward the average of its current division (Premier League, Championship... each on its own).
# Seasons follow each league's calendar (league_breaks). v3 pulled every club toward its country's
# level on 1 July, which lifted lower divisions; see tools/evaluate.py and the Method page.
SEASON_PULL = 0.10


def league_breaks(rows):
    """Each league's off-season month, from the data: the month before the one in which clubs new to
    the division (promoted, relegated, or back after 150+ days away) most often play their first match
    in it. Leagues with fewer than 10 such arrivals keep July."""
    seen, firsts = {}, defaultdict(lambda: [0] * 13)
    for r in rows:
        day, h, a, comp, level = r[1], r[2], r[3], r[8], r[9]
        if level != 'national' or not comp or day.year < 1995: continue
        for t in (h, a):
            k = (t, comp); prev = seen.get(k)
            if prev is not None and (day - prev).days > 150: firsts[comp][day.month] += 1
            seen[k] = day
    return {c: (max(range(1, 13), key=lambda m: v[m]) - 2) % 12 + 1 for c, v in firsts.items() if sum(v) >= 10}


league_season = lambda day, brk: day.year if day.month > brk else day.year - 1
# Club results move ratings more when the margin is wider (1 goal x1, 2 goals x1.5, n>=3 x(11+n)/8):
# better predictions on 2015-2026 and on 2024-2026 alone (tools/evaluate.py).
def margin_weight(gh, ga):
    g = abs(gh - ga)
    return 1 if g <= 1 else 1.5 if g == 2 else (11 + g) / 8
def club_rows(club_file):
    import duckdb

    connection = duckdb.connect()
    install_games(connection, club_file)
    return connection.sql("""
    select date_trunc('week',date)::date as week_start, date, home_ident, away_ident,
    home, away, home_country, away_country, competition, level,
    (sign(gh-ga)+1)*0.5 outcome,gh,ga,competition as tournament
    from (select distinct * from raw)
    where nullif(trim(home),'') is not null and nullif(trim(away),'') is not null and home_ident is not null and away_ident is not null and gh>=0 and ga>=0 and full_time in ('F','E') and date>='1950-01-01'
    order by week_start,date,home_ident,away_ident
    """).fetchall()
# Globally comparable national fixtures: world and confederation competitions.
NATIONAL_EVENTS = {
    'FIFA World Cup', 'Confederations Cup', 'UEFA Euro', 'UEFA Nations League',
    'African Cup of Nations', 'AFC Asian Cup', 'Copa América', 'Gold Cup',
    'CONCACAF Championship', 'CONCACAF Nations League', 'Oceania Nations Cup',
}
def national_rows(nation_file):
    nation_rows = []
    with open(nation_file) as f:
        for row in csv.DictReader(f):
            if row['tournament'].removesuffix(' qualification') not in NATIONAL_EVENTS or not all(row[k].isdigit() for k in ('home_score','away_score')):
                continue
            day=date.fromisoformat(row['date'])
            result=int(row['home_score'])-int(row['away_score'])
            nation_rows.append((day.toordinal()-day.weekday(), day,row['home_team'],row['away_team'],
                                row['home_team'],row['away_team'],'','',row['neutral'],'nation',
                                (1+(result>0)-(result<0))/2,int(row["home_score"]),int(row["away_score"]),row["tournament"]))
    nation_rows.sort()
    return nation_rows

def run(rows, national=False, share=.1, adaptive=True, export=False):
    cups = {team for match in rows if match[1].year >= 1976 and match[-1] in CLUB_CUPS
            for team in match[2:4]} if export and not national else set()
    rating=defaultdict(float)
    league=defaultdict(float)
    recent=defaultdict(lambda:deque(maxlen=20))
    home_history=defaultdict(lambda:deque(maxlen=20))
    meta={}
    eligible=set()
    tracks=defaultdict(list)
    matches=defaultdict(list)
    team_ids={}
    opponent_ids={}
    def opponent_id(team):
        if team not in opponent_ids:
            opponent_ids[team] = sha1(team.encode()).hexdigest()[:16]
        return opponent_ids[team]
    draw_counts=defaultdict(lambda: [0,0.0])
    epoch=date(1975,12,29)
    seen=defaultdict(int)
    evidence=[0,0.]
    snapshots={}
    latest_results=defaultdict(lambda: deque(maxlen=8))
    tier_members = set()
    latest_domestic = {}
    latest_league = {}
    league_affiliation = {}
    league_dates = {}
    last=None

    def snapshot(day):
        active=[]
        cup_ratings={}
        for team,(name,land,played) in meta.items():
            if (day-played).days > (730 if national else 365):
                continue
            item=[name,land,round(1500+rating[team]+league[land],1),
                  round(sum(recent[team]),1),seen[team],
                  round(65+max(-30,min(30,200*sum(home_history[team])/(20+len(home_history[team])))),1),
                  team_ids.get(team)]
            if national or land in LEAGUES or team in tier_members:
                active.append(item)
            elif team in cups:
                cup_ratings[item[6]]=item
        snapshots[str(day.year)]={'date':day.isoformat(),'rows':sorted(active,key=lambda x:-x[2])}
        if not national:
            snapshots[str(day.year)]['cupRatings']=cup_ratings
            snapshots[str(day.year)]['leagueLevels']={land:round(1500+v,1) for land,v in league.items()}
            # For the live replay's season pull: each division's off-season month and average rating
            # (own + country level), and each club's division and league season at this date.
            divs={}
            for d,ms in div_members.items():
                tot=[1500+rating[t]+league[meta[t][1]] for t in ms if t in meta]
                if tot: divs[d]=[round(sum(tot)/len(tot),1),breaks.get(d,6)]
            snapshots[str(day.year)]['divisions']=divs
            snapshots[str(day.year)]['clubDivision']={team_ids[t]:[division[t],league_sid[t]] for t in division if t in team_ids and t in league_sid}
            members=defaultdict(list)
            for team,(competition,played) in league_affiliation.items():
                if (league_dates[competition]-played).days <= 120:
                    members[competition].append(team_ids[team])
            snapshots[str(day.year)]['leagueMembers']={k:sorted(v) for k,v in members.items()}
            snapshots[str(day.year)]['secondTiers']={tier: sorted(team_ids[t] for t in latest_domestic if latest_domestic[t][0]==tier and (latest_league[tier]-latest_domestic[t][1]).days<=120) for tier in sorted(LOWER_TIERS)}
            foreign_members = defaultdict(list)
            for team in tier_members:
                competition, played = latest_domestic[team]
                if competition in LEAGUES and meta[team][1] != competition and (latest_league[competition]-played).days <= 120:
                    foreign_members[competition].append(team_ids[team])
            snapshots[str(day.year)]['foreignMembers']={k:sorted(v) for k,v in foreign_members.items()}
            snapshots[str(day.year)]['latestResults']={k:list(v) for k,v in latest_results.items()}
    breaks=league_breaks(rows) if not national else {}
    division,league_sid,div_members={},{},defaultdict(set)
    for week, batch in groupby(rows,key=lambda x:x[0]):
        batch=list(batch)
        if export and last and batch[-1][1].year!=last.year and last.year>=1976:
            snapshot(last)
            latest_results.clear()
        team_changes=defaultdict(float)
        league_changes=defaultdict(float)
        residuals=[]
        for _,day,h,a,hn,an,hc,ac,comp,level,y,gh,ga,tournament in batch:
            if export and not national and (tournament in LOWER_TIERS or tournament in LEAGUES or (day.year>=2026 and level=='international')):
                result=[day.isoformat(),hn,an,gh,ga,tournament]
                latest_results[tournament].append(result)
                latest_results['all'].append(result)
            if not national and level=='national' and comp:
                # v4 season pull (same code as tools/evaluate.py replay, pull='division').
                for t in (h,a):
                    sid=league_season(day,breaks.get(comp,6))
                    prev=division.get(t)
                    if prev!=comp:
                        if prev is not None: div_members[prev].discard(t)
                        div_members[comp].add(t);division[t]=comp
                    if league_sid.get(t) is not None and sid!=league_sid[t]:
                        others=[rating[o] for o in div_members[comp] if o!=t]
                        if others:
                            m=sum(others)/len(others)
                            rating[t]=m+(1-SEASON_PULL)*(rating[t]-m)
                    league_sid[t]=sid
            y=float(y)
            cross=level=='international' and hc!=ac
            home=65.
            if national:
                home=0 if comp=='TRUE' else 65
            elif level=='international':
                # European cup ties are played home and away: the standard 65 (tested Dec 2026,
                # tools/evaluate.py: cup Brier 0.592 -> 0.575). Neutral finals are not marked.
                home=CUP_HOME
            elif adaptive and home_history[h]:
                home+=max(-30,min(30,200*sum(home_history[h])/(20+len(home_history[h]))))
            diff=rating[h]-rating[a]+league[hc]-league[ac]+home
            expected=1/(1+10**(-diff/400))
            error=y-expected
            if cross and 2020<=day.year<=2023:
                evidence[0]+=1
                evidence[1]+=error*error
            if export:
                draw_counts[day.year][0] += (y==.5)
                draw_counts[day.year][1] += 4*expected*(1-expected)
            gain=max(-20, min(20, 32*error)) if national else 12*error*margin_weight(gh,ga)
            shared=gain*share if cross else 0.
            for team,name,country,direction in ((h,hn,hc,1),(a,an,ac,-1)):
                own=direction*(gain-shared)
                team_changes[team]+=own
                league_changes[country]+=direction*shared
                if export:
                    recent[team].append(own)
                    seen[team]+=1
                    meta[team]=(name,country,day)
                    if not national and level == 'national':
                        if tournament in LEAGUES or tournament in LOWER_TIERS:
                            league_affiliation[team]=(tournament,day)
                            league_dates[tournament]=day
                        latest_domestic[team] = (tournament, day)
                        latest_league[tournament] = day
                        if tournament in LOWER_TIERS or (tournament in LEAGUES and country != tournament):
                            tier_members.add(team)
                    if national or country in LEAGUES or team in tier_members or team in cups:
                        eligible.add(team)
                        if day.year>=1976:
                            host=direction==1
                            venue="N" if national and comp=="TRUE" else ("H" if host else "A")
                            matches[team].append([day.isoformat(),an if host else hn,tournament,venue,
                                gh if host else ga,ga if host else gh,round(own,4),round(direction*shared,4),
                                round(expected if host else 1-expected,4),int(cross),opponent_id(a if host else h)])
                        if team not in team_ids:
                            team_ids[team]=opponent_id(team)
            if not national and level=='national' and adaptive:
                base_diff=diff-home+65
                residuals.append((h,y-1/(1+10**(-base_diff/400))))
            last=day
        for team,delta in team_changes.items():
            rating[team]+=delta
        for land,delta in league_changes.items():
            league[land]+=delta
        for team,error in residuals:
            home_history[team].append(error)
        if export and last.year>=1976:
            idx=(last-epoch).days//7
            for team in list(eligible):
                _,land,played=meta[team]
                if (last-played).days>(730 if national else 365):
                    eligible.discard(team)
                    continue
                tracks[team].append([idx,round((1500+rating[team]+league[land])*10)])
    if export:
        snapshot(last)
        # Estimate the equal-strength draw rate using only previous calendar years.
        rates={}
        for year in range(1976,last.year+2):
            prior=[draw_counts[y] for y in range(year-10,year)]
            rates[year]=round(min(.49,(26+sum(x[0] for x in prior))/(100+sum(x[1] for x in prior))),7)
        (DIST/("draw-"+("nations" if national else "clubs")+".json")).write_text(json.dumps(rates))
        if not national:(DIST/'league-seasons.json').write_text(json.dumps(breaks,sort_keys=True))
        directory=DIST/"history"/("nations" if national else "clubs")
        directory.mkdir(parents=True,exist_ok=True)
        details=DIST/"matches"/directory.name
        details.mkdir(parents=True,exist_ok=True)
        catalog=[]
        for team,points in tracks.items():
            key=team_ids[team]
            (details/(key+".json")).write_text(json.dumps(matches[team],ensure_ascii=False,separators=(',',':')))
            catalog.append([key,*meta[team][:2]])
            (directory/(key+".json")).write_text(json.dumps(points,separators=(',',':')))
        (directory/"teams.json").write_text(json.dumps(catalog,ensure_ascii=False,separators=(',',':')))
    return snapshots,evidence
def build_nations(nation_file):
    snapshots, _ = run(national_rows(nation_file), national=True, export=True)
    for year, data in snapshots.items():
        (DIST/f'nations-{year}.json').write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')))
    return snapshots


if __name__=='__main__':
    from team_form import build_forms

    club_file, nation_file = sys.argv[1:]
    if club_file == '--nations-only':
        nations = build_nations(nation_file)
        meta_path = DIST/'meta.json'
        meta = json.loads(meta_path.read_text())
        if meta['nations'] != list(nations):
            meta['nations'] = list(nations)
            meta_path.write_text(json.dumps(meta))
        build_forms(DIST, modes=('nations',))
        print(nations[max(nations)]['date'])
        sys.exit(0)
    # Run a paired comparison on exactly the same fixtures with frozen weekly inputs.
    weeks=club_rows(club_file)
    scores=[]
    for adaptive in [False,True]:
        for share in [0,.05,.1,.15]:
            snapshot,e=run(weeks,share=share,adaptive=adaptive,export=(share==.1 and adaptive))
            scores.append([adaptive,share,e[0],round(e[1]/e[0],7)])
            if snapshot:
                clubs=snapshot
    nations=build_nations(nation_file)
    for year,data in clubs.items():
        (DIST/f'clubs-{year}.json').write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')))
    league_years = {
        league: [year for year, data in clubs.items() if league in data.get('latestResults', {})]
        for league in sorted(LEAGUES | LOWER_TIERS)
    }
    (DIST/'meta.json').write_text(json.dumps({'clubs':list(clubs),'nations':list(nations),'tests':scores,'leagueYears':league_years}))
    build_forms(DIST)
    print(scores,clubs[max(clubs)]['date'],nations[max(nations)]['date'])
