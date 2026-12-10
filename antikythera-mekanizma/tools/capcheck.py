"""Altyazı/etiket taşma kontrolü: her 0,1 sn'de altyazı ve çip kutuları ekran içinde mi, alt %25 boş mu, çip genişliği >= %30 mu."""
import os, json
from playwright.sync_api import sync_playwright
os.chdir(os.path.dirname(os.path.abspath(__file__)) + '/..')
bad = []; n = 0; minchip = 9999; maxsub = 0
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ['CHROME_PATH'], args=['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 1080, 'height': 1920}); pg.goto('http://127.0.0.1:8765/antikythera-mekanizma/web/index.html?mode=film'); pg.wait_for_function('window.__ready===true', timeout=180000)
    T = pg.evaluate('window.__END_CARD')
    for k in range(0, int(T * 10) + 1):
        t = k / 10; pg.evaluate('t=>window.__renderAt(t)', t); n += 1
        r = pg.evaluate("""()=>{const q=(sel)=>[...document.querySelectorAll(sel)].map(e=>{const r=e.getBoundingClientRect(),cs=getComputedStyle(e);return {l:r.left,r:r.right,t:r.top,b:r.bottom,o:parseFloat(cs.opacity||1)*parseFloat(getComputedStyle(e).getPropertyValue('--o')||1)}});
          return {sub:q('#sub span'),chip:q('#chip'),lab:q('.lab')}}""")
        for s in r['sub']:
            maxsub = max(maxsub, s['r'] - s['l'])
            if s['l'] < 20 or s['r'] > 1060 or s['b'] > 1440: bad.append((t, 'altyazı taştı', s))
        sw = r['sub']
        if sw and (max(s['r'] for s in sw) > 1060 or min(s['l'] for s in sw) < 20): bad.append((t, 'altyazı satırı taştı', None))
        for c in r['chip']:
            if c['o'] > 0.5:
                minchip = min(minchip, c['r'] - c['l'])
                if c['l'] < 10 or c['r'] > 1070 or c['t'] < 0 or c['b'] > 1440: bad.append((t, 'çip taştı', c))
                if c['r'] - c['l'] < 324: bad.append((t, 'çip dar', c))
        for c in r['lab']:
            if c['o'] > 0.5 and (c['l'] < 10 or c['r'] > 1070 or c['b'] > 1440): bad.append((t, 'etiket taştı', c))
    b.close()
print('örnek', n, '| en dar çip %.0f px (>=324 gerekli)' % minchip, '| ihlal', len(bad))
for x in bad[:10]: print(x)
