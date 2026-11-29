import time, torch, soundfile as sf
from omnivoice import OmniVoice
t0=time.time()
model = OmniVoice.from_pretrained("k2-fsa/OmniVoice", device_map="cpu", dtype=torch.float32)
print('load', round(time.time()-t0,1),'s', flush=True)
for name, ins in [('anlatici','male, middle-aged, low pitch'), ('teyfik','male, young adult, high pitch')]:
    t0=time.time()
    a = model.generate(text="Galata Kulesi neden beton yığınına döndü? Eeee, şimdi naapıcaz?", instruct=ins, num_step=16)
    sf.write(f'ov_test/{name}.wav', a[0], 24000)
    print(name, round(len(a[0])/24000,2),'s audio in', round(time.time()-t0,1),'s', flush=True)
