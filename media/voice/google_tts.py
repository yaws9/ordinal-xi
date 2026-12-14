"""Google Cloud Text-to-Speech (Chirp 3: HD) for story narration. Standard library only.

Key: env GOOGLE_TTS_API_KEY, or the file ~/.config/ordinal-xi/google-tts.key (never in git).

  python -m media.voice.google_tts voices tr                 # list Turkish voices
  python -m media.voice.google_tts audition cristiano-ronaldo tr   # hook line in many voices
  python -m media.voice.google_tts story cristiano-ronaldo tr Charon   # every scene, one voice
"""
from __future__ import annotations
import base64, json, os, sys, urllib.error, urllib.request, wave
from pathlib import Path
from media.voice.speech import for_voice

ROOT = Path(__file__).resolve().parents[2]
API = 'https://texttospeech.googleapis.com/v1/'
LOCALE = {'tr': 'tr-TR', 'en': 'en-US'}

def key() -> str:
    k = os.environ.get('GOOGLE_TTS_API_KEY')
    p = Path.home() / '.config/ordinal-xi/google-tts.key'
    if not k and p.exists():
        k = p.read_text().strip()
    if not k:
        sys.exit('No API key: set GOOGLE_TTS_API_KEY or write it to ~/.config/ordinal-xi/google-tts.key')
    return k

def call(path: str, body: dict | None = None) -> dict:
    req = urllib.request.Request(API + path, data=json.dumps(body).encode() if body else None,
                                 headers={'Content-Type': 'application/json', 'X-Goog-Api-Key': key()})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return json.loads(r.read())
    except urllib.error.HTTPError as e:
        try:
            msg = json.loads(e.read())['error']['message']
        except Exception:
            msg = e.reason
        sys.exit(f'Google TTS error {e.code}: {msg}')

def voices(lang: str, family: str = 'Chirp3-HD') -> list[dict]:
    return sorted((v for v in call(f'voices?languageCode={LOCALE[lang]}')['voices'] if family in v['name']), key=lambda v: v['name'])

def synth(text: str, lang: str, voice: str, out: Path, rate: float = 1.0) -> float:
    name = voice if '-' in voice else f'{LOCALE[lang]}-Chirp3-HD-{voice}'
    r = call('text:synthesize', {'input': {'text': text}, 'voice': {'languageCode': LOCALE[lang], 'name': name},
                                 'audioConfig': {'audioEncoding': 'LINEAR16', 'sampleRateHertz': 48000, 'speakingRate': rate}})
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_bytes(base64.b64decode(r['audioContent']))           # LINEAR16 comes back as a WAV file
    with wave.open(str(out)) as w:
        return w.getnframes() / w.getframerate()

def props(slug: str, lang: str) -> dict:
    p = ROOT / f'media/runtime/out/{slug}/props-{lang}.json'
    if not p.exists():
        from media.pipeline import props as build
        p.parent.mkdir(parents=True, exist_ok=True); p.write_text(json.dumps(build(slug, lang), ensure_ascii=False))
    return json.loads(p.read_text())

def story(slug: str, lang: str, voice: str, rate: float = 1.05) -> Path:
    out = ROOT / f'media/voice/out/{slug}-{lang}'
    manifest = {'engine': 'google-chirp3-hd', 'voice': voice, 'rate': rate, 'scenes': {}}
    for sc in props(slug, lang)['scenes']:
        if not sc['text'].strip():
            continue
        spoken = for_voice(sc['text'], lang)
        secs = synth(spoken, lang, voice, out / f"{sc['id']}.wav", rate)
        manifest['scenes'][sc['id']] = {'wav': f"media/voice/out/{slug}-{lang}/{sc['id']}.wav", 'seconds': round(secs, 2), 'text': sc['text'], 'spoken': spoken}
        print(f"{sc['id']:>7} {secs:4.1f}s  {spoken[:70]}")
    (out / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=1))
    return out

def audition(slug: str, lang: str, limit: int = 30) -> Path:
    """The hook and one data scene, read by every Chirp 3 HD voice, joined into one file to compare."""
    sc = props(slug, lang)['scenes']
    line = for_voice(sc[0]['text'] + ' ' + next(s for s in sc if s['type'] == 'spell' and s['spell'] == 3)['text'], lang)
    out = ROOT / f'media/voice/out/audition-{lang}'
    names = [v['name'].split('-')[-1] + (' (K)' if v.get('ssmlGender') == 'FEMALE' else ' (E)') for v in voices(lang)][:limit]
    for i, n in enumerate(names):
        v = n.split()[0]
        intro = out / f'{i:02d}-intro.wav'
        synth(f'{i + 1}. {v}' if lang == 'en' else f'{i + 1}. ses, {v}.', lang, v, intro, 1.0)
        synth(line, lang, v, out / f'{i:02d}-{v}.wav', 1.05)
        print(f'{i + 1:>2}. {n}')
    (out / 'voices.txt').write_text('\n'.join(f'{i + 1}. {n}' for i, n in enumerate(names)))
    return out

def compare(text: str, lang: str, voices_: list[str], rate: float = 1.0, name: str = 'compare') -> Path:
    """One text read by several voices (a 'Voice:rate' entry sets its own rate), joined into one WAV."""
    out = ROOT / f'media/voice/out/{name}-{lang}'
    parts = []
    for i, v in enumerate(voices_):
        v, r = (v.split(':')[0], float(v.split(':')[1])) if ':' in v else (v, rate)
        intro = out / f'{i:02d}-intro.wav'
        synth(f'{i + 1}. {v}' if lang == 'en' else f'{i + 1}. ses, {v}.', lang, v, intro, 1.0)
        body = out / f'{i:02d}-{v}-{r}.wav'
        synth(text, lang, v, body, r)
        parts += [intro, body]
        print(f'{i + 1}. {v} (hız {r})')
    joined = ROOT / f'media/voice/out/{name}-{lang}.wav'
    with wave.open(str(joined), 'wb') as w:
        for j, p in enumerate(parts):
            with wave.open(str(p)) as r:
                if j == 0: w.setparams(r.getparams())
                w.writeframes(r.readframes(r.getnframes()))
                w.writeframes(b'\0' * r.getsampwidth() * r.getframerate() * (1 if j % 2 else 0) // 2)
    return joined

if __name__ == '__main__':
    cmd, *a = sys.argv[1:]
    if cmd == 'voices':
        for v in voices(a[0]): print(v['name'], v.get('ssmlGender'))
    elif cmd == 'audition': print(audition(a[0], a[1]))
    elif cmd == 'compare': print(compare(a[0], a[1], a[2].split(','), float(a[3]) if len(a) > 3 else 1.0, a[4] if len(a) > 4 else 'compare'))
    elif cmd == 'story': print(story(a[0], a[1], a[2], float(a[3]) if len(a) > 3 else 1.05))
