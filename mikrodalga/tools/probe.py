import os, sys, json
from playwright.sync_api import sync_playwright
t = float(sys.argv[1]); js = sys.argv[2]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME_PATH'), args=['--enable-gpu','--ignore-gpu-blocklist','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width':1080,'height':1920})
    pg.on('pageerror', lambda e: print('E:', str(e)[:600]))
    pg.goto('http://127.0.0.1:8765/mikrodalga/web/index.html'); pg.wait_for_function('window.__ready === true', timeout=120000)
    pg.evaluate('t => window.__renderAt(t)', t); print(json.dumps(pg.evaluate(js), default=str)[:1500]); b.close()
