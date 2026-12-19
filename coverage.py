"""Publish league and coach coverage from the rebuilt archive."""
import csv
import html
import json
from collections import defaultdict
from datetime import date
from hashlib import sha1
from pathlib import Path
from shutil import copyfile

dist = Path(__file__).parent / 'web'
folder = dist / 'coverage'
folder.mkdir(exist_ok=True)
read = lambda p: json.loads(p.read_text())
known = set(read(dist / 'coach-data/index.json')['teams'])
groups = defaultdict(lambda: [0, 0])
missing = []
overall = defaultdict(lambda: [0, 0])
league_years = read(dist / 'meta.json')['leagueYears']
league_dates = defaultdict(list)
england_fixtures = set()
priority = ('UEFA CL', 'UEFA EL', 'UEFA CONF L', 'england', 'spain', 'germany', 'italy', 'france', 'turkey')
priority_years = defaultdict(lambda: defaultdict(lambda: [0, 0, 0]))
priority_missing = defaultdict(list)
gap_header = ['date', 'mode', 'competition', 'team', 'opponent', 'venue', 'team_id']
for mode in ('clubs', 'nations'):
    for key, name, _ in read(dist / 'history' / mode / 'teams.json'):
        assigned = read(dist / 'coach-data/teams' / f'{key}.json') if key in known else {}
        for i, match in enumerate(read(dist / 'matches' / mode / f'{key}.json')):
            has_coach = str(i) in assigned
            overall[mode][0] += 1
            overall[mode][1] += has_coach
            day, opponent, competition, venue, *_ = match
            if mode == 'clubs' and competition in league_years and venue == 'H':
                league_dates[competition].append(day)
                if competition == 'england':
                    england_fixtures.add((day, key, match[10]))
            if mode == 'clubs' and competition in priority and day >= '1976-01-01':
                stats = priority_years[day[:4]][competition]
                stats[0] += venue == 'H'
                stats[1] += 1
                stats[2] += has_coach
                if not has_coach:
                    priority_missing[day[:4]].append((day, mode, competition, name, opponent, venue, key))
            if not day.startswith('2026'):
                continue
            total = groups[mode, competition]
            total[0] += 1
            total[1] += has_coach
            if not has_coach:
                missing.append((day, mode, competition, name, opponent, venue, key))
with (folder / 'missing-coaches-2026.csv').open('w', encoding='utf-8-sig', newline='') as file:
    writer = csv.writer(file, lineterminator=chr(10))
    writer.writerow(gap_header)
    writer.writerows(sorted(missing, reverse=True))
for year in priority_years:
    rows = priority_missing[year]
    with (folder / f'priority-missing-coaches-{year}.csv').open('w', encoding='utf-8-sig', newline='') as file:
        writer = csv.writer(file, lineterminator=chr(10))
        writer.writerow(gap_header)
        writer.writerows(sorted(rows, reverse=True))
labels = dict(zip(
    ('turkey','turkey-2','england','england-2','UEFA CL','UEFA EL','UEFA CONF L','clubs','nations'),
    ('Süper Lig','Türkiye 1. Lig','Premier League','EFL Championship','Şampiyonlar Ligi','Avrupa Ligi','Konferans Ligi','Kulüpler','Millî takımlar'),
))
labels.update({
    'france':'Ligue 1', 'spain':'La Liga', 'germany':'Bundesliga',
    'italy':'Serie A', 'Copa Lib':'Copa Libertadores', 'england-3':'League One', 'england-4':'League Two',
    'netherlands':'Eredivisie', 'portugal':'Primeira Liga', 'belgium':'Belçika Pro League',
    'united-states':'MLS', 'australia':'A-League Men', 'saudi-arabia':'Suudi Pro League', 'mexico':'Liga MX',
})
source_root = Path(__file__).parent
for name in ('priority-source-audits.csv', 'priority-unresolved-matches.csv',
             'historical-league-audit.csv', 'historical-league-review.csv', 'exceptional-results.csv',
             'champions-league-audit.csv', 'champions-league-review.csv'):
    copyfile(source_root / name, folder / name)

