#!/bin/bash
# Free, local voice: Chatterbox Multilingual (MIT) in an isolated Python 3.11 env via uv.
# First run downloads Python, PyTorch and the model (a few GB, once). Nothing leaves the Mac.
set -e
cd "$(dirname "$0")/../.."
SLUG=${1:-cristiano-ronaldo}; LANG_=${2:-tr}
if ! command -v uv >/dev/null; then
  python3 -m pip install --user -q uv
  export PATH="$(python3 -c 'import site;print(site.USER_BASE)')/bin:$PATH"
fi
[ -f "media/runtime/out/$SLUG/props-$LANG_.json" ] || python3 -m media.pipeline props "$SLUG"
uv run --python 3.11 --with chatterbox-tts --with torchaudio --with "setuptools<81" --with peft python media/voice/chatterbox_tts.py "$SLUG" "$LANG_"
open "media/voice/out/$SLUG-$LANG_/preview.wav" 2>/dev/null || true
