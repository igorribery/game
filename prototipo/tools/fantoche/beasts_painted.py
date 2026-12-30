"""Bichos de quatro patas de outros corpos: pesados, rasteiros e de osso. O movimento é o de quads.Quad."""
import math

from ink import Cel, ramp
from kit import BONE, MOUTH, bolt, capsule, eye, fangs, flame, oval
from quads import Quad

W, H = 480, 360


class Beast(Quad):
    """Virado para a direita, chão em 300. As patas saem de `hips`; a espécie desenha corpo, cabeça, boca e cauda."""
    ground, middle = 300, 222
    hips = {"hind": (146, 196), "front": (292, 196)}
    knee = {"hind": (-12, 54), "front": (2, 52)}
    far = 26  # quanto as patas de lá aparecem à frente
    thick = {"hind": (50, 28, 20), "front": (42, 28, 20)}
    neck, chin, rump = (306, 150), (330, 160), (112, 160)
    skin, claws = BONE, "f0e8d0"
    fur = edge = None
    drop, trot, gape, sole, bow = 62, False, 1, 26, 1  # `bow`: quanto a cabeça baixa na queda

    def pose(self, move, t):
        p = super().pose(move, t)
        if move == "run" and self.trot:  # patas em diagonal, corpo baixo
            c = 2 * math.pi * t
            p.update(y=-2 - 2 * abs(math.sin(c)), body=1.5 * math.sin(2 * c), head=3 * math.sin(c), tail=14 * math.sin(c - 1))
            for name, late in (("hind", 0), ("farfront", 0), ("farhind", math.pi), ("front", math.pi)):
                p["legs"][name] = (30 * self.stride * math.sin(c - late), 22 * max(0, math.cos(c - late)) * (1 if "front" in name else -1))
        if move == "fall":
            p["head"] *= self.bow
            if self.trot:  # pata curta não alcança tão longe
                p["legs"] = {name: (a * .55, b * .5) for name, (a, b) in p["legs"].items()}
        p["jaw"] *= self.gape
        return p

    def draw_parts(self):
        for name, at, tip, z in (("body", (220, 180), (320, 180), 40), ("head", self.neck, (self.neck[0] + 90, self.neck[1]), 46), ("jaw", self.chin, (self.chin[0] + 60, self.chin[1]), 45), ("tail", self.rump, (self.rump[0] - 70, self.rump[1]), 36)):
            cel = Cel(W, H)
            getattr(self, name)(cel)
            if cel.pic[..., 3].any():
                self.add(name, cel, at, tip, z)
        for side in ("hind", "front"):
            (x, y), (kx, ky), (w0, w1, w2) = self.hips[side], self.knee[side], self.thick[side]
            for name, dx, z, k in ((side, 0, 50, 1), ("far" + side, self.far, 22, .72)):
                high, low = Cel(W, H), Cel(W, H)
                hip, knee, foot = (x + dx, y), (x + dx + kx, y + ky), (x + dx, self.ground - 8)
                high.blob(capsule(hip, knee, w0, w1), self.skin, w0 * .5, 0, fur=self.fur, edge=self.edge)
                low.blob(capsule(knee, foot, w1, w2, 1), self.skin, w1 * .5, 0, fur=self.fur, edge=self.edge)
                self.leg_marks(high, *hip), self.paw(low, foot[0], self.ground)
                self.add(name, high.shade(k), hip, knee, z), self.add(name + "low", low.shade(k), knee, foot, z)

    def paw(self, c, x, y):
        s = self.sole
        c.blob([(x - s * .5, y - s * .55), (x + s * .3, y - s * .6), (x + s * .85, y - s * .25), (x + s * .85, y), (x - s * .5, y)], self.skin, 9, 1.6)
        for k in (.35, .62, .88):
            c.facet([(x + s * k - 3, y - 6), (x + s * k + 3, y - 6), (x + s * k + 6, y + 2)], self.claws, 1)

    def leg_marks(self, c, x, y): ...
    def body(self, c): ...
    def head(self, c): ...
    def jaw(self, c): ...
    def tail(self, c): ...


