"""Narrator lines (Qwen3-TTS "Aiden", Apache 2.0), made on a GitHub runner because the model needs 16 GB.
Push a script.json with "voice": "aiden"; the narrate workflow writes videos/<slug>/voice/<key>.flac to this branch.
Every line is read back by a speech recogniser and retried with another seed when words are missing.
python narrate.py list | make"""
import sys,json,re,hashlib
from pathlib import Path
H=Path(__file__).parent
STYLE="Energetic young sports presenter for short videos: lively, natural, quick pace, clear emphasis on names and numbers, a smile in the voice."
key=lambda t:hashlib.sha1((STYLE+t).encode()).hexdigest()[:12]
def missing():
    for p in sorted(H.glob('videos/*/script.json')):
        s=json.loads(p.read_text())
        if s.get('voice')!='aiden': continue
        for t in [x[1] for x in s.get('narr',[])]+[l['say'] for l in s.get('lines',[]) if l.get('say')]+s.get('try',[]):
            f=p.parent/'voice'/f'{key(t)}.flac'
            if not f.exists(): yield f,t
def words(t): return re.findall(r'[a-z]+|\d+',t.lower().replace("'",''))
def sounds(files):
    """Print what is really spoken in phonetic script (IPA), to judge foreign names. For scripts with a "try" list."""
    import torch,librosa;from huggingface_hub import hf_hub_download;from transformers import AutoModelForCTC
    N='facebook/wav2vec2-lv-60-espeak-cv-ft';v={i:k for k,i in json.load(open(hf_hub_download(N,'vocab.json'))).items()};m=AutoModelForCTC.from_pretrained(N).eval()
    for f,t in files:
        x,_=librosa.load(f,sr=16000);x=(x-x.mean())/(x.std()+1e-7)
        with torch.no_grad(): i=m(torch.from_numpy(x)[None]).logits[0].argmax(-1).tolist()
        o=[v[a] for a,b in zip(i,[None]+i) if a!=b];print('IPA',t,'=>',' '.join(c for c in o if c[0]!='<' and c!='|'),flush=True)
def make():
    import torch,librosa,soundfile as sf,difflib;from qwen_tts import Qwen3TTSModel as Q;from faster_whisper import WhisperModel
    L=list(dict((f,t) for f,t in missing()).items())
    if not L: return
    T=[]
    for p in H.glob('videos/*/script.json'):
        s=json.loads(p.read_text())
        if s.get('try'): T+=[(p.parent/'voice'/f'{key(t)}.flac',t) for t in [x[1] for x in s.get('narr',[])]+s['try']]
    m=Q.from_pretrained('Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice',device_map='cpu',dtype=torch.float32);a=WhisperModel('small.en',compute_type='int8')
    for f,t in L:
        best=None
        for seed in(7,11,23):
            torch.manual_seed(seed);w,r=m.generate_custom_voice(text=t,language='English',speaker='Aiden',instruct=STYLE);x=w[0]
            h=' '.join(z.text for z in a.transcribe(librosa.resample(x,orig_sr=r,target_sr=16000))[0]).strip()
            q=difflib.SequenceMatcher(None,' '.join(words(t)),' '.join(words(h))).ratio()
            if best is None or q>best[0]: best=(q,x,r,h)
            if q>.9 or re.search(r'\d',h) and q>.5: break
        f.parent.mkdir(exist_ok=True);sf.write(f,best[1],best[2]);print(f'{best[0]:.2f} {len(best[1])/best[2]:.1f}s {t} => {best[3]}',flush=True)
    del m
    if T: sounds([(f,t) for f,t in T if f.exists()])
if __name__=='__main__':
    if sys.argv[1]=='list': print(len(list(missing())),'lines to record')
    else: make()
