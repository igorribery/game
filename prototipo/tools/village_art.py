# Gera a arte da vila: predios em 3 fases, enfeites, chao e herois provisorios.
# uso: python tools/village_art.py   (rodar dentro de prototipo/)
import json, os
import numpy as np
from PIL import Image, ImageDraw
import scene_art as base
from scene_art import (INK, B4, WOOD, STONE, IRON, FLAME, hexc, ramp, shape, grid, noise, cyl, ball, torch, barrel, crate, rock, banner, crystal)

OUT = '../public/assets/novo/vila/'
NEW = 'img/novos/'   # exemplos que ainda nao entram no jogo
rng = base.rng
THATCH = ramp('#4a2f1c', '#7a5226', '#a97a35', '#d3a64c', '#f0cf7c')
PLASTER = ramp('#7d6350', '#b59a78', '#d9c49c', '#f0e2be')
WARM = ramp('#3a3236', '#5c5150', '#82756c', '#aa9c8a', '#cfc3aa')
MARBLE = ramp('#5a5a72', '#8d8fa6', '#bfc3d0', '#e6e8ea', '#ffffff')
GOLD = ramp('#6b3f14', '#b8741e', '#eba92f', '#ffd966', '#fff6c4')
LEAF = ramp('#12321f', '#1f5230', '#35783a', '#5aa045', '#96c95a')
PINE = ramp('#0e2a26', '#174237', '#256049', '#3c8259', '#6cae6c')
GLASS = ramp('#d8731e', '#ffb03a', '#ffe07a', '#fff8d0')
DARK = ramp('#120d18', '#2b1a1c', '#40262a')
RED = ramp('#4a1414', '#7d2220', '#b03a2a', '#d8623a', '#f29a5c')
BLUE = ramp('#14264a', '#1f427a', '#2f69ad', '#4f97d6', '#93cbf0')
SLATE = ramp('#1c2130', '#2f3a50', '#48586f', '#6a7d92', '#9db0bd')
PURPLE = ramp('#2a1442', '#4a2470', '#7440a0', '#a066cc', '#d0a2ee')
TEAL = ramp('#0c3338', '#14575a', '#228280', '#45b3a2', '#94e0c4')
GREEN = ramp('#0c4a2a', '#1f9a4c', '#6fe07a', '#e0ffc0')
WATER = ramp('#173f66', '#22639a', '#3a93c8', '#7cc9e8', '#e0f8ff')


class Art:
    """Uma figura solta. `cx` e `foot` marcam o ponto que encosta no chao."""
    def __init__(s, w, h, foot=None):
        s.w, s.h, s.cx, s.foot = w, h, w // 2, foot or h - 8
        s.a, s.lights, s.smoke = np.zeros((h, w, 4), np.uint8), [], []

    def put(s, mask, val, rp, x, y, ink=True):
        x, y = int(x), int(y)
        if ink:
            e = np.pad(mask, 1); r = e.copy()
            r[1:] |= e[:-1]; r[:-1] |= e[1:]; r[:, 1:] |= e[:, :-1]; r[:, :-1] |= e[:, 1:]
            yy, xx = np.nonzero(r & ~e); yy, xx = yy + y - 1, xx + x - 1
            k = (yy >= 0) & (yy < s.h) & (xx >= 0) & (xx < s.w); s.a[yy[k], xx[k]] = (*INK, 255)
        ys, xs = np.nonzero(mask); v = np.broadcast_to(val, mask.shape)[ys, xs]; Y, X = ys + y, xs + x
        ok = (Y >= 0) & (Y < s.h) & (X >= 0) & (X < s.w); n = len(rp)
        i = np.clip(np.floor(v * n + B4[Y % 4, X % 4] * .7), 0, n - 1).astype(int)
        s.a[Y[ok], X[ok]] = np.c_[np.array(rp)[i], np.full(len(i), 255)][ok]

    def light(s, x, y, r, c, fire=0): s.lights.append((int(x), int(y), int(r), c, fire))


full = lambda w, h: np.ones((int(h), int(w)), bool)
def rect(L, x, y, w, h, val, rp, ink=True): L.put(full(w, h), val, rp, x, y, ink)
def poly(w, h, pts): return shape(int(w), int(h), lambda d: d.polygon(pts, 1))
def bar(L, x, y, w, h, rp=WOOD, v=None): rect(L, x, y, w, h, (cyl(w, h) if h > w else grid(w, h)[1][::-1] * .7 + .25) if v is None else v, rp)


