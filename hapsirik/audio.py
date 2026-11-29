import numpy as np, json, wave
SR=48000; N=SR*76; rng=np.random.default_rng(21)
L=json.load(open('timeline_lines.json')); SN=[L[i]['start'] for i in range(1,8)]
a1,a2,a3,a4,a5,a6,a7=SN; REW0,REW1,END=70.0,73.6,73.9
def add(buf,x,t,g=1.0):
    i=int(t*SR)
    if i<0 or i>=len(buf): return
    x=x[:len(buf)-i]; buf[i:i+len(x)]+=x*g
def noise(d): return rng.uniform(-1,1,int(d*SR))
def bp(x,lo,hi):
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); X[(f<lo)|(f>hi)]=0; return np.fft.irfft(X,len(x))
t_=lambda d: np.arange(int(d*SR))/SR
def env(d,a=0.05,r=0.4): tt=t_(d); return np.minimum(1,tt/a)*np.minimum(1,(d-tt)/r)
def boom(d=1.6,f=45): tt=t_(d); return (np.sin(2*np.pi*(f+60*np.exp(-tt*8))*tt)*np.exp(-tt*2.2)+bp(noise(d),30,500)*np.exp(-tt*3)*0.7)
def whoosh(d=0.6,lo=300,hi=3500):
    x=noise(d); n=len(x); out=np.zeros(n); w=1024
    for i in range(0,n-w,w//2):
        c=lo+(hi-lo)*(i/n); out[i:i+w]+=bp(x[i:i+w],c*0.6,c*1.4)*np.hanning(w)
    return out*np.sin(np.linspace(0,np.pi,n))**2
def tick(): d=0.04; return bp(noise(d),2500,7000)*np.exp(-t_(d)*120)
def thud(f=60,d=0.5,g=1.0): return (np.sin(2*np.pi*f*t_(d))*np.exp(-t_(d)*8)+bp(noise(d),40,400)*np.exp(-t_(d)*14)*0.6)*g
def pluck(f,d=0.3):
    n=int(SR*d); p=int(SR/f); b=rng.uniform(-1,1,p); out=np.zeros(n)
    for i in range(n): j=i%p; out[i]=b[j]; b[j]=0.4965*(b[j]+b[(j+1)%p])
    return out*np.exp(-np.arange(n)/SR*9)
def sneeze(k):   # air burst + nasal buzz, grows with k
    d=0.55+0.08*k; tt=t_(d); x=bp(noise(d),600,7000)*np.exp(-tt*(9-0.8*k))+0.4*bp(noise(d),200,1200)*np.exp(-tt*6)
    return x*(0.7+0.12*k)
# ---- music: gentle bouncy pluck groove; ducked out at space and just before each sneeze
music=np.zeros(N); beat=60/112; sc=[60,64,67,64,62,65,69,65]; k=0; t=0.0
mute=[(a-0.45,a+0.05) for a in SN]+[(a7+2.0,REW0),(REW0,REW1)]
while t<END-0.3:
    if not any(lo<t<hi for lo,hi in mute):
        n=sc[k%8]+(12 if (k//8)%2 else 0); add(music,pluck(2**((n-69)/12)*440,0.3),t,0.28)
        if k%2==0: add(music,thud(55,0.28,0.5),t,0.4)
    t+=beat/2; k+=1
sfx=np.zeros(N)
# sea ambience + gulls at the start
sea=bp(noise(15),60,700)*(0.5+0.5*np.sin(t_(15)*1.1)); add(sfx,sea*0.18,0.0)
for g in (1.0,6.5,12.2): add(sfx,bp(noise(0.5),1500,3500)*np.sin(np.linspace(0,np.pi,int(0.5*SR)))**2*np.sin(t_(0.5)*40),g,0.12)
# nose tickle: faint breath
add(sfx,bp(noise(0.6),800,3000)*env(0.6,0.2,0.3),0.7,0.12); add(sfx,bp(noise(0.6),800,3000)*env(0.6,0.2,0.3),1.55,0.14)
for k,a in enumerate(SN): add(sfx,sneeze(k),a+0.02,0.9)
add(sfx,whoosh(0.5,500,5000),a1+0.2,0.35)                                         # candle blown out
add(sfx,bp(noise(3.0),300,2200)*env(3.0,0.2,1.0)*(0.5+0.5*np.sin(t_(3.0)*40)),a2+0.1,0.45)   # curtain flapping
add(sfx,whoosh(1.4,300,3500),a2+0.8,0.5)
add(sfx,boom(1.4,70),a3+0.1,0.8); add(sfx,whoosh(1.8,200,2800),a3+0.35,0.5)       # roof
for i in range(18): add(sfx,bp(noise(0.06),500,3000)*np.exp(-t_(0.06)*40),a3+0.5+i*0.13,0.35)  # tiles
add(sfx,boom(2.6,55),a4+0.1,0.95); add(sfx,bp(noise(4.5),100,1500)*env(4.5,0.3,1.5),a4+0.3,0.5)   # neighbourhood wind
for i in range(10): add(sfx,thud(70-i*2,0.4,0.8),a4+0.8+i*0.28,0.4)
add(sfx,boom(3.2,48),a5+0.1,1.0)                                                  # city
for i in range(6): add(sfx,bp(noise(1.2),60,350)*np.sin(t_(1.2)*np.pi/1.2)*np.sin(2*np.pi*(70+i*15)*t_(1.2)),a5+0.6+i*0.55,0.5)  # steel groan
add(sfx,boom(4.0,36),a6+0.1,1.0)
add(sfx,bp(noise(6.0),60,1200)*env(6.0,1.0,2.0)*(0.7+0.3*np.sin(t_(6.0)*3)),a6+0.3,0.9)   # water wall roar
add(sfx,whoosh(2.5,200,4000),a6+0.5,0.4)
add(sfx,boom(4.5,30),a7+0.1,1.0)
for i in range(40): add(sfx,bp(noise(0.15),300,3500)*np.exp(-t_(0.15)*25),a7+0.5+i*0.09,0.3)  # planet crackle
add(sfx,bp(noise(5),30,300)*env(5,0.3,2.0),a7+0.3,0.6)
add(sfx,np.sin(2*np.pi*55*t_(6))*env(6,1.5,2.5)*0.05,a7+4.0,0.5)                  # space hum (almost silence)
add(sfx,bp(noise(0.9),2000,9000)*env(0.9,0.15,0.5)*np.sin(t_(0.9)*90),64.7,0.10)   # handkerchief rustle
add(sfx,bp(noise(1.0),1500,8000)*env(1.0,0.2,0.5),67.4,0.12)
# rewind: reversed sweep + tape ticks
rw=whoosh(3.6,6000,200); add(sfx,rw,REW0,0.55); add(sfx,np.sin(2*np.pi*(200+800*(t_(3.6)/3.6)**2)*t_(3.6))*env(3.6,0.1,0.3)*0.15,REW0,0.4)
for i in range(60): add(sfx,tick(),REW0+i*0.06,0.3)
add(sfx,pluck(440,0.8)*0.5,REW1,0.4)
add(sfx,thud(52,0.6,1.0),END,0.7)
for j,m in enumerate([69,72,76,81]): add(sfx,pluck(2**((m-69)/12)*440,0.9),END+0.12+j*0.14,0.3)
music=bp(music,30,3500); music/=max(1e-9,np.abs(music).max()); sfx/=max(1.0,np.abs(sfx).max())
def wr(p,x):
    x=np.clip(x,-1,1); w=wave.open(p,'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x*32767).astype('<i2').tobytes()); w.close()
wr('audio/music.wav',music*0.9); wr('audio/sfx.wav',sfx*0.9); print('ok')
