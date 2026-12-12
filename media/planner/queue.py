"""Durable local planning outbox. No API spending; external consumer supplies plans."""
import argparse,json,sqlite3
from pathlib import Path
from media.data.extract import digest

def enqueue(db, events, config):
    db.execute('CREATE TABLE IF NOT EXISTS jobs (id TEXT PRIMARY KEY, status TEXT NOT NULL, payload TEXT NOT NULL, attempts INTEGER NOT NULL DEFAULT 0)')
    count=0
    with db:
        for event in events:
            key=digest([event['source_hash'],config['format_version'],config['locale']])
            payload={'event':event,'format_version':config['format_version'],'locale':config['locale']}
            count+=db.execute('INSERT OR IGNORE INTO jobs VALUES (?, ?, ?, 0)',(key,'pending',json.dumps(payload,ensure_ascii=False))).rowcount
    return count

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('candidates',type=Path);p.add_argument('--db',type=Path,required=True);a=p.parse_args()
    config=json.loads((Path(__file__).resolve().parents[1]/'config.json').read_text());a.db.parent.mkdir(parents=True,exist_ok=True)
    with sqlite3.connect(a.db) as db: print(enqueue(db,json.loads(a.candidates.read_text())['events'],config),'new planning jobs')
