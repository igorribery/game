"""Criaturas de duas pernas das masmorras do nível 50 em diante. Mesmo esqueleto de folk.py."""
import math

import numpy as np

from folk import Folk, chest, face, robe, skull, staff
from ink import Cel, ramp
from kit import BONE, GOLD, IRON, LEATHER, MOUTH, WOOD, bolt, capsule, eye, fangs, flame, oval
from puppet import place

STEEL = ramp("101624 2c3850 566684 8ea0bc d0dcea")
BRONZE = ramp("2a1408 5c3014 94561c c8882c f0c464")
SUN = ramp("6a3404 b86c0c f0ac20 ffdc60 fffbd0")
SHADOW = ramp("0a0814 181430 2a2450 443c78 6a60a8")


# ---------- armas e peças ----------
def sword(c, blade="8ea0bc", shine="e8f0f8", hilt=GOLD, long=180, wide=13, edge=None):
    c.facet([(118, 200 - wide), (118 + long, 200 - wide * .7), (118 + long + 34, 200), (118 + long, 200 + wide * .7), (118, 200 + wide)], blade, 2.6)
    c.facet([(118, 200 - wide), (118 + long, 200 - wide * .7), (118 + long + 34, 200), (118, 200)], shine)
    if edge:
        c.stroke([(126, 200), (110 + long, 200)], 3.4, edge)
    c.blob(capsule((66, 200), (108, 200), 13, 13), LEATHER, 7, 2), c.blob(capsule((113, 172), (113, 228), 13, 13), hilt, 7, 2)


def axe(c, metal=IRON, long=200):
    staff(c, WOOD, long)
    c.blob([(long - 26, 196), (long - 34, 160), (long - 62, 130, 0), (long + 8, 126), (long + 44, 156), (long + 46, 188, 0), (long + 4, 204)], metal, 16, 2.6, hard=.95)
    c.blob([(long - 26, 204), (long - 34, 240), (long - 58, 262, 0), (long + 2, 264), (long + 30, 240, 0), (long + 4, 204)], metal, 14, 2.4, hard=.95)


def trident(c, metal=GOLD, long=250):
    staff(c, WOOD, long)
    for dy, reach in ((-26, 46), (0, 66), (26, 46)):
        c.facet([(long + 6, 200 + dy - 6), (long + reach, 200 + dy), (long + 6, 200 + dy + 6)], "f0c040" if metal is GOLD else "b8c4d0", 2.2)
    c.blob(capsule((long + 6, 172), (long + 6, 228), 12, 12), metal, 6, 2)


def orb_staff(c, orb, shell=GOLD, long=200):
    staff(c, ramp("141020 2c2440 4c4068 6c6090"), long)
    c.blob([(long - 6, 200), (long + 14, 170), (long + 46, 166, 0), (long + 26, 188), (long + 26, 212), (long + 46, 234, 0), (long + 14, 230)], shell, 10, 2.2)
    c.blob(oval(long + 36, 200, 18, 18), orb, 16, 2.4)


def plate(c, colors, trim=GOLD, wide=1.08, gem=None):
    chest(c, colors, wide, hard=.9)
    x = lambda v: 238 + (v - 238) * wide
    c.blob([(x(202), 202), (240, 192), (x(284), 208), (x(280), 258), (242, 278), (x(204), 258)], colors, 24, 2.2, tone=.06, hard=.92)
    c.stroke([(242, 196), (244, 272)], 3, "%02x%02x%02x" % tuple(int(v) for v in trim[2][::-1]))
    c.blob([(x(196), 306), (238, 316), (x(280), 306), (x(280), 328), (238, 338), (x(196), 328)], trim, 8, 2)
    if gem:
        c.blob(oval(244, 232, 11, 13), ramp(gem), 10, 2)


def helm(c, colors, glow="ffd040", crest=None, horns=None, trim=None):
    """Elmo fechado com a fenda dos olhos acesa."""
    if horns is not None:
        for pts in ([(214, 110), (180, 92), (172, 50, 0), (196, 74), (232, 88)], [(274, 90), (298, 72), (312, 32, 0), (322, 72), (296, 108)]):
            c.blob(pts, horns, 11, 2.2)
    c.blob([(200, 186), (196, 120), (218, 86), (254, 74), (292, 88), (308, 124), (308, 170), (290, 190), (246, 194)], colors, 34, 2.2, hard=.92)
    c.blob([(252, 122), (310, 118), (308, 140), (254, 144)], ramp("060610 060610"), 5, 2)
    for x, r in ((274, 6), (296, 4.6)):
        c.blob(oval(x, 131, r, r * .72), ramp(f"{glow} ffffff"), 4, 0, tone=-.35)
    c.stroke([(280, 146), (282, 188)], 3, "0a0a14")
    for y in (160, 172):
        c.stroke([(266, y), (298, y - 2)], 2.4, "0a0a14")
    if trim:
        c.stroke([(198, 118), (244, 104), (310, 116)], 7, trim, True)
    if crest:
        c.blob([(226, 90), (210, 50), (236, 22), (282, 30), (318, 56, 0), (276, 52), (262, 78)], ramp(crest), 16, 2.2, fur=(190, 20, 30, .18))


def pauldron(c, x, y, colors, trim="dc9c28", spike=None):
    if spike is not None:
        c.blob([(x - 8, y - 12), (x - 20, y - 46, 0), (x + 10, y - 18)], spike, 6, 2)
    c.blob([(x - 26, y + 14), (x - 22, y - 14), (x + 2, y - 24), (x + 26, y - 12), (x + 28, y + 16), (x, y + 8)], colors, 18, 2.4, hard=.92)
    c.stroke([(x - 24, y + 12), (x, y + 6), (x + 26, y + 14)], 4, trim, True)


def shield(c, x, y, colors, boss=GOLD, emblem=None):
    c.blob([(x - 34, y - 54), (x, y - 64), (x + 40, y - 52), (x + 38, y + 14), (x + 4, y + 62, 0), (x - 32, y + 14)], colors, 26, 2.8, hard=.9)
    if emblem:
        c.facet([(x + 2, y - 42), (x + 20, y - 8), (x + 2, y + 34), (x - 16, y - 8)], emblem, 2)
    c.blob(oval(x + 2, y - 8, 10, 10), boss, 9, 2)


def feathers(c, colors, spread=1.0):
    """Asa aberta atrás do corpo: penas compridas, da de cima para a de baixo."""
    for i, (x, y) in enumerate(((60, 62), (36, 116), (32, 170), (50, 222), (84, 268), (128, 298))):
        tx = 214 - (214 - x) * spread
        c.blob([(214, 196 + i * 7), ((214 + tx) / 2, (176 + i * 12 + y) / 2 - 18), (tx, y, 0), ((214 + tx) / 2 + 8, (212 + i * 12 + y) / 2 + 10), (222, 222 + i * 7)], colors, 14, 2, tone=.05 * (i % 2) - .03, fur=(200, 12, 8, .09))
    c.blob([(214, 196), (170, 130), (112, 78), (64, 62), (96, 108), (150, 160), (206, 232)], colors, 20, 2.2, tone=.08)


def bat_wing(c, skin, bone="1a0e0c"):
    tip = (34, 66)
    c.blob([(218, 200), (184, 108), (128, 54, 0), (66, 48), (*tip, 0), (58, 136), (62, 196, 0), (98, 170), (122, 232, 0), (150, 204), (176, 262, 0), (206, 230)], skin, 26, 2.4)
    for end in (tip, (62, 194), (122, 230), (176, 260)):
        c.stroke([(128, 54), ((128 + end[0]) / 2 + 3, (54 + end[1]) / 2 - 6), end], 7, bone, True)
    c.blob(capsule((216, 200), (128, 54), 20, 11), skin, 8, 2)


class Winged(Folk):
    """Asas no lugar da capa: batem em todos os movimentos e param quando cai."""
    beat = .09

    def put(self, out, name, at, turn=0, sx=1.0, sy=1.0):
        if name == "cape":
            sy *= 1 + self.beat * math.sin(self.phase)
            sx *= 1 + self.beat * .5 * math.cos(self.phase)
        return super().put(out, name, at, turn, sx, sy)

    def layers(self, move, t):
        self.phase = 0 if move == "fall" else 2 * math.pi * t * (2 if move == "run" else 1)
        return super().layers(move, t)