# ---------- materiais ----------
def shingles(w, h, tw, th):
    v = np.zeros((h, w))
    for j in range(h // th + 1):
        off = (j % 2) * tw // 2
        for i in range(-1, w // tw + 1):
            x0, y0 = i * tw + off, j * th; t = .42 + rng.random() * .3
            for yy in range(y0, min(h, y0 + th)):
                q = (yy - y0) / th; cut = 1 if q > .7 else 0
                a, b = max(0, x0 + cut), min(w, x0 + tw - 1 - cut)
                if b > a: v[yy, a:b] = 0 if yy == y0 + th - 1 else t + q * .22 - (.2 if q < .2 else 0)
    return v
def straw(w, h):
    s = np.array(Image.fromarray((rng.random((max(2, h // 14), w)) * 255).astype(np.uint8)).resize((w, h), Image.BILINEAR)) / 255
    y = np.arange(h)[:, None]; edge = (y + (np.sin(np.arange(w) * .7) * 1.5).astype(int)) % 17
    return .3 + s * .5 + np.where(edge < 2, -.28, np.where(edge < 5, .12, 0))
def bricks(w, h, bw=16, bh=8):
    v = np.zeros((h, w))
    for j in range(h // bh + 1):
        for i in range(-1, w // bw + 1):
            x0 = i * bw + (j % 2) * bw // 2; a, b = max(0, x0), min(w, x0 + bw - 1)
            if b > a: t = .4 + rng.random() * .35; v[j * bh:(j + 1) * bh - 1, a:b] = t; v[j * bh:j * bh + 1, a:b] = t + .2
    return v
def boards(w, h, t=9):
    v = np.repeat(.42 + rng.random(w // t + 1) * .28, t)[:w][None].repeat(h, 0); v[:, ::t] = .08
    return v + (noise(w, h, 3) - .5) * .22

ROOF = {1: lambda w, h: straw(w, h), 2: lambda w, h: shingles(w, h, 11, 8), 3: lambda w, h: shingles(w, h, 11, 8)}

def wall(L, x, y, w, h, lv):
    under = np.clip(.62 + np.arange(h)[:, None] / 26, 0, 1)
    if lv == 1:
        rect(L, x, y, w, h, boards(w, h) * under, WOOD)
        for px in (x, x + w - 7): bar(L, px, y, 7, h)
    elif lv == 2:
        rect(L, x, y, w, h, (.62 + (noise(w, h, 9) - .5) * .35) * under, PLASTER)
        for px in np.linspace(x, x + w - 7, max(3, w // 52 + 1)).astype(int): bar(L, px, y, 7, h)
        bar(L, x, y + h // 2 - 2, w, 6)
    else:
        rect(L, x, y, w, h, bricks(w, h) * under, WARM)
        for px in (x - 2, x + w - 10):
            v = bricks(12, h, 12, 10); rect(L, px, y, 12, h, v * under + .12, MARBLE)
    rect(L, x - 2, y + h - 9, w + 4, 9, bricks(w + 4, 9, 13, 9), STONE)

def slope(L, x, y, w, h, inset, rp, lv):
    """Agua do telhado virada para quem olha."""
    m = poly(w, h, [(inset, 0), (w - 1 - inset, 0), (w - 1, h - 1), (0, h - 1)])
    L.put(m, ROOF[lv](w, h) + .12 - grid(w, h)[1] * .16 - np.abs(grid(w, h)[0] - .4) * .14, THATCH if lv == 1 else rp, x, y)
    bar(L, x + inset - 3, y - 4, w - 2 * inset + 6, 7, WOOD if lv < 3 else GOLD)
    bar(L, x - 1, y + h - 2, w + 2, 5, WOOD if lv < 3 else GOLD)

def gable(L, cx, y, w, h, rp, lv, face=None):
    """Empena: a parte triangular da frente, com telhado nas bordas."""
    x = cx - w // 2; m = poly(w, h, [(w / 2, 0), (w - 1, h - 1), (0, h - 1)])
    v, r = {1: (boards(w, h), WOOD), 2: (.62 + (noise(w, h, 8) - .5) * .3, PLASTER), 3: (bricks(w, h), WARM)}[lv]
    L.put(m, v * .92, face or r, x, y)
    t = 11; o = 9; W, HH = w + 2 * o, h + o
    m = shape(W, HH + t, lambda d: (d.polygon([(W / 2, 0), (W - 1, HH), (W - 1, HH + t - 1), (W / 2, t), (0, HH + t - 1), (0, HH)], 1)))
    X, _ = grid(W, HH + t); v = np.where(X < .5, .72, .45) + (noise(W, HH + t, 4) - .5) * .35
    L.put(m, v, THATCH if lv == 1 else rp, x - o, y - o)
    if lv == 3: L.put(shape(11, 14, lambda d: d.ellipse((0, 0, 10, 13), 1)), ball(11, 14) + .15, GOLD, cx - 5, y - o - 9)

def door(L, cx, y, w, h, lv, inner=None):
    """`y` e a linha do chao."""
    f = 5; m = shape(w + 2 * f, h + f, lambda d: d.rounded_rectangle((0, 0, w + 2 * f - 1, h + 40), w // 2 if lv > 1 else 4, 1))
    L.put(m, .5 + (noise(w + 2 * f, h + f, 5) - .5) * .5 + .15, WOOD if lv == 1 else WARM if lv == 2 else MARBLE, cx - w // 2 - f, y - h - f)
    m = shape(w, h, lambda d: d.rounded_rectangle((0, 0, w - 1, h + 40), w // 2 if lv > 1 else 2, 1))
    if inner: return L.put(m, grid(w, h)[1], inner, cx - w // 2, y - h)
    L.put(m, boards(w, h, 7) - .08, WOOD, cx - w // 2, y - h)
    for q in (.3, .72): rect(L, cx - w // 2 + 2, y - h + int(h * q), w - 4, 3, .6, IRON if lv < 3 else GOLD, False)
    rect(L, cx + w // 2 - 8, y - h // 2, 3, 4, .9, GOLD, False)

def window(L, x, y, w=20, h=24, lv=1, glow='#ffb84a', glass=GLASS):
    rp = WOOD if lv < 3 else MARBLE
    rect(L, x - 3, y - 3, w + 6, h + 6, .6, rp); rect(L, x, y, w, h, .95 - grid(w, h)[1] * .6 + (grid(w, h)[0] - .5) * .2, glass)
    rect(L, x + w // 2 - 1, y, 2, h, .2, rp, False); rect(L, x, y + h // 2 - 1, w, 2, .2, rp, False)
    bar(L, x - 5, y + h + 2, w + 10, 4, rp); L.light(x + w // 2, y + h // 2, 26, glow)

def flowerbox(L, x, y, w=30):
    for i in range(0, w, 4): rect(L, x + i, y - 3 - int(rng.integers(0, 3)), 4, 5, .5 + rng.random() * .4, [LEAF, RED, GOLD, LEAF][int(rng.integers(0, 4))], False)
    bar(L, x - 1, y, w + 2, 6)

def sign(L, x, y, draw):
    """Placa pendurada, com um simbolo."""
    bar(L, x, y, 32, 4); rect(L, x + 6, y + 4, 1, 5, .5, IRON, False); rect(L, x + 25, y + 4, 1, 5, .5, IRON, False)
    m = shape(28, 24, lambda d: d.rounded_rectangle((0, 0, 27, 23), 4, 1)); L.put(m, .62 + (noise(28, 24, 5) - .5) * .3, WOOD, x + 2, y + 9); draw(x + 2, y + 9)

def chimney(L, x, y, w, h, lv):
    rect(L, x, y, w, h, bricks(w, h, 11, 7) * (1.1 - grid(w, h)[0] * .4), STONE if lv < 3 else WARM); bar(L, x - 3, y - 5, w + 6, 8, STONE); L.smoke.append((x + w // 2, y - 8))

def steps(L, cx, y, w, n, rp=WARM):
    for i in range(n):
        ww = w - (n - 1 - i) * 14; rect(L, cx - ww // 2, y - (n - i) * 7, ww, 8, np.array([[.95]] * 2 + [[.55]] * 6), rp)

def hall(L, w, wh, rh, rp, lv, inset=16, over=12):
    """Corpo simples: parede e telhado. Devolve (x, topo da parede)."""
    x, y = L.cx - w // 2, L.foot - wh; wall(L, x, y, w, wh, lv); slope(L, x - over, y - rh + 6, w + 2 * over, rh, inset, rp, lv); return x, y


# ---------- predios ----------
def temple(lv):
    L = Art(360, 400); cx, f = L.cx, L.foot; w = [0, 196, 240, 284][lv]; ch = [0, 78, 92, 104][lv]; sn = lv + 1; b = f - sn * 7
    stone = [0, WARM, MARBLE, MARBLE][lv]
    if lv == 3:
        for s in (-1, 1):
            tx = cx + s * (w // 2 - 18); rect(L, tx - 21, b - 206, 42, 200, bricks(42, 200) * (1.1 - grid(42, 200)[0] * .35), MARBLE)
            L.put(poly(58, 66, [(29, 0), (57, 65), (0, 65)]), shingles(58, 66, 10, 8) + .1 - grid(58, 66)[0] * .2, BLUE, tx - 29, b - 270)
            bar(L, tx - 30, b - 206, 60, 6, GOLD); L.put(shape(9, 9, lambda d: d.ellipse((0, 0, 8, 8), 1)), ball(9, 9) + .2, GOLD, tx - 4, b - 278)
            window(L, tx - 8, b - 188, 16, 30, 3, '#8fe9ff', WATER[1:])
    rect(L, cx - w // 2 + 8, b - ch, w - 16, ch, bricks(w - 16, ch) * .62, stone)
    slope(L, cx - w // 2 - 14, b - ch - 58 - lv * 8, w + 28, 50 + lv * 8, 34, BLUE, lv)
    door(L, cx, b, 46 + lv * 4, 60 + lv * 5, max(2, lv), ramp('#7a3a12', '#d8862a', '#ffd772', '#fff8d8')); L.light(cx, b - 30, 60, '#ffd27a')
    n = [0, 4, 6, 6][lv]
    for i in range(n):
        q = i / (n - 1); px = int(cx - w // 2 + 14 + q * (w - 28)); cw = 15 + lv
        if abs(px - cx) < 36: continue
        v = cyl(cw, ch - 8).copy(); v[:, ::5] -= .16
        L.put(full(cw, ch - 8), v + .1, WOOD if lv == 1 else stone, px - cw // 2, b - ch + 4)
        for yy in (b - ch, b - 8): bar(L, px - cw // 2 - 4, yy, cw + 8, 8, stone if lv < 3 else GOLD)
    pw, ph = w - 6, 46 + lv * 8
    bar(L, cx - pw // 2 - 6, b - ch - 6, pw + 12, 10, stone)
    gable(L, cx, b - ch - 6 - ph, pw - 20, ph, BLUE, lv, stone if lv > 1 else None)
    r = 11 + lv * 2; sy = b - ch - 6 - int(ph * .4)
    L.put(shape(2 * r + 1, 2 * r + 1, lambda d: d.ellipse((0, 0, 2 * r, 2 * r), 1)), ball(2 * r + 1, 2 * r + 1) + .2, GOLD, cx - r, sy - r)
    L.put(poly(2 * r - 7, 2 * r - 7, [(r - 4, 0), (2 * r - 8, r - 4), (r - 4, 2 * r - 8), (0, r - 4)]), .9 - grid(2 * r - 7, 2 * r - 7)[0] * .5, WATER, cx - r + 4, sy - r + 4); L.light(cx, sy, 34, '#8fe9ff')
    steps(L, cx, f, w + 24, sn, stone)
    if lv > 1:
        for s in (-1, 1): banner(L, cx + s * (w // 2 - 34) - 11, b - ch + 16, 22, 50, BLUE, 0)
    for s in (-1, 1): brazier(L, cx + s * (w // 2 + 20), f)
    return L

def brazier(L, x, y):
    L.put(poly(15, 24, [(4, 0), (10, 0), (14, 23), (0, 23)]), cyl(15, 24), STONE, x - 7, y - 24)
    L.put(shape(25, 11, lambda d: d.pieslice((0, -11, 24, 10), 0, 180, 1)), cyl(25, 11), IRON, x - 12, y - 33); L.light(x, y - 37, 48, '#ff9a3c', 1)

def anvil(L, x, y):
    barrel(L, x + 5, y, .8); m = poly(38, 19, [(0, 2), (9, 0), (37, 0), (37, 7), (26, 9), (26, 14), (31, 18), (8, 18), (13, 14), (13, 9)])
    L.put(m, .9 - grid(38, 19)[1] * .7, IRON, x - 4, y - 41)

def forge(lv):
    L = Art(330, 310); cx, f = L.cx, L.foot; w = [0, 176, 208, 236][lv]; wh = [0, 70, 80, 90][lv]; rh = [0, 62, 70, 76][lv]
    for i in range(1 if lv < 3 else 2): chimney(L, cx + w // 2 - 50 - i * (w - 82), f - wh - rh - 30 - lv * 6, 30, rh + 34 + lv * 6, lv)
    x, y = hall(L, w, wh, rh, RED, lv)
    ow, oh = 70 + lv * 6, 52 + lv * 5; ox = x + 16 + ow // 2; door(L, ox, f, ow, oh, max(lv, 2), ramp('#2a0f10', '#5c1a12', '#a8330f', '#e8661a'))
    m = shape(40, 34, lambda d: d.pieslice((0, 0, 39, 67), 180, 360, 1)); L.put(m, bricks(40, 34, 9, 6), STONE, ox - 20, f - 34)
    m = shape(24, 21, lambda d: d.pieslice((0, 0, 23, 41), 180, 360, 1)); L.put(m, 1.1 - grid(24, 21)[1] * .2 + (noise(24, 21, 4) - .5) * .7, FLAME, ox - 12, f - 21); L.light(ox, f - 14, 76, '#ff7a1f')
    door(L, x + w - 34, f, 28, 46, lv)
    def mark(a, b): L.put(poly(18, 7, [(0, 0), (17, 0), (17, 3), (11, 6), (4, 6)]), .9, IRON, a + 5, b + 6, False); rect(L, a + 10, b + 12, 6, 6, .7, IRON, False)
    sign(L, x + w - 50, y + 4, mark)
    anvil(L, ox + ow // 2 + 2, f + 4)
    if lv > 1:
        gable(L, ox, y - 40, ow + 14, 40, RED, lv); 
        L.put(shape(17, 17, lambda d: d.ellipse((0, 0, 16, 16), 1)), ball(17, 17), FLAME, ox - 8, y - 22)
    if lv == 3:
        for q in (0, 1): banner(L, x - 1 + q * (w - 20), y + 12, 21, 46, RED, 0)
    return L

def dummy(L, x, y):
    bar(L, x - 2, y - 42, 5, 42); L.put(shape(24, 28, lambda d: d.rounded_rectangle((0, 0, 23, 27), 8, 1)), straw(24, 28) * cyl(24, 28) * 1.5, THATCH, x - 12, y - 42)
    bar(L, x - 21, y - 38, 42, 5); L.put(shape(17, 17, lambda d: d.ellipse((0, 0, 16, 16), 1)), ball(17, 17), THATCH, x - 8, y - 60); rect(L, x - 12, y - 28, 24, 4, .5, RED, False)
def target(L, x, y):
    for s in (-1, 1): L.put(shape(14, 44, lambda d: d.line((0, 43, 13, 0) if s < 0 else (13, 43, 0, 0), 1, 4)), .5, WOOD, x + (s < 0 and -16 or 3), y - 44)
    for r, rp, v in ((19, PLASTER, .9), (14, RED, .6), (9, PLASTER, .9), (4, RED, .7)): L.put(shape(2 * r + 1, 2 * r + 1, lambda d: d.ellipse((0, 0, 2 * r, 2 * r), 1)), v - grid(2 * r + 1, 2 * r + 1)[0] * .2, rp, x - r, y - 42 - r, r == 19)
def rack(L, x, y):
    for i, h in enumerate((44, 50, 42)): rect(L, x + 7 + i * 12, y - h, 4, h - 6, .75, IRON if i != 1 else WOOD); rect(L, x + 3 + i * 12, y - 18, 12, 3, .7, GOLD, False)
    for px in (x, x + 42): bar(L, px, y - 34, 5, 34)
    bar(L, x - 2, y - 30, 51, 5); bar(L, x - 2, y - 10, 51, 5)

def training(lv):
    L = Art(380, 290); cx, f = L.cx, L.foot; w = [0, 190, 222, 256][lv]; wh = [0, 68, 82, 94][lv]; rh = [0, 58, 66, 72][lv]
    if lv == 3:
        for s in (-1, 1):
            tx = cx + s * (w // 2 - 4); rect(L, tx - 20, f - 166, 40, 166, bricks(40, 166) * (1.1 - grid(40, 166)[0] * .3), WARM)
            for i in range(3): rect(L, tx - 22 + i * 16, f - 178, 12, 13, .7, WARM)
            bar(L, tx - 23, f - 166, 46, 6, WARM)
    x, y = hall(L, w - (40 if lv == 3 else 0), wh, rh, TEAL, lv)
    gable(L, cx, y - 30 - lv * 6, 88 + lv * 8, 40 + lv * 6, TEAL, lv); door(L, cx, f, 42 + lv * 3, 54 + lv * 4, lv)
    def swords(X, Y, s):
        for a in (0, 1):
            m = shape(s, s, lambda d: d.line((2, 2, s - 3, s - 3) if a else (s - 3, 2, 2, s - 3), 1, 4)); L.put(m, .85, IRON, X, Y)
            m = shape(s, s, lambda d: d.line((s * .56, s * .9, s * .9, s * .56) if a else (s * .1, s * .56, s * .44, s * .9), 1, 3)); L.put(m, .7, GOLD, X, Y, False)
    swords(cx - 15, y - 14 - lv * 3, 30)
    for s in (-1, 1): window(L, cx + s * (w // 4 + 13) - 10, y + 20, 20, 22, lv)
    if lv == 3:
        for s in (-1, 1): banner(L, cx + s * (w // 2 - 4) - 11, f - 146, 22, 62, TEAL, 0)
    dummy(L, cx - w // 2 - 24, f + 4); target(L, cx + w // 2 + 32, f + 4); rack(L, cx + w // 2 - 52, f + 6)
    return L

def bottle(L, x, y, s, rp):
    L.put(shape(s, s, lambda d: d.ellipse((0, 0, s - 1, s - 1), 1)), ball(s, s) + .15, rp, x, y - s); rect(L, x + s // 2 - 2, y - s - 5, 5, 6, .8, PLASTER)
def alchemy(lv):
    L = Art(300, 350); cx, f = L.cx, L.foot; w = [0, 136, 156, 172][lv]; wh = [0, 72, 88, 100][lv]; r = 88 + lv * 10
    if lv > 1:   # torre ao lado
        tx, tw, th = cx + w // 2 - 6, 56, 128 + lv * 18
        rect(L, tx - tw // 2, f - th, tw, th, bricks(tw, th) * cyl(tw, th) * 1.45, STONE if lv == 2 else WARM); window(L, tx - 8, f - th + 20, 16, 24, lv, '#7dffb0', GREEN[1:])
        L.put(poly(80, 84, [(46, 0), (79, 83), (0, 83)]), shingles(80, 84, 11, 8) * (1.25 - grid(80, 84)[0] * .5), PURPLE, tx - 40, f - th - 78); bar(L, tx - 41, f - th + 2, 82, 6, WOOD if lv < 3 else GOLD)
        if lv == 3: crystal(L, tx - 5, f - th - 70, 15, 30, PURPLE, '#d0a2ee')
    chimney(L, cx - w // 2 + 12, f - wh - r + 10, 20, r, lv); wall(L, cx - w // 2, f - wh, w, wh, lv)
    # telhado pontudo e torto, de bruxa
    W = w + 34; m = poly(W, r, [(W * .56, 0), (W * .66, r * .38), (W * .84, r * .7), (W - 1, r - 1), (0, r - 1), (W * .16, r * .7), (W * .38, r * .36)])
    X, Y = grid(W, r); L.put(m, (straw(W, r) if lv == 1 else shingles(W, r, 11, 8)) + .12 - np.abs(X - .4) * .35, THATCH if lv == 1 else PURPLE, cx - W // 2, f - wh - r + 6); bar(L, cx - W // 2 - 1, f - wh + 4, W + 2, 6, WOOD if lv < 3 else GOLD)
    ry = f - wh - int(r * .3); q = 11 + lv; L.put(shape(2 * q + 7, 2 * q + 7, lambda d: d.ellipse((0, 0, 2 * q + 6, 2 * q + 6), 1)), .6, WOOD, cx - q - 3, ry - q - 3); L.put(shape(2 * q + 1, 2 * q + 1, lambda d: d.ellipse((0, 0, 2 * q, 2 * q), 1)), ball(2 * q + 1, 2 * q + 1) + .25, GREEN, cx - q, ry - q); L.light(cx, ry, 44, '#7dffb0')
    door(L, cx - 16, f, 32, 50, max(2, lv)); window(L, cx + 24, f - wh + 22, 24, 24, lv, '#7dffb0', GREEN[1:]); flowerbox(L, cx + 21, f - wh + 54)
    sign(L, cx - w // 2 - 28, f - wh + 12, lambda a, b: bottle(L, a + 7, b + 20, 13, GREEN))
    kx = cx - w // 2 - 6; L.put(shape(38, 30, lambda d: d.rounded_rectangle((0, 0, 37, 29), 13, 1)), ball(38, 30), IRON, kx - 19, f - 32); L.put(shape(34, 9, lambda d: d.ellipse((0, 0, 33, 8), 1)), .5 + (noise(34, 9, 4) - .5), GREEN, kx - 17, f - 35); L.light(kx, f - 32, 44, '#5dff9a')
    for i, rp in enumerate((RED, WATER, PURPLE)[:lv]): bottle(L, cx + 14 + i * 17, f + 3, 13, rp)
    return L

def depot(lv):
    L = Art(360, 280); cx, f = L.cx, L.foot; w = [0, 204, 232, 258][lv]; wh = [0, 72, 84, 94][lv]; rh = [0, 60, 68, 74][lv]
    x, y = hall(L, w, wh, rh, SLATE, lv); gable(L, cx, y - 34 - lv * 5, 108 + lv * 8, 48 + lv * 5, SLATE, lv)
    dw, dh = 72 + lv * 5, 56 + lv * 5; door(L, cx, f, dw, dh, lv); rect(L, cx - 1, f - dh, 2, dh, .0, DARK, False)
    for s in (-1, 1): L.put(shape(28, dh - 8, lambda d: (d.line((0, 0, 27, dh - 9), 1, 4), d.line((27, 0, 0, dh - 9), 1, 4))), .78, WOOD, cx + s * 17 - 14, f - dh + 6, False)
    bw = 26; by = y - 6; L.put(shape(bw, 20, lambda d: d.rounded_rectangle((0, 0, bw - 1, 24), 7, 1)), boards(bw, 20, 6), WOOD, cx - bw // 2, by - 13); rect(L, cx - bw // 2, by - 5, bw, 3, .7, GOLD, False); rect(L, cx - 3, by - 7, 6, 7, .85, GOLD)
    for s in (-1, 1): window(L, cx + s * (w // 2 - 28) - 9, y + 18, 18, 20, lv)
    crate(L, cx + w // 2 - 4, f + 4, 32); crate(L, cx + w // 2 + 2, f - 28, 24); barrel(L, cx - w // 2 - 20, f + 4); barrel(L, cx - w // 2 + 5, f + 6, .85)
    if lv > 1: crate(L, cx - w // 2 - 46, f + 2, 28)
    if lv == 3:
        for s in (-1, 1): banner(L, cx + s * 66 - 10, y + 10, 20, 44, SLATE, 0)
    return L

def tower(L, x, f, w, h, lv):
    if lv == 1:
        rect(L, x, f - h, w, h, boards(w, h, 10) * (1.15 - grid(w, h)[0] * .4), WOOD)
        for q in (.3, .75): bar(L, x - 3, f - int(h * q), w + 6, 7)
        for i in range(w // 10): L.put(poly(10, 16, [(5, 0), (9, 8), (9, 15), (0, 15), (0, 8)]), cyl(10, 16), WOOD, x + i * 10, f - h - 14)
        return
    rect(L, x, f - h, w, h, bricks(w, h) * (1.15 - grid(w, h)[0] * .4), STONE if lv == 2 else WARM); rect(L, x - 5, f - h - 4, w + 10, 12, bricks(w + 10, 12, 14, 6) + .1, STONE if lv == 2 else MARBLE)
    if lv == 2:
        for i in range(4): rect(L, x - 5 + i * (w + 10) // 4 + 2, f - h - 17, 12, 14, .6, STONE)
    else:
        W = w + 24; L.put(poly(W, 66, [(W / 2, 0), (W - 1, 65), (0, 65)]), shingles(W, 66, 11, 8) * (1.3 - grid(W, 66)[0] * .55), RED, x - 12, f - h - 68); bar(L, x - 13, f - h - 5, W + 2, 6, GOLD)
    rect(L, x + w // 2 - 4, f - h + 26, 8, 22, .2, DARK)

def gate(lv):
    L = Art(320, 310); cx, f = L.cx, L.foot; gap = 84; tw = 52 + lv * 4; h = [0, 128, 160, 184][lv]
    rp = [0, WOOD, STONE, WARM][lv]; wh = h - 26; W = gap + 30
    rect(L, cx - W // 2, f - wh, W, wh, (boards(W, wh) if lv == 1 else bricks(W, wh)) * .9, rp)
    m = shape(gap, 96, lambda d: d.rounded_rectangle((0, 0, gap - 1, 130), 40 if lv > 1 else 6, 1)); L.put(m, 1 - np.abs(grid(gap, 96)[1] - .55) * .9, ramp('#1b3a3a', '#2f6a4e', '#7fb45a', '#e8e6a0'), cx - gap // 2, f - 96); L.light(cx, f - 40, 60, '#e8f0a0')
    for i in range(5): rect(L, cx - gap // 2 + 9 + i * 16, f - 92, 3, 22, .7, IRON, i not in (0, 4))
    for s in (0, 1): tower(L, cx - gap // 2 - tw + 2 if not s else cx + gap // 2 - 2, f, tw, h, lv)
    for s in (-1, 1): torch(L, cx + s * (gap // 2 + tw // 2), f - 62)
    rect(L, cx - 46, f - wh + 6 + lv * 3, 92, 20, .6 + (noise(92, 20, 6) - .5) * .3, WOOD)
    if lv > 1:
        for s in (-1, 1): banner(L, cx + s * (gap // 2 + tw // 2) - 10, f - 118, 21, 44, BLUE, 0)
    return L


# ---------- enfeites ----------
def tree(kind):
    L = Art(120, 150); cx, f = L.cx, L.foot; bar(L, cx - 6, f - 34, 13, 34); L.put(poly(29, 9, [(8, 0), (20, 0), (28, 8), (0, 8)]), .4, WOOD, cx - 14, f - 8, False)
    if kind == 'pine':
        for i, (w, y) in enumerate(((88, 74), (72, 100), (52, 124))):
            h = 50; X, Y = grid(w, h); pts = [(w / 2, 0)] + [p for k in range(1, 5) for p in ((w / 2 + w / 2 * k / 4.3, h * k / 4), (w / 2 + w / 2 * k / 4.3 - 7, h * k / 4))][:-1]
            pts += [(w - a, b) for a, b in pts[1:][::-1]]; L.put(poly(w, h, pts), .85 - Y * .45 - X * .3 + (noise(w, h, 4) - .5) * .5, PINE, cx - w // 2, f - y)
        return L
    blobs = [(-26, 62, 27), (26, 60, 27), (0, 54, 30), (-14, 88, 27), (16, 86, 27), (0, 104, 23)]
    m = np.zeros((L.h, L.w), bool); v = np.zeros((L.h, L.w)); yy, xx = np.mgrid[:L.h, :L.w]
    for bx, by, r in blobs: d = np.hypot(xx - cx - bx, yy - f + by); n = d < r + (np.sin(np.arctan2(yy - f + by, xx - cx - bx) * 9) * 1.5); m |= n; q = 1.05 - np.hypot(xx - cx - bx + r * .35, yy - f + by + r * .45) / r / 1.5; v[n] = q[n]
    L.put(m, np.clip(v + (noise(L.w, L.h, 4) - .5) * .55, 0, 1), LEAF, 0, 0); return L
def bush():
    L = Art(60, 44); m = shape(52, 30, lambda d: (d.ellipse((0, 8, 26, 34), 1), d.ellipse((12, 0, 40, 32), 1), d.ellipse((26, 8, 51, 34), 1))); L.put(m, np.clip(1 - grid(52, 30)[1] * .8 + (noise(52, 30, 4) - .5) * .6, 0, 1), LEAF, 4, L.foot - 30)
    for _ in range(7): rect(L, 10 + int(rng.integers(0, 40)), L.foot - 24 + int(rng.integers(0, 16)), 3, 3, .8, RED, False)
    return L
def lamp():
    L = Art(40, 100); cx, f = L.cx, L.foot; rect(L, cx - 2, f - 66, 5, 66, cyl(5, 66), IRON); bar(L, cx - 7, f - 5, 15, 5, STONE)
    L.put(poly(17, 20, [(3, 0), (13, 0), (16, 19), (0, 19)][::1]), 1 - grid(17, 20)[1] * .4, GLASS, cx - 8, f - 84); L.put(poly(23, 9, [(11, 0), (22, 8), (0, 8)]), .5, IRON, cx - 11, f - 92); bar(L, cx - 9, f - 66, 19, 4, IRON); L.light(cx, f - 74, 58, '#ffc05a'); return L
def fountain():
    L = Art(170, 140); cx, f = L.cx, L.foot
    L.put(shape(150, 62, lambda d: d.rounded_rectangle((0, 0, 149, 61), 30, 1)), bricks(150, 62, 15, 10) * 1.05, WARM, cx - 75, f - 62)
    L.put(shape(134, 40, lambda d: d.ellipse((0, 0, 133, 39), 1)), .4 + (noise(134, 40, 6) - .5) * .8, WATER, cx - 67, f - 58)
    bar(L, cx - 9, f - 86, 19, 52, MARBLE); L.put(shape(70, 20, lambda d: d.pieslice((0, -20, 69, 19), 0, 180, 1)), cyl(70, 20), MARBLE, cx - 35, f - 88); L.put(shape(64, 9, lambda d: d.ellipse((0, 0, 63, 8), 1)), .7, WATER, cx - 32, f - 92)
    crystal(L, cx - 9, f - 86, 19, 40, WATER, '#8fe9ff')
    for s in (-1, 1): L.put(shape(14, 44, lambda d: d.arc((-14, 0, 13, 84) if s > 0 else (0, 0, 27, 84), 270 if s > 0 else 180, 360 if s > 0 else 270, 1, 3)), .85, WATER, cx + (28 if s > 0 else -42), f - 86, False)
    return L
def stump():
    L = Art(120, 70); f = L.foot
    for i in range(5): x, y = 8 + (i % 3) * 30 + (i > 2) * 15, f - 24 * (i > 2); L.put(shape(28, 28, lambda d: d.ellipse((0, 0, 27, 27), 1)), .75 - (np.hypot(*(np.mgrid[:28, :28] - 13.5)) % 5 < 1.6) * .3, WOOD, x, y - 27)
    return L
def flowers():
    L = Art(70, 40)
    for _ in range(16):
        x, y = int(rng.integers(4, 62)), int(rng.integers(12, 30)); rect(L, x + 1, y + 2, 1, 5, .6, LEAF, False); rp = [RED, GOLD, PURPLE, MARBLE][int(rng.integers(0, 4))]
        rect(L, x, y - 1, 3, 3, .8, rp, False); rect(L, x + 1, y, 1, 1, .9, GOLD, False)
    return L

BUILDINGS = dict(temple=temple, training=training, forge=forge, alchemy=alchemy, depot=depot, gate=gate)
PROPS = dict(oak=lambda: tree('oak'), pine=lambda: tree('pine'), bush=bush, lamp=lamp, fountain=fountain, logs=stump, flowers=flowers)

def save(name, a, colors=64):
    im = Image.fromarray(a); al = im.getchannel('A'); q = im.convert('RGB').quantize(colors, dither=0).convert('RGBA'); q.putalpha(al); q.save(f'{OUT}{name}.png', optimize=True); return q
def cropped(L):
    """Recorta a sobra e devolve a figura com a ancora corrigida."""
    ys, xs = np.nonzero(L.a[..., 3]); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    return dict(a=L.a[y0:y1, x0:x1], ax=int(L.cx - x0), ay=int(L.foot - y0), lights=[(x - int(x0), y - int(y0), r, c, k) for x, y, r, c, k in L.lights], smoke=[(int(x - x0), int(y - y0)) for x, y in L.smoke])

def figures():
    os.makedirs(OUT, exist_ok=True); made = {}
    for n, f in BUILDINGS.items():
        for lv in (1, 2, 3): made[f'{n}-{lv}'] = cropped(f(lv))
    for n, f in PROPS.items(): made[n] = cropped(f())
    for n, d in made.items(): save(n, d['a'])
    return made


# ---------- herois ----------
# Bonecos menores, para caberem nas portas. As tres vocacoes novas sao provisorias: partem dos desenhos atuais.
HERO_SCALE = .66
def hsv(f): return np.array(Image.fromarray(f[..., :3]).convert('HSV')).astype(float) / 255
def recolor(f, mask, colors, lo=.05, hi=.95):
    v = f[..., :3].max(2) / 255; t = np.clip((v - lo) / (hi - lo), 0, 1); rp = np.array(ramp(*colors), float); k = t * (len(rp) - 1); a = np.floor(k).astype(int).clip(0, len(rp) - 2)
    out = rp[a] + (rp[a + 1] - rp[a]) * (k - a)[..., None]; f[..., :3][mask] = out[mask].astype(np.uint8)
def sheet_of(n):
    sh = np.array(Image.open(f'img/{n}.png').convert('RGBA')); w = sh.shape[1] // 4; return [sh[:, i * w:(i + 1) * w].copy() for i in range(4)]
def priest():
    fr = sheet_of('druid')
    for i, f in enumerate(fr):
        c = hsv(f); h, s = c[..., 0], c[..., 1]; y = np.arange(f.shape[0])[:, None]
        recolor(f, (h > .17) & (h < .42) & (s > .15), ['#4a4454', '#a89f9c', '#efe6d2', '#ffffff'], .05, .5)
        recolor(f, (h > .42) & (h < .65), ['#b8741e', '#ffd24a', '#fff6c4', '#ffffff'], .2, 1)
        body = (y > 52) & (h < .13) & (s > .45) & (f[..., :3].max(2) < 175); staff = np.arange(f.shape[1])[None] < (38 if i < 2 else 0); recolor(f, body & ~staff & (y > 60), ['#3a3450', '#7f86b4', '#c4cbe8', '#f4f6ff'], .05, .65); recolor(f, body & staff, ['#5a3416', '#c98a24', '#ffd257', '#fff0a8'], .05, .65)
    return fr
def warlock():
    fr = sheet_of('mage')
    for f in fr:
        c = hsv(f); h, s, v = c[..., 0], c[..., 1], c[..., 2]; y = np.arange(f.shape[0])[:, None]
        robe = (h > .6) & (h < .86) & (s > .12); hair = robe & (y < 60) & (v < .42)
        recolor(f, robe & ~hair, ['#0a0810', '#221a2e', '#3a2c4c', '#6a5480'], .05, .6); recolor(f, hair, ['#4a4a60', '#a8a8bc', '#e8e8f4', '#ffffff'], .08, .4)
        recolor(f, (h < .15) & (s > .72) & (v > .55), ['#4a0f6a', '#9a2ad8', '#d06aff', '#f6d8ff'], .3, 1)
    return fr
def crossbow(f, x, y, angle):
    im = Image.fromarray(f); k = 4; c = Image.new('RGBA', (90 * k, 90 * k)); d = ImageDraw.Draw(c); o = 45
    L = lambda pts, col, w: d.line([((o + a) * k, (o + b) * k) for a, b in pts], (*hexc(col), 255), int(w * k), joint='curve')
    limb = [(15, -19), (20, -13), (22, -6), (22, 0), (22, 6), (20, 13), (15, 19)]
    for col, e in (('#120d18', 2.4), ('#8090a8', 0)): L(limb, col, 3 + e)
    L([(15, -18), (0, 0), (15, 18)], '#e8dcc0', 1)
    for col, e in (('#120d18', 2.6), ('#6b4128', 0)): L([(-24, 3), (-14, 1), (24, 0)], col, 5 + e)
    L([(-12, -1), (24, -2)], '#b98148', 1.4); L([(2, -3), (32, -3)], '#e8f0ff', 1.6); L([(-6, 3), (-8, 9)], '#a3b0c9', 2)
    c = c.rotate(angle, Image.BICUBIC, center=(o * k, o * k)).resize((90, 90), Image.LANCZOS); a = np.array(c); a[..., 3] = np.where(a[..., 3] > 110, 255, 0); im.paste(Image.fromarray(a), (x - o, y - o), Image.fromarray(a)); return np.array(im)
def arbalest():
    fr = [np.pad(f, ((0, 0), (0, 20), (0, 0))) for f in sheet_of('paladin')]; Y, X = np.mgrid[:fr[0].shape[0], :fr[0].shape[1]]
    for i, f in enumerate(fr):
        bow = (X >= 66) & ((Y < 71) | (Y > 86)) if i < 2 else (X >= 66) & ((Y < 48) | (Y > 66)) if i == 2 else (X >= 64) & ((Y < 53) | (Y > 72)) & ~((Y > 108) & (X < 78))
        f[bow & ~((Y > (134 if i < 2 else 108)) & (X < 76))] = 0
        c = hsv(f); h, s, v = c[..., 0], c[..., 1], c[..., 2]; hair = (Y < 33) & (h > .09) & (h < .17) & (s > .42)
        recolor(f, hair, ['#1a1014', '#5a2418', '#a8482a', '#e08a50'], .1, 1)
        recolor(f, (h > .16) & (h < .45) & (s > .2) & (Y > 40), ['#1c0a10', '#5a1420', '#9a2430', '#d04a48'], .05, .5)
        recolor(f, (Y > 42) & (h > .095) & (h < .165) & (v > .38), ['#1a1c28', '#434a60', '#7a859e', '#c8d2e4'], .2, 1)
    for i, (x, y, a) in enumerate(((78, 82, -28), (78, 82, -28), (72, 52, 0), (74, 58, 0))): fr[i] = crossbow(fr[i], x, y, a)
    return fr
def animate(fr, s, robe):
    P = base.PAD; fr = [np.pad(f, ((0, 0), (P, P), (0, 0))) for f in fr]; br = np.zeros_like(fr[0]); br[2:97] = fr[0][:95]; br[95:] = fr[0][95:]
    return np.concatenate([base.small(f, s) for f in [fr[0], br, *[base.legs(fr[0], i / 6 * 2 * np.pi, 'mage' if robe else 'warrior') for i in range(6)], fr[2], fr[3]]], 1)
def current(n):
    fr = sheet_of(n)
    if n == 'mage': fr = [f[:, ::-1] for f in fr]
    if n == 'warrior': fr[3] = fr[3][:, ::-1]
    return fr
def heroes():
    for n in ('warrior', 'paladin', 'mage', 'druid'): save(f'heroi-{n}', animate(current(n), base.SCALE[n] * HERO_SCALE, n in ('mage', 'druid')), 48)
    os.makedirs(NEW, exist_ok=True)
    for n, fr, s, robe in (('sacerdote', priest(), .6, 1), ('mago-das-trevas', [f[:, ::-1] for f in warlock()], .62, 1), ('besteiro', arbalest(), .55, 0)):
        Image.fromarray(animate(fr, s, robe)).save(f'{NEW}{n}.png', optimize=True)

# ---------- elementos ----------
def elements():
    P = lambda L, pts, v, rp, ink=True: L.put(shape(48, 48, lambda d: d.polygon(pts, 1)), v, rp, 0, 0, ink)
    X, Y = grid(48, 48); G = 1.1 - Y * .5 - X * .5; out = {}
    def new(n): out[n] = Art(48, 48); return out[n]
    L = new('fisico'); P(L, [(39, 4), (43, 8), (20, 32), (15, 27)], 1.25 - X, IRON); P(L, [(9, 23), (25, 38), (21, 41), (6, 27)], .7, GOLD); P(L, [(13, 32), (17, 36), (9, 44), (4, 39)], .6, WOOD)
    L = new('fogo'); P(L, [(25, 3), (31, 14), (38, 20), (41, 31), (34, 42), (24, 45), (13, 41), (7, 31), (11, 20), (16, 25), (18, 12)], .7 - Y * .6 + .1, FLAME); P(L, [(25, 21), (32, 32), (29, 41), (23, 43), (16, 38), (18, 30)], .95, FLAME, False)
    L = new('raio'); P(L, [(28, 3), (10, 26), (22, 26), (17, 45), (39, 19), (26, 19), (34, 3)], G + .1, GOLD)
    L = new('gelo'); P(L, [(24, 3), (33, 14), (31, 45), (18, 45), (15, 14)], np.where(X < .48, .9, .45), WATER); P(L, [(9, 20), (15, 28), (14, 45), (5, 45), (3, 29)], np.where(X < .19, .8, .4), WATER); P(L, [(39, 18), (45, 27), (43, 45), (34, 45), (33, 27)], np.where(X < .8, .75, .3), WATER)
    L = new('luz')
    for i in range(8): a = i * np.pi / 4; c, q = np.cos(a), np.sin(a); P(L, [(24 + c * 22, 24 + q * 22), (24 + c * 11 - q * 5, 24 + q * 11 + c * 5), (24 + c * 11 + q * 5, 24 + q * 11 - c * 5)], .75, GOLD)
    L.put(shape(23, 23, lambda d: d.ellipse((0, 0, 22, 22), 1)), ball(23, 23) + .35, GOLD, 13, 13)
    L = new('terra'); rock(L, 2, 45, 44, 32, WOOD); P(L, [(24, 20), (12, 14), (11, 4), (23, 9)], .75 - X * .3, LEAF); P(L, [(25, 20), (26, 7), (37, 2), (37, 13)], .95 - X * .4, LEAF)
    L = new('trevas'); L.put(shape(42, 42, lambda d: d.ellipse((0, 0, 41, 41), 1)), ball(42, 42) * .7, PURPLE, 3, 3); L.put(shape(28, 28, lambda d: d.ellipse((0, 0, 27, 27), 1)), 0, DARK, 13, 8, False); P(L, [(27, 15), (30, 20), (35, 22), (30, 24), (27, 29), (24, 24), (19, 22), (24, 20)], .95, PURPLE, False)
    for n, L in out.items(): Image.fromarray(L.a).save(f'{NEW}elemento-{n}.png', optimize=True)

# ---------- chao ----------
W, H = 1280, 960
START = (540, 690)
PLACES = dict(gate=(640, 200), temple=(640, 540), forge=(262, 440), training=(1018, 440), alchemy=(262, 790), depot=(1018, 790))
PATHS = [[(640, 180), (640, 250), (470, 300), (452, 560), (560, 660)], [(640, 250), (810, 300), (828, 560), (720, 660)], [(262, 440), (262, 492), (452, 520)], [(1018, 440), (1018, 492), (828, 520)], [(262, 790), (262, 832), (400, 800), (560, 720)], [(1018, 790), (1018, 832), (880, 800), (720, 720)], [(640, 535), (640, 660)]]
PLAZA, POND = (640, 690, 205, 92), (640, 878, 128, 38)
# largura e profundidade que ninguem atravessa
SOLID = dict(oak=(26, 14), pine=(24, 12), bush=(40, 12), lamp=(12, 8), fountain=(150, 56), logs=(84, 22))
BODY = dict(temple=(224, 100), training=(196, 62), forge=(182, 62), alchemy=(142, 62), depot=(210, 62), gate=(204, 40))

def stones(size=192, n=150, sq=1.5):
    P = np.c_[rng.random(n) * size, rng.random(n) * size]; y, x = np.mgrid[:size, :size]; near = np.full((2, size, size), 1e9); who = np.zeros((size, size), int)
    for _ in range(3):   # afasta os pontos para as pedras ficarem parelhas
        d = P[:, None] - P[None]; d -= np.round(d / size) * size; r = np.hypot(*d.transpose(2, 0, 1)) + np.eye(n) * 99; f = np.clip(15 - r, 0, None) / r; P = (P + (d * f[..., None]).sum(1) * .3) % size
    for i, (a, b) in enumerate(P):
        dx, dy = np.abs(x - a), np.abs(y - b); d = np.hypot(np.minimum(dx, size - dx), np.minimum(dy, size - dy) * sq); closer = d < near[0]
        near[1] = np.where(closer, near[0], np.minimum(near[1], d)); near[0] = np.where(closer, d, near[0]); who[closer] = i
    gap = near[1] - near[0]; return np.where(gap < 1.7, 0, .42 + rng.random(n)[who] * .34 + np.clip(gap / 22, 0, .16))
def far(pts, yy, xx):
    d = np.full(yy.shape, 1e9)
    for (a, b), (c, e) in zip(pts, pts[1:]):
        t = np.clip(((xx - a) * (c - a) + (yy - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2), 0, 1); d = np.minimum(d, np.hypot(xx - a - t * (c - a), (yy - b - t * (e - b)) * 1.25))
    return d
def ground():
    L = Art(W, H); yy, xx = np.mgrid[:H, :W].astype(float); wob = (noise(W, H, 9) - .5) * 9
    L.put(full(W, H), .48 + (noise(W, H, 90) - .5) * .75 + (noise(W, H, 5) - .5) * .28, ramp('#35633c', '#3f7241', '#4b8146', '#5a914b', '#6da352'), 0, 0, False)
    for _ in range(1500):
        x, y = int(rng.integers(0, W - 5)), int(rng.integers(0, H - 5)); v = rng.random() * .5 + .4
        for a, b in ((0, 1), (1, 3), (2, 2), (4, 1)): rect(L, x + a, y + 4 - b, 1, b, v, LEAF, False)
    d = np.min([far(p, yy, xx) for p in PATHS], 0) - 25; px, py, rx, ry = PLAZA; d = np.minimum(d, (np.hypot((xx - px) / rx, (yy - py) / ry) - 1) * 95) + wob
    dirt = d < 9; L.put(dirt, .55 + (noise(W, H, 6) - .5) * .5, ramp('#4e4a2e', '#6e6238', '#8d7a48'), 0, 0, False)
    st = np.tile(stones(), (H // 192 + 1, W // 192 + 1))[:H, :W]; L.put(d < 0, st * (1 + (noise(W, H, 40) - .5) * .3), ramp('#4a4038', '#776a5a', '#9a8b74', '#b9a98c', '#d6c8a8'), 0, 0)
    ring = np.hypot((xx - px) / rx, (yy - py) / ry); L.put((ring > .80) & (ring < .86), .55 + (noise(W, H, 5) - .5) * .4, BLUE, 0, 0, False)
    x, y, a, b = POND; e = np.hypot((xx - x) / a, (yy - y) / b) + wob / 120; L.put(e < 1.12, .4 + (noise(W, H, 5) - .5) * .7, WARM, 0, 0); L.put(e < 1, .45 - (yy - y) / b * .22 + (noise(W, H, 7) - .5) * .35, WATER, 0, 0)
    for _ in range(16): q, r = rng.random() * 6.3, rng.random() * .75; X, Y = int(x + np.cos(q) * r * a), int(y + np.sin(q) * r * b); rect(L, X - 6, Y, int(rng.integers(6, 15)), 1, .95, WATER, False)
    for s in range(3): X = x - 60 + s * 55; L.put(shape(17, 9, lambda d: d.pieslice((0, 0, 16, 8), 30, 330, 1)), .7, LEAF, X, y - 8 + (s % 2) * 18)
    # mata e palicada no alto
    L.put(yy < 120 + wob, .22 + (noise(W, H, 8) - .5) * .4, PINE, 0, 0, False)
    for i in range(W // 11 + 1):
        if abs(i * 11 + 5 - 640) < 96: continue
        h = 62 + int(rng.integers(-4, 5)); L.put(poly(11, h, [(5, 0), (10, 10), (10, h - 1), (0, h - 1), (0, 10)]), cyl(11, h) * (.8 + rng.random() * .25), WOOD, i * 11, 192 - h)
    for q in (146, 174):
        for x0, x1 in ((0, 541), (739, W)): bar(L, x0, q, x1 - x0, 5)
    return L.a

def props():
    P = [('fountain', 640, 722)]
    for x, y in ((520, 640), (760, 640), (500, 330), (780, 330), (380, 850), (900, 850), (380, 545), (900, 545)): P.append(('lamp', x, y))
    for x, y in ((130, 470), (118, 805)): P.append(('logs', x, y))
    for x, y in ((520, 875), (762, 885), (395, 640), (885, 640), (560, 312), (720, 312), (150, 640), (1130, 650)): P.append(('bush', x, y))
    for x, y in ((450, 690), (840, 700), (330, 650), (960, 640), (480, 900), (800, 905), (400, 320), (880, 330), (170, 590), (1110, 600), (600, 830), (700, 832)): P.append(('flowers', x, y))
    for x, y in ((345, 610), (945, 600), (395, 415), (880, 410), (1175, 640), (110, 660)): P.append(('oak' if (x + y) % 2 else 'pine', x, y))
    edge = [(x, 105 + (i % 2) * 26) for i, x in enumerate(range(20, W, 58)) if abs(x - 640) > 120]
    for i, y in enumerate(range(250, H + 20, 66)): edge += [(14 + (i % 2) * 34, y), (W - 14 - (i % 2) * 34, y + 14)]
    edge += [(x, H + 2 + (i % 2) * 14) for i, x in enumerate(range(60, W - 30, 66)) if abs(x - 640) > 165]
    return P + [(('pine', 'oak', 'pine')[(i * 7) % 3], x + int(rng.integers(-8, 9)), y) for i, (x, y) in enumerate(edge)]

def write_data(made):
    row = lambda v: json.dumps(v, separators=(', ', ': '), ensure_ascii=False)
    out = ['// Posições e luzes da vila. Gerado por prototipo/tools/village_art.py; não edite à mão.', '',
           '/** Ponto de luz relativo ao canto da figura: [x, y, raio, cor, tem chama]. */', 'export type VillageLight = readonly [x: number, y: number, radius: number, color: string, fire: number];', '',
           'export interface VillageArt {', '  /** Ponto da figura que encosta no chão. */', '  foot: readonly [x: number, y: number];', '  /** Largura e profundidade que ninguém atravessa. */', '  solid: readonly [width: number, depth: number] | null;', '  lights: readonly VillageLight[];', '  smoke: readonly (readonly [x: number, y: number])[];', '}', '',
           f'export const MAP = {{ width: {W}, height: {H}, start: [{START[0]}, {START[1]}] }} as const;', '/** Lago: centro e raios. */', f'export const POND = {row(list(POND))} as const;', '', 'export const ART: Readonly<Record<string, VillageArt>> = {']
    for n, d in made.items(): out.append(f'  "{n}": {{ foot: [{d["ax"]}, {d["ay"]}], solid: {row(BODY.get(n.split("-")[0]) or SOLID.get(n))}, lights: {row(d["lights"])}, smoke: {row(d["smoke"])} }},')
    out += ['};', '', 'export const PLACE_SPOTS = {'] + [f'  {n}: [{x}, {y}],' for n, (x, y) in PLACES.items()] + ['} as const;', '', 'export const PROPS: readonly (readonly [art: string, x: number, y: number])[] = [']
    P = props(); out += ['  ' + ' '.join(f'["{n}", {x}, {y}],' for n, x, y in P[i:i + 5]) for i in range(0, len(P), 5)] + ['];', '']
    open('../client/src/novo/village-data.ts', 'w', encoding='utf-8', newline='\n').write('\n'.join(out))

if __name__ == '__main__':
    made = figures(); heroes(); elements(); save('chao', ground(), 96); write_data(made); print('vila ok')