five_year_audit = ''
audit_path = source_root / 'five-year-match-audit.csv'
if audit_path.exists():
    copyfile(audit_path, folder / audit_path.name)
    with audit_path.open() as file:
        audit_rows = list(csv.DictReader(file))
    counts = defaultdict(lambda: [0, 0, 0])
    for row in audit_rows:
        for i, field in enumerate(('completed', 'verified', 'missing')):
            counts[row['competition']][i] += int(row[field])
    five_year_rows = ''.join(
        f'<tr><th scope="row">{html.escape(labels[competition])}</th>'
        f'<td>{total}</td><td>{verified}</td><td>{missing}</td></tr>'
        for competition in ('UEFA CL', 'UEFA EL', 'UEFA CONF L', 'england')
        for total, verified, missing in [counts[competition]]
    )
    five_year_audit = f'''<section class="board lower"><h2>Son beş yılın maç denetimi</h2>
<p>6 Aralık 2021 ile 6 Aralık 2026 arasında doğrulanan tamamlanmış maçlar. UEFA elemeleri dahildir. Oynanmadan hükmen sonuçlanan maçlar ayrı sınıflandırılır.</p>
<div class="scrollTable"><table><thead><tr><th>Organizasyon</th><th>Kaynakta</th><th>Arşivde</th><th>Eksik</th></tr></thead><tbody>{five_year_rows}</tbody></table></div>
<p><a href="five-year-match-audit.csv" download>Sezon ve kaynak ayrıntıları (CSV)</a></p></section>'''
with (source_root / 'priority-source-audits.csv').open() as file:
    source_audits = list(csv.DictReader(file))
checked = defaultdict(list)
for audit in source_audits:
    checked[audit['competition']].append(audit)

def priority_table(year, values):
    rows = []
    for comp in priority:
        matches, total, assigned = values.get(comp, (0, 0, 0))
        display = html.escape(labels[comp])
        periods = [a for a in checked[comp] if a['from'][:4] <= year <= a['through'][:4]]
        last = max(periods, key=lambda a: a['through'], default=None)
        audit = 'Kaynak bekliyor'
        if last:
            link = html.escape(last['source'], quote=True)
            audit = f'<a href="{link}">{last["season"]}</a> · {last["matched_results"]}/{last["source_results"]}'
        cup_paths = {'UEFA CL':'champions-league','UEFA EL':'europa-league','UEFA CONF L':'conference-league'}
        path = f'/cups/{cup_paths[comp]}/' if comp in cup_paths else f'/leagues/{comp}/'
        rows.append(f'<tr><th scope="row"><a href="{path}?year={year}&amp;lang=tr">{display}</a></th>'
                    f'<td>{matches}</td><td>{assigned}/{total}</td><td>{total-assigned}</td><td>{audit}</td></tr>')
    link = (f'<p><a href="priority-missing-coaches-{year}.csv" download>Eksik hoca kayıtları (CSV)</a></p>'
            if priority_missing[year] else '')
    state = ' open' if year == max(priority_years) else ''
    return (f'<details{state}><summary>{year}</summary>{link}<div class="scrollTable"><table>'
            '<thead><tr><th>Organizasyon</th><th>Elo arşivindeki maç</th><th>Hoca biliniyor</th>'
            '<th>Hoca eksik</th><th>Son sezon karşılaştırması</th></tr></thead>'
            f'<tbody>{"".join(rows)}</tbody></table></div></details>')

priority_tables = ''.join(priority_table(year, priority_years[year]) for year in sorted(priority_years, reverse=True))
with (Path(__file__).parent / 'league-audits-2026.csv').open() as file:
    audits = {r['competition']:r for r in csv.DictReader(file)}

def date_gaps(days):
    current = sorted(set(d for d in days if d >= '2025-01-01'))
    return [(a,b) for a,b in zip(current,current[1:])
            if (date.fromisoformat(b)-date.fromisoformat(a)).days >= 70]

