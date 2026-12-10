# Derin deniz ambiyansı + gizem sentezi (100 BPM nabız), dişli tik/tak, kabarcık, su sesi efektleri. Hepsi numpy ile sentezlenir; dışarıdan örnek ses yok.
import os; os.chdir(os.path.dirname(os.path.abspath(__file__)))
import numpy as np, json, wave
SR = 48000; DUR = 40.0; N = int(SR * DUR); rng = np.random.default_rng(2024)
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
    return out
def chime(f=1760, d=1.2): tt = t_(d); return (np.sin(2 * np.pi * f * tt) + 0.4 * np.sin(2 * np.pi * f * 1.5 * tt) + 0.2 * np.sin(2 * np.pi * f * 2.01 * tt)) * np.exp(-tt * 3.2) * 0.5
def drone(f, d, g=1.0):
    tt = t_(d); x = (np.sin(2 * np.pi * f * tt) + 0.5 * np.sin(2 * np.pi * f * 2.003 * tt) + 0.3 * np.sin(2 * np.pi * f * 3.01 * tt)) * (0.8 + 0.2 * np.sin(2 * np.pi * 0.35 * tt)); return x * env(d, 0.6, 0.8) * g
def pluck(f, d=0.5): tt = t_(d); return (np.sin(2 * np.pi * f * tt) + 0.35 * np.sin(4 * np.pi * f * tt) * np.exp(-tt * 8) + 0.1 * np.sin(2 * np.pi * 5.1 * f * tt) * np.exp(-tt * 25)) * np.exp(-tt * 7) * np.minimum(1, tt / 0.003)
# ---- müzik: 100 BPM, derin deniz gizem; Am9 - Fmaj7 - Dm9 - E7 (her akor 4 vuruş)
BPM = 100; BEAT = 60 / BPM; music = np.zeros(N); chords = [[45, 57, 64, 67, 71], [41, 57, 64, 69, 72], [38, 57, 62, 65, 72], [40, 56, 62, 64, 68]]
for b in range(int(END_CARD / BEAT) + 2):
    t = b * BEAT; ci = (b // 4) % 4; beat = b % 4; ch = chords[ci]
    if beat == 0:
        for k, n in enumerate(ch): add(music, drone(midi(n), BEAT * 4.2, 0.30 if k == 0 else 0.13), t - 0.1)
    if beat in (0, 2): add(music, thud(midi(ch[0]) , 0.5), t, 0.5)
    add(music, tik(0.5 if beat % 2 == 0 else 0.3), t + BEAT * 0.5, 1.0)
    if beat in (1, 3): add(music, tak(0.35), t, 1.0)
    for sub in range(2):
        nn = ch[1 + (b * 2 + sub * 3 + (b // 3)) % 4] + (12 if (b + sub) % 3 == 0 else 0)
        if (b + sub) % 2 == 0: add(music, pluck(midi(nn + 12), 0.55), t + sub * BEAT / 2, 0.20)
# yankı
dl = int(0.36 * SR); fb = 0.38; out = music.copy()
for k in range(1, 5): out[k * dl:] += music[:N - k * dl] * (fb ** k)
music = out
# ---- ambiyans: su gümbürtüsü + yavaş akım
tt = np.arange(N) / SR; amb = bp(rng.uniform(-1, 1, N), 40, 400) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.11 * tt + 1) ** 2) * 0.7
amb += np.sin(2 * np.pi * 38 * tt) * 0.3 * (0.6 + 0.4 * np.sin(2 * np.pi * 0.07 * tt))
for i in range(60): add(amb, blub(rng.uniform(280, 700), rng.uniform(0.08, 0.2)), rng.uniform(0.2, END_CARD - 0.5), rng.uniform(0.1, 0.3))
# ---- efektler
sfx = np.zeros(N); add(sfx, whoosh(1.4, 250, 3500), 0.0, 0.5); add(sfx, blub(420, 0.2), 0.3, 0.6)
for k, pt in enumerate(EV['popT']): add(sfx, tik(0.8, 1700 + (k % 5) * 90) if k % 2 == 0 else tak(0.8, 760 + (k % 5) * 50), pt, 1.0)
add(sfx, shimmer(1.0), B[2] + 0.12, 0.5)
add(sfx, whoosh(0.7, 200, 3000), B[3] + 0.0, 0.5); add(sfx, clank(0.7), B[3] + 0.7, 0.55); add(sfx, whoosh(0.6, 3000, 300), B[3] + 0.7, 0.3)
add(sfx, whoosh(0.5, 2500, 250), B[4] - 0.1, 0.4); add(sfx, clank(0.4), B[4] + 0.35, 0.4)
add(sfx, sweep_up(0.8, 100, 800), B[4] + (B[5] - B[4]) * 0.4, 0.3); add(sfx, thud(48, 0.9), B[4] + (B[5] - B[4]) * 0.8, 0.5)
add(sfx, whoosh(0.7, 300, 2800), B[5] - 0.05, 0.5)
for st in EV['olSteps']: add(sfx, clank(0.35), st, 0.5); add(sfx, tak(1.0, 520), st + 0.03, 0.8)
add(sfx, ratchet(B[7] - B[6] - 0.5, 6, 22), B[6] + 0.3, 0.6); add(sfx, shimmer(0.7), B[6] + 0.2, 0.3)
for bb in (B[7], B[8], B[9]): add(sfx, whoosh(0.42, 400, 5000), bb - 0.2, 0.55)
for k in range(10): add(sfx, tik(0.7, 1500 + 80 * k), B[7] + 0.4 + k * (B[8] - B[7] - 0.6) / 10, 0.5)
add(sfx, drone(55, B[9] - B[8] + 0.4, 0.9), B[8] - 0.1, 0.5); add(sfx, thud(45, 1.0), B[8], 0.5)
for gi, ft in EV['foundT'].items(): add(sfx, chime(1500 + (int(gi) % 4) * 220, 0.5), ft, 0.4)
add(sfx, sweep_down(1.2, 1200, 90), B[10] + 0.3, 0.45); add(sfx, whoosh(1.4, 3000, 300), B[10] + 0.8, 0.5); add(sfx, thud(50, 1.0), END_CARD - 0.4, 0.5)
add(sfx, chime(1320, 1.4), END_CARD + 0.05, 0.8); add(sfx, whoosh(0.4, 400, 3000), END_CARD, 0.4)
for k, d in enumerate([0.45, 0.6, 1.1, 1.4]): add(sfx, tik(0.7, 1800 + 150 * k), END_CARD + d, 0.7)
gm = np.clip(tt / 0.4, 0, 1) * np.clip((END_CARD + 0.6 - tt) / 0.9, 0, 1)
music = bp(music, 40, 9000) * gm; music /= max(1e-9, np.abs(music).max())
amb = amb * np.clip(tt / 0.5, 0, 1) * np.clip((END_CARD + 1.5 - tt) / 1.2, 0, 1); amb /= max(1e-9, np.abs(amb).max()); sfx /= max(1.0, np.abs(sfx).max())
def wr(p, x):
    x = np.clip(x, -1, 1); w = wave.open(p, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype('<i2').tobytes()); w.close()
os.makedirs('audio', exist_ok=True); wr('audio/music.wav', music * 0.9); wr('audio/ticks.wav', amb * 0.9); wr('audio/sfx.wav', sfx * 0.9); print('ok')