class Armored(Folk):
    """Base dos encouraçados: braços e pernas do mesmo metal."""
    metal, trim, glow, crest, horns, gem = STEEL, GOLD, "ffd040", None, None, None
    arm, leg, foot = (36, 30), (40, 32), 40
    heavy, lift, stride = 1.3, 32, 46

    def __init__(self, crops=None):
        self.skin = self.sleeve = self.pants = self.boot = self.metal
        super().__init__(crops)

    def torso(self, c):
        plate(c, self.metal, self.trim, gem=self.gem)

    def head(self, c):
        helm(c, self.metal, self.glow, self.crest, self.horns, "%02x%02x%02x" % tuple(int(v) for v in self.trim[2][::-1]))

    def pad(self, c, x, y):
        pauldron(c, x, y, self.metal, "%02x%02x%02x" % tuple(int(v) for v in self.trim[2][::-1]))

    def cuff(self, c, x, y, long):
        c.blob(capsule((x, y + long - 22), (x, y + long - 4), self.arm[1] * 1.15, self.arm[1] * 1.1), self.trim, 7, 2)

    def cloth(self, c):
        for i, x in enumerate((198, 220, 242, 264)):
            c.blob([(x - 13, 326), (x + 13, 326), (x + 14, 374), (x, 388, 0), (x - 14, 374)], self.metal, 10, 2, tone=.03 * (i % 2), hard=.9)

    def weapon(self, c):
        sword(c)


class Gorgon(Folk):
    skin = sleeve = ramp("1c3424 34603c 589058 8cc07c c4e8a8")
    pants = boot = ramp("14241c 28442c 447044 6c9c5c")
    hold, aim = (70, 10, -90), (4, -4, -90)
    arm, leg = (24, 19), (32, 22)

    def torso(self, c):
        chest(c, self.skin, .88)
        c.blob([(200, 208), (240, 222), (280, 208), (276, 252), (240, 264), (204, 252)], BRONZE, 14, 2)
        c.stroke([(206, 196), (236, 214), (276, 194)], 5, "dc9c28", True)

    def cloth(self, c):
        robe(c, ramp("2a1240 4c2470 7844a0 a874c8"), 462, .86, belt=GOLD, rags=True)

    def head(self, c):
        snakes = ramp("1c2c10 3c5c18 6c9428 a8cc48")
        for i, line in enumerate(([(220, 112), (176, 96), (168, 56), (192, 36)], [(232, 96), (214, 56), (236, 24), (262, 22)], [(258, 90), (268, 52), (300, 36), (322, 46)], [(276, 96), (310, 76), (340, 90), (348, 118)], [(214, 134), (168, 134), (146, 110), (154, 84)], [(214, 158), (176, 176), (146, 164), (132, 140)])):
            for w, col in ((19, "1a0e0c"), (13, "3c5c18"), (6, "a8cc48")):
                c.stroke(line, w, col)
            x, y = line[-1]
            c.blob(oval(x, y, 13, 10), snakes, 9, 2)
            c.blob(oval(x + 4, y - 2, 2.6, 2.6), ramp("ffd020 ffffff"), 3, 0)
        face(c, self.skin, 12, chin=4)
        eye(c, 276, 134, 7, "ffe030", "1a1008", slit=True, brow="102010")
        c.stroke([(262, 168), (278, 165), (294, 169)], 2.6, "102010"), fangs(c, (274, 288), 167, 8, 2.4)

    def weapon(self, c):
        c.stroke([(-10, 172), (30, 206), (90, 214), (150, 206), (190, 172)], 13, "1a0e0c", True)
        c.stroke([(-10, 172), (30, 206), (90, 214), (150, 206), (190, 172)], 8, "3c5c18", True)
        c.stroke([(-6, 174), (90, 160), (186, 174)], 1.8, "f0ece0")
        c.stroke([(90, 150), (90, 262)], 4, "1a0e0c"), c.stroke([(90, 150), (90, 260)], 2.2, "d8ac70")
        c.facet([(82, 254), (98, 254), (90, 278)], "88d830", 1.8)


class ForgeDwarf(Folk):
    skin, sleeve = ramp("5a3424 9a6444 d09a70 f0c8a0"), ramp("3a2410 6e4a20 a87c3c d8b060")
    pants, boot = ramp("1c222e 394458 5c6a80"), ramp("2a1408 5c3014 94561c")
    arm, leg, lengths, foot = (46, 38), (50, 42), (48, 44, 38, 34), 44
    hips, feet = [(216, 408), (254, 408)], [(204, 480), (266, 480)]
    neck, shoulder, offhand = (242, 250), (206, 274), (274, 276)
    stride, lift, heavy = 34, 24, 1.3
    hold = (112, 38, 14)

    def torso(self, c):
        c.blob([(180, 290), (190, 256), (238, 244), (290, 258), (300, 300), (292, 410), (238, 422), (184, 408)], self.sleeve, 40, 0, fur=(92, 14, 20, .1))
        c.blob([(196, 296), (280, 296), (276, 396), (238, 406), (200, 396)], LEATHER, 22, 2)
        c.blob([(184, 388), (238, 398), (292, 388), (292, 410), (238, 420), (184, 410)], GOLD, 8, 2)
        c.blob(oval(240, 404, 15, 15), ramp("ffb020 fff0a0 ffffff"), 12, 2)

    def draw_parts(self):
        super().draw_parts()
        torso, head = Cel(460, 520), Cel(460, 520)
        self.torso(torso), self.head(head)
        self.add("torso", torso, (238, 410), (240, 250), 40)
        self.add("head", head, self.neck, (self.neck[0], self.neck[1] - 80), 48)

    def head(self, c):
        face(c_shift(c, 64), self.skin, 20)
        eye(c, 276, 196, 5.6, "ffb830", brow="c85810")
        c.blob([(228, 214), (262, 224), (300, 210), (312, 240), (300, 290), (282, 330, 0), (266, 304), (250, 344, 0), (236, 300), (216, 312, 0), (214, 256)], ramp("5c1c08 a83c10 e86c20 ffac48"), 26, 2.2, fur=(94, 26, 50, .22), edge=(8, 12))
        c.blob([(262, 214), (300, 208), (318, 232), (288, 228)], ramp("a83c10 e86c20 ffac48"), 9, 2)
        c.blob([(192, 204), (196, 162), (228, 138), (270, 140), (300, 164), (314, 182), (290, 188), (240, 178), (200, 212)], IRON, 22, 2.4, hard=.9)
        c.stroke([(196, 188), (246, 168), (310, 180)], 8, "dc9c28", True)
        for pts in ([(212, 164), (178, 152), (166, 112, 0), (194, 134), (230, 148)], [(278, 148), (302, 130), (310, 96, 0), (324, 134), (298, 170)]):
            c.blob(pts, BONE, 10, 2.2)

    def cloth(self, c): ...

    def weapon(self, c):
        staff(c, WOOD, 160)
        c.blob([(150, 150), (214, 150), (222, 174), (222, 228), (214, 250), (150, 250), (142, 228), (142, 174)], IRON, 18, 2.8, hard=.95)
        c.stroke([(150, 200), (214, 200)], 9, "ff8020"), c.stroke([(154, 200), (210, 200)], 4, "ffe070")


class c_shift:
    """Desenha numa parte com tudo descido `dy` pontos (para quem é baixo)."""

    def __init__(self, cel, dy):
        self.cel, self.dy = cel, dy

    def move(self, pts):
        return [(p[0], p[1] + self.dy, *p[2:]) for p in pts]

    def blob(self, pts, *a, **k):
        return self.cel.blob(self.move(pts), *a, **k)


