"""Kapak: sahneyi tek bir karede (hook, zaman halkası + denizanası) çizer, HUD'u gizler, üstüne başlık bindirir. Çıktı: kapak_denizanasi.png (1080x1920)."""
import os
from playwright.sync_api import sync_playwright
os.chdir(os.path.dirname(os.path.abspath(__file__)) + '/..')
T = float(os.environ.get('T', '1.0'))
OV = """(()=>{const d=document.createElement('div');d.style.cssText='position:absolute;inset:0;font-family:Pop,sans-serif;background:linear-gradient(180deg,rgba(3,16,31,.85) 0,rgba(3,16,31,0) 28%,rgba(3,16,31,0) 58%,rgba(3,16,31,.9) 100%)';
d.innerHTML='<div style="position:absolute;left:0;right:0;top:120px;text-align:center;font-size:104px;line-height:1.02;color:#fff;-webkit-text-stroke:18px #03101f;paint-order:stroke fill">YAŞLANINCA<br><span style="color:#8fefff">BEBEĞE DÖNEN</span></div>'
+'<div style="position:absolute;left:0;right:0;top:1330px;text-align:center;font-size:200px;line-height:1;color:#ffc83d;-webkit-text-stroke:28px #03101f;paint-order:stroke fill;transform:rotate(-3deg)">ÖLÜMSÜZ<br>MÜ?</div>'
+'<div style="position:absolute;left:0;right:0;top:1810px;text-align:center;font-size:44px;color:#fff;-webkit-text-stroke:8px #03101f;paint-order:stroke fill">@kodlumasal1</div>';document.getElementById('ov').appendChild(d);})()"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ['CHROME_PATH'], args=['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 1080, 'height': 1920}); pg.on('pageerror', lambda e: print('ERR', e))
    pg.goto('http://127.0.0.1:8765/olumsuz-denizanasi/web/index.html?mode=film&cover=1'); pg.wait_for_function('window.__ready===true', timeout=180000)
    pg.evaluate('t=>window.__renderAt(t)', T)
    pg.evaluate("for (const id of ['chip','sub','zoom','fast','clock','q','dis','card']) { const e=document.getElementById(id); if(e) e.style.display='none'; } document.querySelectorAll('.lab').forEach(e=>e.style.display='none')")
    pg.evaluate(OV); pg.screenshot(path='kapak_denizanasi.png'); b.close()
