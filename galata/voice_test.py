import os, time, re, difflib, json, numpy as np, torch, librosa, soundfile as sf
os.environ['HF_HUB_DISABLE_XET']='1'; os.environ['HF_HOME']=os.path.abspath('../models/hf')
from omnivoice import OmniVoice
from faster_whisper import WhisperModel
m=OmniVoice.from_pretrained('k2-fsa/OmniVoice',device_map='cpu',dtype=torch.float32); wh=WhisperModel('small',compute_type='int8')
norm=lambda s:' '.join(re.sub(r'[^a-zçğıöşü ]','',s.lower()).split())
def run(tag,text,ins,seed=5,**kw):
    torch.manual_seed(seed); a=m.generate(text=text,instruct=ins,num_step=16,**kw)[0].astype(np.float32)
    seg,_=wh.transcribe(librosa.resample(a,orig_sr=24000,target_sr=16000),language='tr'); h=' '.join(s.text.strip() for s in seg)
    f0,_,_=librosa.pyin(a,fmin=70,fmax=450,sr=24000); f=np.nanmedian(f0)
    r=difflib.SequenceMatcher(None,norm(text),norm(h)).ratio()
    print(f'{tag:34s} f0={f:5.0f} r={r:.2f} dur={len(a)/24000:.2f} | {h}',flush=True); sf.write(f'vt_{tag}.wav',a,24000)
TXT='Nefes alamıyorum! Dur dur dur! Tamam, mantıklı.'
for k,ins in enumerate(['male, young adult, high pitch','male, high pitch','male, teenager, high pitch','male, young adult, very high pitch','male, elderly, high pitch']): run(f'tey{k}',TXT,ins)
NT='Yıllar geçti. Kule beton yığınına döndü. İçine kafe ve ofis girdi.'
for k,ins in enumerate(['male, middle-aged, very low pitch','male, elderly, low pitch','male, middle-aged, low pitch']): run(f'nar{k}',NT,ins)
for k,tx in enumerate(['Galata Kulesi neden beton yığınına döndü?','Galata Kulesi neden beton yıınına döndü?','Galata Kulesi neden beton yığına döndü?','Galata Kulesi neden beton yığının içine döndü?']): run(f'yigin{k}',tx,'male, middle-aged, very low pitch')
for k,tx in enumerate(['Tamir ettin. Çürüyen ahşabın yerine beton döktün.','Tamir ettin. Çürüyen ahşap ın yerine beton döktün.','Tamir ettin. Çürüyen ahşabın yerine beton döktün. Bu ahşabın hepsi çürüdü.']): run(f'ahsap{k}',tx,'male, middle-aged, very low pitch')
for k,tx in enumerate(['Bakana göre asıl tehlike yangındı. Elektrik tesisatı baştan yenilendi.','Bakana göre asıl tehlike yangındı. Elektrik tesisat ı baştan yenilendi.','Bakana göre asıl tehlike yangındı. Elektrik kabloları baştan yenilendi.']): run(f'tesis{k}',tx,'male, middle-aged, very low pitch')
for k,tx in enumerate(['Yine mi? Yine mi?','Yine mi, yine mi diyorum!','Yine mi yani?']): run(f'yine{k}',tx,'male, young adult, high pitch')
