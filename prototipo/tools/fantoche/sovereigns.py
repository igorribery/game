"""Os bosses de elemento que têm corpo de gente, manto e cetro. Virados para a direita."""
import math

import numpy as np

from ink import Cel, ramp
from puppet import ease, keys, matrix, place

TAU = 2 * math.pi
W, H = 520, 560


class Sovereign:
    """Partes: cape, hair, skirt, torso, head, offarm, arm (braço) e fore (antebraço com o cetro)."""
    ground, middle = 524, 250
    TREE = (("cape", "torso"), ("offarm", "torso"), ("hair", "head"))

    def __init__(self, crops=None):
        self.parts = {}
        self.draw_parts()

    def add(self, name, cel, a, b, z, **more):
        self.parts[name] = cel.part(a, b, z, **more)

    def pose(self, move, t):
        s = lambda late=0, k=1: math.sin(TAU * t * k - late)
        p = dict(x=0, y=0, lean=0, nod=0, sway=0, cape=0, hair=0, off=0, arm=0, fore=0, tilt=0)
        if move == "idle":
            p.update(y=-5 - 5 * s(), lean=.8 * s(.5), nod=-1.2 * s(1), sway=1.6 * s(1.3), cape=3 * s(1.4), hair=3 * s(1.7), off=3 * s(.8), arm=2 * s(.6), fore=1.5 * s(1))
        elif move == "run":  # desliza sobre o gelo
            p.update(y=-9 - 5 * s(0, 2), lean=8 + s(0, 2), nod=-5, sway=9 + 3 * s(.8, 2), cape=15 + 5 * s(1.2, 2), hair=16 + 5 * s(1.6, 2), off=14 + 4 * s(), arm=-4, fore=-2 + 2 * s(0, 2))
        elif move == "blow":  # ergue o cetro e varre para a frente
            x, y, lean, nod, sway, cape, arm, fore, off = keys([
                (0, 0, 0, 0, 0, 0, 0, 0, 0, 0), (.2, -12, -6, -6, 4, -4, -8, -26, 4, -12), (.36, -20, -10, -10, 7, -7, -12, -52, 14, -22),
                (.5, 30, 6, 13, -7, 10, 16, 14, 40, 26), (.6, 34, 8, 15, -8, 13, 20, 20, 54, 30), (.8, 14, 2, 5, -2, 5, 9, 6, 16, 10), (1, 0, 0, 0, 0, 0, 0, 0, 0, 0)], t)
            p.update(x=x, y=y, lean=lean, nod=nod, sway=sway, cape=cape, hair=cape, arm=arm, fore=fore, off=off)
        elif move == "cast":
            k, q = ease(t / .4), s(0, 2) if t > .4 else 0
            p.update(y=-22 * k + 3 * q, lean=-4 * k, nod=-7 * k, sway=3 * k + 3 * q, cape=12 * k + 4 * q, hair=14 * k + 5 * q, arm=-52 * k + q, fore=64 * k + 2 * q, off=-46 * k + 3 * q)
        elif move == "hurt":
            k = math.sin(math.pi * t ** .6)
            p.update(x=-24 * k, y=4 * k, lean=-11 * k, nod=-10 * k, sway=7 * k, cape=16 * k, hair=18 * k, arm=16 * k, fore=20 * k, off=-24 * k)
        else:  # cai para trás, sobre o manto
            k = min(1, t / .8) ** 2
            p.update(tilt=-82 * k, x=110 * k, y=-26 * k, nod=-10 * k, cape=-14 * k, hair=24 * k, arm=30 * k, fore=20 * k, off=-30 * k, sway=-4 * k)
        return p

    def layers(self, move, t):
        p = self.pose(move, t)
        out, root = [], np.array([p["x"], p["y"]], float)

        def put(name, at, turn):
            for part in self.parts[name]:
                m = matrix(part, at, part.rest + turn)
                out.append((part, m))
            return m
        joint = lambda name: self.parts[name][0].a
        put("skirt", joint("skirt") + root, p["sway"])
        torso = put("torso", joint("torso") + root, p["lean"])
        put("cape", place(torso, joint("cape")), p["lean"] * .4 + p["cape"])
        head = put("head", place(torso, joint("head")), p["lean"] * .5 + p["nod"])
        put("hair", place(head, joint("hair")), p["lean"] * .3 + p["hair"])
        put("offarm", place(torso, joint("offarm")), p["lean"] + p["off"])
        arm = put("arm", place(torso, joint("arm")), p["lean"] + p["arm"])
        put("fore", place(arm, joint("fore")), p["lean"] + p["arm"] + p["fore"])
        return out, p["tilt"]


ROBE = ramp("0a1a40 16397a 2a68b4 58a2dc a4dcf6 eafaff")
VELVET = ramp("0a0f2c 1a2458 2f3f8c 5468bc 8ea4e0")
FURS = ramp("5a78a8 a2c0de dcecf8 ffffff")
HAIR = ramp("5d86bc 9cc6e8 d4eefc ffffff")
SKIN = ramp("4a6a9c 8cb4d8 c4e2f4 ecf8ff")
SILVER = ramp("26324e 5a6c90 a0b4d0 e4eefa ffffff")
ICE = "0f3a78 2f8fd8 8cdcff e8fcff"


