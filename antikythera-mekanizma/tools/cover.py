import os,sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ['CHROME_PATH'],args=['--enable-gpu','--ignore-gpu-blocklist','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_page(viewport={'width':1080,'height':1920}); pg.on('pageerror',lambda e:print('ERR',e))
    pg.goto('http://127.0.0.1:8765/antikythera-mekanizma/web/index.html?mode=film&cover=1'); pg.wait_for_function('window.__ready===true',timeout=180000)
    pg.evaluate('window.__renderAt(9.05)'); pg.screenshot(path='kapak_antikythera.png'); b.close()
