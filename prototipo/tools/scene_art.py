# Gera a arte da luta lateral: bonecos pequenos com caminhada e cenarios em camadas.
# uso: python tools/scene_art.py [bonecos|cenarios]   (rodar dentro de prototipo/)
import sys, json
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance
OUT = 'img/cena/'
rng = np.random.default_rng(7)
INK = (18, 13, 24)
hexc = lambda s: tuple(int(s[i:i + 2], 16) for i in (1, 3, 5))
ramp = lambda *c: [hexc(x) for x in c]
B4 = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16 - .47

# ---------- bonecos ----------
SCALE = dict(warrior=.56, paladin=.55, mage=.62, druid=.6, rat=.38, bug=.4, rotworm=.42, troll=.6, orc=.6, minotaur=.62, dragon=.72)
BOSS = ['minotaur-sombra', 'dragon-gelo', 'dragon-dourado']
PAD = 24

def legs(f, ph, kind):
    h, w = f.shape[:2]; o = np.zeros_like(f)
    if kind in ('rotworm', 'bug'):
        for x in range(w):
            d = int(round(5 * np.sin(ph + x / w * 6.3))) - 3
            o[max(0, d):h + min(0, d), x] = f[max(0, -d):h - max(0, d), x]
        return o
    al = f[..., 3] > 80; ys, xs = np.nonzero(al[int(h * .8):]); cx = int((xs.min() + xs.max()) / 2)
    top = int(h * (.78 if kind in ('mage', 'druid') else .7)); bob = int(round(3 * abs(np.sin(ph))))
    amp = 9 if kind in ('mage', 'druid') else 15
    for side, p in ((1, ph + np.pi), (0, ph)):
        lift = max(0, np.cos(p)) * 11
        for y in range(top, h):
            t = (y - top) / (h - top); dx = int(round(amp * np.sin(p) * t)); dy = int(round(lift * t))
            row = f[y].copy(); row[(slice(0, cx) if side else slice(cx, w))] = 0
            row = np.roll(row, dx, 0); yy = y - dy; m = row[:, 3] > 80; o[yy][m] = row[m]
    b = f[:top]; lean = o
    for y in range(top):
        dx = int(round(4 * (1 - y / top))); row = np.roll(b[y], dx, 0); yy = min(h - 1, y + 3 - bob)
        m = row[:, 3] > 80; o[yy][m] = row[m]
    return o

def small(f, s):
    im = Image.fromarray(f).convert('RGBa'); w, h = im.size
    im = im.resize((max(1, round(w * s)), round(h * s)), Image.BOX if s < 1 else Image.NEAREST).convert('RGBA')
    a = np.array(im); al = a[..., 3] > 120
    rgb = ImageEnhance.Color(ImageEnhance.Contrast(Image.fromarray(a[..., :3])).enhance(1.12)).enhance(1.2)
    a = np.dstack([np.array(rgb), al * 255]).astype(np.uint8)
    a = np.pad(a, ((2, 1), (1, 1), (0, 0))); al = a[..., 3] > 0; e = al.copy()
    e[1:] |= al[:-1]; e[:-1] |= al[1:]; e[:, 1:] |= al[:, :-1]; e[:, :-1] |= al[:, 1:]
    a[e & ~al] = (*INK, 255); return a

def bonecos():
    meta = {}
    names = [k + v for k in SCALE for v in ([''] if k in ('warrior', 'paladin', 'mage', 'druid') else ['', '-gelo', '-sombra', '-dourado'])]
    for n, big in [(n, 0) for n in names] + [(n, 1) for n in BOSS]:
        k = n.split('-')[0]; sh = np.array(Image.open(f'img/{n}.png').convert('RGBA')); w = sh.shape[1] // 4
        fr = [sh[:, i * w:(i + 1) * w].copy() for i in range(4)]
        if k == 'dragon': fr[3][:75, :32] = 0
        if k == 'mage' or k not in ('warrior', 'paladin', 'druid'): fr = [f[:, ::-1] for f in fr]   # mago vira para a direita; monstros, para a esquerda
        if k == 'warrior': fr[3] = fr[3][:, ::-1]   # no golpe original a espada aponta para tras
        fr = [np.pad(f, ((0, 0), (PAD, PAD), (0, 0))) for f in fr]
        br = np.zeros_like(fr[0]); cut = 95; br[2:cut + 2] = fr[0][:cut]; br[cut:] = fr[0][cut:]
        mir = k not in ('warrior', 'paladin', 'mage', 'druid')
        walk = [legs(fr[0][:, ::-1] if mir else fr[0], i / 6 * 2 * np.pi, k) for i in range(6)]
        if mir: walk = [f[:, ::-1] for f in walk]
        s = 1 if big else SCALE[k]; cells = [small(f, s) for f in [fr[0], br, *walk, fr[2], fr[3]]]
        im = Image.fromarray(np.concatenate(cells, 1)); al = im.getchannel('A')
        im = im.convert('RGB').quantize(48, dither=0).convert('RGBA'); im.putalpha(al)
        im.save(f'{OUT}{n}{"-boss" if big else ""}.png', optimize=True)
    print('bonecos ok')

