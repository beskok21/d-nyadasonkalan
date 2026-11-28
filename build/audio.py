import numpy as np, json, wave
SR=48000; N=SR*60
rng=np.random.default_rng(1)
segs=json.load(open('segs.json')); words=json.load(open('words.json'))
starts=[0.0]+[segs[i]['start']-0.07 for i in range(1,16)]
_m=json.load(open('meta.json')); END=_m['END']; CARD=_m['CARD']
def add(buf,x,t,g=1.0):
    i=int(t*SR); x=x[:max(0,len(buf)-i)]; buf[i:i+len(x)]+=x*g
def pluck(f,dur=0.6,damp=0.996):
    n=int(SR*dur); p=int(SR/f); b=rng.uniform(-1,1,p); out=np.zeros(n)
    for k in range(n):
        out[k]=b[k%p]; b[k%p]=damp*0.5*(b[k%p]+b[(k+1)%p])
    return out*np.exp(-np.arange(n)/SR*5)
def ks(f,dur=0.5):  # fast vectorised-ish pluck
    return pluck(f,dur,0.994)
def nf(m): return 440*2**((m-69)/12)
music=np.zeros(N)
bpm=96; e=60/bpm/2
prog=[[57,60,64],[53,57,60],[48,52,55],[55,59,62]]  # Am F C G
cache={}
def P(m,d=0.45):
    if (m,d) not in cache: cache[(m,d)]=ks(nf(m),d)
    return cache[(m,d)]
t=0.0; k=0
pat=[0,1,2,1,2,1,0,2]
while t<END-0.05:
    ch=prog[(k//8)%4]
    note=ch[pat[k%8]]+12
    add(music,P(note),t,0.32)
    if k%8==0: add(music,P(ch[0]-12,0.9),t,0.45)
    if k%2==1:
        n=int(0.03*SR); hh=rng.uniform(-1,1,n)*np.exp(-np.arange(n)/SR*150); hh=np.diff(hh,prepend=0)
        add(music,hh,t,0.08)
    t+=e; k+=1
# pad
tt=np.arange(N)/SR
pad=np.zeros(N)
for bar in range(int(END/(e*8))+1):
    ch=prog[bar%4]; a=bar*e*8; b=min(a+e*8,END)
    i0,i1=int(a*SR),int(b*SR); seg=tt[i0:i1]-a
    env=np.minimum(1,seg/0.4)*np.minimum(1,(b-a-seg)/0.4)
    for m in ch: pad[i0:i1]+=np.sin(2*np.pi*nf(m)*tt[i0:i1])*env*0.035
music+=pad
# end screen motif
for j,m in enumerate([69,72,76,74, 69,72]):
    add(music,P(m,0.5),END+0.25+j*0.4,0.35)
add(music,P(45,1.2),END+0.05,0.5)
for j,m in enumerate([57,64,69,72,76]): add(music,P(m,1.2),CARD+0.05+j*0.06,0.3)
tb0=[w for w in words if w['w'].startswith('Tebrikler')][0]['s']
i0=int((tb0-0.15)*SR); i1=int(END*SR); music[i0-int(0.25*SR):i0]*=np.linspace(1,0,int(0.25*SR)); music[i0:i1]=0
# fade end
fe=int(59.3*SR); music[fe:]*=np.linspace(1,0,N-fe)

sfx=np.zeros(N)
def noise(d): return rng.uniform(-1,1,int(d*SR))
def bp(x,lo,hi):
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); X[(f<lo)|(f>hi)]=0; return np.fft.irfft(X,len(x))
def whoosh(d=0.4):
    x=noise(d); n=len(x); out=np.zeros(n); w=1024
    for i in range(0,n-w,w//2):
        c=300+3000*(i/n); out[i:i+w]+=bp(x[i:i+w],c*0.6,c*1.4)*np.hanning(w)
    return out*np.sin(np.linspace(0,np.pi,n))**2
def ping(f,d=0.25,dec=18):
    t=np.arange(int(d*SR))/SR; return np.sin(2*np.pi*f*t)*np.exp(-t*dec)
def drip():
    t=np.arange(int(0.12*SR))/SR; f=1400*np.exp(-t*12); return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*30)
W=whoosh()
for s in starts[1:]: add(sfx,W,s-0.3,0.25)
# flies
t0=np.arange(int(3.0*SR))/SR
buzz=np.sign(np.sin(2*np.pi*(210+15*np.sin(2*np.pi*3*t0))*t0))*(0.5+0.5*np.sin(2*np.pi*7*t0))
add(sfx,bp(buzz,150,2500)*np.minimum(1,t0/0.3)*np.minimum(1,(3-t0)/0.3),0,0.05)
# shovel/basket thumps
add(sfx,ping(90,0.3,12),starts[1]+0.1+ (2.58*0.75),0.5)
# saw
d5=starts[6]-starts[5]
for i in range(int(d5*0.6/0.11)):
    add(sfx,bp(noise(0.09),1500,5000)*np.hanning(int(0.09*SR)),starts[5]+i*0.11,0.12)
# pit dig
for i in range(4): add(sfx,bp(noise(0.12),100,900)*np.hanning(int(0.12*SR)),starts[6]+1.6+i*0.5,0.3)
# sawdust shhh
d7=starts[8]-starts[7]
x=bp(noise(d7*0.6),2000,8000); x*=np.hanning(len(x)); add(sfx,x,starts[7]+0.1,0.06)
add(sfx,ping(120,0.35,10),starts[7]+d7*0.85,0.5)
# drips
for i in range(14): add(sfx,drip(),starts[10]+0.15+i*0.25+rng.uniform(0,0.1),0.25)
# door close thunk
d12=starts[13]-starts[12]
add(sfx,ping(70,0.4,14)+bp(noise(0.4),60,400)*np.exp(-np.arange(int(0.4*SR))/SR*20),starts[12]+d12*0.45,0.6)
# coins
d13=starts[14]-starts[13]
for i in range(6): add(sfx,ping(2600+i*120,0.3,14)+ping(3900,0.3,20)*0.5,starts[13]+d13*0.55+i*0.22,0.12)
# compressor + hiss
d14=starts[15]-starts[14]
t1=np.arange(int(d14*0.4*SR))/SR; motor=np.sin(2*np.pi*55*t1)*0.5+np.sign(np.sin(2*np.pi*110*t1))*0.1
add(sfx,motor*np.hanning(len(t1)),starts[14]+0.2,0.12)
x=bp(noise(1.4),3000,10000)*np.exp(-np.arange(int(1.4*SR))/SR*2); add(sfx,x,starts[14]+d14*0.5,0.18)
# ding at Tebrikler
tb=[w for w in words if w['w'].startswith('Tebrikler')][0]['s']
for j,f in enumerate([1046,1318,1568,2093]): add(sfx,ping(f,1.2,4),tb+j*0.07,0.12)
# end screen hit + pops
add(sfx,ping(55,0.5,8)+bp(noise(0.5),40,300)*np.exp(-np.arange(int(0.5*SR))/SR*15),END,0.7)
for k in range(2): add(sfx,ping(880+k*330,0.12,30),END+0.4+k*0.15,0.25)
def wr(fn,x):
    x=np.clip(x,-1,1); w=wave.open(fn,'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x*32767).astype(np.int16).tobytes()); w.close()
music/=np.abs(music).max()+1e-9; sfx/=max(1,np.abs(sfx).max())
wr('music.wav',music*0.9); wr('sfx.wav',sfx)
print('ok')
