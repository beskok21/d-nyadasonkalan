import os, sys
from playwright.sync_api import sync_playwright
# usage: shot.py URL OUT.png
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME_PATH') or None, args=['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 1080, 'height': 1920}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.goto(sys.argv[1]); pg.wait_for_function('window.__ready===true', timeout=240000); pg.screenshot(path=sys.argv[2]); print(errs[:5]); b.close()
