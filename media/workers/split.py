"""Optional microtasks. Rendering needs no worker if approved master text is reused."""
from media.data.extract import digest
from media.planner.validate import validate

def split(plan):
    validate(plan)
    tasks=[]
    for scene in plan['scenes']:
        body={'kind':'scene_text','scene_id':scene['id'],'locale':plan['locale'],
              'headline':scene['headline'],'narration':scene['narration'],
              'facts':[f for f in plan['facts'] if f['id'] in scene['fact_ids']],
              'max_chars':{'headline':100,'narration':650}}
        tasks.append({'task_id':digest(body),**body})
    for platform in plan['platforms']:
        body={'kind':'platform_copy','platform':platform['name'],'locale':plan['locale'],
              'hook':plan['hook'],'summary':' '.join(s['narration'] for s in plan['scenes']),
              'facts':plan['facts'],'limits':{k:v for k,v in platform.items() if k.endswith('_chars') or k=='hashtag_max'}}
        tasks.append({'task_id':digest(body),**body})
    return tasks