class CaveBear(Beast):
    skin = ramp("20120c 442818 6e4428 986840 c49868")
    fur, edge = (110, 16, 40, .17), (7, 12)
    thick, sole, far = {"hind": (72, 46, 36), "front": (62, 44, 36)}, 36, 30
    neck, chin, leap, stride = (314, 156), (350, 172), .7, .75

    def body(self, c):
        c.blob([(92, 190), (100, 136), (150, 106), (214, 108), (262, 84), (312, 94), (340, 140), (334, 200), (296, 232), (214, 236), (140, 236), (102, 222)], self.skin, 58, 0, fur=(195, 20, 200, .17), edge=(9, 14))
        c.blob([(240, 96), (286, 82), (320, 108), (300, 126), (256, 122)], ramp("442818 6e4428 986840 c49868 e0c094"), 20, 0, fur=(195, 18, 40, .18))
        for d in (0, 13, 26):
            c.stroke([(170 + d, 142), (178 + d, 166), (176 + d, 192)], 4, "a03c30", True)

    def head(self, c):
        for x, y in ((318, 92), (348, 86)):
            c.blob(oval(x, y, 16, 17), self.skin, 12, 2, fur=(90, 8, 10, .2)), c.blob(oval(x + 3, y + 3, 7, 8), ramp("6e4034 a06c58"), 6, 0)
        c.blob([(290, 142), (300, 104), (334, 88), (366, 98), (382, 122), (416, 134), (424, 152), (406, 166), (360, 174), (322, 194), (294, 180)], self.skin, 36, 0, fur=(165, 13, 60, .16), edge=(5, 12))
        c.blob([(376, 126), (412, 134), (424, 150), (406, 164), (370, 166), (362, 144)], ramp("6e4428 a87c54 d4b088 ecd8b8"), 18, 0)
        c.blob([(406, 128), (424, 132), (426, 146), (412, 148)], ramp("100a0c 2c2024 5c4a50"), 7, 1.6)
        eye(c, 368, 122, 5, "ffb830", brow="140a08")
        fangs(c, (404, 384), 163, 14, 4)

    def jaw(self, c):
        c.blob([(344, 164), (376, 166), (408, 164), (402, 180), (372, 192), (346, 188)], self.skin, 13, 0, fur=(180, 8, 14, .15)), c.blob([(354, 163), (404, 163), (396, 174), (364, 178)], MOUTH, 8, 0)
        fangs(c, (396, 378), 170, -10, 3.4)

    def tail(self, c):
        c.blob(oval(94, 158, 18, 16), self.skin, 14, 0, edge=(7, 10))


class Hellhound(Beast):
    skin = ramp("120a10 2c1a20 4c2c30 744440 a86850")
    fur, thick, sole = (105, 13, 24, .14), {"hind": (50, 26, 19), "front": (42, 25, 18)}, 25
    lava = "ff9020"

    def body(self, c):
        c.blob([(100, 176), (110, 138), (156, 120), (212, 128), (262, 104), (312, 108), (332, 150), (320, 204), (278, 218), (222, 200), (166, 196), (120, 210)], self.skin, 46, 0, fur=(195, 14, 90, .15))
        for x, y, h in ((132, 130, 30), (162, 122, 38), (194, 126, 44), (226, 122, 50), (258, 110, 56), (288, 108, 52)):
            flame(c, x, y + 8, h, 26)
        for line in ([(260, 150), (272, 170), (262, 190), (276, 206)], [(150, 150), (168, 164), (160, 182)], [(208, 148), (222, 160), (240, 156)]):
            c.stroke(line, 5, "d83c10", True), c.stroke(line, 2.4, "ffd860", True)

    def leg_marks(self, c, x, y):
        c.stroke([(x - 6, y - 6), (x + 6, y + 10), (x - 2, y + 26)], 4, "d83c10", True), c.stroke([(x - 6, y - 6), (x + 6, y + 10), (x - 2, y + 26)], 2, "ffd860", True)

    def head(self, c):
        for pts in ([(312, 104), (296, 74), (304, 40, 0), (318, 70), (334, 92)], [(334, 98), (328, 70), (344, 38, 0), (348, 72), (352, 96)]):
            c.blob(pts, BONE, 10, 2.2)
        c.blob([(286, 148), (294, 112), (326, 92), (356, 100), (374, 118), (412, 126), (424, 138), (412, 150), (366, 156), (326, 178), (296, 170)], self.skin, 30, 0, fur=(165, 11, 40, .14))
        c.blob([(410, 122), (426, 128), (426, 140), (414, 142)], ramp("0c0608 2c1a20"), 6, 1.4)
        c.stroke([(366, 156), (392, 150), (418, 148)], 2.4, "0c0608")
        eye(c, 362, 122, 6, "ffd020", brow="0c0608"), fangs(c, (410, 396, 382), 149, 12, 3.4)
        flame(c, 308, 116, 44, 24)

    def jaw(self, c):
        c.blob([(330, 154), (366, 152), (414, 148), (408, 162), (374, 172), (336, 174)], self.skin, 11, 0), c.blob([(346, 152), (410, 148), (400, 158), (360, 163)], ramp("d83c10 ff9020 ffe070"), 8, 0)
        fangs(c, (404, 390), 154, -10, 3)

    def tail(self, c):
        c.blob([(116, 146), (84, 128), (54, 134), (38, 112), (30, 134), (52, 156), (90, 160), (112, 168)], self.skin, 12, 0)
        flame(c, 38, 134, 52, 34)