def league_row(code):
    days = sorted(league_dates[code])
    recent = sum(d.startswith('2026') for d in days)
    autumn = sum(d >= '2026-07-01' for d in days)
    latest = days[-1] if days else '—'
    label = html.escape(labels.get(code, code.replace('-', ' ').title()))
    audit = audits.get(code)
    comparison = 'Kaynak karşılaştırması bekliyor'
    if audit:
        n, matched = int(audit['source_results']), int(audit['matched_results'])
        source = html.escape(audit['source'], quote=True)
        start, end = audit['from'], audit['through']
        comparison = f'<a href="{source}">{start} → {end}</a> · {matched}/{n} sonuç'
        if matched < n:
            comparison += f' · {n-matched} eşleşmedi'
    elif not recent:
        comparison = '2026’da kayıt yok'
    elif not autumn:
        comparison = 'Temmuz 2026’dan sonra kayıt yok'
    notes = ''.join(f'<br>{a} → {b}' for a,b in date_gaps(days))
    if notes:
        comparison += '<br><small>Arşivde uzun aralar (sezon arası olabilir)' + notes + '</small>'
    return (f'<tr id="league-{code}"><th scope="row"><a href="/leagues/{code}/?lang=tr">{label}</a></th>'
            f'<td>{latest}</td><td>{recent}</td><td>{autumn}</td><td>{comparison}</td></tr>')

league_rows = ''.join(league_row(c) for c in sorted(league_years, key=lambda c:(c in audits, max(league_dates[c],default=''), c)))
def cells(name, total, assigned):
    return f'<tr><th scope="row">{html.escape(labels.get(name, name))}</th><td>{total}</td><td>{assigned}</td><td>{total-assigned}</td><td>%{100*assigned/total:.1f}</td></tr>'

cup_rows = []
for slug, label in [('champions-league','Şampiyonlar Ligi'),('europa-league','Avrupa Ligi'),
                    ('conference-league','Konferans Ligi'),('libertadores','Copa Libertadores')]:
    games = [r for r in read(dist / 'cups' / slug / 'results.json') if r[0].startswith('2026')]
    coaches = read(dist / 'coach-data' / 'cups' / f'{slug}.json')
    assigned = sum(f'{day}|{team}|{opponent}' in coaches
                   for day,h,a,*_ in games for team,opponent in ((h,a),(a,h)))
    cup_rows.append(f'<tr><th scope="row"><a href="/cups/{slug}/?year=2026&amp;lang=tr">{label}</a></th>'
                    f'<td>{len(games)}</td><td>{games[-1][0]}</td><td>{assigned}/{2*len(games)}</td><td>{2*len(games)-assigned}</td></tr>')
# Track results verified for the next Elo build separately from published match histories.
def club_key(identity):
    return sha1(identity.encode()).hexdigest()[:16]

with (source_root / 'league-results-2026.csv').open() as file:
    pending_england = [r for r in csv.DictReader(file) if r['competition'] == 'england'
                       and (r['date'],club_key(r['home_ident']),club_key(r['away_ident'])) not in england_fixtures]
with (folder / 'premier-league-pending-elo.csv').open('w', encoding='utf-8-sig', newline='') as file:
    fields = ['date','home','away','gh','ga','source']
    writer = csv.DictWriter(file, fields, extrasaction='ignore')
    writer.writeheader()
    writer.writerows(pending_england)

cup_gap_links = []
for slug, label in [('europa-league','Avrupa Ligi'),('conference-league','Konferans Ligi')]:
    coaches = read(dist / 'coach-data/cups' / f'{slug}.json')
    games = read(dist / 'cups' / slug / 'results.json')
    gaps = []
    for day, home, away, _, _, status, *_ in games:
        if status == 'A':
            continue
        year = int(day[:4]) - (day[5:7] < '07')
        for team, opponent in ((home, away), (away, home)):
            if f'{day}|{team}|{opponent}' not in coaches:
                gaps.append((f'{year}/{str(year+1)[-2:]}',day,team,opponent))
    filename = f'{slug}-missing-coaches.csv'
    with (folder / filename).open('w', encoding='utf-8-sig', newline='') as file:
        writer = csv.writer(file, lineterminator=chr(10))
        writer.writerow(['season','date','team','opponent'])
        writer.writerows(sorted(gaps, reverse=True))
    cup_gap_links.append(f'<li><a href="{filename}" download>{label} · eksik hoca kayıtları</a></li>')
