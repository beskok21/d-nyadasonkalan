import numpy as np, json, wave
SR=48000; N=SR*60; rng=np.random.default_rng(7)
L=json.load(open('timeline_lines.json'))
END=58.5
def add(buf,x,t,g=1.0):
    i=int(t*SR)
    if i<0 or i>=len(buf): return
    x=x[:len(buf)-i]; buf[i:i+len(x)]+=x*g
def nf(m): return 440*2**((m-69)/12)
def noise(d): return rng.uniform(-1,1,int(d*SR))
def bp(x,lo,hi):
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); X[(f<lo)|(f>hi)]=0; return np.fft.irfft(X,len(x))
t_=lambda d: np.arange(int(d*SR))/SR
# ---------------- mandolin: Karplus-Strong pluck, retriggered (tremolo) like a mandolin
cache={}
def pluck(m,d=0.42):
    k=(m,d)
    if k in cache: return cache[k]
    f=nf(m); n=int(SR*d); p=int(SR/f); b=rng.uniform(-1,1,p); out=np.zeros(n)
    for i in range(n):
        j=i%p; out[i]=b[j]; b[j]=0.4965*(b[j]+b[(j+1)%p])
    out*=np.exp(-np.arange(n)/SR*7.0); cache[k]=out; return out
music=np.zeros(N)
bpm=132; beat=60/bpm; e=beat/2          # 6/8 feel: two dotted groups of three eighths
prog=[[57,60,64],[53,57,60],[52,56,59],[57,60,64]]   # Am Dm E Am
t=0.0; k=0
while t<END-0.2:
    bar=(k//6)%4; ch=prog[bar]; pos=k%6
    arp=[0,1,2,1,2,1][pos] if pos<6 else 0
    note=ch[arp]+12
    add(music,pluck(note),t,0.30)
    if pos==0: add(music,pluck(ch[0]-12,0.55),t,0.40)
    if pos==3: add(music,pluck(ch[2]-12,0.4),t,0.22)
    t+=e*0.9 if False else e; k+=1
# accordion pad (reed-ish: detuned saw stack, vibrato, low-passed)
tt=np.arange(N)/SR; pad=np.zeros(N)
barlen=e*6
for bar in range(int(END/barlen)+1):
    ch=prog[bar%4]; a=bar*barlen; b=min(a+barlen,END)
    if a>=END: break
    i0,i1=int(a*SR),int(b*SR); seg=tt[i0:i1]-a
    env=np.minimum(1,seg/0.12)*np.minimum(1,(b-a-seg)/0.25)
    for m in ch:
        f=nf(m)*(1+0.0035*np.sin(2*np.pi*5.2*seg))
        for det in (0.996,1.0,1.004):
            ph=(f*det*seg)%1.0; pad[i0:i1]+=(2*ph-1)*env*0.018
X=np.fft.rfft(pad); fr=np.fft.rfftfreq(len(pad),1/SR); X[fr>2200]*=0.15; pad=np.fft.irfft(X,len(pad))
music+=pad*1.0
# gentle bass drum on 1 and 4 (dotted pulse)
for bar in range(int(END/barlen)):
    for off in (0,3*e):
        d=t_(0.25); k_=np.sin(2*np.pi*(90*np.exp(-d_ *18) if False else 60)*d)*np.exp(-d*14) if False else None
for bar in range(int(END/barlen)):
    for off in (0,3*e):
        d=t_(0.22); f=55+70*np.exp(-d*30); add(music,np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-d*16),bar*barlen+off,0.18)
fo=int(58.2*SR); music[fo:]*=np.linspace(1,0,max(1,N-fo)); music[int(END*SR):]=0
music[:int(0.5*SR)]*=np.linspace(0,1,int(0.5*SR))
def S(*xs):
    n=max(len(x) for x in xs); o=np.zeros(n)
    for x in xs: o[:len(x)]+=x
    return o
# ---------------- sound effects (all timed to the picture)
sfx=np.zeros(N)
OLD=json.load(open('old_slots.json')); _an=[(OLD[i],L[i]['start']) for i in range(len(OLD))]+[(58.244,L[-1]['end'])]
def o2r(t):
    if t>=_an[-1][0]: return t-_an[-1][0]+_an[-1][1] if t<58.45 else t
    if t<=_an[0][0]: return t-_an[0][0]+_an[0][1]
    for (a0,b0),(a1,b1) in zip(_an,_an[1:]):
        if t<=a1: return b0+(b1-b0)*(t-a0)/(a1-a0)
