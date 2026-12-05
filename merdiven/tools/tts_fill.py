"""ElevenLabs kotası bitti (ücretsiz plan, 30 kredi kaldı). Eksik satırlar OmniVoice ile klonlanır:
Teyfik referansı = ElevenLabs l01 (Teyfik sesi), Bekir referansı = ElevenLabs l04 (Kerem sesi). Çıktı: audio/el/lNN.wav"""
import os, sys, re, difflib, time, json
import numpy as np, soundfile as sf, librosa, torch
os.environ.setdefault('HF_HUB_DISABLE_XET','1'); os.environ.setdefault('HF_HOME','/home/user/d-nyadasonkalan/models/hf')
os.chdir(os.path.dirname(os.path.abspath(__file__)) + '/..')
from omnivoice import OmniVoice
from faster_whisper import WhisperModel
L = json.load(open('lines.json', encoding='utf8'))
MISSING = [int(x) for x in sys.argv[1:]] or [6, 8, 9, 10]
REF = {'T': (1, L[1][1]), 'B': (4, L[4][1])}
def ref_wav(i):
    os.system(f'ffmpeg -nostdin -v error -y -i audio/el/l{i:02d}.mp3 -ac 1 -ar 24000 audio/el/ref{i:02d}.wav'); return f'audio/el/ref{i:02d}.wav'
model = OmniVoice.from_pretrained('k2-fsa/OmniVoice', device_map='cpu', dtype=torch.float32); wh = WhisperModel('small', compute_type='int8')
norm = lambda s: re.sub(r'[^a-zçğıöşü ]', '', s.lower().replace('i̇', 'i')).split()
prompts = {sp: model.create_voice_clone_prompt(ref_audio=ref_wav(i), ref_text=tx) for sp, (i, tx) in REF.items()}
for i in MISSING:
    sp, tx = L[i][0], L[i][1]; best = None
    for seed in (3, 11, 29):
        torch.manual_seed(seed); t0 = time.time()
        a = model.generate(text=tx, language='tr', voice_clone_prompt=prompts[sp], num_step=24)[0].astype(np.float32)
        y16 = librosa.resample(a, orig_sr=24000, target_sr=16000); seg, _ = wh.transcribe(y16, language='tr'); heard = ' '.join(s.text.strip() for s in seg)
        r = difflib.SequenceMatcher(None, ' '.join(norm(tx)), ' '.join(norm(heard))).ratio()
        print(i, sp, 'seed', seed, 'ratio %.2f dur %.2f (%ds) |' % (r, len(a) / 24000, time.time() - t0), heard, flush=True)
        if best is None or r > best[0]: best = (r, a)
        if r >= 0.95: break
    sf.write(f'audio/el/l{i:02d}.wav', best[1], 24000)
