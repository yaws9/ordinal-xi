"""Voice a story with Chatterbox Multilingual (MIT) in the narrator's cloned voice.

Runs on the Mac (Apple Silicon: mps). Reads the filled story props, voices each
scene, and writes per-scene WAVs + a manifest the video pipeline uses to time
scenes and captions, plus preview.wav to listen to the whole narration.

  bash media/voice/voice.sh cristiano-ronaldo tr
"""
import json, sys, time
from pathlib import Path
import torch, torchaudio as ta
import perth
if perth.PerthImplicitWatermarker is None:   # its import failed silently; surface the real cause
    import importlib; importlib.import_module('perth.perth_net.perth_net_implicit.perth_watermarker')
from chatterbox.mtl_tts import ChatterboxMultilingualTTS

slug, lang = sys.argv[1], sys.argv[2]
root = Path(__file__).resolve().parents[2]
props = json.loads((root / f'media/runtime/out/{slug}/props-{lang}.json').read_text())
ref = root / f'media/voice/samples/ref-{lang}.wav'
if not ref.exists():
    ref = root / 'media/voice/samples/ref-tr.wav'   # cross-lingual: same voice, other language
out = root / f'media/voice/out/{slug}-{lang}'; out.mkdir(parents=True, exist_ok=True)

device = 'mps' if torch.backends.mps.is_available() else 'cpu'
print(f'device: {device}  reference: {ref.name}')
t0 = time.time()
model = ChatterboxMultilingualTTS.from_pretrained(device=device)
print(f'model ready in {time.time() - t0:.0f}s')

manifest, parts = {}, []
gap = torch.zeros(1, int(0.35 * model.sr))
for sc in props['scenes']:
    text = sc['text'].strip()
    if not text:
        continue
    t = time.time()
    # exaggeration > 0.5 gives the energetic short-form delivery; cfg 0.4 keeps pace natural
    wav = model.generate(text, language_id=lang, audio_prompt_path=str(ref), exaggeration=0.6, cfg_weight=0.4)
    path = out / f"{sc['id']}.wav"
    ta.save(str(path), wav, model.sr)
    secs = wav.shape[-1] / model.sr
    manifest[sc['id']] = {'wav': str(path.relative_to(root)), 'seconds': round(secs, 2), 'text': text}
    parts += [wav, gap]
    print(f"{sc['id']:>7}: {secs:4.1f}s audio in {time.time() - t:4.1f}s  | {text[:60]}")
ta.save(str(out / 'preview.wav'), torch.cat(parts, dim=-1), model.sr)
(out / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=1))
print(f'\nListen: open "{out / "preview.wav"}"')
