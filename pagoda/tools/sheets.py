import os, sys
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw
os.makedirs('stills/ct', exist_ok=True)
base = 'http://127.0.0.1:8765/pagoda/web/index.html?mode=chartest&sheet=close'
jobs = [(f'g{g}f{f}', f'&g={g}&f={f}') for g in range(6) for f in range(5)] + [(f'e_{n}', f'&g=0&f=5&e={n}') for n in ['neutral','surprised','suspicious','happy','troubled','curious','understood','horror']]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME_PATH'), args=['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 1080, 'height': 1920}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    for name, q in jobs:
        pg.goto(base + q); pg.wait_for_function('window.__ready===true', timeout=120000); pg.screenshot(path=f'stills/ct/{name}.png')
    b.close(); print(errs[:3])
names = ['omuz', 'dirsek', 'bilek', 'kalça', 'boyun']; gn = ['kollar havada', 'el çenede', 'omuz silkme', 'işaret', 'yürüme', 'denge']
w, h = 216, 384
sh = Image.new('RGB', (w * 5, (h + 16) * 6), (20, 20, 20)); d = ImageDraw.Draw(sh)
for g in range(6):
    for f in range(5):
        im = Image.open(f'stills/ct/g{g}f{f}.png').resize((w, h)); sh.paste(im, (f * w, g * (h + 16) + 16)); d.text((f * w + 4, g * (h + 16) + 2), f'{gn[g]} / {names[f]}', fill=(255, 255, 0))
sh.save('stills/sheet_close.png')
ex = ['neutral','surprised','suspicious','happy','troubled','curious','understood','horror']
sh2 = Image.new('RGB', (w * 4, (h + 16) * 2), (20, 20, 20)); d = ImageDraw.Draw(sh2)
for i, n in enumerate(ex):
    im = Image.open(f'stills/ct/e_{n}.png').resize((w, h)); sh2.paste(im, ((i % 4) * w, (i // 4) * (h + 16) + 16)); d.text(((i % 4) * w + 4, (i // 4) * (h + 16) + 2), n, fill=(255, 255, 0))
sh2.save('stills/sheet_face.png'); print('ok')
