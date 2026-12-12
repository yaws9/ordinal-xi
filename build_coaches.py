"""Build coach profiles. Inputs: Transfermarkt games CSV, Fjelstul manager appearances CSV, OpenFootballBase extracted directory."""
import csv
import json
import re
import sys
import unicodedata
from collections import Counter, defaultdict
from pathlib import Path

import duckdb

sources_dir = Path(__file__).parent
dist = sources_dir / 'web'
games_file, wc_file, ofb = sys.argv[1:]
output = dist/'coach-data'
output.mkdir(exist_ok=True)
def read(path):
    return json.loads(path.read_text())
def write(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')))
def norm(name):
    return re.sub(r'[^a-z0-9]+', '-', unicodedata.normalize('NFKD',name.lower().replace('ı','i').replace('ø','o').replace('ł','l').replace('ß','ss')).encode('ascii','ignore').decode()).strip('-')
def clubname(name):
    return re.sub(r'^(?:(?:fc|afc|ac|sc|as|cf|ssc|rcd|sv|fk|sk|rc|us|ca|ud)-)+|(?:-(?:fc|afc|ac|sc|cf|fk|sk|calcio))+$','',norm(name))

coach_identities = read(sources_dir / 'coach-identities.json')
coach_aliases = {}
people = {}
for canonical, (display_name, aliases) in coach_identities.items():
    people[canonical] = display_name
    for variant in {canonical, norm(display_name), *(norm(alias) for alias in aliases)}:
        if not variant or coach_aliases.setdefault(variant, canonical) != canonical:
            raise ValueError(f'Conflicting coach identity: {variant}')

def coach_key(name):
    slug = norm(name)
    return coach_aliases.get(slug, slug)

roles=defaultdict(list)
catalog={}
records={}
teamnames=defaultdict(set)
by_signature=defaultdict(list)
for mode in ('clubs','nations'):
    for key,name,country in read(dist/'history'/mode/'teams.json'):
        catalog[key]=(mode,name,country)
        teamnames[country,clubname(name)].add(key)
        records[key]=read(dist/'matches'/mode/(key+'.json'))
        if mode=='clubs':
            for m in records[key]:
                if m[0]>='2009' and m[3] in ('H','A'):
                    by_signature[m[0],m[2],m[3],str(m[4]),str(m[5])].append(key)

def person(name):
    name=name.strip()
    if name in ('','?','Unknown','-'):return None
    slug=coach_key(name)
    if not slug:return None
    people.setdefault(slug,name)
    return slug

official=read(dist/'coaches.json')
for c in official:
    slug = coach_key(c['slug'])
    people.setdefault(slug, c['name'])
    roles[c['id']].append((c['start'],c['end'],slug,0))

countries={'ENG':'england','FRA':'france','ITA':'italy','DEU':'germany','ESP':'spain','NLD':'netherlands','PRT':'portugal','TUR':'turkey','BRA':'brazil','USA':'united-states','MEX':'mexico','SAU':'saudi-arabia'}
db=duckdb.connect()
spans=db.execute("""select s.club,s.coach_name,s.start_date,s.end_date,c.name_en,c.name_local,c.country_code
from read_parquet(?) s join read_parquet(?) c on s.club=c.wikipedia_title where s.end_date is not null and s.end_date>='1976-01-01'""",[ofb+'/coach/*.parquet',ofb+'/club/*.parquet']).fetchall()
for title,name,start,end,en,local,code in spans:
    candidates=set()
    for alias in [title,en,local]:
        if alias:candidates.update(teamnames[countries.get(code,'?'),clubname(alias)])
    if len(candidates)==1 and name and start<=end:
        slug=person(name)
        if slug:roles[next(iter(candidates))].append((str(start),str(end),slug,1))

league_codes=dict(zip('GB1 ES1 IT1 FR1 TR1 L1 NL1 PO1 MLS1 MEX1 BRA1 SA1'.split(),'england spain italy france turkey germany netherlands portugal united-states mexico brazil saudi-arabia'.split()))
league_codes.update({'BE1':'belgium','CL':'UEFA CL','CLQ':'UEFA CL','EL':'UEFA EL','ELQ':'UEFA EL','UCOL':'UEFA CONF L','ECLQ':'UEFA CONF L','KLUB':'Fifa Club','USC':'UEFA SC'})
national_codes={'FIWC':'FIFA World Cup','EURO':'UEFA Euro','AFCN':'African Cup of Nations','AFAC':'AFC Asian Cup','COPA':'Copa América'}
allgames=list(csv.DictReader(open(games_file)))
def sides(r):
    for own,other,venue in [('home','away','H'),('away','home','A')]:
        sig=(r['date'],league_codes.get(r['competition_id']),venue,r[own+'_club_goals'],r[other+'_club_goals'])
        yield r[own+'_club_id'],r[own+'_club_name'],r[own+'_club_manager_name'],sig
votes=defaultdict(Counter)
for r in allgames:
    for src,name,_,sig in sides(r):
        options=by_signature.get(sig,[])
        if len(options)==1:votes[src][options[0]]+=1
        for key in options:
            if clubname(name)==clubname(catalog[key][1]):votes[src][key]+=2
resolved={}
for src,counts in votes.items():
    top=counts.most_common(2)
    if top[0][1]>=4 and (len(top)==1 or top[0][1]>=3*top[1][1]):resolved[src]=top[0][0]
exact=defaultdict(set)
nation_alias={'West Germany':'Germany','Soviet Union':'Russia','Zaire':'DR Congo','Czechia':'Czech Republic','Türkiye':'Turkey','Korea Republic':'South Korea','IR Iran':'Iran','USA':'United States'}
national_by_name={name:key for key,(mode,name,_) in catalog.items() if mode=='nations'}
def nkey(name):
    return national_by_name.get(nation_alias.get(name,name))
# A dated spell overrides a career listed only by year. Use full interior
# calendar years only, and require an explicit senior national or club identity.
club_titles={}
iso_countries={'GB':'england','FR':'france','IT':'italy','DE':'germany','ES':'spain','NL':'netherlands','PT':'portugal','TR':'turkey','BR':'brazil','US':'united-states','MX':'mexico','SA':'saudi-arabia'}
palette_options=defaultdict(dict)
club_qids={}
for title,en,local,iso,code,qid,tm,colors in db.execute("select wikipedia_title,name_en,name_local,country_iso,country_code,wikidata_qid,transfermarkt_id,colors_hex from read_parquet(?)",[ofb+'/club/*.parquet']).fetchall():
    country=countries.get(code,iso_countries.get(iso))
    options=set()
    for alias in [title,en,local]:
        if alias:options.update(teamnames.get((country,clubname(alias)),set()))
    if tm in resolved:
        key=resolved[tm]
        if country and catalog[key][2]!=country:continue
    elif len(options)==1:key=next(iter(options))
    else:continue
    club_qids[qid]=key
    if title:club_titles[title]=key
    values=tuple(re.findall(r'#[0-9a-fA-F]{6}(?![0-9a-fA-F])',colors or ''))
    if values:palette_options[key][qid]=values
palettes={k:next(iter(opts.values())) for k,opts in palette_options.items() if len(set(opts.values()))==1}
identities={k:{'colors':v,'source':'club'} for k,v in palettes.items()}
kit_file=Path(__file__).parent/'club-kits.json'
if kit_file.exists():
    for key,(revision,values) in read(kit_file).items():
        if key in catalog and key not in identities:
            identities[key]={'colors':values,'source':'kit','revision':revision}
write(dist/'club-colors.json',identities)
periods=db.execute("""
select distinct c.coach_name,h.team_link,h.start_year,h.end_year from read_parquet(?) h
join (select distinct coach_qid,coach_name from read_parquet(?)) c using(coach_qid)
where not h.assistant and h.end_year-h.start_year>=2 and h.end_year>=1976
""",[ofb+'/coach_career/*.parquet',ofb+'/coach/*.parquet']).fetchall()
# Verified club IDs also connect dated records with differently spelled club names.
for title,name,start,end,_,_,_ in spans:
    key=club_titles.get(title)
    if key and start<=end and name:
        slug=person(name)
        if slug:roles[key].append((str(start),str(end),slug,1))
supplement=Path(__file__).parent/'coach-spells.json'
if supplement.exists():
    for mode,identity,name,start,end in read(supplement):
        key=club_qids.get(identity) if mode=='clubs' else nkey(identity)
        if key and start<=end:
            slug=person(name)
            if slug:roles[key].append((start,end,slug,1))
for name,title,a,b in periods:
    if not title:continue
    key=club_titles.get(title)
    for suffix in [" men's national soccer team"," men's national football team"," national football team"," national soccer team"]:
        if title.endswith(suffix):
            key=nkey(title[:-len(suffix)])
            break
    if key and name:
        slug=person(name)
        if slug:roles[key].append((str(a+1)+'-01-01',str(b-1)+'-12-31',slug,2))
for r in allgames:
    for src,name,manager,sig in sides(r):
        if not manager:continue
        if r['competition_id'] in national_codes:
            key=nkey(name)
            tournament=national_codes[r['competition_id']]
        else:
            key=resolved.get(src)
            if key not in by_signature.get(sig,[]):continue
            tournament=sig[1]
        if key and tournament:
            slug=person(manager)
            if slug:exact[key,sig[0],tournament].add(slug)

world={}
for r in csv.DictReader(open(wc_file)):
    if "Men's" not in r['tournament_name']:continue
    key=nkey(r['team_name'])
    if key:
        name=' '.join(v for v in (r['given_name'],r['family_name']) if v and v!='not applicable')
        world[key,r['match_date'],'FIFA World Cup']=name

# Team history lists supplement fixtures and higher-priority dated sources.
team_periods=read(Path(__file__).parent/'team-coach-periods.json')
for key,spells in team_periods['spells'].items():
    for name,start,end in spells:
        who=person(name)
        if who:roles[key].append((start,end,who,3))

# Match assignments take precedence over dated spans. Use corroborated recent
# spans to fill unresolved records, leaving conflicting date spans unassigned.
verified_matches = defaultdict(set)
recent_spans = defaultdict(list)
for source in ('verified-coach-matches-2026.csv', 'verified-coach-matches-historical.csv'):
    with (sources_dir/source).open() as file:
        for item in csv.DictReader(file):
            verified_matches[item['team_id'],item['date'],item['competition']].add(person(item['coach']))
with (sources_dir/'verified-coach-spells-2026.csv').open() as file:
    for item in csv.DictReader(file):
        recent_spans[item['team_id']].append((item['from'],item['through'],person(item['coach'])))

career=defaultdict(dict)
cup_index=defaultdict(dict)
team_files=[]
usage=Counter()
for key,matches in records.items():
    mode,name,_=catalog[key]
    assigned={}
    for i,m in enumerate(matches):
        day,opponent,tournament=m[:3]
        k=key,day,tournament
        options=verified_matches.get(k) or exact.get(k,set())
        slug=next(iter(options)) if len(options)==1 else None
        if not slug and k in world:slug=person(world[k])
        if not slug:
            spans=[(priority,who) for a,b,who,priority in roles[key] if a<=day<=b]
            if spans:
                first=min(p for p,_ in spans)
                active={who for p,who in spans if p==first}
                if len(active)==1:slug=active.pop()
        if not slug and day >= '2026-01-01':
            candidates={who for start,end,who in recent_spans[key] if start<=day<=end}
            if len(candidates)==1:slug=candidates.pop()
        if not slug:continue
        assigned[str(i)]=slug
        group=career[slug].setdefault(key,[mode,name,[]])
        group[2].append([i,day])
        if name and opponent and tournament in ['UEFA CL','UEFA EL','UEFA CONF L','Copa Lib','FIFA World Cup','UEFA Euro']:
            cup_index[tournament][day+'|'+name+'|'+opponent]=slug
        usage[mode]+=1
    if assigned:
        write(output/'teams'/(key+'.json'),assigned)
        team_files.append(key)
for c in official:career[coach_key(c['slug'])].setdefault(c['id'],[c['mode'],c['team'],[]])
# Keep the official bench assignment available on cup match pages when a
# shootout fixture is outside the Elo match archive.
with (sources_dir/'verified-cup-coaches.csv').open() as file:
    for item in csv.DictReader(file):
        who = person(item['coach'])
        if not who:
            continue
        key = item['team_id']
        profile = career[who]
        if key in catalog:
            mode, name, _ = catalog[key]
            profile.setdefault(key, [mode, name, []])
        match_key = '|'.join(item[field] for field in ('date', 'team', 'opponent'))
        cup_index[item['competition']][match_key] = who
# A year-only career row provides context but cannot identify a match-day coach.
career_rows=defaultdict(list)
profile_titles={}
for who, title, year_range, team, assistant, seq in db.execute("""
select distinct s.coach_name,p.wikipedia_en,h.years_raw,h.team_name,h.assistant,h.seq
from read_parquet(?) h join (select distinct coach_qid,coach_name from read_parquet(?)) s using(coach_qid)
left join read_parquet(?) p using(coach_qid) order by s.coach_name,h.seq
""",[ofb+'/coach_career/*.parquet',ofb+'/coach/*.parquet',ofb+'/coach_profile/*.parquet']).fetchall():
    slug=coach_key(who)
    if slug in career and assistant is False and team:
        career_rows[slug].append((year_range or '',team))
        if title:profile_titles[slug]=title
for slug,groups in career.items():
    teams={key:[mode,name,[i for i,d in games]] for key,(mode,name,games) in groups.items()}
    write(output/'people'/(slug+'.json'),{'teams':teams,'career':list(dict.fromkeys(career_rows[slug])),'wiki':profile_titles.get(slug)})
for tournament,slug in [('UEFA CL','champions-league'),('UEFA EL','europa-league'),('UEFA CONF L','conference-league'),('Copa Lib','libertadores'),('FIFA World Cup','world-cup'),('UEFA Euro','euro')]:
    write(output/'cups'/(slug+'.json'),cup_index[tournament])
published_aliases = {alias: canonical for alias, canonical in sorted(coach_aliases.items())
                     if alias != canonical and canonical in career}
write(output/'index.json',{'names':{s:people[s] for s in sorted(career)},'teams':sorted(team_files),
                           'aliases':published_aliases})
for alias in published_aliases:
    (output/'people'/f'{alias}.json').unlink(missing_ok=True)
print(len(career),len(team_files),usage,'all',sum(map(len,records.values())),flush=True)

from coach_rankings import build_rankings
build_rankings(dist)
