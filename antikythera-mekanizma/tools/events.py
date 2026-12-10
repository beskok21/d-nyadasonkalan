"""Sahneden ses olaylarını (dişli pop, adımlar, geçişler) okuyup events.json yazar."""
import os, json
from playwright.sync_api import sync_playwright
os.chdir(os.path.dirname(os.path.abspath(__file__)) + '/..')
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ['CHROME_PATH'], args=['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 1080, 'height': 1920}); pg.goto('http://127.0.0.1:8765/antikythera-mekanizma/web/index.html?mode=film'); pg.wait_for_function('window.__ready===true', timeout=180000)
    ev = pg.evaluate('window.__EV()'); b.close()
json.dump(ev, open('events.json', 'w'), indent=1); print({k: (v if not isinstance(v, (list, dict)) else len(v)) for k, v in ev.items()})
