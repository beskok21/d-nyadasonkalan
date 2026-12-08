import os, json
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME_PATH'),args=['--enable-gpu','--ignore-gpu-blocklist','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_page(viewport={'width':1080,'height':1920}); pg.goto('http://127.0.0.1:8765/ucak-yildirim/web/index.html?mode=film'); pg.wait_for_function('window.__ready===true',timeout=240000)
    d=pg.evaluate('({ev:window.__EV, an:window.__anchors, end:window.__END_CARD, total:window.__total})')
    json.dump(d,open(os.path.dirname(os.path.abspath(__file__))+'/../events.json','w'),indent=1); print(d['an']); b.close()
