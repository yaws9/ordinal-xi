"""Prepare the standalone Cloudflare deployment from the Python-generated web/ folder.

Regenerates the Worker's embedded data (latest archive ratings, permanent-match proof,
verified results) exactly as build_live_runtime.py does, without the ChatGPT Sites /
vinext build. Static files are deployed straight from web/ by wrangler.jsonc.
"""
from pathlib import Path
import subprocess, sys

root = Path(__file__).resolve().parent
subprocess.run([sys.executable, str(root / 'build_live_ratings.py')], check=True)
subprocess.run([sys.executable, str(root / 'build_permanent_manifest.py')], check=True)
(root / 'live-runtime/worker/verified-results.mjs').write_text(
    'export default ' + (root / 'web/verified-results.json').read_text() + ';\n')
print('Worker data refreshed from web/. Next: npx wrangler deploy')
