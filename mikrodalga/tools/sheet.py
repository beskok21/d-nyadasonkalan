import os, sys, subprocess
from PIL import Image, ImageDraw
name = sys.argv[1]; ts = [float(x) for x in sys.argv[2:]]
env = dict(os.environ, CHROME_PATH='/opt/pw-browsers/chromium-1243/chrome-linux64/chrome')
for f in os.listdir('stills'):
    if f.startswith(name + '_'): os.remove('stills/' + f)
r = subprocess.run(['../.venv/bin/python', 'tools/stills.py', 'http://127.0.0.1:8765/mikrodalga/web/index.html', f'stills/{name}'] + [str(t) for t in ts], env=env, capture_output=True, text=True)
print(r.stdout[-300:], r.stderr[-500:])
w, h, per = 300, 533, 6
ims = [Image.open(f'stills/{name}_{t:05.1f}.png').resize((w, h)) for t in ts]
rows = (len(ims) + per - 1) // per
sh = Image.new('RGB', (w * per, h * rows), (20, 20, 20)); d = ImageDraw.Draw(sh)
for i, (im, t) in enumerate(zip(ims, ts)):
    x, y = (i % per) * w, (i // per) * h; sh.paste(im, (x, y)); d.rectangle([x, y, x + 62, y + 18], fill=(0, 0, 0)); d.text((x + 3, y + 3), f'{t:.1f}s', fill=(255, 255, 0))
sh.save(f'stills/sheet_{name}.png'); print('ok', sh.size)