class Gladiator(Folk):
    skin = ramp("4a2414 8a4c2c c07c50 e8ac78 ffd4a8")
    sleeve, pants, boot = skin, skin, BRONZE
    arm, leg = (36, 28), (40, 28)
    hold, aim = (104, 24, -20), (16, -14, -14)
    stride = 58

    def torso(self, c):
        chest(c, self.skin, 1.08)
        c.stroke([(244, 210), (246, 296)], 2.4, "4a2414")
        for y in (240, 264, 288):
            c.stroke([(224, y), (244, y + 6), (268, y)], 2.2, "8a4c2c", True)
        c.stroke([(198, 196), (242, 246), (284, 320)], 12, "4a2c1c")
        c.blob([(196, 306), (238, 316), (282, 306), (282, 332), (238, 344), (196, 332)], BRONZE, 10, 2)

    def cloth(self, c):
        for i, x in enumerate((196, 216, 236, 256, 276)):
            c.blob([(x - 10, 326), (x + 10, 326), (x + 11, 382), (x, 394, 0), (x - 11, 382)], ramp("5c1018 981c28 c83840 e86c60"), 8, 2, tone=.04 * (i % 2))

    def head(self, c):
        face(c, self.skin, 14)
        eye(c, 276, 134, 5.6, "f0f6ff", brow="2a1408")
        c.stroke([(262, 168), (280, 165), (294, 168)], 2.4, "4a2414")
        c.blob([(196, 160), (196, 108), (224, 80), (266, 78), (296, 100), (308, 122), (266, 118), (250, 132), (246, 170), (222, 176)], BRONZE, 26, 2.4, hard=.9)
        c.blob([(196, 112), (206, 60), (246, 40), (296, 48), (322, 76, 0), (290, 72), (250, 68), (226, 90)], ramp("5c1018 a01c28 e04c40"), 14, 2.2, fur=(270, 18, 30, .22))

    def pad(self, c, x, y):
        pauldron(c, x, y, BRONZE)

    def weapon(self, c):
        trident(c, IRON, 210)

    def held(self, c, x, y):
        shield(c, x, y - 4, BRONZE, IRON, "c83840")


class StormMage(Folk):
    skin, sleeve = ramp("5a3424 9a6444 d09a70 f0c8a0"), ramp("141048 242880 3c4cc0 6c88f0")
    pants = boot = ramp("0c0a20 1c1c40 30306c")
    hold, aim = (46, -4, -62), (14, -10, -56)

    def torso(self, c):
        chest(c, self.sleeve, .96, fur=(92, 20, 30, .12))
        c.blob([(196, 204), (240, 188), (286, 204), (270, 228), (240, 214), (212, 228)], GOLD, 10, 2)
        bolt(c, [(250, 236), (232, 268), (246, 270), (232, 302)], 3.4, "ffffff", "ffd23c")

    def cloth(self, c):
        robe(c, self.sleeve, 474, 1, belt=GOLD, rags=False)
        for x, y in ((206, 392), (270, 420)):
            bolt(c, [(x + 6, y - 20), (x - 4, y), (x + 4, y + 1), (x - 6, y + 22)], 2.2)

    def head(self, c):
        face(c, self.skin, 16)
        eye(c, 276, 132, 6, "fff27c", brow="e8ecff")
        c.blob([(236, 160), (262, 164), (296, 158), (300, 190), (288, 240, 0), (270, 222), (254, 250, 0), (236, 200)], ramp("7c88a8 b8c4dc e8ecff ffffff"), 18, 2, fur=(92, 24, 30, .2), edge=(7, 10))
        c.blob([(164, 122), (222, 96), (284, 94), (342, 112), (288, 116), (220, 120), (174, 134)], self.sleeve, 10, 2.4)
        c.blob([(204, 108), (214, 58), (186, 18), (160, 26, 0), (212, -2), (260, 38), (284, 100), (244, 104)], self.sleeve, 26, 2.4, fur=(80, 20, 24, .14))
        c.blob([(208, 96), (246, 92), (280, 88), (284, 104), (246, 108), (208, 110)], GOLD, 7, 1.8)

    def weapon(self, c):
        orb_staff(c, ramp("2040c0 60a0ff e0f4ff"), GOLD, 200)
        bolt(c, [(252, 176), (272, 154), (264, 150), (288, 130)], 3, "ffffff", "60a0ff")


class Triton(Folk):
    skin = sleeve = ramp("0c2c50 185484 2c86b0 60b8cc b0ecec")
    pants, boot = skin, ramp("0c2c50 185484 2c86b0 60b8cc")
    arm, leg, foot = (36, 28), (40, 28), 48
    hold, aim = (104, 24, -20), (14, -16, -14)

    def torso(self, c):
        chest(c, self.skin, 1.06)
        c.blob([(244, 216), (280, 214), (288, 262), (270, 306), (244, 300)], ramp("6ca8b8 a8dcd8 e8fcf4"), 20, 0)
        for y in (232, 250, 268, 286):
            c.stroke([(248, y), (264, y + 4), (282, y - 2)], 2, "2c86b0", True)
        c.blob([(196, 306), (238, 316), (282, 306), (282, 328), (238, 340), (196, 328)], GOLD, 9, 2)

    def cape(self, c):
        c.blob([(202, 176), (150, 150, 0), (172, 196), (128, 214, 0), (170, 232), (132, 274, 0), (182, 272), (160, 326, 0), (214, 298), (222, 220)], ramp("08384c 107c84 30bcb0 90f0d8"), 18, 2.2, tone=-.05)

    def head(self, c):
        c.blob([(216, 104), (214, 46, 0), (236, 72), (252, 26, 0), (264, 70), (296, 44, 0), (288, 100), (250, 96)], ramp("08384c 107c84 30bcb0 90f0d8"), 14, 2)
        face(c, self.skin, 14, chin=4)
        c.blob([(214, 140), (170, 112, 0), (186, 142), (164, 166, 0), (216, 170)], ramp("107c84 30bcb0 90f0d8"), 10, 2)
        eye(c, 276, 132, 7, "ffe860", brow="081c30")
        c.stroke([(262, 166), (278, 172), (296, 164)], 2.6, "081c30"), fangs(c, (272, 288), 168, 7, 2.4)
        for x in (250, 266, 282):
            c.stroke([(x, 182), (x + 4, 204), (x - 2, 220)], 6, "2c86b0", True)

    def weapon(self, c):
        trident(c, GOLD, 250)


class DrownedPirate(Folk):
    skin, sleeve = ramp("14343c 2c5c60 4c8c84 84bcac c4e8d4"), ramp("241014 4c1c24 7c2c34 a84850")
    pants, boot = ramp("101828 1c2c48 2c446c"), ramp("14100c 2c2418 4c3c28")
    hold, aim = (104, 24, -20), (20, -18, -20)

    def torso(self, c):
        chest(c, self.sleeve, 1, fur=(90, 14, 22, .12))
        c.blob([(230, 188), (266, 186), (272, 260), (250, 300), (234, 250)], self.skin, 14, 2)
        for y in (210, 226, 242):
            c.stroke([(244, y), (262, y - 2)], 2.4, "c4e8d4", True)
        for x, y in ((206, 220), (212, 236), (278, 290)):
            c.blob(oval(x, y, 7, 7), ramp("8a7a5c c8b890 f0e8c8"), 6, 1.6)
        c.blob([(198, 302), (238, 312), (278, 302), (280, 326), (238, 338), (198, 326)], LEATHER, 9, 2), c.blob(oval(242, 320, 13, 11), GOLD, 8, 2)

    def cloth(self, c):
        c.blob([(198, 322), (238, 332), (280, 322), (288, 420, 0), (268, 396), (256, 440, 0), (236, 400), (214, 448, 0), (200, 400), (180, 424, 0)], self.sleeve, 16, 0, fur=(92, 22, 24, .15))

    def head(self, c):
        face(c, self.skin, 18, chin=2)
        for x, y in ((262, 176), (276, 182), (290, 176), (252, 170)):  # barba de tentáculos
            c.stroke([(x, y), (x + 10, y + 26), (x + 2, y + 44)], 10, "1a0e0c", True), c.stroke([(x, y), (x + 10, y + 26), (x + 2, y + 44)], 7, "4c8c84", True)
        eye(c, 278, 132, 6.4, "80ffd0", brow="0c1c20")
        c.stroke([(230, 112), (262, 134)], 5, "14100c"), c.blob(oval(256, 130, 9, 10), ramp("14100c 2c2418"), 6, 1.6)
        c.blob([(168, 112), (188, 66), (240, 46), (298, 62), (332, 106), (290, 100), (246, 112), (210, 104)], ramp("0c0a12 1c1828 342e48"), 20, 2.6)
        c.stroke([(176, 110), (246, 98), (324, 104)], 5, "dc9c28", True), c.blob(oval(252, 76, 11, 10), BONE, 8, 1.6)

    def weapon(self, c):
        c.stroke([(108, 200), (190, 190), (262, 196), (298, 160)], 26, "1a0e0c", True)
        c.stroke([(108, 200), (190, 190), (262, 196), (298, 160)], 18, "7c889a", True)
        c.stroke([(120, 196), (190, 186), (258, 192), (290, 166)], 6, "e8f0f8", True)
        c.blob(capsule((66, 200), (108, 200), 13, 13), LEATHER, 7, 2), c.blob([(104, 176), (122, 180), (122, 222), (104, 226), (86, 214)], GOLD, 7, 2)


