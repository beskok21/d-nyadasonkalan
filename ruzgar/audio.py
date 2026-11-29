"""Hafif müzik (yumuşak pluck + pad) ve sahneye senkron efektler: rüzgâr, dişli, elektrik uğultusu, yağmur, gök gürültüsü.
Hepsi kodla üretilir (telifsiz). Olay zamanları timeline_lines.json beat pencerelerinden."""
import numpy as np, json, wave, os
HERE = os.path.dirname(os.path.abspath(__file__)); os.chdir(HERE)
SR = 48000; N = SR * 60; rng = np.random.default_rng(11)
Ln = json.load(open('timeline_lines.json')); K = [dict(ns=l['start'], ne=l['end']) for l in Ln]; END = 58.5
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
env = lambda d, a=0.3, r=0.3: np.minimum(1, t_(d) / a) * np.minimum(1, (d - t_(d)) / r)
# ---------------- music: soft pluck arpeggio + warm pad (light, under the voice)
cache = {}
def pluck(m, d=0.6):
    if (m, d) in cache: return cache[(m, d)]
    f = nf(m); n = int(SR * d); p = int(SR / f); b = rng.uniform(-1, 1, p); out = np.zeros(n)
    for i in range(n): j = i % p; out[i] = b[j]; b[j] = 0.497 * (b[j] + b[(j + 1) % p])
    out *= np.exp(-np.arange(n) / SR * 5.0); cache[(m, d)] = out; return out