with (source_root / 'champions-league-audit.csv').open() as file:
    ucl_audits = list(csv.DictReader(file))
# Include pre-1976 and shootout games, which are absent from Elo-only gap exports.
ucl_coaches = read(dist / 'coach-data/cups/champions-league.json')
with (source_root / 'champions-league-review.csv').open() as file:
    awarded = {(r['atlas_date'], r['home'], r['away']) for r in csv.DictReader(file)
               if r['issue'] == 'verified_awarded_fixture'}
ucl_missing = []
for day, home, away, *_ in read(dist / 'cups/champions-league/results.json'):
    if (day, home, away) in awarded:
        continue
    for team, opponent in ((home, away), (away, home)):
        if f'{day}|{team}|{opponent}' not in ucl_coaches:
            season = next((a['season'] for a in ucl_audits if a['from'] <= day <= a['through']), '')
            ucl_missing.append((season, day, team, opponent))
with (folder / 'champions-league-missing-coaches.csv').open('w', encoding='utf-8-sig', newline='') as file:
    writer = csv.writer(file, lineterminator=chr(10))
    writer.writerow(['season', 'date', 'team', 'opponent'])
    writer.writerows(sorted(ucl_missing, key=lambda row: row[1:], reverse=True))
ucl_season_rows = []
for audit in ucl_audits:
    link = html.escape(audit['source'], quote=True)
    cells_for_season = (
        audit['through'], audit['qualifying'], audit['uefa_results'], audit['paired'],
        int(audit['known_coaches']), int(audit['coach_slots']) - int(audit['known_coaches']),
    )
    ucl_season_rows.append(
        f'<tr><th scope="row"><a href="{link}">{audit["season"]}</a></th>'
        + ''.join(f'<td>{value}</td>' for value in cells_for_season)
        + '</tr>'
    )
