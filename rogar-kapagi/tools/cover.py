import os,sys
from playwright.sync_api import sync_playwright
T=float(sys.argv[1]) if len(sys.argv)>1 else 0.62
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ['CHROME_PATH'],args=['--enable-gpu','--ignore-gpu-blocklist','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_page(viewport={'width':1080,'height':1920}); pg.on('pageerror',lambda e:print('ERR',e))
    pg.goto('http://127.0.0.1:8765/rogar-kapagi/web/index.html?mode=film&cover=1'); pg.wait_for_function('window.__ready===true',timeout=180000)
    pg.evaluate('t=>window.__renderAt(t)',T)
    pg.evaluate("""()=>{const ov=document.getElementById('ov');['chip','sub','fx'].forEach(i=>{const e=document.getElementById(i);if(e)e.style.display='none'});
    const d=document.createElement('div');d.style.cssText='position:absolute;inset:0;background:linear-gradient(180deg,rgba(42,24,56,.85) 0,rgba(42,24,56,0) 30%,rgba(42,24,56,0) 58%,rgba(42,24,56,.9) 100%)';
    d.innerHTML='<div style="position:absolute;left:0;right:0;top:100px;text-align:center;font-size:116px;color:#fff;-webkit-text-stroke:20px #14100c;paint-order:stroke fill">RÖGAR KAPAĞI</div><div style="position:absolute;left:0;right:0;top:1290px;text-align:center;font-size:150px;line-height:1;color:#ffd23f;-webkit-text-stroke:26px #14100c;paint-order:stroke fill">NEDEN</div><div style="position:absolute;left:0;right:0;top:1450px;text-align:center;font-size:168px;line-height:1;color:#f2751f;-webkit-text-stroke:28px #14100c;paint-order:stroke fill;transform:rotate(-2deg)">YUVARLAK?</div><div style="position:absolute;left:0;right:0;top:1800px;text-align:center;font-size:44px;color:#fff;-webkit-text-stroke:8px #14100c;paint-order:stroke fill">@kodlumasal1</div>';ov.appendChild(d)}""")
    pg.screenshot(path='kapak_rogar.png'); b.close()
