import os, sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME_PATH') or None, args=['--enable-gpu','--ignore-gpu-blocklist','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width':1080,'height':1920})
    pg.on('console', lambda m: print('C:', m.type, m.text[:400])); pg.on('pageerror', lambda e: print('E:', str(e)[:600]))
    pg.goto(sys.argv[1]); 
    try: pg.wait_for_function('window.__ready === true', timeout=int(sys.argv[2])*1000); print('READY')
    except Exception as e: print('NOT READY')
    b.close()
