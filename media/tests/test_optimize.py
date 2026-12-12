import random, unittest
from media.optimize import learn, choose, report

def post(i, platform, kind, views, pct):
    return {'post_id': str(i), 'platform': platform, 'lang': 'tr', 'views': views, 'avg_view_pct': pct, 'likes': views // 20, 'shares': views // 100, 'saves': 0, 'follows': 0, 'comments': 0,
            'features': {'kind': kind, 'subject_type': 'x', 'club': 'c', 'hook_style': 'question', 'length_bucket': '45-60', 'hour': 19}}

class OptimizeTest(unittest.TestCase):
    def test_learns_the_stronger_format_across_platforms(self):
        rows = [post(i, pl, 'rivalry', v * 3, 70) for i, (pl, v) in enumerate([('tiktok', 9000), ('tiktok', 8000), ('youtube', 900), ('youtube', 800)])]
        rows += [post(10 + i, pl, 'club_era', v, 30) for i, (pl, v) in enumerate([('tiktok', 9000), ('tiktok', 8000), ('youtube', 900), ('youtube', 800)])]
        post_ = learn(rows)
        self.assertGreater(post_['kind=rivalry']['mean'], post_['kind=club_era']['mean'])
        wins = sum(choose([{'slug': 'a', 'features': {'kind': 'rivalry'}}, {'slug': 'b', 'features': {'kind': 'club_era'}}], post_, seed=s)[0]['slug'] == 'a' for s in range(200))
        self.assertGreater(wins, 140)   # mostly exploits the winner...
        self.assertLess(wins, 200)      # ...but still explores
        self.assertEqual(report(rows)['posts'], 8)

    def test_latest_snapshot_per_post_wins(self):
        a = post(1, 'tiktok', 'rivalry', 10, 10); a['collected_at'] = '1'
        b = post(1, 'tiktok', 'rivalry', 5000, 80); b['collected_at'] = '2'
        self.assertEqual(report([a, b])['top'][0]['views'], 5000)

if __name__ == '__main__':
    unittest.main()
