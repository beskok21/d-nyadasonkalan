"""Zor sözcük içeren satırları (3, 7, 14) varyant metin + seed ile yeniden dene; anahtar sözcüğü Whisper duyarsa kabul et."""
import os, json, re, time, difflib, sys
import numpy as np, soundfile as sf, librosa, torch
os.environ.setdefault('HF_HUB_DISABLE_XET', '1'); os.environ.setdefault('HF_HOME', os.path.abspath('../models/hf'))
from omnivoice import OmniVoice
from faster_whisper import WhisperModel
V = {'N': 'male, middle-aged, very low pitch', 'T': 'male, high pitch'}
CASES = {
  3: ('N', 'ahşa', ['Tamir ettin. Çürüyen ahşabın yerine beton döktün.', 'Tamir ettin. Çürüyen ahşabın yerine, beton döktün.', 'Tamir ettin. Çürüyen ahşap yerine beton döktün.']),
  7: ('N', 'yığın', ['Yıllar geçti. Kule beton yığınına döndü. İçine kafe ve ofis girdi.', 'Yıllar geçti. Kule, beton yığınına döndü. İçine kafe ve ofis girdi.', 'Yıllar geçti. Kule beton yığını oldu. İçine kafe ve ofis girdi.', 'Yıllar geçti. Kule bir beton yığınına döndü. İçine kafe ve ofis girdi.']),
  14: ('T', 'kafede', ['Ben kafede oturuyordum.', 'Ben kafede oturuyordum!', 'Ben, kafede oturuyordum.']),
}
m = OmniVoice.from_pretrained('k2-fsa/OmniVoice', device_map='cpu', dtype=torch.float32); wh = WhisperModel('small', compute_type='int8')
norm = lambda s: ' '.join(re.sub(r'[^a-zçğıöşü ]', '', s.lower()).split())
res = {}
for i, (sp, must, variants) in CASES.items():
    done = False
    for vi, tx in enumerate(variants):
        for att in range(4):
            torch.manual_seed(100 + 13 * i + 5 * att + vi); kw = dict(num_step=24 if att % 2 else 16)
            if att == 2: kw['speed'] = 0.9
            a = m.generate(text=tx, instruct=V[sp], **kw)[0].astype(np.float32)
            seg, _ = wh.transcribe(librosa.resample(a, orig_sr=24000, target_sr=16000), language='tr'); h = ' '.join(s.text.strip() for s in seg)
            r = difflib.SequenceMatcher(None, norm(tx), norm(h)).ratio(); ok = must in h.lower() and r >= 0.85
            print(f'{i} v{vi} a{att} {kw} r={r:.2f} ok={ok} | {tx} -> {h}', flush=True)
            if ok: sf.write(f'audio/raw_{i:02d}.wav', a, 24000); res[i] = tx; done = True; break
        if done: break
json.dump(res, open('tts_fix.json', 'w'), ensure_ascii=False, indent=1); print('FIXED', res)
