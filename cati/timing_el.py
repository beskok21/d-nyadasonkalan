"""ElevenLabs satırları (audio/el/lNN.mp3) -> kırp -> tek doğrusal kazanç/konuşmacı -> sıralı zaman planı -> voice.wav
+ faster-whisper kelime zamanları -> timeline_lines.json. old_slots.json: eski görsel olay zamanları (film.js zaman eşlemesi için)."""
import os, json, numpy as np, soundfile as sf, librosa
os.environ.setdefault('HF_HUB_DISABLE_XET', '1'); os.environ.setdefault('HF_HOME', os.path.abspath('../models/hf'))
HERE = os.path.dirname(os.path.abspath(__file__)); os.chdir(HERE)
SR = 48000; END_TXT = 66.0
L = json.load(open('lines_el.json', encoding='utf8')); n = len(L)
import sys
PICK = ['l%02d.mp3' % i for i in range(17)]
def load(i):
    p = f'audio/el/w{i:02d}.wav'
    os.system(f'ffmpeg -nostdin -v error -y -i audio/el/{PICK[i]} -ac 1 -ar {SR} {p}')
    y, sr = sf.read(p); y = y.astype(np.float32)
    thr = 0.012 * np.abs(y).max(); idx = np.where(np.abs(y) > thr)[0]; return y[max(0, idx[0] - int(0.02 * SR)): idx[-1] + int(0.08 * SR)]
Y = [load(i) for i in range(n)]

rms = lambda ys: float(np.sqrt(np.mean(np.concatenate(ys) ** 2))); G = {}
for sp in 'NT':
    ys = [Y[i] for i in range(n) if L[i][0] == sp]; G[sp] = (0.085 if sp!='T' else 0.06) / rms(ys); pk = max(np.abs(y).max() for y in ys) * G[sp]; G[sp] *= min(1.0, 0.89 / pk)
Y = [Y[i] * G[L[i][0]] for i in range(n)]; dur = [len(y) / SR for y in Y]
GAPS = [0.5,1.3,0.5,0.5,1.4,0.4,0.5,1.3,1.0,0.5,0.5,1.3,0.5,1.1,0.4,0.6]
START_AT = []; _t = 0.2
for _i in range(n): START_AT.append(round(_t, 3)); _t += dur[_i] + (GAPS[_i] if _i < len(GAPS) else 0)
buf = np.zeros(SR * 62, np.float32); out = []
for i in range(n):
    t = START_AT[i]; s0 = int(t * SR); buf[s0:s0 + len(Y[i])] += Y[i]
    out.append(dict(i=i, sp=L[i][0], text=L[i][1], start=round(t, 3), end=round(t + dur[i], 3)))
print('son konuşma sonu %.2f sn' % out[-1]['end'])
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
