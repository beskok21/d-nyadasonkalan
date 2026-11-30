import numpy as np, json, wave
SR=48000; N=SR*60; rng=np.random.default_rng(31)
L=json.load(open('timeline_lines.json')); S=lambda i:L[i]['start']; E=lambda i:L[i]['end']; Wd=lambda i,k:L[i]['words'][k]['s']
END=55.1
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
QK=[(0.3,2.9),(S(1)+0.4,S(1)+3.6),(Wd(2,7)-0.15,Wd(2,7)+2.6),(Wd(7,0)+0.1,Wd(7,0)+1.9),(S(9)+0.25,S(9)+2.1),(S(10)-0.2,S(11)+0.9)]
tIso=Wd(2,5); tPads=Wd(4,7); tLead=Wd(7,6); tHit=S(9)+1.15; tTr=Wd(9,5)
# music: lofi pluck chords, calm, stops when the last line starts
music=np.zeros(N); beat=60/84; sc=[57,60,64,60,55,59,62,59]; k=0; t=0.0
while t<S(15)-0.2:
    n=sc[k%8]+(12 if (k//8)%2 else 0); add(music,pluck(2**((n-69)/12)*440,0.45),t,0.3)
    if k%2==0: add(music,thud(50,0.4,0.5),t,0.4)
    if k%4==2: add(music,bp(noise(0.06),5000,9000)*np.exp(-t_(0.06)*50),t,0.1)
    t+=beat/2; k+=1
sfx=np.zeros(N)
for a,b in QK:                                   # ground rumble + creaks for each quake
    d=b-a+0.6; r=bp(noise(d),25,180)*env(d,0.3,0.7)*(0.6+0.4*np.sin(t_(d)*2*np.pi*1.7)); add(sfx,r,a,0.9)
    add(sfx,bp(noise(d),200,900)*env(d,0.4,0.8)*0.25*(0.5+0.5*np.sin(t_(d)*2*np.pi*3.1)),a,0.5)
for a in (S(1)+0.3,Wd(2,3),Wd(4,1),Wd(4,5),tLead,S(9),tTr,S(11),S(12),S(14)): add(sfx,tick(),a,0.6)   # label ticks
add(sfx,whoosh(0.9,200,2500),tIso-0.1,0.4)                      # layer appears
for i in range(9): add(sfx,thud(90-i*3,0.25,0.8)*np.exp(-t_(0.25)*4),tPads+0.12*(i%4)+0.05,0.5)  # pads settle
add(sfx,bp(noise(0.5),400,1800)*np.exp(-t_(0.5)*7),S(6)+0.2,0.3)                                  # rubber squeeze
add(sfx,bell(880,1.6),tLead,0.35)                                                                  # lead core "tın"
add(sfx,boom(1.2,60),tHit,0.9); add(sfx,bp(noise(0.9),300,3500)*np.exp(-t_(0.9)*5),tHit,0.5)       # collision
add(sfx,bp(noise(1.6),50,350)*env(1.6,0.2,0.6),tTr,0.7)                                             # trench opens
for i in range(14): add(sfx,tick(),S(12)+0.6+i*0.22,0.3)                                           # time-lapse clock
add(sfx,whoosh(2.6,300,5000),S(12)+0.5,0.25)
add(sfx,bell(1175,2.0),S(14)+0.05,0.4); add(sfx,bell(1568,2.0),S(14)+0.18,0.3)                      # congratulations
add(sfx,thud(52,0.6,1.0),END,0.7)
music=bp(music,30,3500); music/=max(1e-9,np.abs(music).max()); sfx/=max(1.0,np.abs(sfx).max())
def wr(p,x):
    x=np.clip(x,-1,1); w=wave.open(p,'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x*32767).astype('<i2').tobytes()); w.close()
wr('audio/music.wav',music*0.9); wr('audio/sfx.wav',sfx*0.9); print('ok')
