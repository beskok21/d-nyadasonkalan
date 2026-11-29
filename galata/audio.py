"""Müzik (ud/pluck + hafif def, Hicaz dizisi) ve sahneye senkron efektler. Hepsi kodla üretilir, telifsiz.
Olay zamanları timeline_lines.json'dan, film.js ile aynı formüllerle hesaplanır."""
import numpy as np, json, wave, os
HERE = os.path.dirname(os.path.abspath(__file__)); os.chdir(HERE)
SR = 48000; N = SR * 60; rng = np.random.default_rng(3)
Ln = json.load(open('timeline_lines.json'))
HOOK_NE = Ln[0]['end']
S = [None] + [dict(ns=Ln[2*k-1]['start'], ne=Ln[2*k-1]['end'], ts=Ln[2*k]['start'], te=Ln[2*k]['end']) for k in range(1, 8)]
Z = {k: S[k]['ne'] - 0.1 for k in range(1, 7)}            # zoom start per step (film.js ZOOM[k].t0)
END = 58.5
t_ = lambda d: np.arange(int(d * SR)) / SR
def add(buf, x, t, g=1.0):
    i = int(t * SR)
    if i < 0 or i >= len(buf): return
    x = x[:len(buf) - i]; buf[i:i + len(x)] += x * g
def S_(*xs):
    n = max(len(x) for x in xs); o = np.zeros(n)
    for x in xs: o[:len(x)] += x
    return o
