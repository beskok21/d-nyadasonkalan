import os
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ['CHROME_PATH'],args=['--enable-gpu','--ignore-gpu-blocklist','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_page(viewport={'width':1080,'height':1920}); pg.on('pageerror',lambda e:print('ERR',e))
    pg.goto('http://127.0.0.1:8765/ucak-yildirim/web/index.html?mode=film'); pg.wait_for_function('window.__ready===true',timeout=120000)
    r=pg.evaluate('window.__conn2d()')
    line=f"2D bağlantı testi: {r['frames']} kare, {len(r['viol'])} ihlal ({r['checks']} kontrol)"; print(line); print('\n'.join(r['viol'][:10]))
    open('BAGLANTI_TESTI_2D.txt','w',encoding='utf8').write(line+'\n'+'\n'.join(r['viol'])+'\n'); b.close()
