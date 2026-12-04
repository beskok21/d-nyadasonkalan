"""audio/el/lNN.mp3 (ElevenLabs) -> kırp -> tek doğrusal kazanç -> sıralı zaman planı -> audio/voice.wav
+ faster-whisper kelime zamanları -> timeline_lines.json. Hız: ffmpeg atempo=1.15 (perde korunur), EQ yok."""
import os, json, numpy as np, soundfile as sf, librosa
os.environ.setdefault('HF_HUB_DISABLE_XET','1'); os.environ.setdefault('HF_HOME','/home/user/d-nyadasonkalan/models/hf')
HERE=os.path.dirname(os.path.abspath(__file__)); os.chdir(HERE)
SR=48000; GAP=0.12; START=0.08
L=json.load(open('lines.json',encoding='utf8')); n=len(L)
def load(i):
    os.system(f'ffmpeg -nostdin -v error -y -i audio/el/l{i:02d}.mp3 -af atempo=1.15 -ac 1 -ar 48000 audio/el/w{i:02d}.wav')
    y,sr=sf.read(f'audio/el/w{i:02d}.wav'); y=y.astype(np.float32)
    if y.ndim>1: y=y.mean(1)
    thr=0.012*np.abs(y).max(); idx=np.where(np.abs(y)>thr)[0]
    return y[max(0,idx[0]-int(0.015*SR)):idx[-1]+int(0.06*SR)]
Y=[load(i) for i in range(n)]
rms=float(np.sqrt(np.mean(np.concatenate(Y)**2))); g=0.075/rms; pk=max(np.abs(y).max() for y in Y)*g; g*=min(1.0,0.89/pk)
Y=[y*g for y in Y]; dur=[len(y)/SR for y in Y]
out=[]; t=START; buf=np.zeros(SR*60,np.float32)
for i in range(n):
    s0=int(t*SR); buf[s0:s0+len(Y[i])]+=Y[i]
    out.append(dict(i=i,sp='T',text=L[i][1],tts=L[i][2],start=round(t,3),end=round(t+dur[i],3))); t+=dur[i]+GAP
words=sum(len(L[i][1].split()) for i in range(n)); sp=out[-1]['end']-out[0]['start']
print('konuşma toplam %.2f sn (kenar kırpılı), %d kelime, %.2f kelime/sn, son konuşma sonu %.2f sn'%(sum(dur),words,words/sp,out[-1]['end']))
sf.write('audio/voice.wav',np.clip(buf,-1,1),SR,subtype='PCM_16')
from faster_whisper import WhisperModel
wh=WhisperModel('small',compute_type='int8'); a16=librosa.resample(buf,orig_sr=SR,target_sr=16000)
for o in out:
    s=max(0,int((o['start']-0.05)*16000)); e=int((o['end']+0.1)*16000)
    r,_=wh.transcribe(a16[s:e],language='tr',word_timestamps=True,initial_prompt=o['tts'])
    ws=[w for x in r for w in x.words]; sw=o['text'].split(); ok=len(ws)==len(sw); o['words']=[]
    for k,w in enumerate(sw):
        if ok: a0,b0=s/16000+ws[k].start,s/16000+ws[k].end
        else: dd=o['end']-o['start']; a0=o['start']+dd*k/len(sw); b0=a0+dd/len(sw)
        o['words'].append(dict(w=w,s=round(a0,3),e=round(b0,3)))
    print(o['i'],o['start'],o['end'],'whisper-eşleşme' if ok else 'eşit-bölme')
json.dump(out,open('timeline_lines.json','w'),ensure_ascii=False,indent=0)
# sessizlik: cümle arası boşluk
print('cümle arası boşluk: %.2f sn'%GAP)