# ---------- cenarios ----------
H, GY = 240, 160
class Layer:
    def __init__(s, w): s.w, s.a, s.lights = w, np.zeros((H, w, 4), np.uint8), []
    def put(s, mask, val, rp, x, y, ink=True):
        h, w = mask.shape; ys, xs = np.nonzero(mask); Y, X = ys + y, (xs + x) % s.w; ok = (Y >= 0) & (Y < H)
        if ink:
            e = np.pad(mask, 1); r = e.copy(); r[1:] |= e[:-1]; r[:-1] |= e[1:]; r[:, 1:] |= e[:, :-1]; r[:, :-1] |= e[:, 1:]
            yy, xx = np.nonzero(r & ~e); yy, xx = yy + y - 1, (xx + x - 1) % s.w; k = (yy >= 0) & (yy < H); s.a[yy[k], xx[k]] = (*(ink if isinstance(ink, tuple) else INK), 255)
        v = np.broadcast_to(val, mask.shape)[ys, xs]; n = len(rp)
        i = np.clip(np.floor(v * n + B4[Y % 4, X % 4] * .9), 0, n - 1).astype(int)
        s.a[Y[ok], X[ok]] = np.c_[np.array(rp)[i], np.full(len(i), 255)][ok]
    def light(s, x, y, r, c, fire=0): s.lights.append([int(x % s.w), int(y), r, c, fire])

def shape(w, h, fn):
    im = Image.new('1', (w, h)); fn(ImageDraw.Draw(im)); return np.array(im)
