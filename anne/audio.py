import numpy as np, json, wave
SR=48000; N=SR*68; rng=np.random.default_rng(11)
L=json.load(open('timeline_lines.json')); S=lambda i:L[i]['start']; E=lambda i:L[i]['end']
END=65.6
def add(buf,x,t,g=1.0):
    i=int(t*SR)
    if i<0 or i>=len(buf): return
    x=x[:len(buf)-i]; buf[i:i+len(x)]+=x*g
def noise(d): return rng.uniform(-1,1,int(d*SR))
def bp(x,lo,hi):
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); X[(f<lo)|(f>hi)]=0; return np.fft.irfft(X,len(x))
t_=lambda d: np.arange(int(d*SR))/SR
def thud(f=60,d=0.6,g=1.0): return (np.sin(2*np.pi*f*t_(d))*np.exp(-t_(d)*7)+bp(noise(d),40,300)*np.exp(-t_(d)*12)*0.6)*g
def boom(d=1.6,f=45): tt=t_(d); return (np.sin(2*np.pi*(f+60*np.exp(-tt*8))*tt)*np.exp(-tt*2.2)+bp(noise(d),30,500)*np.exp(-tt*3)*0.7)
def whoosh(d=0.6,lo=300,hi=3500):
    x=noise(d); n=len(x); out=np.zeros(n); w=1024
    for i in range(0,n-w,w//2):
        c=lo+(hi-lo)*(i/n); out[i:i+w]+=bp(x[i:i+w],c*0.6,c*1.4)*np.hanning(w)
    return out*np.sin(np.linspace(0,np.pi,n))**2
def glass(d=0.9): x=bp(noise(d),3000,9000)*np.exp(-t_(d)*7); return x*(0.6+0.4*np.sign(np.sin(t_(d)*190)))
def tick(): d=0.04; return bp(noise(d),2500,7000)*np.exp(-t_(d)*120)
def pluck(f,d=0.3):
    n=int(SR*d); p=int(SR/f); b=rng.uniform(-1,1,p); out=np.zeros(n)
    for i in range(n): j=i%p; out[i]=b[j]; b[j]=0.4965*(b[j]+b[(j+1)%p])
    return out*np.exp(-np.arange(n)/SR*9)
# ---- music: bouncy pluck groove, 124 bpm, goes silent in space, comes back
music=np.zeros(N); beat=60/124; sc=[57,60,64,60,57,64,67,64]
k=0; t=0.0
while t<END-0.3:
    muted=(S(15)-0.1<t<S(16)-0.1)
    if not muted:
        n=sc[k%8]+(12 if (k//8)%2 else 0); add(music,pluck(2**((n-69)/12)*440,0.28),t,0.30)
        if k%2==0: add(music,thud(55,0.28,0.55),t,0.45)
        if k%4==2: add(music,bp(noise(0.08),4000,9000)*np.exp(-t_(0.08)*40),t,0.12)
    t+=beat/2; k+=1
# ---- vacuum hum under Anne until she hears
hum=np.zeros(N); a,b=0.0,S(16)-0.15; n=int((b-a)*SR); tt=np.arange(n)/SR
h=(np.sin(2*np.pi*95*tt)+0.6*np.sin(2*np.pi*190*tt)+0.3*np.sin(2*np.pi*310*tt))*0.5+bp(noise(n/SR),400,2500)*0.5
h*=np.minimum(1,tt/0.3)*np.minimum(1,(b-a-tt)/0.2)*(1.0*np.where(tt>S(1),0.5,1.0)); hum[:n]=h
sfx=np.zeros(N)
# kamera: cat, mobilya, cam, tavan, ...
add(sfx,whoosh(0.4,800,3000),S(1)+0.1,0.3)                                   # cat bolts
add(sfx,thud(80,0.35,0.9),S(2)+0.15,0.7); add(sfx,glass(0.5)*0.4,S(2)+0.7,0.3)   # poster falls
for k in range(3): add(sfx,thud(70,0.3,0.8),S(3)+0.2+k*0.18,0.5)
add(sfx,glass(1.0),S(5)+0.25,0.8)                                            # windows
for k in range(6): add(sfx,glass(0.4)*0.5,S(5)+0.5+k*0.2,0.4)
for k in range(8): add(sfx,tick(),S(7)+k*0.12,0.4)                           # crowd chatter ticks
add(sfx,bp(noise(4.0),300,2200)*np.sin(np.linspace(0,np.pi,4*SR))*0.25,S(4)+0.5,0.25)   # crowd murmur swell
add(sfx,boom(1.4,60),S(10)+0.15,0.8); add(sfx,bp(noise(1.6),80,1200)*np.exp(-t_(1.6)*2)*0.6,S(10)+0.35,0.6)
add(sfx,whoosh(1.6,200,2200),S(10)+0.5,0.5)                                  # roof
# helicopter rotor: thumps
for k in range(int((S(12)-S(11)+1.3)/0.12)): add(sfx,bp(noise(0.05),80,400)*np.exp(-t_(0.05)*60),S(11)-1.3+k*0.12,0.25)
add(sfx,boom(2.2,50),S(12)+0.15,0.9); add(sfx,whoosh(2.0,100,2500),S(12)+0.3,0.5)
add(sfx,boom(3.8,38),S(13)+0.15,1.0)
for k in range(4): add(sfx,boom(1.6,48+k*4),S(13)+0.6+k*0.8,0.55)           # towers/forest/mountains
add(sfx,bp(noise(3.0),30,400)*np.sin(np.linspace(0,np.pi,3*SR))*0.9,S(13)+0.3,0.6)
add(sfx,boom(1.5,70),S(14)+0.12,0.8)
# space: near silence, only a faint high tone; then ring
add(sfx,np.sin(2*np.pi*880*t_(1.6))*np.sin(np.linspace(0,np.pi,int(1.6*SR)))*0.08,S(15)+1.0,0.5)
add(sfx,whoosh(1.2,300,5000),S(15)+1.0,0.3)
add(sfx,thud(55,0.5,1.0),S(16)-0.2,0.8)
add(sfx,boom(3.0,34),S(19)+0.15,1.0); add(sfx,whoosh(1.4,200,6000),S(19)+0.3,0.6)  # everything gone
add(sfx,pluck(440,0.8)*0.5,S(20)+0.1,0.35)
add(sfx,np.sin(2*np.pi*660*t_(1.2))*np.exp(-t_(1.2)*3)*0.3,S(21)+0.2,0.25)
add(sfx,thud(52,0.6,1.0),END,0.7)
for j,m in enumerate([69,72,76,81]): add(sfx,pluck(2**((m-69)/12)*440,0.9),END+0.12+j*0.14,0.3)
music=bp(music,30,3500); music/=max(1e-9,np.abs(music).max()); sfx/=max(1.0,np.abs(sfx).max()); hum/=max(1e-9,np.abs(hum).max())
def wr(p,x):
    x=np.clip(x,-1,1); w=wave.open(p,'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x*32767).astype('<i2').tobytes()); w.close()
wr('audio/music.wav',music*0.9); wr('audio/sfx.wav',(sfx+hum*0.12)*0.9); print('ok')
