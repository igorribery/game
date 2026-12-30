"""Criaturas que flutuam: um corpo que ondula, duas mãos soltas e pedaços girando em volta."""
import math

import numpy as np

from ink import Cel, ramp
from puppet import ease, keys, matrix, place

TAU = 2 * math.pi
W, H = 360, 360


class Floater:
    """Partes: tail (a ponta que ondula), body, head, near e far (mãos) e as de `orbit`."""
    ground, middle = 336, 178
    drop = 74

    def __init__(self, crops=None):
        self.parts, self.orbit = {}, []
        self.draw_parts()

    def add(self, name, cel, a, b, z, **more):
        self.parts[name] = cel.part(a, b, z, **more)

    def layers(self, move, t):
        s = lambda late=0, k=1: math.sin(TAU * t * k - late)
        x, y, lean, nod, wave = 0, 0, 0, 0, 0
        near, far, spin, wide, sink = np.zeros(3), np.zeros(3), t if move in ("idle", "run") else 0, 1.0, 0.0
        if move == "idle":
            y, lean, nod, wave = 7 * s(), 1.5 * s(.6), 2 * s(1), 7 * s(1.2)
            near, far = np.array([3 * s(.9), 5 * s(.7), 5 * s(1.1)]), np.array([-3 * s(.5), 5 * s(1.5), 5 * s(1.8)])
        elif move == "run":
            y, lean, nod, wave = 8 * s(), 15 + 2 * s(.4), -9 + 2 * s(1), 24 + 9 * s(1.2, 2)
            near, far = np.array([-10, 8 + 6 * s(.8), 24]), np.array([-16, 6 + 6 * s(1.8), 20])
        elif move == "blow":
            x, y, lean, nod, wave, nx, ny, na, wide = keys([
                (0, 0, 0, 0, 0, 0, 0, 0, 0, 1), (.2, -10, -6, -8, 4, -8, -30, -26, -30, .85), (.36, -18, -8, -13, 7, -14, -52, -44, -62, .7),
                (.5, 34, 6, 16, -7, 18, 66, 10, 34, 1.25), (.6, 38, 8, 18, -8, 22, 68, 18, 44, 1.3), (1, 0, 0, 0, 0, 0, 0, 0, 0, 1)], t)
            near, far = np.array([nx, ny, na]), np.array([-nx * .3, ny * .4, na * .3])
        elif move == "cast":
            k, q = ease(t / .4), s(0, 2) if t > .4 else 0
            y, lean, nod, wave, wide = -12 * k + 2 * q, -5 * k, -8 * k, -6 * k + 4 * q, 1 + .35 * k
            near, far = np.array([14, -58, -48]) * k + [0, 3 * q, 3 * q], np.array([-4, -62, -34]) * k + [0, -3 * q, 3 * q]
            spin = .5 * k + max(0, t - .4) / .6
        elif move == "hurt":
            k = math.sin(math.pi * t ** .6)
            x, y, lean, nod, wave, wide = -24 * k, -5 * k, -15 * k, -14 * k, 14 * k, 1 + .3 * k
            near, far = np.array([-8, -14, -30]) * k, np.array([10, -10, -20]) * k
        else:  # perde a força, afunda e os pedaços caem em volta
            sink = min(1, t / .85) ** 2
            y, lean, nod, wave, wide = self.drop * sink, -30 * sink, 26 * sink, -46 * sink, 1 + .25 * sink
            near, far = np.array([24, 58, 70]) * sink, np.array([-34, 62, -60]) * sink
        root = np.array([x, y], float)
        out = []

        def put(name, at, turn):
            for part in self.parts[name]:
                m = matrix(part, at, part.rest + turn)
                out.append((part, m))
            return m
        joint = lambda name: self.parts[name][0].a
        body = put("body", joint("body") + root, lean)
        put("head", place(body, joint("head")), lean * .5 + nod)
        put("tail", place(body, joint("tail")), lean + wave)
        for name, (dx, dy, turn) in (("near", near), ("far", far)):
            put(name, place(body, joint(name)) + [dx, dy], turn)
        heart = place(body, joint("body"))
        for i, name in enumerate(self.orbit):  # giram em volta do peito, por trás e pela frente
            a = TAU * (spin + i / len(self.orbit))
            part = self.parts[name]
            at = heart + np.array([math.cos(a) * 92 * wide, math.sin(a) * 24 * wide - 6])
            at = at * (1 - sink) + (np.array([self.middle + (i - (len(self.orbit) - 1) / 2) * 52, self.ground - 6]) * sink)
            for piece in part:
                import copy
                other = copy.copy(piece)
                other.z = (20 if math.sin(a) < 0 else 70) + piece.z % 1
                out.append((other, matrix(piece, at, piece.rest + 12 * math.sin(a + i) + 80 * sink)))
        return out, 0


ICE = ramp("0c2a5e 1f62a8 4aa6dc 96dcf8 dcf8ff ffffff")
DEEP = ramp("08152e 122c58 1f4a86 3474b8")


