# Nasil Icat Edildi - Bolum 1: Buzdolabi. 2D flat vector renderer (skia) -> raw frames.
import skia, math, json, random, sys, subprocess
import numpy as np

W, H, FPS, DUR = 1080, 1920, 30, 60.0
FONT = '/tmp/claude-0/-home-user-d-nyadasonkalan/e65af274-ccc1-5f4f-8d3f-38dc9ef5398e/scratchpad/fonts/Anton-Regular.ttf'
TF = skia.Typeface.MakeFromFile(FONT)
TFS = skia.Typeface.MakeFromFile(FONT.replace('Anton-Regular','Poppins-Bold'))

def hx(h, a=1.0):
    h = h.lstrip('#'); return (int(h[0:2],16), int(h[2:4],16), int(h[4:6],16), a)
BG   = hx('#12183A'); BG2 = hx('#1E2756'); BG3 = hx('#2A3672'); DEEP = hx('#080C22')
ICE  = hx('#8ED8FF'); ICE2 = hx('#4FA6DE'); YEL = hx('#FFC845'); RED = hx('#FF4B4B')
WHT  = hx('#F4F1E8'); WOOD = hx('#B98149'); WOOD2 = hx('#8A5A2E'); MOLD = hx('#7DB85A')
MEAT = hx('#E8706A'); STEEL = hx('#C9D6E8'); EARTHW = hx('#9A6432')

def lerpc(a, b, t):
    t = max(0, min(1, t)); return tuple(a[i]+(b[i]-a[i])*t for i in range(4))
def P(c, alpha=1.0, stroke=0, cap=True):
    r,g,b,a = c
    p = skia.Paint(AntiAlias=True, Color=skia.ColorSetARGB(int(max(0,min(1,a*alpha))*255), int(r), int(g), int(b)))
    if stroke:
        p.setStyle(skia.Paint.kStroke_Style); p.setStrokeWidth(stroke)
        if cap: p.setStrokeCap(skia.Paint.kRound_Cap); p.setStrokeJoin(skia.Paint.kRound_Join)
    return p
def cl(x, a=0, b=1): return max(a, min(b, x))
def ease(x): x = cl(x); return x*x*(3-2*x)
def eob(x):  # ease out back
    x = cl(x); c = 1.7; return 1 + (c+1)*(x-1)**3 + c*(x-1)**2
def seg(t, a, b): return cl((t-a)/(b-a)) if b > a else 1.0
def rr(cv, x, y, w, h, r, p): cv.drawRoundRect(skia.Rect.MakeXYWH(x, y, w, h), r, r, p)
def poly(cv, pts, p):
    pa = skia.Path(); pa.moveTo(*pts[0])
    for q in pts[1:]: pa.lineTo(*q)
    pa.close(); cv.drawPath(pa, p)
def font(sz): return skia.Font(TF, sz)
def text(cv, s, x, y, sz, c, align='c', alpha=1.0, stroke=0, sc=DEEP):
    f = font(sz); w = f.measureText(s)
    xx = x - w/2 if align == 'c' else (x - w if align == 'r' else x)
    if stroke:
        cv.drawString(s, xx, y, f, P(sc, alpha, stroke))
    cv.drawString(s, xx, y, f, P(c, alpha)); return w

# ---------------------------------------------------------------- objects
def basket(cv, x, y, s=1.0, dark=0.0, mold=0.0):
    cv.save(); cv.translate(x, y); cv.scale(s, s)
    # food peeking
    cv.drawCircle(-38, -48, 30, P(lerpc(MEAT, MOLD, mold*0.8)))
    rr(cv, 0, -98, 34, 70, 12, P(WHT)); rr(cv, 6, -112, 22, 20, 6, P(WHT))
    poly(cv, [(40, -30), (88, -30), (64, -78)], P(lerpc(YEL, MOLD, mold*0.6)))
    poly(cv, [(-95, -30), (95, -30), (70, 60), (-70, 60)], P(WOOD))
    for i in range(3): cv.drawLine(-80+i*0, -5+i*22, 80, -5+i*22, P(WOOD2, 0.6, 7))
    rr(cv, -105, -40, 210, 22, 11, P(WOOD2))
    if dark > 0: poly(cv, [(-105, -112), (105, -112), (105, 62), (-105, 62)], P(DEEP, dark*0.45))
    if mold > 0:
        for (mx, my, mr) in [(-50, -55, 9), (-28, -40, 7), (60, -45, 7), (-60, 20, 8), (30, 30, 7)]:
            cv.drawCircle(mx, my, mr*ease(mold*1.5), P(MOLD))
    cv.restore()

def ice_cube(cv, x, y, s, alpha=1.0):
    rr(cv, x-s/2, y-s/2, s, s, s*0.18, P(ICE, alpha))
    rr(cv, x-s/2+s*0.14, y-s/2+s*0.14, s*0.22, s*0.22, s*0.08, P(WHT, alpha*0.7))

def hand(cv, x, y, s=1.0, ang=0):
    cv.save(); cv.translate(x, y); cv.rotate(ang); cv.scale(s, s)
    rr(cv, -36, -30, 72, 64, 30, P(WHT)); cv.drawCircle(-34, 0, 15, P(WHT))
    rr(cv, -28, 26, 56, 40, 10, P(ICE2))
    cv.restore()

def sun(cv, x, y, r, t, alpha=1.0):
    cv.drawCircle(x, y, r*1.45, P(YEL, alpha*0.18)); cv.drawCircle(x, y, r*1.2, P(YEL, alpha*0.25))
    for i in range(10):
        a = t*0.6 + i*math.pi/5
        cv.drawLine(x+math.cos(a)*r*1.5, y+math.sin(a)*r*1.5, x+math.cos(a)*r*1.9, y+math.sin(a)*r*1.9, P(YEL, alpha, 14))
    cv.drawCircle(x, y, r, P(YEL, alpha))

