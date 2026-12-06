# Orijinal gergin-komik lo-fi müzik (yumuşak elektrik piyano, pizzicato bas, fırça, tahta blok) + asansör efektleri (PAT, KÜT, BAM, regülatör, fren). Hepsi numpy ile sentezlenir; dışarıdan örnek yok.
import os; os.chdir(os.path.dirname(os.path.abspath(__file__)))
import numpy as np, json, wave
SR = 48000; DUR = 42.0; N = int(SR * DUR); rng = np.random.default_rng(57)
L = json.load(open('timeline_lines.json')); S = lambda i: L[i]['start']; E = lambda i: L[i]['end']
EV = json.load(open('events.json')); AN = EV['an']; END = E(len(L) - 1); END_CARD = EV['end']
def add(buf, x, t, g=1.0):
    i = int(t * SR)
    if i < 0 or i >= len(buf): return
    x = x[:len(buf) - i]; buf[i:i + len(x)] += x * g
t_ = lambda d: np.arange(int(d * SR)) / SR
def noise(d): return rng.uniform(-1, 1, int(d * SR))
def bp(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X[(f < lo) | (f > hi)] = 0; return np.fft.irfft(X, len(x))
midi = lambda n: 440 * 2 ** ((n - 69) / 12)
def epiano(f, d):
    tt = t_(d); x = np.sin(2 * np.pi * f * tt) + 0.35 * np.sin(2 * np.pi * 2 * f * tt) * np.exp(-tt * 6) + 0.12 * np.sin(2 * np.pi * 4.01 * f * tt) * np.exp(-tt * 14)
    return x * np.minimum(1, tt / 0.006) * np.exp(-tt * 2.6) * np.minimum(1, (d - tt) / 0.08)
def bass(f, d): tt = t_(d); return (np.sin(2 * np.pi * f * tt) + 0.25 * np.sin(4 * np.pi * f * tt)) * np.minimum(1, tt / 0.01) * np.exp(-tt * 3) * np.minimum(1, (d - tt) / 0.05)
def brush(): d = 0.12; return bp(noise(d), 3000, 9000) * np.exp(-t_(d) * 35)
def kick(): d = 0.2; tt = t_(d); return np.sin(2 * np.pi * np.cumsum(50 + 70 * np.exp(-tt * 35)) / SR) * np.exp(-tt * 14)
def tik(g=1.0): d = 0.035; tt = t_(d); return (bp(noise(d), 1800, 6000) * np.exp(-tt * 140) + np.sin(2 * np.pi * 950 * tt) * np.exp(-tt * 160) * 0.6) * g
def tok(): d = 0.045; tt = t_(d); return (bp(noise(d), 500, 2500) * np.exp(-tt * 110) + np.sin(2 * np.pi * 520 * tt) * np.exp(-tt * 120) * 0.7)
def whoosh(d=0.5, lo=300, hi=3500):
    x = noise(d); n = len(x); out = np.zeros(n); w = 1024
    for i in range(0, n - w, w // 2):
        c = lo + (hi - lo) * (i / n); out[i:i + w] += bp(x[i:i + w], c * 0.6, c * 1.4) * np.hanning(w)
    return out * np.sin(np.linspace(0, np.pi, n)) ** 2
def pop(): d = 0.08; tt = t_(d); return np.sin(2 * np.pi * (500 + 900 * np.exp(-tt * 40)) * tt) * np.exp(-tt * 45) * 0.7
def thud(f=60, d=0.45, g=1.0): tt = t_(d); return (np.sin(2 * np.pi * f * tt) * np.exp(-tt * 9) + bp(noise(d), 40, 400) * np.exp(-tt * 16) * 0.6) * g
def whistle(d=0.28, f=2900): tt = t_(d); fr = f * (1 + 0.02 * np.sin(2 * np.pi * 38 * tt)); return np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.minimum(1, tt / 0.01) * np.minimum(1, (d - tt) / 0.03) * 0.5 + bp(noise(d), 2500, 5000) * 0.07
def rip(d=0.35): tt = t_(d); return bp(noise(d), 1500, 7000) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 70 * tt))) * np.minimum(1, tt / 0.02) * np.minimum(1, (d - tt) / 0.05)
def squeak(d=0.25): tt = t_(d); fr = 1400 + 900 * tt / d; return np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.minimum(1, tt / 0.01) * np.exp(-tt * 6) * 0.5 + bp(noise(d), 3000, 8000) * 0.08
def motor(d, g=1.0): tt = t_(d); f = 55 + 70 * np.minimum(1, tt / 0.8); return (np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.4 * np.sin(4 * np.pi * np.cumsum(f) / SR)) * np.minimum(1, tt / 0.1) * np.minimum(1, (d - tt) / 0.3) * g


