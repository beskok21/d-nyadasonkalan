"""audio/el/lNN.(mp3|wav) -> kırp -> atempo -> konuşmacı başına RMS eşitle -> sıralı zaman planı -> audio/voice.wav + faster-whisper kelime zamanları -> timeline_lines.json
Kullanım: python timing.py [ATEMPO] [DROP,...]"""
import os, sys, json, numpy as np, soundfile as sf, librosa
os.environ.setdefault('HF_HUB_DISABLE_XET','1'); os.environ.setdefault('HF_HOME','/home/user/d-nyadasonkalan/models/hf')
os.chdir(os.path.dirname(os.path.abspath(__file__)))
SR=48000; GAP=0.12; START=0.08
PB={2:0.35,3:0.8,4:0.5,9:0.3,12:0.35}   # eylem anları için satır öncesi ek sessizlik (kopma, düşme, geri sarma, sıçrama)
PAUSE_IN={0:0.45}                      # satır içi: KÜT anı (halat koptu | ama neden düşmüyoruz)
AT=float(sys.argv[1]) if len(sys.argv)>1 else 1.25; DROP=[int(x) for x in sys.argv[2].split(',')] if len(sys.argv)>2 and sys.argv[2] else []
ALL=json.load(open('lines.json',encoding='utf8')); idx=[i for i in range(len(ALL)) if i not in DROP]
def load(i):
    src=f'audio/el/l{i:02d}.wav' if os.path.exists(f'audio/el/l{i:02d}.wav') else f'audio/el/l{i:02d}.mp3'
    sp=ALL[i][0]; at=AT*(1.0 if os.path.exists(f'audio/el/l{i:02d}.wav') else 1.0)
    os.system(f'ffmpeg -nostdin -v error -y -i {src} -af atempo={at} -ac 1 -ar {SR} audio/el/w{i:02d}.wav')
    y,sr=sf.read(f'audio/el/w{i:02d}.wav'); y=y.astype(np.float32)
    if y.ndim>1: y=y.mean(1)
    thr=0.012*np.abs(y).max(); ii=np.where(np.abs(y)>thr)[0]
    y=y[max(0,ii[0]-int(0.015*SR)):ii[-1]+int(0.06*SR)]
    if i in PAUSE_IN:                                  # en uzun iç sessizliğin ortasına boşluk ekle
        w=int(0.03*SR); e=np.convolve(np.abs(y),np.ones(w)/w,'same'); q=e<0.02*np.abs(y).max(); best=(0,0); st=None
        for k in range(int(0.15*SR),len(y)-int(0.15*SR)):
            if q[k] and st is None: st=k
            if (not q[k] or k==len(y)-int(0.15*SR)-1) and st is not None:
                if k-st>best[1]-best[0]: best=(st,k)
                st=None
        mid=(best[0]+best[1])//2; y=np.concatenate([y[:mid],np.zeros(int(PAUSE_IN[i]*SR),np.float32),y[mid:]]); print('iç boşluk satır',i,'konum %.2f sn'%(mid/SR))
    return y
Y={i:load(i) for i in idx}
# konuşmacı başına RMS eşitle (T ve B aynı yüksekliğe), sonra tek doğrusal kazanç
rms={sp:np.sqrt(np.mean(np.concatenate([Y[i] for i in idx if ALL[i][0]==sp])**2)) for sp in 'TA'}
g={sp:0.075/rms[sp] for sp in 'TA'}; pk=max(np.abs(Y[i]).max()*g[ALL[i][0]] for i in idx); lim=min(1.0,0.89/pk)
Y={i:Y[i]*g[ALL[i][0]]*lim for i in idx}; dur={i:len(Y[i])/SR for i in idx}
out=[]; t=START; buf=np.zeros(SR*60,np.float32)
for k,i in enumerate(idx):
    t+=PB.get(i,0); s0=int(t*SR); buf[s0:s0+len(Y[i])]+=Y[i]
    out.append(dict(i=k,src=i,sp=ALL[i][0],text=ALL[i][1],start=round(t,3),end=round(t+dur[i],3))); t+=dur[i]+GAP
words=sum(len(ALL[i][1].split()) for i in idx); sp=out[-1]['end']-out[0]['start']
print('konuşma %.2f sn, %d kelime, %.2f kelime/sn (boşluklar dahil), son konuşma sonu %.2f sn'%(sum(dur.values()),words,words/sp,out[-1]['end']))
sf.write('audio/voice.wav',np.clip(buf,-1,1),SR,subtype='PCM_16')
# konuşmacıya göre ayrı kanal (altyazı/animasyon zamanlaması için dosya, ses karışımı voice.wav)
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