def snowflake(cv, x, y, r, c=WHT, alpha=1.0, w=6):
    for i in range(3):
        a = i*math.pi/3
        cv.drawLine(x-math.cos(a)*r, y-math.sin(a)*r, x+math.cos(a)*r, y+math.sin(a)*r, P(c, alpha, w))

def thermo(cv, x, y, val, vmax=14, col=ICE):
    rr(cv, x-22, y-230, 44, 250, 22, P(WHT)); cv.drawCircle(x, y+20, 40, P(WHT))
    h = 200*cl(val/vmax)
    rr(cv, x-11, y-h, 22, h+10, 11, P(col)); cv.drawCircle(x, y+20, 27, P(col))
    text(cv, f'{int(round(val))}°', x, y-250, 70, WHT)

def cabinet(cv, x, y, w, h, t, inner=None, metal=0.0, top_ice=1.0, n_ice=3, food=True, rot=0.0, white=0.0):
    body = lerpc(WOOD, hx('#E9EEF6'), white)
    rr(cv, x-16, y+h-10, 30, 50, 8, P(WOOD2)); rr(cv, x+w-14, y+h-10, 30, 50, 8, P(WOOD2))
    rr(cv, x, y, w, h, 34, P(body))
    ins = inner or lerpc(hx('#5E3B1F'), STEEL, metal)
    ins = lerpc(ins, hx('#D7E2F0'), white)
    pad = 34; dv = y + h*0.40
    rr(cv, x+pad, y+pad, w-2*pad, dv-y-pad-12, 18, P(ins))
    rr(cv, x+pad, dv+12, w-2*pad, y+h-pad-dv-12, 18, P(ins))
    if metal > 0:
        cv.save(); cv.clipRect(skia.Rect.MakeXYWH(x+pad, y+pad, w-2*pad, h-2*pad))
        sx = x - 200 + (w+400)*((t*0.5) % 1.0)
        poly(cv, [(sx, y), (sx+60, y), (sx-140, y+h), (sx-200, y+h)], P(WHT, 0.25*metal))
        cv.restore()
    # ice in top
    cw = (w-2*pad)
    for i in range(n_ice):
        s = 110*top_ice
        if s > 4: ice_cube(cv, x+pad+cw*(i+0.5)/n_ice, dv-12-s/2-8, s)
    # food
    if food:
        fy = y+h-pad-14
        cv.drawCircle(x+pad+cw*0.22, fy-48, 44, P(MEAT)); rr(cv, x+pad+cw*0.22+20, fy-60, 50, 18, 9, P(WHT))
        rr(cv, x+pad+cw*0.5-22, fy-130, 44, 130, 14, P(WHT)); rr(cv, x+pad+cw*0.5-14, fy-150, 28, 28, 8, P(WHT)); rr(cv, x+pad+cw*0.5-22, fy-90, 44, 34, 4, P(ICE2))
        poly(cv, [(x+pad+cw*0.68, fy), (x+pad+cw*0.92, fy), (x+pad+cw*0.80, fy-90)], P(YEL))
    if rot > 0:
        random.seed(5)
        for i in range(9):
            rx = x+random.uniform(10, w-10); ry = y+h*random.uniform(0.55, 0.98)
            if rx > x+pad and rx < x+w-pad: rx = x + (12 if rx < x+w/2 else w-14)
            cv.drawCircle(rx, ry, 16*ease(rot*1.6 - i*0.08), P(hx('#4E6B2E')))

def coin(cv, x, y, r=26, alpha=1.0):
    cv.drawCircle(x, y, r, P(YEL, alpha)); cv.drawCircle(x, y, r*0.6, P(hx('#E0A92E'), alpha))

def fly(cv, x, y, ph):
    cv.drawOval(skia.Rect.MakeXYWH(x-16, y-22-abs(math.sin(ph*30))*6, 14, 20), P(WHT, 0.7))
    cv.drawOval(skia.Rect.MakeXYWH(x+2, y-22-abs(math.sin(ph*30+1))*6, 14, 20), P(WHT, 0.7))
    cv.drawCircle(x, y, 11, P(DEEP))

# ---------------------------------------------------------------- scenes  (each: cv, t local seconds, d duration)
GROUND = 760
def ground_section(cv, col):
    rr(cv, -200, GROUND, W+400, 3000, 0, P(col))
    cv.drawLine(-200, GROUND, W+200, GROUND, P(lerpc(col, WHT, 0.25), 1, 10))

def s0(cv, t, d):  # hook: food rotting on table
    p = t/d; m = ease(seg(t, 0.4, d))
    rr(cv, 110, 1060, 860, 44, 22, P(BG3)); rr(cv, 170, 1100, 40, 260, 14, P(BG3)); rr(cv, 870, 1100, 40, 260, 14, P(BG3))
    # meat
    cv.drawOval(skia.Rect.MakeXYWH(170, 860, 290, 200), P(lerpc(MEAT, MOLD, m*0.7)))
    rr(cv, 410, 930, 120, 34, 17, P(WHT)); cv.drawCircle(530, 930, 24, P(WHT)); cv.drawCircle(530, 964, 24, P(WHT))
    # milk
    rr(cv, 560, 760, 130, 300, 34, P(WHT)); rr(cv, 590, 700, 70, 90, 16, P(WHT)); rr(cv, 560, 880, 130, 90, 6, P(lerpc(ICE2, MOLD, m*0.8)))
    # cheese
    poly(cv, [(720, 1060), (930, 1060), (930, 900)], P(lerpc(YEL, MOLD, m*0.5)))
    for (cx, cy, r) in [(860, 1020, 16), (900, 970, 11), (820, 1040, 9)]: cv.drawCircle(cx, cy, r, P(hx('#D99E2B')))
    random.seed(3)
    for i in range(14):
        cx, cy = random.choice([(random.uniform(200, 440), random.uniform(890, 1040)), (random.uniform(580, 680), random.uniform(790, 1040)), (random.uniform(800, 920), random.uniform(1000, 1050))])
        cv.drawCircle(cx, cy, 13*ease(m*2 - i*0.1), P(MOLD))
    for i in range(4):
        a = t*(1.6+i*0.3) + i*1.7
        fly(cv, 540+math.cos(a)*(260+i*30), 760+math.sin(a*1.3)*120 - i*40, t+i)
    # stink lines
    for i in range(3):
        yy = 820 - ((t*80 + i*60) % 180)
        cv.drawLine(260+i*60, yy, 260+i*60+math.sin(t*4+i)*20, yy-50, P(MOLD, 0.6*m, 10))

