"""Build one short video.  python3 make.py SLUG --check  (voice, stills, number check) | python3 make.py SLUG (all)
Needs: pip install -r requirements.txt, npm install, Chrome, ffmpeg, and the archive (ARCHIVE=path of the main clone)."""
import json,os,re,shutil,subprocess,sys,urllib.request
from pathlib import Path
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
H=Path(__file__).resolve().parent; OUT=H/'out'; SR=48000
REL='https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/'
WEB=Path(os.environ.get('ARCHIVE',H.parent))/'web'
NUM=re.compile(r'\d+(?:[.,:]\d+)*%?')

ST='sherpa-onnx-supertonic-tts-int8-2026-03-06'
def speaker(name):
    """'st:5' = Supertonic speaker 5 (MIT licence, the default); any other name is a Kokoro voice. Returns say(text, speed) -> samples, rate."""
    if name=='aiden':  # recorded on a runner by narrate.py; the default for every video
        from narrate import key
        def rec(x,v):
            f=D/'voice'/f'{key(x)}.flac'
            if not f.exists(): sys.exit(f'not recorded yet: "{x}". Push script.json, wait for the narrate workflow, pull.')
            return sf.read(f,dtype='float32')
        return rec
    if not name.startswith('st:'):
        k=model(); return lambda x,v:k.create(x,voice=name,speed=v,lang='en-gb' if name[0]=='b' else 'en-us')
    import sherpa_onnx as S,tarfile
    d=H/'models'; d.mkdir(exist_ok=True)
    if not(d/ST).exists():
        f,_=urllib.request.urlretrieve(f'https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/{ST}.tar.bz2')
        with tarfile.open(f) as z: z.extractall(d,filter='data')
    n=lambda f:str(d/ST/f)
    t=S.OfflineTts(S.OfflineTtsConfig(model=S.OfflineTtsModelConfig(supertonic=S.OfflineTtsSupertonicModelConfig(*[n(f+'.int8.onnx') for f in('duration_predictor','text_encoder','vector_estimator','vocoder')],n('tts.json'),n('unicode_indexer.bin'),n('voice.bin')),num_threads=2)))
    def say(x,v):
        g=S.GenerationConfig();g.sid=int(name[3:]);g.speed=v;g.num_steps=24;g.extra={'lang':'en'};a=t.generate(x,g);return np.array(a.samples,np.float32),a.sample_rate
    return say

def model():
    d=H/'models'; d.mkdir(exist_ok=True)
    for f in('kokoro-v1.0.onnx','voices-v1.0.bin'):
        if not(d/f).exists(): urllib.request.urlretrieve(REL+f,d/(f+'.part')); (d/(f+'.part')).rename(d/f)
    from kokoro_onnx import Kokoro
    return Kokoro(str(d/'kokoro-v1.0.onnx'),str(d/'voices-v1.0.bin'))

def curves(names):
    """Weekly ratings by club name. Two clubs share a name (Liverpool): the one with the higher peak is meant."""
    if not names: return {}
    ids={}
    for r in sorted(json.load(open(WEB/'peaks-clubs.json'))['rows'],key=lambda r:-r[3]): ids.setdefault(r[1],r[0])
    from hist import raw   # archive plus every match since, from the live feed
    return {n:[[w,round(v,1)] for w,v in sorted(raw(ids[n]).items())] for n in names}

def level(x):
    """Every line at the same loudness: the mean of its spoken parts at 0.1, so no name drops away."""
    e=np.sqrt(np.convolve(x*x,np.ones(1200)/1200,'same')); return (x*.1/max(1e-6,np.sqrt((x[e>.02*max(1e-6,e.max())*10]**2).mean()))).astype(np.float32)

