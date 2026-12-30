"""Search-engine pages, built at deploy time (not committed).

Every club with 100+ archive matches, every national team, every coach with 100+ matches and the
derby pairs of the Top 10 leagues get their own readable address with the important content in the
HTML itself, so search engines and link previews see it without running JavaScript:

  /teams/<slug>/              club page (template: web/team/index.html)
  /nations/<slug>/            national team page (same template)
  /coaches/<slug>/            coach page (template: web/coaches/index.html; coach slugs already exist)
  /compare/<a>-vs-<b>/        two clubs: ratings, all-time highs, head-to-head
  /sitemap.xml, /robots.txt

It also fills the top of the ranking tables on the home, national-team and league pages, and gives
every static page a title, description, canonical address and language alternates.
Slugs are kept in slugs.json (committed): a slug, once given, never changes.

Usage: python tools/build_seo.py [live-elo.json]
"""
import html, json, re, subprocess, sys, unicodedata
from collections import defaultdict
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / 'web'
SITE = 'https://ordinalxi.com'
# Official accounts; keep in step with SOCIAL in web/global.js.
SOCIAL = ['https://www.instagram.com/ordinal.xi/', 'https://x.com/ordinalxi',
          'https://www.tiktok.com/@ordinal.xi', 'https://www.youtube.com/@OrdinalXI', 'https://www.facebook.com/ordinalxi',
          'https://www.threads.com/@ordinal.xi']
LANGS = ['en', 'tr', 'es', 'fr', 'ar', 'pt', 'de', 'it', 'nl']
TODAY = date.today().isoformat()
rd = lambda p: json.loads(Path(p).read_text())
esc = lambda s: html.escape(str(s), quote=True)

COUNTRY = {'england': 'England', 'england-2': 'England', 'england-3': 'England', 'england-4': 'England', 'turkey-2': 'Turkey',
           'korea-republic': 'South Korea', 'china-pr': 'China', 'czech-republic': 'Czechia', 'macedonia-fyr': 'North Macedonia',
           'united-states': 'United States', 'saudi-arabia': 'Saudi Arabia', 'south-africa': 'South Africa',
           'bosnia-herzegovina': 'Bosnia and Herzegovina', 'serbia-and-montenegro': 'Serbia and Montenegro', 'ddr': 'East Germany'}
COMPETITION = {'UEFA CL': 'Champions League', 'UEFA EL': 'Europa League', 'UEFA CONF L': 'Conference League', 'Copa Lib': 'Copa Libertadores',
               'Copa Sud': 'Copa Sudamericana', 'UEFA SC': 'UEFA Super Cup', 'UEFA ITC': 'Intertoto Cup', 'Fifa Club': 'Club World Cup',
               'england': 'Premier League', 'england-2': 'Championship', 'england-3': 'League One', 'england-4': 'League Two',
               'spain': 'LaLiga', 'italy': 'Serie A', 'germany': 'Bundesliga', 'france': 'Ligue 1', 'turkey': 'Süper Lig', 'turkey-2': '1. Lig',
               'portugal': 'Liga Portugal', 'netherlands': 'Eredivisie', 'belgium': 'Pro League', 'greece': 'Super League Greece',
               'scotland': 'Scottish Premiership', 'united-states': 'MLS', 'mexico': 'Liga MX', 'brazil': 'Série A (Brazil)', 'argentina': 'Liga Profesional'}
TOP10 = ['england', 'spain', 'italy', 'germany', 'france', 'portugal', 'netherlands', 'belgium', 'turkey', 'greece']


def country_name(c):
    return COUNTRY.get(c) or ' '.join(w if w in ('and', 'of') else w.capitalize() for w in str(c).split('-'))


def competition_name(c):
    return COMPETITION.get(c) or country_name(c)


def display_names():
    """The display names the site uses (global.js DISPLAY_NAMES), so pages and slugs agree."""
    src = (WEB / 'global.js').read_text()
    m = re.search(r'const DISPLAY_NAMES=(\{.*?\});', src, re.S)
    out = subprocess.run(['node', '-e', 'process.stdout.write(JSON.stringify(' + m.group(1) + '))'], capture_output=True, text=True, check=True)
    return json.loads(out.stdout)


DISPLAY = display_names()
show = lambda n: DISPLAY.get(n, n)


def slugify(name):
    s = name.replace('ı', 'i').replace('İ', 'I').replace('ß', 'ss').replace('ø', 'o').replace('Ø', 'O').replace('æ', 'ae').replace('đ', 'd').replace('ł', 'l').replace('Ł', 'L').replace("'", '')
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower()
    s = re.sub(r'[^a-z0-9]+', '-', s).strip('-')
    s = re.sub(r'^(fc|afc)-|-(fc|afc)$', '', s)
    return s or 'team'


def assign_slugs(registry, kind, entries):
    """entries: [(id, name, country)] most prominent first. Existing slugs never change."""
    have = registry.setdefault(kind, {})
    used = set(have.values())
    for tid, name, country in entries:
        if tid in have:
            continue
        base = slugify(show(name))
        for cand in (base, base + '-' + slugify(country_name(country)), base + '-' + tid[:6]):
            if cand not in used:
                have[tid] = cand; used.add(cand); break
    return have


def head_tags(title, desc, path, image=None, extra=''):
    url = SITE + path
    alt = ''.join(f'<link rel="alternate" hreflang="{l}" href="{url}{"" if l == "en" else "?lang=" + l}">' for l in LANGS)
    alt += f'<link rel="alternate" hreflang="x-default" href="{url}">'
    og = (f'<meta property="og:type" content="website"><meta property="og:site_name" content="Ordinal XI"><meta property="og:title" content="{esc(title)}">'
          f'<meta property="og:description" content="{esc(desc)}"><meta property="og:url" content="{url}">')
    if image:
        og += f'<meta property="og:image" content="{SITE}{image}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="{SITE}{image}">'
    return f'<meta name="description" content="{esc(desc)}"><link rel="canonical" href="{url}">{alt}{og}{extra}'