class Ifrit(Folk):
    skin = sleeve = ramp("3c0804 8c1c08 d84810 ff8c20 ffd060")
    pants = boot = ramp("1c0808 3c100c 6c2010 a03818")
    arm, leg, foot = (42, 32), (44, 24), 30
    hold, aim = (46, -4, -62), (14, -10, -56)

    def torso(self, c):
        chest(c, self.skin, 1.14)
        for line in ([(214, 204), (236, 232), (226, 262), (244, 300)], [(274, 204), (260, 236), (276, 262)]):
            c.stroke(line, 6, "ffd860", True), c.stroke(line, 2.4, "fffbe0", True)
        c.blob([(194, 300), (238, 310), (282, 300), (282, 326), (238, 338), (194, 326)], GOLD, 10, 2)

    def cloth(self, c):
        for x, tall, wide in ((206, 110, 54), (240, 140, 64), (274, 104, 50)):
            flame(c, x, 320 + tall, tall, wide)

    def head(self, c):
        for x, y, h in ((214, 108, 76), (240, 98, 96), (268, 96, 80), (292, 112, 54)):
            flame(c, x, y, h, 36)
        face(c, self.skin, 16, chin=8)
        for pts in ([(222, 108), (188, 92), (178, 54, 0), (204, 74), (240, 92)], [(276, 92), (296, 76), (304, 44, 0), (318, 78), (296, 108)]):
            c.blob(pts, ramp("14080c 2c1014 4c2028 744040"), 10, 2.2)
        eye(c, 276, 130, 7, "fff6a0", "1a0804", brow="3c0804")
        c.blob([(258, 160), (296, 156), (290, 176), (266, 178)], ramp("ffd860 fffbe0"), 8, 1.8), fangs(c, (266, 288), 158, 9, 3)

    def hand(self, c, x, y):
        c.blob(oval(x, y + 4, 22, 22), self.skin, 14, 2)
        flame(c, x, y + 6, 40, 24)

    def weapon(self, c):
        flame(c, 100, 214, 74, 56)
        c.blob(oval(100, 200, 16, 16), ramp("ffd860 ffffff"), 14, 0)


class FallenAngel(Winged):
    skin, sleeve = ramp("4a3c5c 8a7c98 c0b4c8 ece4f0"), SHADOW
    pants = boot = ramp("0c0a14 1c1828 34304c")
    hold, aim = (104, 24, -20), (16, -14, -14)

    def torso(self, c):
        chest(c, self.sleeve, .98)
        c.blob([(200, 200), (242, 188), (284, 204), (272, 262), (242, 280), (206, 258)], ramp("181420 342c48 584c74 8478a0"), 22, 2.2, hard=.9)
        c.facet([(243, 214), (256, 238), (243, 270), (230, 238)], "a040e0", 2)

    def cape(self, c):
        feathers(c, ramp("0a0812 1c1830 38305c 5c5090"))

    def cloth(self, c):
        robe(c, self.sleeve, 450, .84, belt=ramp("3c2060 6c3ca0 a870e0"))

    def head(self, c):
        face(c, self.skin, 12)
        c.blob([(200, 180), (196, 112), (222, 82), (268, 78), (294, 100), (272, 104), (292, 128, 0), (256, 112), (236, 122), (228, 160), (212, 196, 0)], ramp("9c94ac ccc4dc f4f0ff ffffff"), 18, 2, fur=(110, 24, 36, .2))
        eye(c, 276, 134, 6, "d060ff", brow="2a1c38")
        c.stroke([(264, 166), (290, 164)], 2.4, "4a3c5c"), c.stroke([(274, 144), (272, 160)], 2.6, "8a2ad0")
        for a, b in (((206, 72), (246, 58)), ((258, 56), (298, 62))):  # auréola quebrada
            c.stroke([a, ((a[0] + b[0]) / 2, a[1] - 14), b], 11, "1a0e0c", True), c.stroke([a, ((a[0] + b[0]) / 2, a[1] - 14), b], 7, "8a6c20", True)

    def weapon(self, c):
        sword(c, "4c4068", "a890e0", IRON, 180, 13, "d060ff")


class CorruptPaladin(Armored):
    hold = (110, 32, 22)
    metal, trim, glow = ramp("12101c 2c2838 4c4660 787090 a8a0c0"), ramp("3c1c60 6c34a0 a860e0 e0b0ff"), "d060ff"
    crest, gem = "241040 4c2080 8c48c8", "6c20b0 d080ff ffffff"

    def cape(self, c):
        c.blob([(190, 196), (250, 192), (238, 330), (226, 450, 0), (200, 420), (176, 456, 0), (150, 414), (164, 290)], ramp("140a20 2c1440 4c2468"), 30, 0, fur=(98, 30, 40, .16))

    def weapon(self, c):
        staff(c, ramp("141020 2c2440 4c4068"), 150)
        c.blob([(128, 158), (206, 154), (214, 182), (214, 220), (206, 246), (128, 242), (122, 200)], self.metal, 18, 2.8, hard=.95)
        c.facet([(150, 186), (184, 186), (184, 214), (150, 214)], "a860e0", 2)

    def held(self, c, x, y):
        shield(c, x, y - 4, self.metal, ramp("6c20b0 d080ff"), "6c34a0")


class DeathKnight(Armored):
    metal, trim, glow = ramp("0a0e18 1c2434 344058 546480 8494ac"), ramp("2c3c50 506880 80a0b8 c0e0f0"), "60e0ff"
    horns = BONE

    def pad(self, c, x, y):
        pauldron(c, x, y, self.metal, "80a0b8", BONE)

    def cape(self, c):
        c.blob([(188, 196), (250, 192), (236, 320), (224, 440, 0), (204, 396), (184, 446, 0), (162, 392), (140, 430, 0), (164, 290)], ramp("14080c 3c1018 681c28"), 30, 0, fur=(98, 30, 40, .16))

    def torso(self, c):
        super().torso(c)
        c.blob(oval(244, 232, 17, 16), BONE, 12, 2)
        for x in (237, 251):
            c.blob(oval(x, 231, 4, 5), ramp("060810 060810"), 3, 0)

    def weapon(self, c):
        sword(c, "546480", "c0d8e8", IRON, 210, 16, "60e0ff")


class LivingArmor(Armored):
    metal, trim, glow = ramp("20242c 444c5c 747e90 a8b2c0 e4ecf4"), IRON, "ff5040"
    crest, heavy = "5c1018 981c28 d84440", 1.5

    def torso(self, c):
        plate(c, self.metal, IRON)
        c.blob([(218, 214), (262, 212), (268, 252), (240, 268), (214, 250)], ramp("06060c 14101c"), 14, 2.4)  # oca
        c.blob(oval(240, 238, 9, 11), ramp("c01810 ff5040 ffd0a0"), 8, 0)

    def weapon(self, c):
        axe(c, self.metal, 200)

    def held(self, c, x, y):
        shield(c, x, y - 4, self.metal, IRON, "981c28")


