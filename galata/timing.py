"""raw_NN.wav (OmniVoice, 24 kHz) -> sessizlik kırp -> tek doğrusal kazanç/konuşmacı -> zaman planı -> voice.wav (60 sn)
Plan: [N_k konuşur] -> sessiz YAKINLAŞTIRMA+TEST boşluğu -> [T_k cevap] ... Boşluklar süreye göre dağıtılır.
Sonra faster-whisper ile kelime zamanları (timeline_lines.json)."""
import os, json, re, sys
import numpy as np, soundfile as sf, librosa
os.environ.setdefault('HF_HUB_DISABLE_XET', '1'); os.environ.setdefault('HF_HOME', os.path.abspath('../models/hf'))
HERE = os.path.dirname(os.path.abspath(__file__)); os.chdir(HERE)
SR = 48000; END_TXT = 57.85
L = json.load(open('lines.json', encoding='utf8'))
def load(i):
    y, sr = sf.read(f'audio/raw_{i:02d}.wav'); y = librosa.resample(y.astype(np.float32), orig_sr=sr, target_sr=SR)
    thr = 0.012 * np.abs(y).max(); idx = np.where(np.abs(y) > thr)[0]; return y[max(0, idx[0] - int(0.02 * SR)): idx[-1] + int(0.06 * SR)]
Y = [load(i) for i in range(len(L))]
# one linear gain per speaker (same average loudness for both voices, peak-safe)
rms = lambda ys: float(np.sqrt(np.mean(np.concatenate(ys) ** 2)))
target = 0.085
G = {}
for sp in 'NT':
    ys = [Y[i] for i, (s, _) in enumerate(L) if s == sp]; G[sp] = target / rms(ys)
    pk = max(np.abs(y).max() for y in ys) * G[sp]; G[sp] = G[sp] * min(1.0, 0.89 / pk)
Y = [Y[i] * G[L[i][0]] for i in range(len(L))]
dur = [len(y) / SR for y in Y]
GAP_AFTER_T = 0.32; START = 0.12
slots = []
n_steps = 7
tot_speech = sum(dur) + START + GAP_AFTER_T * (n_steps - 1)
Z = (END_TXT - tot_speech) / n_steps
print('konuşma %.2f sn, yakınlaştırma boşluğu %.2f sn/adım' % (sum(dur), Z))
if Z < 1.3: print('UYARI: boşluk 1,3 sn altında, metni kısalt')
Z = min(Z, 3.2)
t = START; plan = [(0, t)]; t += dur[0]
for k in range(1, 8):
    ni, ti = 2 * k - 1, 2 * k
    t += 0.0 if k == 1 else GAP_AFTER_T; t += 0.0 if k == 1 else 0.0
    if k == 1: t += 0.45
    plan.append((ni, t)); t += dur[ni] + Z; plan.append((ti, t)); t += dur[ti]
print('son konuşma sonu %.2f sn' % t)
buf = np.zeros(SR * 60, np.float32)
out = []
for i, st in plan:
    s0 = int(st * SR); buf[s0:s0 + len(Y[i])] += Y[i]
    out.append(dict(i=i, sp=L[i][0], text=L[i][1], start=round(st, 3), end=round(st + dur[i], 3)))
out.sort(key=lambda o: o['i'])
sf.write('audio/voice.wav', np.clip(buf, -1, 1), SR, subtype='PCM_16')
from faster_whisper import WhisperModel
wh = WhisperModel('small', compute_type='int8')
a16 = librosa.resample(buf, orig_sr=SR, target_sr=16000)
for o in out:
    st = max(0, int((o['start'] - 0.05) * 16000)); en = int((o['end'] + 0.1) * 16000)
    r, _ = wh.transcribe(a16[st:en], language='tr', word_timestamps=True, initial_prompt=o['text'])
    ws = [w for x in r for w in x.words]; sw = o['text'].split(); ok = len(ws) == len(sw)
    o['words'] = []
    for k, w in enumerate(sw):
        if ok: a0, b0 = st / 16000 + ws[k].start, st / 16000 + ws[k].end
        else: dd = o['end'] - o['start']; a0 = o['start'] + dd * k / len(sw); b0 = a0 + dd / len(sw)
        o['words'].append(dict(w=w, s=round(a0, 3), e=round(b0, 3)))
    print(o['i'], o['sp'], o['start'], o['end'], 'whisper-eşleşme' if ok else 'eşit-bölme')
json.dump(out, open('timeline_lines.json', 'w'), ensure_ascii=False, indent=0)
