"""Bichos de quatro patas pintados por ink.py. `Quad` tem os movimentos; cada espécie só desenha as partes."""
import math

import numpy as np

from ink import Cel, ramp
from puppet import ease, keys, matrix, place

TAU = 2 * math.pi
W, H = 440, 320


class Quad:
    """Partes em `self.parts`: nome -> camadas. O corpo leva a cabeça, a cauda e as coxas; a coxa leva a canela."""
    ground, middle, thick = 282, 205, 60
    stride, leap = 1.0, 1.0
    LEGS = ("farhind", "farfront", "hind", "front")

    def __init__(self, crops=None):
        self.parts = {}
        self.draw_parts()

    def add(self, name, cel, a, b, z, **more):
        self.parts[name] = cel.part(a, b, z, **more)

    def pose(self, move, t):
        """root x, y; giro do corpo, pescoço, mandíbula, cauda; e por pata (coxa, canela)."""
        s = lambda late=0: math.sin(TAU * t - late)
        p = dict(x=0, y=0, body=0, head=0, jaw=0, tail=0, legs={name: (0, 0) for name in self.LEGS}, flat=1)
        if move == "idle":
            p.update(y=1.6 + 1.6 * s(), head=1.8 * s(.7), jaw=3 + 3 * s(1.2), tail=6 * s(.6))
        elif move == "run":  # galope: as patas de trás e da frente abrem e fecham juntas
            c = TAU * t
            reach = math.sin(c)
            p.update(x=0, y=-6 - 9 * reach, body=4.5 * math.cos(c), head=-3 - 4 * math.cos(c - .4), jaw=6, tail=8 + 12 * math.sin(c - 1.2))
            for name, late, front in (("hind", 0, 0), ("farhind", .45, 0), ("front", .2, 1), ("farfront", .65, 1)):
                swing = math.sin(c - late) * (-1 if front else 1) * 34 * self.stride
                fold = max(0, math.cos(c - late)) * (34 if front else -26)
                p["legs"][name] = (swing, fold * (1 if front else 1))
        elif move == "blow":
            x, y, body, head, jaw, front, hind = keys([
                (0, 0, 0, 0, 0, 0, 0, 0), (.2, -18, 5, 4, -8, 6, -10, 10), (.36, -30, 9, 7, -14, 24, -20, 20),
                (.44, 26, -26, -12, -4, 34, -62, 44), (.5, 62, -20, 2, 10, 30, -54, 52), (.56, 68, -8, 8, 14, 2, -34, 36),
                (.7, 40, 2, 4, 4, 4, -6, 8), (1, 0, 0, 0, 0, 0, 0, 0)], t)
            p.update(x=x, y=y * self.leap, body=body, head=head, jaw=jaw, tail=-body * 2.2)
            low = max(0, y) * 2
            p["legs"] = {"front": (front, low), "farfront": (front * 1.15 - 6, low), "hind": (hind, -low), "farhind": (hind * .85 + 5, -low)}
        elif move == "cast":  # uivo
            k = ease(t / .4)
            q = math.sin((t - .4) / .6 * TAU * 2) if t > .4 else 0
            p.update(y=3 * k, body=-6 * k, head=-34 * k + 1.5 * q, jaw=20 * k + 3 * q, tail=-10 * k + 4 * q)
            p["legs"] = {"front": (6 * k, 0), "farfront": (6 * k, 0), "hind": (6 * k, 0), "farhind": (6 * k, 0)}
        elif move == "hurt":
            k = math.sin(math.pi * t ** .6)
            p.update(x=-22 * k, y=2 * k, body=-4 * k, head=-16 * k, jaw=18 * k, tail=24 * k)
            p["legs"] = {"front": (-16 * k, 12 * k), "farfront": (-24 * k, 14 * k), "hind": (10 * k, -6 * k), "farhind": (6 * k, -4 * k)}
        else:  # as patas cedem e o corpo deita
            k = min(1, t / .75) ** 1.8
            hop = 10 * math.sin(math.pi * min(1, t / .5)) * (t < .5)
            p.update(x=-12 * k, y=self.drop * k - hop, body=3 * k, head=(26 + 8 * (1 - k)) * k, jaw=10 * k, tail=-22 * k)
            p["legs"] = {"front": (-76 * k, 6 * k), "farfront": (-66 * k, -8 * k), "hind": (62 * k, 14 * k), "farhind": (50 * k, 26 * k)}
        return p

    def layers(self, move, t):
        p = self.pose(move, t)
        out = []

        def put(name, at, turn):
            m = None
            for part in self.parts[name]:
                m = matrix(part, at, part.rest + turn)
                out.append((part, m))
            return m
        joint = lambda name: self.parts[name][0].a
        root = np.array([p["x"], p["y"]])
        body = put("body", joint("body") + root, p["body"])
        head = put("head", place(body, joint("head")), p["body"] * .4 + p["head"])
        if "jaw" in self.parts:
            put("jaw", place(head, joint("jaw")), p["body"] * .4 + p["head"] + p["jaw"])
        if "tail" in self.parts:
            put("tail", place(body, joint("tail")), p["body"] + p["tail"])
        for name in self.LEGS:
            thigh, shin = p["legs"][name]
            upper = put(name, place(body, joint(name)), p["body"] * .5 + thigh)
            put(name + "low", place(upper, joint(name + "low")), p["body"] * .5 + thigh + shin)
        return out, 0


