import numpy as np, json, wave
SR=48000; N=SR*60; rng=np.random.default_rng(7)
L=json.load(open('timeline_lines.json')); S=lambda i:L[i]['start']; E=lambda i:L[i]['end']; Wd=lambda i,k:L[i]['words'][k]['s']
END=57.0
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
def tick(): d=0.05; return bp(noise(d),2200,7000)*np.exp(-t_(d)*110)
def click(): d=0.06; return (bp(noise(d),800,4000)*np.exp(-t_(d)*90)+np.sin(2*np.pi*1800*t_(d))*np.exp(-t_(d)*120)*0.5)
def pluck(f,d=0.3):
    n=int(SR*d); p=int(SR/f); b=rng.uniform(-1,1,p); out=np.zeros(n)
    for i in range(n): j=i%p; out[i]=b[j]; b[j]=0.4965*(b[j]+b[(j+1)%p])
    return out*np.exp(-np.arange(n)/SR*9)
def whoosh(d=0.6,lo=300,hi=3500):
    x=noise(d); n=len(x); out=np.zeros(n); w=1024
    for i in range(0,n-w,w//2):
        c=lo+(hi-lo)*(i/n); out[i:i+w]+=bp(x[i:i+w],c*0.6,c*1.4)*np.hanning(w)
    return out*np.sin(np.linspace(0,np.pi,n))**2
def crackle(d,dens=40):
    out=np.zeros(int(d*SR))
    for _ in range(int(d*dens)):
        k=rng.uniform(0,d-0.06); out[int(k*SR):int(k*SR)+int(0.05*SR)]+=bp(noise(0.05),1500,9000)*np.exp(-t_(0.05)*70)*rng.uniform(0.4,1)
    return out
def hum(d,f=100): tt=t_(d); return (np.sin(2*np.pi*f*tt)+0.5*np.sin(2*np.pi*f*2*tt)+0.25*np.sin(2*np.pi*f*3*tt))*env(d,0.3,0.4)*0.35
# olay zamanları (film.js ile aynı)
T_OPEN1,T_CLOSE1,T_OPEN2,T_CLOSE2,T_START=7.6,18.0,24.3,27.0,28.05
T_SPARK=S(7)+0.05; T_W1=S(3)+0.15
sfx=np.zeros(N)
for a in (S(0),S(1),S(2),S(3),S(4),S(5),S(6),S(8),S(9),S(10),S(11),S(12)): add(sfx,tick(),a+0.1,0.5)   # etiket tiki
add(sfx,thud(90,0.35,0.9),5.2,0.5)                           # Usta tezgaha iner
for k in range(4): add(sfx,thud(150,0.08,0.7),5.3+0.5+k*0.28,0.18)    # adimlar
add(sfx,click(),T_OPEN1-0.1,0.6); add(sfx,whoosh(0.5,200,1500),T_OPEN1,0.3); add(sfx,thud(70,0.3,0.8),T_OPEN1+0.8,0.4)   # kapak acilir
add(sfx,whoosh(0.9,200,900),8.5,0.35)                                                   # kamera iceri
for T in (T_W1+0.0,T_W1+1.5,T_W1+3.0): add(sfx,whoosh(0.8,500,2500),T,0.18)             # dalga halkalari
add(sfx,whoosh(0.7,300,2500),T_CLOSE1,0.3); add(sfx,thud(80,0.3,0.9),T_CLOSE1+0.85,0.55)
add(sfx,click(),T_OPEN2-0.1,0.6); add(sfx,thud(70,0.3,0.8),T_OPEN2+0.8,0.4)
for t in (25.1,25.9,26.35): add(sfx,tick()*2.0,t,0.4)                                     # catal tikirtisi
add(sfx,thud(100,0.2,0.6),26.9,0.4); add(sfx,thud(80,0.3,0.9),T_CLOSE2+0.85,0.55)        # kapak kapanir
add(sfx,click()*2,T_START-0.1,0.7); add(sfx,click(),T_START+0.1,0.4)                      # baslat tusu
add(sfx,hum(T_W1+0.0-T_W1+(S(10)-T_START-0.2),100),T_START+0.2,0.25)                       # fırın vizilti
add(sfx,crackle(S(10)-T_SPARK-0.1,55),T_SPARK,0.9)                                         # kivilcim citirtisi
add(sfx,thud(60,0.6,1.0),T_SPARK,0.6)
Wd10=[Wd(10,1),Wd(10,3)]; add(sfx,crackle(Wd10[1]-Wd10[0],60),Wd10[0],0.8); add(sfx,crackle(Wd(10,7)-Wd10[1],60),Wd10[1],0.8)   # folyo, yaldiz
add(sfx,hum(2.0,70),Wd(10,7),0.2)                                                          # kalin kap: sessiz vizilti
add(sfx,whoosh(0.3,1000,6000),S(11)-0.2,0.4)                                               # flash
add(sfx,hum(5.0,110),S(11)+0.1,0.22)
Tr=Wd(12,4); add(sfx,hum(4.0,160)*np.linspace(0.3,1.0,int(4.0*SR)),Tr,0.3)                  # magnetron zorlanir
add(sfx,thud(48,0.8,1.0),Tr+0.1,0.5)
add(sfx,tick()*2,S(13)+0.1,0.5); add(sfx,thud(60,0.4,0.6),S(15)+0.8,0.4)
add(sfx,whoosh(0.4,500,3000),END-0.05,0.3)                                                 # son kart
# muzik: sicak lo-fi mutfak ezgisi; kivilcim (T_SPARK..S(10)) ve final sahnelerinde kisilir, son replikte durur
music=np.zeros(N); beat=60/78; sc=[57,60,64,60,55,59,62,59]; k=0; t=0.0; STOP=E(15)+0.1
while t<STOP:
    n=sc[k%8]+(12 if (k//8)%2 else 0); add(music,pluck(2**((n-69)/12)*440,0.5),t,0.28)
    if k%2==0: add(music,thud(55,0.4,0.5),t,0.35)
    if k%4==2: add(music,bp(noise(0.06),5000,9000)*np.exp(-t_(0.06)*50),t,0.08)
    t+=beat/2; k+=1
duck=np.ones(N); 
def dip(a,b,g,f=0.3):
    for i in range(int(a*SR),min(N,int(b*SR))): pass
    idx=np.arange(N)/SR; m=np.clip((idx-a)/f,0,1)*np.clip((b-idx)/f,0,1); duck[:]=np.minimum(duck,1-(1-g)*m)
dip(T_SPARK-0.1,S(10)-0.3,0.3); dip(S(11),E(12),0.45); dip(S(14),STOP,0.4,0.2)
music=bp(music,30,3500)*duck; music/=max(1e-9,np.abs(music).max()); sfx/=max(1.0,np.abs(sfx).max())
def wr(p,x):
    x=np.clip(x,-1,1); w=wave.open(p,'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x*32767).astype('<i2').tobytes()); w.close()
wr('audio/music.wav',music*0.9); wr('audio/sfx.wav',sfx*0.9); print('ok')