def noise(d): return rng.uniform(-1, 1, int(d * SR))
def bp(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X[(f < lo) | (f > hi)] = 0; return np.fft.irfft(X, len(x))
def nf(m): return 440 * 2 ** ((m - 69) / 12)
# ------------------------------------------------ music: oud-like pluck on D hijaz
cache = {}
def pluck(m, d=0.5, damp=0.4975):
    k = (m, d)
    if k in cache: return cache[k]
    f = nf(m); n = int(SR * d); p = int(SR / f); b = rng.uniform(-1, 1, p); out = np.zeros(n)
    for i in range(n):
        j = i % p; out[i] = b[j]; b[j] = damp * (b[j] + b[(j + 1) % p])
    out *= np.exp(-np.arange(n) / SR * 6.0); cache[k] = out; return out
HIJ = [62, 63, 66, 67, 69, 70, 72, 74]           # D Eb F# G A Bb C D
music = np.zeros(N); bpm = 96; beat = 60 / bpm; e = beat / 2
phr = [[0, 2, 4, 2, 3, 2, 1, 0], [0, 1, 2, 4, 3, 2, 1, 0], [4, 3, 2, 3, 4, 5, 4, 2], [5, 4, 3, 2, 1, 2, 1, 0]]
k = 0; t = 0.2
while t < END - 0.3:
    ph = phr[(k // 8) % 4]; deg = ph[k % 8]
    add(music, pluck(HIJ[deg] + (0 if k % 8 != 7 else 0)), t, 0.30)
    if k % 8 == 0: add(music, pluck(50, 0.9), t, 0.38)         # drone D
    if k % 8 == 4: add(music, pluck(57, 0.7), t, 0.22)         # A
    t += e; k += 1
tt = np.arange(N) / SR
pad = np.zeros(N)
for f0 in (nf(50), nf(57)):
    pad += np.sin(2 * np.pi * f0 * tt) * 0.02 * (1 + 0.04 * np.sin(2 * np.pi * 4.7 * tt))
pad *= np.minimum(1, tt / 1.5)
music += pad
for bar in range(int(END / (beat * 4))):                         # soft frame drum: dum . tek .
    for off, (f, g) in zip((0, beat * 2), ((70, 0.2), (180, 0.1))):
        d = t_(0.2); add(music, np.sin(2 * np.pi * np.cumsum(f + 40 * np.exp(-d * 25)) / SR) * np.exp(-d * 18), bar * beat * 4 + off, g)
music[int(END * SR):] = 0; fo = int(58.1 * SR); music[fo:int(END * SR)] *= np.linspace(1, 0, int(END * SR) - fo)
music[:int(0.6 * SR)] *= np.linspace(0, 1, int(0.6 * SR))
# ------------------------------------------------ effects
def thud(f=70, d=0.35, g=1.0): x = np.sin(2 * np.pi * f * t_(d)) * np.exp(-t_(d) * 14) + bp(noise(d), 60, 500) * np.exp(-t_(d) * 26) * 0.6; return x * g
def clank(f=900, d=0.4): tt_ = t_(d); return (np.sin(2 * np.pi * f * tt_) + 0.6 * np.sin(2 * np.pi * f * 2.76 * tt_) + 0.4 * np.sin(2 * np.pi * f * 5.4 * tt_)) * np.exp(-tt_ * 11)
def whoosh(d=0.6, lo=300, hi=3500):
    x = noise(d); n = len(x); out = np.zeros(n); w = 1024
    for i in range(0, n - w, w // 2):
        c = lo + (hi - lo) * (i / n); out[i:i + w] += bp(x[i:i + w], c * 0.6, c * 1.4) * np.hanning(w)
    return out * np.sin(np.linspace(0, np.pi, n)) ** 2
def step(g=1.0): d = 0.12; return bp(noise(d), 150, 1200) * np.exp(-t_(d) * 40) * g
def pop(): d = 0.15; f = 300 + 900 * np.exp(-t_(d) * 30); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t_(d) * 22)
def tick(): d = 0.04; return bp(noise(d), 2500, 7000) * np.exp(-t_(d) * 120)
def zap(): d = 0.09; return bp(noise(d), 1800, 9000) * np.exp(-t_(d) * 45) * np.sign(np.sin(2 * np.pi * 220 * t_(d)))
def ding(f=1318, d=1.4): tt_ = t_(d); return (np.sin(2 * np.pi * f * tt_) + 0.4 * np.sin(2 * np.pi * f * 2.0 * tt_)) * np.exp(-tt_ * 3.5)
def knock(g=1.0): d = 0.12; return (np.sin(2 * np.pi * 160 * t_(d)) * np.exp(-t_(d) * 38) + bp(noise(d), 400, 2500) * np.exp(-t_(d) * 70) * 0.4) * g
def rubble(d=0.6): x = bp(noise(d), 120, 2200) * np.exp(-t_(d) * 7); [add(x, thud(90 + 20 * j, 0.15, 0.7), 0.06 * j * 2.2, 1.0) for j in range(4)]; return x
sfx = np.zeros(N)
add(sfx, pop(), HOOK_NE - 0.5, 0.5); add(sfx, whoosh(0.5, 300, 2500), HOOK_NE - 0.6, 0.15)
for s in np.arange(HOOK_NE - 0.2, HOOK_NE + 1.5, 0.27): add(sfx, step(), s, 0.45)            # Teyfik walks to the table
# step 1: fire
s = S[1]; add(sfx, whoosh(0.9, 200, 1800) + 0, s['ns'] + 1.0, 0.35); add(sfx, thud(55, 0.8, 1.0), s['ns'] + 1.1, 0.5)
d = s['ts'] + 0.8 - (s['ns'] + 1.2); x = bp(noise(d), 800, 5000) * (0.5 + 0.5 * np.abs(noise(d))) * np.minimum(1, t_(d) / 0.5) * np.minimum(1, (d - t_(d)) / 0.8); add(sfx, x, s['ns'] + 1.2, 0.20)
for j in range(14): add(sfx, tick() * 1.4, s['ns'] + 1.4 + j * (d / 14) + rng.uniform(0, 0.1), 0.35)
add(sfx, tick() * 2, Z[1] + 0.5, 0.5); add(sfx, S_(clank(260, 0.3), thud(80, 0.3)), Z[1] + 0.95, 0.9); add(sfx, rubble(0.5), Z[1] + 1.05, 0.4)
# step 2: concrete pour + knocks + success ping
s = S[2]; d = s['ne'] - s['ns'] - 0.4; x = bp(noise(d), 200, 2600) * np.minimum(1, t_(d) / 0.15) * np.minimum(1, (d - t_(d)) / 0.2); add(sfx, x, s['ns'] + 0.5, 0.24)
for j, off in enumerate((0.25, 0.55, 0.85)): add(sfx, knock(), Z[2] + off, 0.8)
add(sfx, ding(1175, 1.2), s['ts'] - 0.1, 0.22); add(sfx, thud(70, 0.25), s['ts'] + 0.2, 0.5)
# step 3: storm, roof flies, crate, pour, tap
s = S[3]; d = 2.4; x = bp(noise(d), 200, 3500) * np.sin(np.linspace(0, np.pi, int(d * SR))) ** 1.5; add(sfx, x, s['ns'] + 0.15, 0.42)
add(sfx, S_(clank(500, 0.5), rubble(0.5)), s['ns'] + 1.95, 0.55); add(sfx, thud(60, 0.3), s['ns'] + 2.55, 0.5); add(sfx, thud(70, 0.35), s['ns'] + 2.95, 0.6)
d = s['ne'] - s['ns'] - 3.3; x = bp(noise(d), 200, 2600) * np.minimum(1, t_(d) / 0.15) * np.minimum(1, (d - t_(d)) / 0.2); add(sfx, x, s['ns'] + 3.3, 0.24)
for off in (0.3, 0.6, 0.9): add(sfx, knock(0.8), Z[3] + off, 0.7)
# step 4: heavy lumps pile up around Teyfik
s = S[4]
for j in range(9): add(sfx, thud(60 + 6 * (j % 4), 0.35), s['ns'] + 1.0 + j * (s['ts'] - s['ns'] - 1.0) / 9, 0.45)
d = s['te'] - s['ts'] + 0.5; add(sfx, bp(noise(d), 40, 260) * np.sin(np.linspace(0, np.pi, int(d * SR))) * 0.8, s['ts'] - 0.5, 0.35)
# step 5: hammer, falling chunk
s = S[5]; tt0 = s['ns'] + 0.4
while tt0 < Z[5] + 1.3: add(sfx, S_(clank(1100, 0.25) * 0.6, thud(95, 0.18), tick() * 1.6), tt0 + 0.22, 0.6); tt0 += 1 / 1.35
add(sfx, rubble(0.9), s['ns'] + 0.8, 0.5); add(sfx, S_(rubble(1.1), thud(50, 0.6, 1.2)), Z[5] + 1.35 + 0.45, 0.9)
# step 6: zaps then switch and lamp
s = S[6]
for j in range(10): add(sfx, zap(), s['ns'] + 0.2 + j * 0.27 + rng.uniform(0, 0.08), 0.45)
add(sfx, whoosh(1.6, 300, 2500), s['ns'] + 2.7, 0.22); add(sfx, knock(0.7) + 0, Z[6] + 0.95, 0.7); add(sfx, tick() * 2, Z[6] + 0.97, 0.5); add(sfx, ding(1568, 1.5), Z[6] + 1.0, 0.28)
d = 2.0; add(sfx, np.sin(2 * np.pi * 120 * t_(d)) * 0.05 * np.minimum(1, t_(d) / 0.1) * np.minimum(1, (d - t_(d)) / 0.5), Z[6] + 1.0, 0.5)
# step 7: walk back, maquette pops away, end sting
s = S[7]
for st in np.arange(s['ns'] + 0.4, s['ns'] + 2.4, 0.27): add(sfx, step(), st, 0.45)
add(sfx, pop(), s['ns'] + 1.3, 0.4); add(sfx, whoosh(0.9, 2500, 300), s['ns'] + 1.2, 0.15)
add(sfx, S_(thud(55, 0.6, 1.0), whoosh(0.4, 500, 5000) * 0.4), END, 0.6)
for j, m in enumerate([62, 66, 69, 74]): add(sfx, pluck(m, 0.9), END + 0.12 + j * 0.14, 0.4)
def wr(fn, x):
    x = np.clip(x, -1, 1); w = wave.open(fn, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype(np.int16).tobytes()); w.close()
music /= max(1e-9, np.abs(music).max()); sfx /= max(1.0, np.abs(sfx).max())
wr('audio/music.wav', music * 0.9); wr('audio/sfx.wav', sfx * 0.9); print('ok')
