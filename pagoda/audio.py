# Orijinal müzik (120 BPM lo-fi halay: davul + darbuka + zurna benzeri öncü) ve efektler. Hepsi numpy ile sentezlenir, dışarıdan örnek yok.
import numpy as np, json, wave
SR = 48000; DUR = 40.0; N = int(SR * DUR); rng = np.random.default_rng(11)
L = json.load(open('timeline_lines.json')); S = lambda i: L[i]['start']; E = lambda i: L[i]['end']
BEAT = 0.5
def add(buf, x, t, g=1.0):
    i = int(t * SR)
    if i < 0 or i >= len(buf): return
    x = x[:len(buf) - i]; buf[i:i + len(x)] += x * g
def noise(d): return rng.uniform(-1, 1, int(d * SR))
def bp(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X[(f < lo) | (f > hi)] = 0; return np.fft.irfft(X, len(x))
t_ = lambda d: np.arange(int(d * SR)) / SR
def env(d, a=0.05, r=0.4): tt = t_(d); return np.minimum(1, tt / a) * np.minimum(1, (d - tt) / r)
def kick(): d = 0.28; tt = t_(d); f = 52 + 90 * np.exp(-tt * 30); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 11)
def dum(): d = 0.32; tt = t_(d); f = 95 + 60 * np.exp(-tt * 25); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 9) + bp(noise(d), 80, 400) * np.exp(-tt * 40) * 0.3
def tek(): d = 0.18; tt = t_(d); return (bp(noise(d), 1500, 6500) * np.exp(-tt * 38) + np.sin(2 * np.pi * 420 * tt) * np.exp(-tt * 55) * 0.4)
def ka(): d = 0.12; tt = t_(d); return bp(noise(d), 2500, 8000) * np.exp(-tt * 60) * 0.7
def clap(): d = 0.2; tt = t_(d); return bp(noise(d), 900, 4500) * np.exp(-tt * 28)
def hat(): d = 0.05; return bp(noise(d), 6000, 12000) * np.exp(-t_(d) * 80)
def zurna(f, d, vib=5.0):
    tt = t_(d); fr = f * (1 + 0.012 * np.sin(2 * np.pi * vib * tt) * np.minimum(1, tt / 0.15)); ph = 2 * np.pi * np.cumsum(fr) / SR
    x = sum(np.sin(ph * h) / h ** 0.8 for h in range(1, 12)) * 0.5
    return bp(x, 400, 4200) * env(d, 0.02, min(0.08, d * 0.4))
