"""Tüm satırlar yerel OmniVoice ile (ElevenLabs kotası bitik). Teyfik = ElevenLabs'ten alınmış eski Teyfik referansı klonu (ref_teyfik.wav).
Şükran = ses tasarımı (instruct) ile üretilen referans, sonra o referanstan klon (tutarlı ses). Çıktı: audio/el/lNN.wav
Kullanım: python tools/tts_all.py [satır no ...]"""
import os, sys, re, difflib, time, json
import numpy as np, soundfile as sf, librosa, torch
os.environ.setdefault('HF_HUB_DISABLE_XET','1'); os.environ.setdefault('HF_HOME','/home/user/d-nyadasonkalan/models/hf')
os.chdir(os.path.dirname(os.path.abspath(__file__)) + '/..')
from omnivoice import OmniVoice
from faster_whisper import WhisperModel
L = json.load(open('lines.json', encoding='utf8')); SPEED = float(os.environ.get('SPEED', '1.2'))
TODO = [int(x) for x in sys.argv[1:]] or list(range(len(L)))
model = OmniVoice.from_pretrained('k2-fsa/OmniVoice', device_map='cpu', dtype=torch.float32); wh = WhisperModel('small', compute_type='int8')
norm = lambda s: re.sub(r'[^a-zçğıöşü ]', '', s.lower().replace('i̇', 'i')).split()
SPLITS = {}
def tts_text(i): return L[i][2] if len(L[i]) > 2 else L[i][1]
def _split(i): return [p.strip() for p in re.split(r'(?<=[.!?])\s+', tts_text(i)) if p.strip()]
def score(tx, a):
    y16 = librosa.resample(a, orig_sr=24000, target_sr=16000); seg, _ = wh.transcribe(y16, language='tr'); heard = ' '.join(s.text.strip() for s in seg)
    return difflib.SequenceMatcher(None, ' '.join(norm(tx)), ' '.join(norm(heard))).ratio(), heard
prompts = {}
prompts['T'] = model.create_voice_clone_prompt(ref_audio='audio/el/ref_teyfik.wav', ref_text='Ben kendi merdivenimi yaptım: basamakları banda yapıştırdım, başlıyoruz!')
INSTR = 'male, middle-aged, low pitch'
def kaptan_prompt():
    first = next(i for i in range(len(L)) if L[i][0] == 'K'); tx = tts_text(first); best = None
    if os.path.exists('audio/el/ref_kaptan.wav'):
        return model.create_voice_clone_prompt(ref_audio='audio/el/ref_kaptan.wav', ref_text=open('audio/el/ref_kaptan.txt', encoding='utf8').read())
    for seed in (5, 17, 41):
        torch.manual_seed(seed); a = model.generate(text=tx, language='tr', instruct=INSTR, speed=SPEED, num_step=24)[0].astype(np.float32)
        r, heard = score(tx, a); print('kaptan tasarım seed', seed, 'ratio %.2f dur %.2f |' % (r, len(a) / 24000), heard, flush=True)
        if best is None or r > best[0]: best = (r, a)
        if r >= 0.95: break
    sf.write('audio/el/ref_kaptan.wav', best[1], 24000); open('audio/el/ref_kaptan.txt', 'w', encoding='utf8').write(tx)
    return model.create_voice_clone_prompt(ref_audio='audio/el/ref_kaptan.wav', ref_text=tx)
prompts['K'] = kaptan_prompt()
def best_of(sp, tx, sd=(3, 11, 29), speed=SPEED):
    best = None
    for seed in sd:
        torch.manual_seed(seed); t0 = time.time()
        a = model.generate(text=tx, language='tr', voice_clone_prompt=prompts[sp], speed=speed, num_step=24)[0].astype(np.float32)
        r, heard = score(tx, a)
        print(sp, 'seed', seed, 'ratio %.2f dur %.2f (%ds) |' % (r, len(a) / 24000, time.time() - t0), heard, flush=True)
        if best is None or r > best[0]: best = (r, a)
        if r >= 0.95: break
    return best
for i in TODO:
    sp = L[i][0]
    ch = _split(i)
    if len(ch) > 1:
        parts = [best_of(sp, c, speed=float(os.environ.get('SPEED_SPLIT', '1.15')))[1] for c in ch]
        a = np.concatenate([np.concatenate([p, np.zeros(int(0.06 * 24000), np.float32)]) for p in parts[:-1]] + [parts[-1]]); print(i, 'parçalı', len(ch), len(a) / 24000, flush=True)
    else: a = best_of(sp, tts_text(i))[1]
    sf.write(f'audio/el/l{i:02d}.wav', a, 24000)
print('bitti')