class BoneHound(Beast):
    skin, thick, sole, claws = BONE, {"hind": (24, 17, 13), "front": (22, 17, 13)}, 22, "bfae8c"

    def body(self, c):
        for i in range(6):  # costelas atrás da coluna
            x = 214 + i * 19
            c.stroke([(x, 136), (x + 15, 166), (x + 2, 200 - abs(i - 3) * 5)], 11, "1a0e0c", True), c.stroke([(x, 136), (x + 15, 166), (x + 2, 200 - abs(i - 3) * 5)], 7, "d8c8a4", True)
        for i in range(12):
            x, y = 116 + i * 18, 146 - 12 * math.sin(i / 11 * math.pi) - i * 1.4
            c.facet([(x - 6, y - 6), (x + 6, y - 6), (x - 2, y - 24)], "bfae8c", 1.8)
            c.blob(oval(x, y, 11, 10), BONE, 8, 1.8)
        c.blob([(108, 152), (130, 134), (164, 142), (170, 170), (150, 200), (126, 196), (112, 178)], BONE, 18, 2), c.blob(oval(142, 172, 9, 10), ramp("2a1c18 4a3830"), 6, 1.6)
        c.blob([(272, 142), (300, 134), (314, 156), (304, 200), (284, 206), (278, 172)], BONE, 14, 2)

    def head(self, c):
        for i in range(3):
            c.blob(oval(306 + i * 9, 146 - i * 8, 10, 10), BONE, 8, 1.8)
        c.blob([(312, 124), (328, 96), (358, 94), (376, 110), (414, 122), (424, 136), (412, 146), (372, 148), (344, 152), (320, 146)], BONE, 22, 2, fur=(170, 9, 12, .1))
        c.blob(oval(358, 116, 12, 11), ramp("140c12 140c12"), 6, 1), c.blob(oval(359, 117, 5, 5), ramp("ff4030 ffffff"), 6, 0, tone=-.4)
        c.facet([(404, 122), (418, 126), (410, 132)], "140c12"), fangs(c, (412, 400, 388, 376), 145, 11, 3.2)
        c.stroke([(334, 104), (342, 112), (338, 124)], 2, "4a4034")

    def jaw(self, c):
        c.blob([(330, 146), (344, 158), (412, 154), (408, 166), (360, 174), (334, 164)], BONE, 9, 2), fangs(c, (404, 392, 380), 157, -10, 3)

    def tail(self, c):
        for i in range(8):
            c.blob(oval(110 - i * 12, 150 - i * 7 + i * i * .5, 9 - i * .7, 7 - i * .5), BONE, 6, 1.6)


