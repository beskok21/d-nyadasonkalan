import json, subprocess, wave, numpy as np
V='/tmp/claude-0/-home-user-d-nyadasonkalan/e65af274-ccc1-5f4f-8d3f-38dc9ef5398e/scratchpad/voices/tr_TR-dfki-medium.onnx'
# Single Turkish Piper voice. Characters separated by tape-style pitch (asetrate) with length_scale
# pre-compensated so speaking speed stays natural: T +1.5 st, M -2.5 st.
VOX={'T':dict(st=1.5,noise=0.75),'M':dict(st=-2.5,noise=0.5)}
lines=json.load(open('lines.json')); json.dump(VOX,open('voice_settings.json','w'),indent=1)
tot=0
for i,(sp,tx) in enumerate(lines):
    v=VOX[sp]; r=2**(v['st']/12); ls=1.0*r   # longer synthesis offsets the speed-up of a pitch raise
    raw=f'audio/raw/{i:02d}.wav'; out=f'audio/seg/{i:02d}.wav'
    subprocess.run(['piper','-m',V,'--length_scale',str(ls),'--noise_scale',str(v['noise']),'--sentence_silence','0.12','-f',raw],input=tx.encode(),capture_output=True,check=True)
    subprocess.run(['ffmpeg','-nostdin','-v','error','-y','-i',raw,'-af',f'asetrate={22050*r:.0f},aresample=48000,silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse',out],check=True)
    d=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',out])); tot+=d
    print(i,sp,round(d,2),tx)
print('total',round(tot,2))