def set_head(page, title, tags):
    page = re.sub(r'<title>.*?</title>', '<title>' + esc(title) + '</title>', page, count=1, flags=re.S)
    # Drop tags a template already had, then add ours.
    page = re.sub(r'<meta name="description"[^>]*>|<link rel="canonical"[^>]*>|<link rel="alternate" hreflang[^>]*>|<meta (?:property="og:|name="twitter:)[^>]*>|<script type="application/ld\+json">.*?</script>', '', page, flags=re.S)
    return page.replace('</head>', tags + '</head>', 1)


def fill(page, element_open, inner):
    """Put inner HTML into the (empty) element whose opening tag is element_open."""
    i = page.find(element_open)
    if i < 0:
        return page
    j = i + len(element_open)
    tag = re.match(r'<(\w+)', element_open).group(1)
    k = page.find('</' + tag + '>', j)
    return page[:j] + inner + page[k:]


def ld(obj):
    return '<script type="application/ld+json">' + json.dumps(obj, ensure_ascii=False).replace('</', '<\\/') + '</script>'


def main(live_path=None):
    live = rd(live_path) if live_path and Path(live_path).exists() and Path(live_path).stat().st_size > 100 else None
    snap_year = max(int(p.stem.split('-')[1]) for p in WEB.glob('clubs-20*.json'))
    snap = rd(WEB / f'clubs-{snap_year}.json')
    catalog = rd(WEB / 'history/clubs/teams.json')
    nations_catalog = rd(WEB / 'history/nations/teams.json')
    peaks = {r[0]: r for r in rd(WEB / 'peaks-clubs.json')['rows']}
    coach_index = rd(WEB / 'coach-data/index.json')
    coach_names = coach_index['names']

    # Current Elo: the live table (deploy downloads it), else the archive snapshot.
    rows = live['clubs']['rows'] if live else snap['rows']
    elo = {r[6]: r[2] for r in rows}
    country_of = {tid: c for tid, _, c in catalog}
    name_of = {tid: n for tid, n, _ in catalog}
    # One ranking rule with the pages (global.js byElo / eloPlace): Elo to one decimal decides the place,
    # equal shown ratings share it ("#39=") and are listed by name.
    key = lambda v: round(v * 10)
    def places(ids, val):
        ks = [key(val(i)) for i in ids]
        return {i: f'#{1 + sum(1 for x in ks if x > k)}' + ('=' if ks.count(k) > 1 else '') for i, k in zip(ids, ks)}
    ranked = sorted(snap['rows'], key=lambda r: (-key(elo.get(r[6], r[2])), r[0]))
    world_rank = places([r[6] for r in ranked], lambda i: elo.get(i, -1e9))
    league_rank, league_size = {}, {}
    sim_countries = re.findall(r'(\w+):\d+', re.search(r'const SIM_LEAGUE=\{([^}]*)\}', open('web/profile.js', encoding='utf8').read())[1])
    simulated = {t for c in sim_countries for t in snap['leagueMembers'].get(c, [])}
    for lg, ids in snap['leagueMembers'].items():
        ordered = sorted(ids, key=lambda i: -key(elo.get(i, -1e9)))
        league_size[lg] = len(ordered)
        pl = places(ordered, lambda i: elo.get(i, -1e9))
        for tid in ordered:
            league_rank.setdefault(tid, (lg, pl[tid]))

    def matches(mode, tid):
        p = WEB / 'matches' / mode / f'{tid}.json'
        return rd(p) if p.exists() else []

    # Slugs: prominent clubs first so they get the plain name.
    registry = rd(ROOT / 'slugs.json') if (ROOT / 'slugs.json').exists() else {}
    counts = {tid: len(matches('clubs', tid)) for tid, _, _ in catalog}
    club_entries = sorted(catalog, key=lambda c: (-(elo.get(c[0]) or 0) if c[0] in world_rank else 1, -counts[c[0]]))
    club_slugs = assign_slugs(registry, 'clubs', [(t, n, c) for t, n, c in club_entries if counts[t] >= 100])
    nation_slugs = assign_slugs(registry, 'nations', [(t, n, '') for t, n, *_ in nations_catalog])
    (ROOT / 'slugs.json').write_text(json.dumps(registry, ensure_ascii=False, indent=0, sort_keys=True))
    # The site reads only the ids that have a page.
    (WEB / 'slugs.json').write_text(json.dumps({'clubs': {t: s for t, s in club_slugs.items() if counts.get(t, 0) >= 100}, 'nations': nation_slugs}, separators=(',', ':')))
    team_url = lambda tid: '/teams/' + club_slugs[tid] + '/' if tid in club_slugs and counts.get(tid, 0) >= 100 else '/team/?type=clubs&id=' + tid
    sitemap = []

    # ---- form tails: the last 100 Elo changes of each club in the latest form table, so the
    # ranking's form columns can add live results exactly as the team page does (global.js).
    forms = rd(WEB / f'form/clubs/{snap_year}.json')
    tails = {}
    for tid in forms:
        d = [m[6] for m in matches('clubs', tid) if m[6] is not None][-100:]
        tails[tid] = [round(x * 10000) for x in d]
    (WEB / 'form/clubs/tail.json').write_text(json.dumps({'year': snap_year, 'scale': 10000, 'tails': tails}, separators=(',', ':')))
    # The pre-built rows show the same form as the page after it loads: archive tail plus every live
    # result since, added exactly as global.js does (they differed before: archive form first, live after).
    if live and live['clubs'].get('applied'):
        extra = {}
        for a in sorted(live['clubs']['applied'], key=lambda a: a['date']):
            for t_, d_ in ((a['homeId'], a['homeDelta']), (a['awayId'], a['awayDelta'])):
                extra.setdefault(t_, []).append(d_)
        for t_, lst in extra.items():
            if t_ in tails and t_ in forms:
                allv = [v / 10000 for v in tails[t_]] + lst
                forms[t_] = [min(100, len(allv))] + [sum(allv[-n:]) for n in (5, 10, 20, 50, 100)]

    # ---- club and national team pages -------------------------------------------------------
    template = (WEB / 'team/index.html').read_text()
    template = template.replace('<script defer', '<script>window.ORDINAL_PAGE=__PAGE__</script><script defer', 1)
    current_coach = {}

    def coach_of(tid, idx):
        p = WEB / 'coach-data/teams' / f'{tid}.json'
        if not p.exists():
            return None
        tab = rd(p)
        return tab.get(str(idx))

    def team_page(mode, tid, slug, name, country):
        ms = matches(mode, tid)
        if not ms:
            return
        shown = show(name)
        e = elo.get(tid) if mode == 'clubs' else None
        if mode == 'nations' and live:
            e = next((r[2] for r in live['nations']['rows'] if r[6] == tid), None)
        wins = sum(m[4] > m[5] for m in ms); draws = sum(m[4] == m[5] for m in ms); losses = len(ms) - wins - draws
        facts, sentence = [], []
        if e is not None:
            facts.append(('Current Elo', f'{e:.1f}', 'Live rating'))
        if mode == 'clubs':
            lr = league_rank.get(tid)
            if lr:
                facts.append((f'Rank in {competition_name(lr[0])}', lr[1], f'of {league_size[lr[0]]} clubs'))
            if tid in world_rank:
                facts.append(('World club rank', world_rank[tid], f'of {len(ranked)} ranked clubs'))
            pk = peaks.get(tid)
            if pk:
                gap = pk[3] - (e or pk[5])
                facts.append(('All-time high', f'{pk[3]:.1f}', f'Week of {pk[4]}'))
                if e is not None:
                    sentence.append(f'{shown} is {"at its highest Elo ever" if gap <= 0 else f"{gap:.1f} points below its all-time high of {pk[3]:.1f} (week of {pk[4]})"}.')
        last10 = [m for m in ms if m[6] is not None][-10:]
        if last10:
            ch = sum(m[6] for m in last10)
            facts.append(('Last 10 matches', ('+' if ch >= 0 else '') + f'{ch:.1f}', 'Elo change'))
        facts.append(('Recorded matches', f'{len(ms):,}', f'{wins} W · {draws} D · {losses} L since {ms[0][0][:4]}'))
        coach = coach_of(tid, len(ms) - 1) if mode == 'clubs' else None
        if coach and coach in coach_names:
            current_coach[tid] = coach
            sentence.append(f'Latest coach on record: {coach_names[coach]}.')
        place = country_name(country) if mode == 'clubs' else 'national team'
        if e is not None:
            sentence.insert(0, f'{shown} ({place}) has an Elo rating of {e:.1f}' + (f', {league_rank[tid][1]} in {competition_name(league_rank[tid][0])}' if tid in league_rank else '') + '.')
        snap_html = ('<p class="snapHeadline">' + esc(' '.join(sentence)) + '</p>' if sentence else '') + '<div class="snapGrid" data-static>' + ''.join(
            f'<div class="snapFact"><small>{esc(a)}</small><strong>{esc(b)}</strong><span>{esc(c)}</span></div>' for a, b, c in facts) + '</div>'
        head = '<tr>' + ''.join(f'<th>{h}</th>' for h in ['Date', 'Opponent', 'Competition', 'Venue', 'Score', 'Elo Δ']) + '</tr>'
        body = ''
        for m in reversed(ms[-25:]):
            opp = esc(show(m[1]))
            link = f'<a href="{team_url(m[10])}">{opp}</a>' if mode == 'clubs' and m[10] in club_slugs else opp
            body += (f'<tr><td>{m[0]}</td><td>{link}</td><td>{esc(competition_name(m[2]))}</td><td>{ {"H": "Home", "A": "Away", "N": "Neutral"}.get(m[3], m[3])}</td>'
                     f'<td>{m[4]}–{m[5]}</td><td>{"" if m[6] is None else ("+" if m[6] >= 0 else "") + format(m[6], ".2f")}</td></tr>')
        path = ('/teams/' if mode == 'clubs' else '/nations/') + slug + '/'
        title = f'{shown} — Elo rating, ranking and match history | Ordinal XI Football'
        desc = (f'{shown} ({place}): Elo {e:.1f}' if e is not None else f'{shown} ({place})') + (
            f', {league_rank[tid][1]} in {competition_name(league_rank[tid][0])}' if tid in league_rank else '') + (
            f', all-time high {peaks[tid][3]:.1f}' if tid in peaks else '') + f'. {len(ms):,} matches since {ms[0][0][:4]}, form, coaches and rating history.'
        image = f'/cards/clubs/{tid}.png' if mode == 'clubs' and (WEB / 'cards/clubs' / f'{tid}.png').exists() else '/cards/home.png'
        team_ld = {'@context': 'https://schema.org', '@type': 'SportsTeam', 'name': shown, 'sport': 'Soccer', 'url': SITE + path,
                   **({'location': {'@type': 'Country', 'name': country_name(country)}} if mode == 'clubs' else {}),
                   **({'coach': {'@type': 'Person', 'name': coach_names[coach]}} if coach and coach in coach_names else {})}
        crumbs = {'@context': 'https://schema.org', '@type': 'BreadcrumbList', 'itemListElement': [
            {'@type': 'ListItem', 'position': 1, 'name': 'Ordinal XI', 'item': SITE + '/'},
            {'@type': 'ListItem', 'position': 2, 'name': competition_name(country) if mode == 'clubs' else 'National teams', 'item': SITE + ('/leagues/' + country + '/' if mode == 'clubs' and (WEB / 'leagues' / country).exists() else '/nations/')},
            {'@type': 'ListItem', 'position': 3, 'name': shown, 'item': SITE + path}]}
        page = template.replace('__PAGE__', json.dumps({'type': mode, 'id': tid}))
        page = set_head(page, title, head_tags(title, desc, path, image, ld(team_ld) + ld(crumbs)))
        page = fill(page, '<h1 id="teamName">', esc(shown))
        page = fill(page, '<p id="context">', esc(('Club archive / ' + country_name(country)) if mode == 'clubs' else 'National team archive'))
        page = fill(page, '<section id="snapshot" class="snapshot" aria-live="polite">', snap_html)
        if mode == 'clubs':   # the 'last five' box profile.js fills, in place from the start (layout shift)
            page = page.replace('<nav class="profileTabs" id="profileTabs">', '<section id="recentFive" class="recentFive"></section><nav class="profileTabs" id="profileTabs">', 1)
            # Space for "What changed this week?" where a season simulation can fill it (no layout shift).
            if tid in simulated:
                page = page.replace('<nav class="profileTabs" id="profileTabs"></nav>', '<nav class="profileTabs" id="profileTabs"></nav><section id="clubWeek" class="clubWeek"></section>', 1)
        page = fill(page, '<thead id="head">', head)
        page = fill(page, '<tbody id="matches">', body).replace('<tbody id="matches">', '<tbody id="matches" data-static>', 1)
        out = WEB / path.strip('/') / 'index.html'
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(page)
        sitemap.append((path, TODAY))

    for tid, name, country in catalog:
        if tid in club_slugs and counts[tid] >= 100:
            team_page('clubs', tid, club_slugs[tid], name, country)
    for tid, name, *_ in nations_catalog:
        team_page('nations', tid, nation_slugs[tid], name, '')

    # ---- coach pages -----------------------------------------------------------------------
    coach_tpl = (WEB / 'coaches/index.html').read_text()
    ranking = {r[0]: r for r in rd(WEB / 'coach-data/ranking-combined.json')['rows']['all']}
    made = 0
    for f in sorted((WEB / 'coach-data/people').glob('*.json')):
        slug = f.stem
        if slug not in coach_names:
            continue
        person = rd(f)
        spells = []
        for tid, (mode, tname, idx) in person['teams'].items():
            ms = matches(mode, tid)
            dates = [ms[i][0] for i in idx if i < len(ms)]
            if dates:
                spells.append((min(dates), max(dates), tid, mode, tname, len(dates)))
        total = sum(s[5] for s in spells)
        if total < 100:
            continue
        spells.sort()
        name = coach_names[slug]
        r = ranking.get(slug)
        impact = f'{r[5]:+.1f}' if r else None
        teams_txt = ', '.join(show(s[4]) for s in spells[-4:])
        desc = f'{name}: {total} matches as head coach ({spells[0][0][:4]}–{spells[-1][1][:4]}) at {teams_txt}.' + (f' Coach impact {impact} Elo over expectation.' if impact else '') + ' Record, best and worst matches.'
        title = f'{name} — coach record and impact | Ordinal XI Football'
        path = f'/coaches/{slug}/'
        items = ''.join(f'<li><a href="{team_url(s[2]) if s[3] == "clubs" else "/nations/" + nation_slugs.get(s[2], "") + "/"}">{esc(show(s[4]))}</a> · {s[0]} — {s[1]} · {s[5]} matches</li>' for s in reversed(spells)).replace('<li>', '<span class="seoSpell">').replace('</li>', '</span>')
        body = f'<span class="seoStatic"><span class="seoLead">{esc(desc)}</span><span class="seoSpells">{items}</span></span>'
        page = set_head(coach_tpl, title, head_tags(title, desc, path, '/cards/home.png', ld({'@context': 'https://schema.org', '@type': 'Person', 'name': name, 'jobTitle': 'Football coach', 'url': SITE + path})))
        page = fill(page, '<h1 id="heading">', esc(name))
        page = re.sub(r'(<p id="summary">)(</p>)', lambda m: m.group(1) + body + m.group(2), page, count=1)
        out = WEB / 'coaches' / slug / 'index.html'
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(page)
        sitemap.append((path, TODAY)); made += 1

    # ---- comparison pages: top 8 clubs of each Top 10 league, every pair --------------------
    cmp_pages = 0
    for lg in TOP10:
        ids = [i for i in sorted(snap['leagueMembers'].get(lg, []), key=lambda i: -elo.get(i, -1e9)) if i in club_slugs][:8]
        for a_i in range(len(ids)):
            for b_i in range(a_i + 1, len(ids)):
                compare_page(ids[a_i], ids[b_i], lg, elo, peaks, name_of, club_slugs, team_url, matches, sitemap)
                cmp_pages += 1

    # ---- ranking rows in the static home / league / national pages --------------------------
    def rank_rows(ids, limit=50):
        # Same columns as the static table head (#, club, Elo, form over 10 matches); the favourite
        # star column is added by atlas.js with its own header.
        out, pl = '', places(ids, lambda i: elo.get(i, -1e9))
        for i, tid in enumerate(ids[:limit]):
            f10 = forms.get(tid, [None, None, None])[2]
            out += (f'<tr><td>{pl[tid][1:]}</td><td><a class="name" href="{team_url(tid)}">{esc(show(name_of.get(tid, tid)))}</a></td>'
                    f'<td>{format(elo[tid], ".1f") if tid in elo else ""}</td><td>{"" if f10 is None else format(f10, "+.1f")}</td></tr>')
        return out
    # The home board opens on UEFA clubs (atlas.js default), so the pre-built rows are UEFA too.
    uefa = set(re.search(r"federationCountries=\{\s*uefa:'([^']+)'", (WEB / 'global.js').read_text()).group(1).split())

    pages = {'/': (WEB / 'index.html', [r[6] for r in ranked if country_of.get(r[6], r[1]) in uefa], 'Ordinal XI Football — club Elo ratings, rankings and history since 1976',
                   'Elo ratings for every club since 1976, updated after every match: world and league rankings, all-time highs, coaches, season simulations and head-to-head history.')}
    for lg_dir in sorted((WEB / 'leagues').iterdir()):
        if lg_dir.is_dir() and (lg_dir / 'index.html').exists():
            lg = lg_dir.name
            ids = sorted(snap['leagueMembers'].get(lg, []), key=lambda i: (-key(elo.get(i, -1e9)), name_of.get(i, i)))
            nm = competition_name(lg)
            pages[f'/leagues/{lg}/'] = (lg_dir / 'index.html', ids, f'{nm} Elo ranking {snap_year} — club ratings and history | Ordinal XI Football',
                                        f'{nm} ({country_name(lg)}) clubs ranked by Elo, updated after every match: current ratings, form, all-time highs and results.')
    arch = rd(WEB / 'method/backtest.json').get('archive', {})
    intro = f"Elo ratings for {arch.get('clubs', len(catalog)):,} clubs, built from {arch.get('clubMatches', 0):,} league and cup matches since {arch.get('firstYear', 1976)}. Updated after every result."
    through = live['clubs']['through'] if live else snap.get('date')
    stamp = datetime.now(timezone.utc).strftime('%d %b %Y %H:%M UTC')
    for path, (file, ids, title, desc) in pages.items():
        page = file.read_text()
        page = set_head(page, title, head_tags(title, desc, path, '/cards/home.png', ld({'@context': 'https://schema.org', '@graph': [{'@type': 'WebSite', 'name': 'Ordinal XI', 'url': SITE + '/'}, {'@type': 'Organization', '@id': SITE + '/#org', 'name': 'Ordinal XI', 'url': SITE + '/', 'logo': SITE + '/brand/ordinal-xi.png', 'email': 'contact@ordinalxi.com', 'sameAs': SOCIAL}]}) if path == '/' else ''))
        page = fill(page, '<tbody id="rows">', rank_rows(ids)).replace('<tbody id="rows">', '<tbody id="rows" data-static>', 1)
        heading = 'Club rankings · UEFA' if path == '/' else competition_name(path.split('/')[2])
        page = fill(page, '<h1 id="headline">', esc(heading))
        page = page.replace('<h1 id="headline">' + esc(heading) + '</h1>', '<h1 id="headline">' + esc(heading) + '</h1><p id="introLine" class="introLine">' + esc(intro) + '</p>'
                            '<details id="readTable" class="readTable"><summary>How to read the table</summary>\n<p>Every club started at 1500; today\'s best clubs are around 2000–2080. '
                            'A 100-point gap gives the stronger side an expected score of 0.64. Form = Elo change over the last 10 matches. <a href="/method/">Method &amp; accuracy →</a></p></details>', 1)
        page = fill(page, '<small id="date">', esc(f'Elo through {through} · updated {stamp}'))
        file.write_text(page)
        sitemap.append((path, TODAY))

    # ---- other static pages: title stays, add description/canonical/alternates --------------
    static = {'/nations/': ('National team Elo rankings | Ordinal XI Football', 'Elo ratings for national teams from World Cups, continental championships and Nations Leagues.'),
              '/coaches/': ('Coach rankings — impact over expectation | Ordinal XI Football', 'Football coaches ranked by how far their teams beat the Elo expectation, by league group, nationality and era.'),
              '/cups/': ('European and world cups — Elo history | Ordinal XI Football', 'Champions League, Europa League, Conference League, Libertadores, World Cup and Euro: results, coaches and club strength by season.'),
              '/live/': ('Live scores with Elo estimates | Ordinal XI Football', 'Today’s matches with pre-match Elo estimates and live scores.'),
              '/sim/': ('Season simulation — title and relegation odds | Ordinal XI Football', 'The rest of the season in the Top 10 European leagues played 20,000 times from today’s Elo.'),
              '/compare/': ('Compare two clubs in any year — Elo across eras | Ordinal XI Football', 'Was the 2000 Galatasaray stronger than today’s? Compare any two clubs in any two years, raw and era-adjusted.'),
              '/peaks/': ('All-time highs — every club’s best Elo | Ordinal XI Football', 'The highest Elo each club ever reached, the week, the match before it and how far it is today.'),
              '/method/': ('Method and accuracy of the Elo model | Ordinal XI Football', 'The full Ordinal XI Elo model, its parameters and an out-of-sample accuracy test since 2015.'),
              '/coverage/': ('Data coverage | Ordinal XI Football', 'What the Ordinal XI archive covers and what is still missing, league by league.'),
              '/performance/': ('Live model performance | Ordinal XI', 'Every Ordinal XI pre-match estimate is stored at kickoff and never changed. Brier score, hit rate and calibration of the stored estimates.'),
              '/ordinal-index/': ('Ordinal Index — clubs at their best and worst | Ordinal XI', 'Every club\'s rating today as a percentile of its own history since 1976: which clubs are at their best, at their worst, furthest from their peak.'),
              '/time-machine/': ('Football Time Machine — club rankings of any week since 1976 | Ordinal XI', 'Pick any week since 1976 and see the world and European club Elo ranking as it stood that week.'),
              '/match/': ('Match Impact — what each result changed | Ordinal XI', 'For every finished match of ten European leagues: Elo, European rank, league table, expected points and title, European and relegation odds before and after.'),
              '/daily/': ('The Daily Ordinal — what changed in football today | Ordinal XI', 'Records, upsets, ranking moves and the matches that decide the most, from live Elo ratings and 20,000-season simulations. Updated several times a day, with an archive of every edition.'),
              '/dynasties/': ('Dynasties — the strongest eras in football | Ordinal XI', 'The strongest 1, 3, 5 and 10-year spells of every club since 1976, era-adjusted, and the weeks each club spent as the world\'s number one.'),
              '/changelog/': ('Model changelog | Ordinal XI', 'Every change to the Ordinal XI Elo model, why it was made and what it did to the ratings.'),
              '/about/': ('About | Ordinal XI Football', 'Ordinal XI measures the strength of every club and national team with one Elo model, from 1950 to today.'),
              '/world/': ('World football database | Ordinal XI Football', 'Leagues, teams and matches from around the world.'),
              '/privacy/': ('Privacy | Ordinal XI Football', 'What Ordinal XI stores and why.'),
              '/terms/': ('Terms | Ordinal XI Football', 'Terms of use for Ordinal XI.')}
    for slug in ['champions-league', 'europa-league', 'conference-league', 'libertadores', 'world-cup', 'euro']:
        nm = {'champions-league': 'Champions League', 'europa-league': 'Europa League', 'conference-league': 'Conference League', 'libertadores': 'Copa Libertadores', 'world-cup': 'FIFA World Cup', 'euro': 'UEFA Euro'}[slug]
        static[f'/cups/{slug}/'] = (f'{nm} — results, coaches and Elo by season | Ordinal XI Football', f'Every {nm} match in the archive with both coaches, standings and club strength by season.')
    for path, (title, desc) in static.items():
        f = WEB / path.strip('/') / 'index.html'
        if not f.exists():
            continue
        f.write_text(set_head(f.read_text(), title, head_tags(title, desc, path, '/cards/home.png')))
        sitemap.append((path, TODAY))

    # ---- sitemap and robots -------------------------------------------------------------------
    seen, urls = set(), []
    for path, mod in sitemap:
        if path in seen:
            continue
        seen.add(path)
        alts = ''.join(f'<xhtml:link rel="alternate" hreflang="{l}" href="{SITE}{path}{"" if l == "en" else "?lang=" + l}"/>' for l in LANGS)
        urls.append(f'<url><loc>{SITE}{path}</loc><lastmod>{mod}</lastmod>{alts}</url>')
    (WEB / 'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' + '\n'.join(urls) + '\n</urlset>\n')
    finalize_static_html()
    # Address-with-a-question-mark views repeat /coaches/<slug>/ and /teams/<slug>/ in thousands of variants;
    # crawlers opening them used up the 100,000 requests a day of the front Worker (28-29 Dec 2026: HTTP 429).
    views = ''.join(f'Disallow: {p}?\n' for p in ('/coaches/', '/team/', '/world/league/', '/world/team/'))
    # Link previews read the shared address itself (the share button of a club page gives a /team/?... one).
    previews = ''.join(f'User-agent: {b}\n' for b in ('Twitterbot', 'facebookexternalhit', 'LinkedInBot', 'WhatsApp', 'TelegramBot', 'Slackbot', 'Discordbot'))
    (WEB / 'robots.txt').write_text(f'{previews}Allow: /\n\nUser-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /social/\n{views}\nSitemap: {SITE}/sitemap.xml\n')
    print(f'pages: {sum(1 for p, _ in sitemap if p.startswith("/teams/"))} clubs, {sum(1 for p, _ in sitemap if p.startswith("/nations/") and p != "/nations/")} nations, {made} coaches, {cmp_pages} comparisons; sitemap {len(urls)} urls')


