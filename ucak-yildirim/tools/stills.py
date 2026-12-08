import os,sys
from playwright.sync_api import sync_playwright
ts=[float(x) for x in sys.argv[1:]]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ['CHROME_PATH'],args=['--enable-gpu','--ignore-gpu-blocklist','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_page(viewport={'width':1080,'height':1920}); pg.on('pageerror',lambda e:print('ERR',e)); pg.on('console',lambda m:print('C',m.text) if m.type=='error' and '404' not in m.text else None)
    pg.goto('http://127.0.0.1:8765/ucak-yildirim/web/index.html?mode=film'); pg.wait_for_function('window.__ready===true',timeout=120000)
    for t in ts:
        pg.evaluate('t=>window.__renderAt(t)',t); pg.screenshot(path=f'stills/t{int(t*100):04d}.png')
    b.close()
