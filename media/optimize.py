"""Learn from published videos without spending model tokens.

Input: media/runtime/metrics.jsonl, one line per post snapshot collected from the
platform APIs: {post_id, platform, lang, published_at, features:{kind, subject_type,
club, hook_style, length_bucket, hour}, views, avg_view_pct, likes, comments, shares,
saves, follows}.

Score = how a post did against the median of its own platform and language
(so TikTok and YouTube numbers are comparable). Every feature value keeps a Beta
posterior of "beat the median"; Thompson sampling then picks what to make next,
which keeps testing new ideas instead of copying yesterday's single hit.
"""
from __future__ import annotations
import json, random, statistics, sys
from collections import defaultdict
from pathlib import Path

RUNTIME = Path(__file__).parent / 'runtime'
FEATURES = ('kind', 'subject_type', 'club', 'hook_style', 'length_bucket', 'hour')

def quality(p: dict) -> float:
    """Engagement that platforms reward: retention first, then saves/shares/follows."""
    v = max(1, p.get('views', 0))
    return (p.get('avg_view_pct', 0) / 100) * 0.5 + (p.get('shares', 0) + p.get('saves', 0)) / v * 20 + p.get('follows', 0) / v * 40 + (p.get('likes', 0) + p.get('comments', 0)) / v * 3

def latest(rows):
    by = {}
    for r in rows:
        k = (r['post_id'], r['platform'])
        if k not in by or r.get('collected_at', '') >= by[k].get('collected_at', ''):
            by[k] = r
    return list(by.values())

def learn(rows: list[dict]) -> dict:
    posts = latest(rows)
    groups = defaultdict(list)
    for p in posts:
        groups[(p['platform'], p['lang'])].append(p)
    stats = defaultdict(lambda: [1.0, 1.0])  # Beta(1,1) prior per feature value
    for (platform, lang), ps in groups.items():
        if len(ps) < 3:
            continue
        mv, mq = statistics.median(p['views'] for p in ps), statistics.median(quality(p) for p in ps)
        for p in ps:
            win = (p['views'] >= mv) + (quality(p) >= mq)          # 0, 1 or 2 "successes" out of 2
            for f in FEATURES:
                key = f'{f}={p["features"].get(f)}'
                stats[key][0] += win; stats[key][1] += 2 - win
    return {k: {'alpha': a, 'beta': b, 'mean': round(a / (a + b), 3), 'n': round(a + b - 2)} for k, (a, b) in sorted(stats.items())}

def choose(candidates: list[dict], posterior: dict, seed=None) -> list[dict]:
    """Rank backlog candidates by a Thompson draw over their feature posteriors."""
    rnd = random.Random(seed)
    def draw(c):
        score = 0.0
        for f in FEATURES:
            p = posterior.get(f'{f}={c["features"].get(f)}', {'alpha': 1, 'beta': 1})
            score += rnd.betavariate(p['alpha'], p['beta'])
        return score
    return sorted(candidates, key=draw, reverse=True)

def report(rows: list[dict]) -> dict:
    """Compact summary for the weekly analyst agent (a few hundred tokens)."""
    post = learn(rows); posts = latest(rows)
    top = sorted(posts, key=lambda p: p['views'], reverse=True)[:5]
    return {
        'posts': len(posts),
        'by_feature': {k: v for k, v in post.items() if v['n'] >= 2},
        'top': [{'id': p['post_id'], 'platform': p['platform'], 'lang': p['lang'], 'views': p['views'], 'avg_view_pct': p.get('avg_view_pct'), **p['features']} for p in top],
        'weak': sorted(((k, v['mean']) for k, v in post.items() if v['n'] >= 4), key=lambda x: x[1])[:5],
    }

if __name__ == '__main__':
    src = Path(sys.argv[1]) if len(sys.argv) > 1 else RUNTIME / 'metrics.jsonl'
    rows = [json.loads(l) for l in src.read_text().splitlines() if l.strip()] if src.exists() else []
    RUNTIME.mkdir(exist_ok=True)
    (RUNTIME / 'posterior.json').write_text(json.dumps(learn(rows), indent=1))
    (RUNTIME / 'report.json').write_text(json.dumps(report(rows), ensure_ascii=False, indent=1))
    print(f'{len(latest(rows))} posts learned -> runtime/posterior.json, runtime/report.json')