class Crocodile(Beast):
    skin = ramp("101c10 24381c 42602c 6c8c40 a4b868")
    ground, hips, knee = 300, {"hind": (152, 236), "front": (276, 238)}, {"hind": (-10, 30), "front": (6, 28)}
    thick, sole, neck, chin, rump = {"hind": (44, 26, 20), "front": (34, 24, 19)}, 26, (300, 220), (322, 236), (128, 216)
    trot, drop, leap, far = True, 24, .8, 20

    def pose(self, move, t):
        p = super().pose(move, t)
        p["head"] *= .5
        return p

    def spikes(self, c, points, size=13):
        for x, y in points:
            c.facet([(x - size * .6, y + 5), (x - size * .2, y - size), (x + size * .7, y + 5)], "24381c", 1.8), c.facet([(x - size * .2, y - size), (x + size * .7, y + 5), (x + 1, y + 4)], "6c8c40")

    def body(self, c):
        self.spikes(c, [(x, 199 - 9 * math.sin((x - 130) / 170 * math.pi)) for x in range(136, 306, 18)])
        c.blob([(110, 214), (150, 196), (220, 190), (288, 196), (320, 214), (320, 246), (280, 264), (200, 268), (134, 258), (110, 238)], self.skin, 40, 0, fur=(0, 9, 50, .1))
        c.blob([(130, 246), (200, 250), (280, 248), (314, 236), (300, 262), (210, 272), (140, 264)], ramp("6c7440 a8a868 d8d098 f0ecc0"), 14, 0)
        for x in range(146, 306, 16):
            for y in (212, 228):
                c.stroke([(x, y), (x + 7, y + 3)], 3, "24381c", True)

    def head(self, c):
        c.blob([(286, 214), (304, 194), (336, 186), (354, 200), (400, 208), (444, 206), (456, 218), (446, 230), (396, 234), (330, 240), (292, 240)], self.skin, 24, 0, fur=(0, 8, 20, .1))
        c.blob(oval(338, 192, 15, 12), self.skin, 11, 2), eye(c, 341, 191, 5.5, "ffe030", slit=True)
        c.blob(oval(446, 207, 9, 7), self.skin, 6, 1.6), c.stroke([(445, 205), (449, 206)], 2, "0a1008")
        fangs(c, range(350, 452, 14), 229, 11, 3.2)
        self.spikes(c, [(300, 200), (316, 192)], 9)

    def jaw(self, c):
        c.blob([(300, 232), (340, 236), (400, 234), (446, 230), (440, 244), (390, 252), (326, 258), (302, 252)], ramp("42602c 7c8848 bcb878 e8e0a8"), 12, 0), c.blob([(326, 233), (440, 230), (430, 238), (350, 245)], MOUTH, 7, 0)
        fangs(c, range(358, 442, 14), 238, -9, 2.8)

    def tail(self, c):
        self.spikes(c, [(118, 205), (100, 208), (82, 213), (64, 219), (46, 227), (30, 236)], 12)
        c.blob([(140, 200), (90, 206), (44, 226), (6, 256, 0), (52, 252), (96, 250), (140, 252)], self.skin, 24, 0, fur=(0, 9, 24, .1))


class Salamander(Crocodile):
    skin = ramp("3c0a0c 8c1c10 d8481c f88c34 ffd070")

    def spots(self, c, points):
        for x, y, r in points:
            c.blob(oval(x, y, r, r * .72), ramp("1c0a10 341418 5c2820"), 5, 0)

    def body(self, c):
        for x, h in ((150, 22), (174, 30), (198, 36), (222, 38), (246, 36), (270, 30), (292, 22)):
            flame(c, x, 204, h + 6, 24)
        c.blob([(110, 214), (150, 198), (220, 192), (288, 198), (318, 214), (318, 244), (280, 262), (200, 266), (134, 256), (110, 238)], self.skin, 40, 0)
        c.blob([(136, 248), (210, 252), (306, 242), (290, 260), (206, 268)], ramp("f8a040 ffd880 fff4c0"), 12, 0)
        self.spots(c, ((150, 216, 10), (184, 208, 8), (212, 222, 12), (246, 208, 9), (272, 222, 10), (176, 234, 7)))

    def head(self, c):
        c.blob([(286, 216), (300, 188), (336, 174), (376, 182), (404, 204), (406, 222), (386, 234), (330, 240), (292, 240)], self.skin, 32, 0)
        c.blob(oval(352, 184, 14, 14), self.skin, 12, 2), eye(c, 356, 184, 8, "ffe850", slit=True)
        c.stroke([(340, 230), (374, 226), (404, 216)], 2.4, "3c0a0c"), c.stroke([(394, 204), (398, 206)], 3, "3c0a0c")
        self.spots(c, ((314, 202, 9), (330, 218, 6), (378, 196, 5)))

    def jaw(self, c):
        c.blob([(304, 230), (340, 232), (398, 222), (392, 238), (350, 250), (308, 250)], ramp("f8a040 ffd880 fff4c0"), 12, 0), c.blob([(330, 230), (394, 222), (380, 234), (346, 239)], MOUTH, 7, 0)

    def tail(self, c):
        c.blob([(140, 202), (90, 212), (52, 236), (22, 226), (34, 252), (74, 262), (110, 252), (140, 250)], self.skin, 20, 0)
        self.spots(c, ((108, 224, 8), (76, 240, 6))), flame(c, 28, 246, 62, 36)


