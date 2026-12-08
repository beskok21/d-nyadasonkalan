import sys,os
from playwright.sync_api import sync_playwright
url,out=sys.argv[1],sys.argv[2]; w=int(sys.argv[3]) if len(sys.argv)>3 else 1800; h=int(sys.argv[4]) if len(sys.argv)>4 else 1000
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME_PATH'),args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']); pg=b.new_page(viewport={'width':w,'height':h})
    pg.on('pageerror',lambda e:print('ERR',e)); pg.on('console',lambda m:print('C',m.text) if m.type=='error' else None)
    pg.goto(url); pg.wait_for_timeout(1500); print(pg.title()); pg.screenshot(path=out); b.close()