def s1(cv, t, d):  # bury in ground
    ground_section(cv, lerpc(BG2, ICE2, 0.25))
    rr(cv, 380, GROUND-6, 320, 420, 40, P(DEEP))
    y = 420 + (1030-420)*ease(seg(t, 0.1, d*0.75))
    cv.drawLine(540, 200, 540, y-110, P(WHT, 1, 8))
    basket(cv, 540, y)
    for i in range(5):  # cool waves
        yy = 900 + i*90; ph = t*2 + i
        cv.drawLine(120 + math.sin(ph)*20, yy, 260 + math.sin(ph)*20, yy, P(ICE, 0.5, 10))
        cv.drawLine(820 - math.sin(ph)*20, yy, 960 - math.sin(ph)*20, yy, P(ICE, 0.5, 10))
    snowflake(cv, 190, 1340, 34, ICE, 0.8); snowflake(cv, 890, 1340, 34, ICE, 0.8)

def s2(cv, t, d):  # summer heats ground
    h = ease(seg(t, 0.2, d*0.8))
    sun(cv, 820, 650 - 420*ease(seg(t, 0, d*0.6)), 90, t)
    ground_section(cv, lerpc(lerpc(BG2, ICE2, 0.25), EARTHW, h))
    rr(cv, 380, GROUND-6, 320, 420, 40, P(DEEP))
    cv.drawLine(540, 200, 540, 920, P(WHT, 1, 8))
    basket(cv, 540, 1030, 1.0, dark=h, mold=seg(t, d*0.4, d))
    for i in range(6):
        x0 = 140 + i*160 if i < 3 else 140 + (i)*140
        x0 = [140, 230, 860, 950, 180, 900][i]
        yy = 1380 - ((t*160 + i*90) % 560)
        pa = skia.Path(); pa.moveTo(x0, yy)
        for k in range(1, 6): pa.lineTo(x0 + (18 if k % 2 else -18), yy - k*24)
        cv.drawPath(pa, P(YEL, 0.8*h, 9))

CAVE_PATH = None
def s3(cv, t, d):  # cave far away
    global CAVE_PATH
    pa = skia.Path(); pa.moveTo(780, 600); pa.lineTo(780, 600)
    pa.addCircle(820, 620, 0)
    hill = skia.Path(); hill.moveTo(380, 760); hill.cubicTo(500, 260, 1100, 220, 1300, 760); hill.close()
    cv.drawPath(hill, P(BG3))
    cv.drawOval(skia.Rect.MakeXYWH(700, 470, 260, 300), P(DEEP)); rr(cv, 700, 620, 260, 150, 0, P(DEEP))
    cv.drawCircle(830, 680, 70, P(ICE, 0.18 + 0.06*math.sin(t*3)))
    snowflake(cv, 830, 680, 26, ICE, 0.8)
    rr(cv, -200, 760, W+400, 3000, 0, P(BG2))
    road = skia.Path(); road.moveTo(80, 1420); road.cubicTo(700, 1350, -50, 1000, 520, 930); road.cubicTo(760, 880, 700, 800, 830, 770)
    cv.drawPath(road, P(BG3, 1, 70))
    dash = P(YEL, 0.8, 10); dash.setPathEffect(skia.DashPathEffect.Make([30, 34], -t*80)); cv.drawPath(road, dash)
    pm = skia.PathMeasure(road, False); L = pm.getLength()
    q = ease(seg(t, 0.1, d)); pos, tan = pm.getPosTan(L*q)
    sc = 0.9 - 0.55*q
    basket(cv, pos.x(), pos.y() - 30*sc + abs(math.sin(t*9))*-12*sc, sc)
    hand(cv, pos.x()-95*sc, pos.y()-90*sc, sc); hand(cv, pos.x()+95*sc, pos.y()-90*sc, sc)

def s4(cv, t, d):  # winter lake
    cv.drawCircle(220, 330, 80, P(ICE, 0.25)); cv.drawCircle(220, 330, 60, P(WHT, 0.9))
    for (x, s) in [(110, 1.0), (240, 0.8), (880, 1.1), (980, 0.75)]:
        poly(cv, [(x-80*s, 820), (x+80*s, 820), (x, 820-260*s)], P(BG3)); poly(cv, [(x-50*s, 700-60*(1-s)), (x+50*s, 700-60*(1-s)), (x, 600-120*(1-s)-60*s)], P(WHT, 0.9))
    rr(cv, -200, 800, W+400, 3000, 0, P(hx('#DCE6F5')))
    cv.drawOval(skia.Rect.MakeXYWH(120, 900, 840, 380), P(ICE))
    cv.drawOval(skia.Rect.MakeXYWH(180, 940, 720, 300), P(lerpc(ICE, WHT, 0.25 + 0.1*math.sin(t*2))))
    for (a, b) in [((300, 1000), (420, 1080)), ((420, 1080), (380, 1170)), ((640, 980), (720, 1090)), ((720, 1090), (820, 1110))]:
        cv.drawLine(*a, *b, P(ICE2, 0.7, 6))
    random.seed(9)
    for i in range(60):
        x = (random.uniform(0, W) + math.sin(t + i)*30) % W; y = (random.uniform(0, 1500) + t*(90 + i % 5*25)) % 1500
        cv.drawCircle(x, y, random.choice([5, 7, 9]), P(WHT, 0.85))

