import sys, skia; sys.argv=[sys.argv[0]]+sys.argv[1:]
import render as R
surf=skia.Surface(R.W,R.H); cv=surf.getCanvas()
for T in [float(x) for x in sys.argv[1:]]:
    R.render_frame(cv,T); img=surf.makeImageSnapshot(); img.save(f'prev/p_{T:05.2f}.png')