def sadd(buf,x,t,g=1.0): add(buf,x,o2r(t),g)
def thud(f=70,d=0.35,g=1.0): x=np.sin(2*np.pi*f*t_(d))*np.exp(-t_(d)*14)+bp(noise(d),60,500)*np.exp(-t_(d)*26)*0.6; return x*g
def clank(f=900,d=0.5): tt_=t_(d); return (np.sin(2*np.pi*f*tt_)+0.6*np.sin(2*np.pi*f*2.76*tt_)+0.4*np.sin(2*np.pi*f*5.4*tt_))*np.exp(-tt_*9)
def whoosh(d=0.6,lo=300,hi=3500):
    x=noise(d); n=len(x); out=np.zeros(n); w=1024
    for i in range(0,n-w,w//2):
        c=lo+(hi-lo)*(i/n); out[i:i+w]+=bp(x[i:i+w],c*0.6,c*1.4)*np.hanning(w)
    return out*np.sin(np.linspace(0,np.pi,n))**2
def step(g=1.0): d=0.12; return bp(noise(d),150,1200)*np.exp(-t_(d)*40)*g
def pop(): d=0.15; f=300+900*np.exp(-t_(d)*30); return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t_(d)*22)
def tick(): d=0.04; return bp(noise(d),2500,7000)*np.exp(-t_(d)*120)
def bell(f=523,d=2.2): tt_=t_(d); return (np.sin(2*np.pi*f*tt_)+0.5*np.sin(2*np.pi*f*2.4*tt_)+0.3*np.sin(2*np.pi*f*3.9*tt_))*np.exp(-tt_*2.2)
# Muhendis walk in 2.9-4.2, out 55.1-56.8
for s in np.arange(3.0,4.2,0.28): sadd(sfx,step(),s,0.5)
for s in np.arange(55.2,56.8,0.28): sadd(sfx,step(),s,0.5)
sadd(sfx,pop(),4.4,0.5)                                   # maquette pops in
for k in range(5): sadd(sfx,thud(180+k*20,0.18,0.6),6.5+k*0.42+0.3,0.6)   # boxes placed
for k in range(5):                                       # collapse
    t0=9.75+0.07*(4-k)+0.5
    sadd(sfx,S(thud(120+k*15,0.22),clank(600+k*80,0.2)*0.3),t0,0.7); sadd(sfx,thud(100,0.2),t0+0.35,0.35)
sadd(sfx,whoosh(0.5),9.7,0.25)
sadd(sfx,whoosh(1.9,200,1500),12.3,0.25); sadd(sfx,bp(noise(1.8),80,600)*np.hanning(int(1.8*SR)),12.3,0.15)   # cover lifts
sadd(sfx,S(thud(48,0.9,1.0),bp(noise(0.9),40,200)*np.exp(-t_(0.9)*5)*0.5),20.0,0.9)                          # red arrow: heavy load
sadd(sfx,bp(noise(2.2),50,300)*np.sin(np.linspace(0,np.pi,int(2.2*SR)))*0.5,19.6,0.35)                    # clay groans
for k in range(4): sadd(sfx,S(thud(75-k*4,0.3),pop()*0.1),22.9+k*0.97+0.1,0.8)                                # floors rise
sadd(sfx,whoosh(3.2,200,4500),27.4,0.3)
for s in np.arange(27.4,30.6,0.22/(1+ (np.arange(27.4,30.6,0.22)-27.4).mean()*0)): pass
tt0=27.4
while tt0<30.6: sadd(sfx,tick(),tt0,0.55); tt0+=max(0.05,0.25-0.06*(tt0-27.4))
sadd(sfx,S(whoosh(0.5,1500,6000),thud(60,0.5,1.2)),30.7,0.5)                                                  # flash
for k in range(5): sadd(sfx,bp(noise(0.4),200,900)*np.sin(np.linspace(0,np.pi,int(0.4*SR)))*0.5,31.2+k*0.55,0.22)  # clay creaks
for k in range(3): sadd(sfx,thud(78-k*3,0.3),35.4+k*0.72,0.8)
sadd(sfx,whoosh(2.3,200,4500),38.7,0.3); tt0=38.7
while tt0<41.0: sadd(sfx,tick(),tt0,0.5); tt0+=max(0.05,0.22-0.05*(tt0-38.7))
sadd(sfx,S(whoosh(0.5,1500,6000),thud(60,0.5,1.2)),41.1,0.5); sadd(sfx,bell(392),41.25,0.28)
sadd(sfx,S(clank(1400,0.3)*0.5,thud(120,0.2)),41.9,0.5)                                                       # barrier
for i in range(7): sadd(sfx,S(clank(520+i*18,0.7)*0.6,thud(70,0.3)),43.4+i*0.5+0.28,0.85)                      # lead blocks land
d=3.9; x=bp(noise(d),600,2800)*(0.6+0.4*np.sin(2*np.pi*38*t_(d)))*np.minimum(1,t_(d)/0.1)*np.minimum(1,(d-t_(d))/0.2); sadd(sfx,x,47.3,0.18)  # drilling
for i in range(14): sadd(sfx,bp(noise(0.12),300,1800)*np.exp(-t_(0.12)*30),47.6+i*0.27,0.3)                 # soil crumbs
for s_ in (52.5,53.2): sadd(sfx,tick()*1.5,s_,0.5)
sadd(sfx,bell(523,1.2)*0.5,52.4,0.18)
sadd(sfx,thud(65,0.3,1.1),53.5+0.52,0.8)                                                                   # "vay be" hop lands
sadd(sfx,S(thud(52,0.6,1.0),whoosh(0.4,500,5000)*0.4),END,0.7)                                                # end card sting
for j,m in enumerate([69,72,76,81]): sadd(sfx,pluck(m,0.9),END+0.12+j*0.14,0.35)
def wr(fn,x):
    x=np.clip(x,-1,1); w=wave.open(fn,'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x*32767).astype(np.int16).tobytes()); w.close()
music/=max(1e-9,np.abs(music).max()); sfx/=max(1.0,np.abs(sfx).max())
wr('audio/music.wav',music*0.9); wr('audio/sfx.wav',sfx*0.9); print('ok')