class Skadryn(Sovereign):
    """A Rainha do Inverno: vestido de gelo, gola de pele, coroa de lascas e cetro com um cristal."""

    def draw_parts(self):
        cape = Cel(W, H)
        cape.blob([(214, 176), (258, 180), (262, 260), (250, 380), (226, 516, 0), (188, 494), (158, 522, 0), (128, 488), (86, 506, 0), (102, 420), (140, 320), (178, 232)], VELVET, 46, 0, fur=(104, 40, 70, .16))
        for pts in ([(222, 214), (186, 320), (150, 486)], [(236, 226), (214, 340), (196, 480)], [(204, 230), (160, 330), (112, 470)]):
            cape.stroke(pts, 4, "0d1438", True)
        for x, y in ((90, 500), (112, 494), (132, 490), (152, 506), (172, 508), (192, 494), (212, 504), (228, 508)):
            cape.shard((x, y - 16), (x - 2, y + 14), 13, 1.8, ICE)
        self.add("cape", cape, (236, 190), (170, 480), 20)

        skirt = Cel(W, H)
        skirt.blob([(214, 280), (286, 280), (300, 330), (330, 420), (352, 506), (322, 522, 0), (296, 508), (268, 526, 0), (240, 508), (210, 524, 0), (184, 506), (166, 512), (182, 420), (204, 330)], ROBE, 52, 0, fur=(92, 44, 80, .15), tone=-.06)
        skirt.blob([(244, 286), (272, 286), (288, 380), (300, 500), (268, 518, 0), (238, 500), (238, 380)], ramp("2a68b4 6cb6e6 b8e8fa f4fdff"), 26, 2, fur=(91, 40, 40, .15), tone=.05)
        for pts in ([(226, 300), (206, 400), (194, 502)], [(292, 312), (314, 410), (330, 504)], [(216, 310), (190, 420), (178, 500)]):
            skirt.stroke(pts, 4.4, "0f2a62", True)
        for x, y, tall, wide in ((176, 512, 54, 22), (200, 518, 74, 24), (228, 516, 50, 20), (310, 516, 56, 22), (336, 512, 78, 24)):
            skirt.shard((x, y), (x + (x - 256) * .1, y - tall), wide, 2.2, ICE)
        for y in (330, 374, 418, 462):
            skirt.facet([(262 + (y - 330) * .05, y - 12), (270 + (y - 330) * .05, y), (262 + (y - 330) * .05, y + 12), (254 + (y - 330) * .05, y)], "e8fcff", 1.4)
        self.add("skirt", skirt, (250, 292), (254, 500), 30)

        torso = Cel(W, H)
        torso.blob([(208, 196), (232, 176), (264, 174), (292, 196), (294, 236), (284, 268), (290, 296), (250, 306), (212, 296), (218, 262), (206, 232)], ROBE, 30, 0, fur=(90, 16, 20, .1), tone=.02)
        torso.blob([(236, 192), (272, 190), (282, 222), (268, 262), (256, 282, 0), (238, 260), (230, 222)], SILVER, 20, 2.2, tone=-.08, hard=.9)
        torso.stroke([(256, 196), (258, 230), (256, 274)], 2, "26324e")
        torso.stroke([(236, 224), (256, 236), (278, 222)], 2, "26324e")
        torso.shard((257, 236), (257, 200), 17, 2, ICE)
        torso.shard((257, 230), (257, 250), 14, 1.6, ICE)
        torso.blob([(208, 284), (250, 294), (292, 282), (294, 300), (250, 312), (208, 300)], SILVER, 9, 2.2)
        torso.facet([(252, 288), (264, 301), (252, 316), (240, 301)], "7ee0ff", 2)
        torso.facet([(252, 292), (258, 300), (250, 303), (245, 300)], "f0feff")
        self.add("torso", torso, (250, 290), (250, 180), 40)

        off = Cel(W, H)
        off.blob([(276, 196), (298, 194), (322, 226), (344, 250), (336, 270), (312, 262), (284, 234)], ROBE, 15, 0, fur=(50, 14, 14, .12), tone=-.14)
        off.blob([(326, 244), (352, 240), (362, 262), (352, 288), (326, 300, 0), (322, 268)], ROBE, 14, 2, tone=.02)
        off.blob([(346, 252), (362, 248), (374, 254), (372, 264), (356, 268)], SKIN, 8, 1.8)
        for tip in ((390, 244), (393, 254), (388, 264)):
            off.stroke([(368, 257), ((368 + tip[0]) / 2, (257 + tip[1]) / 2 - 2), tip], 5.4, "0f1c3c")
            off.stroke([(368, 257), ((368 + tip[0]) / 2, (257 + tip[1]) / 2 - 2), tip], 3, "c4e2f4")
        off.shade(.86)
        self.add("offarm", off, (286, 206), (366, 258), 32)

        hair = Cel(W, H)
        hair.blob([(262, 70), (226, 74), (204, 104), (198, 150), (184, 200), (156, 244), (128, 262, 0), (150, 274), (138, 300, 0), (176, 284), (170, 318, 0), (206, 280), (226, 224), (240, 170), (256, 120)], HAIR, 24, 0, fur=(112, 34, 70, .2), tone=.02)
        for pts in ([(230, 92), (214, 160), (186, 236), (156, 270)], [(242, 100), (230, 176), (204, 246), (182, 290)]):
            hair.stroke(pts, 3.4, "4a78b4", True)
        self.add("hair", hair, (244, 98), (170, 280), 42)

        head = Cel(W, H)
        for base, tip, wide in (((232, 76), (204, 30), 15), ((246, 68), (232, 6), 18), ((264, 64), (268, -0), 21), ((282, 68), (300, 14), 17), ((292, 76), (322, 40), 13)):
            head.shard(base, tip, wide, 2.4, ICE)
        head.blob([(246, 146), (276, 146), (282, 184), (244, 188)], SKIN, 13, 0, tone=-.2)
        head.blob([(236, 112), (240, 82), (264, 70), (290, 78), (298, 102), (302, 116), (297, 122), (297, 134), (284, 152), (268, 156), (248, 142)], SKIN, 26, 0, tone=.08)
        head.blob([(228, 104), (236, 74), (264, 62), (292, 72), (300, 92), (282, 88), (262, 92), (252, 112), (250, 140), (242, 168), (228, 148)], HAIR, 14, 2, fur=(115, 20, 26, .2))
        head.blob([(236, 78), (264, 66), (298, 78), (297, 90), (264, 80), (238, 92)], SILVER, 7, 2.2)
        head.facet([(278, 66), (287, 78), (279, 91), (271, 78)], "7ee0ff", 1.8)
        head.facet([(278, 70), (282, 77), (276, 80), (274, 77)], "f4ffff")
        head.stroke([(268, 100), (280, 100), (294, 106)], 2.6, "3a5c90", True)
        head.blob([(272, 109), (282, 104), (293, 110), (282, 115)], ramp("0a1838 14285a"), 4, 1.2)
        head.blob([(276, 109), (283, 105.5), (290, 110), (283, 113.5)], ramp("4ad4ff aef6ff ffffff"), 4, 0)
        head.stroke([(270, 107), (282, 102), (295, 108)], 2.4, "0f1c40", True)
        head.stroke([(280, 138), (288, 136), (296, 138)], 3.2, "2c4c8c", True)
        head.stroke([(300, 122), (294, 125)], 1.6, "5c84b4")
        head.stroke([(266, 118), (272, 128), (270, 136)], 1.8, "8cc8ea", True)
        head.shard((246, 136), (247, 162), 8, 1.4, ICE)
        self.add("head", head, (262, 172), (268, 80), 46)

        arm = Cel(W, H)
        arm.blob([(204, 196), (226, 184), (246, 200), (250, 232), (250, 262), (226, 268), (210, 240)], ROBE, 18, 0, fur=(80, 16, 16, .12), tone=.06)
        self.add("arm", arm, (228, 206), (236, 254), 60)

        fore = Cel(W, H)
        fore.blob([(344, 70), (352, 70), (344, 470), (336, 470)], SILVER, 5, 2.4, hard=.9)
        for y in (150, 290, 420):
            fore.blob([(334 + (290 - y) * .02, y - 6), (354 + (290 - y) * .02, y - 6), (354 + (290 - y) * .02, y + 6), (334 + (290 - y) * .02, y + 6)], SILVER, 5, 2)
        fore.shard((340, 462), (339, 500), 13, 2.2, ICE)
        for base, tip, wide in (((346, 86), (308, 48), 15), ((350, 86), (390, 48), 15), ((346, 94), (316, 88), 10), ((352, 94), (384, 88), 10)):
            fore.shard(base, tip, wide, 2.2, ICE)
        fore.shard((349, 92), (351, 0), 34, 2.6, ICE)
        fore.glow((350, 50), 70, "d8ffff", .55)
        fore.blob([(224, 250), (250, 240), (292, 248), (318, 250), (322, 272), (290, 300), (252, 324, 0), (236, 290)], ROBE, 18, 2.2, fur=(20, 16, 24, .12), tone=.08)
        fore.blob([(300, 246), (324, 246), (328, 274), (308, 284)], FURS, 9, 1.8, edge=(5, 9))
        fore.blob([(322, 250), (344, 248), (356, 256), (354, 274), (336, 278), (324, 270)], SKIN, 9, 2)
        for y in (256, 263, 270):
            fore.stroke([(336, y), (346, y - 1), (355, y + 1)], 1.5, "3a5c90")
        self.add("fore", fore, (238, 256), (344, 264), 62)

        collar = Cel(W, H)
        collar.blob([(202, 196), (216, 170), (240, 164), (262, 176), (284, 172), (300, 190), (290, 210), (262, 202), (240, 206), (216, 216)], FURS, 14, 0, fur=(150, 14, 40, .16), edge=(8, 12), tone=.06)
        self.parts["torso"] += [part for part in collar.part((250, 290), (250, 180), 64)]


SOVEREIGNS = {"skadryn": Skadryn}