def s5(cv, t, d):  # cut blocks + sled
    rr(cv, -200, -200, W+400, 3200, 0, P(hx('#DCE6F5')))
    rr(cv, 140, 380, 800, 640, 40, P(ICE))
    cut = seg(t, 0, d*0.6)
    lines = [((140+800*k/4, 380), (140+800*k/4, 1020)) for k in (1, 2, 3)] + [((140, 380+640*k/5), (940, 380+640*k/5)) for k in (1, 2, 3, 4)]
    tot = len(lines)*cut; cur = None
    for i, (a, b) in enumerate(lines):
        f = cl(tot - i)
        if f > 0: cv.drawLine(a[0], a[1], a[0]+(b[0]-a[0])*f, a[1]+(b[1]-a[1])*f, P(ICE2, 1, 12))
        if 0 < f < 1: cur = (a[0]+(b[0]-a[0])*f, a[1]+(b[1]-a[1])*f, a == (a[0], 380))
    if cur and t < d*0.62:
        x, y, vert = cur; wob = math.sin(t*28)*26
        cv.save(); cv.translate(x + (0 if vert else wob), y + (wob if vert else 0)); cv.rotate(-35)
        rr(cv, -20, -170, 40, 200, 6, P(STEEL));
        for k in range(8): poly(cv, [(20, -160+k*24), (36, -150+k*24), (20, -138+k*24)], P(STEEL))
        rr(cv, -36, -250, 72, 90, 22, P(YEL)); cv.restore()
        hand(cv, x+90+(0 if vert else wob)*0.3, y-200, 0.9)
    q = ease(seg(t, d*0.55, d))
    if q > 0:
        sx = -400 + 1500*q
        rr(cv, sx-200, 1230, 400, 26, 13, P(WOOD2)); cv.drawLine(sx-230, 1270, sx+230, 1270, P(WOOD2, 1, 16))
        cv.drawLine(sx+230, 1270, sx+260, 1240, P(WOOD2, 1, 16))
        for i in range(3):
            for j in range(2): ice_cube(cv, sx-120+i*120, 1170-j*112, 104)
    n = int(round(20*cl(cut*1.05))); return n

def s6(cv, t, d):  # melting + dig pit
    sun(cv, 820, 300, 95, t)
    rr(cv, -200, 900, W+400, 3000, 0, P(BG2))
    melt = ease(seg(t, 0, d*0.6))
    cv.drawOval(skia.Rect.MakeXYWH(300-160*melt, 1090-20*melt, 360+320*melt, 60+50*melt), P(ICE2, 0.8))
    s = 120*(1-0.35*melt)
    for i in range(3):
        for j in range(2): ice_cube(cv, 360+i*(s+8)+(1-s/120)*60, 1080-s/2-j*(s+6), s)
    for i in range(5):
        dy = (t*500 + i*130) % 300
        cv.drawCircle(320+i*85, 960+dy, 10, P(ICE, 1-dy/300))
    dig = ease(seg(t, d*0.45, d))
    if dig > 0:
        cv.drawOval(skia.Rect.MakeXYWH(560, 1180, 420*dig, 120*dig), P(DEEP))
        for i in range(4): cv.drawCircle(600+i*90*dig, 1170-20*abs(math.sin(t*5+i)), 22*dig, P(BG3))
        sx, sy = 780, 1080 - 60*abs(math.sin(t*6))
        cv.save(); cv.translate(sx, sy); cv.rotate(20); rr(cv, -8, -260, 16, 260, 8, P(WOOD)); rr(cv, -45, 0, 90, 80, 24, P(STEEL)); cv.restore()
        hand(cv, sx-60, sy-180, 0.85)
    return int(round(20 - 6*melt))

def pit_cross(cv):
    rr(cv, -200, 700, W+400, 3000, 0, P(BG2)); cv.drawLine(-200, 700, W+200, 700, P(BG3, 1, 10))
    rr(cv, 230, 700, 620, 640, 30, P(DEEP))