class RoyalMummy(Folk):
    skin = sleeve = pants = boot = ramp("4a3c24 7c6840 b09c6c dccc9c f8f0cc")
    hold, aim = (46, -4, -62), (14, -10, -56)

    def wraps(self, c, lines):
        for line in lines:
            c.stroke(line, 3, "4a3c24", True)

    def torso(self, c):
        chest(c, self.skin, .96)
        self.wraps(c, [[(200, 214), (240, 232), (284, 212)], [(198, 246), (244, 240), (286, 262)], [(204, 284), (240, 296), (276, 274)], [(206, 318), (240, 312), (274, 326)]])
        c.blob([(192, 194), (216, 182), (240, 208), (268, 182), (292, 196), (272, 228), (240, 238), (212, 226)], GOLD, 12, 2)
        for x, y in ((220, 208), (240, 220), (262, 208)):
            c.blob(oval(x, y, 6, 6), ramp("1040a0 40a0f0 d0f0ff"), 5, 1.4)

    def cloth(self, c):
        for x, h in ((204, 416), (234, 446), (266, 404)):
            c.blob([(x - 12, 320), (x + 12, 320), (x + 8, h), (x - 10, h - 8, 0)], self.skin, 9, 2)
        c.blob([(222, 324), (262, 324), (266, 398), (242, 412, 0), (218, 398)], GOLD, 10, 2)
        for y in (346, 368):
            c.stroke([(224, y), (260, y)], 5, "1040a0")

    def head(self, c):
        face(c, self.skin, 10)
        self.wraps(c, [[(210, 150), (250, 162), (298, 148)], [(214, 172), (250, 166), (290, 184)]])
        eye(c, 278, 134, 6.4, "60ff90", brow="1a1408")
        c.blob([(196, 214), (184, 130), (206, 90), (248, 74), (290, 88), (306, 116), (262, 112), (250, 130), (246, 178), (252, 218), (222, 226)], GOLD, 24, 2.4)
        for y in (118, 144, 170, 196):
            c.stroke([(192, y), (218, y + 4), (248, y - 4)], 7, "1040a0")
        c.blob([(274, 88), (282, 58), (296, 48), (292, 70), (288, 92)], ramp("c02018 ff6040"), 7, 2)

    def weapon(self, c):
        orb_staff(c, ramp("107c40 40e880 e0ffe8"), GOLD, 190)


class CloudGiant(Folk):
    skin = sleeve = ramp("4a5c84 7c94b8 b4c8e0 e4f0fc ffffff")
    pants, boot = ramp("8c6410 d0a020 ffe060"), ramp("8c6410 d0a020 ffe060 fff8c0")
    arm, leg, foot, lengths = (54, 44), (56, 42), 50, (72, 64, 62, 52)
    hold, aim, neck = (46, -4, -62), (14, -10, -56), (248, 190)
    heavy, stride, lift = 1.6, 46, 32

    def torso(self, c):
        chest(c, self.skin, 1.2)
        c.stroke([(244, 212), (246, 298)], 2.4, "4a5c84")
        c.blob([(184, 204), (210, 180), (250, 190), (220, 250), (242, 316), (196, 330), (190, 260)], ramp("8c6410 d0a020 ffe060 fff8c0"), 20, 2)

    def cloth(self, c):
        robe(c, ramp("7ca0d0 b0d0f0 e0f4ff ffffff"), 430, 1.02, belt=GOLD)

    def head(self, c):
        face(c, self.skin, 14)
        for x, y, r in ((214, 110, 26), (240, 88, 30), (276, 86, 24), (206, 144, 22), (254, 184, 22), (282, 194, 24), (262, 214, 20)):  # cabelo e barba de nuvem
            c.blob(oval(x, y, r, r * .85), ramp("90a8c8 c8d8f0 f8fcff ffffff"), r * .8, 1.8)
        eye(c, 276, 134, 6, "ffd840", brow="ffffff")

    def weapon(self, c):
        orb_staff(c, SUN, GOLD, 210)


class LightningGuard(Armored):
    metal, trim, glow = ramp("181450 30308c 5058c8 8894f0 ccd4ff"), GOLD, "fff27c"
    crest = "8c6410 e0b020 fff080"

    def torso(self, c):
        plate(c, self.metal, GOLD)
        bolt(c, [(254, 208), (232, 242), (250, 244), (234, 274)], 4, "ffffff", "ffd23c")

    def weapon(self, c):
        staff(c, WOOD, 270)
        c.blob([(268, 190), (292, 190), (292, 210), (268, 210)], GOLD, 7, 2)
        bolt(c, [(286, 200), (318, 180), (320, 200), (366, 194)], 7, "ffffff", "ffd23c")

    def held(self, c, x, y):
        shield(c, x, y - 4, self.metal, GOLD, "e0b020")


class RoyalSorcerer(Folk):
    skin, sleeve = ramp("2c2050 4c3c80 7868b0 aca0dc e0d8ff"), ramp("280c38 501868 802c9c b450c8")
    pants = boot = ramp("140818 2c1030 481c50")
    hold, aim = (46, -4, -62), (14, -10, -56)

    def torso(self, c):
        chest(c, self.sleeve, 1, fur=(92, 22, 26, .12))
        c.blob([(186, 204), (210, 180), (246, 190), (282, 178), (300, 210), (266, 224), (240, 214), (214, 228)], ramp("9ca0b4 d8dcec ffffff"), 14, 2, fur=(100, 10, 30, .14), edge=(6, 9))
        for x, y in ((206, 208), (232, 204), (262, 206), (286, 204)):
            c.blob(oval(x, y, 2.6, 4), ramp("14101c 14101c"), 2, 0)
        c.blob(oval(244, 248, 12, 14), ramp("e0b020 fff080 ffffff"), 10, 2)

    def cloth(self, c):
        robe(c, self.sleeve, 476, 1.06, belt=GOLD, rags=False)
        c.blob([(228, 326), (256, 326), (268, 468), (222, 468)], GOLD, 10, 2)

    def cape(self, c):
        c.blob([(184, 190), (250, 186), (240, 320), (228, 474), (180, 478), (132, 466), (158, 320)], ramp("3c0810 781020 b42830 e05448"), 36, 2, fur=(96, 40, 30, .12))

    def head(self, c):
        c.blob([(196, 196), (170, 108, 0), (214, 138), (244, 182)], self.sleeve, 16, 2.2)  # gola alta
        face(c, self.skin, 18, chin=10)
        eye(c, 276, 134, 6, "fff27c", brow="140828")
        c.blob([(252, 170), (284, 168), (294, 178), (282, 216, 0), (266, 196)], ramp("140c20 30204c 54407c"), 10, 2)
        c.blob([(212, 110), (206, 60, 0), (230, 84), (246, 40, 0), (264, 80), (296, 54, 0), (294, 104), (254, 98)], GOLD, 12, 2.2, hard=.9)
        for x in (232, 270):
            c.blob(oval(x, 94, 5, 5), ramp("2050c0 80c0ff"), 4, 1.4)

    def weapon(self, c):
        orb_staff(c, ramp("c08000 ffe040 ffffe0"), ramp("3c3c8c 6c70c8 a8b0ff"), 210)
        bolt(c, [(248, 174), (268, 150), (260, 146), (282, 124)], 3)