def silent(s):
    """Fixed scene lengths: every line gives its own length ("dur") and the pictures carry the text."""
    t=0;L=[]
    for l in s['lines']: L.append([round(t,3),l['dur'],'']);t+=l['dur']
    v=np.zeros(int(t*24000),np.float32); r=24000; e=0
    if s.get('narr'):  # spoken lines at fixed times over pictures that keep their own rhythm
        say=speaker(s['voice']); v=None
        for at,txt in s['narr']:
            x,r=say(txt,s.get('speed',1.06)); q=np.where(np.abs(x)>.01)[0]; x=level(x[max(0,q[0]-r//60):q[-1]+r//20].astype(np.float32))
            if v is None: v=np.zeros(int(t*r),np.float32)
            if at<e or at+len(x)/r>t: sys.exit(f'"{txt}" at {at}s does not fit: the line before ends at {e:.2f}s, it lasts {len(x)/r:.2f}s, the video ends at {t:.2f}s')
            i=int(at*r); v[i:i+len(x)]+=x; e=at+len(x)/r; print(f'  {at:5.2f}-{e:5.2f} {txt}')
    sf.write(OUT/'voice.wav',v,r); json.dump({'lines':L,'dur':round(t,2)},open(OUT/'timing.json','w')); return L,t

def voice(s):
    if all('dur' in l for l in s['lines']): return silent(s)
    say=speaker(s['voice']); t=.25; a=[]; L=[]
    for l in s['lines']:
        x,r=say(l['say'],l.get('speed',s.get("speed",1.06)))
        if not a: a=[np.zeros(int(.25*r),np.float32)]
        q=np.where(np.abs(x)>.01)[0]; x=level(x[max(0,q[0]-r//60):q[-1]+r//20].astype(np.float32))
        L.append([round(t,3),round(len(x)/r,3),l.get('caption',l['say'])]); a+=[x,np.zeros(int(.28*r),np.float32)]; t+=len(x)/r+.28
    a.append(np.zeros(int(1.1*r),np.float32)); x=np.concatenate(a); sf.write(OUT/'voice.wav',x,r)
    json.dump({'lines':L,'dur':round(len(x)/r,2)},open(OUT/'timing.json','w')); return L,len(x)/r

def check(s,L):
    """Every number on screen or in a caption must be a listed fact with a source."""
    err=[]; ok=set(s.get('allow',[]))
    for f in s['facts']:
        if not f.get('source') or not f.get('what'): err.append(f'fact without source: {f}')
        ok|={v for v in f['values']}
    ts=[f'{a+max(d*.93,d-.1):.2f}' for a,d,_ in L]
    ts=sorted({*s.get('stills',[]),*ts},key=float) if s.get('stills') else ts
    r=subprocess.run(['node','film.mjs','still',*ts],cwd=H,capture_output=True,text=True)
    if r.returncode: sys.exit('drawing failed:\n'+r.stderr)
    for t,txt in json.loads(r.stdout).items():
        for w in txt+[l[2] for l in L]:
            for n in NUM.findall(w):
                if s.get('counts') and re.fullmatch(r'\d{1,3}%?',n): continue  # running counts straight from data.json; the last ones are facts
                if s.get('anyRating') and re.fullmatch(r'(?:1,?[4-9]|2,?[01])\d\d',n): continue  # moving ratings and years, straight from data.json
                if n not in ok: err.append(f'{t}s: "{n}" in "{w}" is not in facts')
    n=len(ts); c=['ffmpeg','-y','-loglevel','error']
    for t in ts: c+=['-i',str(OUT/f'still_{t}.jpg')]
    cols=min(4,n); rows=-(-n//cols); lay='|'.join(f'{(i%cols)*400}_{(i//cols)*711}' for i in range(n))
    c+=['-filter_complex',''.join(f'[{i}]scale=400:711[a{i}];' for i in range(n))+''.join(f'[a{i}]' for i in range(n))+(f'xstack=inputs={n}:layout={lay}:fill=black' if n>1 else 'null'),str(OUT/'sheet.jpg')]
    subprocess.run(c,check=True)
    return err

def bed(dur,roots,rng=np.random.default_rng(11)):
    N=round(dur*SR);m=np.zeros(N+SR*6);b=60/104;t=np.arange(int(.32*SR))/SR
    kick=np.sin(2*np.pi*(48*t+9*(1-np.exp(-t*28))))*np.exp(-t*11);th=np.arange(int(.05*SR))/SR;hat=np.diff(rng.standard_normal(len(th)+1))*np.exp(-th*95);i=0
    while i*b/2<dur:
        p=int(i*b/2*SR);r=roots[(i//16)%len(roots)]
        if i%4==0:m[p:p+len(kick)]+=kick*.55
        if i%2:m[p:p+len(hat)]+=hat*.035
        tb=np.arange(int(b/2*SR*.9))/SR;m[p:p+len(tb)]+=np.sin(2*np.pi*r*tb)*np.exp(-tb*7)*.32
        if i%16==0:
            tp=np.arange(int(b*8*SR))/SR;e=np.minimum(1,tp/.8)*np.minimum(1,(tp[-1]-tp)/.8);m[p:p+len(tp)]+=sum(np.sin(2*np.pi*r*q*tp+k) for k,q in enumerate((4,4.757,5.993,8.02)))*e*.022
        i+=1
    return m[:N]

def mix(s,L,out):
    def fxw(n):
        d,r=sf.read(H/f'sfx/{n}.wav',always_2d=True);d=d.mean(1);return d if r==SR else resample_poly(d,SR,r)
    # voice: rumble and boxiness out, presence in, hiss tamed, even level, a touch of room
    ff=lambda i,o,f:subprocess.run(['ffmpeg','-nostdin','-y','-loglevel','error','-i',str(OUT/i),'-af',f,'-c:a','pcm_f32le',str(OUT/o)],check=True)
    ff('voice.wav','voice2.wav',f'aresample={SR},highpass=f=85,equalizer=f=320:t=q:w=1.1:g=-2.5,equalizer=f=3400:t=q:w=1:g=2.5,highshelf=f=9000:g=2,deesser=i=0.35,acompressor=threshold=0.09:ratio=3:attack=6:release=120:makeup=1.6,aecho=1:0.9:23|37:0.05|0.035')
    v,_=sf.read(OUT/'voice2.wav');v=v if v.ndim==1 else v.mean(1);N=len(v);v=v/max(np.abs(v).max(),1e-6)*.85
    env=np.convolve(np.abs(v)[::480],np.ones(25)/25,'same');talk=np.clip(np.interp(np.arange(N),np.arange(len(env))*480,env)/.04,0,1);duck=1-.72*talk
    fx=np.zeros(N)
    def add(k,t,g):
        p=int(max(0,t)*SR);w=fxw(k)[:max(0,N-p)];fx[p:p+len(w)]+=w*g*.38
    for i,(a,l) in enumerate(zip(L,s['lines'])):
        if i and a[2]:add('whoosh',a[0]-.22,.45)
        for k,t in l.get('sfx',[]):add(k,a[0]-.14+t,.7)
    for k,t,g in s.get('cues',[]):add(k,t,g)
    for t,f,g in s.get('notes',[]):
        q=np.arange(int(.5*SR))/SR;w=(np.sin(2*np.pi*f*q)+.35*np.sin(2*np.pi*f*2.76*q)*np.exp(-q*18))*np.exp(-q*9)*np.minimum(1,q/.002);p=int(t*SR);w=w[:max(0,N-p)];fx[p:p+len(w)]+=w*g
    x=v+bed(N/SR,s.get('music',[55,43.65,49,41.2]))*.3*duck+fx*(1-.5*talk);x[-SR//2:]*=np.linspace(1,0,SR//2)
    sf.write(OUT/'mix.wav',np.column_stack([x,x]).astype(np.float32),SR,subtype='FLOAT')
    # one fixed gain to -14 LUFS and a limiter; the automatic mode moved the level up and down
    m=subprocess.run(['ffmpeg','-nostdin','-i',str(OUT/'mix.wav'),'-af','loudnorm=I=-14:TP=-1.5:print_format=json','-f','null','-'],capture_output=True,text=True).stderr
    g=-14-float(json.loads(m[m.rindex('{'):])['input_i'])
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',str(OUT/'v.mp4'),'-i',str(OUT/'mix.wav'),'-map','0:v','-map','1:a','-c:v','copy','-af',f'volume={g:.2f}dB,alimiter=limit=0.84:attack=3:release=60:level=false,aresample=48000','-c:a','aac','-b:a','256k','-shortest','-movflags','+faststart',str(out)],check=True)

if __name__=='__main__':
    slug=sys.argv[1]; D=d=H/'videos'/slug; s=json.load(open(d/'script.json')); s={**s,**(json.load(open(d/'data.json')) if (d/'data.json').exists() else {})}; shutil.rmtree(OUT,ignore_errors=True); OUT.mkdir()
    shutil.copy(d/'video.js',OUT/'video.js'); json.dump({**curves(s.get('clubs',[])),**s.get('data',{})},open(OUT/'data.json','w'))
    L,dur=voice(s); err=check(s,L)
    if err: sys.exit('NUMBER CHECK FAILED\n'+'\n'.join(err))
    print(f'number check passed: {len(s["facts"])} facts, {len(L)} scenes, {dur:.1f} s; look at out/sheet.jpg')
    if '--check' not in sys.argv:
        subprocess.run(['node','film.mjs','film',f'{dur:.2f}'],cwd=H,check=True); o=H.parent/'mp4'/f'{slug}.mp4'; o.parent.mkdir(exist_ok=True); mix(s,L,o); print('made',o)
        if s.get('narr') or any(l.get('say') for l in s['lines']):  # listen to what the viewer will hear
            from listen import listen
            if listen(slug,o): sys.exit('VOICE CHECK FAILED: do not publish before the BAD lines are fixed')
