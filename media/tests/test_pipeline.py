import copy,json,sqlite3,unittest
from datetime import date
from pathlib import Path
from media.data.extract import extract,ROOT
from media.planner.queue import enqueue
from media.planner.validate import validate
from media.workers.split import split

class PipelineTests(unittest.TestCase):
    def setUp(self):
        self.config=json.loads((ROOT/'media/config.json').read_text())
        self.plan=json.loads((ROOT/'media/examples/plan.json').read_text())
    def test_actual_data_and_contract(self):
        data=extract(ROOT/'web',self.config,date(2026,12,8))
        event=next(e for e in data['events'] if e['event_id']==self.plan['event_id'])
        validate(self.plan,event)
        self.assertEqual(len(split(self.plan)),len(self.plan['scenes'])+4)
    def test_stale_suppressed(self):
        result=extract(ROOT/'web',self.config,date(2030,1,1))
        self.assertEqual(result['events'],[])
        self.assertEqual(len(result['warnings']),2)
    def test_outbox_dedup_and_format_change(self):
        event={k:self.plan[k] for k in ('source_hash','event_id','as_of','facts')}
        with sqlite3.connect(':memory:') as db:
            self.assertEqual(enqueue(db,[event],self.config),1)
            self.assertEqual(enqueue(db,[event],self.config),0)
            self.config['format_version']='v2'
            self.assertEqual(enqueue(db,[event],self.config),1)
    def test_unknown_reference_rejected(self):
        self.plan['scenes'][0]['fact_ids']=['missing']
        with self.assertRaises(AssertionError):validate(self.plan)
    def test_caption_overlap_rejected(self):
        self.plan['scenes'][0]['captions']*=2
        with self.assertRaises(AssertionError):validate(self.plan)
    def test_gap_rejected(self):
        self.plan['scenes'][1]['start_frame']+=1
        with self.assertRaises(AssertionError):validate(self.plan)
    def test_mutated_fact_rejected(self):
        event=copy.deepcopy({k:self.plan[k] for k in ('event_id','source_hash','as_of','facts')})
        self.plan['facts'][0]['value']+=1
        with self.assertRaises(AssertionError):validate(self.plan,event)
    def test_universe_change_blocks_rank(self):
        result=extract(ROOT/'web',self.config,date(2026,12,8))
        previous=result['baseline'];previous['clubs']['date']='2026-12-01';previous['clubs']['rows'].pop(next(iter(previous['clubs']['rows'])))
        result=extract(ROOT/'web',self.config,date(2026,12,8),previous)
        self.assertTrue(any('universe mismatch' in w for w in result['warnings']))
        self.assertFalse(any(e['rule']=='rank_move' for e in result['events']))
if __name__=='__main__':unittest.main()