TR_EN = [
 ('Veri kapsamı ve eksikler', 'Data coverage and gaps'),
 ('Şampiyonlar Ligi · sezon denetimi', 'Champions League · season audit'),
 ('UEFA’nın 1955/56’dan itibaren yayımladığı sonuçlar eleme turları dahil karşılaştırıldı. Hoca sayıları oynanan maçların iki takım tarafını kapsar. Kaynak farkları ve hükmen kararlar ikinci dosyada yer alır.', 'Results published by UEFA since 1955/56, qualifying rounds included, compared with the archive. Coach counts cover both sides of every match played. Source differences and awarded results are in the second file.'),
 ('Sezon sonuçları ve hoca kapsamı (CSV)', 'Season results and coach coverage (CSV)'),
 ('Fikstür ve kaynak farkları (CSV)', 'Fixture and source differences (CSV)'),
 ('Tüm dönemlerin eksik maç-hoca bağlantıları (CSV)', 'Missing match–coach links, all seasons (CSV)'),
 ('eksik takım tarafı. Penaltılı maçlar dahildir; hükmen kararla sonuçlanan kayıtlar ayrı tutulur.', 'team sides without a coach. Matches decided on penalties are included; awarded results are kept apart.'),
 ('72 sezonun kapsamı', 'Coverage of 72 seasons'),
 ('Son UEFA maçı', 'Last UEFA match'), ('Eleme maçları', 'Qualifying matches'), ('UEFA sonucu', 'UEFA results'), ('Eşleşen maç', 'Matched'),
 ('Öncelikli ligler ve Şampiyonlar Ligi · yıllara göre', 'Priority leagues and the Champions League · by year'),
 ('Hoca sayıları takvim yılına, kaynak karşılaştırmaları belirtilen sezonun yayımlanmış maçlarına aittir. Takımların maç günü hocaları ayrı ayrı sayılır.', 'Coach counts are per calendar year; source comparisons cover the published matches of the season shown. Each side’s match-day coach is counted separately.'),
 ('Sezon karşılaştırmaları (CSV)', 'Season comparisons (CSV)'), ('İnceleme bekleyen maçlar (CSV)', 'Matches awaiting review (CSV)'),
 ('Geçmiş lig sezonlarının kaynak karşılaştırması (CSV)', 'Source comparison of past league seasons (CSV)'), ('Tarih, skor ve fikstür farkları (CSV)', 'Date, score and fixture differences (CSV)'),
 ('Kaynak karşılaştırmasındaki farklar ayrıca doğrulanır. Oynanmayan veya tamamlanmadan hükmen sonuçlanan kayıtlar Elo ve hoca açığı sayılarına girmez.', 'Differences found by the source comparison are checked separately. Matches not played, or awarded before completion, do not count as Elo or coach gaps.'),
 ('Hükmen sonuçlar ve ertelenen fikstürler (CSV)', 'Awarded results and postponed fixtures (CSV)'),
 ('Lig maçlarının kapsamı', 'League match coverage'),
 ('2026 sütunu takvim yılına ait maçları, temmuz sonrası sütunu ise 1 Temmuz’dan itibaren kaydedilen maçları gösterir. Kaynak karşılaştırması belirtilen tarih aralığı için geçerlidir. Gelecekte oynanacak maçlar eksik sayılmaz.', 'The 2026 column counts matches in the calendar year; the after-July column counts matches recorded from 1 July. A source comparison covers the dates shown. Matches still to be played are not counted as missing.'),
 ('Kaynak ve veri araları', 'Source and gaps'), ('Temmuz 2026 sonrası', 'Since July 2026'), ('2026 maçları', '2026 matches'),
 ('Kupa maçlarının kapsamı', 'Cup match coverage'),
 ('Hoca sütunları, o kupanın maç arşivindeki ev sahibi ve deplasman kayıtlarını ayrı ayrı sayar.', 'The coach columns count home and away sides of that cup’s matches separately.'),
 ('Öncelikli işler', 'Next priorities'),
 ('2026’dan geriye doğru Şampiyonlar Ligi, Premier League, La Liga, Bundesliga, Serie A, Ligue 1 ve Süper Lig’i önceliklendir. Maç sonuçlarını sezon listeleriyle, hocaları maç günü kayıtlarıyla karşılaştır.', 'Working back from 2026: Champions League, Premier League, LaLiga, Bundesliga, Serie A, Ligue 1 and Süper Lig first. Results are checked against season lists and coaches against match-day records.'),
 ('Türkiye 1. Lig’de 2021/22–2023/24 arasındaki eksik haftaları, daha eski sezonları ve play-off maçlarını tamamla. Belçika 2025/26 play-off kapsamını doğrula.', 'Complete the missing weeks of the Turkish 1. Lig in 2021/22–2023/24, older seasons and play-offs. Verify the Belgian 2025/26 play-offs.'),
 ('Üst ligler ve millî maçlar için kaynak bazında eksik tarihleri denetle. Tam sezon fikstürlerini arşivle karşılaştır.', 'Audit missing dates source by source for top leagues and national-team matches. Compare full-season fixtures with the archive.'),
 ('Fikstürleri ve biten maçları düzenli alan bir kaynak bağla. Maç öncesi olasılıkları sakla ve haftalık Elo güncellemelerini otomatikleştir.', 'Connect a source that delivers fixtures and finals regularly. Store pre-match probabilities and automate Elo updates.'),
 ('Yayımlanacak veri ve görsellerin ticari kullanım koşullarını kaynak bazında doğrula.', 'Check the commercial terms of every source for published data and images.'),
 ('Teknik direktör kapsamı · tüm arşiv', 'Coach coverage · whole archive'),
 ('Her satır, maçın bir takım tarafını sayar. Bir maçta ev ve deplasman hocaları ayrı kayıtlardır.', 'Each row counts one side of a match; home and away coaches are separate records.'),
 ('Son beş yılın maç denetimi', 'Match audit of the last five years'),
 ('6 Aralık 2021 ile 6 Aralık 2026 arasında doğrulanan tamamlanmış maçlar. UEFA elemeleri dahildir. Oynanmadan hükmen sonuçlanan maçlar ayrı sınıflandırılır.', 'Completed matches verified between 6 December 2021 and 6 December 2026, UEFA qualifiers included. Matches awarded without being played are classified separately.'),
 ('Sezon ve kaynak ayrıntıları (CSV)', 'Season and source details (CSV)'),
 ('Öncelikli veri eksikleri', 'Priority data gaps'),
 ('Premier League’de Elo arşivine aktarılmayı bekleyen', 'Premier League results waiting for the Elo archive:'),
 ('Doğrulanan maçları indir (CSV)', 'Download the verified matches (CSV)'),
 ('2026’da organizasyon bazında eksikler', 'Gaps in 2026 by competition'),
 ('2026’da hocası eksik takım kayıtlarını indir (CSV)', 'Download 2026 team records without a coach (CSV)'),
 ('Tablo Elo arşivindeki takım kayıtlarını ölçer. Kupa sayfalarında yer alan diğer takımlar ve penaltılı maçlar ayrıca denetlenebilir.', 'The table measures team records in the Elo archive. Other teams on the cup pages and matches decided on penalties can be checked separately.'),
 ('Eksik hoca kayıtları (CSV)', 'Missing coach records (CSV)'), ('· eksik hoca kayıtları', '· missing coach records'),
 ('Son sezon karşılaştırması', 'Latest season comparison'), ('Elo arşivindeki maç', 'Matches in the Elo archive'),
 ('Kaynak karşılaştırması bekliyor', 'Source comparison pending'), ('Kaynak bekliyor', 'Source pending'),
 ('Temmuz 2026’dan sonra kayıt yok', 'No records after July 2026'), ('2026’da kayıt yok', 'No records in 2026'),
 ('Arşivde uzun aralar (sezon arası olabilir)', 'Long gaps in the archive (may be the season break)'),
 ('eşleşmedi', 'unmatched'), ('Takım kaydı', 'Team records'), ('Hoca biliniyor', 'Coach known'), ('Hoca eksik', 'Coach missing'),
 ('Organizasyon', 'Competition'), ('Kaynakta', 'In source'), ('Arşivde', 'In archive'), ('Kapsama', 'Coverage'), ('Kapsam', 'Scope'),
 ('Belçika Pro League', 'Belgian Pro League'), ('Suudi Pro League', 'Saudi Pro League'),
 ('Şampiyonlar Ligi', 'Champions League'), ('Avrupa Ligi', 'Europa League'), ('Konferans Ligi', 'Conference League'),
 ('Türkiye 1. Lig', 'Turkish 1. Lig'), ('Kulüpler', 'Clubs'), ('Millî takımlar', 'National teams'),
 ('Son maç', 'Last match'), ('Sezon', 'Season'), ('Kupa', 'Cup'), ('Lig', 'League'), ('Eksik', 'Missing'), (' sonuç var.', ' results.'), (' sonuç', ' results'),
]


