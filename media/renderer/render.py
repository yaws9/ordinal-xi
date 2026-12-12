"""Allowlisted cards -> PNG -> FFmpeg; optional per-scene WAV + measured captions."""
import argparse,json,subprocess,textwrap
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
from media.planner.validate import validate

def run(args):return subprocess.run(args,check=True,capture_output=True,text=True)
def stamp(frame):
    ms=round(frame*1000/30);h,ms=divmod(ms,3600000);m,ms=divmod(ms,60000);s,ms=divmod(ms,1000)
    return f'{h:02}:{m:02}:{s:02},{ms:03}'
def render(plan,out,audio_manifest=None):
    validate(plan);out=out.resolve();out.mkdir(parents=True,exist_ok=True)
    # Manifest supplied by TTS/alignment adapter. These are measured, scene-local frames.
    manifests={x['scene_id']:x for x in audio_manifest or []}
    if audio_manifest:
        assert set(manifests)=={s['id'] for s in plan['scenes']}, 'Missing scene audio'
    font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
    titlefont=ImageFont.truetype(font,56);bodyfont=ImageFont.truetype(font,38)
    parts=[];cues=[]
    for i,scene in enumerate(plan['scenes']):
        image=Image.new('RGB',(1080,1920),'#102D25');draw=ImageDraw.Draw(image)
        draw.text((100,270),'ORDINAL XI',font=titlefont,fill='#C3AA75');y=430
        for line in textwrap.wrap(scene['headline'],25):
            draw.text((100,y),line,font=titlefont,fill='#F4EFDF');y+=76
        for fact in plan['facts']:
            if fact['id'] not in scene['fact_ids']:continue
            y+=50
            for line in textwrap.wrap(fact['label'],35):
                draw.text((100,y),line,font=bodyfont,fill='#F4EFDF');y+=55
            draw.text((100,y),fact['display']+' '+fact['unit'],font=titlefont,fill='#C3AA75');y+=70
        draw.text((100,1280),'Veri: '+plan['as_of'],font=bodyfont,fill='#F4EFDF')
        assert y<1250,'Card overflow: shorten label/headline'
        png=out/f'scene-{i}.png';image.save(png)
        duration=scene['duration_frames']/30
        args=['ffmpeg','-y','-loglevel','error','-loop','1','-framerate','30','-i',str(png)]
        captions=scene['captions']
        if audio_manifest:
            manifest=manifests[scene['id']];audio=Path(manifest['wav']).resolve();assert audio.is_file()
            assert manifest['text']==scene['narration'], 'TTS text differs from approved narration'
            probe=json.loads(run(['ffprobe','-v','error','-show_entries','format=duration','-of','json',str(audio)]).stdout)
            assert float(probe['format']['duration'])<=duration, 'Audio exceeds scene: retime before render'
            captions=manifest['captions'];end=0
            assert captions, 'Measured captions required'
            for c in captions:
                assert end<=c['start_frame']<c['end_frame']<=scene['duration_frames'];end=c['end_frame']
            args+=['-i',str(audio),'-af','apad','-c:a','aac','-ar','48000','-ac','2']
        for c in captions:
            cues.append(f'{len(cues)+1}\n{stamp(scene["start_frame"]+c["start_frame"])} --> {stamp(scene["start_frame"]+c["end_frame"])}\n{c["text"]}\n')
        part=out/f'part-{i}.mp4';parts.append(part)
        run(args+['-t',str(duration),'-c:v','libx264','-preset','ultrafast','-crf','25','-pix_fmt','yuv420p',str(part)])
    srt=out/'captions.srt';srt.write_text('\n'.join(cues),encoding='utf-8')
    # Generated safe relative filenames, never interpolate model text into shell/filter expressions.
    (out/'concat.txt').write_text(''.join(f"file 'part-{i}.mp4'\n" for i in range(len(parts))))
    name='video.mp4' if audio_manifest else 'silent-preview.mp4'
    subprocess.run(['ffmpeg','-y','-loglevel','error','-f','concat','-safe','1','-i','concat.txt',
                    '-vf',"subtitles=captions.srt:force_style='FontName=DejaVu Sans,FontSize=18,Alignment=2,MarginV=90'",
                    '-c:v','libx264','-preset','ultrafast','-crf','25','-pix_fmt','yuv420p','-c:a','aac','-movflags','+faststart',name],cwd=out,check=True)
    return out/name
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('plan',type=Path);p.add_argument('--out',type=Path,required=True);p.add_argument('--audio-manifest',type=Path);a=p.parse_args()
    plan=json.loads(a.plan.read_text())
    print(render(plan,a.out,json.loads(a.audio_manifest.read_text()) if a.audio_manifest else None))