SNOW = ramp("2c3f66 5a78a4 93b3d2 cfe0ee f6fbff ffffff")
FROST = ramp("22365c 42639a 7aa2cc b4d2ea e6f4ff")
MOUTH = ramp("3c1026 7a2440 b8465c")
NOSE = ramp("10131f 262c40 4c566e")
ICE_EYE = "7ff0ff"


def paw(cel, x, y, colors, claws="dfeaf5"):
    """Pata apoiada em `y`, com os dedos para a direita."""
    cel.blob([(x - 13, y - 14), (x + 4, y - 18), (x + 20, y - 9), (x + 24, y - 1), (x + 10, y + 1), (x - 12, y + 1)], colors, 10, line=2)
    for dx in (6, 14):
        cel.stroke([(x + dx, y - 9), (x + dx + 3, y - 1)], 1.5, "1a2440")
    for dx in (11, 18, 24):
        cel.facet([(x + dx - 2, y - 4), (x + dx + 5, y + 1), (x + dx - 2, y + 2)], claws, .8)


class Wolf(Quad):
    drop = 62

    def draw_parts(self):
        fur = (195, 17, 70, .17)
        body = Cel(W, H)
        body.blob([(92, 158), (112, 128), (160, 118), (205, 116), (246, 92), (284, 82), (318, 118), (322, 164), (300, 206), (262, 212), (214, 202), (164, 196), (120, 206), (94, 188)],
                  SNOW, 44, 0, fur=(188, 19, 150, .16), edge=(9, 15), tone=.06)
        body.blob([(262, 92), (300, 98), (322, 140), (312, 186), (288, 216), (262, 196), (246, 150)], SNOW, 26, 0, fur=(112, 24, 60, .2), edge=(11, 14), tone=.2)
        body.blob([(118, 128), (170, 117), (228, 108), (262, 92), (252, 116), (200, 134), (140, 142)], FROST, 14, 0, fur=(190, 20, 50, .2), edge=(5, 12), tone=-.05)
        for base, tip, wide in (((196, 124), (178, 92), 15), ((222, 118), (208, 78), 18), ((248, 106), (240, 70), 15)):  # lascas de gelo na cernelha
            body.shard(base, tip, wide, 2)
        self.add("body", body, (200, 172), (300, 172), 40)

        head = Cel(W, H)
        head.blob([(306, 78), (312, 30, 0), (332, 66)], FROST, 9, 2.2, tone=-.12)
        head.blob([(262, 128), (264, 92), (286, 68), (316, 60), (338, 72), (352, 90), (384, 98), (398, 108), (394, 120), (362, 127), (334, 132), (318, 156), (290, 164), (270, 152)],
                  SNOW, 30, 0, fur=(165, 14, 55, .15), edge=None, tone=.1)
        head.blob([(262, 100), (290, 104), (316, 128), (318, 152), (298, 172), (270, 164), (252, 136)], SNOW, 20, 0, fur=(140, 22, 40, .2), edge=(12, 13), tone=.16)
        head.blob([(276, 74), (308, 58), (336, 70), (352, 90), (380, 98), (352, 102), (330, 94), (306, 88), (284, 92)], FROST, 12, 0, fur=(185, 12, 24, .16), tone=.02)
        head.blob([(276, 82), (274, 26, 0), (308, 62)], FROST, 12, 2.4, fur=(80, 14, 10, .15))
        head.blob([(283, 74), (280, 42, 0), (299, 64)], ramp("3a3d6a 6e6f9c a7a5c4"), 8, 0)
        head.blob([(384, 96), (400, 100), (403, 109), (392, 113), (384, 106)], NOSE, 7, 1.4)
        head.stroke([(340, 124), (362, 124), (394, 118)], 2, "1a1626")
        head.blob([(322, 91), (334, 85), (347, 93), (336, 99)], ramp("101c3a 182a52"), 4, 1.5)
        head.blob([(327, 91), (335, 88), (343, 93), (335, 97)], ramp("35b8e8 7ff0ff e8ffff"), 5, 0)
        head.stroke([(336, 89), (336, 96)], 2, "0a1430")
        head.stroke([(314, 84), (330, 83), (348, 92)], 3.4, "1c2c52", True)
        for x, long in ((388, 12), (372, 8), (356, 7)):
            head.facet([(x - 3.5, 120), (x + 3.5, 119), (x, 120 + long)], "ffffff", 1)
        self.add("head", head, (280, 130), (380, 110), 44)

        jaw = Cel(W, H)
        jaw.blob([(322, 120), (352, 122), (388, 122), (384, 132), (356, 141), (326, 142), (314, 130)], SNOW, 10, 0, fur=(180, 9, 10, .14))
        jaw.blob([(330, 119), (360, 121), (384, 121), (378, 128), (350, 131), (332, 129)], MOUTH, 7, 0)
        for x in (380, 366, 354):
            jaw.facet([(x - 3, 124), (x + 3, 124), (x, 115)], "ffffff", .9)
        self.add("jaw", jaw, (326, 126), (380, 126), 43)

        tail = Cel(W, H)
        tail.blob([(108, 142), (84, 128), (52, 134), (22, 160), (6, 196, 0), (34, 200), (66, 186), (98, 170)], SNOW, 24, 0, fur=(155, 20, 60, .19), edge=(12, 14))
        tail.blob([(36, 156), (18, 172), (4, 200, 0), (32, 198), (46, 180)], FROST, 12, 0, fur=(140, 14, 20, .2), edge=(7, 10))
        self.add("tail", tail, (104, 152), (30, 180), 38)

        self.legs(SNOW, fur)

    def legs(self, colors, fur, wide=1.0, spots=None, back=0, tuft=6):
        """As quatro patas. `back` empurra as de trás para a frente, em corpo mais curto; `spots(cel, x, y)` pinta manchas."""
        w = wide
        for name, dx, z, tone in (("farhind", 26 + back, 20, -.2), ("hind", back, 50, .04)):
            high = Cel(W, H)
            high.blob([(96 + dx, 168), (116 + dx, 144), (146 + dx, 148), (160 + dx, 178), (150 + dx, 214), (134 + dx, 232), (114 + dx, 226), (98 + dx, 200)], colors, 26, 0, fur=fur, edge=(tuft, 13), tone=tone)
            low = Cel(W, H)
            low.blob([(116 + dx, 208), (150 + dx, 208), (142 + dx, 232), (128 + dx, 252), (128 + dx, 274), (106 + dx, 276), (100 + dx, 250), (108 + dx, 232)], colors, 14 * w, 0, fur=(100, 12, 16, .15), tone=tone)
            paw(low, 112 + dx, 281, colors)
            if spots:
                spots(high, 122 + dx, 184), spots(low, 118 + dx, 240)
            self.pair(name, high, low, (128 + dx, 176), (132 + dx, 218), (112 + dx, 276), z)
        for name, dx, z, tone in (("farfront", 28, 22, -.2), ("front", 0, 52, .04)):
            high = Cel(W, H)
            high.blob([(244 + dx, 158), (266 + dx, 144), (290 + dx, 160), (290 + dx, 194), (280 + dx, 226), (256 + dx, 226), (246 + dx, 194)], colors, 22, 0, fur=(105, 16, 30, .17), edge=(tuft - 1, 12), tone=tone)
            low = Cel(W, H)
            low.blob([(254 + dx, 206), (284 + dx, 206), (280 + dx, 240), (278 + dx, 274), (256 + dx, 276), (256 + dx, 240)], colors, 13 * w, 0, fur=(95, 12, 14, .15), tone=tone)
            paw(low, 264 + dx, 281, colors)
            if spots:
                spots(high, 266 + dx, 180), spots(low, 266 + dx, 238)
            self.pair(name, high, low, (268 + dx, 168), (268 + dx, 216), (266 + dx, 276), z)

    def pair(self, name, high, low, hip, knee, foot, z):
        if z < 40:
            high.shade(.8), low.shade(.8)
        self.add(name, high, hip, knee, z)
        self.add(name + "low", low, knee, foot, z)


