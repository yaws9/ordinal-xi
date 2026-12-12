import json
from pathlib import Path
from jsonschema import Draft202012Validator, FormatChecker
ROOT=Path(__file__).resolve().parents[1]

def validate(plan, event=None):
    schema=json.loads((ROOT/'schemas/plan_schema.json').read_text())
    Draft202012Validator(schema,format_checker=FormatChecker()).validate(plan)
    facts={f['id']:f for f in plan['facts']}
    assert len(facts)==len(plan['facts']), 'Duplicate fact ID'
    ids=[s['id'] for s in plan['scenes']]
    assert len(set(ids))==len(ids), 'Duplicate scene ID'
    cursor=0
    for s in plan['scenes']:
        assert s['start_frame']==cursor, 'Non-contiguous scenes'
        assert all(i in facts for i in s['fact_ids']), 'Unknown fact'
        end=0
        for c in s['captions']:
            assert end<=c['start_frame']<c['end_frame']<=s['duration_frames'], 'Caption bounds'
            end=c['end_frame']
        cursor+=s['duration_frames']
    assert cursor==plan['video']['duration_frames'], 'Duration mismatch'
    assert 450<=cursor<=1800, 'Require 15-60 seconds'
    assert {p['name'] for p in plan['platforms']}=={'shorts','reels','tiktok','x'}, 'Missing platforms'
    for p in plan['platforms']:
        assert p['scene_ids']==ids, 'Starter requires same scene sequence'
    if event:
        for key in ['event_id','source_hash','as_of','facts']:
            assert plan[key]==event[key], 'Source mutation: '+key
    return plan

if __name__=='__main__':
    import sys
    validate(json.loads(Path(sys.argv[1]).read_text()))
    print('Plan schema and temporal checks passed')