def grid(w, h): y, x = np.mgrid[:h, :w]; return x / max(1, w - 1), y / max(1, h - 1)
def noise(w, h, c=6):
    a = rng.random((h // c + 2, w // c + 2)); a[:, -1] = a[:, 0]; a[:, (w // c)] = a[:, 0]
    return np.array(Image.fromarray((a * 255).astype(np.uint8)).resize((w + c, h + c), Image.BICUBIC))[:h, :w] / 255
def cyl(w, h, l=.35): x, _ = grid(w, h); return np.clip(1 - np.abs(x - l) * 1.35, .05, 1)
def ball(w, h): x, y = grid(w, h); return np.clip(1.05 - np.hypot(x - .35, y - .28) * 1.15, 0, 1)
def bricks(w, h, bw, bh):
    v = np.zeros((h, w)); m = np.zeros((h, w), bool)
    for j in range(h // bh + 1):
        off = (j % 2) * bw // 2
        for i in range(w // bw):
            t = .35 + rng.random() * .4; ys = slice(j * bh, j * bh + bh - 1)
            X = (np.arange(i * bw + off, i * bw + off + bw - 1)) % w; v[ys, X] = t; v[j * bh:j * bh + 1, X] = t + .2; m[ys, X] = 1
    return v, m
def cells(w, h, n, sq=2.6):
    P = np.c_[rng.random(n) * w, rng.random(n) * h * sq]; y, x = np.mgrid[:h, :w]; per = 1 + y / h * .0
    D = np.stack([np.hypot(np.minimum(abs(x - a), w - abs(x - a)), y * sq - b) for a, b in P]); i = D.argmin(0); D.sort(0)
    return rng.random(n)[i] * .35 + .35 + np.clip((D[1] - D[0]) / 14, 0, .25), (D[1] - D[0]) < 1.9
def fill(L, y0, y1, val, rp): L.put(np.ones((y1 - y0, L.w), bool), val, rp, 0, y0, ink=False)
def ground(L, kind, rp, dark):
    h = H - GY; _, y = grid(L.w, h)
    if kind == 'planks':
        v = np.zeros((h, L.w)); e = np.zeros((h, L.w), bool); yy = 0; j = 0
        while yy < h:
            t = 9 + j * 2; x = (j * 37) % 80
            for i in range(L.w // 80):
                a = (np.arange(x + i * 80, x + i * 80 + 80)) % L.w; v[yy:yy + t, a] = .35 + rng.random() * .3; e[yy:yy + t, a[0]] = 1
            e[yy:yy + 1] = 1; yy += t; j += 1
        v += (noise(L.w, h, 3) - .5) * .25
    else:
        v, e = cells(L.w, h, {'cobble': 420, 'flag': 170, 'dirt': 90, 'lava': 150}[kind])
        if kind == 'dirt': v = .4 + noise(L.w, h, 16) * .22; e = noise(L.w, h, 4) > .93
    v = np.where(e, .1, v) * (1.02 - y * .5)
    fill(L, GY, H, v, rp)
    if kind == 'lava':
        big, ee = cells(L.w, h, 26); m = np.zeros((h, L.w), bool); m[:] = ee | (np.roll(ee, 1, 1)); m[:6] = 0
        L.put(m, .4 + noise(L.w, h, 5) * .7, ramp('#a8230f', '#e8501a', '#ff9a2b', '#ffe07a'), 0, GY, ink=False)
    L.put(np.ones((4, L.w), bool), np.array([[.95], [.6], [.3], [.0]]), dark, 0, GY - 2, ink=INK)
def sky(w, cs, y1=GY):
    L = Layer(w); _, y = grid(w, y1); fill(L, 0, y1, y, ramp(*cs)); fill(L, y1, H, .0, ramp(cs[-1], cs[-1])); return L

WOOD = ramp('#2a1a18', '#472a20', '#6b4128', '#8f5c34', '#b98148'); STONE = ramp('#1e1c2b', '#33314a', '#4c4a66', '#6a6985', '#8f90a8')
BONE = ramp('#5b4a44', '#9a8871', '#d2c39c', '#f5ebc9'); IRON = ramp('#1a1c28', '#39405a', '#66718f', '#a3b0c9')
FLAME = ramp('#c2310f', '#ff7a1f', '#ffc23d', '#fff3b0')
def torch(L, x, y, post=0):
    L.put(shape(5, 14 + post, lambda d: d.rectangle((0, 0, 4, 13 + post), 1)), cyl(5, 14 + post), WOOD, x - 2, y)
    L.put(shape(11, 5, lambda d: d.rectangle((0, 0, 10, 4), 1)), cyl(11, 5), IRON, x - 5, y - 2); L.light(x, y - 8, 46, '#ff9a3c', 1)
def barrel(L, x, y, s=1.):
    w, h = int(26 * s), int(32 * s); m = shape(w, h, lambda d: (d.rounded_rectangle((0, 0, w - 1, h - 1), 6, 1)))
    v = cyl(w, h).copy(); v[:, ::6] -= .25; L.put(m, v, WOOD, x, y - h)
    for q in (.2, .72): L.put(np.ones((3, w), bool), cyl(w, 3), IRON, x, y - h + int(h * q), ink=False)
def crate(L, x, y, s=28):
    v = np.full((s, s), .55); v[:, ::7] = .15; v += (noise(s, s, 3) - .5) * .3; L.put(np.ones((s, s), bool), v, WOOD, x, y - s)
    f = shape(s, s, lambda d: (d.rectangle((0, 0, s - 1, s - 1), outline=1, width=4), d.line((2, s - 3, s - 3, 2), 1, 4))); L.put(f, .82, WOOD, x, y - s, ink=False)
def rock(L, x, y, w, h, rp=STONE):
    p = [(0, h), (w * .08, h * .45), (w * .3, h * .08), (w * .62, 0), (w * .9, h * .4), (w - 1, h)]
    L.put(shape(w, h, lambda d: d.polygon(p, 1)), np.clip(ball(w, h) * .9 + (noise(w, h, 4) - .5) * .35, 0, 1), rp, x, y - h)
def spike(L, x, y, w, h, rp=STONE, down=False):
    m = shape(w, h, lambda d: d.polygon([(0, h - 1), (w * .35, h * .35), (w * .5, 0), (w * .68, h * .4), (w - 1, h - 1)], 1)); v = cyl(w, h) * .9 + (noise(w, h, 4) - .5) * .35
    if down: m, v = m[::-1], v[::-1]
    L.put(m, v, rp, x, y if down else y - h)
def skull(L, x, y, s=14):
    L.put(shape(s, s, lambda d: (d.ellipse((0, 0, s - 1, s * .75), 1), d.rectangle((s * .25, s * .6, s * .72, s - 2), 1))), ball(s, s) + .1, BONE, x, y - s)
    for q in (.2, .58): L.put(np.ones((s // 4, s // 4), bool), 0, [INK], x + int(s * q), y - s + int(s * .35), ink=False)
def shroom(L, x, y, s, cap, glow):
    st = max(4, s // 4); L.put(np.ones((s, st), bool), cyl(st, s), BONE, x - st // 2, y - s)
    w, h = int(s * 1.7), int(s * .75); m = shape(w, h, lambda d: d.pieslice((0, 0, w - 1, h * 2 - 1), 180, 360, 1)); L.put(m, ball(w, h), cap, x - w // 2, y - s - h + 3)
    for _ in range(4): a, b = rng.integers(w // 5, w * 4 // 5), rng.integers(h // 3, h - 2); L.put(np.ones((2, 3), bool), .99, [hexc('#fdf6d8')], x - w // 2 + a, y - s - h + 3 + b, ink=False)
    L.light(x, y - s, s * 2, glow)
def root(L, pts, r, rp):
    pts = np.array(pts, float); t = np.linspace(0, len(pts) - 1, 260)
    X = np.interp(t, range(len(pts)), pts[:, 0]); Y = np.interp(t, range(len(pts)), pts[:, 1]); k = np.ones(25) / 25
    X = np.convolve(np.pad(X, 12, 'edge'), k, 'valid'); Y = np.convolve(np.pad(Y, 12, 'edge'), k, 'valid'); x0, y0 = int(X.min() - r - 2), int(Y.min() - r - 2); w, h = int(np.ptp(X) + 2 * r + 5), int(np.ptp(Y) + 2 * r + 5)
    m = np.zeros((h, w), bool); v = np.zeros((h, w)); yy, xx = np.mgrid[:h, :w]
    for i, (a, b) in enumerate(zip(X - x0, Y - y0)):
        q = r * (1 - .45 * i / 260); d = np.hypot(xx - a, yy - b); n = d < q; m |= n; v[n] = np.maximum(v[n] * (d[n] > q * .55), (1 - np.hypot(xx - a + q * .3, yy - b + q * .4) / q / 1.3)[n])
    L.put(m, np.clip(v + (noise(w, h, 3) - .5) * .3, 0, 1), rp, x0, y0)
def tent(L, x, y, w, h, rp, flag):
    L.put(shape(3, 22, lambda d: d.rectangle((0, 0, 2, 21), 1)), .6, WOOD, x + w // 2 - 1, y - h - 18)
    L.put(shape(22, 14, lambda d: d.polygon([(0, 0), (21, 3), (14, 7), (21, 12), (0, 13)], 1)), .4 + grid(22, 14)[0] * .4, flag, x + w // 2 + 2, y - h - 18)
    m = shape(w, h, lambda d: d.polygon([(0, h), (w * .2, h * .45), (w * .5, 0), (w * .8, h * .45), (w, h)], 1)); X, Yy = grid(w, h); v = .75 - np.abs(X - .4) * .9 + (noise(w, h, 5) - .5) * .3; v[(np.abs(X - .5) * 9 + Yy).astype(int) % 2 == 1] -= .14
    L.put(m, v, rp, x, y - h); a, b = w // 4, int(h * .55); L.put(shape(a, b, lambda d: d.polygon([(0, b), (a / 2, 0), (a, b)], 1)), .1, ramp('#120d18', '#2b1a1c'), x + w // 2 - a // 2, y - b)
    skull(L, x + w // 2 - 7, y - b - 2)
def fence(L, x, y, n, h=46):
    for i in range(n):
        k = h + int(rng.integers(-5, 6)); L.put(shape(9, k, lambda d: d.polygon([(0, k), (0, 9), (4, 0), (8, 9), (8, k)], 1)), cyl(9, k) * .8, WOOD, x + i * 10, y - k)
    L.put(np.ones((4, n * 10), bool), .75, WOOD, x, y - h + 18)
def column(L, x, y, h, w=30, rp=STONE):
    v = cyl(w, h).copy(); v[:, ::6] -= .22; v += (noise(w, h, 5) - .5) * .2; L.put(np.ones((h, w), bool), v, rp, x, y - h)
    for yy, t in ((y - h - 8, 10), (y - 9, 9)): L.put(np.ones((t, w + 10), bool), cyl(w + 10, t) + .1, rp, x - 5, yy)
def banner(L, x, y, w, h, rp, mark):
    m = shape(w, h, lambda d: d.polygon([(0, 0), (w - 1, 0), (w - 1, h - 1), (w / 2, h - 10), (0, h - 1)], 1)); X, _ = grid(w, h); L.put(m, .55 + np.sin(X * 9) * .25, rp, x, y); L.put(np.ones((3, w + 6), bool), .8, WOOD, x - 3, y - 2)
    L.put(shape(14, 14, lambda d: (d.arc((0, -6, 13, 9), 0, 180, 1, 3), d.ellipse((4, 6, 9, 13), 1))) if mark else shape(14, 14, lambda d: d.polygon([(7, 0), (13, 7), (7, 13), (0, 7)], 1)), .9, [hexc('#ffd76a')], x + w // 2 - 7, y + h // 3, ink=False)
def crystal(L, x, y, w, h, rp, glow):
    X, _ = grid(w, h); L.put(shape(w, h, lambda d: d.polygon([(w * .2, h), (0, h * .4), (w * .45, 0), (w - 1, h * .35), (w * .8, h)], 1)), np.where(X < .42, .85, np.where(X < .7, .5, .2)), rp, x, y - h); L.light(x + w // 2, y - h // 2, h, glow)
def ridge(L, base, amp, rp, k=(3, 7, 13), jag=0):
    x = np.arange(L.w); y = base - sum(amp / (i + 1) * np.sin(x / L.w * 2 * np.pi * f + rng.random() * 6) for i, f in enumerate(k)) - (rng.random(L.w // 4 + 1).repeat(4)[:L.w] * jag)
    Y = np.arange(H)[:, None]; m = Y > y; L.put(m, np.clip(.95 - (Y - y) / 70, 0, 1) + (noise(L.w, H, 7) - .5) * .3, rp, 0, 0)
def wall(L, y0, y1, bw, bh, rp):
    v, m = bricks(L.w, y1 - y0, bw, bh); yy = grid(L.w, y1 - y0)[1]; fill(L, y0, y1, np.where(m, v * (.7 + .3 * yy), 0), rp)
def arch(L, x, y, w, h, frame, inner):
    L.put(shape(w + 16, h + 8, lambda d: d.rounded_rectangle((0, 0, w + 15, h + 60), w // 2 + 8, 1)), .55 + (noise(w + 16, h + 8, 6) - .5) * .6, frame, x - 8, y - h - 8)
    m = shape(w, h, lambda d: d.rounded_rectangle((0, 0, w - 1, h + 60), w // 2, 1)); L.put(m, grid(w, h)[1], inner, x, y - h); return m

def rats():
    a = sky(640, ['#0d0b16', '#141020', '#1c1629']); wall(a, 0, GY, 32, 14, ramp('#0d0b16', '#171226', '#211a33', '#2c2340'))
    b = Layer(800)
    for i in range(4): arch(b, i * 200 + 30, GY, 110, 120, ramp('#1b1530', '#2a2145', '#3b2f5a'), ramp('#0a0812', '#120e1f', '#241a33'))
    c = Layer(1280)
    for x in range(0, 1280, 160): column(c, x, GY, 190, 26, ramp('#221a2e', '#3a2c44', '#54415a', '#735b6e')); torch(c, x + 80, 84)
    c.put(np.ones((12, 1280), bool), .5 + (noise(1280, 12, 4) - .5) * .5, WOOD, 0, 18); c.put(np.ones((5, 1280), bool), grid(1280, 5)[1][::-1], IRON, 0, 40)
    for x in (38, 420, 880, 1040): barrel(c, x, GY); barrel(c, x + 28, GY); barrel(c, x + 14, GY - 32)
    for x in (230, 580, 740, 1190): crate(c, x, GY, 34); crate(c, x + 36, GY, 26); crate(c, x + 6, GY - 34, 24)
    for x in (330, 690, 1110):
        w, h = 58, 30; c.put(shape(w, h, lambda d: d.pieslice((0, 0, w - 1, h * 2), 180, 360, 1)), ball(w, h) + (noise(w, h, 2) - .5) * .7, ramp('#6b4a1a', '#a8772a', '#dca53f', '#ffe08a'), x, GY - h)
    ground(c, 'planks', ramp('#1c1218', '#3b2422', '#5c3a2c', '#7d5238', '#a06f49'), WOOD); return a, b, c
def bugs():
    a = sky(640, ['#06120f', '#0a1f1a', '#0f3028', '#174536']); b = Layer(800)
    ridge(b, 100, 30, ramp('#0c2420', '#12352c', '#1a4a3a', '#246049'), jag=5)
    for i in range(9): spike(b, i * 90 + 10, 0, 34, int(50 + rng.random() * 50), ramp('#0c2420', '#12352c', '#1a4a3a'), True)
    c = Layer(1280); G = ramp('#0c1f16', '#174028', '#27663a', '#48924a', '#8cc65c'); CAP = [ramp('#4a1740', '#8a2a6a', '#d24f94', '#ff9cc4'), ramp('#0c4a52', '#178a86', '#3fd6b4', '#c0ffe0'), ramp('#6b2f12', '#b8561c', '#f08c30', '#ffd070')]
    for x in range(0, 1280, 64): rock(c, x - 10, GY + 4, 80, int(24 + rng.random() * 30), G)
    for i, x in enumerate(range(20, 1280, 105)): shroom(c, x + int(rng.integers(0, 30)), GY + 2, int(rng.integers(20, 58)), CAP[i % 3], ['#ff7ac0', '#4fffd0', '#ffb050'][i % 3])
    for x in (170, 640, 1010):
        w, h = 70, 54; c.put(shape(w, h, lambda d: d.ellipse((0, 0, w - 1, h + 16), 1)), ball(w, h) * .8 + (np.sin(grid(w, h)[1] * 40) * .15), ramp('#33241a', '#59402a', '#8a6a42', '#b8965e'), x, GY - h); c.put(shape(20, 18, lambda d: d.ellipse((0, 0, 19, 24), 1)), 0, [hexc('#120d0c')], x + 25, GY - 18)
    for x in range(8, 1280, 46): spike(c, x, 0, 14, int(12 + rng.random() * 34), G, True)
    ground(c, 'dirt', ramp('#10170f', '#24301a', '#3a4824', '#566432', '#77843f'), G[::-1][:4][::-1]); return a, b, c
def rotworms():
    R = ramp('#2b160f', '#4d2a18', '#7a4826', '#a86b38', '#d69a56'); D = ramp('#150c10', '#22131a', '#321b20', '#47282a')
    a = sky(640, ['#120a10', '#1c0f16', '#2a161b', '#3a1f20']); b = Layer(800); ridge(b, 70, 26, D, jag=4)
    for i in range(6): x = i * 133; root(b, [(x, -10), (x + 40, 50), (x + 10, 100), (x + 50, 170)], 11, ramp('#22131a', '#38201f', '#553226'))
    c = Layer(1280)
    for x in range(0, 1280, 70): rock(c, x - 8, GY + 4, 88, int(20 + rng.random() * 26), ramp('#22131a', '#3d2322', '#5c382c', '#80543c'))
    for x in range(30, 1280, 210):
        root(c, [(x, -10), (x + 30, 40), (x - 20, 90), (x + 30, 130), (x + 90, GY + 6)], 13, R); root(c, [(x + 130, -10), (x + 100, 50), (x + 140, 100)], 8, R); root(c, [(x + 40, 60), (x + 90, 40), (x + 150, 70)], 6, R)
    for x in (110, 530, 950):
        w, h = 66, 50; c.put(shape(w, h, lambda d: d.ellipse((0, 0, w - 1, h + 14), 1)), ball(w, h), ramp('#4a1e2a', '#7a3440', '#b85c5c', '#e89a84'), x, GY - h); c.put(shape(42, 34, lambda d: d.ellipse((0, 0, 41, 44), 1)), grid(42, 34)[1], ramp('#0d060a', '#2a0f18'), x + 12, GY - 34)
        for q in range(6): c.put(shape(5, 8, lambda d: d.polygon([(0, 0), (4, 0), (2, 7)], 1)), .9, BONE, x + 15 + q * 6, GY - 32 + abs(q - 2) * 2)
    for x in range(60, 1280, 170): shroom(c, x, GY + 2, 15, ramp('#6b4a12', '#c08a24', '#ffd45a'), '#ffd45a')
    ground(c, 'dirt', ramp('#1c0f12', '#3a211d', '#573428', '#784c36', '#9a6a49'), R); return a, b, c
def trolls():
    a = sky(640, ['#080a16', '#0e1222', '#161c33', '#212a47']); b = Layer(800); F = ramp('#121830', '#1c2442', '#293456', '#3a486e'); ridge(b, 120, 22, F, jag=6)
    for i in range(8): spike(b, i * 100, 0, 44, int(50 + rng.random() * 60), F, True)
    c = Layer(1280); S = ramp('#1c1a2c', '#322f4a', '#4d4a68', '#6e6c88', '#9a9ab0')
    for x in range(0, 1280, 58): spike(c, x + int(rng.integers(0, 20)), 0, int(rng.integers(20, 42)), int(20 + rng.random() * 60), S, True)
    for x in range(0, 1280, 84): rock(c, x, GY + 4, 74, int(18 + rng.random() * 30), S)
    for x in range(24, 1280, 128): spike(c, x, GY + 2, 30, int(50 + rng.random() * 40), S); spike(c, x + 22, GY + 2, 20, 34, S); torch(c, x + 74, 110, 40)
    for x in (200, 600, 980): [skull(c, x + q * 15, GY + 1 - (q % 2) * 11, 16) for q in range(4)]
    for x in (330, 860): crystal(c, x, GY + 2, 22, 46, ramp('#123a6b', '#2a78c0', '#5cc8f0', '#d0fbff'), '#5cc8f0'); crystal(c, x + 18, GY + 2, 14, 28, ramp('#123a6b', '#2a78c0', '#5cc8f0', '#d0fbff'), '#5cc8f0')
    ground(c, 'cobble', ramp('#12121e', '#282a3c', '#3c3f55', '#565a72', '#787c94'), S); return a, b, c
def orcs():
    a = sky(640, ['#1b1440', '#3a1f5c', '#6e2f6a', '#b04a5e', '#f08a4e', '#ffc870'])
    m = shape(50, 50, lambda d: d.ellipse((0, 0, 49, 49), 1)); a.put(m, .5 + grid(50, 50)[1] * .5, ramp('#ff9a5a', '#ffe0a0'), 430, 96, ink=False)
    for x, y, w in ((60, 30, 90), (230, 60, 120), (500, 26, 110), (380, 84, 80)): a.put(shape(w, 14, lambda d: (d.ellipse((0, 4, w - 1, 13), 1), d.ellipse((w * .2, 0, w * .6, 12), 1))), .3 + grid(w, 14)[1] * .6, ramp('#6e2f6a', '#c0567a', '#ff9a8a'), x, y, ink=False)
    b = Layer(800); ridge(b, 105, 32, ramp('#2a1840', '#3f2450', '#5c325e'), (3, 5, 11), 3); ridge(b, 138, 10, ramp('#1f1a30', '#2f2a3c', '#45403f'), (9, 17, 31), 8)
    c = Layer(1280); T = [ramp('#33201a', '#5c3a26', '#8a5c38', '#b88552'), ramp('#2a2420', '#4d4234', '#786a4c', '#a8986e')]; RED = ramp('#4a1018', '#8a1c22', '#d03c30')
    fence(c, 0, GY + 2, 128, 40)
    for i, x in enumerate((20, 260, 520, 780, 1050)): tent(c, x, GY + 2, 130, int(84 + rng.random() * 24), T[i % 2], RED); torch(c, x + 160, 112, 38)
    for x in (200, 700, 1000): crate(c, x, GY + 2, 26); barrel(c, x + 28, GY + 2, .8)
    ground(c, 'dirt', ramp('#1e1512', '#3f2d20', '#5f4730', '#836540', '#a98a5a'), ramp('#26301a', '#445226', '#6c7c34', '#98a84c')); return a, b, c
def minotaurs():
    a = sky(640, ['#070b1c', '#0d1530', '#16224a', '#243566']); a.put(shape(44, 44, lambda d: d.ellipse((0, 0, 43, 43), 1)), ball(44, 44) + .3, ramp('#8aa0d0', '#c8d8f5', '#f5faff'), 120, 24, ink=False)
    for _ in range(70): a.put(np.ones((1, 1), bool), .9, [hexc('#c8d8f5')], int(rng.integers(0, 640)), int(rng.integers(0, 90)), ink=False)
    b = Layer(800); P = ramp('#121a34', '#1c2848', '#2a3a60', '#3c5078')
    for i in range(5): x = i * 160; h = 60 + (i * 37) % 50; b.put(*(lambda q: (q[1] | True, q[0] * .9))(bricks(150, h, 25, 9)), P, x, GY - h); [b.put(np.ones((10, 16), bool), .5, P, x + k * 27, GY - h - 9) for k in range(6)]
    c = Layer(1280); S = ramp('#1a1e2e', '#323a50', '#525c74', '#78849a', '#a8b4c4'); v, mm = bricks(1280, 72, 32, 12); c.put(np.ones((72, 1280), bool), np.where(mm, v, 0), S[:4], 0, GY - 72)
    c.put(np.ones((8, 1280), bool), .75, S, 0, GY - 80)
    for x in range(0, 1280, 160): column(c, x, GY + 2, 122, 28, S); torch(c, x + 48, 100)
    for i, x in enumerate(range(70, 1280, 320)): arch(c, x, GY, 54, 66, S, ramp('#05060c', '#0d1020', '#1a2038')); banner(c, x + 168, 74, 30, 60, ramp('#3f0f1c', '#7a1a28', '#b83434'), 1)
    for x in (300, 940): rock(c, x, GY + 3, 40, 22, S); rock(c, x + 26, GY + 4, 26, 14, S)
    ground(c, 'flag', ramp('#12141f', '#2a3042', '#424a5e', '#5e687e', '#828da2'), S); return a, b, c
def dragons():
    a = sky(640, ['#12060e', '#2a0a14', '#561018', '#94241a', '#e0581f', '#ffa040']); b = Layer(800); K = ramp('#1c0a12', '#301018', '#4d1a1e'); ridge(b, 96, 34, K, (2, 5, 9), 6)
    for x in (150, 520):
        n = 70; b.put(shape(12, n, lambda d: d.polygon([(4, 0), (8, 0), (11, n), (0, n)], 1)), grid(12, n)[1], ramp('#ffe07a', '#ff8a2b', '#c2310f'), x, 74, ink=False)
    c = Layer(1280); R = ramp('#160c14', '#2c1a22', '#472a30', '#6b4242', '#98625a'); C = ramp('#7a1010', '#e0401a', '#ff9a2b', '#fff0a0')
    for x in range(0, 1280, 76): rock(c, x - 6, GY + 4, 92, int(22 + rng.random() * 40), R)
    for x in range(30, 1280, 150): spike(c, x, GY + 3, 38, int(70 + rng.random() * 50), R); spike(c, x + 28, GY + 3, 24, 46, R)
    for x in (100, 420, 760, 1090): crystal(c, x, GY + 3, 20, 44, C, '#ff6a2b'); crystal(c, x + 17, GY + 3, 13, 26, C, '#ff6a2b')
    for x in (240, 640, 940):
        for q in range(6): h = 44 - abs(q - 2) * 7; c.put(shape(20, h, lambda d: d.arc((0, 0, 34, h * 2), 180, 275, 1, 4)), .8, BONE, x + q * 13, GY + 2 - h)
        skull(c, x - 22, GY + 3, 24)
    ground(c, 'lava', ramp('#0f0a10', '#22161c', '#36242a', '#4d3438', '#6a4a4a'), R); return a, b, c

def cenarios():
    meta = {}
    for f in (rats, bugs, rotworms, trolls, orcs, minotaurs, dragons):
        L = f(); n = f.__name__; view = Image.new('RGBA', (640, H))
        for i, l in enumerate(L):
            im = Image.fromarray(l.a); view.alpha_composite(im.crop((0, 0, 640, H)))
            al = im.getchannel('A'); q = im.convert('RGB').quantize(64, dither=0).convert('RGBA'); q.putalpha(al); q.save(f'{OUT}bg-{n}-{i}.png', optimize=True)
        view.convert('RGB').save(f'{OUT}view-{n}.png'); meta[n] = L[2].lights
    open('img/cena/lights.js', 'w').write('// gerado por tools/scene_art.py\nglobalThis.LIGHTS=' + json.dumps(meta, separators=(',', ':')) + ';\n'); print('cenarios ok')
if __name__ == '__main__':
    w = sys.argv[1:]
    if not w or 'bonecos' in w: bonecos()
    if not w or 'cenarios' in w: cenarios()