class BlindCrawler(Beast):
    """Bicho de caverna sem olhos: pele pálida, boca enorme e braços compridos."""
    skin = ramp("241c34 4c4060 80708c b4a4b4 e0d4d8")
    hips, knee = {"hind": (150, 216), "front": (276, 212)}, {"hind": (-26, 34), "front": (26, 30)}
    thick, sole, neck, chin, rump = {"hind": (40, 22, 16), "front": (36, 22, 17)}, 34, (300, 190), (322, 214), (120, 196)
    trot, drop, claws, far = True, 40, "2c2438", 30

    def body(self, c):
        for i in range(8):
            x, y = 130 + i * 22, 172 - 16 * math.sin(i / 7 * math.pi)
            c.facet([(x - 8, y + 10), (x - 4, y - 14), (x + 9, y + 10)], "80708c", 2)
        c.blob([(108, 200), (134, 170), (200, 156), (270, 160), (318, 180), (320, 216), (284, 240), (232, 226), (180, 226), (130, 236), (108, 222)], self.skin, 38, 0, fur=(100, 10, 24, .08))
        for x in range(196, 290, 18):
            c.stroke([(x, 176), (x + 9, 200), (x - 2, 222)], 3, "4c4060", True)
        for pts in ([(140, 190), (166, 200), (180, 190)], [(290, 178), (304, 196), (296, 214)]):
            c.stroke(pts, 2.4, "a060c8", True)

    def head(self, c):
        c.blob([(286, 200), (294, 166), (330, 146), (376, 154), (408, 180), (414, 204), (392, 212), (340, 216), (300, 224)], self.skin, 34, 0)
        for pts in ([(342, 168), (356, 174), (372, 172)], [(384, 180), (392, 184), (400, 182)]):  # cicatrizes onde haveria olhos
            c.stroke(pts, 4, "4c4060", True)
        for x, y in ((398, 176), (404, 188)):
            c.stroke([(x, y), (x + 4, y + 2)], 3, "241c34")
        c.stroke([(334, 214), (376, 210), (414, 202)], 2.6, "241c34"), fangs(c, range(344, 412, 11), 209, 15, 3.4, "f8f0e0")

    def jaw(self, c):
        c.blob([(308, 208), (350, 212), (408, 206), (402, 228), (358, 240), (314, 236)], self.skin, 13, 0), c.blob([(326, 209), (404, 206), (392, 222), (344, 228)], ramp("2a0c2c 5c2050 a04080"), 10, 0)
        fangs(c, range(346, 402, 12), 224, -13, 3.2, "f8f0e0")