class IceSpirit(Floater):
    """Manto de neve e gelo com um rosto de máscara, coroa de lascas e mãos de cristal."""

    def draw_parts(self):
        tail = Cel(W, H)
        tail.blob([(134, 226), (222, 226), (216, 262), (190, 284), (166, 300), (134, 326, 0), (140, 298), (128, 272)], ICE, 24, 0, fur=(120, 26, 40, .2), edge=(9, 16), tone=-.06)
        tail.blob([(160, 236), (206, 234), (192, 262), (168, 278), (152, 296, 0), (156, 262)], ICE, 14, 0, fur=(120, 24, 20, .2), tone=.16)
        self.add("tail", tail, (178, 236), (150, 310), 38)

        body = Cel(W, H)
        body.blob([(124, 152), (150, 124), (182, 118), (214, 128), (236, 156), (232, 196), (224, 240), (200, 254, 0), (184, 238), (166, 258, 0), (152, 238), (130, 248, 0), (124, 204)], ICE, 34, 0, fur=(98, 28, 70, .18), edge=(6, 15), tone=-.04)
        body.blob([(168, 150), (204, 146), (212, 186), (198, 226), (182, 238, 0), (170, 206)], DEEP, 20, 2, fur=(94, 20, 18, .15))
        body.shard((188, 214), (190, 152), 26, 2)
        body.glow((190, 184), 40, "c8ffff", .75)
        for base, tip, wide in (((138, 156), (92, 112), 20), ((150, 142), (118, 86), 20), ((222, 146), (254, 96), 18), ((232, 158), (276, 126), 16)):
            body.shard(base, tip, wide, 2.2)
        body.blob([(134, 148), (160, 134), (190, 142), (218, 134), (238, 152), (214, 166), (188, 160), (156, 168)], ramp("5f8fc4 a8d0ec e4f6ff ffffff"), 13, 0, fur=(170, 14, 30, .16), edge=(8, 12), tone=.1)
        self.add("body", body, (182, 186), (182, 120), 40)

        head = Cel(W, H)
        for base, tip, wide in (((166, 82), (138, 36), 15), ((178, 72), (166, 14), 17), ((194, 70), (198, 4), 18), ((210, 74), (228, 24), 16)):
            head.shard(base, tip, wide, 2.2)
        head.blob([(152, 108), (156, 78), (182, 64), (212, 70), (228, 94), (226, 116), (210, 142), (194, 150, 0), (172, 142)], DEEP, 22, 0)
        head.blob([(172, 100), (180, 78), (206, 76), (226, 92), (228, 112), (214, 136), (200, 146, 0), (186, 132)], ICE, 20, 2, tone=.12, hard=.9)
        head.facet([(200, 78), (212, 80), (208, 104), (202, 104)], "ffffff")
        for eye, brow in ((((190, 100), (204, 106), (200, 114), (188, 110)), ((184, 94), (206, 103))), (((214, 106), (226, 99), (226, 109), (216, 114)), ((212, 103), (230, 93)))):
            head.blob(eye, ramp("06122c 0c2148"), 4, 1.6)
            cx, cy = np.mean(np.array(eye), 0)
            head.blob([(cx - 4, cy), (cx, cy - 3), (cx + 4, cy), (cx, cy + 3)], ramp("9ff6ff e8ffff ffffff"), 4, 0)
            head.stroke([brow[0], ((brow[0][0] + brow[1][0]) / 2, (brow[0][1] + brow[1][1]) / 2 + 1), brow[1]], 3, "123266")
        head.blob([(200, 124), (210, 121), (219, 123), (212, 134)], ramp("06122c 14386e"), 4, 1.2)
        for x in (205, 213):
            head.facet([(x - 2, 122), (x + 2, 122), (x, 128)], "ffffff")
        head.stroke([(186, 82), (182, 92), (186, 98)], 1.6, "2a78b8")
        self.add("head", head, (188, 134), (196, 60), 46)

        for name, x, z in (("far", 128, 30), ("near", 246, 60)):
            hand = Cel(W, H)
            for tip, wide in (((x + 40, 176), 10), ((x + 44, 192), 11), ((x + 38, 208), 10), ((x + 22, 166), 9)):
                hand.shard((x + 6, 194), tip, wide, 1.8)
            hand.blob([(x - 16, 188), (x - 2, 176), (x + 16, 182), (x + 20, 198), (x + 8, 210), (x - 12, 206)], ICE, 13, 2, hard=.9)
            hand.shard((x - 8, 200), (x - 30, 184), 13, 2)
            if z < 40:
                hand.shade(.72)
            self.add(name, hand, (x, 194), (x + 40, 194), z)
        for i, tall in enumerate((34, 26, 30, 22)):
            bit = Cel(W, H)
            bit.shard((180, 180 + tall * .5), (180, 180 - tall * .5), tall * .42, 0)
            bit.shard((180, 178 + tall * .3), (180, 180 + tall * .8), tall * .36, 0)
            self.add(f"bit{i}", bit, (180, 180), (200, 180), 70)
            self.orbit.append(f"bit{i}")


FLOATERS = {"iceSpirit": IceSpirit}