def boing(d=0.35): tt = t_(d); fr = 300 + 500 * np.sin(2 * np.pi * 4 * tt) * np.exp(-tt * 5) + 200 * np.exp(-tt * 4); return np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-tt * 5) * 0.5
def creak(d, f0=420, f1=1100): tt = t_(d); fr = f0 + (f1 - f0) * tt / d + 25 * np.sin(2 * np.pi * 17 * tt); return (np.sin(2 * np.pi * np.cumsum(fr) / SR) * 0.4 + bp(noise(d), 1500, 4500) * 0.1) * np.minimum(1, tt / 0.05) * np.minimum(1, (d - tt) / 0.08)
def snap(): d = 0.14; tt = t_(d); return (bp(noise(d), 1500, 9000) * np.exp(-tt * 60) + np.sin(2 * np.pi * 1700 * tt) * np.exp(-tt * 70) * 0.8)
def metal(): d = 0.18; tt = t_(d); return (np.sin(2 * np.pi * 2400 * tt) + 0.5 * np.sin(2 * np.pi * 3770 * tt)) * np.exp(-tt * 22) * 0.35 + bp(noise(d), 3000, 9000) * np.exp(-tt * 70) * 0.3
def W(i, k): return L[i]['words'][k]['s']
def pat():
    d = 0.35; tt = t_(d); crack = bp(noise(d), 1200, 9000) * np.exp(-tt * 70) + np.sin(2 * np.pi * 2100 * tt) * np.exp(-tt * 90) * 0.8
    whip = bp(noise(d), 300, 2500) * np.exp(-tt * 12) * (0.5 + 0.5 * np.sin(2 * np.pi * 38 * tt)) * 0.35
    return crack + whip
def clank(d=0.5):
    tt = t_(d); return (np.sin(2 * np.pi * 330 * tt) * 0.5 + np.sin(2 * np.pi * 880 * tt) * 0.4 + np.sin(2 * np.pi * 1450 * tt) * 0.3) * np.exp(-tt * 14) + bp(noise(d), 800, 7000) * np.exp(-tt * 40) * 0.5
def fall(d, f0=1900, f1=500):
    tt = t_(d); fr = f0 + (f1 - f0) * (tt / d) ** 0.8; return (np.sin(2 * np.pi * np.cumsum(fr) / SR) * 0.35 + bp(noise(d), 600, 3000) * 0.12) * np.minimum(1, tt / 0.04) * np.minimum(1, (d - tt) / 0.04)
def rewind(d):
    tt = t_(d); fr = 250 + 1700 * (tt / d) ** 1.5; x = np.sin(2 * np.pi * np.cumsum(fr) / SR) * 0.3 + bp(noise(d), 800, 5000) * 0.1
    return x * np.minimum(1, tt / 0.03) * np.minimum(1, (d - tt) / 0.04) * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 26 * tt)))
def ratchet(d, r0, r1, g=1.0):
    out = np.zeros(int(d * SR)); ph = 0.0; nxt = 1.0
    for i in range(len(out)):
        r = r0 + (r1 - r0) * (i / len(out)) ** 1.6; ph += r / SR
        if ph >= nxt:
            nxt += 1.0; c = bp(noise(0.02), 1500, 7000) * np.exp(-t_(0.02) * 220) + np.sin(2 * np.pi * 1300 * t_(0.02)) * np.exp(-t_(0.02) * 200) * 0.5
            j = min(i, len(out) - len(c)); out[j:j + len(c)] += c
    return out * np.minimum(1, t_(d) / 0.02) * g
def squeeze(d):
    tt = t_(d); fr = 300 + 900 * (tt / d); return (np.sin(2 * np.pi * np.cumsum(fr) / SR) * 0.25 + bp(noise(d), 2000, 6000) * 0.12) * np.minimum(1, tt / 0.03) * np.exp(-tt * 1.5) * np.minimum(1, (d - tt) / 0.05)