def compare_page(a, b, lg, elo, peaks, name_of, slugs, team_url, matches, sitemap):
    A, B = show(name_of[a]), show(name_of[b])
    ms = [m for m in matches('clubs', a) if m[10] == b]
    w = sum(m[4] > m[5] for m in ms); d = sum(m[4] == m[5] for m in ms); l = len(ms) - w - d
    gf = sum(m[4] for m in ms); ga = sum(m[5] for m in ms)
    path = f'/compare/{slugs[a]}-vs-{slugs[b]}/'
    ea, eb = elo.get(a), elo.get(b)
    lead = (A if ea >= eb else B) + f' is ahead on Elo by {abs(ea - eb):.1f} points' if ea is not None and eb is not None else ''
    lead_tr = (A if ea >= eb else B) + f' Elo\'da {abs(ea - eb):.1f} puan önde'.replace('.', ',') if ea is not None and eb is not None else ''
    # Turkish on each phrase (data-tr): global.js swaps it in on the Turkish site.
    T = lambda en, tr, tag='span': f'<{tag} data-tr="{esc(tr)}">{esc(en)}</{tag}>'
    desc = f'{A} vs {B}: Elo {ea:.1f} vs {eb:.1f}. Head-to-head since 1976: {len(ms)} matches, {A} {w} wins, {d} draws, {B} {l} wins. All-time highs and recent meetings.'
    title = f'{A} vs {B} — Elo comparison and head-to-head | Ordinal XI Football'

    def card(tid, name, e):
        pk = peaks.get(tid)
        return (f'<div class="snapFact"><small><a href="{team_url(tid)}">{esc(name)}</a></small><strong>{e:.1f}</strong>'
                + (T('All-time high ' + format(pk[3], '.1f') + ' · week of ' + pk[4], 'Tüm zamanların zirvesi ' + format(pk[3], '.1f').replace('.', ',') + ' · ' + pk[4] + ' haftası') if pk else '<span></span>') + '</div>')
    # Strength over time: weekly closes of both clubs since 1976 (web/history), compared week by week.
    def weekly(tid):
        f = WEB / 'history' / 'clubs' / f'{tid}.json'
        return {w: v / 10 for w, v in json.loads(f.read_text())} if f.exists() else {}
    ha, hb = weekly(a), weekly(b)
    common = sorted(set(ha) & set(hb))
    wk = lambda w: (date(1975, 12, 29) + timedelta(weeks=w)).isoformat()
    strength = ''
    if common:
        ahead = sum(ha[w] > hb[w] for w in common)
        ga_w = max(common, key=lambda w: ha[w] - hb[w]); gb_w = max(common, key=lambda w: hb[w] - ha[w])
        strength = (T('Who was stronger?', 'Hangisi daha güçlüydü?', 'h2') + '<div class="snapGrid"><div class="snapFact">' + T(f'Weeks {A} rated higher', f'{A} daha yüksek puanlı hafta', 'small') + f'<strong>{ahead:,}</strong>' + T(f'of {len(common):,} weeks both were rated ({100 * ahead / len(common):.0f}%)', f'ikisinin de puanlı olduğu {len(common):,} haftadan (%{100 * ahead / len(common):.0f})'.replace(',', '.')) + '</div>'
                    + '<div class="snapFact">' + T(f'Biggest gap for {A}', f'{A} lehine en büyük fark', 'small') + f'<strong>{ha[ga_w] - hb[ga_w]:+.1f}</strong>' + T(f'week of {wk(ga_w)}', f'{wk(ga_w)} haftası') + '</div>'
                    + '<div class="snapFact">' + T(f'Biggest gap for {B}', f'{B} lehine en büyük fark', 'small') + f'<strong>{hb[gb_w] - ha[gb_w]:+.1f}</strong>' + T(f'week of {wk(gb_w)}', f'{wk(gb_w)} haftası') + '</div></div>')
    # Today's estimate if they met now: each club at home (standard edge 65) and on neutral ground.
    odds = ''
    if ea is not None and eb is not None:
        rate = json.loads((WEB / 'draw-clubs.json').read_text())
        r = rate[max(rate)]
        def wdl(diff):
            e = 1 / (1 + 10 ** (-diff / 400)); dr = 4 * r * e * (1 - e)
            return [round(100 * (e - dr / 2)), round(100 * dr), round(100 * (1 - e - dr / 2))]
        line = lambda label, p, x, y: f'<tr><td>{label}</td><td>{x} {p[0]}%</td><td>' + T(f'Draw {p[1]}%', f'Beraberlik %{p[1]}') + f'</td><td>{y} {p[2]}%</td></tr>'
        odds = (T('If they met today', 'Bugün karşılaşsalar', 'h2') + '<div class="scrollTable"><table><tbody>'
                + line(T(f'At {A}', f'{A} sahasında'), wdl(ea - eb + 65), esc(A), esc(B)) + line(T(f'At {B}', f'{B} sahasında'), wdl(eb - ea + 65)[::-1], esc(A), esc(B))
                + line(T('Neutral ground', 'Tarafsız saha'), wdl(ea - eb), esc(A), esc(B)) + '</tbody></table></div><p>' + T('From today\'s Elo with the standard home edge of 65; each club\'s own home edge and the live estimate before a real match can differ.', 'Bugünkü Elo ve standart 65 puanlık ev avantajıyla; her kulübün kendi ev avantajı ve gerçek bir maçtan önceki canlı tahmin farklı olabilir.', 'small') + '</p>')
    rows = ''.join(f'<tr><td>{m[0]}</td><td>{esc(competition_name(m[2]))}</td><td>{A if m[3] == "H" else B} – {B if m[3] == "H" else A}</td>'
                   f'<td>{m[4] if m[3] == "H" else m[5]}–{m[5] if m[3] == "H" else m[4]}</td></tr>' for m in reversed(ms[-12:]))
    tpl = (WEB / 'about/index.html').read_text()
    head = head_tags(title, desc, path, '/cards/home.png', ld({'@context': 'https://schema.org', '@type': 'WebPage', 'name': f'{A} vs {B}', 'url': SITE + path,
                     'about': [{'@type': 'SportsTeam', 'name': A, 'url': SITE + team_url(a)}, {'@type': 'SportsTeam', 'name': B, 'url': SITE + team_url(b)}]}))
    page = set_head(tpl, title, head)
    page = page[:page.index('<main')] + f'''<main class="method compare"><section class="intro"><p>{esc(competition_name(lg))} · {T('Elo comparison', 'Elo karşılaştırması')}</p><h1>{esc(A)} vs {esc(B)}</h1><p class="introLine" data-tr="{esc(lead_tr)}.">{esc(lead)}.</p></section>
<div class="snapGrid">{card(a, A, ea)}{card(b, B, eb)}</div>
{T('Head-to-head since 1976', '1976\'dan bu yana aralarındaki maçlar', 'h2')}<div class="snapGrid"><div class="snapFact">{T(A + ' wins', A + ' galibiyeti', 'small')}<strong>{w}</strong></div><div class="snapFact">{T('Draws', 'Beraberlik', 'small')}<strong>{d}</strong></div><div class="snapFact">{T(B + ' wins', B + ' galibiyeti', 'small')}<strong>{l}</strong></div><div class="snapFact">{T('Goals', 'Goller', 'small')}<strong>{gf}–{ga}</strong></div></div>
{strength}{odds}
<p><a href="/?teams={a},{b}&amp;range=all" data-tr="İki Elo çizgisini grafikte karşılaştır →">Compare both Elo lines on the chart →</a> · <a href="/compare/?a={a}&amp;b={b}" data-tr="İstediğin iki yılda karşılaştır →">Compare them in any two years →</a></p>
{T('Latest meetings', 'Son karşılaşmalar', 'h2')}<div class="scrollTable"><table><thead><tr><th data-tr="Tarih">Date</th><th data-tr="Organizasyon">Competition</th><th data-tr="Maç">Match</th><th data-tr="Skor">Score</th></tr></thead><tbody>{rows}</tbody></table></div>
</main><footer></footer><style>.compare h2{{margin-top:1.8rem}}.compare .snapGrid{{margin:1rem 0}}</style><script>document.addEventListener('DOMContentLoaded',()=>languageControl())</script></body></html>'''
    out = WEB / path.strip('/') / 'index.html'
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(page)
    sitemap.append((path, TODAY))


