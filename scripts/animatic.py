from pathlib import Path
import subprocess as sub,tempfile,json
root=Path(__file__).resolve().parents[1]/'studio'
frames='f4594fbf736c9690 4fd8d83ce0f02562 065da9a804db0bf8 903c7da8982ee0ff ac3a1a80d1e841a1 c1a25f6283b60031'.split()
dialogue=[(22,'Samantha','Why is this watch ticking again?'),(32,'Daniel',"It hasn't ticked in seven years."),(40,'Samantha','I waited for that last train until dawn. Where did you go?'),(45,'Daniel','I got on that train. When I stepped off, you were right here.'),(51,'Samantha','Remember what I told you when I gave you this watch?'),(56,'Daniel','If you get lost, follow the ticking.')]
def ff(*args): sub.run(['ffmpeg','-loglevel','error','-y',*args],check=True)
with tempfile.TemporaryDirectory() as tmp:
 d=Path(tmp)
 for i,k in enumerate(frames):
  for j in range(9):
   x=int((j%3+.5)*1376/3)-72
   y=(j//3)*256+1
   ff('-i',root/f'art/{k}.png','-vf',f'crop=142:254:{x}:{y},scale=540:960:flags=lanczos,setsar=1','-frames:v','1',d/f'{i*9+j:02}.png')
 a=[]; filters=['[1:a]highpass=f=400,lowpass=f=4800,volume=0.08[bg]']
 vtt='WEBVTT\n\n'
 for i,(t,v,s) in enumerate(dialogue):
  f=d/f'{i}.aiff'
  sub.run(['say','-v',v,'-r','162','-o',str(f),s],check=True)
  a+=['-i',f];filters.append(f'[{i+2}:a]adelay={t*1000}:all=1,volume=1.4[s{i}]')
  vtt+=f'00:00:{t:02}.000 --> 00:00:{min(t+4,59):02}.900\n{s}\n\n'
 (root/'en.vtt').write_text(vtt)
 filters+=['[bg]'+''.join(f'[s{i}]' for i in range(len(dialogue)))+'amix=inputs=7:duration=first:normalize=0,alimiter=limit=0.9[sound]']
 ff('-framerate','9/10','-i',d/'%02d.png','-f','lavfi','-i','anoisesrc=color=pink:duration=60:sample_rate=44100',*a,'-filter_complex',';'.join(filters),'-map','0:v','-map','[sound]','-vf','fps=24','-pix_fmt','yuv420p','-c:v','libx264','-crf','22','-c:a','aac','-b:a','96k','-movflags','+faststart','-t','60',root/'echo.mp4')
 ff('-i',root/'echo.mp4','-vn','-c:a','copy',root/'echo.m4a')