def s7(cv, t, d):  # sawdust insulation
    pit_cross(cv)
    fill = ease(seg(t, 0.1, d*0.65))
    top = 1330 - 560*fill
    rr(cv, 240, top, 600, 1330-top, 24, P(WOOD))
    random.seed(4)
    for i in range(70):
        x = random.uniform(250, 830); y = random.uniform(780, 1320)
        if y > top: cv.drawCircle(x, y, 6, P(WOOD2))
    for r in range(2):
        for c in range(3): ice_cube(cv, 350+c*190, 1220-r*190, 150)
    if t < d*0.7:
        for i in range(40):
            x = 300 + (i*37) % 480; y = 420 + ((t*700 + i*53) % (max(top, 760)-420))
            cv.drawCircle(x, y, 7, P(WOOD))
        rr(cv, 380, 300, 320, 100, 30, P(WOOD2))
    lid = ease(seg(t, d*0.62, d*0.85))
    rr(cv, 230 - 700*(1-lid), 660, 620, 60, 20, P(WOOD2))
    for k in range(3): cv.drawLine(260-700*(1-lid)+k*190, 690, 400-700*(1-lid)+k*190, 690, P(WOOD, 1, 6))
    mo = int(1 + 5*seg(t, d*0.7, d))
    rr(cv, 790, 230, 200, 200, 30, P(WHT)); rr(cv, 790, 230, 200, 60, 30, P(RED)); rr(cv, 790, 260, 200, 30, 0, P(RED))
    for k in range(mo): rr(cv, 812 + (k % 3)*58, 312 + (k//3)*56, 40, 40, 10, P(BG if k < mo-1 else RED))
    return mo

def s8(cv, t, d):  # pit far from house
    rr(cv, -200, 700, W+400, 3000, 0, P(BG2))
    poly(cv, [(90, 560), (310, 560), (200, 440)], P(RED)); rr(cv, 110, 560, 180, 150, 10, P(BG3)); rr(cv, 175, 610, 50, 50, 8, P(YEL))
    dot = P(WHT, 0.5, 10); dot.setPathEffect(skia.DashPathEffect.Make([1, 30], -t*60))
    pth = skia.Path(); pth.moveTo(250, 720); pth.cubicTo(500, 780, 500, 760, 640, 760); cv.drawPath(pth, dot)
    rr(cv, 600, 760, 330, 640, 30, P(DEEP))
    cv.drawLine(650, 720, 650, 1400, P(WOOD, 1, 18)); cv.drawLine(760, 720, 760, 1400, P(WOOD, 1, 18))
    for k in range(9): cv.drawLine(650, 760+k*72, 760, 760+k*72, P(WOOD, 1, 12))
    y = 1050 + 330*math.sin(t*3.2)
    cv.drawLine(860, 640, 860, y-110, P(WHT, 1, 8)); basket(cv, 860, y, 0.75)
    hand(cv, 860, 600, 0.9)
    for i in range(3):
        dy = (t*120 + i*40) % 120
        cv.drawCircle(940+i*30, 520+dy, 12, P(ICE, 1-dy/120))
    f = 0.35 + 0.65*seg(t, 0, d)
    rr(cv, 600, 300, 380, 50, 25, P(BG3)); rr(cv, 600, 300, 380*f, 50, 25, P(RED))
    return f

def cab_xy(): return (250, 330, 580, 1000)
def s9(cv, t, d):
    x, y, w, h = cab_xy(); cabinet(cv, x, y, w, h, t, top_ice=0, food=True)
    cv.drawLine(80, 1370, 1000, 1370, P(BG3, 1, 14))
    for i in range(3):
        q = ease(seg(t, 0.1 + i*0.55, 0.7 + i*0.55)); cx = x + 34 + (w-68)*(i+0.5)/3
        cy = -150 + (y+400-12-63 + 150)*q
        ice_cube(cv, cx, cy, 110)
        if q < 1: hand(cv, cx-70, cy-40, 0.8, -20); hand(cv, cx+70, cy-40, 0.8, 20)

def drips(cv, t, x0, x1, ytop, ybot, alpha=1.0, n=5):
    for i in range(n):
        ph = (t*1.4 + i*0.37) % 1.0
        xx = x0 + (x1-x0)*(i+0.5)/n
        yy = ytop + (ybot-ytop)*ph*ph
        pa = skia.Path(); pa.addCircle(xx, yy, 13); pa.moveTo(xx-11, yy-4); pa.lineTo(xx, yy-30); pa.lineTo(xx+11, yy-4)
        cv.drawPath(pa, P(ICE, alpha))

def s10(cv, t, d):  # water leaks, wood rots
    x, y, w, h = cab_xy(); rot = ease(seg(t, d*0.3, d))
    cabinet(cv, x, y, w, h, t, top_ice=0.8, rot=rot)
    cv.drawLine(80, 1370, 1000, 1370, P(BG3, 1, 14))
    pud = ease(seg(t, 0, d*0.8))
    cv.drawOval(skia.Rect.MakeXYWH(540-330*pud-60, 1352, 2*(330*pud+60), 36), P(ICE2, 0.9))
    drips(cv, t, x+60, x+w-60, y+h+10, 1360)
    drips(cv, t+0.3, x+80, x+w-80, y+400, y+h-40, 0.7, 4)

def s11(cv, t, d):  # metal lining + tray
    x, y, w, h = cab_xy(); m = ease(seg(t, 0, d*0.55))
    cabinet(cv, x, y, w, h, t, metal=m, top_ice=0.8)
    cv.drawLine(80, 1370, 1000, 1370, P(BG3, 1, 14))
    tr = ease(seg(t, d*0.4, d*0.8)); tx = -500 + (x+20+500)*tr
    rr(cv, tx, 1320, w-40, 40, 14, P(STEEL)); rr(cv, tx+20, 1328, w-80, 14, 7, P(ICE2))
    if tr > 0.99: drips(cv, t, x+80, x+w-80, y+h+10, 1325, 0.6, 3)
    return 3 - int(3*seg(t, d*0.45, d*0.85))

def s12(cv, t, d):  # door closes + gasket
    x, y, w, h = cab_xy(); cabinet(cv, x, y, w, h, t, metal=1, top_ice=0.8)
    cv.drawLine(80, 1370, 1000, 1370, P(BG3, 1, 14)); rr(cv, x+20, 1320, w-40, 40, 14, P(STEEL))
    c = ease(seg(t, 0.1, d*0.45)); dw = 40 + (w-40)*c
    rr(cv, x, y, dw, h, 34, P(lerpc(WOOD2, WOOD, c)))
    if c > 0.6:
        rr(cv, x+w-90, y+h*0.4-90, 30, 180, 15, P(YEL, seg(c, 0.6, 1)))
        rr(cv, x+40, y+60, w-80, h*0.40-90, 20, P(WOOD2, 0.35*c)); rr(cv, x+40, y+h*0.4+40, w-80, h*0.6-100, 20, P(WOOD2, 0.35*c))
    g = seg(t, d*0.45, d*0.6)
    if g > 0:
        rr(cv, x-6, y-6, w+12, h+12, 40, P(ICE, (0.6 + 0.3*math.sin(t*6))*g, 12))
    val = 12 - 6*ease(seg(t, d*0.4, d))
    thermo(cv, 960, 1140, val)
    for i in range(4):  # cold blocked arrows bounce
        a = (t*1.5 + i*0.25) % 1
        cv.drawCircle(x+w*0.25 + i*w*0.17, y+h*0.25 - 0 * a, 0, P(ICE))
    return val

def s13(cv, t, d):  # ice runs out, ice seller costly
    x, y, w, h = 120, 330, 500, 900
    cabinet(cv, x, y, w, h, t, metal=1, top_ice=1-ease(seg(t, 0, d*0.35)))
    cv.drawLine(40, 1370, 1040, 1370, P(BG3, 1, 14))
    # door frame + seller bucket
    rr(cv, 700, 380, 320, 990, 20, P(BG3)); rr(cv, 730, 410, 260, 960, 14, P(YEL, 0.25))
    q = ease(seg(t, d*0.3, d*0.55)); bx = 1200 - 340*q
    poly(cv, [(bx-110, 860), (bx+110, 860), (bx+85, 1080), (bx-85, 1080)], P(STEEL))
    for i in range(3): ice_cube(cv, bx-70+i*70, 830, 64)
    cv.drawArc(skia.Rect.MakeXYWH(bx-110, 700, 220, 300), 180, 180, False, P(WHT, 1, 10))
    hand(cv, bx, 690, 0.9)
    # price tag
    tg = eob(seg(t, d*0.5, d*0.65))
    if tg > 0:
        cv.save(); cv.translate(bx-40, 600); cv.scale(tg, tg); cv.rotate(-8)
        rr(cv, -110, -60, 220, 120, 24, P(RED)); [coin(cv, -60+k*60, 0, 24) for k in range(3)]; cv.restore()
    # coins leaving
    n = 6 - int(6*seg(t, d*0.55, d))
    for i in range(n): coin(cv, 820 - 130, 1340 - i*22, 40)
    for i in range(3):
        ph = (t*1.3 + i*0.33) % 1
        if t > d*0.55: coin(cv, 690 + (bx-690)*ph, 1300 - 500*math.sin(ph*math.pi) - 300*ph, 26, 1-ph*0.3)

def s14(cv, t, d):  # compress gas -> cold
    # pump cylinder
    cx, cy = 300, 760
    rr(cv, cx-130, cy-300, 260, 560, 40, P(BG3)); rr(cv, cx-110, cy-280, 220, 520, 30, P(DEEP))
    comp = ease(seg(t, 0.2, d*0.45)) * (1 - ease(seg(t, d*0.5, d*0.65)))
    py = cy - 260 + 320*comp
    rr(cv, cx-108, py-20, 216, 40, 14, P(STEEL)); rr(cv, cx-16, cy-460, 32, py-(cy-460), 12, P(STEEL)); rr(cv, cx-90, cy-500, 180, 50, 25, P(YEL))
    hand(cv, cx-70, cy-470, 0.8); hand(cv, cx+70, cy-470, 0.8)
    random.seed(7)
    heat = comp
    released = ease(seg(t, d*0.5, d*0.75))
    for i in range(36):
        bx = random.uniform(-90, 90); by0 = random.uniform(0, 1)
        top = py + 30; bot = cy + 220
        yy = top + (bot - top)*by0 + math.sin(t*6 + i)*6
        if random.random() < released: continue
        cv.drawCircle(cx + bx + math.cos(t*5+i)*5, yy, 12, P(lerpc(ICE, RED, heat)))
    # pipe to coil
    cv.drawLine(cx+110, cy+180, 560, cy+180, P(STEEL, 1, 34))
    cv.drawCircle(560, cy+180, 40, P(YEL if released < 0.05 else ICE))
    coil = skia.Path(); coil.moveTo(560, cy+180);
    for k in range(6): coil.lineTo(660 + (240 if k % 2 == 0 else 0), cy+180 - k*110 + 0)
    coil.lineTo(780, cy - 520)
    frost = ease(seg(t, d*0.55, d*0.85))
    cv.drawPath(coil, P(lerpc(STEEL, ICE, frost), 1, 34))
    if frost > 0:
        cv.drawPath(coil, P(WHT, 0.35*frost, 60))
        random.seed(2)
        for i in range(16):
            a = random.uniform(0, 1); pm = skia.PathMeasure(coil, False); pos, _ = pm.getPosTan(pm.getLength()*a)
            snowflake(cv, pos.x() + random.uniform(-40, 40), pos.y() + random.uniform(-40, 40), 14*frost*(0.7+0.3*math.sin(t*4+i)), WHT, 0.9, 4)
    if released > 0:
        pm = skia.PathMeasure(coil, False); L = pm.getLength()
        for i in range(10):
            a = ((t*0.5 + i/10) % 1); pos, _ = pm.getPosTan(L*a)
            cv.drawCircle(pos.x(), pos.y(), 10, P(ICE2))
    val = 6 - 2*frost
    thermo(cv, 960, 1250, val, 14)
    return val

def loop_path(x, y, w, h):
    pa = skia.Path(); m = 70
    pa.moveTo(x+w/2, y-m); pa.lineTo(x+w+m, y-m); pa.lineTo(x+w+m, y+h+m*0.3); pa.lineTo(x-m, y+h+m*0.3); pa.lineTo(x-m, y-m); pa.close()
    return pa

def s15(cv, t, d):  # loop pipes, fridge done
    x, y, w, h = cab_xy()
    white = ease(seg(t, d*0.35, d*0.6))
    pa = loop_path(x, y, w, h); pm = skia.PathMeasure(pa, False); L = pm.getLength()
    dr = ease(seg(t, 0, d*0.4))
    seg_path = skia.Path(); pm.getSegment(0, L*dr, seg_path, True)
    cv.drawPath(seg_path, P(STEEL, 1, 30))
    if dr > 0.98:
        for i in range(16):
            pos, _ = pm.getPosTan(L*((t*0.35 + i/16) % 1)); cv.drawCircle(pos.x(), pos.y(), 9, P(ICE2))
        rr(cv, x+w+20, y+h-180, 100, 140, 24, P(BG3)); cv.drawCircle(x+w+70, y+h-110, 30, P(ICE))
    open_ = ease(seg(t, d*0.55, d*0.75))
    cabinet(cv, x, y, w, h, t, metal=1, top_ice=0, n_ice=3, white=white)
    if white > 0:  # top compartment becomes frost coil
        for k in range(3): cv.drawLine(x+70, y+90+k*80, x+w-70, y+90+k*80, P(ICE, white, 18))
    cv.drawLine(80, 1370, 1000, 1370, P(BG3, 1, 14))
    dw = (w)*(1-open_)
    if dw > 4:
        door = lerpc(WOOD, hx('#E9EEF6'), white)
        rr(cv, x, y, max(dw, 40), h, 34, P(door)); rr(cv, x+max(dw, 40)-90, y+h*0.4-90, 30, 180, 15, P(YEL if white < 0.5 else ICE2))
    if dw > 200 and white > 0.5:
        rr(cv, x+40, y+h-110, 250, 56, 18, P(ICE2, white)); text(cv, '@kodlumasal1', x+165, y+h-70, 34, WHT, alpha=white)
    if open_ > 0.5:
        sp = seg(open_, 0.5, 1)
        for i, (sx, sy) in enumerate([(x+120, y+700), (x+w-110, y+620), (x+w/2, y+520), (x+200, y+880)]):
            r = 30*math.sin(cl(sp*2 - i*0.2)*math.pi)
            if r > 0: snowflake(cv, sx, sy, r, YEL, 1, 8)

SCENES = [s0, s1, s2, s3, s4, s5, s6, s7, s8, s9, s10, s11, s12, s13, s14, s15]

# ---------------------------------------------------------------- timing
segs = json.load(open('segs.json')); words = json.load(open('words.json'))
_m = json.load(open('meta.json')); END_CUT = _m['END']; CARD = _m['CARD']
starts = [0.0] + [segs[i]['start'] - 0.07 for i in range(1, 16)]
ends = starts[1:] + [END_CUT]

def hud_vals(i, t, d, r):
    p = t/d
    if i == 0: return [('ÇÜRÜME', f'{max(1, int(24 - 23*p*0))} SA', RED)]
    if i == 1: return [('ÇÜRÜME', '3 GÜN', ICE)]
    if i == 2: return [('ÇÜRÜME', '3 GÜN' if p < 0.5 else '1 GÜN', ICE if p < 0.5 else RED)]
    if i == 3: return [('MESAFE', f'{int(8*ease(seg(t, 0.1, d)) + 0.5)} KM', RED)]
    if i == 4: return [('MEVSİM', 'KIŞ', ICE)]
    if i == 5: return [('BUZ', f'{r} BLOK', ICE)]
    if i == 6: return [('BUZ', f'{r} BLOK', RED)]
    if i == 7: return [('YALITIM', 'TALAŞ', ICE)]
    if i == 8: return [('YORGUNLUK', 'ÇOK', RED)]
    if i == 9: return [('DOLAP', 'TAHTA', YEL)]
    if i == 10: return [('SU', 'DAMLIYOR', RED)]
    if i == 11: return [('SIZINTI', f'{r}', RED if r > 0 else ICE)]
    if i == 12: return [('SICAKLIK', f'{int(round(r))}°', ICE)]
    if i == 13: return [('BUZ', '0', RED)]
    if i == 14: return [('SICAKLIK', f'{int(round(r))}°', ICE)]
    if i == 15: return [('ÇÜRÜME', '0', ICE)]
    return []

def draw_hud(cv, T, vals):
    on = (T*1.6) % 1 < 0.6
    rr(cv, 40, 30, 1000, 115 + 70*len(vals), 30, P(DEEP, 0.55))
    cv.drawCircle(76, 112, 16, P(RED, 1 if on else 0.35))
    text(cv, '@kodlumasal1  ·  NASIL İCAT EDİLDİ 1', 108, 130, 40, WHT, 'l', 0.92)
    y = 205
    for (lab, val, col) in vals:
        w = text(cv, lab + ': ', 64, y, 54, WHT, 'l', 0.85)
        text(cv, val, 64 + w, y, 54, col, 'l')
        y += 70
    # progress pips
    k = sum(1 for s in starts if T >= s)
    for j in range(16):
        rr(cv, 64 + j*58, 52, 46, 10, 5, P(YEL if j < k else BG3))

# subtitles
def up(s): return s.replace('i', 'İ').replace('ı', 'I').upper()
DANGER = {'bozulur', 'ısınır', 'akar', 'çürür', 'bozuluyor', 'ısınıyor', 'uzak', 'erir', 'zor', 'akıyor', 'çürüyor', 'bitiyor', 'pahalı', 'hangisi'}
KEY = {'kapalı', 'damlama', 'kaçmaz', 'toprağa', 'mağaraya', 'soğuğu', 'gölü', 'buzu', 'bloklar', 'kızakla', 'çukur', 'talaşla', 'aylarca', 'dolabın', 'metalle', 'tepsi', 'kapıyı', 'sıkı', 'gazı', 'sıkıştırıp', 'soğur', 'borularla', 'döngüye', 'buzdolabını', 'tebrikler', 'serin', 'buz', 'saat', 'telefon'}
def norm(w): return ''.join(ch for ch in w.lower() if ch.isalpha())
chunks = []
cur = []
for i, wd in enumerate(words):
    if wd['seg'] == 16: continue
    cur.append(wd)
    endp = wd['w'][-1] in '.,?!'
    nxt = words[i+1] if i+1 < len(words) else None
    if len(cur) >= 3 or endp or nxt is None or nxt['seg'] != wd['seg'] or len(' '.join(x['w'] for x in cur)) > 14:
        chunks.append(cur); cur = []
if cur: chunks.append(cur)
for k, c in enumerate(chunks):
    c0 = c[0]['s']; nx = chunks[k+1][0]['s'] if k+1 < len(chunks) else 1e9
    c_end = min(nx, c[-1]['e'] + 0.45)
    chunks[k] = (c0, c_end, c)

def draw_subs(cv, T):
    for (a, b, c) in chunks:
        if a - 0.02 <= T < b:
            ws = [up(x['w'].strip('.,?!')) for x in c]
            cols = []
            for x in c:
                n = norm(x['w']); cols.append(RED if n in DANGER else YEL if n in KEY else WHT)
            sz = 96; f = skia.Font(TFS, sz); sp = 26
            widths = [f.measureText(w) for w in ws]; tw = sum(widths) + sp*(len(ws)-1)
            while tw > 800: sz -= 4; f = skia.Font(TFS, sz); widths = [f.measureText(w) for w in ws]; tw = sum(widths) + sp*(len(ws)-1)
            pop = eob(seg(T, a, a+0.16)); cv.save(); cv.translate(486, 1345); cv.scale(0.8+0.2*pop, 0.8+0.2*pop)
            x = -tw/2
            for w, wd, col, xw in zip(ws, widths, cols, c):
                act = xw['s'] <= T
                cv.drawString(w, x, sz*0.36, f, P(DEEP, 1, 20))
                cv.drawString(w, x, sz*0.36, f, P(col if act else lerpc(col, BG3, 0.45)))
                x += wd + sp
            cv.restore(); return

# end screen
def end_screen(cv, T):
    t = T - END_CUT
    cv.clear(skia.ColorSetARGB(255, *[int(v) for v in BG[:3]]))
    for i in range(14):
        random.seed(i); x = random.uniform(0, W); y = (random.uniform(0, H) + t*40*(1+i % 3)) % H
        snowflake(cv, x, y, 14 + i % 3*6, ICE, 0.25, 5)
    a = eob(seg(t, 0.05, 0.4))
    cv.save(); cv.translate(470, 560); cv.scale(a, a)
    text(cv, 'SIRADAKİ İCAT', 0, 0, 120, WHT, stroke=0)
    text(cv, 'HANGİSİ?', 0, 175, 190, RED); cv.restore()
    for k, (lab, col, xx) in enumerate([('SAAT', YEL, 250), ('TELEFON', ICE, 670)]):
        b = eob(seg(t, 0.35 + k*0.15, 0.75 + k*0.15)); pul = 1 + 0.04*math.sin(t*6 + k*3)
        cv.save(); cv.translate(xx, 1000); cv.scale(b*pul, b*pul)
        rr(cv, -190, -170, 380, 340, 60, P(col))
        if k == 0:
            cv.drawCircle(0, -45, 80, P(BG)); cv.drawCircle(0, -45, 64, P(WHT))
            cv.drawLine(0, -45, 0, -95, P(BG, 1, 12)); cv.drawLine(0, -45, 36 * math.cos(t*2), -45 + 36*math.sin(t*2), P(RED, 1, 10))
        else:
            rr(cv, -52, -135, 104, 175, 22, P(BG)); rr(cv, -40, -118, 80, 128, 10, P(WHT)); cv.drawCircle(0, 22, 9, P(WHT))
        text(cv, lab, 0, 128, 84, BG); cv.restore()
    c = seg(t, 1.0, 1.4)
    text(cv, 'NASIL İCAT EDİLDİ İÇİN', 470, 1360, 70, WHT, alpha=c)
    text(cv, 'TAKİP ET', 470, 1450, 84, YEL, alpha=c)

def end_card(cv, T):
    t = T - CARD
    cv.clear(skia.ColorSetARGB(255, *[int(v) for v in DEEP[:3]]))
    s = 1 + 0.03*t
    cv.save(); cv.translate(540, 900); cv.scale(s, s)
    rr(cv, -150, -470, 300, 300, 70, P(ICE)); snowflake(cv, 0, -320, 95, BG, 1, 22)
    text(cv, 'NASIL', 0, 0, 150, WHT); text(cv, 'İCAT EDİLDİ', 0, 170, 150, YEL)
    rr(cv, -160, 230, 320, 90, 45, P(RED)); text(cv, 'BÖLÜM 1', 0, 300, 66, WHT)
    text(cv, '@kodlumasal1', 0, 470, 76, ICE)
    cv.restore()

def render_frame(cv, T):
    if T >= CARD: end_card(cv, T); return
    if T >= END_CUT: end_screen(cv, T); return
    cv.clear(skia.ColorSetARGB(255, *[int(v) for v in BG[:3]]))
    i = max(j for j in range(16) if T >= starts[j])
    def draw_scene(j, alpha):
        d = ends[j] - starts[j]; tl = T - starts[j]
        # camera: slow zoom about scene center, gentle drift
        z = 1.0 + 0.07*(tl/d); dx = 14*math.sin(tl*0.5 + j)
        if alpha < 1: cv.saveLayerAlpha(None, int(255*alpha))
        else: cv.save()
        cv.translate(540, 250); cv.scale(0.82, 0.82); cv.translate(-540, -200)
        cv.translate(540+dx, 820); cv.scale(z, z); cv.translate(-540, -820)
        r = SCENES[j](cv, tl, d)
        cv.restore(); return r, d, tl
    TR = 0.38
    r, d, tl = draw_scene(i, 1.0)
    vals = hud_vals(i, tl, d, r)
    if i + 1 < 16 and T > ends[i] - TR:  # crossfade into next (no hard cut)
        a = ease((T - (ends[i]-TR))/TR)
        cv.save(); cv.translate(0, 0)
        # next scene drawn at its t=0
        j = i+1; d2 = ends[j]-starts[j]
        cv.saveLayerAlpha(None, int(255*a)); cv.clear(skia.ColorSetARGB(255, *[int(v) for v in BG[:3]]))
        cv.translate(540, 250); cv.scale(0.82, 0.82); cv.translate(-540, -200)
        SCENES[j](cv, 0.0, d2); cv.restore(); cv.restore()
    for jb in (3, 4, 6, 9):  # place/time jump: 6-frame white flash
        fl = 1 - abs(T - starts[jb]) / 0.1
        if fl > 0: rr(cv, -10, -10, W+20, H+20, 0, P(WHT, fl*0.9))
    draw_hud(cv, T, vals)
    draw_subs(cv, T)

if __name__ == '__main__':
    a, b = int(sys.argv[1]), int(sys.argv[2]); out = sys.argv[3]
    surf = skia.Surface(W, H); cv = surf.getCanvas()
    ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                           '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', out], stdin=subprocess.PIPE)
    for f in range(a, b):
        render_frame(cv, f/FPS)
        arr = surf.makeImageSnapshot().toarray(colorType=skia.kRGBA_8888_ColorType)
        ff.stdin.write(arr.tobytes())
    ff.stdin.close(); ff.wait()
