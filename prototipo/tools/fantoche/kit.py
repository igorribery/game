"""O que todos os esqueletos usam: partes com nome, encaixe e formas prontas."""
import math

import numpy as np

from ink import Cel, ramp
from puppet import place

TAU = 2 * math.pi
MOUTH = ramp("3c1026 7a2440 b8465c")
BONE = ramp("4a4034 857660 bfae8c e8dcbc fffbe8")
IRON = ramp("1c222e 454f60 7c889a b8c4d0 f0f6fa")
WOOD = ramp("2c1a10 553420 82552f b07e48 d8ac70")
GOLD = ramp("4a2a08 966012 dc9c28 ffd860 fff8c8")
LEATHER = ramp("24140e 4a2c1c 744a2c a0703f c89c62")


def oval(x, y, rx, ry, turn=0):
    c, s = math.cos(math.radians(turn)), math.sin(math.radians(turn))
    return [(x + rx * math.cos(a) * c - ry * math.sin(a) * s, y + rx * math.cos(a) * s + ry * math.sin(a) * c) for a in np.linspace(0, TAU, 11)[:-1]]


def capsule(a, b, w0, w1, swell=1.12):
    """Membro de `a` a `b`, com as larguras das pontas e a barriga do músculo."""
    a, b = np.array(a, float), np.array(b, float)
    d = (b - a) / max(np.hypot(*(b - a)), 1e-6)
    n = np.array([-d[1], d[0]])
    rows = [(a - d * w0 * .42, 0), (a + n * w0 * .42, 1), (a + (b - a) * .4 + n * (w0 * .6 + w1 * .4) / 2 * swell, 1), (b + n * w1 * .45, 1), (b + d * w1 * .4, 0),
            (b - n * w1 * .45, 1), (a + (b - a) * .4 - n * (w0 * .6 + w1 * .4) / 2 * swell, 1), (a - n * w0 * .42, 1)]
    return [tuple(p) for p, _ in rows]


def fit(part, at, turn, sx=1.0, sy=1.0):
    """Leva a parte para a cena: junta em `at`, girada `turn` graus e esticada antes do giro."""
    c, s = math.cos(math.radians(turn)), math.sin(math.radians(turn))
    m = np.array([[c, -s], [s, c]]) @ np.diag([sx, sy])
    return np.hstack([m, (np.array(at, float) - m @ part.a)[:, None]])


def eye(cel, x, y, r=5, color="ffd23c", rim="14101c", slit=False, brow=None):
    """Olho aceso, com sobrancelha zangada se `brow` tiver cor."""
    cel.blob(oval(x, y, r * 1.5, r * 1.05), ramp(f"{rim} {rim}"), 4, 0)
    cel.blob(oval(x, y, r, r * .72), ramp(f"{color} ffffff"), 6, 0, tone=-.35)
    if slit:
        cel.stroke([(x + .5, y - r * .7), (x + .5, y + r * .7)], 1.8, rim)
    if brow:
        cel.stroke([(x - r * 2, y - r * 1.7), (x, y - r * 1.3), (x + r * 1.9, y - r * .2)], 3, brow, True)


def fangs(cel, xs, y, long=8, wide=3, color="ffffff"):
    for x in xs:
        cel.facet([(x - wide, y), (x + wide, y), (x, y + long)], color, .9)


def bolt(cel, points, wide=3, color="fff6a0", glow="ffd23c"):
    """Raio em zigue-zague."""
    for w, c in ((wide * 2, glow), (wide, color)):
        for a, b in zip(points, points[1:]):
            cel.stroke([a, b], w, c)


def flame(cel, x, y, tall, wide, line=2.2, colors=("a82810", "f07820", "ffd860")):
    """Língua de fogo com a base em (x, y)."""
    for k, color in zip((1, .68, .36), colors):
        h, w = tall * k, wide * k
        cel.blob([(x - w * .5, y - h * .2), (x - w * .42, y - h * .5), (x - w * .05, y - h, 0), (x + w * .2, y - h * .62), (x + w * .5, y - h * .3), (x + w * .3, y), (x - w * .25, y)], ramp(f"{color} {color}"), 6, line if k == 1 else 0)


class Rig:
    def __init__(self, crops=None):
        self.parts, self.orbit = {}, []
        self.draw_parts()

    def add(self, name, cel, a, b, z, **more):
        self.parts[name] = cel.part(a, b, z, **more)

    def joint(self, name, end="a"):
        return getattr(self.parts[name][0], end)

    def put(self, out, name, at, turn=0, sx=1.0, sy=1.0):
        m = None
        for part in self.parts[name]:
            m = fit(part, at, turn, sx, sy)
            out.append((part, m))
        return m

    def on(self, m, name):
        """Onde fica a junta da parte `name` depois de `m`."""
        return place(m, self.joint(name))