class GiantMole(Beast):
    skin = ramp("140e12 2e2226 4e3a3a 745a50 a08470")
    fur, edge = (105, 13, 36, .16), (5, 11)
    hips, knee = {"hind": (150, 232), "front": (290, 226)}, {"hind": (-6, 32), "front": (14, 32)}
    thick, sole, neck, chin, rump = {"hind": (52, 32, 24), "front": (48, 38, 32)}, 30, (310, 196), (346, 222), (106, 224)
    trot, drop, far, claws = True, 26, 30, "f0dcc0"
    pink = ramp("7c3440 c06c74 eca8a4 ffdcd0")

    def paw(self, c, x, y):
        big = x > 240
        s = 40 if big else 24
        c.blob([(x - s * .5, y - s * .55), (x + s * .3, y - s * .65), (x + s * .8, y - s * .3), (x + s * .8, y), (x - s * .5, y)], self.pink, 11, 1.8)
        for k in (.25, .5, .75, 1):
            c.facet([(x + s * k - s * .11, y - s * .4), (x + s * k + s * .11, y - s * .4), (x + s * k + s * .3, y + 2)], self.claws, 1.6)

    def body(self, c):
        c.blob([(90, 232), (98, 176), (150, 138), (220, 128), (288, 146), (328, 184), (330, 232), (290, 262), (200, 270), (120, 264)], self.skin, 62, 0, fur=(195, 16, 200, .17), edge=(7, 12))

    def head(self, c):
        c.blob([(290, 200), (302, 164), (336, 154), (370, 172), (404, 200), (412, 216), (396, 226), (352, 230), (308, 236)], self.skin, 32, 0, fur=(165, 12, 50, .16), edge=(4, 11))
        for a in range(-75, 80, 25):  # focinho em estrela
            r = math.radians(a)
            c.blob(capsule((410, 210), (410 + 23 * math.cos(r), 210 + 23 * math.sin(r)), 10, 7), self.pink, 5, 1.6)
        c.blob(oval(408, 210, 13, 14), self.pink, 11, 1.8)
        for y in (206, 214):
            c.blob(oval(413, y, 2.6, 2), ramp("3c1018 3c1018"), 2, 0)
        eye(c, 358, 188, 3.6, "ffffff", brow="140e12")
        for dy in (0, 7, 14):
            c.stroke([(388, 212 + dy * .4), (366, 218 + dy), (344, 218 + dy * 1.8)], 1.2, "d8c8b8", True)

    def jaw(self, c):
        c.blob([(338, 222), (394, 222), (386, 236), (350, 240)], self.skin, 9, 0), c.blob([(352, 221), (392, 221), (382, 230), (358, 232)], MOUTH, 6, 0), fangs(c, (380, 388), 227, -8, 3)

    def tail(self, c):
        c.blob([(112, 216), (76, 212), (44, 226, 0), (74, 230), (110, 236)], self.pink, 10, 0)


class ThunderRam(Beast):
    skin, claws = ramp("241c40 443868 6c5c98 9c8cc4"), "2a2048"
    wool = ramp("5c5888 9490c0 c8c4e8 f0f0ff ffffff")
    thick, sole, far, neck, chin = {"hind": (46, 24, 17), "front": (40, 24, 17)}, 20, 26, (312, 142), (352, 172)
    leap = .6

    def paw(self, c, x, y):
        c.blob([(x - 13, y - 17), (x + 11, y - 17), (x + 17, y, 0), (x - 15, y, 0)], ramp("140e20 34284c 5c4c78"), 9, 2), c.stroke([(x + 3, y - 12), (x + 4, y)], 2, "140e20")

    def body(self, c):
        c.blob([(92, 170), (104, 126), (150, 100), (214, 98), (274, 92), (322, 112), (334, 160), (314, 206), (262, 222), (190, 222), (124, 216), (98, 196)], self.wool, 54, 0, fur=(120, 15, 90, .12), edge=(9, 19))
        for x, y in ((136, 140), (176, 124), (222, 132), (264, 122), (158, 176), (206, 170), (252, 172), (292, 158)):  # cachos
            c.stroke([(x - 14, y + 4), (x - 8, y - 10), (x + 8, y - 8), (x + 8, y + 6), (x - 2, y + 6)], 3.4, "9490c0", True)
        bolt(c, [(176, 146), (196, 160), (186, 166), (212, 190)]), bolt(c, [(268, 142), (284, 156), (274, 162), (296, 182)])

    def head(self, c):
        c.blob([(300, 150), (314, 112), (346, 98), (374, 112), (404, 148), (412, 170), (396, 182), (364, 178), (330, 184), (306, 176)], self.skin, 28, 0, fur=(150, 10, 26, .1))
        c.blob([(306, 116), (324, 88), (352, 84), (372, 104), (352, 116), (328, 124)], self.wool, 16, 0, fur=(120, 12, 20, .14), edge=(7, 13))
        eye(c, 372, 134, 5.6, "ffe850", brow="140e20"), c.stroke([(400, 160), (406, 164)], 3.4, "140e20"), c.stroke([(384, 178), (398, 176), (408, 172)], 2, "140e20")
        gold = ramp("5c3a10 a8741c e8b83c ffec98")
        line = [(340, 96), (316, 84), (290, 98), (282, 130), (300, 158), (330, 160), (344, 142), (334, 126)]
        for i, (a, b) in enumerate(zip(line, line[1:])):  # chifre enrolado
            c.blob(capsule(a, b, 30 - i * 3, 27 - i * 3, 1), gold, 13, 2)
        for x, y in line[1:-1]:
            c.stroke([(x - 6, y - 7), (x + 5, y + 7)], 2.2, "5c3a10")
        bolt(c, [(300, 92), (292, 76), (302, 74), (294, 54)], 2.6)

    def jaw(self, c):
        c.blob([(346, 172), (396, 176), (388, 190), (356, 192)], self.skin, 9, 0), c.blob([(350, 184), (380, 186), (366, 212, 0), (354, 204)], self.wool, 9, 0, fur=(95, 12, 8, .15))

    def tail(self, c):
        c.blob(oval(94, 148, 20, 18), self.wool, 14, 0, edge=(7, 12))


