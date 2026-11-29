"""ElevenLabs satırları (audio/el3/lNN.mp3) -> kırp -> tek doğrusal kazanç/konuşmacı -> sıralı zaman planı -> voice.wav
+ faster-whisper kelime zamanları -> timeline_lines.json. old_slots.json: eski görsel olay zamanları (film.js zaman eşlemesi için)."""
import os, json, numpy as np, soundfile as sf, librosa
os.environ.setdefault('HF_HUB_DISABLE_XET', '1'); os.environ.setdefault('HF_HOME', os.path.abspath('../models/hf'))
HERE = os.path.dirname(os.path.abspath(__file__)); os.chdir(HERE)
SR = 48000; END_TXT = 58.25
L = json.load(open('lines_el.json', encoding='utf8')); n = len(L)
def load(i):
    p = f'audio/el3/l{i:02d}.wav'
    os.system(f'ffmpeg -nostdin -v error -y -i audio/el3/l{i:02d}.mp3 -ac 1 -ar {SR} {p}')
    y, sr = sf.read(p); y = y.astype(np.float32)
    thr = 0.012 * np.abs(y).max(); idx = np.where(np.abs(y) > thr)[0]; return y[max(0, idx[0] - int(0.02 * SR)): idx[-1] + int(0.08 * SR)]
Y = [load(i) for i in range(n)]
# one linear gain per speaker (same average loudness, peak-safe)
rms = lambda ys: float(np.sqrt(np.mean(np.concatenate(ys) ** 2))); G = {}
for sp in 'TM':
    ys = [Y[i] for i in range(n) if L[i][0] == sp]; G[sp] = 0.085 / rms(ys); pk = max(np.abs(y).max() for y in ys) * G[sp]; G[sp] *= min(1.0, 0.89 / pk)
Y = [Y[i] * G[L[i][0]] for i in range(n)]; dur = [len(y) / SR for y in Y]
START = 0.1; gap_min = 0.12
slack = END_TXT - START - sum(dur); gap = max(gap_min, slack / (n - 1)) if slack > 0 else gap_min
print('konuşma %.2f sn, aralık %.2f sn' % (sum(dur), gap))
if slack < gap_min * (n - 1): print('UYARI: süre taşıyor, metni kısalt (%.2f sn eksik)' % (gap_min * (n - 1) - slack))
gap = min(gap, 0.45)
buf = np.zeros(SR * 60, np.float32); out = []; t = START
for i in range(n):
    s0 = int(t * SR); buf[s0:s0 + len(Y[i])] += Y[i]
    out.append(dict(i=i, sp=L[i][0], text=L[i][1], start=round(t, 3), end=round(t + dur[i], 3))); t += dur[i] + gap
print('son konuşma sonu %.2f sn' % (t - gap))
sf.write('audio/voice.wav', np.clip(buf, -1, 1), SR, subtype='PCM_16')
from faster_whisper import WhisperModel
wh = WhisperModel('small', compute_type='int8'); a16 = librosa.resample(buf, orig_sr=SR, target_sr=16000)
for o in out:
    st = max(0, int((o['start'] - 0.05) * 16000)); en = int((o['end'] + 0.1) * 16000)
    r, _ = wh.transcribe(a16[st:en], language='tr', word_timestamps=True, initial_prompt=o['text'])
    ws = [w for x in r for w in x.words]; sw = o['text'].split(); ok = len(ws) == len(sw); o['words'] = []
    for k, w in enumerate(sw):
        if ok: a0, b0 = st / 16000 + ws[k].start, st / 16000 + ws[k].end
        else: dd = o['end'] - o['start']; a0 = o['start'] + dd * k / len(sw); b0 = a0 + dd / len(sw)
        o['words'].append(dict(w=w, s=round(a0, 3), e=round(b0, 3)))
    print(o['i'], o['sp'], o['start'], o['end'], 'whisper-eşleşme' if ok else 'eşit-bölme')
json.dump(out, open('timeline_lines.json', 'w'), ensure_ascii=False, indent=0)
