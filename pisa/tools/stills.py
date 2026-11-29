import os
# Render several stills in one browser session: python3 stills.py OUTPREFIX t1 t2 ...
import sys, time
from playwright.sync_api import sync_playwright
pre = sys.argv[1]; ts = [float(x) for x in sys.argv[2:]]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME_PATH') or None, args=['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 1080, 'height': 1920}, device_scale_factor=1)
    errs = []; pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None); pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('http://127.0.0.1:8765/web/index.html?mode=film')
    pg.wait_for_function('window.__ready === true', timeout=240000)
    for t in ts:
        t0 = time.time(); pg.evaluate('t => window.__renderAt(t)', t); pg.screenshot(path=f'{pre}_{t:05.1f}.png'); print(t, round(time.time() - t0, 2), 's', flush=True)
    print('\n'.join(sorted(set(e for e in errs if '404' not in e)))[:1500]); b.close()
