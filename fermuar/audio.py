# Orijinal lo-fi müzik (yumuşak elektrik piyano, bas, fırça) + dikiş makinesi ritmi + fermuar "zzzip/çıt" efektleri. Hepsi numpy ile sentezlenir; dışarıdan örnek yok.
import os; os.chdir(os.path.dirname(os.path.abspath(__file__)))
import numpy as np, json, wave
SR = 48000; DUR = 37.0; N = int(SR * DUR); rng = np.random.default_rng(31)
L = json.load(open('timeline_lines.json')); S = lambda i: L[i]['start']; E = lambda i: L[i]['end']
END = E(8); END_CARD = np.ceil((END + 1.6) * 10) / 10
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

def W(i, k): return L[i]['words'][k]['s']
def zipsnd(d, f0, f1, g=1.0):
    """Fermuar dişleri sırayla geçerken: f0->f1 Hz hızlanan/yavaşlayan küçük tıklar + hışırtı yatağı."""
    out = np.zeros(int(d * SR)); ph = 0.0; nxt = 1.0
    for i in range(len(out)):
        f = f0 + (f1 - f0) * i / len(out); ph += f / SR
        if ph >= nxt:
            nxt += 1.0; c = bp(noise(0.012), 2500, 9000) * np.exp(-t_(0.012) * 400)
            j = min(i, len(out) - len(c)); out[j:j + len(c)] += c * (0.6 + 0.4 * rng.random())
    bed = bp(noise(d), 1800, 7000) * 0.05; env = np.minimum(1, t_(d) / 0.03) * np.minimum(1, (d - t_(d)) / 0.05)
    return (out + bed) * env * g
