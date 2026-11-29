"""OmniVoice (voice design) ile iki ses: anlatıcı (N) ve Teyfik (T). Her satır ayrı dosya.
Her satır faster-whisper ile doğrulanır; tutmazsa başka seed ile yeniden denenir (en çok 4)."""
import os, json, re, time, difflib, sys
import numpy as np, soundfile as sf, librosa, torch
os.environ.setdefault('HF_HUB_DISABLE_XET', '1')
os.environ.setdefault('HF_HOME', os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'models', 'hf'))
from omnivoice import OmniVoice
from faster_whisper import WhisperModel
HERE = os.path.dirname(os.path.abspath(__file__)); os.chdir(HERE)
VOX = {'N': dict(instruct='male, middle-aged, very low pitch'), 'T': dict(instruct='male, high pitch')}
MUST = {0: 'yığın', 7: 'yığın', 11: 'tesisat', 2: 'şimdi'}      # satıra özel zorunlu sözcük (Whisper çıktısında aranır)
OVR = {2: dict(speed=0.72)}                                   # 'Eeee' uzatılarak: yavaş üret
json.dump(dict(motor='OmniVoice k2-fsa/OmniVoice voice design, CPU, num_step=16', sesler=VOX, seed='11+7*satir+deneme'), open('voice_settings.json', 'w'), indent=1, ensure_ascii=False)
L = json.load(open('lines.json', encoding='utf8'))
model = OmniVoice.from_pretrained('k2-fsa/OmniVoice', device_map='cpu', dtype=torch.float32)
wh = WhisperModel('small', compute_type='int8')
norm = lambda s: re.sub(r'[^a-zçğıöşü ]', '', s.lower().replace('i̇', 'i')).split()
only = set(int(x) for x in sys.argv[1:])
report = []
for i, (sp, tx) in enumerate(L):
    if only and i not in only: continue
    best = None
    for att in range(8):
        torch.manual_seed(11 + 7 * i + att)
        t0 = time.time()
        kw = dict(num_step=16 if att < 3 else 24); kw.update(OVR.get(i, {}))
        if att in (2, 5) and 'speed' not in kw: kw['speed'] = 0.9
        a = model.generate(text=tx, instruct=VOX[sp]['instruct'], **kw)[0].astype(np.float32)
        y16 = librosa.resample(a, orig_sr=24000, target_sr=16000)
        seg, _ = wh.transcribe(y16, language='tr'); heard = ' '.join(s.text.strip() for s in seg)
        r = difflib.SequenceMatcher(None, ' '.join(norm(tx)), ' '.join(norm(heard))).ratio()
        f0, _, _ = librosa.pyin(a, fmin=70, fmax=420, sr=24000); f = float(np.nanmedian(f0)) if np.isfinite(np.nanmedian(f0)) else 0
        dur = len(a) / 24000
        print(f'{i:2d} {sp} try{att} kw={kw} ratio={r:.2f} f0={f:.0f} dur={dur:.2f} ({time.time()-t0:.0f}s) | {heard}', flush=True)
        slang = 'naapıcaz' in tx
        score = r if not slang else (0.9 if 'şimdi' in heard.lower() else 0.4)
        if i in MUST and MUST[i] not in heard.lower(): score = min(score, 0.5)
        if f == 0 or not np.isfinite(f): score = min(score, 0.3)
        if best is None or score > best[0]: best = (score, a, heard, f, att)
        if score >= 0.82: break
    sf.write(f'audio/raw_{i:02d}.wav', best[1], 24000)
    report.append(dict(i=i, sp=sp, text=tx, heard=best[2], score=round(best[0], 2), f0=round(best[3]), attempt=best[4]))
json.dump(report, open('tts_report.json', 'w'), ensure_ascii=False, indent=1)
print('done')