class Golem(Folk):
    """Blocos presos um no outro. Cada espécie escolhe o material, a luz das fendas e o enfeite."""
    rock_colors = ramp("2c2a3c 504e64 7c7a90 aaa8b8 dcdce4")
    seam, eye_glow = "ffd860", "ffe04c"
    arm, leg, foot, lengths = (52, 48), (50, 46), 50, (64, 62, 54, 48)
    neck, hold, back, hit, after = (250, 200), (104, 40, 0), (212, -96, 0), (356, 18, 0), (394, 54, 0)
    heavy, stride, lift = 1.9, 46, 30
    grain = (30, 12, 8, .1)

    def __init__(self, crops=None):
        self.skin = self.sleeve = self.pants = self.boot = self.rock_colors
        super().__init__(crops)

    def rock(self, c, pts, tone=0):
        c.blob([(*p, 0) for p in pts], self.rock_colors, 20, 2.2, tone=tone, hard=.95, fur=self.grain)

    def seams(self, c, *lines):
        for line in lines:
            c.stroke(line, 5, "2a1408", True), c.stroke(line, 2.6, self.seam, True)

    def torso(self, c):
        self.rock(c, [(176, 208), (214, 176), (272, 174), (312, 206), (316, 262), (284, 302), (198, 302), (170, 258)])
        self.rock(c, [(204, 296), (278, 296), (284, 344), (238, 356), (196, 342)], -.05)
        self.seams(c, [(204, 210), (228, 236), (214, 262), (236, 288)], [(288, 208), (272, 238), (294, 262)])
        self.core(c)

    def core(self, c):
        c.blob(oval(246, 236, 17, 19), ramp(f"{self.seam} ffffff"), 15, 3, tone=-.2)

    def head(self, c):
        self.rock(c, [(212, 194), (206, 142), (226, 112), (270, 108), (298, 132), (302, 172), (282, 200)], .04)
        self.rock(c, [(250, 128), (296, 126), (308, 142), (258, 144)], -.08)
        for x in (270, 292):
            c.blob(oval(x, 153, 8, 5), ramp(f"{self.eye_glow} ffffff"), 6, 1.8)
        c.stroke([(262, 180), (278, 176), (298, 181)], 3, "1c1a28")
        self.crown(c)

    def crown(self, c): ...

    def hand(self, c, x, y):
        self.rock(c, [(x - 28, y - 12), (x + 24, y - 14), (x + 32, y + 14), (x + 18, y + 34), (x - 20, y + 34), (x - 32, y + 12)], .03)

    def shoe(self, c, x, y):
        self.rock(c, [(x - 28, y - 16), (x + 22, y - 16), (x + 40, y + 2), (x + 40, y + 12), (x - 30, y + 12)])


class GoldenGolem(Golem):
    rock_colors = ramp("3c2408 70480c ac7818 dcac34 ffe070")
    seam, eye_glow, grain = "fff8d0", "fff8c0", (30, 8, 4, .06)

    def crown(self, c):
        for x, y in ((222, 112), (246, 100), (272, 108)):
            c.shard((x, y + 14), (x, y - 36), 20, 2.2, "a86c08 e0a820 ffd860 fffbe0")


class SandGolem(Golem):
    rock_colors = ramp("4a3418 7c5c2c ac8c4c d4b874 f0dca4")
    seam, eye_glow, grain = "ff9830", "ff9830", (10, 4, 200, .09)

    def crown(self, c):
        c.blob([(210, 130), (222, 96), (262, 88), (296, 110), (300, 130), (262, 116), (232, 124)], ramp("0c4838 148c70 30c8a0 90f0d0"), 14, 2.2)
        c.blob(oval(268, 104, 9, 9), GOLD, 7, 2)

    def core(self, c):
        c.blob([(230, 222), (262, 220), (268, 244), (246, 262), (224, 244)], ramp("107c60 30c8a0 c0ffe8"), 14, 2.6)


class StainedGolem(Golem):
    rock_colors = ramp("101428 24304c 3c4c70 5c709c 8ca0c8")
    seam, eye_glow, grain = "e8f0ff", "fff080", (30, 6, 3, .05)
    panes = ("d02848 ff6c80 ffd0d8", "2060d0 60a8ff d0ecff", "d8a010 ffd840 fff8c0", "10a060 40e098 d0ffe8")

    def pane(self, c, pts, i):
        c.blob([(*p, 0) for p in pts], ramp(self.panes[i % 4]), 12, 3, tone=.04, hard=.9)

    def core(self, c):
        for i, pts in enumerate(([(196, 212), (238, 200), (236, 242)], [(242, 200), (288, 214), (250, 242)], [(192, 222), (232, 248), (206, 288)], [(252, 248), (296, 224), (280, 284)], [(238, 248), (268, 288), (214, 288)])):
            self.pane(c, pts, i)

    def crown(self, c):
        for i, pts in enumerate(([(214, 128), (196, 76), (236, 108)], [(234, 110), (248, 48), (266, 108)], [(266, 108), (308, 70), (296, 130)])):
            self.pane(c, pts, i)


class CrystalKnight(Armored):
    metal = ramp("1c3464 3c6ca8 74a8dc b4dcf8 f4fcff")
    trim, glow, heavy, stride, lift = ramp("3c2c80 7860d0 b8a4ff ece4ff"), "fff8c0", 1.1, 52, 38

    def torso(self, c):
        plate(c, self.metal, self.trim, gem="d0a020 ffe870 ffffff")
        for base, tip in (((204, 210), (156, 150)), ((214, 196), (188, 124))):
            c.shard(base, tip, 24, 2.4, "1c3464 3c6ca8 b4dcf8 f4fcff")

    def head(self, c):
        helm(c, self.metal, self.glow, trim="b8a4ff")
        for base, tip, w in (((228, 92), (208, 34), 20), ((250, 84), (252, 18), 24), ((272, 88), (296, 40), 18)):
            c.shard(base, tip, w, 2.2, "3c2c80 7860d0 b8a4ff f4f0ff")

    def weapon(self, c):
        c.shard((112, 200), (340, 200), 34, 2.8, "1c3464 74a8dc b4dcf8 ffffff")
        c.blob(capsule((66, 200), (108, 200), 13, 13), self.trim, 7, 2), c.blob(capsule((112, 176), (112, 224), 12, 12), GOLD, 6, 2)

    def held(self, c, x, y):
        shield(c, x, y - 4, self.metal, GOLD, "b8a4ff")


class BronzeColossus(Golem):
    rock_colors = ramp("1c1408 3c3014 6c5424 a0803c d4b064")
    seam, eye_glow, grain = "50e0b0", "80ffd0", (200, 10, 40, .1)
    lengths, arm = (72, 66, 58, 50), (56, 52)

    def crown(self, c):
        c.blob([(206, 138), (208, 100), (236, 76), (278, 80), (304, 108), (306, 130), (262, 108), (228, 118)], BRONZE, 18, 2.4, hard=.9)
        c.blob([(218, 92), (222, 44), (248, 26), (294, 40), (316, 70, 0), (276, 60), (262, 82)], ramp("0c4838 148c70 50e0b0"), 14, 2.2, fur=(190, 16, 20, .18))

    def core(self, c):
        c.blob(oval(246, 238, 30, 30), BRONZE, 20, 3, hard=.9)
        c.blob(oval(246, 238, 13, 13), ramp("107c60 50e0b0 e0fff0"), 11, 2)


class SunGuardian(Armored):
    metal, trim, glow = ramp("6a3404 b86c0c f0ac20 ffdc60 fffbd0"), ramp("7c1c10 c0381c f07030 ffc070"), "ffffff"
    crest, gem = "c0381c f07030 ffd060", "c01810 ff6040 ffe0c0"

    def cape(self, c):
        c.blob([(190, 196), (250, 192), (238, 320), (224, 440), (186, 446), (146, 436), (164, 290)], ramp("c4c0b0 e8e4d4 ffffff"), 30, 2, fur=(96, 34, 24, .1))

    def weapon(self, c):
        staff(c, GOLD, 250)
        for i in range(10):
            a = i * math.tau / 10
            c.facet([(282 + 24 * math.cos(a - .24), 200 + 24 * math.sin(a - .24)), (282 + 24 * math.cos(a + .24), 200 + 24 * math.sin(a + .24)), (282 + 54 * math.cos(a), 200 + 54 * math.sin(a))], "ffd860", 2)
        c.blob(oval(282, 200, 27, 27), SUN, 24, 2.6)

    def held(self, c, x, y):
        shield(c, x, y - 4, self.metal, ramp("f07030 ffd060 ffffff"), "c0381c")