LYNX = ramp("2a3350 57688f 95a9c6 ccd9e6 f3f6fa ffffff")
SPOT = ramp("1c2440 333f63 4d5c85")


class Lynx(Wolf):
    """Corpo curto e alto atrás, suíças compridas, pincéis nas orelhas e pintas escuras."""
    drop, leap = 62, 1.5

    def draw_parts(self):
        fur = (195, 11, 60, .13)

        def spots(cel, x, y, many=((-10, -14), (8, -8), (-6, 6), (12, 14))):
            for i, (dx, dy) in enumerate(many):
                r = 4.6 - i % 3
                cel.blob([(x + dx - r, y + dy), (x + dx, y + dy - r * .7), (x + dx + r, y + dy + 1), (x + dx, y + dy + r * .8)], SPOT, 5, 0, inside=True)
        body = Cel(W, H)
        body.blob([(118, 150), (138, 118), (176, 112), (214, 122), (248, 112), (280, 96), (308, 120), (312, 164), (292, 198), (256, 204), (212, 192), (172, 194), (138, 206), (118, 184)], LYNX, 42, 0, fur=fur, edge=(5, 12), tone=.04)
        body.blob([(270, 108), (300, 112), (314, 150), (300, 190), (274, 198), (258, 168)], LYNX, 22, 0, fur=(110, 18, 40, .17), edge=(9, 13), tone=.18)
        spots(body, 190, 146, ((-34, -18), (-14, -24), (8, -20), (28, -14), (48, -24), (-24, -2), (0, -4), (24, 4), (44, -4), (-6, 14), (16, 22)))
        self.add("body", body, (208, 168), (300, 168), 40)

        head = Cel(W, H)
        head.blob([(322, 72), (338, 34, 0), (346, 70)], LYNX, 8, 2.2, tone=-.2)
        head.blob([(334, 40), (342, 16, 0), (342, 42)], SPOT, 4, 1.4)
        head.blob([(276, 118), (276, 88), (296, 66), (324, 60), (350, 70), (364, 92), (376, 104), (374, 122), (356, 130), (334, 134), (316, 150), (290, 146)], LYNX, 30, 0, fur=(165, 10, 40, .13), tone=.08)
        head.blob([(278, 112), (302, 108), (326, 124), (330, 144), (320, 186, 0), (304, 164), (286, 184, 0), (276, 150)], LYNX, 18, 0, fur=(104, 22, 34, .2), edge=(7, 11), tone=.2)
        head.stroke([(292, 116), (304, 134), (306, 156)], 4, "333f63", True)
        head.stroke([(308, 112), (318, 128), (320, 146)], 3.4, "333f63", True)
        head.blob([(292, 78), (296, 30, 0), (322, 62)], LYNX, 12, 2.4, fur=(80, 12, 8, .15))
        head.blob([(298, 70), (300, 44, 0), (314, 62)], ramp("4a3d5e 8a7694 c0aabc"), 7, 0)
        head.blob([(289, 42), (290, 2, 0), (302, 36)], SPOT, 5, 1.6)
        head.blob([(346, 104), (366, 100), (378, 110), (374, 124), (352, 128), (340, 118)], LYNX, 12, 0, tone=.24)
        head.blob([(367, 98), (377, 99), (377, 105), (371, 107)], ramp("3a2436 6e4860 a87c90"), 4, 1)
        head.stroke([(371, 107), (368, 116), (346, 121)], 1.8, "1a1626")
        head.blob([(334, 90), (347, 82), (360, 91), (348, 99)], ramp("101c3a 182a52"), 4, 1.4)
        head.blob([(338, 90), (347, 85), (356, 91), (348, 96)], ramp("d08a18 ffd23c fff6b0"), 5, 0)
        head.stroke([(349, 85), (349, 96)], 2.6, "0a1430")
        head.stroke([(326, 80), (344, 80), (362, 92)], 3, "24304f", True)
        for y in (78, 70):
            head.stroke([(326, y - 4), (334, y), (340, y - 2)], 2.4, "4d5c85", True)
        for dy in (-3, 2, 7):
            head.stroke([(358, 114 + dy * .4), (344, 118 + dy), (322, 118 + dy * 2.4)], 1, "ffffff", True)
        head.facet([(362, 119), (368, 118), (366, 131)], "ffffff", 1)
        self.add("head", head, (288, 126), (370, 110), 44)

        jaw = Cel(W, H)
        jaw.blob([(332, 120), (352, 122), (370, 120), (368, 130), (350, 138), (332, 136)], LYNX, 9, 0, tone=.1)
        jaw.blob([(336, 119), (352, 121), (367, 119), (362, 126), (346, 129)], MOUTH, 6, 0)
        jaw.facet([(360, 123), (365, 122), (363, 113)], "ffffff", .9)
        self.add("jaw", jaw, (332, 124), (368, 124), 43)

        tail = Cel(W, H)
        tail.blob([(134, 134), (112, 116), (90, 112), (80, 128), (94, 146), (120, 156)], LYNX, 14, 0, fur=(195, 12, 20, .16), edge=(6, 10))
        tail.blob([(98, 114), (84, 110), (76, 124), (88, 140), (98, 136)], SPOT, 9, 0, edge=(5, 9))
        self.add("tail", tail, (130, 146), (88, 124), 38)
        self.legs(LYNX, fur, 1.15, spots, back=22, tuft=4)


QUADS = {"wolf": Wolf, "lynx": Lynx}
