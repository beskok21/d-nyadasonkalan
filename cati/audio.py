import numpy as np, json, wave
SR=48000; N=SR*60; rng=np.random.default_rng(31)
L=json.load(open('timeline_lines.json')); S=lambda i:L[i]['start']; E=lambda i:L[i]['end']; Wd=lambda i,k:L[i]['words'][k]['s']
END=S(16)-0.35
def add(buf,x,t,g=1.0):
    i=int(t*SR)
    if i<0 or i>=len(buf): return
    x=x[:len(buf)-i]; buf[i:i+len(x)]+=x*g
def noise(d): return rng.uniform(-1,1,int(d*SR))
def bp(x,lo,hi):
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); X[(f<lo)|(f>hi)]=0; return np.fft.irfft(X,len(x))
t_=lambda d: np.arange(int(d*SR))/SR
def env(d,a=0.05,r=0.4): tt=t_(d); return np.minimum(1,tt/a)*np.minimum(1,(d-tt)/r)
def thud(f=60,d=0.5,g=1.0): return (np.sin(2*np.pi*f*t_(d))*np.exp(-t_(d)*8)+bp(noise(d),40,400)*np.exp(-t_(d)*14)*0.6)*g
def boom(d=1.6,f=45): tt=t_(d); return (np.sin(2*np.pi*(f+60*np.exp(-tt*8))*tt)*np.exp(-tt*2.2)+bp(noise(d),30,500)*np.exp(-tt*3)*0.7)
def whoosh(d=0.6,lo=300,hi=3500):
    x=noise(d); n=len(x); out=np.zeros(n); w=1024
    for i in range(0,n-w,w//2):
        c=lo+(hi-lo)*(i/n); out[i:i+w]+=bp(x[i:i+w],c*0.6,c*1.4)*np.hanning(w)
    return out*np.sin(np.linspace(0,np.pi,n))**2
def tick(): d=0.05; return bp(noise(d),2200,7000)*np.exp(-t_(d)*110)
def pluck(f,d=0.3):
    n=int(SR*d); p=int(SR/f); b=rng.uniform(-1,1,p); out=np.zeros(n)
    for i in range(n): j=i%p; out[i]=b[j]; b[j]=0.4965*(b[j]+b[(j+1)%p])
    return out*np.exp(-np.arange(n)/SR*9)
def bell(f,d=1.4): tt=t_(d); return (np.sin(2*np.pi*f*tt)+0.4*np.sin(2*np.pi*f*2.4*tt))*np.exp(-tt*2.6)

T_WINTER,T_SUMMER2=40.55,49.8
T_FLATIN=7.55; T_TILES=S(5); T_LIFT=Wd(5,6)-0.3; T_UNDER=Wd(5,8); T_SETTLE=T_UNDER+1.9
T_FLASH=Wd(8,5); T_GUT=Wd(9,4)-0.1; T_PIPE=Wd(9,6); T_OUT=Wd(9,8)+0.3; T_ICE=Wd(12,2); T_MEMB=Wd(13,2)-0.1
def hiss(d,lo=2500,hi=9000): return bp(noise(d),lo,hi)
music=np.zeros(N); beat=60/84; sc=[57,60,64,60,55,59,62,59]; k=0; t=0.0
while t<S(16)-0.3:
    n=sc[k%8]+(12 if (k//8)%2 else 0); add(music,pluck(2**((n-69)/12)*440,0.45),t,0.3)
    if k%2==0: add(music,thud(50,0.4,0.5),t,0.4)
    if k%4==2: add(music,bp(noise(0.06),5000,9000)*np.exp(-t_(0.06)*50),t,0.1)
    t+=beat/2; k+=1
sfx=np.zeros(N)
# yagmur zemini (kis: daha yumusak)
rain=hiss(60,1800,9000)*0.05; w=np.ones(N); w[int(T_WINTER*SR):int(T_SUMMER2*SR)]=0.35; sfx+=rain*w
for i in range(500): add(sfx,tick()*0.5,rng.uniform(0.2,59),0.12)
for a in (0.3,3.9,8.6,Wd(2,4),17.7,T_UNDER,26.7,T_FLASH-0.3,S(9)+0.05,T_GUT-0.1,S(12)+0.1,Wd(12,8),S(14)-0.1,S(15)-0.05): add(sfx,tick(),a,0.6)   # etiket tiki
add(sfx,whoosh(0.6,300,3000),T_FLATIN,0.4); add(sfx,thud(80,0.4,0.8),T_FLATIN+0.5,0.5)           # cati kapanir
for r in range(15): add(sfx,thud(140+r*4,0.12,0.6)*np.exp(-t_(0.12)*8),T_TILES+0.07*r+0.3,0.28)  # kiremit
add(sfx,whoosh(1.4,200,2500),T_UNDER,0.35)                                                        # ortu serilir
add(sfx,thud(70,0.5,0.9),T_SETTLE,0.5)
add(sfx,bell(1319,1.3),T_FLASH,0.3); add(sfx,tick()*2.0,T_FLASH+0.05,0.7); add(sfx,tick()*2.0,T_FLASH+0.2,0.5)   # metal tik
add(sfx,whoosh(0.7,300,2500),T_GUT,0.35); add(sfx,thud(100,0.3,0.6),T_GUT+0.7,0.4)
add(sfx,whoosh(0.6,300,2000),T_PIPE,0.3)
add(sfx,bp(noise(4.2),600,3500)*env(4.2,0.3,0.8)*0.35,T_OUT,0.5)                                      # su akisi
add(sfx,bp(noise(0.35),500,2500)*np.exp(-t_(0.35)*9),S(10)+0.05,0.7)                                  # avuca su
for T in (T_WINTER,T_SUMMER2): add(sfx,whoosh(0.5,500,6000),T-0.25,0.4)
for i in range(12): add(sfx,bp(noise(0.08),3000,9000)*np.exp(-t_(0.08)*45),T_ICE+i*0.17,0.35)         # buz catirtisi
add(sfx,whoosh(1.2,300,2500),T_MEMB,0.3)
add(sfx,bell(1175,2.0),S(15)+0.05,0.4); add(sfx,bell(1568,2.0),S(15)+0.18,0.3)
add(sfx,thud(52,0.6,1.0),END,0.7)
music=bp(music,30,3500); music/=max(1e-9,np.abs(music).max()); sfx/=max(1.0,np.abs(sfx).max())
def wr(p,x):
    x=np.clip(x,-1,1); w=wave.open(p,'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x*32767).astype('<i2').tobytes()); w.close()
wr('audio/music.wav',music*0.9); wr('audio/sfx.wav',sfx*0.9); print('ok')
