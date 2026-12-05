# Orijinal lo-fi "AVM asansör" müziği (yumuşak elektrik piyano, bas, fırça davul) + basamak "tık-tık" ritmi + efektler. Hepsi numpy ile sentezlenir; dışarıdan örnek yok.
import numpy as np, json, wave
SR = 48000; DUR = 38.0; N = int(SR * DUR); rng = np.random.default_rng(23)
L = json.load(open('timeline_lines.json')); S = lambda i: L[i]['start']; E = lambda i: L[i]['end']
END = E(10); END_CARD = np.ceil((END + 0.25) * 10) / 10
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
# ---- müzik: 92 BPM, Fmaj7 - Em7 - Dm7 - Cmaj7 (4 ölçü döngü); konuşmanın altında sakin zemin
BPM = 92; BEAT = 60 / BPM; music = np.zeros(N)
chords = [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]]; roots = [41, 40, 38, 36]
nb = int(END / BEAT) + 1
for b in range(nb):
    t = b * BEAT; bar = (b // 4) % 4; beat = b % 4
    if beat == 0:
        for n in chords[bar]: add(music, epiano(midi(n), BEAT * 3.6), t + (0.012 * rng.random()), 0.16)
        add(music, bass(midi(roots[bar]), BEAT * 1.7), t, 0.6); add(music, kick(), t, 0.5)
    if beat == 2: add(music, bass(midi(roots[bar] + (7 if bar % 2 else 0)), BEAT * 0.9), t + BEAT * 0.5, 0.35)
    if beat in (1, 3): add(music, brush(), t, 0.35)
    add(music, brush(), t + BEAT * 0.5, 0.15)
    if beat == 0 and bar % 2 == 1: add(music, epiano(midi(chords[bar][3] + 12), BEAT * 1.5), t + BEAT * 2.5, 0.1)
# ---- basamak "tık-tık": hız çizelgesi film ile aynı (speed.js), her basamak adımında bir tık
PITCH = 0.577
keys = [[0, 0.9], [S(3), 0.9], [S(5) - 0.05, 0.9], [S(5) + 0.35, 0.32], [E(6) - 0.2, 0.32], [E(6) + 0.2, 0.9], [S(8) - 0.05, 0.9], [S(8) + 0.35, 0.3], [E(8) - 0.1, 0.3], [S(9) + 0.05, 1.0], [S(9) + 0.6, 5.2], [S(9) + 3.0, 5.2], [E(9) - 0.2, 1.0], [E(9) + 0.4, 0.9], [60, 0.9]]
def sp(tt):
    if tt <= keys[0][0]: return keys[0][1]
    for i in range(1, len(keys)):
        if tt <= keys[i][0]:
            a, va = keys[i - 1]; b, vb = keys[i]; k = (tt - a) / max(b - a, 1e-6); return va + (vb - va) * k * k * (3 - 2 * k)
    return keys[-1][1]
ticks = np.zeros(N); ph = 0.0; dt = 1 / 480; nxt = PITCH; k = 0
for i in range(int(END_CARD / dt)):
    tt = i * dt; ph += sp(tt) * dt
    if ph >= nxt:
        add(ticks, tik(1.0) if k % 2 == 0 else tok(), tt, 0.9 if k % 2 == 0 else 0.6); k += 1; nxt += PITCH
tick_gain = np.ones(N); idx = np.arange(N) / SR
tick_gain *= np.clip((idx - 0.0) / 0.2, 0, 1)
# ---- efektler
sfx = np.zeros(N)
for a, b, txt, _ in [(0.2, 0, 0, 0), (S(1) + 0.15, 0, 0, 0), (S(4) + 0.1, 0, 0, 0), (S(6) + 0.3, 0, 0, 0), (S(8) + 0.1, 0, 0, 0), (S(10) + 0.05, 0, 0, 0)]: add(sfx, pop(), a, 0.55)
for w in [S(1) - 0.04, S(4) - 0.05, S(5) - 0.05, S(6) - 0.05, S(7) - 0.05, S(8) - 0.05, S(9) - 0.05, S(10) - 0.05]: add(sfx, whoosh(0.28, 600, 4500), w - 0.12, 0.35)
add(sfx, rip(0.4), S(1) + 0.7, 0.4); add(sfx, rip(0.3), S(1) + 1.5, 0.35)                      # bant rulosu
add(sfx, pop(), S(1) + 2.95, 0.8); add(sfx, motor(2.6, 0.35), S(1) + 3.0, 1.0)                  # düğme + motor
add(sfx, thud(70, 0.5, 1.0), S(2) + 1.45, 0.9); add(sfx, thud(110, 0.25, 0.6), S(2) + 1.1, 0.5)  # düşüş
add(sfx, whoosh(0.5, 200, 1800), S(2) + 0.5, 0.3)
add(sfx, whistle(0.25), S(3) + 0.0, 0.7); add(sfx, whistle(0.3), S(3) + 0.3, 0.7)               # Bekir'in düdüğü
add(sfx, squeak(0.25), E(7) - 0.1, 0.55)                                                         # çarpı işareti
add(sfx, whoosh(0.4, 400, 3000), S(7) + 1.7, 0.35); add(sfx, thud(90, 0.2, 0.5), S(7) + 2.05, 0.4)  # bağcık sıçraması
add(sfx, whoosh(0.9, 200, 1500), S(9) + 0.1, 0.4)                                                # hızlanma
add(sfx, pop(), S(10) + 0.4, 0.5)
add(sfx, pop(), END_CARD, 0.6); add(sfx, whoosh(0.3, 500, 3000), END_CARD, 0.3)
# ---- müzik zarfları: konuşma bitince (E(10)) durur
gm = np.ones(N); gm *= np.clip(idx / 0.25, 0, 1) * np.clip((END + 0.12 - idx) / 0.12, 0, 1)
tick_gain *= np.clip((END + 0.12 - idx) / 0.12, 0, 1)
music = bp(music, 45, 7000) * gm; music /= max(1e-9, np.abs(music).max())
ticks = ticks * tick_gain; ticks /= max(1e-9, np.abs(ticks).max()); sfx /= max(1.0, np.abs(sfx).max())
def wr(p, x):
    x = np.clip(x, -1, 1); w = wave.open(p, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype('<i2').tobytes()); w.close()
wr('audio/music.wav', music * 0.9); wr('audio/ticks.wav', ticks * 0.9); wr('audio/sfx.wav', sfx * 0.9); print('ok', 'tick sayısı', k)
