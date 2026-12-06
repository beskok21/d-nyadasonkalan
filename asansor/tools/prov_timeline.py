# Geçici zaman çizelgesi (kelime sayısından). Gerçek ses bitince timing.py üzerine yazar.
import json
L=json.load(open('lines.json',encoding='utf8')); PB={2:0.4,3:0.9,4:0.7,9:0.4,12:0.4}; PIN={0:0.45}
t=0.08; out=[]
for i,(sp,tx) in enumerate(L):
    t+=PB.get(i,0); w=tx.split(); d=0.31*len(w)+PIN.get(i,0)+0.08; ws=[]
    for k,x in enumerate(w):
        a=t+(d-PIN.get(i,0))*k/len(w)+(PIN.get(i,0) if (i==0 and k>=2) else 0); ws.append(dict(w=x,s=round(a,3),e=round(a+0.28,3)))
    out.append(dict(i=i,src=i,sp=sp,text=tx,start=round(t,3),end=round(t+d,3),words=ws)); t+=d+0.12
print('son',t); json.dump(out,open('timeline_lines.json','w'),ensure_ascii=False,indent=0)