def bilingual(page):
    """English page, Turkish kept on each phrase (data-tr) for the Turkish site (global.js swaps)."""
    head, body = page.split('<body>', 1)
    tokens = []
    for tr, en in sorted(TR_EN, key=lambda p: -len(p[0])):
        if tr in body:
            body = body.replace('>' + tr + '<', '>\x00%d\x00<' % len(tokens)) if False else body
            parts = body.split(tr)
            # Only text, never inside a tag's attributes: a match is in text when the last '<' before it is closed.
            out = parts[0]
            for chunk in parts[1:]:
                if out.rfind('<') > out.rfind('>'):
                    out += tr + chunk
                else:
                    out += '\x00%d\x00' % len(tokens) + chunk
            if out != body:
                tokens.append((tr, en))
            body = out
    for i, (tr, en) in enumerate(tokens):
        body = body.replace('\x00%d\x00' % i, '<span data-tr="' + html.escape(tr, quote=True) + '">' + html.escape(en) + '</span>')
    head = head.replace('<html lang="tr">', '<html lang="en">').replace('<title>Veri kapsamı · Ordinal XI</title>', '<title>Data coverage · Ordinal XI</title>')
    return head + '<body>' + body.replace('&amp;lang=tr', '').replace('?lang=tr"', '"')

