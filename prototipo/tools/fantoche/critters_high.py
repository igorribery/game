"""Insetos, aves e corpos compridos das masmorras do nível 50 em diante. Mesmos esqueletos de critters.py."""
import math

import numpy as np

from critters import Bug, Flyer, Serpent
from ink import ramp
from kit import BONE, GOLD, MOUTH, TAU, bolt, capsule, eye, fangs, flame, oval


# ---------- muitas pernas ----------
class AbyssCrab(Bug):
    shell = ramp("0c2040 184470 2c74a0 58acc8 a8e4ec")
    leg_color, leg_wide = ramp("2c1030 5c2450 90407c c878ac"), (17, 12, 6)
    legs = [((170, 236), (106, 206), (80, 298)), ((204, 244), (158, 238), (134, 298)), ((256, 244), (292, 240), (308, 298)), ((282, 236), (340, 214), (360, 298))]
    neck, heart, lying, far = (292, 214), (222, 222), 62, (10, -12)

    def body(self, c):
        c.blob([(128, 232), (146, 180), (200, 152), (262, 156), (308, 188), (316, 232), (270, 256), (200, 262), (148, 254)], self.shell, 46, 2.4, fur=(20, 6, 60, .12))
        for x, y, h in ((168, 176, 34), (212, 158, 46), (258, 162, 36)):
            c.shard((x, y + 14), (x - 12, y - h), 22, 2.2, "2c1030 5c2450 c878ac f8d0f0")
        for x, y in ((186, 210), (230, 200), (272, 214)):
            c.blob(oval(x, y, 9, 8), ramp("40e0c0 e0fff8"), 7, 1.8)

    def head(self, c):
        for x, y in ((298, 186), (322, 190)):
            c.stroke([(x - 6, y + 24), (x, y)], 9, "1a0e0c"), c.stroke([(x - 6, y + 24), (x, y)], 5, "58acc8")
            c.blob(oval(x, y, 9, 10), ramp("101018 40e0c0 ffffff"), 9, 2)
        claw = ramp("2c1030 5c2450 90407c c878ac f8d0f0")
        c.blob(capsule((296, 232), (340, 220), 26, 22), claw, 12, 2)
        c.blob([(330, 222), (340, 182), (376, 166), (418, 180), (428, 196, 0), (382, 196), (374, 210), (418, 226, 0), (386, 244), (346, 244)], claw, 26, 2.6)
        for x in (388, 402):
            c.facet([(x - 5, 192), (x + 5, 192), (x, 206)], "fff0f8", 1.4)


