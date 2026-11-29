import json,subprocess,numpy as np,wave
L=json.load(open('lines.json'))
slot={0:0.25,2:6.2,3:9.0,4:12.0,5:15.0,6:19.2,7:22.6,9:29.4,10:31.0,11:34.4,12:38.6,13:42.6,16:51.6,18:55.3}
SR=48000; buf=np.zeros(SR*60,np.float32); end=0; out=[]
for i,(sp,tx) in enumerate(L):
    w=wave.open(f'audio/seg/{i:02d}.wav'); x=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(np.float32)/32768
    s=max(slot.get(i,0),end+0.22); e=s+len(x)/SR
    buf[int(s*SR):int(s*SR)+len(x)]+=x; out.append(dict(i=i,sp=sp,text=tx,start=round(s,3),end=round(e,3))); end=e
w=wave.open('audio/voice.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(buf,-1,1)*32767).astype(np.int16).tobytes()); w.close()
import os; os.environ['HF_HUB_DISABLE_XET']='1'
from faster_whisper import WhisperModel
m=WhisperModel('small',compute_type='int8')
a16=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','audio/voice.wav','-ar','16000','-ac','1','-f','s16le','-'],capture_output=True).stdout,np.int16).astype(np.float32)/32768
words=[]
for o in out:
    st=max(0,int((o['start']-0.05)*16000)); en=int((o['end']+0.1)*16000)
    r,_=m.transcribe(a16[st:en],language='tr',word_timestamps=True,initial_prompt=o['text'])
    ws=[w for x in r for w in x.words]; sw=o['text'].split(); ok=len(ws)==len(sw)
    print(o['i'],o['sp'],o['start'],ok,' '.join(w.word.strip() for w in ws))
    o['words']=[]
    for k,t in enumerate(sw):
        if ok: a0,b0=st/16000+ws[k].start,st/16000+ws[k].end
        else: dd=o['end']-o['start']; a0=o['start']+dd*k/len(sw); b0=a0+dd/len(sw)
        o['words'].append(dict(w=t,s=round(a0,3),e=round(b0,3)))
json.dump(out,open('timeline_lines.json','w'),ensure_ascii=False,indent=0)