music = np.zeros(N); beat = 60 / 88; e = beat / 2
prog = [[57, 60, 64, 67], [53, 57, 60, 64], [48, 52, 55, 59], [55, 59, 62, 66]]   # Am F C G (bright, calm)
k = 0; t = 0.2
while t < END - 0.3:
    ch = prog[(k // 8) % 4]; note = ch[[0, 1, 2, 3, 2, 1, 2, 1][k % 8]] + 12
    add(music, pluck(note), t, 0.26)
    if k % 8 == 0: add(music, pluck(ch[0] - 12, 1.0), t, 0.34)
    t += e; k += 1
tt = np.arange(N) / SR; pad = np.zeros(N)
for bar in range(int(END / (e * 8)) + 1):
    ch = prog[bar % 4]; a = bar * e * 8; b = min(a + e * 8, END)
    if a >= END: break
    i0, i1 = int(a * SR), int(b * SR); seg = tt[i0:i1] - a; en = np.minimum(1, seg / 0.5) * np.minimum(1, (b - a - seg) / 0.5)
    for m in ch[:3]: pad[i0:i1] += np.sin(2 * np.pi * nf(m) * tt[i0:i1]) * en * 0.03
music += pad
# the music gets tense in the storm (low tremolo) and relaxes after
storm_a, storm_b = K[5]['ns'] - 0.2, K[7]['ns'] + 1.0
tr = (0.5 + 0.5 * np.sin(2 * np.pi * 7 * tt)) * np.clip((tt - storm_a) / 1.0, 0, 1) * np.clip((storm_b - tt) / 1.0, 0, 1)
music *= (1 - 0.35 * tr)
music[int(END * SR):] = 0; fo = int(58.2 * SR); music[fo:int(END * SR)] *= np.linspace(1, 0, int(END * SR) - fo); music[:int(0.6 * SR)] *= np.linspace(0, 1, int(0.6 * SR))
# ---------------- effects
sfx = np.zeros(N)
def swell(d, lo, hi, g): x = bp(noise(d), lo, hi) * np.sin(np.linspace(0, np.pi, int(d * SR))) ** 1.3; return x * g
def thud(f=60, d=0.5): return np.sin(2 * np.pi * f * t_(d)) * np.exp(-t_(d) * 9) + bp(noise(d), 40, 300) * np.exp(-t_(d) * 12) * 0.6
def tick(): d = 0.04; return bp(noise(d), 2500, 7000) * np.exp(-t_(d) * 120)
def ding(f=1318, d=1.2): tt_ = t_(d); return (np.sin(2 * np.pi * f * tt_) + 0.4 * np.sin(2 * np.pi * f * 2 * tt_)) * np.exp(-tt_ * 3.5)
def thunder(): d = 2.8; x = bp(noise(d), 30, 260) * np.exp(-t_(d) * 1.4) * (1 + 0.6 * np.sin(2 * np.pi * 3 * t_(d))); return x
def whoosh(d, lo, hi):
    x = noise(d); n = len(x); out = np.zeros(n); w = 1024
    for i in range(0, n - w, w // 2): c = lo + (hi - lo) * (i / n); out[i:i + w] += bp(x[i:i + w], c * 0.6, c * 1.4) * np.hanning(w)
    return out * np.sin(np.linspace(0, np.pi, n)) ** 2
# wind bed (grows with the wind, strong in the storm, calm at the end)
d = 58.0; bed = bp(noise(d), 120, 1800) * (0.3 + 0.2 * np.sin(2 * np.pi * 0.2 * t_(d)))
lvl = np.interp(t_(d), [0, K[1]['ns'], K[1]['ns'] + 2, K[5]['ns'] - 0.2, K[5]['ns'] + 2, K[6]['ne'], K[7]['ns'] + 3, 58], [0.10, 0.12, 0.30, 0.30, 1.0, 0.9, 0.18, 0.12])
add(sfx, bed * lvl, 0, 0.55)
# rotor whoosh: blade passes (3 per revolution) ~ rotor speed; slower than speech cadence, light
for ti in np.arange(0.5, 58, 0.85): add(sfx, whoosh(0.5, 200, 900) * 0.25, ti, 0.25)
# gear whirr in B3: rising tone with the stage count
b = K[3]; d = b['ne'] - b['ns']; x = np.sin(2 * np.pi * np.cumsum(np.linspace(180, 520, int(d * SR))) / SR) * 0.25 + bp(noise(d), 600, 3000) * 0.25
add(sfx, x * env(d, 0.4, 0.4), b['ns'], 0.35)
# electric hum + crackle in B4 and after (generator + cable)
b = K[4]; d = 58 - (b['ns'] + 1.2); hum = (np.sin(2 * np.pi * 100 * t_(d)) + 0.5 * np.sin(2 * np.pi * 200 * t_(d))) * 0.18 * env(d, 0.6, 1.0); add(sfx, hum, b['ns'] + 1.2, 0.35)
for j in range(14): add(sfx, tick() * 1.6, b['ns'] + 1.3 + j * 0.25 + rng.uniform(0, 0.1), 0.35)
add(sfx, ding(1568, 1.4), b['ne'] - 0.2, 0.25)                                     # lamp lights up
# storm: rain + thunder, then relief
b = K[5]; d = K[7]['ns'] + 2.6 - b['ns']; rain = bp(noise(d), 2000, 9000) * env(d, 0.8, 2.0); add(sfx, rain, b['ns'], 0.22)
add(sfx, thunder(), b['ns'] + 0.4, 0.8); add(sfx, thunder(), b['ns'] + 3.6, 0.6)
# pitch change: servo whine + calm
b = K[6]; d = 3.0; add(sfx, np.sin(2 * np.pi * np.cumsum(np.linspace(300, 120, int(d * SR))) / SR) * 0.18 * env(d, 0.3, 0.8), b['ns'] + 0.6, 0.35)
add(sfx, ding(988, 1.2), K[7]['ns'] + 1.2, 0.2)
# end sting
add(sfx, S_(thud(55, 0.6), whoosh(0.4, 500, 5000) * 0.4), END, 0.6)
for j, m in enumerate([69, 72, 76, 81]): add(sfx, pluck(m, 0.9), END + 0.12 + j * 0.14, 0.4)
def wr(fn, x):
    x = np.clip(x, -1, 1); w = wave.open(fn, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype(np.int16).tobytes()); w.close()
music /= max(1e-9, np.abs(music).max()); sfx /= max(1.0, np.abs(sfx).max())
wr('audio/music.wav', music * 0.9); wr('audio/sfx.wav', sfx * 0.9); print('ok')
