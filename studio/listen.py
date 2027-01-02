"""Listen to a finished video: python3 listen.py SLUG. Runs by itself at the end of make.py.
Every spoken line is cut from the final mp4 (voice, music and effects together), written out by a speech recogniser
(Whisper base, MIT, from the sherpa-onnx releases) and compared with the script. Exit 1 when a line is not understood.
Foreign names come back in odd spellings; what counts is that they sound right, so read the IPA of the narrate log too."""
import sys,json,re,subprocess,difflib,tarfile,urllib.request,os
from pathlib import Path
import numpy as np
H=Path(__file__).parent;M=Path(os.environ.get('MODELS',Path.home()/'.cache/ordinal-voice'));N='sherpa-onnx-whisper-base.en'
U='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split();Z='x x twenty thirty forty fifty sixty seventy eighty ninety'.split()
def say(n):
    if n<20: return U[n]
    if n<100: return Z[n//10]+('' if n%10==0 else U[n%10])
    if 1900<=n<2100 and not 2000<=n<2010: return say(n//100)+say(n%100)
    if n<1000: return U[n//100]+'hundred'+(say(n%100) if n%100 else '')
    return say(n//1000)+'thousand'+(say(n%1000) if n%1000 else '')
# the narrator's spelling -> the real name, which is what the recogniser should write
NAMES={'Shenol':'Senol','Goonesh':'Gunes','Ott-mar':'Ottmar','Hits-feld':'Hitzfeld','Posta-cog-loo':'Postecoglou','Lee-on':'Lyon','Leeon':'Lyon','Boss':'Bosz','Gay-rets':'Gerets','Yoll':'Jol','Zee-dahn':'Zidane','Gwar-dee-ola':'Guardiola','Al Hee-lahl':'Al Hilal','Eye-ax':'Ajax','Fay-en-ord':'Feyenoord','Seltic':'Celtic','Beshiktash':'Besiktas','Galatasah-rye':'Galatasaray','Fenerbahcheh':'Fenerbahce','Fenerbahche':'Fenerbahce'}
def model():
    import sherpa_onnx as S
    if not (M/N).exists():
        M.mkdir(parents=True,exist_ok=True);f=M/'m.tar.bz2';urllib.request.urlretrieve(f'https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/{N}.tar.bz2',f);tarfile.open(f).extractall(M,filter='data');f.unlink()
    d=str(M/N/'base.en-');return S.OfflineRecognizer.from_whisper(encoder=d+'encoder.int8.onnx',decoder=d+'decoder.int8.onnx',tokens=d+'tokens.txt',num_threads=2)
def flat(t): return re.sub(r'[^a-z]','',re.sub(r'\d+',lambda m:say(int(m[0])),re.sub(r'(?<=\d),(?=\d)','',t.lower())).replace('twelveth','twelfth'))
def like(a,b):
    n=a
    for k,v in NAMES.items(): n=n.replace(k,v)
    return max(difflib.SequenceMatcher(None,flat(q),flat(b)).ratio() for q in(a,n))
def listen(slug,mp4=None):
    s=json.load(open(H/'videos'/slug/'script.json'));mp4=mp4 or H.parent/'mp4'/f'{slug}.mp4'
    raw=subprocess.run(['ffmpeg','-v','error','-i',str(mp4),'-ac','1','-ar','16000','-f','f32le','-'],capture_output=True,check=True).stdout;x=np.frombuffer(raw,np.float32).copy();end=len(x)/16000
    if s.get('narr'): L=[tuple(n) for n in s['narr']]
    else: L=[(a,l['say']) for (a,_,_),l in zip(json.load(open(H/'out/timing.json'))['lines'],s['lines']) if l.get('say')]
    r=model();bad=0
    for i,(a,t) in enumerate(L):
        b=min(L[i+1][0] if i+1<len(L) else end,a+len(t)*.11+1.2);best=(0,'')
        for p,q in((.15,0),(.3,.25),(0,.15)):   # short clips are sensitive to where they start
            y=np.pad(x[int(max(0,a-p)*16000):int(min(end,b+q)*16000)],(4800,8000));z=r.create_stream();z.accept_waveform(16000,y);r.decode_stream(z);h=z.result.text.strip();best=max(best,(like(t,h),h))
            if best[0]>.85: break
        ok=best[0]>=.55;bad+=not ok;print(f"  {'ok  ' if ok else 'BAD '}{best[0]:.2f} {a:5.1f}s {t}  =>  {best[1]}")
    print(f'voice check: {len(L)-bad} of {len(L)} lines understood in the finished video'+('' if not bad else '; listen to the BAD ones, reword or move them, and build again'));return bad
if __name__=='__main__': sys.exit(1 if listen(sys.argv[1]) else 0)
