"""Pinta criaturas novas no traço do projeto: contorno escuro, cor em degraus e volume.

Cada parte do corpo é uma `Cel`: manchas (`blob`) desenhadas uma sobre a outra, com pontos à mão. `part()` entrega
a parte pronta para o esqueleto, separada em contorno e miolo: num mesmo grupo todos os contornos ficam atrás de
todos os miolos, e as juntas não mostram emenda.
"""
import math

import cv2
import numpy as np

from puppet import Part

SS = 3  # pontos pintados por ponto do desenho
PAD = 40  # folga em volta de cada parte, para o contorno não ser cortado
INK = (26, 14, 12)  # BGR
LIGHT = np.array([.34, -.72, .6]) / np.linalg.norm([.34, -.72, .6])


def ramp(text):
    """Do escuro ao claro, em BGR."""
    return np.array([[int(c[i:i + 2], 16) for i in (4, 2, 0)] for c in text.split()], np.float32)


def curve(points, closed=True, steps=10):
    """Curva que passa pelos pontos. Um terceiro valor 0 faz do ponto uma quina."""
    n = len(points)
    at = np.array([p[:2] for p in points], float)
    sharp = [len(p) > 2 and p[2] == 0 for p in points]
    out = []
    for i in range(n if closed else n - 1):
        j = (i + 1) % n
        before, after = (i - 1) % n if closed else max(0, i - 1), (j + 1) % n if closed else min(n - 1, j + 1)
        span = np.hypot(*(at[j] - at[i]))

        def slope(k, a, b):
            if sharp[k]:
                return at[j] - at[i]
            d = at[b] - at[a]
            return d / max(np.hypot(*d), 1e-6) * span
        m1, m2 = slope(i, before, j), slope(j, i, after)
        u = np.arange(steps)[:, None] / steps
        out.append((2 * u ** 3 - 3 * u ** 2 + 1) * at[i] + (u ** 3 - 2 * u ** 2 + u) * m1 + (3 * u ** 2 - 2 * u ** 3) * at[j] + (u ** 3 - u ** 2) * m2)
    if not closed:
        out.append(at[-1:])
    return np.vstack(out)


def shaggy(line, long, wide, seed=1, lean=.7):
    """Pelo na borda: tufos pontudos, inclinados no sentido em que a linha corre."""
    rng = np.random.default_rng(seed)
    step = np.hypot(*np.diff(np.vstack([line, line[:1]]), axis=0).T)
    walk = np.concatenate([[0], np.cumsum(step)])
    ring = np.vstack([line, line[:1]])
    at = lambda d: np.array([np.interp(d % walk[-1], walk, ring[:, k]) for k in (0, 1)])
    turn = np.sign(np.sum(ring[:-1, 0] * ring[1:, 1] - ring[1:, 0] * ring[:-1, 1]))
    out, d = [], 0
    while d < walk[-1] - wide * .4:
        w = wide * rng.uniform(.7, 1.3)
        a, b = at(d), at(min(d + w, walk[-1] - 1e-3))
        run = b - a
        normal = np.array([run[1], -run[0]]) * turn / max(np.hypot(*run), 1e-6)
        out += [a, a + run * .55 + normal * long * .35, a + run * (.5 + lean) + normal * long * rng.uniform(.6, 1.15)]
        d += w
    return np.array(out)


