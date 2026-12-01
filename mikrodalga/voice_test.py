import os, sys, re, difflib, time
import numpy as np, soundfile as sf, librosa, torch
os.environ.setdefault('HF_HUB_DISABLE_XET','1'); os.environ.setdefault('HF_HOME','/home/user/d-nyadasonkalan/models/hf')
from omnivoice import OmniVoice
from faster_whisper import WhisperModel
model = OmniVoice.from_pretrained('k2-fsa/OmniVoice', device_map='cpu', dtype=torch.float32); wh = WhisperModel('small', compute_type='int8')
norm = lambda s: re.sub(r'[^a-zçğıöşü ]','',s.lower().replace('i̇','i')).split()
tests = {'T':("Duvarlar metal! Ama kıvılcım yok. Neden?", ["male, middle-aged","male, young adult, moderate pitch","male, teenager"]),
         'U':("Doğru yerden başladın. Önce içine bak.", ["male, elderly, low pitch","male, elderly","male, middle-aged, very low pitch"])}
os.makedirs('audio/vt',exist_ok=True)
for sp,(tx,ins) in tests.items():
    for k,i in enumerate(ins):
        torch.manual_seed(5); t0=time.time()
        a=model.generate(text=tx,instruct=i,num_step=16)[0].astype(np.float32)
        y16=librosa.resample(a,orig_sr=24000,target_sr=16000); seg,_=wh.transcribe(y16,language='tr'); heard=' '.join(s.text.strip() for s in seg)
        r=difflib.SequenceMatcher(None,' '.join(norm(tx)),' '.join(norm(heard))).ratio()
        f0,_,_=librosa.pyin(a,fmin=70,fmax=420,sr=24000); f=float(np.nanmedian(f0))
        sf.write(f'audio/vt/{sp}{k}.wav',a,24000); print(sp,i,'| ratio %.2f f0 %.0f dur %.2f (%ds) |'%(r,f,len(a)/24000,time.time()-t0),heard,flush=True)