class MagmaScorpion(Bug):
    shell = ramp("14080c 2c1210 4c201c 74362c a0584a")
    leg_color, leg_wide = ramp("14080c 3c1814 6c2c20 a04c38"), (15, 10, 5)
    legs = [((186, 236), (142, 206), (112, 298)), ((216, 242), (190, 232), (170, 298)), ((250, 242), (282, 230), (298, 298)), ((274, 236), (326, 214), (350, 298))]
    neck, waist, heart, lying, far = (284, 220), (176, 222), (222, 224), 56, (14, -10)

    def glow(self, c, line, wide=5):
        c.stroke(line, wide, "ff6a08", True), c.stroke(line, wide * .45, "ffe070", True)

    def body(self, c):
        c.blob([(158, 226), (184, 200), (240, 194), (292, 204), (302, 232), (266, 250), (200, 252), (168, 244)], self.shell, 32, 2.4)
        for x in (192, 222, 252):
            self.glow(c, [(x, 200), (x + 8, 222), (x + 2, 246)])

    def abdomen(self, c):
        """A cauda, enrolada por cima das costas."""
        line = [(178, 226), (128, 212), (100, 168), (110, 120), (150, 90), (200, 88)]
        for i, (a, b) in enumerate(zip(line, line[1:])):
            c.blob(capsule(a, b, 40 - i * 4, 36 - i * 4, 1), self.shell, 17, 2.4)
            c.blob(oval((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 5, 5), ramp("ff6a08 ffe070"), 5, 0)
        c.blob(oval(208, 90, 17, 15), ramp("8c2008 d85010 ffb040 fff0a0"), 14, 2.2)
        c.facet([(216, 78), (228, 92), (246, 134)], "ffe070", 2.4)

    def head(self, c):
        c.blob([(270, 214), (288, 194), (316, 194), (332, 214), (322, 236), (290, 240)], self.shell, 24, 2)
        for x, y, r in ((306, 206, 6), (322, 210, 5)):
            c.blob(oval(x, y, r, r), ramp("ffb020 fff8c0"), r, 2)
        c.blob(capsule((298, 232), (344, 244), 24, 20), self.shell, 11, 2)
        c.blob([(336, 240), (354, 212), (392, 208), (426, 228, 0), (388, 232), (382, 242), (418, 256, 0), (384, 270), (350, 264)], self.shell, 22, 2.6)
        self.glow(c, [(350, 232), (376, 222), (404, 224)], 4)

    def sting(self, move, t, p):
        return 2 * math.sin(TAU * t) if move in ("idle", "run") else 46 * max(0, p["x"]) / 60 - 20 * p["up"]


class GiantScarab(Bug):
    shell = ramp("0c2c20 14584c 20907c 48c8a8 b0f4d8")
    leg_color, leg_wide = ramp("101018 241c2c 40304c 6c5878"), (15, 11, 6)
    legs = [((182, 240), (142, 236), (116, 298)), ((226, 246), (214, 262), (198, 298)), ((274, 240), (306, 240), (322, 298))]
    neck, heart, lying = (292, 216), (212, 214), 54

    def body(self, c):
        c.blob([(92, 232), (112, 168), (170, 128), (240, 132), (290, 170), (300, 222), (262, 254), (170, 262), (116, 256)], self.shell, 66, 2.8)
        c.stroke([(100, 210), (170, 186), (290, 190)], 4, "0c2c20", True)
        c.stroke([(128, 174), (182, 146), (244, 146)], 7, "b0f4d8", True)
        c.blob([(168, 214), (196, 196), (224, 214), (196, 240)], GOLD, 14, 2), c.blob(oval(196, 217, 9, 10), ramp("c01810 ff6040"), 8, 0)
        for x, y in ((130, 222), (262, 224)):
            c.blob(oval(x, y, 11, 10), GOLD, 8, 1.8)

    def head(self, c):
        c.blob([(282, 190), (318, 178), (348, 196), (356, 228), (330, 248), (292, 244)], self.leg_color, 30, 2.4)
        c.blob([(314, 190), (334, 152), (372, 124), (408, 122, 0), (382, 140), (364, 164), (352, 202)], GOLD, 17, 2.6)
        c.blob([(372, 134), (382, 106), (400, 96, 0), (392, 118), (392, 134)], GOLD, 8, 2.2)
        eye(c, 332, 212, 7, "ffb020", brow="101018")
        for pts in ([(340, 240), (368, 244), (374, 266, 0), (354, 256)], [(318, 246), (330, 260), (322, 280, 0), (310, 260)]):
            c.blob(pts, GOLD, 7, 2)


# ---------- aves ----------
class SolarEagle(Flyer):
    neck, wing_at, heart, hover, wing_low, lying, tumble = (262, 166), (220, 170), (214, 198), 22, -.5, 60, -168
    plume = ramp("7c3c04 c07810 f8b428 ffe068 fffcd0")
    white = ramp("b8b0a0 e4e0d4 ffffff")

    def body(self, c):
        for i, tip in enumerate(((84, 254), (92, 280), (116, 296))):
            c.blob([(196, 214), (150 + i * 8, 228 + i * 10), (*tip, 0), (162 + i * 10, 258 + i * 6), (212, 234)], self.plume, 14, 2.2, tone=.05 * i)
        c.blob([(172, 222), (190, 186), (232, 168), (272, 178), (280, 208), (256, 238), (214, 250)], self.plume, 38, 0, fur=(150, 15, 60, .15), edge=(7, 12))

    def legs(self, c):
        for x in (210, 238):
            c.blob(capsule((x, 236), (x + 4, 262), 22, 13), self.plume, 9, 2), c.blob(capsule((x + 4, 262), (x + 2, 278), 9, 8), GOLD, 5, 2)
            for d in (-13, 2, 14):
                c.facet([(x - 4, 276), (x + 8, 276), (x + 2 + d, 298)], "2c1c0c", 1.6)

    def head(self, c):
        for i in range(7):
            a = math.radians(-210 + i * 30)
            c.facet([(278 + 30 * math.cos(a - .2), 154 + 30 * math.sin(a - .2)), (278 + 30 * math.cos(a + .2), 154 + 30 * math.sin(a + .2)), (278 + 70 * math.cos(a), 154 + 70 * math.sin(a))], "ffc838", 2.2)
        c.blob([(244, 188), (250, 148), (276, 128), (308, 138), (318, 164), (300, 188), (270, 198)], self.white, 30, 2, fur=(140, 12, 30, .12))
        c.blob([(304, 146), (330, 150), (350, 170), (346, 194, 0), (334, 180), (308, 176)], ramp("7c4804 c88810 ffc830 fff0a0"), 13, 2.4)
        eye(c, 296, 154, 6, "ff9010", slit=True, brow="7c3c04"), c.stroke([(308, 170), (332, 172)], 2, "5c3404")

    def wing(self, c):
        for i, tip in enumerate(((36, 44), (24, 82), (30, 120), (50, 154), (80, 180), (116, 196))):
            c.blob([(184 - i * 3, 108 + i * 12), ((184 + tip[0]) / 2, (92 + i * 14 + tip[1]) / 2 - 14), (*tip, 0), ((184 + tip[0]) / 2 + 8, (124 + i * 13 + tip[1]) / 2 + 6), (198, 132 + i * 11)], self.plume, 14, 2.2, tone=.06 * (i % 2) - .02, fur=(200, 12, 10, .08))
        c.blob([(230, 180), (206, 118), (164, 72), (106, 50), (124, 90), (162, 130), (194, 170), (212, 190)], self.plume, 26, 2.2, fur=(210, 13, 40, .14), edge=(5, 12), tone=.14)


class Phoenix(Flyer):
    neck, wing_at, heart, hover, wing_low, lying, tumble = (262, 160), (220, 172), (214, 198), 28, -.5, 60, -168
    fire = ramp("7c0c04 c82c08 ff6410 ffac20 ffe870")
    wing_alpha = .96

    def body(self, c):
        for i, (tip, mid) in enumerate((((48, 232), (120, 208)), ((62, 280), (132, 250)), ((108, 310), (164, 268)))):
            c.blob([(206, 206), (mid[0], mid[1] - 12), (*tip, 0), (mid[0] + 14, mid[1] + 18), (218, 232)], self.fire, 15, 2, tone=.06 * i)
            c.blob(oval(tip[0] + 16, tip[1] - 2, 11, 9), ramp("ffac20 ffe870 ffffff"), 9, 0)
        c.blob([(182, 220), (196, 188), (232, 170), (270, 176), (276, 204), (254, 232), (216, 244)], self.fire, 36, 0, fur=(150, 18, 60, .18), edge=(9, 14), tone=.04)
        c.blob([(226, 188), (262, 186), (262, 214), (236, 228)], ramp("ffac20 ffe870 fffcd0"), 16, 0)

    def legs(self, c):
        for x in (212, 236):
            c.stroke([(x, 236), (x + 2, 270)], 8, "1a0e0c"), c.stroke([(x, 236), (x + 2, 270)], 5, "dc9c28")
            for d in (-12, 2, 14):
                c.facet([(x - 3, 268), (x + 7, 268), (x + 2 + d, 286)], "dc9c28", 1.6)

    def head(self, c):
        for x, y, h in ((262, 140, 58), (276, 126, 76), (292, 130, 54)):
            flame(c, x - 12, y + 4, h, 30)
        for w, col in ((30, "1a0e0c"), (23, "ff6410")):
            c.stroke([(248, 192), (262, 170), (280, 152)], w, col)
        c.blob([(258, 154), (268, 132), (292, 124), (314, 140), (314, 162), (290, 174), (268, 170)], self.fire, 24, 2, tone=.1)
        c.blob([(308, 140), (330, 148), (352, 166, 0), (326, 164), (308, 160)], GOLD, 9, 2.2)
        eye(c, 294, 146, 5.6, "fffbe0", "7c0c04", brow="7c0c04")

    def wing(self, c):
        for i, tip in enumerate(((44, 30), (20, 74), (30, 116), (54, 154), (92, 182))):
            c.blob([(190 - i * 3, 112 + i * 13), ((190 + tip[0]) / 2 - 6, (96 + i * 15 + tip[1]) / 2 - 18), (*tip, 0), ((190 + tip[0]) / 2 + 10, (128 + i * 13 + tip[1]) / 2 - 2), (202, 138 + i * 10)], self.fire, 15, 2.2, tone=.05 * (i % 2), fur=(215, 18, 16, .2), edge=(6, 16))
        c.blob([(230, 180), (206, 118), (168, 68), (112, 40), (130, 88), (164, 128), (196, 172), (214, 190)], self.fire, 26, 0, tone=.2)


# ---------- corpos compridos ----------
class Leviathan(Serpent):
    back, belly = ramp("06182c 0c3450 14607c 2c98a8 7cd8d0"), ramp("8c8c60 c8cc90 f4f4c8")
    count, neck, chin, over = 44, (276, 126), (304, 140), .5
    widths = [(0, 8), (.25, 30), (.6, 36), (.85, 28), (1, 27)]
    middle = 215

    def path(self, move, t, p):
        s = lambda late=0: math.sin(TAU * t - late)
        still = [(40, 284), (84, 262), (112, 224), (146, 214), (166, 248), (190, 282), (236, 286), (272, 258), (264, 214), (238, 184), (236, 152), (258, 128), (282, 122)]
        if p["down"]:
            return self.blend(still, [(30, 280), (60, 270), (92, 280), (124, 270), (156, 280), (188, 270), (220, 280), (250, 272), (276, 278), (298, 272), (318, 276), (336, 270), (352, 272)], p["down"])
        n = len(still)
        wave = 9 if move == "run" else 4
        k = lambda i: max(0, i / (n - 1) - .55) / .45
        return [(x + p["x"] * 1.1 * k(i), y + wave * s(i * .7) * (i < n - 4) + (p["y"] + max(0, p["x"]) * .6 - 18 * p["up"]) * k(i)) for i, (x, y) in enumerate(still)]

    def marks(self, c, i, u, r):
        if i % 2 == 0 and .08 < u < .97:
            c.facet([(70 - r * .45, 70 - r * .85), (70 + r * .35, 70 - r * .9), (70 - r * .5, 70 - r * 1.6)], "e86820", 2)
        if i % 4 == 1:
            c.blob(oval(70, 70, r * .2, r * .2), ramp("40f0e0 e0fffc"), 4, 1.2)

    def head(self, c):
        fin = ramp("5c1c08 a84010 e86820 ffac48")
        c.blob([(268, 100), (232, 62), (190, 52, 0), (222, 84), (192, 100, 0), (234, 112), (214, 146, 0), (268, 134)], fin, 16, 2.4)
        c.blob([(246, 112), (262, 72), (304, 58), (352, 80), (404, 112), (408, 130), (372, 136), (306, 150), (264, 148)], self.back, 36, 2.6, fur=(160, 7, 30, .12))
        for pts in ([(286, 66), (270, 32), (246, 22, 0), (276, 46), (304, 62)], [(318, 68), (320, 34), (304, 14, 0), (334, 36), (340, 76)]):
            c.blob(pts, BONE, 9, 2.4)
        eye(c, 320, 90, 10, "ffd020", slit=True, brow="06182c")
        c.blob(oval(392, 110, 4, 3.4), ramp("06182c 06182c"), 2, 0), fangs(c, (396, 378, 360, 342, 324), 132, 17, 4.4)
        for line in ([(384, 126), (412, 156), (404, 190)], [(330, 140), (338, 170), (320, 192)]):
            c.stroke(line, 8, "1a0e0c", True), c.stroke(line, 5, "e86820", True)

    def jaw(self, c):
        c.blob([(294, 134), (338, 142), (396, 136), (380, 164), (336, 180), (300, 168)], self.belly, 15, 2), c.blob([(306, 137), (386, 138), (366, 156), (322, 160)], MOUTH, 10, 0)
        fangs(c, (378, 360, 342, 324), 146, -14, 3.6)


class ShadowWorm(Serpent):
    back, belly = ramp("080410 140c24 241440 3c2464 5c3c90"), ramp("2c2040 4c3c68 786498")
    count, neck, chin = 30, (272, 186), (300, 196)
    widths = [(0, 12), (.2, 30), (.7, 38), (1, 34)]

    def path(self, move, t, p):
        s = lambda late=0, k=1: math.sin(TAU * t * k - late)
        still, n = [(44, 280), (86, 262), (128, 276), (170, 268), (214, 278), (250, 258), (254, 218), (276, 188)], 8
        if p["down"]:
            return self.blend(still, [(46, 272), (84, 268), (122, 274), (160, 268), (198, 274), (232, 268), (264, 272), (292, 268)], p["down"])
        wave = 11 if move == "run" else 4
        return [(x + p["x"] * max(0, i - 3) / 4, y + wave * s(i * 1.3, 2 if move == "run" else 1) * (i < 5) + (p["y"] - 30 * p["up"]) * max(0, i - 4) / 3) for i, (x, y) in enumerate(still)]

    def marks(self, c, i, u, r):
        if i % 3 == 0:
            c.stroke([(70, 70 - r * .98), (70 + r * .14, 70), (70, 70 + r * .9)], 3.4, "080410")
        if i % 3 == 1 and u > .1:
            c.facet([(70 - r * .3, 70 - r * .85), (70 + r * .3, 70 - r * .85), (70 - r * .6, 70 - r * 1.55)], "8c30d0", 2)

    def head(self, c):
        c.blob([(240, 186), (250, 146), (288, 128), (330, 142), (352, 176), (346, 214), (312, 234), (270, 228), (246, 212)], self.back, 40, 0, fur=(160, 9, 30, .12))
        c.blob(oval(330, 186, 30, 40, -12), ramp("06020c 1c0830"), 16, 3.4)
        c.blob(oval(336, 190, 13, 19, -12), ramp("5c10a0 b040ff f0c0ff"), 12, 0)
        for i in range(12):  # boca redonda cheia de dentes
            a = i * TAU / 12
            x, y = 330 + 28 * math.cos(a), 186 + 37 * math.sin(a)
            dx, dy = (330 - x) * .42, (186 - y) * .42
            c.facet([(x - dy * .24, y + dx * .24), (x + dy * .24, y - dx * .24), (x + dx, y + dy)], "e8dcf8", 1.8)
        for x, y, r in ((288, 150, 7), (270, 160, 5), (302, 140, 5)):
            c.blob(oval(x, y, r, r), ramp("b040ff f8e0ff"), r, 2)


class CarnivorousPlant(Serpent):
    """Um caule enraizado com uma boca na ponta."""
    back, belly = ramp("0c2008 1c440c 34700f 5ca018 98d030"), ramp("4c7010 80ac20 bce050")
    count, neck, chin, over = 34, (236, 150), (262, 156), .6
    widths = [(0, 20), (.3, 15), (.75, 13), (1, 15)]
    middle = 205

    def path(self, move, t, p):
        s = lambda late=0: math.sin(TAU * t - late)
        still = [(196, 278), (176, 260), (184, 234), (214, 214), (222, 184), (228, 162), (244, 148)]
        if p["down"]:
            return self.blend(still, [(196, 282), (220, 280), (246, 278), (272, 282), (296, 280), (316, 276), (336, 280)], p["down"])
        n = len(still)
        sway = 9 if move == "run" else 5
        return [(x + p["x"] * 1.3 * (i / (n - 1)) ** 2 + sway * s(i * .6) * i / n, y + (p["y"] + max(0, p["x"]) * .7 - 20 * p["up"]) * (i / (n - 1)) ** 2) for i, (x, y) in enumerate(still)]

    def marks(self, c, i, u, r):
        if i == 0:  # folhas e raízes no chão
            for pts in ([(70, 74), (16, 36), (-2, 62, 0), (40, 86)], [(72, 74), (126, 38), (142, 66, 0), (104, 88)], [(62, 78), (26, 70), (8, 80, 0), (44, 92)]):
                c.blob(pts, self.back, 12, 2.4), c.stroke([(70, 76), ((pts[1][0] + pts[2][0]) / 2, (pts[1][1] + pts[2][1]) / 2)], 2.4, "0c2008", True)
        elif i % 5 == 3:
            c.facet([(70, 70 - r * .8), (70 - r * 1.1, 70 - r * 2), (70 - r * .7, 70 - r * .5)], "98d030", 2)

    def head(self, c):
        for pts in ([(230, 160), (188, 140), (166, 100, 0), (204, 122), (240, 138)], [(232, 172), (190, 180), (160, 214, 0), (200, 210), (244, 190)]):
            c.blob(pts, self.back, 13, 2.4)
        c.blob([(222, 156), (226, 104), (258, 66), (306, 56), (352, 76), (380, 112, 0), (336, 118), (290, 134), (264, 160)], ramp("4c0818 8c1030 d02848 f8647c ffb0b8"), 40, 2.8)
        for x, y, r in ((262, 92, 11), (300, 76, 9), (330, 96, 8), (256, 124, 7)):
            c.blob(oval(x, y, r, r * .8), ramp("f0d8a0 fff8dc"), r, 1.8)
        for x, y in ((368, 116), (344, 120), (320, 126), (298, 134), (278, 148)):
            c.facet([(x - 8, y - 4), (x + 8, y - 8), (x + 2, y + 22)], "fff8e8", 2)

    def jaw(self, c):
        c.blob([(250, 158), (292, 162), (338, 156), (374, 140, 0), (362, 182), (322, 206), (276, 204)], ramp("4c0818 8c1030 d02848 f8647c"), 24, 2.8)
        c.blob([(264, 162), (340, 160), (360, 150), (340, 180), (290, 186)], ramp("3c0010 6c0820 a81838"), 14, 0)
        for x, y in ((356, 160), (332, 170), (306, 174), (282, 170)):
            c.facet([(x - 7, y + 4), (x + 7, y), (x - 2, y - 20)], "fff8e8", 2)
        c.stroke([(280, 166), (330, 178), (372, 176), (396, 196)], 8, "1a0e0c", True), c.stroke([(280, 166), (330, 178), (372, 176), (396, 196)], 5, "f8647c", True)


CRITTERS_HIGH = {"abyssCrab": AbyssCrab, "magmaScorpion": MagmaScorpion, "giantScarab": GiantScarab, "solarEagle": SolarEagle, "phoenix": Phoenix,
                 "leviathan": Leviathan, "shadowWorm": ShadowWorm, "carnivorousPlant": CarnivorousPlant}
