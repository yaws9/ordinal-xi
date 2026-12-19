"""Coach nationality for the coach filters, from Wikidata (CC0).

For every coach with an English Wikipedia page (people/<slug>.json "wiki"): the page's Wikidata item,
then "country for sport" (P1532) if stated, else the first country of citizenship (P27). Former
states stay as they are (a Yugoslav coach of the 1980s is Yugoslav). Coaches without a page have no
nationality and appear only under "All".
Writes web/coach-data/nationality.json: {"countries": {QID: [ISO alpha-2 or "", English, Turkish]},
"coaches": {slug: QID}}. Run by .github/workflows/coach-nationality.yml (needs the internet).
"""
import json, time, urllib.parse, urllib.request
from pathlib import Path

WEB = Path(__file__).resolve().parents[1] / 'web'
UA = {'user-agent': 'OrdinalXI/1.0 (https://ordinalxi.com; ordinalxi.football@gmail.com)'}

def api(url, params):
    q = urllib.parse.urlencode({**params, 'format': 'json', 'formatversion': 2})
    for attempt in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(f'{url}?{q}', headers=UA), timeout=60) as r:
                return json.loads(r.read())
        except Exception:
            time.sleep(5 * (attempt + 1))
    raise RuntimeError(url)

def chunks(xs, n=50):
    for i in range(0, len(xs), n): yield xs[i:i + n]

def main():
    wiki = {}
    for f in (WEB / 'coach-data' / 'people').glob('*.json'):
        w = json.loads(f.read_text()).get('wiki')
        if w: wiki[f.stem] = w
    title_to_qid = {}
    for batch in chunks(sorted(set(wiki.values()))):
        d = api('https://en.wikipedia.org/w/api.php', {'action': 'query', 'prop': 'pageprops', 'ppprop': 'wikibase_item', 'redirects': 1, 'titles': '|'.join(batch)})
        q = d.get('query', {}); norm = {x['from']: x['to'] for x in q.get('normalized', []) + q.get('redirects', [])}
        found = {p['title']: p.get('pageprops', {}).get('wikibase_item') for p in q.get('pages', [])}
        for t in batch:
            u = norm.get(t, t); u = norm.get(u, u)
            if found.get(u): title_to_qid[t] = found[u]
    def claims(entity, prop):
        cs = sorted(entity.get('claims', {}).get(prop, []), key=lambda c: c.get('rank') != 'preferred')
        return [c['mainsnak']['datavalue']['value']['id'] for c in cs if c.get('rank') != 'deprecated'
                and isinstance(c.get('mainsnak', {}).get('datavalue', {}).get('value'), dict) and c['mainsnak']['datavalue']['value'].get('id')]
    person_country = {}
    for batch in chunks(sorted(set(title_to_qid.values()))):
        d = api('https://www.wikidata.org/w/api.php', {'action': 'wbgetentities', 'ids': '|'.join(batch), 'props': 'claims'})
        for qid, e in d.get('entities', {}).items():
            c = claims(e, 'P1532') or claims(e, 'P27')
            if c: person_country[qid] = c
    countries = {}
    dissolved = set()
    for batch in chunks(sorted({q for v in person_country.values() for q in v})):
        d = api('https://www.wikidata.org/w/api.php', {'action': 'wbgetentities', 'ids': '|'.join(batch), 'props': 'labels|claims', 'languages': 'en|tr'})
        for qid, e in d.get('entities', {}).items():
            iso = e.get('claims', {}).get('P297', [{}])[0].get('mainsnak', {}).get('datavalue', {}).get('value', '')
            lab = e.get('labels', {})
            if e.get('claims', {}).get('P576'): dissolved.add(qid)
            countries[qid] = [iso, lab.get('en', {}).get('value', qid), lab.get('tr', {}).get('value') or lab.get('en', {}).get('value', qid)]
    # A citizenship of a state that still exists wins over a dissolved one (Ukraine over the USSR);
    # coaches whose only citizenship is a former state keep it.
    person_country = {k: next((q for q in v if q not in dissolved), v[0]) for k, v in person_country.items()}
    # Same country under two items (Kingdom of the Netherlands / Netherlands, Kingdom of Denmark ...).
    SAME = {'Q29999': 'Q55', 'Q756617': 'Q35', 'Q174193': 'Q145'}
    person_country = {k: SAME.get(v, v) for k, v in person_country.items()}
    for q in sorted(set(person_country.values()) - set(countries)):
        d = api('https://www.wikidata.org/w/api.php', {'action': 'wbgetentities', 'ids': q, 'props': 'labels|claims', 'languages': 'en|tr'})
        for e in d.get('entities', {}).values():
            iso = e.get('claims', {}).get('P297', [{}])[0].get('mainsnak', {}).get('datavalue', {}).get('value', '')
            lab = e.get('labels', {})
            countries[q] = [iso, lab.get('en', {}).get('value', q), lab.get('tr', {}).get('value') or lab.get('en', {}).get('value', q)]
    coaches = {slug: person_country[title_to_qid[w]] for slug, w in wiki.items() if title_to_qid.get(w) in person_country}
    out = WEB / 'coach-data' / 'nationality.json'
    out.write_text(json.dumps({'source': 'Wikidata P1532 / P27 (CC0)', 'countries': countries, 'coaches': dict(sorted(coaches.items()))}, ensure_ascii=False, separators=(',', ':')))
    print(f'{len(coaches)} of {len(wiki)} coaches with a Wikipedia page; {len(countries)} countries')

if __name__ == '__main__':
    main()
