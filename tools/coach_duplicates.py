"""List coach entries that are probably one person under two spellings.

Rules: identical name after transliteration folding (Kuijt/Kuyt, Shpilevski/Shpilevsky), or
one name's words contained in the other's (Luis Aragonés / Luis Aragonés Suárez) when both
coached the same team. Output is a review list; merges go into coach-identities.json.
Usage: python3 tools/coach_duplicates.py [out.json]
"""
import collections, glob, itertools, json, os, re, sys, unicodedata
D = 'web/coach-data'
names = json.load(open(D + '/index.json'))['names']
people = {os.path.basename(f)[:-5]: json.load(open(f)) for f in glob.glob(D + '/people/*.json')}

def words(s):
    s = unicodedata.normalize('NFKD', s.lower().replace('ı', 'i').replace('ø', 'o').replace('ł', 'l').replace('ß', 'ss')).encode('ascii', 'ignore').decode()
    return re.sub(r'[^a-z ]+', ' ', s).split()

def fold(t):
    for a, b in (('ij', 'y'), ('ks', 'x'), ('ph', 'f'), ('th', 't'), ('sch', 'sh'), ('kh', 'h'), ('w', 'v'), ('j', 'y'), ('ae', 'a'), ('oe', 'o'), ('ue', 'u'), ('ou', 'u'), ('ck', 'k'), ('c', 'k'), ('z', 's'), ('ie', 'i'), ('ey', 'i'), ('iy', 'i'), ('yi', 'i'), ('ei', 'i')):
        t = t.replace(a, b)
    t = re.sub(r'(.)\1+', r'\1', t)
    return re.sub(r'y$', 'i', t)

def card(s):
    p = people.get(s, {})
    teams = p.get('teams', {})
    return {'slug': s, 'name': names.get(s, s), 'matches': sum(len(v[2]) for v in teams.values()),
            'teams': {k: v[1] for k, v in teams.items()}, 'wiki': p.get('wiki'), 'career': p.get('career', [])}

folded = {s: [fold(w) for w in words(names[s])] for s in names}
pairs = {}
groups = collections.defaultdict(list)
for s, f in folded.items():
    groups[' '.join(f)].append(s)
for v in groups.values():
    for a, b in itertools.combinations(sorted(v), 2):
        pairs[a, b] = 'spelling'
byword = collections.defaultdict(list)
for s, f in folded.items():
    for w in set(f):
        byword[w].append(s)
for v in byword.values():
    if len(v) > 300:
        continue
    for a, b in itertools.combinations(sorted(v), 2):
        A, B = set(folded[a]), set(folded[b])
        small, big = (A, B) if len(A) <= len(B) else (B, A)
        if A != B and len(small) >= 2 and small <= big and set(people.get(a, {}).get('teams', {})) & set(people.get(b, {}).get('teams', {})):
            pairs.setdefault((a, b), 'words+team')
out = [{'rule': r, 'a': card(a), 'b': card(b)} for (a, b), r in sorted(pairs.items())]
text = json.dumps(out, ensure_ascii=False, indent=1)
if len(sys.argv) > 1 and sys.argv[1] != '-':
    open(sys.argv[1], 'w').write(text)
else:
    sys.stdout.write(text)
print(len(out), 'candidate pairs', file=sys.stderr)
