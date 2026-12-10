# Derin deniz ambiyansı + gizem sentezi (100 BPM nabız), dişli tik/tak, kabarcık, su sesi efektleri. Hepsi numpy ile sentezlenir; dışarıdan örnek ses yok.
import os; os.chdir(os.path.dirname(os.path.abspath(__file__)))
import numpy as np, json, wave
SR = 48000; DUR = 34.0; N = int(SR * DUR); rng = np.random.default_rng(2024)
L = json.load(open('timeline_lines.json')); EV = json.load(open('events.json')); B = EV['B']; END = L[-1]['end']; END_CARD = EV['end']
def add(buf, x, t, g=1.0):
    i = int(t * SR)
    if i < 0 or i >= len(buf): return
    x = x[:len(buf) - i]; buf[i:i + len(x)] += x * g
t_ = lambda d: np.arange(int(d * SR)) / SR
def noise(d): return rng.uniform(-1, 1, int(d * SR))
def bp(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X[(f < lo) | (f > hi)] = 0; return np.fft.irfft(X, len(x))
midi = lambda n: 440 * 2 ** ((n - 69) / 12)
def env(d, a=0.01, r=0.05): tt = t_(d); return np.minimum(1, tt / a) * np.minimum(1, (d - tt) / r)
def tik(g=1.0, f=1900): d = 0.04; tt = t_(d); return (bp(noise(d), 1800, 7000) * np.exp(-tt * 130) + np.sin(2 * np.pi * f * tt) * np.exp(-tt * 150) * 0.6) * g
def tak(g=1.0, f=900): d = 0.05; tt = t_(d); return (bp(noise(d), 600, 3000) * np.exp(-tt * 100) + np.sin(2 * np.pi * f * tt) * np.exp(-tt * 110) * 0.7) * g
def whoosh(d=0.6, lo=300, hi=4000):
    x = noise(d); n = len(x); out = np.zeros(n); w = 1024
    for i in range(0, n - w, w // 2):
        c = lo * (hi / lo) ** (i / n); out[i:i + w] += bp(x[i:i + w], c * 0.6, c * 1.5) * np.hanning(w)
    return out * np.sin(np.linspace(0, np.pi, n)) ** 2
def blub(f0=380, d=0.14): tt = t_(d); fr = f0 * (1 + 2.2 * tt / d); return np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-tt * 20) * np.minimum(1, tt / 0.004)
def shimmer(d=0.9): tt = t_(d); fr = 900 + 2400 * (tt / d) ** 1.6; x = np.sin(2 * np.pi * np.cumsum(fr) / SR) * 0.35 + np.sin(2 * np.pi * np.cumsum(fr * 1.5) / SR) * 0.15; return x * env(d, 0.05, 0.3) * (0.7 + 0.3 * np.sin(2 * np.pi * 14 * tt))
def clank(d=0.6): tt = t_(d); return (np.sin(2 * np.pi * 330 * tt) * 0.5 + np.sin(2 * np.pi * 880 * tt) * 0.35 + np.sin(2 * np.pi * 1450 * tt) * 0.25) * np.exp(-tt * 12) + bp(noise(d), 800, 7000) * np.exp(-tt * 38) * 0.4
def thud(f=55, d=0.7): tt = t_(d); return np.sin(2 * np.pi * f * tt * (1 + 0.5 * np.exp(-tt * 20))) * np.exp(-tt * 7) + bp(noise(d), 40, 300) * np.exp(-tt * 12) * 0.4
def sweep_down(d=0.8, f0=900, f1=120): tt = t_(d); fr = f0 * (f1 / f0) ** (tt / d); return np.sin(2 * np.pi * np.cumsum(fr) / SR) * env(d, 0.02, 0.2) * 0.5
def sweep_up(d=0.8, f0=120, f1=900): return sweep_down(d, f1, f0)[::-1] * 1.0
def ratchet(d, r0, r1):
    out = np.zeros(int(d * SR)); ph = 0.0; nxt = 1.0
    for i in range(len(out)):
        r = r0 + (r1 - r0) * (i / len(out)); ph += r / SR
        if ph >= nxt: nxt += 1.0; c = tak(1.0, 700 + 500 * (i / len(out))); j = min(i, len(out) - len(c)); out[j:j + len(c)] += c
def chime(f=1760, d=1.2): tt = t_(d); return (np.sin(2 * np.pi * f * tt) + 0.4 * np.sin(2 * np.pi * f * 1.5 * tt) + 0.2 * np.sin(2 * np.pi * f * 2.01 * tt)) * np.exp(-tt * 3.2) * 0.5
def drone(f, d, g=1.0):
    tt = t_(d); x = (np.sin(2 * np.pi * f * tt) + 0.5 * np.sin(2 * np.pi * f * 2.003 * tt) + 0.3 * np.sin(2 * np.pi * f * 3.01 * tt)) * (0.8 + 0.2 * np.sin(2 * np.pi * 0.35 * tt)); return x * env(d, 0.6, 0.8) * g
# ---- müzik: 90 BPM (denizanası nabzıyla birebir: t = k/1.5 sn'de kasılma), Am9 - Fmaj7 - Cmaj7 - Gsus2, her akor 4 vuruş
BPM = 90; BEAT = 60 / BPM; music = np.zeros(N); chords = [[45, 57, 64, 67, 71], [41, 57, 64, 69, 72], [48, 55, 64, 67, 71], [43, 55, 62, 67, 69]]
pent = [69, 72, 74, 76, 79, 81]
def padn(f, d, g): tt = t_(d); x = (np.sin(2 * np.pi * f * tt) + np.sin(2 * np.pi * f * 1.004 * tt) * 0.7 + 0.25 * np.sin(2 * np.pi * f * 2 * tt)) * np.minimum(1, tt / 1.0) * np.minimum(1, (d - tt) / 1.4); return x * g
def heart(g=1.0): d = 0.32; tt = t_(d); return np.sin(2 * np.pi * (52 + 40 * np.exp(-tt * 28)) * tt) * np.exp(-tt * 11) * g
def bellp(f, d=1.4, g=1.0): tt = t_(d); return (np.sin(2 * np.pi * f * tt) + 0.45 * np.sin(2 * np.pi * f * 2.76 * tt) * np.exp(-tt * 5) + 0.2 * np.sin(2 * np.pi * f * 5.4 * tt) * np.exp(-tt * 9)) * np.exp(-tt * 3.0) * np.minimum(1, tt / 0.004) * g
nb = int(END_CARD / BEAT) + 2
for b in range(nb):
    t = b * BEAT; ci = (b // 4) % 4; beat = b % 4; ch = chords[ci]
    if beat == 0:
        for k, n in enumerate(ch): add(music, padn(midi(n), BEAT * 4.6, 0.20 if k == 0 else 0.09), t - 0.3)
    add(music, heart(0.9 if beat % 2 == 0 else 0.55), t)
    if beat in (1, 3): add(music, blub(520 + 60 * (b % 3), 0.12), t + 0.02, 0.18)
    for sub in range(2):
        if (b * 2 + sub) % 3 != 1: continue
        nn = pent[(b * 3 + sub * 2 + ci) % len(pent)]; add(music, bellp(midi(nn), 1.4, 0.075), t + sub * BEAT / 2 + 0.02)
dl = int(0.44 * SR); out = music.copy()
for k in range(1, 5): out[k * dl:] += music[:N - k * dl] * (0.4 ** k)
music = out
# ---- su altı ambiyansı
tt = np.arange(N) / SR; amb = bp(rng.uniform(-1, 1, N), 40, 380) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.11 * tt + 1) ** 2) * 0.55 + np.sin(2 * np.pi * 36 * tt) * 0.22
for i in range(46): add(amb, blub(rng.uniform(260, 720), rng.uniform(0.08, 0.2)), rng.uniform(0.2, END_CARD - 0.4), rng.uniform(0.08, 0.28))
music = music + amb * 0.5
# karanlık (ters köşe) bölümü: alçak sürücü ve gerilim
d8 = EV['B'][8]; add(music, drone(midi(33), 3.6, 0.5), d8 - 0.1); add(music, drone(midi(34), 3.2, 0.25), d8 + 0.2)
# ---- efektler
sfx = np.zeros(N)
add(sfx, whoosh(1.2, 250, 3000), 0.0, 0.35); add(sfx, blub(420, 0.2), 0.3, 0.5)
for i in (3, 4, 5, 7, 8, 9): add(sfx, whoosh(0.5, 400, 3500), EV['B'][i] - 0.2, 0.35)
for k, tm_ in enumerate(EV['damage']): add(sfx, thud(70, 0.5), tm_, 0.7); add(sfx, sweep_down(0.6, 700, 140), tm_ + 0.02, 0.5)
add(sfx, shimmer(0.9), EV['morph'] - 0.8, 0.6); add(sfx, chime(1568, 1.4), EV['morph'], 0.8)
for k, tm_ in enumerate(EV['cells']): add(sfx, bellp(midi(pent[k % len(pent)] + 12), 0.9, 0.5), tm_, 1.0)
for k, tm_ in enumerate(EV['hours']): add(sfx, tik(0.9, 2200 if k < 11 else 2800), tm_); 
add(sfx, chime(2093, 1.3), EV['hours'][-1] + 0.05, 0.7)
for tm_ in EV['buds']: add(sfx, blub(560, 0.18), tm_, 0.9); add(sfx, shimmer(0.6), tm_ + 0.05, 0.4)
add(sfx, sweep_up(0.9, 200, 1200), EV['skip'] - 0.05, 0.5); add(sfx, chime(1760, 1.0), EV['skip'] + 0.55, 0.7)
add(sfx, whoosh(1.2, 120, 900), EV['fish'], 0.7); add(sfx, thud(48, 0.8), EV['bite'], 1.0); add(sfx, blub(180, 0.35), EV['bite'] + 0.05, 1.0)
for k in range(7): add(sfx, tak(0.8, 500 + 80 * k), EV['patho'] + k * 0.07, 0.8)
add(sfx, sweep_down(0.7, 500, 90), EV['patho'] + 0.4, 0.6)
add(sfx, clank(0.8), EV['crack'], 0.7); add(sfx, bp(noise(0.25), 1500, 9000) * np.exp(-t_(0.25) * 20), EV['crack'], 0.8); add(sfx, thud(60, 0.6), EV['crack'], 0.8)
add(sfx, chime(1318, 1.6), EV['B'][10] + 0.2, 0.6)
add(sfx, chime(1047, 2.2), END_CARD + 0.05, 0.9); add(sfx, shimmer(0.9), END_CARD + 0.05, 0.4)
# müzik son kartta durur (0,35 sn solma)
f = np.ones(N); i0 = int(END_CARD * SR); f[i0:i0 + int(0.35 * SR)] = np.linspace(1, 0, int(0.35 * SR)); f[i0 + int(0.35 * SR):] = 0; music *= f
def norm(x, pk): return x / (np.abs(x).max() + 1e-9) * pk
def w(name, x):
    x = np.clip(x, -1, 1); y = (x * 32767).astype('<i2'); wf = wave.open('audio/' + name, 'wb'); wf.setnchannels(1); wf.setsampwidth(2); wf.setframerate(SR); wf.writeframes(y.tobytes()); wf.close()
w('music.wav', norm(music, 0.8)); w('sfx.wav', norm(sfx, 0.8)); print('ses hazır')