# Every page's HTML before JavaScript runs (what search engines and screen readers get first): the
# brand line with its slogan apart from the name, and one footer with the site's links, contact and
# accounts. web/global.js rebuilds both on load; the static copies only need to be right and complete.
STATIC_FOOTER = ('<footer><p><strong>Ordinal XI</strong> · <em>Football, measured through time.</em></p><nav aria-label="Site">'
    '<a href="/about/" data-tr="Hakkında">About</a> · <a href="/method/" data-tr="Yöntem ve isabet">Method &amp; accuracy</a> · '
    '<a href="/performance/" data-tr="Canlı model performansı">Live model performance</a> · <a href="/changelog/" data-tr="Model değişiklik geçmişi">Model changelog</a> · <a href="/coverage/" data-tr="Veri kapsamı">Data coverage</a> · '
    '<a href="/privacy/" data-tr="Gizlilik">Privacy</a> · <a href="/terms/" data-tr="Koşullar">Terms</a> · '
    '<a href="mailto:contact@ordinalxi.com">contact@ordinalxi.com</a></nav><p>'
    + ' · '.join(f'<a href="{u}" rel="me">{n}</a>' for n, u in zip(['Instagram', 'X', 'TikTok', 'YouTube', 'Facebook', 'Threads'], SOCIAL)) +
    '</p><p><small>Data: <a href="https://github.com/schochastics/football-data">schochastics/football-data (ODC-By)</a> · '
    '<a href="https://github.com/martj42/international_results">International results (CC0)</a> · <a href="/coach-data/SOURCES.txt">Coach data (CC BY-SA 4.0)</a> · API-Football</small></p></footer>')


