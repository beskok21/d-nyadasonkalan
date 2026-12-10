import sys, glob
from PIL import Image, ImageDraw
fs = sys.argv[2:] ; out = sys.argv[1]
W, H = 360, 640; n = len(fs); cols = min(n, 4); rows = (n + cols - 1) // cols
im = Image.new('RGB', (cols * W, rows * H), (20, 20, 20))
for i, f in enumerate(fs):
    a = Image.open(f).convert('RGB').resize((W, H)); im.paste(a, ((i % cols) * W, (i // cols) * H)); ImageDraw.Draw(im).text(((i % cols) * W + 6, (i // cols) * H + 6), f.split('/')[-1], fill=(255, 255, 0))
im.save(out)
