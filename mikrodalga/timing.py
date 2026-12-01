"""audio/raw_NN.wav (omnivoice, 24 kHz) -> kırp -> tek doğrusal kazanç/konuşmacı -> sıralı zaman planı -> audio/voice.wav
+ faster-whisper kelime zamanları -> timeline_lines.json"""
import os, json, numpy as np, soundfile as sf, librosa
os.environ.setdefault('HF_HUB_DISABLE_XET','1'); os.environ.setdefault('HF_HOME','/home/user/d-nyadasonkalan/models/hf')
HERE=os.path.dirname(os.path.abspath(__file__)); os.chdir(HERE)
SR=48000; LAST_END_MAX=57.0
L=json.load(open('lines.json',encoding='utf8')); n=len(L)
def load(i):
    os.system(f'ffmpeg -nostdin -v error -y -i audio/el/l{i:02d}.mp3 -ac 1 -ar 48000 audio/el/w{i:02d}.wav')
    y,sr=sf.read(f'audio/el/w{i:02d}.wav'); y=y.astype(np.float32)
    if y.ndim>1: y=y.mean(1)
    y=librosa.resample(y,orig_sr=sr,target_sr=SR)
    thr=0.012*np.abs(y).max(); idx=np.where(np.abs(y)>thr)[0]
    return y[max(0,idx[0]-int(0.02*SR)):idx[-1]+int(0.08*SR)]
Y=[load(i) for i in range(n)]
rms=lambda ys: float(np.sqrt(np.mean(np.concatenate(ys)**2))); G={}
for sp in 'TU':
    ys=[Y[i] for i in range(n) if L[i][0]==sp]; G[sp]=0.075/rms(ys); pk=max(np.abs(y).max() for y in ys)*G[sp]; G[sp]*=min(1.0,0.89/pk)
Y=[Y[i]*G[L[i][0]] for i in range(n)]; dur=[len(y)/SR for y in Y]
# satırlar arası boşluk (görsel olay payı): L6 sonrası çatal taşıma + kıvılcım, L10 sonrası nesneler
GAPS=[0.55,0.7,0.35,0.55,0.35,0.5,1.9,0.35,0.35,0.5,0.55,0.35,0.4,0.35,0.4]
st=0.25; total=st+sum(dur)+sum(GAPS)
if total>LAST_END_MAX:
    k=(LAST_END_MAX-st-sum(dur))/sum(GAPS); GAPS=[g*max(k,0.3) for g in GAPS]
print('konuşma toplam %.1f sn, boşluk toplam %.1f'%(sum(dur),sum(GAPS)))
out=[]; t=st; buf=np.zeros(SR*62,np.float32)
for i in range(n):
    s0=int(t*SR); buf[s0:s0+len(Y[i])]+=Y[i]
    out.append(dict(i=i,sp=L[i][0],text=L[i][1],start=round(t,3),end=round(t+dur[i],3)))
    t+=dur[i]+(GAPS[i] if i<len(GAPS) else 0)
print('son konuşma sonu %.2f sn'%out[-1]['end'])
sf.write('audio/voice.wav',np.clip(buf,-1,1),SR,subtype='PCM_16')
from faster_whisper import WhisperModel
wh=WhisperModel('small',compute_type='int8'); a16=librosa.resample(buf,orig_sr=SR,target_sr=16000)
for o in out:
    s=max(0,int((o['start']-0.05)*16000)); e=int((o['end']+0.1)*16000)
    r,_=wh.transcribe(a16[s:e],language='tr',word_timestamps=True,initial_prompt=o['text'])
    ws=[w for x in r for w in x.words]; sw=o['text'].split(); ok=len(ws)==len(sw); o['words']=[]
    for k,w in enumerate(sw):
        if ok: a0,b0=s/16000+ws[k].start,s/16000+ws[k].end
        else: dd=o['end']-o['start']; a0=o['start']+dd*k/len(sw); b0=a0+dd/len(sw)
        o['words'].append(dict(w=w,s=round(a0,3),e=round(b0,3)))
    print(o['i'],o['sp'],o['start'],o['end'],'whisper-eşleşme' if ok else 'eşit-bölme')
json.dump(out,open('timeline_lines.json','w'),ensure_ascii=False,indent=0)
