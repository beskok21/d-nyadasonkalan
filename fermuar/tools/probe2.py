import os,sys
from playwright.sync_api import sync_playwright
t=float(sys.argv[1])
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME_PATH'),args=['--enable-gpu','--ignore-gpu-blocklist','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_page(viewport={'width':1080,'height':1920}); pg.goto('http://127.0.0.1:8765/fermuar/web/index.html?mode=film'); pg.wait_for_function('window.__ready===true',timeout=120000)
    try: pg.evaluate('t=>window.__renderAt(t)',t); print('ok')
    except Exception as e: print(str(e)[:900])
    b.close()