class SunHerald(Winged):
    skin = ramp("5a3424 9a6444 d09a70 f0c8a0")
    sleeve = ramp("8c8070 c4b8a0 ece4cc fffcee")
    pants = boot = ramp("6a3404 b86c0c f0ac20 ffdc60")
    hold, aim = (46, -4, -62), (14, -10, -56)

    def cape(self, c):
        feathers(c, ramp("8c5404 d89410 ffcc30 ffee90 ffffff"))

    def torso(self, c):
        chest(c, self.sleeve, .94)
        c.blob([(198, 200), (242, 188), (284, 204), (268, 236), (242, 224), (212, 238)], GOLD, 12, 2)
        c.blob(oval(244, 262, 13, 13), SUN, 11, 2)

    def cloth(self, c):
        robe(c, self.sleeve, 466, .9, belt=GOLD, rags=False)
        c.blob([(226, 326), (254, 326), (264, 452), (240, 464, 0), (220, 452)], GOLD, 10, 1.8)

    def head(self, c):
        for i in range(12):
            a = i * math.tau / 12
            c.facet([(244 + 56 * math.cos(a - .13), 116 + 56 * math.sin(a - .13)), (244 + 56 * math.cos(a + .13), 116 + 56 * math.sin(a + .13)), (244 + 98 * math.cos(a), 116 + 98 * math.sin(a))], "ffd860", 2)
        c.blob(oval(244, 116, 62, 62), ramp("e89810 ffd040 fff4b0"), 30, 2.2)
        face(c, self.skin, 12, line=2)
        c.blob([(202, 170), (198, 108), (224, 82), (270, 80), (296, 106), (262, 104), (232, 120), (224, 184)], ramp("a86c08 e0a820 ffd860 fffbe0"), 18, 2, fur=(110, 22, 30, .2))
        eye(c, 276, 134, 6, "ffffff", "8c5404", brow="8c5404")
        c.stroke([(264, 166), (292, 164)], 2.4, "6c2c1c")

    def weapon(self, c):
        c.stroke([(96, 200), (270, 200)], 16, "1a0e0c"), c.stroke([(96, 200), (270, 200)], 11, "dc9c28")
        c.blob([(270, 192), (330, 160), (346, 162), (346, 238), (330, 240), (270, 208)], SUN, 18, 2.6)
        c.blob(oval(346, 200, 11, 40), ramp("6a3404 b86c0c"), 9, 2.4)


class Wendigo(Folk):
    skin = sleeve = ramp("120c1c 241c34 3c3054 5c4c78 8874a0")
    pants, boot = ramp("0c0812 1c1428 30243c"), BONE
    arm, leg, lengths = (26, 20), (30, 20), (80, 76, 66, 58)
    neck, hold, back, hit, after = (264, 204), (80, 40, 0), (212, -70, 0), (366, 10, 0), (400, 60, 0)
    stride = 62

    def torso(self, c):
        chest(c, self.skin, 1.02, fur=(96, 26, 70, .18), edge=(7, 12))
        for i in range(4):
            c.stroke([(234, 226 + i * 18), (258, 234 + i * 18), (282 - i * 5, 224 + i * 18)], 7, "1a0e0c", True), c.stroke([(234, 226 + i * 18), (258, 234 + i * 18), (282 - i * 5, 224 + i * 18)], 4, "d8c8a4", True)
        c.blob(oval(250, 244, 10, 12), ramp("6c10a0 d050ff ffd0ff"), 9, 0)

    def cloth(self, c):
        c.blob([(200, 322), (238, 330), (272, 322), (282, 396, 0), (258, 370), (244, 412, 0), (222, 372), (198, 392, 0)], self.pants, 14, 0, fur=(92, 26, 24, .18), edge=(6, 11))

    def head(self, c):
        c.blob([(196, 190), (192, 130), (220, 98), (262, 100), (272, 160), (240, 198)], self.skin, 24, 0, fur=(120, 28, 40, .2), edge=(9, 14))
        for line in ([(236, 104), (206, 56), (216, 12), (246, -2)], [(206, 56), (168, 40), (158, 14)], [(272, 100), (290, 52), (330, 32), (350, 38)], [(290, 52), (282, 14), (296, 0)]):
            c.stroke(line, 13, "1a0e0c", True), c.stroke(line, 8, "bfae8c", True)
        c.blob([(228, 112), (256, 92), (290, 100), (310, 132), (346, 168), (348, 190), (326, 196), (296, 172), (260, 174), (232, 154)], BONE, 24, 2.4)
        c.blob(oval(278, 132, 15, 14), ramp("140a18 140a18"), 6, 0), c.blob(oval(281, 133, 6, 5), ramp("d050ff ffffff"), 5, 0)
        c.blob(oval(337, 176, 4, 5), ramp("140a18 140a18"), 3, 0)
        for x, y in ((276, 172), (292, 176), (308, 184)):
            c.facet([(x - 4, y), (x + 4, y + 2), (x, y + 16)], "e8dcc0", 1.6)

    def hand(self, c, x, y):
        c.blob(oval(x, y + 2, 13, 12), self.skin, 9, 0)
        for k in (-11, -3, 5, 13):
            c.facet([(x + k - 4, y + 6), (x + k + 4, y + 6), (x + k * 1.6 + 6, y + 42)], "d8c8a4", 1.8)


class DarkEnt(Folk):
    skin = sleeve = pants = boot = ramp("140c10 2a1c1c 46302c 685044 8c7460")
    arm, leg, foot, lengths = (54, 40), (60, 46), 64, (76, 70, 52, 46)
    neck, hold, back, hit, after = (248, 206), (96, 40, 0), (212, -90, 0), (356, 18, 0), (394, 54, 0)
    heavy, stride, lift = 1.9, 36, 22
    fur = (92, 22, 30, .2)

    def leaves(self, c, spots):
        for x, y, r in spots:
            c.blob(oval(x, y, r, r * .8), ramp("12081c 241438 3c2458 5c3c80"), r * .7, 2, fur=(30, 12, 20, .22), edge=(6, 10))

    def torso(self, c):
        chest(c, self.skin, 1.2, fur=(92, 28, 60, .22))
        c.blob([(224, 220), (262, 214), (268, 262), (244, 288), (222, 260)], ramp("06040a 14081c"), 16, 2.6)
        c.blob(oval(244, 250, 10, 14), ramp("8c20d0 e070ff ffd8ff"), 10, 0)
        for line in ([(190, 200), (160, 160), (166, 128)], [(160, 160), (130, 150)], [(288, 198), (314, 160), (310, 132)]):
            c.stroke(line, 15, "1a0e0c", True), c.stroke(line, 9, "46302c", True)
        self.leaves(c, ((166, 120, 24), (130, 146, 18), (310, 126, 20)))

    def head(self, c):
        c.blob([(210, 206), (204, 128), (222, 92), (270, 86), (300, 116), (302, 180), (280, 212), (244, 204)], self.skin, 36, 2.2, fur=(94, 24, 40, .22))
        for pts in ([(254, 132), (282, 138), (276, 154), (256, 148)], [(290, 138), (304, 134), (300, 150)]):
            c.blob(pts, ramp("8c20d0 e070ff ffffff"), 6, 2.4)
        c.blob([(250, 172), (268, 184), (280, 170, 0), (290, 188), (302, 176, 0), (294, 204), (262, 204)], ramp("06040a 14081c"), 8, 2)
        for line in ([(228, 100), (204, 56), (212, 26)], [(204, 56), (172, 44)], [(266, 92), (280, 48), (310, 30)], [(280, 48), (268, 20)]):
            c.stroke(line, 14, "1a0e0c", True), c.stroke(line, 8, "685044", True)
        self.leaves(c, ((212, 34, 30), (172, 52, 22), (310, 36, 28), (262, 30, 24), (248, 70, 34)))

    def hand(self, c, x, y):
        c.blob(oval(x, y + 2, 24, 20), self.skin, 14, 2, fur=(92, 14, 10, .2))
        for dx, long in ((-18, 40), (-4, 52), (12, 48), (24, 34)):
            c.stroke([(x + dx, y + 8), (x + dx * 1.4, y + long)], 11, "1a0e0c", True), c.stroke([(x + dx, y + 8), (x + dx * 1.4, y + long)], 7, "46302c", True)

    def shoe(self, c, x, y):
        for dx in (-34, -6, 26, 46):
            c.stroke([(x, y - 22), (x + dx * .6, y - 4), (x + dx, y + 10)], 17, "1a0e0c", True), c.stroke([(x, y - 22), (x + dx * .6, y - 4), (x + dx, y + 10)], 12, "46302c", True)


