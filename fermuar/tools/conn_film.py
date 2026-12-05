import os, json
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME_PATH'),args=['--enable-gpu','--ignore-gpu-blocklist','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_page(viewport={'width':1080,'height':1920}); pg.goto('http://127.0.0.1:8765/fermuar/web/index.html?mode=film'); pg.wait_for_function('window.__ready===true',timeout=240000)
    r=pg.evaluate('window.__conn()'); line=f"film bağlantı testi: {r['frames']} kare, {len(r['viol'])} ihlal ({r['checks']} kontrol)"; print(line); print('\n'.join(r['viol'][:25]))
    open(os.path.dirname(os.path.abspath(__file__))+'/../BAGLANTI_TESTI_FILM.txt','w').write(line+'\n'+'\n'.join(r['viol'])+'\n'); b.close()
