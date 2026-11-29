"""raw_NN.wav (OmniVoice, 24 kHz) -> sessizlik kırp -> tek doğrusal kazanç/konuşmacı -> zaman planı -> voice.wav (60 sn)
Plan: [N_k konuşur] -> sessiz YAKINLAŞTIRMA+TEST boşluğu -> [T_k cevap] ... Boşluklar süreye göre dağıtılır.
Sonra faster-whisper ile kelime zamanları (timeline_lines.json)."""
import os, json, re, sys
import numpy as np, soundfile as sf, librosa
os.environ.setdefault('HF_HUB_DISABLE_XET', '1'); os.environ.setdefault('HF_HOME', os.path.abspath('../models/hf'))
HERE = os.path.dirname(os.path.abspath(__file__)); os.chdir(HERE)
SR = 48000; END_TXT = 58.1
BEATS = ["Kanatlar dönünce elektrik nasıl çıkar?",
 "Rüzgâr esiyor. Rüzgâr kanatları iter. Kanat dönmeye başlıyor. Ama dönüş çok yavaş.",
 "Kanat dakikada otuz ile altmış tur atar. Jeneratör bundan çok hızlı dönmek ister. Yavaş dönüşle elektrik çıkmaz.",
 "Çözüm: dişli kutusu. Büyük dişli, küçük dişliyi çevirir. Dönüş yirmi ile otuz kat hızlanır. Mil dakikada bin ile bin sekiz yüz tura çıkar.",
 "Hızlı mil jeneratöre gider. Jeneratörün içinde mıknatıs döner. Elektrik burada çıkar. Kablolar elektriği kuleden aşağı taşır.",
 "Ama rüzgâr fırtınaya döner. Kanat gereğinden hızlı dönmeye başlar. Kanat zarar görebilir.",
 "Çözüm: kanadı rüzgâra göre çevir. Kanat açısı değişir. Rüzgâr kanadı daha az iter.",
 "Açı değişince dönüş yavaşlar. Kanat güvende kalır. Türbin yeniden sakinleşir.",
 "Tebrikler! Rüzgâr türbinini icat ettin."]
L = [("N", t) for t in BEATS]
def load(i):
    p = f'audio/el/b{i}.wav'
    if not os.path.exists(p): os.system(f'ffmpeg -nostdin -v error -y -i audio/el/b{i}.mp3 -ac 1 -ar 48000 {p}')
    y, sr = sf.read(p); y = y.astype(np.float32)
    thr = 0.012 * np.abs(y).max(); idx = np.where(np.abs(y) > thr)[0]; return y[max(0, idx[0] - int(0.02 * SR)): idx[-1] + int(0.08 * SR)]
Y = [load(i) for i in range(len(L))]
# ONE linear gain for the narrator (ElevenLabs output is already level-consistent)
rms = float(np.sqrt(np.mean(np.concatenate(Y) ** 2))); G = 0.085 / rms
pk = max(np.abs(y).max() for y in Y) * G; G *= min(1.0, 0.89 / pk)
Y = [y * G for y in Y]; dur = [len(y) / SR for y in Y]
START = 0.12; n = len(L)
slack = END_TXT - START - sum(dur); gap = max(0.3, slack / (n - 1)) if slack > 0 else 0.3
print('konuşma %.2f sn, boşluk %.2f sn/aralık' % (sum(dur), gap))
if slack < 0.3 * (n - 1): print('UYARI: süre taşıyor, metni kısalt')
buf = np.zeros(SR * 60, np.float32); out = []; t = START
for i in range(n):
    s0 = int(t * SR); buf[s0:s0 + len(Y[i])] += Y[i]
    out.append(dict(i=i, sp='N', text=L[i][1], start=round(t, 3), end=round(t + dur[i], 3))); t += dur[i] + gap
print('son konuşma sonu %.2f sn' % (t - gap))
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
