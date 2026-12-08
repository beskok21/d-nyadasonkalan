import os,sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME_PATH'),args=['--enable-gpu','--ignore-gpu-blocklist','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_page(viewport={'width':1080,'height':1920}); pg.on('console',lambda m:print('C:',m.text[:300])); pg.on('pageerror',lambda e:print('ERR:',str(e)[:600]))
    pg.goto('http://127.0.0.1:8765/ucak-yildirim/web/index.html?mode=film'); 
    try: pg.wait_for_function('window.__ready===true',timeout=120000); print('READY')
    except Exception as e: print('TIMEOUT')
    b.close()