def bass(f, d): tt = t_(d); return (np.sin(2 * np.pi * f * tt) + 0.3 * np.sin(4 * np.pi * f * tt)) * env(d, 0.01, d * 0.5)
def thud(f=60, d=0.5, g=1.0): return (np.sin(2 * np.pi * f * t_(d)) * np.exp(-t_(d) * 8) + bp(noise(d), 40, 400) * np.exp(-t_(d) * 14) * 0.6) * g
def tick(): d = 0.05; return bp(noise(d), 2200, 7000) * np.exp(-t_(d) * 110)
def click(): d = 0.06; return bp(noise(d), 800, 4000) * np.exp(-t_(d) * 90) + np.sin(2 * np.pi * 1800 * t_(d)) * np.exp(-t_(d) * 120) * 0.5
def whoosh(d=0.6, lo=300, hi=3500):
    x = noise(d); n = len(x); out = np.zeros(n); w = 1024
    for i in range(0, n - w, w // 2):
        c = lo + (hi - lo) * (i / n); out[i:i + w] += bp(x[i:i + w], c * 0.6, c * 1.4) * np.hanning(w)
    return out * np.sin(np.linspace(0, np.pi, n)) ** 2
def rumble(d, g=1.0):
    n = int(d * SR); x = bp(noise(d), 20, 140); tt = t_(d); amp = (0.6 + 0.4 * np.sin(2 * np.pi * 7.3 * tt)) * np.minimum(1, tt / 0.15) * np.minimum(1, (d - tt) / 0.35)
    return (x * amp + bp(noise(d), 120, 700) * 0.25 * amp * (0.5 + 0.5 * np.sin(2 * np.pi * 11 * tt))) * g
def clink(): d = 0.4; tt = t_(d); return (np.sin(2 * np.pi * 1760 * tt) + 0.6 * np.sin(2 * np.pi * 2637 * tt)) * np.exp(-tt * 14) * 0.5
# ---- müzik: 120 BPM, 4 vuruşluk ölçü; D hicaz benzeri dizi (D Eb F# G A Bb C)
music = np.zeros(N); sc = [62, 63, 66, 67, 69, 70, 72]; midi = lambda n: 440 * 2 ** ((n - 69) / 12)
nb = int(DUR / BEAT); intro_end = 3.0
for b in range(nb):
    t = b * BEAT; beat = b % 4; bar = b // 4
    vol = 0.55 if t < intro_end else 1.0
    if beat == 0: add(music, dum(), t, 0.9 * vol)
    if beat == 2: add(music, dum(), t, 0.7 * vol)
    if beat in (1, 3): add(music, clap(), t, 0.35 * vol)
    add(music, tek(), t + BEAT * 0.5, 0.35 * vol)
    if beat in (0, 2): add(music, ka(), t + BEAT * 0.75, 0.3 * vol)
    add(music, hat(), t, 0.18 * vol); add(music, hat(), t + BEAT / 2, 0.12 * vol)
    if beat in (0, 3): add(music, bass(midi(50 if bar % 4 < 2 else 55) / 2, BEAT * 0.9), t, 0.5 * vol)
# öncü motif (zurna): 2 ölçülük cümle, tekrar eder; 3 s sonrasından itibaren
motif = [(0, 4, 1.0), (4, 3, 0.5), (4.5, 2, 0.5), (5, 1, 1.0), (6, 0, 1.0), (7, 2, 1.0), (8, 4, 1.0), (9, 5, 0.5), (9.5, 4, 0.5), (10, 3, 1.0), (11, 2, 0.5), (11.5, 1, 0.5), (12, 0, 2.0)]
t0 = intro_end
while t0 < DUR - 1:
    for (pos, deg, ln) in motif:
        tt = t0 + pos * BEAT * 0.5
        if tt < DUR - 0.3: add(music, zurna(midi(sc[deg] + 12), ln * BEAT * 0.5 * 0.92), tt, 0.3)
    t0 += 14 * BEAT * 0.5 * 2
# ---- efektler
sfx = np.zeros(N)
LAB = [0.2, S(1), S(2), S(3), S(4), S(5), S(7) + 0.35, S(8), S(10)]
for a in LAB: add(sfx, tick(), a, 0.5)
QRUN = [(0.0, 4.5, 1.0), (7.9, 11.0, 0.9), (16.1, 19.0, 0.8), (27.8, 31.0, 0.8), (33.6, 36.5, 0.7)]
for a, b, g in QRUN: add(sfx, rumble(b - a, g), a, 0.5)
add(sfx, whoosh(0.5, 300, 2500), 0.5, 0.3)                                  # Teyfik döner
for i in range(5): add(sfx, clink(), 4.85 + i * 0.5 + 0.34, 0.35)             # kase üstüste
add(sfx, whoosh(0.9, 200, 1100), S(3) + 0.1, 0.3)                            # kesite giriş
add(sfx, thud(80, 0.3, 0.8), S(3) + 0.9, 0.4)
add(sfx, whoosh(0.4, 400, 3000), S(4), 0.25); add(sfx, whoosh(0.4, 400, 3000), S(4) + 1.2, 0.25)
add(sfx, whoosh(0.7, 500, 4000), S(7) - 0.3, 0.35); add(sfx, whoosh(0.3, 1000, 7000), S(7) - 0.05, 0.5); add(sfx, whoosh(0.3, 1000, 7000), E(7) - 0.05, 0.5)   # flaş
for k in range(10): add(sfx, tick() * 0.6, S(7) + 0.4 + k * 0.15, 0.2)              # sayaç
add(sfx, whoosh(0.8, 300, 2500), 34.85, 0.4)                                  # mendil atılır
add(sfx, click(), 36.85, 0.6)                                                  # son kart
add(sfx, whoosh(0.4, 500, 3000), 36.9, 0.3)
duck = np.ones(N)
def dip(a, b, g, f=0.3):
    idx = np.arange(N) / SR; m = np.clip((idx - a) / f, 0, 1) * np.clip((b - idx) / f, 0, 1); duck[:] = np.minimum(duck, 1 - (1 - g) * m)
dip(S(7) - 0.1, E(7) + 0.1, 0.5)
music *= 0.55 + 0.45 * np.clip((np.arange(N) / SR - 27.5) / 0.8, 0, 1) * np.clip((37.0 - np.arange(N) / SR) / 0.6 + 1, 0, 1) * 0 + 0.0
gm = np.ones(N); idx = np.arange(N) / SR
gm *= 0.62 + 0.38 * np.clip((idx - 27.4) / 0.6, 0, 1) * np.clip((36.9 - idx) / 0.5, 0, 1)
gm *= np.clip(idx / 0.3, 0, 1)
music = bp(music, 35, 7500) * duck * gm; music /= max(1e-9, np.abs(music).max()); sfx /= max(1.0, np.abs(sfx).max())
def wr(p, x):
    x = np.clip(x, -1, 1); w = wave.open(p, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype('<i2').tobytes()); w.close()
wr('audio/music.wav', music * 0.9); wr('audio/sfx.wav', sfx * 0.9); print('ok')