class Cel:
    def __init__(self, width, height):
        self.size = (width, height)
        self.pic = np.zeros((height * SS, width * SS, 4), np.float32)

    def mask(self, line):
        out = np.zeros(self.pic.shape[:2], np.uint8)
        cv2.fillPoly(out, [np.round(np.asarray(line) * SS * 16).astype(np.int32)], 255, cv2.LINE_AA, 4)
        return out.astype(np.float32) / 255

    def over(self, color, mask):
        x, y, w, h = cv2.boundingRect((mask > 0).astype(np.uint8))
        spot = (slice(y, y + h), slice(x, x + w))
        pic, mask, color = self.pic[spot], mask[spot], np.asarray(color, np.float32)
        a = mask[..., None]
        pic[..., :3] = pic[..., :3] * (1 - a) + (color[spot] if color.ndim == 3 else color) * a
        pic[..., 3] = np.maximum(pic[..., 3], mask * 255)

    def blob(self, points, colors, puff=22, line=2.4, fur=None, edge=None, tone=0, hard=.75, closed=True, inside=False, marks=()):
        """Mancha com volume. `fur`: (ângulo, tamanho, quantos, força) dos fios pintados; `edge`: (tamanho, largura) dos
        tufos da borda; `line`: grossura do contorno, 0 sem; `inside`: só pinta por cima do que já existe na parte."""
        shape = np.asarray(points, float) if len(points) > 60 else curve(points, closed)
        if edge:
            shape = shaggy(shape, *edge, seed=len(points))
        whole, box = self.pic, self.around(shape, line + 4)
        self.pic = whole[box]  # pinta só no pedaço em volta da mancha: bem mais rápido que na folha toda
        corner = np.array([box[1].start, box[0].start]) / SS
        self.fill(shape - corner, colors, puff, line, fur, tone, hard, inside, [(curve(area) - corner, more) for area, more in marks], len(points) + int(points[0][0]))
        self.pic = whole
        return shape

    def around(self, shape, room):
        """O pedaço da folha que a mancha ocupa, com folga."""
        low = np.maximum(0, np.floor((shape.min(0) - room) * SS)).astype(int)
        high = np.ceil((shape.max(0) + room) * SS).astype(int)
        return slice(low[1], high[1]), slice(low[0], high[0])

    def fill(self, shape, colors, puff, line, fur, tone, hard, inside, marks, seed):
        mask = self.mask(shape)
        if inside:
            mask = np.minimum(mask, self.pic[..., 3] / 255)
        solid = (mask > .5).astype(np.uint8)
        deep = cv2.distanceTransform(np.pad(solid, 1), cv2.DIST_L2, 5)[1:-1, 1:-1] / SS
        far = np.clip(deep / puff, 0, 1)
        tall = cv2.GaussianBlur(np.sqrt(1 - (1 - far) ** 2) * puff, (0, 0), puff * .16 * SS)
        gy, gx = np.gradient(tall * SS)
        up = 1 / np.sqrt(gx ** 2 + gy ** 2 + 1)
        lit = (-gx * LIGHT[0] - gy * LIGHT[1] + LIGHT[2]) * up
        value = .1 + .74 * np.clip(lit, 0, 1) + tone
        if fur:
            value += self.strands(solid, *fur, seed=seed)
        for area, more in marks:
            value += cv2.GaussianBlur(self.mask(area), (0, 0), 1.2 * SS) * more
        if line:
            wide = int(round(line * SS)) * 2 + 1
            ring = cv2.dilate(mask, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (wide, wide)))
            if inside:
                ring = np.minimum(ring, self.pic[..., 3] / 255)
            self.over(INK, ring)
        self.over(self.toned(value, colors, hard), mask)

    @staticmethod
    def toned(value, colors, hard):
        """Luz de 0 a 1 em degraus de cor, com a passagem um pouco macia."""
        steps = len(colors) - 1
        at = np.clip(value, 0, .9999) * steps
        low = np.floor(at)
        part = at - low
        part = part * (1 - hard) + hard * np.clip((part - .5) * 5 + .5, 0, 1)
        low = low.astype(int)
        return colors[low] + (colors[low + 1] - colors[low]) * part[..., None]

    def strands(self, solid, angle, long, count, force, seed=0):
        rng = np.random.default_rng(seed)
        out = np.zeros(solid.shape, np.float32)
        ys, xs = np.nonzero(solid)
        if not len(xs):
            return out
        for i in rng.integers(0, len(xs), count):
            t = math.radians(angle + rng.uniform(-16, 16))
            size = long * rng.uniform(.6, 1.3) * SS
            a = np.array([xs[i], ys[i]], float)
            d = np.array([math.cos(t), math.sin(t)])
            bow = np.array([-d[1], d[0]]) * size * .16
            w = 1.1 * SS * rng.uniform(.7, 1.3)
            side = np.array([-d[1], d[0]]) * w
            leaf = np.array([a - side, a + d * size * .5 + bow, a + d * size, a + d * size * .45 + bow + side, a + side])
            cv2.fillPoly(out, [np.round(leaf * 16).astype(np.int32)], float(force * rng.choice((-1, 1)) * rng.uniform(.5, 1)), cv2.LINE_AA, 4)
        return out

    def facet(self, points, color, line=0):
        """Face reta de cor lisa: gelo, cristal, metal."""
        mask = self.mask(points)
        if line:
            wide = int(round(line * SS)) * 2 + 1
            self.over(INK, cv2.dilate(mask, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (wide, wide))))
        self.over(ramp(color)[0], mask)

    def shard(self, base, tip, wide, line=2.2, colors="0f3a78 2f7fc8 7cc8f0 d8f6ff"):
        """Lasca de gelo da base à ponta, com três faces."""
        a, b = np.array(base, float), np.array(tip, float)
        d = (b - a) / np.hypot(*(b - a))
        n = np.array([-d[1], d[0]]) * wide / 2
        if n[0] < 0:
            n = -n
        k = a + (b - a) * .3
        deep, mid, soft, shine = colors.split()
        self.facet([a - n * .6, k - n, b, k + n, a + n * .6], mid, line)
        self.facet([a - n * .6, k - n, b, k - n * .25, a - n * .1], deep)
        self.facet([a + n * .2, k + n * .35, b, k + n, a + n * .6], soft)
        self.facet([k + n * .45, k + n * .7, a + (b - a) * .74 + n * .16], shine)

    def stroke(self, points, wide, color, taper=False):
        """Risco à mão livre; `taper` afina as pontas."""
        line = curve(points, closed=False)
        out = np.zeros(self.pic.shape[:2], np.uint8)
        n = len(line)
        for i in range(n - 1):
            w = wide * (math.sin(math.pi * (i + .5) / n) ** .6 if taper else 1)
            cv2.line(out, *(tuple(int(v) for v in np.round(p * SS * 16)) for p in (line[i], line[i + 1])), 255, max(1, round(w * SS)), cv2.LINE_AA, 4)
        self.over(ramp(color)[0], out.astype(np.float32) / 255)

    def glow(self, center, radius, color, force=.8):
        """Luz só sobre o que já está pintado."""
        ys, xs = np.mgrid[0:self.pic.shape[0], 0:self.pic.shape[1]] / SS
        k = np.clip(1 - np.hypot(xs - center[0], ys - center[1]) / radius, 0, 1) ** 1.6 * force
        a = (k * (self.pic[..., 3] > 0))[..., None]
        self.pic[..., :3] = self.pic[..., :3] * (1 - a) + ramp(color)[0] * a

    def shade(self, k):
        """Escurece: o que fica do outro lado do corpo."""
        self.pic[..., :3] *= k
        return self

    def part(self, a, b, z, line=3.2, alpha=1.0):
        """Duas camadas com o mesmo osso: o contorno, em `z`, e o miolo, logo acima do grupo."""
        w, h = self.size
        fill = cv2.resize(self.premultiplied(), (w, h), interpolation=cv2.INTER_AREA)
        fill = cv2.copyMakeBorder(fill, PAD, PAD, PAD, PAD, cv2.BORDER_CONSTANT)
        solid = fill[..., 3] / 255
        if line:
            wide = int(round(line)) * 2 + 1
            solid = cv2.dilate(solid, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (wide, wide)))
        out = []
        for z_, layer in ((z, np.dstack([np.repeat(solid[..., None], 3, 2) * INK, solid * 255])), (z + .5, fill)):
            if z_ == z and not line:
                continue
            part = Part(np.zeros((2, 2, 4), np.uint8), [(0, 0), (1, 0), (1, 1)], np.array(a) + PAD, np.array(b) + PAD, z_)
            part.image = (layer * alpha).astype(np.float32)
            out.append(part)
        return out

    def premultiplied(self):
        out = self.pic.copy()
        out[..., :3] *= out[..., 3:] / 255
        return out