year_rows = ''.join(cells(c, *stats) for (_, c), stats in sorted(groups.items(), key=lambda entry: entry[1][0]-entry[1][1], reverse=True))
all_rows = ''.join(cells(mode, *stats) for mode, stats in overall.items())
head = '<thead><tr><th>Kapsam</th><th>Takım kaydı</th><th>Hoca biliniyor</th><th>Hoca eksik</th><th>Kapsama</th></tr></thead>'
(folder / 'index.html').write_text(bilingual(f"""<!doctype html>
<html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Veri kapsamı · Ordinal XI</title><link rel="stylesheet" href="/atlas.css"><link rel="stylesheet" href="/ordinal.css"><link rel="icon" type="image/png" href="/brand/ordinal-xi.png"><meta name="theme-color" content="#173b32"><meta name="application-name" content="Ordinal XI"></head>
<body><header><div class="top"><a class="brand" href="/?lang=tr"><img src="/brand/ordinal-xi.png" alt="" width="52" height="52"><span class="brandText">ORDINAL XI<small>Football ratings &amp; history</small></span></a></div></header>
<main><div class="intro"><h1>Veri kapsamı ve eksikler</h1></div>
<section class="board lower" id="champions-league"><h2>Şampiyonlar Ligi · sezon denetimi</h2>
<p>UEFA’nın 1955/56’dan itibaren yayımladığı sonuçlar eleme turları dahil karşılaştırıldı. Hoca sayıları oynanan maçların iki takım tarafını kapsar. Kaynak farkları ve hükmen kararlar ikinci dosyada yer alır.</p>
<p><a href="champions-league-audit.csv" download>Sezon sonuçları ve hoca kapsamı (CSV)</a> · <a href="champions-league-review.csv" download>Fikstür ve kaynak farkları (CSV)</a></p>
<p><a href="champions-league-missing-coaches.csv" download>Tüm dönemlerin eksik maç-hoca bağlantıları (CSV)</a> · {len(ucl_missing):,} eksik takım tarafı. Penaltılı maçlar dahildir; hükmen kararla sonuçlanan kayıtlar ayrı tutulur.</p>
<details><summary>72 sezonun kapsamı</summary><div class="scrollTable"><table>
<thead><tr><th>Sezon</th><th>Son UEFA maçı</th><th>Eleme maçları</th><th>UEFA sonucu</th><th>Eşleşen maç</th><th>Hoca biliniyor</th><th>Hoca eksik</th></tr></thead>
<tbody>{''.join(ucl_season_rows)}</tbody></table></div></details>
</section>
<section class="board lower"><h2>Öncelikli ligler ve Şampiyonlar Ligi · yıllara göre</h2>
<p>Hoca sayıları takvim yılına, kaynak karşılaştırmaları belirtilen sezonun yayımlanmış maçlarına aittir. Takımların maç günü hocaları ayrı ayrı sayılır.</p>
<p><a href="priority-source-audits.csv" download>Sezon karşılaştırmaları (CSV)</a> · <a href="priority-unresolved-matches.csv" download>İnceleme bekleyen maçlar (CSV)</a></p>
<p><a href="historical-league-audit.csv" download>Geçmiş lig sezonlarının kaynak karşılaştırması (CSV)</a> · <a href="historical-league-review.csv" download>Tarih, skor ve fikstür farkları (CSV)</a></p>
<p>Kaynak karşılaştırmasındaki farklar ayrıca doğrulanır. Oynanmayan veya tamamlanmadan hükmen sonuçlanan kayıtlar Elo ve hoca açığı sayılarına girmez. <a href="exceptional-results.csv" download>Hükmen sonuçlar ve ertelenen fikstürler (CSV)</a></p>
{priority_tables}
</section>
<section class="board lower"><h2>Lig maçlarının kapsamı</h2>
<p>2026 sütunu takvim yılına ait maçları, temmuz sonrası sütunu ise 1 Temmuz’dan itibaren kaydedilen maçları gösterir. Kaynak karşılaştırması belirtilen tarih aralığı için geçerlidir. Gelecekte oynanacak maçlar eksik sayılmaz.</p>
<div class="scrollTable"><table><thead><tr><th>Lig</th><th>Son maç</th><th>2026 maçları</th><th>Temmuz 2026 sonrası</th><th>Kaynak ve veri araları</th></tr></thead><tbody>{league_rows}</tbody></table></div>
</section>
<section class="board lower"><h2>Kupa maçlarının kapsamı</h2>
<p>Hoca sütunları, o kupanın maç arşivindeki ev sahibi ve deplasman kayıtlarını ayrı ayrı sayar.</p>
<div class="scrollTable"><table><thead><tr><th>Kupa</th><th>2026 maçları</th><th>Son maç</th><th>Hoca biliniyor</th><th>Hoca eksik</th></tr></thead><tbody>{''.join(cup_rows)}</tbody></table></div>
</section>
<section class="board lower"><h2>Öncelikli işler</h2><ol>
<li>2026’dan geriye doğru Şampiyonlar Ligi, Premier League, La Liga, Bundesliga, Serie A, Ligue 1 ve Süper Lig’i önceliklendir. Maç sonuçlarını sezon listeleriyle, hocaları maç günü kayıtlarıyla karşılaştır.</li>
<li>Türkiye 1. Lig’de 2021/22–2023/24 arasındaki eksik haftaları, daha eski sezonları ve play-off maçlarını tamamla. Belçika 2025/26 play-off kapsamını doğrula.</li>
<li>Üst ligler ve millî maçlar için kaynak bazında eksik tarihleri denetle. Tam sezon fikstürlerini arşivle karşılaştır.</li>
<li>Fikstürleri ve biten maçları düzenli alan bir kaynak bağla. Maç öncesi olasılıkları sakla ve haftalık Elo güncellemelerini otomatikleştir.</li>
<li>Yayımlanacak veri ve görsellerin ticari kullanım koşullarını kaynak bazında doğrula.</li>
</ol></section>
<section class="board lower"><h2>Teknik direktör kapsamı · tüm arşiv</h2><p>Her satır, maçın bir takım tarafını sayar. Bir maçta ev ve deplasman hocaları ayrı kayıtlardır.</p>
<div class="scrollTable"><table>{head}<tbody>{all_rows}</tbody></table></div></section>
{five_year_audit}
<section class="board lower"><h2>Öncelikli veri eksikleri</h2>
<p>Premier League’de Elo arşivine aktarılmayı bekleyen {len(pending_england)} sonuç var. <a href="premier-league-pending-elo.csv" download>Doğrulanan maçları indir (CSV)</a>.</p>
<ul>{''.join(cup_gap_links)}</ul></section>
<section class="board lower"><h2>2026’da organizasyon bazında eksikler</h2>
<p><a href="/coverage/missing-coaches-2026.csv" download>2026’da hocası eksik takım kayıtlarını indir (CSV)</a></p>
<p>Tablo Elo arşivindeki takım kayıtlarını ölçer. Kupa sayfalarında yer alan diğer takımlar ve penaltılı maçlar ayrıca denetlenebilir.</p>
<div class="scrollTable"><table>{head}<tbody>{year_rows}</tbody></table></div></section></main></body></html>"""), encoding='utf-8')
print({mode: stats for mode, stats in overall.items()}, len(missing))
