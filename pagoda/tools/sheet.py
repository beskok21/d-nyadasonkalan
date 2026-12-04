import os, sys, subprocess
from PIL import Image, ImageDraw
# python sheet.py "QUERY" NAME t1 t2 ...  (kök dizinden)  -> pagoda/stills/sheet_NAME.png
q, name = sys.argv[1], sys.argv[2]; ts = [float(x) for x in sys.argv[3:]]
env = dict(os.environ, CHROME_PATH='/opt/pw-browsers/chromium-1243/chrome-linux64/chrome')
d = 'pagoda/stills'; os.makedirs(d, exist_ok=True)
for f in os.listdir(d):
    if f.startswith(name + '_'): os.remove(f'{d}/{f}')
r = subprocess.run(['.venv/bin/python', 'pagoda/tools/stills.py', 'http://127.0.0.1:8765/pagoda/web/index.html?' + q, f'{d}/{name}'] + [str(t) for t in ts], env=env, capture_output=True, text=True)
print(r.stdout[-200:], r.stderr[-400:])
w, h, per = 270, 480, 8
ims = [Image.open(f'{d}/{name}_{t:05.1f}.png').resize((w, h)) for t in ts]
rows = (len(ims) + per - 1) // per
sh = Image.new('RGB', (w * min(per, len(ims)), h * rows), (20, 20, 20)); dr = ImageDraw.Draw(sh)
for i, (im, t) in enumerate(zip(ims, ts)):
    x, y = (i % per) * w, (i // per) * h; sh.paste(im, (x, y)); dr.rectangle([x, y + h - 18, x + 62, y + h], fill=(0, 0, 0)); dr.text((x + 3, y + h - 15), f'{t:.1f}s', fill=(255, 255, 0))
sh.save(f'{d}/sheet_{name}.png'); print('ok', sh.size)
