import os, sys, time
from playwright.sync_api import sync_playwright
# usage: stills.py URL OUTPREFIX t1 t2 ...
url = sys.argv[1]; pre = sys.argv[2]; ts = [float(x) for x in sys.argv[3:]]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME_PATH') or None, args=['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 1080, 'height': 1920}, device_scale_factor=1)
    errs = []; pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None); pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(url); pg.wait_for_function('window.__ready === true', timeout=240000)
    for t in ts:
        t0 = time.time(); pg.evaluate('t => window.__renderAt(t)', t); pg.screenshot(path=f'{pre}_{t:05.1f}.png'); print(t, round(time.time() - t0, 2), 's', flush=True)
    print('\n'.join(sorted(set(e for e in errs if '404' not in e)))[:2500]); b.close()
