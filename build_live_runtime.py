"""Keep existing Python-generated web source; build server + static client alongside it."""
from pathlib import Path
import shutil, subprocess, json
root=Path(__file__).resolve().parent
subprocess.run(['python3', str(root/'build_live_ratings.py')], check=True)
subprocess.run(['python3', str(root/'build_permanent_manifest.py')], check=True)
runtime=root/'live-runtime'
(runtime/'worker/verified-results.mjs').write_text('export default '+(root/'web/verified-results.json').read_text()+';\n')
public=runtime/'public'
if public.exists():shutil.rmtree(public)
public.mkdir()
for p in (root/'web').iterdir():
    if p.name in {'client','server','.openai','_appgen_meta'}:continue
    dest=public/p.name
    if p.is_dir():shutil.copytree(p,dest)
    else:shutil.copy2(p,dest)
shutil.copy2(root/'.openai/hosting.json',runtime/'.openai/hosting.json')
subprocess.run(['npm','run','build'],cwd=runtime,check=True)
for name in ['client','server']:
    target=root/'dist'/name
    if target.exists():shutil.rmtree(target)
    shutil.copytree(runtime/'dist'/name,target)
# Metadata is generated from the tracked manifest.
(root/'dist/.openai').mkdir(exist_ok=True)
shutil.copy2(root/'.openai/hosting.json',root/'dist/.openai/hosting.json')