def element_end(page, start, tag='div'):
    """Index just past the element of this tag that opens at start (nested tags of the same name counted)."""
    depth, i = 0, start
    for m in re.finditer(r'<(/?)' + tag + r'\b[^>]*>', page[start:]):
        depth += -1 if m.group(1) else 1
        if depth == 0:
            return start + m.end()
    return -1


def ranking_first(page):
    """Home-template pages: the ranking (.layout) above the Elo timeline, as atlas.js shows it, so that
    reordering on load moves nothing (layout shift, Dec 2026)."""
    c, l = page.find('<section class="chartcard">'), page.find('<div class="layout">')
    if c < 0 or l < 0 or l < c:
        return page
    end = element_end(page, l)
    if end < 0:
        return page
    block = page[l:end]
    page = page[:l] + page[end:]
    return page[:c] + block + page[c:]


def finalize_static_html():
    brand_old = '<span class="brandText">ORDINAL XI<small>Football ratings &amp; history</small></span>'
    brand_new = '<span class="brandText"><span class="brandName">Ordinal XI</span> <small>Football, measured through time.</small></span>'
    changed = 0
    for f in WEB.rglob('*.html'):
        page = f.read_text()
        new = page.replace(brand_old, brand_new)
        new = re.sub(r'<footer\b[^>]*>.*?</footer>', lambda m: STATIC_FOOTER, new, count=1, flags=re.S)
        new = ranking_first(new)
        # The shared header and footer styles load with the page, not after global.js: injected late, the
        # unstyled menu pushed the whole page off the first screen and back (layout shift, Dec 2026).
        if '</head>' in new and 'href="/chrome.css"' not in new and f.parent != WEB / 'social':
            new = new.replace('</head>', '<link rel="stylesheet" href="/chrome.css"></head>', 1)
        # The two fonts above the fold, fetched at once instead of after ordinal.css and fonts.css.
        if '</head>' in new and 'ordinal-5.woff2' not in new and 'href="/ordinal.css"' in new:
            new = new.replace('</head>', '<link rel="preload" as="font" type="font/woff2" href="/fonts/ordinal-5.woff2" crossorigin>'
                              '<link rel="preload" as="font" type="font/woff2" href="/fonts/ordinal-1.woff2" crossorigin></head>', 1)
        if new != page:
            f.write_text(new); changed += 1
    print(f'static brand line and footer: {changed} pages')


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else None)