class Mammoth(Beast):
    skin = ramp("241a2c 4a3440 785248 a87c5c d8b088")
    fur, edge = (95, 20, 40, .18), (9, 13)
    thick, sole, far = {"hind": (78, 56, 48), "front": (72, 54, 48)}, 42, 34
    neck, chin, stride, leap, drop, gape, bow = (312, 132), (404, 158), .5, .4, 50, -1.5, -.3

    def paw(self, c, x, y):
        for k in (.1, .4, .68):
            c.blob(oval(x + 40 * k - 4, y - 6, 8, 7), ramp("c0a890 ecdcc8"), 6, 1.6)

    def body(self, c):
        c.blob([(84, 190), (88, 126), (130, 86), (200, 84), (258, 60), (318, 66), (348, 120), (346, 200), (310, 246), (210, 256), (120, 248), (88, 224)], self.skin, 70, 0, fur=(98, 30, 240, .18), edge=(13, 16))
        c.blob([(196, 88), (256, 62), (312, 70), (322, 92), (264, 92), (210, 106)], ramp("94b8d8 d0e8f8 ffffff"), 12, 0, fur=(150, 14, 30, .14), edge=(5, 11))

    def head(self, c):
        c.blob([(296, 140), (296, 76), (326, 34), (366, 30), (400, 58), (420, 104), (432, 150), (412, 176), (370, 178), (320, 194)], self.skin, 48, 0, fur=(98, 24, 90, .18), edge=(8, 14))
        c.blob([(316, 56), (338, 22), (368, 20), (392, 48), (362, 54), (336, 66)], ramp("94b8d8 d0e8f8 ffffff"), 12, 0, edge=(6, 11), fur=(100, 12, 16, .14))
        c.blob([(300, 98), (324, 90), (340, 116), (332, 158), (308, 168), (294, 140)], self.skin, 16, 2.2, tone=-.1, fur=(98, 18, 20, .16))
        eye(c, 386, 98, 6, "ffc040", brow="1a1018")

    def jaw(self, c):
        """A tromba, que levanta no golpe e no bramido, com as presas."""
        line = [(410, 138), (424, 178), (424, 214), (432, 244), (452, 252)]
        for i, (a, b) in enumerate(zip(line, line[1:])):
            c.blob(capsule(a, b, 42 - i * 7, 36 - i * 7, 1), self.skin, 18, 0)
        for y in (180, 194, 208, 222):
            c.stroke([(412, y), (424, y + 3), (436, y)], 2, "4a3440", True)
        for w, col in ((21, "1a0e0c"), (15, "bfae8c"), (8, "fffbe8")):
            c.stroke([(394, 160), (398, 204), (426, 226), (462, 206), (470, 176)], w, col, True)

    def tail(self, c):
        c.blob([(100, 120), (76, 150), (72, 186), (84, 190), (90, 156), (110, 136)], self.skin, 9, 0, edge=(5, 10))


BEASTS = {"caveBear": CaveBear, "hellhound": Hellhound, "boneHound": BoneHound, "crocodile": Crocodile, "salamander": Salamander, "blindCrawler": BlindCrawler, "giantMole": GiantMole, "thunderRam": ThunderRam, "mammoth": Mammoth}
