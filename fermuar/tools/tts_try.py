import os,sys,re,difflib,json,numpy as np,soundfile as sf,librosa,torch
os.environ.setdefault('HF_HUB_DISABLE_XET','1'); os.environ.setdefault('HF_HOME','/home/user/d-nyadasonkalan/models/hf')
os.chdir(os.path.dirname(os.path.abspath(__file__))+'/..')
from omnivoice import OmniVoice
from faster_whisper import WhisperModel
model=OmniVoice.from_pretrained('k2-fsa/OmniVoice',device_map='cpu',dtype=torch.float32); wh=WhisperModel('small',compute_type='int8')
norm=lambda s: re.sub(r'[^a-zçğıöşü ]','',s.lower()).split()
p=model.create_voice_clone_prompt(ref_audio='audio/el/ref_sukran.wav',ref_text=open('audio/el/ref_sukran.txt',encoding='utf8').read())
V=['Önce fermuvar nasıl kapanıyor, onu öğren.','Fermuar nasıl kapanıyor, önce onu öğren.','Önce fermuarın kapanışını öğren.']
for vi,tx in enumerate(V):
  for seed in (3,11):
    for sp in (1.0,):
        torch.manual_seed(seed); a=model.generate(text=tx,language='tr',voice_clone_prompt=p,speed=sp,num_step=24)[0].astype(np.float32)
        seg,_=wh.transcribe(librosa.resample(a,orig_sr=24000,target_sr=16000),language='tr'); h=' '.join(s.text.strip() for s in seg)
        r=difflib.SequenceMatcher(None,' '.join(norm(tx)),' '.join(norm(h))).ratio(); print(vi,seed,sp,'%.2f %.2f'%(r,len(a)/24000),h,flush=True)
        sf.write(f'audio/el/try_{vi}_{seed}.wav',a,24000)
