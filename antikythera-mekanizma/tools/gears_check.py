"""Dişli düzeni testi: (1) aynı katmanda temas dışında çakışma yok, (2) temas eden çiftlerde dişler 24 sürücü açısında birbirine girmiyor (çokgen kesişim), (3) dişli sayısı >= 30."""
import os, json, math
import numpy as np
from playwright.sync_api import sync_playwright
os.chdir(os.path.dirname(os.path.abspath(__file__)) + '/..')
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ['CHROME_PATH'], args=['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 1080, 'height': 1920}); pg.goto('http://127.0.0.1:8765/antikythera-mekanizma/web/index.html?mode=film'); pg.wait_for_function('window.__ready===true', timeout=180000)
    G = pg.evaluate('window.__gears'); b.close()
M = 0.0026
def outline(N, r):
    tip, root, w = r + M * 0.7, r - M * 0.9, 2 * math.pi / N; pts = []
    for i in range(N):
        for rr, f in ((root, .20), (tip, .36), (tip, .64), (root, .80)): a = (i + f) * w; pts.append((math.cos(a) * rr, math.sin(a) * rr))
    return np.array(pts)
def inside(poly, pt):
    x, y = pt; c = False; n = len(poly)
    for i in range(n):
        x1, y1 = poly[i]; x2, y2 = poly[(i + 1) % n]
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1: c = not c
    return c
def place(g, drive):
    o = outline(g['N'], g['r']); a = g['rot'] + g['w'] * drive; R = np.array([[math.cos(a), -math.sin(a)], [math.sin(a), math.cos(a)]]); return o @ R.T + [g['x'], g['y']]
bad = 0; n_pairs = 0; n_same = 0
print('dişli sayısı', len(G), '(>=30 gerekli:', 'GEÇTİ' if len(G) >= 30 else 'KALDI', ')')
for a in G:
    for c in G:
        if c['i'] <= a['i'] or c['l'] != a['l']: continue
        d = math.hypot(a['x'] - c['x'], a['y'] - c['y']); partner = (c['parent'] == a['i'] and c['kind'] == 'mesh') or (a['parent'] == c['i'] and a['kind'] == 'mesh')
        if partner: n_pairs += 1; assert abs(d - (a['r'] + c['r'])) < 1e-9, 'temas mesafesi'
        else:
            n_same += 1
            if d < a['r'] + c['r'] + 2 * M * 0.7 + 1e-6: bad += 1; print('ÇAKIŞMA', a['i'], c['i'], d)
inter = 0
for c in G:
    if c['kind'] != 'mesh': continue
    a = G[c['parent']]
    for k in range(24):
        dr = k * 0.9; pa, pc = place(a, dr), place(c, dr)
        for pt in pa:
            if inside(pc, pt): inter += 1
        for pt in pc:
            if inside(pa, pt): inter += 1
print('temas çifti', n_pairs, '| temassız aynı-katman çift', n_same, '| çakışma', bad, '| diş içe girme noktası', inter)
print('SONUÇ:', 'GEÇTİ (0 ihlal)' if bad == 0 and inter == 0 and len(G) >= 30 else 'KALDI')