def boing(d=0.35): tt = t_(d); fr = 300 + 500 * np.sin(2 * np.pi * 4 * tt) * np.exp(-tt * 5) + 200 * np.exp(-tt * 4); return np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-tt * 5) * 0.5
def creak(d, f0=420, f1=1100): tt = t_(d); fr = f0 + (f1 - f0) * tt / d + 25 * np.sin(2 * np.pi * 17 * tt); return (np.sin(2 * np.pi * np.cumsum(fr) / SR) * 0.4 + bp(noise(d), 1500, 4500) * 0.1) * np.minimum(1, tt / 0.05) * np.minimum(1, (d - tt) / 0.08)
def snap(): d = 0.14; tt = t_(d); return (bp(noise(d), 1500, 9000) * np.exp(-tt * 60) + np.sin(2 * np.pi * 1700 * tt) * np.exp(-tt * 70) * 0.8)
def metal(): d = 0.18; tt = t_(d); return (np.sin(2 * np.pi * 2400 * tt) + 0.5 * np.sin(2 * np.pi * 3770 * tt)) * np.exp(-tt * 22) * 0.35 + bp(noise(d), 3000, 9000) * np.exp(-tt * 70) * 0.3
# ---- müzik: 96 BPM (yarım vuruş = 0.3125 sn = dikiş makinesi iğnesi), Dm9 - G13 - Cmaj7 - Am7
BPM = 96; BEAT = 60 / BPM; music = np.zeros(N)
chords = [[50, 57, 60, 64], [55, 59, 62, 64], [48, 55, 59, 64], [45, 52, 55, 60]]; roots = [38, 43, 36, 33]
for b in range(int(END / BEAT) + 2):
    t = b * BEAT; bar = (b // 4) % 4; beat = b % 4
    if beat == 0:
        for n in chords[bar]: add(music, epiano(midi(n), BEAT * 3.6), t + (0.012 * rng.random()), 0.16)
        add(music, bass(midi(roots[bar]), BEAT * 1.7), t, 0.6); add(music, kick(), t, 0.45)
    if beat == 2: add(music, bass(midi(roots[bar] + (7 if bar % 2 else 0)), BEAT * 0.9), t + BEAT * 0.5, 0.35)
    if beat in (1, 3): add(music, brush(), t, 0.3)
    if beat == 3 and bar % 2 == 0: add(music, epiano(midi(chords[bar][3] + 12), BEAT * 1.2), t + BEAT * 0.5, 0.09)
# ---- dikiş makinesi: iğne sinüsü film ile aynı (3.2 Hz), her inişte bir "tak"
mach = np.zeros(N); NEEDLE = 1 / 3.2
for k in range(int(END_CARD / NEEDLE)): add(mach, tik(1.0) if k % 2 == 0 else tok(), 0.08 + k * NEEDLE + NEEDLE * 0.75, 0.55 if k % 2 == 0 else 0.4)
idx = np.arange(N) / SR; mach *= np.clip(idx / 0.3, 0, 1) * np.clip((END + 0.12 - idx) / 0.12, 0, 1)
# ---- efektler
sfx = np.zeros(N)
add(sfx, zipsnd(0.9, 55, 75, 1.0), S(0) + 0.15, 0.55)                                          # A: fermuar yukarı, arkası açılıyor
add(sfx, whoosh(0.35, 400, 3500), W(0, 5) - 0.05, 0.35)                                       # atma hamlesi
add(sfx, whoosh(0.35, 700, 4000), S(1) - 0.3, 0.3); add(sfx, pop(), S(1) + 0.3, 0.5)         # Şükran girer
add(sfx, zipsnd(0.4, 60, 90, 1.0), S(1) + 0.15, 0.45)
for i in range(8): add(sfx, tok(), W(2, 2) + i * 0.1, 0.5)                                    # düz dişler dizilir
for i in range(12): add(sfx, tik(1.0), S(3) + 0.05 + rng.random() * 0.8, 0.5)                 # dağılma
add(sfx, thud(80, 0.3, 0.8), S(3) + 0.1, 0.6)
add(sfx, pop(), W(4, 3) - 0.1, 0.5); add(sfx, pop(), W(4, 7) + 0.9, 0.45)                    # tümsek/çukur vurgusu
add(sfx, tok(), W(4, 10), 0.8); add(sfx, tik(1.0), W(4, 10) + 0.02, 0.6)                      # oturma "tık"
add(sfx, boing(0.4), W(5, 5), 0.6); add(sfx, tok(), W(5, 3), 0.7)                             # kaçak diş
add(sfx, zipsnd(L[6]['words'][11]['s'] - W(6, 1) - 0.4, 40, 95, 1.0), S(6) + 0.3, 0.7)        # G: sürgü kapanırken (hızlanan)
add(sfx, zipsnd(E(6) - W(6, 11) - 0.1, 95, 45, 1.0), W(6, 11) + 0.05, 0.7)                    # açılırken
add(sfx, pop(), W(6, 1) - 0.05, 0.5); add(sfx, pop(), W(6, 13) - 0.05, 0.5)
add(sfx, creak(W(7, 8) - W(7, 6) + 0.1), W(7, 6) - 0.05, 0.5); add(sfx, metal(), W(7, 8) + 0.1, 0.75)  # H1: pense sıkıyor
add(sfx, zipsnd(E(7) - W(7, 10), 45, 100, 1.0), W(7, 10), 0.7)                                # fermuar kapanır
add(sfx, creak(W(8, 10) - W(8, 6) - 0.1, 400, 1500), W(8, 6), 0.55)                           # Teyfik fazla sıkıyor
add(sfx, snap(), W(8, 10), 1.0); add(sfx, zipsnd(0.5, 80, 50, 1.0), W(8, 10) + 0.05, 0.55)    # ÇIT! + fermuar tekrar açılır
for w in [s['a'] for s in []]: pass
for w in [S(1) - 0.05, S(2) - 0.05, S(3) - 0.05, S(4) - 0.05, S(5) - 0.05, S(6) - 0.05, S(7) - 0.05, WS_H2 if (WS_H2 := W(7, 9) - 0.05) else 0, S(8) - 0.05]: add(sfx, whoosh(0.26, 600, 4500), w - 0.12, 0.3)
add(sfx, pop(), END_CARD, 0.6); add(sfx, whoosh(0.3, 500, 3000), END_CARD, 0.3)
for t0 in [0.2, S(2) + 0.2, W(4, 3) - 0.05, W(6, 1) - 0.05, W(7, 4) - 0.05, W(8, 10) - 0.15]: add(sfx, pop(), t0, 0.4)  # etiket pop
# ---- müzik zarfı: son replikte durur
gm = np.clip(idx / 0.25, 0, 1) * np.clip((END + 0.12 - idx) / 0.12, 0, 1)
music = bp(music, 45, 7000) * gm; music /= max(1e-9, np.abs(music).max())
mach = mach / max(1e-9, np.abs(mach).max()); sfx /= max(1.0, np.abs(sfx).max())
def wr(p, x):
    x = np.clip(x, -1, 1); w = wave.open(p, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype('<i2').tobytes()); w.close()
wr('audio/music.wav', music * 0.9); wr('audio/ticks.wav', mach * 0.9); wr('audio/sfx.wav', sfx * 0.9); print('ok')