class Gargoyle(Winged):
    skin = sleeve = pants = boot = ramp("181c28 30384c 505c74 7c8ca4 b4c0d4")
    arm, leg, foot = (34, 24), (40, 24), 40
    hold, back, hit, after = (84, 30, 0), (212, -80, 0), (362, 10, 0), (396, 52, 0)
    beat = .16

    def cape(self, c):
        bat_wing(c, ramp("14122c 2c2a58 48488c 7070bc"))

    def torso(self, c):
        chest(c, self.skin, 1.06, fur=(30, 10, 20, .1))
        for line in ([(204, 212), (240, 236), (280, 214)], [(244, 234), (246, 300)]):
            c.stroke(line, 3, "181c28", True)
        bolt(c, [(216, 244), (230, 264), (220, 268), (232, 296)], 2.6, "ffffff", "8080ff")

    def cloth(self, c):
        c.blob([(208, 320), (238, 328), (272, 320), (266, 366), (240, 388, 0), (214, 366)], LEATHER, 14, 2)

    def head(self, c):
        for pts in ([(222, 112), (182, 108), (160, 60, 0), (188, 84), (232, 90)], [(270, 92), (280, 60), (314, 34, 0), (302, 70), (298, 108)]):
            c.blob(pts, ramp("181c28 30384c 505c74 b4c0d4"), 11, 2.2)
        c.blob([(208, 140), (168, 108, 0), (194, 154), (214, 164)], self.skin, 9, 2)
        face(c, self.skin, 30, chin=10)
        eye(c, 276, 130, 7, "fff27c", brow="0c0e18")
        c.blob([(262, 160), (312, 154), (300, 180), (270, 182)], MOUTH, 9, 2), fangs(c, (270, 300), 158, 14, 3.4), fangs(c, (280, 292), 180, -10, 3)

    def hand(self, c, x, y):
        c.blob(oval(x, y + 2, 15, 14), self.skin, 9, 1.8)
        for k in (-10, -2, 6, 13):
            c.facet([(x + k - 4, y + 8), (x + k + 4, y + 8), (x + k * 1.5 + 6, y + 32)], "e0e8f4", 1.6)


class NagaWarrior(Folk):
    """Meio mulher, meio serpente: a cauda enrolada faz o papel das pernas."""
    skin = sleeve = ramp("0c2c48 14507c 2484a8 58bcc4 b0ece4")
    pants = boot = skin
    hold, aim = (104, 24, -20), (16, -14, -14)

    def draw_parts(self):
        super().draw_parts()
        for side in ("back", "front"):
            del self.parts[side + "thigh"], self.parts[side + "shin"]
        coil = Cel(460, 520)
        for line, w in (([(236, 336), (250, 396), (222, 440), (150, 452), (104, 432), (60, 456), (30, 440)], 56), ([(230, 420), (262, 456), (330, 462), (340, 440), (296, 430), (250, 444), (190, 470), (120, 468)], 40)):
            for width, col in ((w + 8, "1a0e0c"), (w, "14507c"), (w * .62, "2484a8"), (w * .2, "b0ece4")):
                coil.stroke(line, width, col, True)
        for x, y in ((244, 376), (236, 420), (172, 446), (112, 440), (300, 458)):
            coil.blob([(x - 9, y), (x, y - 9), (x + 9, y), (x, y + 9)], ramp("d8a020 ffe870"), 6, 1.4)
        self.add("coil", coil, (238, 340), (240, 460), 36)

    def layers(self, move, t):
        p = self.pose(move, t)
        lean, out = p["torso"], []
        base = np.array([p["x"], p["y"] + (60 * min(1, t / .8) ** 2 if move == "fall" else 0)], float)
        self.put(out, "coil", self.joint("coil") + base, 0, 1 + .03 * math.sin(math.tau * t * 2), 1 - (.25 * min(1, t / .8) if move == "fall" else 0))
        torso = self.put(out, "torso", self.joint("torso") + base, lean)
        self.put(out, "head", self.on(torso, "head"), lean + p["head"])
        spot = place(torso, (self.shoulder[0] + 40, self.shoulder[1] + 40))
        for name, angle in (("upper", p["arm"] + lean * .5), ("fore", p["fore"] + lean * .5), ("weapon", p["weapon"])):
            m = self.put(out, name, spot, angle - self.parts[name][0].rest)
            spot = place(m, self.joint(name, "b"))
        self.put(out, "off", self.on(torso, "off") + [p["ox"] * .4, p["oy"] * .4], lean * .6 + p["off"])
        return out, p["tilt"] * .7

    def torso(self, c):
        chest(c, self.skin, .92)
        c.blob([(204, 212), (240, 228), (278, 210), (274, 250), (240, 262), (206, 250)], BRONZE, 14, 2)
        c.blob([(208, 320), (238, 330), (272, 320), (272, 344), (238, 354), (208, 344)], GOLD, 9, 2)

    def head(self, c):
        c.blob([(230, 100), (176, 94), (146, 140, 0), (182, 138), (156, 190, 0), (200, 176), (196, 224, 0), (236, 186)], ramp("14083c 2c1870 4c34a8 8868e0"), 18, 2.2)
        face(c, self.skin, 10, chin=2)
        eye(c, 276, 134, 6.4, "ffe860", slit=True, brow="081c30")
        c.stroke([(264, 168), (280, 166), (294, 170)], 2.6, "6c1c40")
        c.blob([(204, 112), (214, 80), (244, 76), (240, 56, 0), (262, 74), (290, 82), (298, 106), (256, 100)], GOLD, 12, 2.2)

    def weapon(self, c):
        trident(c, GOLD, 240)

    def held(self, c, x, y):
        shield(c, x, y - 4, BRONZE, GOLD, "2484a8")


class AshLord(Armored):
    metal, trim, glow = ramp("100c10 241c20 3c3034 5c4c4c 847068"), ramp("8c2008 d85010 ff9020 ffe070"), "ffd020"
    horns, gem = ramp("14080c 3c1410 6c2414 a84820"), "d85010 ffb030 fff0a0"

    def cape(self, c):
        c.blob([(188, 196), (250, 192), (236, 320), (222, 436, 0), (200, 402), (178, 448, 0), (156, 396), (136, 434, 0), (164, 290)], ramp("140c10 2c1c1c 4c2820"), 30, 0, fur=(98, 30, 40, .16))
        for x, y in ((178, 448), (222, 434), (138, 432)):
            flame(c, x, y + 4, 34, 24)

    def head(self, c):
        super().head(c)
        for x, h in ((232, 60), (256, 74), (280, 50)):
            flame(c, x, 82, h, 28)

    def torso(self, c):
        super().torso(c)
        for line in ([(208, 210), (228, 238), (216, 266)], [(280, 214), (264, 244), (278, 268)]):
            c.stroke(line, 4, "ff7010", True)

    def weapon(self, c):
        sword(c, "5c2010", "ff8020", IRON, 200, 17, "ffe070")
        for x in (170, 230, 286):
            flame(c, x, 192, 34, 22)


FOLK_HIGH = {"gorgon": Gorgon, "forgeDwarf": ForgeDwarf, "gladiator": Gladiator, "stormMage": StormMage, "triton": Triton, "drownedPirate": DrownedPirate, "ifrit": Ifrit,
             "fallenAngel": FallenAngel, "corruptPaladin": CorruptPaladin, "deathKnight": DeathKnight, "livingArmor": LivingArmor, "royalMummy": RoyalMummy, "cloudGiant": CloudGiant,
             "lightningGuard": LightningGuard, "royalSorcerer": RoyalSorcerer, "goldenGolem": GoldenGolem, "sandGolem": SandGolem, "stainedGolem": StainedGolem, "crystalKnight": CrystalKnight,
             "bronzeColossus": BronzeColossus, "sunGuardian": SunGuardian, "sunHerald": SunHerald, "wendigo": Wendigo, "darkEnt": DarkEnt, "gargoyle": Gargoyle, "nagaWarrior": NagaWarrior,
             "ashLord": AshLord}
