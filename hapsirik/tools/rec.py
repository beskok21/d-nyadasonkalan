import os
#!/usr/bin/env python3
"""Frame-range recorder for pages that expose window.__renderAt(t) (pure function of t).
Same idea as frame-capture/record.py (exact virtual time, one screenshot per frame), but it takes
--start/--end frame numbers so several processes can render slices in parallel.
   python3 rec.py URL OUT.mp4 --start 0 --end 450 --fps 30 --size 1080x1920"""
import argparse, subprocess, sys, time
from playwright.sync_api import sync_playwright
ap = argparse.ArgumentParser(); ap.add_argument('url'); ap.add_argument('out')
ap.add_argument('--start', type=int, default=0); ap.add_argument('--end', type=int, required=True)
ap.add_argument('--fps', type=int, default=30); ap.add_argument('--size', default='1080x1920'); ap.add_argument('--crf', default='14')
a = ap.parse_args(); w, h = map(int, a.size.split('x'))
ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'image2pipe', '-framerate', str(a.fps), '-c:v', 'png', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', a.crf,
                       '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-r', str(a.fps), '-an', a.out], stdin=subprocess.PIPE)
errs = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME_PATH') or None, args=['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': w, 'height': h}, device_scale_factor=1)
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.goto(a.url); pg.wait_for_function('window.__ready === true', timeout=240000)
    t0 = time.time()
    for n in range(a.start, a.end):
        pg.evaluate('t => window.__renderAt(t)', n / a.fps)
        for k in range(4):
            try: png = pg.screenshot(type='png', timeout=30000); break
            except Exception as e: print('retry', n, flush=True)
        ff.stdin.write(png)
        if (n - a.start) % 60 == 0: print(f'{a.out} frame {n} ({time.time()-t0:.0f}s)', flush=True)
    b.close()
ff.stdin.close(); ff.wait()
print('done', a.out, 'errors:', sorted(set(e for e in errs if '404' not in e))[:5])