def sizzle(d=0.5): tt = t_(d); return bp(noise(d), 4000, 9500) * np.exp(-tt * 7) * (0.5 + 0.5 * rng.random(len(tt)))
def spring(d=0.45): tt = t_(d); fr = 180 + 90 * np.sin(2 * np.pi * 9 * tt) * np.exp(-tt * 6); return np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-tt * 7) * 0.5 + bp(noise(d), 1500, 5000) * np.exp(-tt * 30) * 0.15
def hum(d, f=52, g=1.0): tt = t_(d); return (np.sin(2 * np.pi * f * tt) + 0.5 * np.sin(2 * np.pi * 2 * f * tt) + 0.2 * np.sin(2 * np.pi * 3 * f * tt)) * np.minimum(1, tt / 0.2) * np.minimum(1, (d - tt) / 0.2) * g
def pluck(f, d=0.35): tt = t_(d); return (np.sin(2 * np.pi * f * tt) + 0.3 * np.sin(4 * np.pi * f * tt)) * np.exp(-tt * 9) * np.minimum(1, tt / 0.004)
def wood(): d = 0.05; tt = t_(d); return np.sin(2 * np.pi * 820 * tt) * np.exp(-tt * 90) * 0.7 + bp(noise(d), 1000, 3500) * np.exp(-tt * 120) * 0.3
# ---- müzik: 88 BPM, Am - Dm - E7 - Am (gergin ama şakacı): piyano akoru, pizzicato bas, fırça, tahta blok tik-tak
BPM = 88; BEAT = 60 / BPM; music = np.zeros(N)
chords = [[57, 60, 64, 67], [53, 57, 62, 65], [52, 56, 62, 64], [57, 60, 64, 69]]; roots = [45, 38, 40, 45]
for b in range(int(END / BEAT) + 2):
    t = b * BEAT; bar = (b // 4) % 4; beat = b % 4
    if beat == 0:
        for n in chords[bar]: add(music, epiano(midi(n), BEAT * 3.2), t + (0.012 * rng.random()), 0.13)
        add(music, bass(midi(roots[bar]), BEAT * 1.4), t, 0.55); add(music, kick(), t, 0.35)
    if beat == 1: add(music, pluck(midi(roots[bar] + 12), 0.3), t + BEAT * 0.5, 0.35)
    if beat == 2: add(music, bass(midi(roots[bar] + (7 if bar % 2 else 0)), BEAT * 0.8), t + BEAT * 0.5, 0.35)
    if beat in (1, 3): add(music, brush(), t, 0.28)
    add(music, wood(), t + (BEAT * 0.5 if beat % 2 else 0), 0.35 if beat % 2 == 0 else 0.22)
    if beat == 3 and bar % 2 == 1: add(music, epiano(midi(chords[bar][2] + 12), BEAT * 1.0), t + BEAT * 0.5, 0.08)
idx = np.arange(N) / SR
# ---- efektler (olaylar events.json'dan: filmle aynı saat)
sfx = np.zeros(N); amb = np.zeros(N)
T2s, T2i, T3s, T3i = AN['T2s'], AN['T2i'], AN['T3s'], AN['T3i']; tK = AN['tK']
for name, t in EV['ev']:
    if name == 'pat': add(sfx, pat(), t, 0.9)
    elif name == 'kut': add(sfx, creak(0.12, 500, 1600), t - 0.14, 0.4); add(sfx, clank(0.55), t - 0.01, 0.85); add(sfx, thud(70, 0.45, 1.0), t - 0.01, 0.8)
    elif name == 'bam': add(sfx, thud(55, 0.55, 1.0), t, 0.9); add(sfx, spring(0.5), t, 0.6); add(sfx, metal(), t + 0.02, 0.5)
    elif name == 'rewind': pass
    elif name == 'pop': add(sfx, pop(), t, 0.4)
    elif name == 'wipe': add(sfx, whoosh(0.26, 600, 4500), t - 0.12, 0.3)
    elif name == 'end': add(sfx, pop(), t, 0.6); add(sfx, whoosh(0.3, 500, 3000), t, 0.3)
    elif name == 'hop': add(sfx, boing(0.4), t - 0.05, 0.6); add(sfx, thud(75, 0.3, 0.8), t + 0.52, 0.7)
    elif name == 'tak': add(sfx, clank(0.5), t, 0.9); add(sfx, sizzle(0.6), t + 0.02, 0.6); add(sfx, squeeze(0.5), t - 0.15, 0.5)
    elif name == 'gov': pass
    elif name == 'lock': add(sfx, clank(0.7), t, 1.0); add(sfx, thud(90, 0.3, 0.7), t, 0.6)
# düşüş ıslıkları, geri sarma, motor uğultusu, regülatör mandalı, yavaş çekimde kasılma
add(sfx, fall(T2i - T2s - 0.04), T2s + 0.02, 0.45); add(sfx, fall(T3i - T3s - 0.04), T3s + 0.02, 0.45)
add(sfx, rewind(AN['RW1'] - AN['RW0']), AN['RW0'], 0.55)
add(amb, hum(AN['C0'] - AN['B0'] + 0.1, 52, 1.0), AN['B0'] - 0.05, 0.2)                              # kendi asansörümün motoru (tek halat)
add(sfx, fall(tK - 0.4 + 0.05, 1500, 700), 0.4, 0.4)                                               # hook: düşüş
add(sfx, ratchet(AN['GOVLOCK'] - W(7, 5), 6, 40, 1.0), W(7, 5), 0.5)                               # regülatör çarkı hızlanır
add(sfx, ratchet(W(7, 5) - AN['H0'] + 0.1, 5, 8, 1.0), AN['H0'] - 0.05, 0.35)
add(sfx, whoosh(1.0, 120, 600), AN['I0'], 0.35)                                             # yavaş çekim hışırtısı
add(sfx, squeeze(W(8, 7) - W(8, 3)), W(8, 3), 0.5)                                                 # takoz rayı sıkar
# ---- müzik zarfı: son replikte durur
gm = np.clip(idx / 0.25, 0, 1) * np.clip((END + 0.12 - idx) / 0.12, 0, 1)
music = bp(music, 45, 7000) * gm; music /= max(1e-9, np.abs(music).max())
amb = amb / max(1e-9, np.abs(amb).max()); sfx /= max(1.0, np.abs(sfx).max())
def wr(p, x):
    x = np.clip(x, -1, 1); w = wave.open(p, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype('<i2').tobytes()); w.close()
wr('audio/music.wav', music * 0.9); wr('audio/ticks.wav', amb * 0.9); wr('audio/sfx.wav', sfx * 0.9); print('ok')
