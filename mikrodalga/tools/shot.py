import os
# Render stills of the page: python3 shot.py URLQUERY OUT.png [WxH]
import sys
from playwright.sync_api import sync_playwright
q, out = sys.argv[1], sys.argv[2]; w, h = map(int, (sys.argv[3] if len(sys.argv) > 3 else '1080x1920').split('x'))
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME_PATH') or None, args=['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': w, 'height': h}, device_scale_factor=1)
    errs = []; pg.on('console', lambda m: errs.append(m.text) if m.type in ('error', 'warning') else None); pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto("http://127.0.0.1:8765/mikrodalga/web/index.html?" + q)
    try: pg.wait_for_function('window.__ready === true', timeout=180000)
    except Exception as e: print('NOT READY', e)
    pg.screenshot(path=out); print('\n'.join(errs[:12])); b.close()
