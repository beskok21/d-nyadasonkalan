import numpy as np, wave, json, glob
GAP=0.14; SR=22050
segs=[];t=0.0;out=[]
files=sorted(glob.glob('trim/*.wav'))
lines=open('lines.txt',encoding='utf8').read().strip().split('\n')
for i,f in enumerate(files):
    w=wave.open(f); x=np.frombuffer(w.readframes(w.getnframes()),np.int16)
    if i==16:  # end question after hard cut
        pad=int((54.55-t)*SR); out.append(np.zeros(pad,np.int16)); t=54.55
    d=len(x)/SR; segs.append(dict(i=i,start=round(t,3),end=round(t+d,3),text=lines[i]))
    out.append(x); t+=d
    if i<15: out.append(np.zeros(int(GAP*SR),np.int16)); t+=GAP
    elif i==15: pass
tot=60.0; y=np.concatenate(out); y=np.concatenate([y,np.zeros(int(tot*SR)-len(y),np.int16)])
w=wave.open('voice.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(y.tobytes()); w.close()
json.dump(segs,open('segs.json','w'),ensure_ascii=False,indent=1)
for s in segs: print(s)
