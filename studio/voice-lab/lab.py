"""Compare free narrators on one text. python lab.py qwen|chatterbox|score  -> samples/*.flac, samples/scores.json"""
import sys,json,time
from pathlib import Path
import soundfile as sf
H=Path(__file__).parent;O=H/'samples';O.mkdir(exist_ok=True)
T=["Arsenal slipped up at Crystal Palace. One all.","This morning, they won the title in eighty-five percent of our simulated seasons. Tonight, it's eighty-two.","It's Leicester City. And Nottingham Forest!","So, just a blip? Or is the title race back on?"]
def qwen():
    import torch;from qwen_tts import Qwen3TTSModel as Q
    torch.manual_seed(7);I="Energetic young sports presenter for short videos: lively, natural, quick pace, clear emphasis on names and numbers, a smile in the voice."
    kw=dict(device_map='cpu',dtype=torch.float32)
    m=Q.from_pretrained('Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice',**kw)
    for sp in('Ryan','Aiden'):
        torch.manual_seed(7);t=time.time();w,r=m.generate_custom_voice(text=' '.join(T),language='English',speaker=sp,instruct=I);sf.write(O/f'qwen-{sp.lower()}.flac',w[0],r);print(sp,len(w[0])/r,time.time()-t,flush=True)
    for i,(_,x) in enumerate(json.load(open(H.parent/'videos/2026-12-29-man-city-fan/script.json'))['narr']):
        torch.manual_seed(7);w,r=m.generate_custom_voice(text=x,language='English',speaker='Aiden',instruct=I);sf.write(O/f'city-{i}.flac',w[0],r);print('city',i,len(w[0])/r,flush=True)
    del m
    m=Q.from_pretrained('Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign',**kw)
    for k,d in{'deep':"Male American sports documentary narrator, deep resonant voice, dramatic but natural, punchy delivery, brisk pace, studio quality recording."}.items():
        torch.manual_seed(7);t=time.time();w,r=m.generate_voice_design(text=' '.join(T),language='English',instruct=d);sf.write(O/f'design-{k}.flac',w[0],r);print(k,len(w[0])/r,time.time()-t,flush=True)
def chatterbox():
    import torch,numpy as np;from chatterbox.tts import ChatterboxTTS
    m=ChatterboxTTS.from_pretrained(device='cpu')
    for n,e,c in(('calm',.5,.5),):
        torch.manual_seed(7);t=time.time();w=[]
        for x in T: w+=[m.generate(x,exaggeration=e,cfg_weight=c).squeeze(0).numpy(),np.zeros(int(.2*m.sr),np.float32)]
        w=np.concatenate(w);sf.write(O/f'chatterbox-{n}.flac',w,m.sr);print(n,len(w)/m.sr,time.time()-t,flush=True)
def score():
    import torch,librosa;from faster_whisper import WhisperModel
    p=torch.hub.load('tarepan/SpeechMOS:v1.2.0','utmos22_strong',trust_repo=True);a=WhisperModel('small.en',compute_type='int8');S={}
    for f in sorted([*O.glob('*.flac'),*(H/'in').glob('*.flac')]):
        x,r=librosa.load(f,sr=16000);s=float(p(torch.from_numpy(x)[None],16000)[0]);S[f.stem]={'mos':round(s,2),'sec':round(len(x)/r,1),'text':' '.join(z.text.strip() for z in a.transcribe(x)[0])};print(f.stem,S[f.stem],flush=True)
    json.dump(S,open(O/'scores.json','w'),indent=1)
globals()[sys.argv[1]]()
