"""Criaturas de duas pernas pintadas por ink.py. Os movimentos são os de biped.py; cada espécie desenha cabeça, tronco e o que carrega."""
import math

import numpy as np

from biped import Biped
from ink import PAD, Cel, ramp
from kit import BONE, GOLD, IRON, LEATHER, MOUTH, WOOD, Rig, capsule, eye, fangs, flame, oval
from puppet import keys, place, reach

W, H = 460, 520


class Folk(Rig, Biped):
    """Virado para a direita, com 480 de chão. Mede perto de 380 pontos de altura."""
    ground, middle = 480, 238
    hips, feet = [(222, 344), (246, 344)], [(204, 480), (262, 480)]
    neck, shoulder, offhand = (242, 186), (208, 212), (270, 214)
    sole = np.array([0, 12])
    skin, sleeve, pants, boot = LEATHER, LEATHER, LEATHER, LEATHER
    arm, leg = (30, 24), (36, 26)  # larguras em cima e embaixo
    lengths = (62, 54, 66, 58)  # braço, antebraço, coxa, canela
    foot = 34
    aim = None  # ângulos do ataque de longe; sem eles, golpeia de cima para baixo
    stride, lift = 52, 40
    hold = (108, 30, -40)
    fur = edge = None

    def __init__(self, crops=None):
        super().__init__(crops)
        shift = lambda p: (p[0] + PAD, p[1] + PAD)
        self.hips, self.feet = [shift(p) for p in self.hips], [shift(p) for p in self.feet]

    def draw_parts(self):
        torso, head = Cel(W, H), Cel(W, H)
        self.torso(torso)
        self.add("torso", torso, (238, 336), (240, 180), 40)
        self.head(head)
        self.add("head", head, self.neck, (self.neck[0], self.neck[1] - 80), 48)
        a, f, t, s = self.lengths
        for name, long, wide, colors, z in (("upper", a, self.arm, self.sleeve, 60), ("fore", f, (self.arm[1], self.arm[1] * .86), self.skin, 62)):
            cel = Cel(180, 180)
            cel.blob(capsule((90, 50), (90, 50 + long), *wide), colors, wide[0] * .55, 0, fur=self.fur, edge=self.edge)
            if name == "fore":
                self.cuff(cel, 90, 50, long)
                self.hand(cel, 90, 52 + long)
            else:
                self.pad(cel, 90, 50)
            self.add(name, cel, (90, 50), (90, 50 + long), z)
        for side, z, k in (("back", 24, .74), ("front", 30, 1)):
            thigh, shin = Cel(180, 200), Cel(180, 200)
            thigh.blob(capsule((80, 50), (80, 50 + t), self.leg[0], self.leg[1]), self.pants, self.leg[0] * .55, 0, fur=self.fur, edge=self.edge)
            shin.blob(capsule((80, 50), (80, 50 + s), self.leg[1], self.leg[1] * .8), self.pants, self.leg[1] * .55, 0, fur=self.fur, edge=self.edge)
            self.shoe(shin, 80, 50 + s)
            self.add(side + "thigh", thigh.shade(k), (80, 50), (80, 50 + t), z)
            self.add(side + "shin", shin.shade(k), (80, 50), (80, 50 + s), z - 2)
        for name, draw, a, b, z in (("weapon", self.weapon, (90, 200), (190, 200), 61), ("off", self.off, self.offhand, (self.offhand[0] + 40, self.offhand[1] + 60), 34), ("cloth", self.cloth, (236, 320), (236, 440), 42), ("cape", self.cape, (212, 200), (190, 420), 12)):
            cel = Cel(520, 420) if name == "weapon" else Cel(W, H)
            draw(cel)
            if cel.pic[..., 3].any():
                self.add(name, cel, a, b, z)

    # ---------- o que cada espécie troca ----------
    def torso(self, c): ...
    def head(self, c): ...
    def cuff(self, c, x, y, long): ...
    def pad(self, c, x, y): ...
    def cloth(self, c): ...
    def cape(self, c): ...
    def weapon(self, c): ...

    def hand(self, c, x, y):
        c.blob(oval(x, y + 4, self.arm[1] * .52, self.arm[1] * .56), self.skin, 9, 1.8)
        for k in (-3, 3):
            c.stroke([(x + k, y + 4), (x + k + 1, y + 13)], 1.4, "1a1420")

    def shoe(self, c, x, y):
        w = self.foot
        c.blob([(x - w * .4, y - 8), (x + w * .3, y - 8), (x + w * .62, y + 2), (x + w * .8, y + 11), (x - w * .42, y + 12)], self.boot, 9, 2)

    def off(self, c):
        """O outro braço, atrás do corpo."""
        x, y = self.offhand
        c.blob(capsule((x, y), (x + 24, y + 50), *self.arm), self.sleeve, 14, 0, fur=self.fur, edge=self.edge)
        c.blob(capsule((x + 24, y + 50), (x + 64, y + 66), self.arm[1], self.arm[1] * .8), self.skin, 11, 0, fur=self.fur, edge=self.edge)
        self.held(c, x + 70, y + 68)
        c.blob(oval(x + 70, y + 68, self.arm[1] * .5, self.arm[1] * .48), self.skin, 8, 1.8)
        c.shade(.82)

    def held(self, c, x, y): ...

    # ---------- movimento ----------
    def pose(self, move, t):
        p = super().pose(move, t)
        if move == "blow" and self.aim:  # aponta, solta e volta
            a, f, w = self.hold
            u, v, z = self.aim
            k = keys([(0, a, f, w, 0, 0, 0), (.2, (a + u) / 2, (f + v) / 2, (w + z) / 2, -5, -6, -6), (.36, u, v, z, -9, -12, -10), (.5, u - 8, v - 12, z - 6, 9, 16, 14), (.62, u, v, z, 7, 12, 10), (1, a, f, w, 0, 0, 0)], t)
            p = self.neutral()
            p.update(arm=k[0], fore=k[1], weapon=k[2], torso=k[3], x=k[4], off=k[5], head=-k[3] * .5, cloth=k[3])
        return p

    def layers(self, move, t):
        p = self.pose(move, t)
        root, lean, out = np.array([p["x"], p["y"]], float), p["torso"], []
        torso = self.put(out, "torso", self.joint("torso") + root, lean)
        self.put(out, "head", self.on(torso, "head"), lean + p["head"])
        if "cape" in self.parts:
            self.put(out, "cape", self.on(torso, "cape"), lean * .5 + p["cloth"] * .8)
        swing = np.array([p["turn"], p["turn"] * .1])
        spot = place(torso, (self.shoulder[0] + PAD, self.shoulder[1] + PAD)) + swing
        m = None
        for name, angle in (("upper", p["arm"] + lean * .5), ("fore", p["fore"] + lean * .5), ("weapon", p["weapon"])):
            if name not in self.parts:
                continue
            m = self.put(out, name, spot, angle - self.parts[name][0].rest)
            spot = place(m, self.joint(name, "b"))
        if "off" in self.parts:
            self.put(out, "off", self.on(torso, "off") + [p["ox"] * .4, p["oy"] * .4], lean * .6 + p["off"])
        for i, side in enumerate(("back", "front")):
            thigh, shin = self.parts[side + "thigh"][0], self.parts[side + "shin"][0]
            hip = np.array(self.hips[i]) + root + [lean * .25, 0]
            a1, a2, knee = reach(hip, np.array(p["feet"][i]) - self.sole, thigh.length, shin.length, -1)
            self.put(out, side + "thigh", hip, a1 - thigh.rest)
            self.put(out, side + "shin", knee, a2 - shin.rest + p["toe"][i] * .5)
        if "cloth" in self.parts:
            self.put(out, "cloth", self.joint("cloth") + root, lean * .3 + p["cloth"] * .35)
        return out, p["tilt"]


# ---------- peças que várias espécies usam ----------
def chest(c, colors, wide=1.0, fur=None, edge=None, tone=0, hard=.75):
    x = lambda v: 238 + (v - 238) * wide
    c.blob([(x(196), 208), (x(216), 184), (242, 178), (x(270), 188), (x(288), 214), (x(286), 256), (x(272), 300), (x(276), 340), (238, 350), (x(202), 340), (x(206), 298), (x(194), 254)], colors, 34, 0, fur=fur, edge=edge, tone=tone, hard=hard)


def robe(c, colors, long=470, wide=1.0, fur=(92, 30, 60, .14), rags=True, belt=None, tone=0):
    x = lambda v: 238 + (v - 238) * wide
    hem = [(x(330), long), (x(306), long - 14, 0), (x(284), long + 4), (x(262), long - 12, 0), (x(236), long + 6), (x(212), long - 12, 0), (x(188), long + 2), (x(168), long - 14, 0), (x(150), long - 4)] if rags else [(x(326), long), (238, long + 8), (x(152), long)]
    c.blob([(x(200), 300), (238, 292), (x(278), 300), (x(292), 350), (x(312), 410), *hem, (x(168), 400), (x(190), 345)], colors, 36, 0, fur=fur, tone=tone)
    for a, b in ((214, 190), (244, 250), (266, 300)):
        c.stroke([(x(a), 318), (x((a + b) / 2), 390), (x(b), long - 20)], 3, "%02x%02x%02x" % tuple(int(v) for v in colors[0][::-1]), True)
    if belt is not None:
        c.blob([(x(198), 300), (238, 308), (x(280), 300), (x(281), 318), (238, 326), (x(197), 318)], belt, 8, 2)


def hood(c, colors, inside="0c0a18"):
    """Capuz com o vão do rosto para a direita."""
    c.blob([(198, 190), (194, 140), (210, 98), (246, 82, 0), (284, 100), (298, 136), (292, 172), (262, 194), (228, 200)], colors, 30, 0, fur=(105, 24, 40, .14))
    c.blob([(244, 176), (240, 140), (256, 112), (282, 114), (294, 140), (286, 170), (264, 184)], ramp(f"{inside} {inside}"), 10, 2)


def skull(c, x=0, y=0, colors=BONE, glow="ff5030", jaw=True):
    if jaw:
        c.blob([(236 + x, 158 + y), (262 + x, 168 + y), (292 + x, 160 + y), (290 + x, 180 + y), (264 + x, 190 + y), (240 + x, 180 + y)], colors, 12, 2, tone=-.08)
    c.blob([(206 + x, 134 + y), (212 + x, 104 + y), (244 + x, 88 + y), (280 + x, 98 + y), (296 + x, 126 + y), (298 + x, 154 + y), (290 + x, 168 + y), (256 + x, 168 + y), (236 + x, 164 + y), (216 + x, 154 + y)], colors, 34, 2, fur=(20, 10, 12, .1), tone=.04)
    for ex, r in ((264, 13), (289, 9)):
        c.blob(oval(ex + x, 134 + y, r, 13), ramp("140c12 140c12"), 6, 0)
        c.blob(oval(ex + x + 1, 135 + y, 4, 4), ramp(f"{glow} ffffff"), 6, 0, tone=-.4)
    c.facet([(278 + x, 146 + y), (285 + x, 146 + y), (283 + x, 157 + y), (277 + x, 156 + y)], "140c12")
    for tx in range(246, 294, 8):
        c.stroke([(tx + x, 161 + y), (tx + x, 171 + y)], 1.6, "2a1c18")


def face(c, colors, nose=20, tone=.04, wide=1.0, chin=0, line=0):
    """Cabeça de gente virada para a direita, com 100 de altura."""
    c.blob([(206, 142), (208, 108), (234, 88), (268, 90), (288, 108), (294, 128), (294 + nose, 146), (292, 154), (290, 170), (276, 188 + chin), (244, 190 + chin * .5), (218, 172)], colors, 32, line, tone=tone, fur=(100, 10, 14, .07))


def ribs(c, colors=BONE):
    c.blob([(228, 190), (246, 190), (250, 260), (246, 336), (230, 336), (232, 260)], colors, 8, 2)
    for i, w in enumerate((44, 48, 46, 38)):
        y = 206 + i * 22
        c.blob([(238 - w, y + 6), (238, y - 4), (238 + w, y + 6), (238 + w * .9, y + 15), (238, y + 7), (238 - w * .9, y + 15)], colors, 6, 2)
    c.blob([(200, 326), (238, 318), (276, 326), (266, 350), (238, 344), (210, 350)], colors, 11, 2)


def staff(c, colors=WOOD, long=230):
    c.blob([(20, 195), (20 + long, 194), (20 + long, 205), (20, 206)], colors, 5, 2.2, fur=(0, 14, 14, .15))


# ---------- espécies ----------
class Thief(Folk):
    """Capuz verde, lenço no rosto e facas."""
    skin, sleeve, pants, boot = ramp("5a3424 9a6444 d09a70 f0c8a0"), ramp("14241e 28463a 3f6b55 63967a"), ramp("1c1a22 34303e 524c5e 746e82"), LEATHER
    hold, aim, stride = (104, 24, -20), (18, -20, -24), 58

    def torso(self, c):
        chest(c, self.sleeve, .92, fur=(90, 14, 20, .1))
        c.stroke([(204, 200), (240, 260), (282, 316)], 9, "4a2c1c")
        for x, y in ((222, 230), (240, 258), (258, 286)):
            c.facet([(x - 4, y - 2), (x + 5, y - 6), (x + 16, y + 14), (x + 8, y + 18)], "b8c4d0", 1.4)
        c.blob([(200, 312), (238, 320), (278, 312), (278, 330), (238, 340), (200, 330)], LEATHER, 8, 2)

    def head(self, c):
        face(c, self.skin, 14)
        c.blob([(196, 186), (192, 138), (206, 96), (244, 74, 0), (282, 92), (296, 116), (268, 112), (254, 122), (246, 150), (246, 178), (262, 196), (226, 202)], self.sleeve, 24, 2, fur=(105, 20, 26, .14))
        c.blob([(248, 146), (276, 150), (304, 146), (300, 176), (280, 196), (252, 188)], ramp("4a1418 8a2a28 c0503c"), 16, 2)
        eye(c, 279, 130, 5, "e8f0ff", brow="2a1a14")

    def cape(self, c):
        c.blob([(196, 190), (246, 190), (240, 300), (222, 420, 0), (196, 392), (172, 424, 0), (158, 380), (178, 270)], ramp("0e1a16 1e362c 325846"), 26, 0, fur=(98, 28, 30, .14))

    def dagger(self, c, x, y):
        c.facet([(x + 14, y - 6), (x + 62, y - 4), (x + 76, y), (x + 62, y + 5), (x + 14, y + 6)], "b8c4d0", 2)
        c.facet([(x + 14, y - 6), (x + 62, y - 4), (x + 76, y), (x + 14, y)], "f0f6fa")
        c.blob(capsule((x - 10, y), (x + 8, y), 9, 9), LEATHER, 5, 2)
        c.blob(capsule((x + 12, y - 12), (x + 12, y + 12), 7, 7), GOLD, 4, 2)

    def weapon(self, c):
        self.dagger(c, 90, 200)

    def held(self, c, x, y):
        self.dagger(c, x, y)


class Zombie(Folk):
    """Pele verde-acinzentada, roupa rasgada e braços estendidos."""
    skin, sleeve = ramp("1e2a24 3e5444 64805c 92ac7c c4d4a4"), ramp("241c2e 40344e 5e4e6e 82708e")
    pants, boot = ramp("1c1a26 34303f 504a5c"), ramp("1e2a24 3e5444 64805c 92ac7c")
    hold, back, hit, after = (62, 6, 0), (-60, -90, 0), (356, 18, 0), (394, 54, 0)
    stride, lift, heavy = 38, 16, .6

    def torso(self, c):
        chest(c, self.sleeve, 1, fur=(90, 16, 24, .13))
        c.blob([(240, 222), (276, 214), (284, 252), (266, 286), (242, 270)], self.skin, 16, 2)
        for y in (232, 246, 260):
            c.stroke([(248, y), (262, y - 4), (276, y)], 3, "e0d8b8", True)
        c.blob([(210, 262), (226, 256), (230, 274), (214, 280)], ramp("3a0c14 6e1c20 a03430"), 8, 1.4)

    def head(self, c):
        face(c, self.skin, 12, chin=2)
        c.blob([(200, 140), (204, 100), (232, 80), (262, 80), (252, 98), (232, 106), (226, 130), (214, 150, 0)], ramp("16141c 2c2834 484252"), 10, 1.6, fur=(110, 16, 20, .2), edge=(8, 10))
        eye(c, 276, 128, 7, "ffe870", "1a1018")
        c.blob([(262, 160), (290, 158), (288, 176), (266, 178)], MOUTH, 8, 1.8)
        fangs(c, (270, 282), 160, 7, 3, "e0d8a8")
        c.stroke([(224, 122), (240, 138), (234, 156)], 2.4, "3a1a20")
        for k in (128, 140, 150):
            c.stroke([(226, k), (242, k - 4)], 1.5, "3a1a20")

    def cloth(self, c):
        c.blob([(204, 322), (238, 330), (274, 322), (280, 376, 0), (262, 360), (248, 392, 0), (230, 364), (212, 386, 0), (202, 350)], self.sleeve, 14, 0, fur=(92, 18, 16, .15))


class BoneArcher(Folk):
    skin = sleeve = pants = boot = BONE
    arm, leg = (15, 13), (17, 14)
    hold, aim, foot = (70, 10, -90), (4, -4, -90), 30

    def torso(self, c):
        ribs(c)
        c.stroke([(204, 196), (238, 262), (276, 326)], 8, "4a2c1c")

    def head(self, c):
        skull(c, glow="60e0ff")
        c.blob([(200, 146), (196, 108), (222, 78), (262, 74), (290, 92), (298, 116), (262, 104), (232, 116), (222, 150), (226, 184, 0), (206, 176)], ramp("2a1c14 503824 7c5a38 a88454"), 16, 2, fur=(110, 20, 22, .16))

    def cape(self, c):
        for x, y in ((150, 146), (164, 138), (178, 134)):  # aljava com flechas
            c.stroke([(x, y), (x + 34, y + 90)], 4, "82552f")
            c.facet([(x - 9, y + 4), (x, y - 18), (x + 8, y - 2), (x + 6, y + 14)], "c04438", 1.6)
        c.blob(capsule((180, 206), (214, 310), 34, 28), LEATHER, 14, 2.4)

    def weapon(self, c):
        """Arco: a mão no meio, as pontas para cima e para baixo depois de girar."""
        c.stroke([(-10, 172), (30, 206), (90, 214), (150, 206), (190, 172)], 13, "1a0e0c", True)
        c.stroke([(-10, 172), (30, 206), (90, 214), (150, 206), (190, 172)], 8, "a0703f", True)
        c.stroke([(-6, 174), (90, 160), (186, 174)], 1.8, "f0ece0")
        c.stroke([(90, 150), (90, 262)], 4, "1a0e0c")
        c.stroke([(90, 150), (90, 260)], 2.2, "d8ac70")
        c.facet([(82, 254), (98, 254), (90, 276)], "e8f0f6", 1.8)


class CursedMiner(Folk):
    """Mineiro morto com lampião roxo e picareta."""
    skin, sleeve = ramp("20182e 3e3252 645280 9480b0"), ramp("2c1c18 503428 7a5440 a27a5c")
    pants, boot = ramp("161828 2a2e46 454a68 666c8c"), ramp("140e10 2c2022 4a3838")
    arm, leg = (34, 28), (38, 30)

    def torso(self, c):
        chest(c, self.sleeve, 1.04, fur=(90, 14, 20, .12))
        for x in (214, 266):
            c.stroke([(x, 188), (x + (238 - x) * .1, 260), (x, 334)], 9, "2a2e46")
        c.blob([(208, 280), (238, 284), (272, 280), (274, 340), (238, 348), (204, 340)], self.pants, 16, 1.8)
        c.blob(oval(216, 280, 5, 5), GOLD, 4, 1.4), c.blob(oval(264, 280, 5, 5), GOLD, 4, 1.4)

    def head(self, c):
        face(c, self.skin, 18)
        c.blob([(232, 158), (258, 162), (290, 158), (296, 176), (276, 212, 0), (252, 206), (232, 186)], ramp("34303e 5c566a 8c869a c0bccc"), 14, 1.6, fur=(92, 20, 26, .2), edge=(8, 10))
        eye(c, 276, 134, 6, "c070ff", brow="1a1224")
        c.blob([(196, 126), (202, 92), (236, 72), (274, 80), (296, 104), (312, 116), (290, 122), (244, 116), (204, 134)], ramp("4a3208 8c6414 d09c28 f8dc70"), 22, 2.2)
        c.blob(oval(286, 100, 13, 12), IRON, 8, 2)
        c.blob(oval(289, 100, 8, 8), ramp("c070ff f0d8ff"), 6, 0)

    def held(self, c, x, y):
        c.stroke([(x, y), (x, y + 22)], 3, "1c222e")
        c.blob([(x - 15, y + 26), (x + 15, y + 26), (x + 18, y + 58), (x - 18, y + 58)], ramp("8a3cd0 c880ff f8e8ff"), 14, 2.4)
        for k in (-15, 0, 15):
            c.stroke([(x + k, y + 26), (x + k * 1.1, y + 58)], 2.4, "1c222e")
        c.blob(capsule((x - 16, y + 24), (x + 16, y + 24), 8, 8), IRON, 5, 2), c.blob(capsule((x - 18, y + 60), (x + 18, y + 60), 8, 8), IRON, 5, 2)

    def weapon(self, c):
        staff(c, WOOD, 170)
        c.blob([(172, 200), (166, 158), (148, 120, 0), (188, 150), (198, 200), (188, 250), (148, 282, 0), (166, 242)], IRON, 9, 2.4, hard=.9)


class SwampWitch(Folk):
    skin, sleeve = ramp("26381c 4a662c 7c9c44 b4cc70"), ramp("1c2418 34442a 526642 788e60")
    pants = boot = ramp("14160e 282c1c 40442c")
    hold, aim, neck = (46, -4, -62), (14, -10, -56), (250, 190)

    def torso(self, c):
        chest(c, self.sleeve, .9, fur=(92, 20, 30, .15))
        for x, y, r in ((222, 206, 8), (240, 214, 9), (260, 210, 8)):
            c.blob(oval(x, y, r, r), BONE, 6, 1.8)

    def cloth(self, c):
        robe(c, self.sleeve, 470, .94, belt=ramp("3a2410 6e4a20 a87c3c"))
        for x, y in ((196, 400), (270, 430), (222, 446)):
            c.blob([(x, y), (x + 12, y - 8), (x + 22, y + 2), (x + 10, y + 12)], ramp("5c7a30 98b850"), 6, 1.4)

    def head(self, c):
        c.blob([(210, 120), (240, 110), (246, 160), (236, 214, 0), (222, 200), (206, 236, 0), (192, 200), (180, 218, 0), (190, 160)], ramp("3c4438 6c7866 a4b09c d8e0d0"), 14, 0, fur=(96, 28, 34, .2))
        face(c, self.skin, 34, chin=12)
        c.blob(oval(310, 142, 4, 4), self.skin, 4, 1.2)
        eye(c, 276, 128, 6, "ffe040", brow="141c0c")
        c.stroke([(258, 166), (276, 162), (292, 168)], 2.4, "1a1c10")
        fangs(c, (282,), 164, 7, 2.6)
        c.blob([(168, 118), (214, 96), (268, 88), (316, 104), (334, 118), (280, 112), (222, 118), (176, 132)], ramp("181420 302a3e 4e465e"), 10, 2.2)
        c.blob([(206, 104), (214, 56), (190, 18), (168, 14, 0), (216, 4), (250, 40), (278, 92), (240, 100)], ramp("181420 302a3e 4e465e 70688a"), 20, 2.2, fur=(80, 20, 20, .14))
        c.blob([(206, 92), (240, 90), (276, 80), (280, 94), (240, 104), (206, 106)], ramp("4a6420 86a83c c4dc70"), 7, 1.6)

    def weapon(self, c):
        staff(c, WOOD, 210)
        c.blob([(222, 190), (246, 170), (274, 176), (280, 200), (262, 222), (236, 216)], ramp("2c1a10 553420 82552f"), 9, 2.2)
        c.blob(oval(256, 197, 14, 14), ramp("3c7a18 80d840 e0ffa0"), 13, 2)


class SpearTroll(Folk):
    skin = sleeve = ramp("0e2430 1e4a52 347a70 5ea88c 98d4a8")
    pants, boot = LEATHER, ramp("0e2430 1e4a52 347a70 5ea88c")
    arm, leg, foot, lengths = (40, 32), (44, 34), 44, (70, 62, 62, 52)
    hold, back, hit, after = (100, 12, -34), (168, -30, -10), (372, 2, 0), (386, 10, 6)
    neck = (256, 196)

    def torso(self, c):
        chest(c, self.skin, 1.16, fur=(90, 12, 18, .09))
        c.blob([(246, 218), (280, 214), (290, 256), (270, 306), (244, 300)], ramp("5e8c70 9cc49c d0e8c0"), 20, 0, tone=-.05)
        c.stroke([(196, 200), (240, 250), (290, 300)], 10, "553420")
        for k in range(4):
            c.facet([(208 + k * 20, 214 + k * 22), (218 + k * 20, 210 + k * 22), (218 + k * 20, 230 + k * 22)], "f0e8d0", 1.2)

    def cloth(self, c):
        c.blob([(188, 316), (238, 326), (290, 316), (294, 376, 0), (272, 364), (256, 402, 0), (232, 374), (208, 398, 0), (186, 360)], ramp("4a1c14 8a3c22 c06c38"), 14, 0, fur=(92, 18, 20, .16))
        c.blob([(186, 312), (238, 322), (292, 312), (292, 332), (238, 344), (186, 332)], WOOD, 9, 2)

    def head(self, c):
        c.blob([(204, 132), (178, 96), (148, 90, 0), (166, 130), (200, 158)], self.skin, 12, 2)
        face(c, self.skin, 40, chin=6)
        c.blob([(224, 100), (232, 40, 0), (246, 70), (262, 26, 0), (264, 68), (290, 48, 0), (282, 98), (250, 92)], ramp("6e2410 c05018 f08c30"), 14, 2, fur=(270, 20, 16, .2))
        eye(c, 280, 126, 6, "ffd030", brow="081c20")
        c.stroke([(262, 164), (282, 160), (298, 164)], 2.6, "081c20")
        for x in (272, 292):
            c.facet([(x - 5, 166), (x + 5, 166), (x + 2, 138)], "f4ecd4", 1.8)
        c.stroke([(244, 118), (256, 140), (252, 158)], 4, "e8e0c8", True)

    def weapon(self, c):
        staff(c, WOOD, 270)
        c.facet([(286, 200), (300, 182), (356, 200), (300, 218)], "7c889a", 2.6)
        c.facet([(286, 200), (300, 182), (356, 200)], "d8e4ec")
        c.blob([(268, 190), (288, 192), (288, 208), (268, 210)], ramp("6e2410 c05018 f08c30"), 7, 2)
        for x in (258, 268):
            c.facet([(x, 208), (x + 8, 208), (x - 4, 236)], "c05018", 1.4)


class Acolyte(Folk):
    """Túnica branca manchada, máscara dourada e maça de incenso."""
    skin, sleeve = ramp("7a5c50 b8968a e4c8b8"), ramp("5c5668 9c96a4 d4d0d0 f8f6ec")
    pants = boot = ramp("3a3028 645444 94805f")

    def torso(self, c):
        chest(c, self.sleeve, .96, fur=(92, 20, 30, .1))
        c.blob([(226, 184), (252, 184), (256, 344), (222, 344)], GOLD, 10, 1.8)
        c.facet([(239, 212), (250, 236), (239, 262), (228, 236)], "6e1c20", 1.4)
        c.facet([(239, 222), (245, 236), (239, 251), (233, 236)], "ffd860")

    def cloth(self, c):
        robe(c, self.sleeve, 470, .92, belt=GOLD, fur=(92, 30, 60, .1))
        c.blob([(226, 326), (252, 326), (262, 452), (242, 464, 0), (222, 452)], GOLD, 10, 1.8)

    def head(self, c):
        hood(c, self.sleeve, "2a1c14")
        c.blob([(250, 176), (246, 138), (262, 116), (284, 118), (296, 140), (290, 170), (272, 188, 0)], GOLD, 20, 2, hard=.9)
        eye(c, 279, 142, 5.5, "fffbe0", "2a1408")
        c.stroke([(276, 166), (292, 164)], 2.6, "4a2a08")
        c.stroke([(262, 150), (264, 168)], 3, "8a1c20")
        for a in range(-60, 61, 30):
            r = math.radians(a - 90)
            c.facet([(246 + 48 * math.cos(r - .09), 128 + 48 * math.sin(r - .09)), (246 + 48 * math.cos(r + .09), 128 + 48 * math.sin(r + .09)), (246 + 72 * math.cos(r), 128 + 72 * math.sin(r))], "ffd860", 1.8)

    def weapon(self, c):
        staff(c, GOLD, 130)
        for i in range(8):
            a = i * math.pi / 4
            c.facet([(172 + 18 * math.cos(a - .3), 200 + 18 * math.sin(a - .3)), (172 + 18 * math.cos(a + .3), 200 + 18 * math.sin(a + .3)), (172 + 40 * math.cos(a), 200 + 40 * math.sin(a))], "ffd860", 2)
        c.blob(oval(172, 200, 22, 22), ramp("dc9c28 ffe890 ffffff"), 20, 2.4)


class LivingStatue(Folk):
    """Cavaleiro de mármore rachado com ouro nas rachaduras."""
    skin = sleeve = pants = boot = ramp("4e4c5c 86848e bcb8b8 e8e4da ffffff")
    arm, leg, foot = (40, 34), (42, 36), 40
    heavy, lift, stride = 1.5, 28, 44

    def cracks(self, c, *lines):
        for line in lines:
            c.stroke(line, 4, "5a4a48", True)
            c.stroke(line, 2, "ffd860", True)

    def torso(self, c):
        chest(c, self.skin, 1.14, hard=.9)
        c.blob([(200, 200), (240, 190), (286, 204), (284, 262), (240, 280), (202, 262)], self.skin, 24, 2.2, tone=.06, hard=.9)
        c.stroke([(242, 196), (244, 276)], 2.2, "86848e")
        self.cracks(c, [(212, 214), (230, 236), (224, 258), (240, 272)], [(270, 210), (262, 230), (276, 250)])

    def cloth(self, c):
        for i, x in enumerate((194, 216, 238, 260, 282)):
            c.blob([(x - 13, 322), (x + 13, 322), (x + 14, 378), (x, 390, 0), (x - 14, 378)], self.skin, 10, 2, tone=.03 * (i % 2), hard=.9)
        c.blob([(186, 312), (238, 320), (292, 312), (292, 332), (238, 342), (186, 332)], GOLD, 8, 2)

    def head(self, c):
        face(c, self.skin, 10, wide=1, line=2)
        c.blob([(198, 176), (196, 118), (218, 84), (256, 76), (288, 92), (298, 118), (272, 116), (262, 128), (262, 160), (268, 188), (226, 198)], self.skin, 24, 2.2, tone=.03, hard=.9)
        c.blob([(206, 96), (214, 52), (246, 32), (288, 44), (268, 60), (246, 76), (232, 92)], ramp("6e5210 c09428 ffe080"), 14, 2.2, fur=(200, 20, 16, .16))
        c.blob(oval(281, 134, 8, 4), ramp("ffd860 ffffff"), 6, 1.8)
        c.stroke([(272, 166), (288, 164)], 2.2, "4e4c5c")
        self.cracks(c, [(212, 116), (228, 130), (222, 150), (236, 166)])

    def weapon(self, c):
        c.facet([(116, 186), (260, 188), (292, 200), (260, 212), (116, 214)], "bcb8b8", 2.6)
        c.facet([(116, 186), (260, 188), (292, 200), (116, 200)], "f4f0e8")
        c.stroke([(160, 192), (176, 202), (170, 210)], 2, "ffd860")
        c.blob(capsule((66, 200), (106, 200), 13, 13), GOLD, 7, 2), c.blob(capsule((112, 172), (112, 228), 13, 13), GOLD, 7, 2)

    def held(self, c, x, y):
        c.blob([(x - 20, y - 52), (x + 14, y - 58), (x + 40, y - 40), (x + 36, y + 20), (x + 10, y + 56, 0), (x - 20, y + 20)], self.skin, 26, 2.6, hard=.9)
        c.stroke([(x + 10, y - 46), (x + 10, y + 42)], 6, "dc9c28"), c.stroke([(x - 14, y - 10), (x + 34, y - 12)], 6, "dc9c28")


class QuartzGolem(Folk):
    """Blocos de pedra presos por cristais roxos que faíscam."""
    skin = sleeve = pants = boot = ramp("2c2a3c 504e64 7c7a90 aaa8b8 dcdce4")
    arm, leg, foot, lengths = (52, 48), (50, 46), 50, (64, 62, 54, 48)
    neck, hold, back, hit, after = (250, 200), (104, 40, 0), (212, -96, 0), (356, 18, 0), (394, 54, 0)
    heavy, stride, lift = 1.9, 46, 30
    crystal = "3c1e8c 7c50e0 b898ff f4ecff"

    def rock(self, c, pts, tone=0):
        c.blob([(*p, 0) for p in pts], self.skin, 20, 2.2, tone=tone, hard=.95, fur=(30, 12, 8, .1))

    def torso(self, c):
        for base, tip, w in (((196, 216), (150, 136), 28), ((214, 196), (190, 104), 30), ((176, 240), (118, 184), 22)):
            c.shard(base, tip, w, 2.4, self.crystal)
        self.rock(c, [(180, 210), (214, 180), (272, 178), (308, 208), (312, 262), (282, 300), (200, 300), (174, 258)])
        self.rock(c, [(204, 296), (278, 296), (284, 344), (238, 356), (196, 342)], -.05)
        c.shard((246, 272), (246, 200), 34, 2.4, self.crystal)
        for line in ([(204, 206), (222, 230), (212, 256)], [(286, 210), (276, 236), (292, 258)]):
            c.stroke(line, 3, "b898ff", True)

    def head(self, c):
        self.rock(c, [(212, 194), (206, 142), (226, 112), (270, 108), (298, 132), (302, 172), (282, 200)], .04)
        self.rock(c, [(250, 128), (296, 126), (308, 142), (258, 144)], -.08)
        for x in (270, 292):
            c.blob(oval(x, 153, 8, 5), ramp("ffe04c ffffff"), 6, 1.8)
        c.stroke([(262, 180), (278, 176), (298, 181)], 3, "1c1a28")
        for base, tip, w in (((226, 118), (206, 62), 20), ((246, 112), (244, 46), 22), ((266, 112), (282, 66), 17)):
            c.shard(base, tip, w, 2.2, self.crystal)

    def hand(self, c, x, y):
        self.rock(c, [(x - 28, y - 12), (x + 24, y - 14), (x + 32, y + 14), (x + 18, y + 34), (x - 20, y + 34), (x - 32, y + 12)], .03)
        c.shard((x - 4, y + 8), (x - 4, y + 48), 16, 1.8, self.crystal)

    def shoe(self, c, x, y):
        self.rock(c, [(x - 28, y - 16), (x + 22, y - 16), (x + 40, y + 2), (x + 40, y + 12), (x - 30, y + 12)])


class OrcShaman(Folk):
    skin = ramp("12260e 26481a 40702a 68a040 a4d070")
    sleeve, pants, boot = skin, LEATHER, LEATHER
    arm, leg = (34, 28), (38, 28)
    hold, aim, neck = (46, -4, -62), (14, -10, -56), (252, 192)

    def torso(self, c):
        chest(c, self.skin, 1.04)
        c.blob([(190, 204), (216, 182), (250, 180), (286, 194), (296, 220), (262, 228), (238, 216), (214, 232), (194, 226)], ramp("3a2418 6a4830 9c7450 c8a47c"), 16, 2, fur=(100, 18, 40, .2), edge=(10, 11))
        for x, y in ((226, 240), (242, 246), (258, 242)):
            c.facet([(x - 5, y - 6), (x + 5, y - 6), (x, y + 14)], "f0e8d0", 1.6)

    def cloth(self, c):
        robe(c, ramp("3c0e0c 742018 b04024 dc7438"), 440, .86, belt=LEATHER)
        c.blob([(224, 322), (254, 322), (258, 412, 0), (240, 402), (222, 414, 0)], LEATHER, 10, 1.8)
        flame(c, 240, 392, 48, 26, 1.6)

    def head(self, c):
        c.blob([(208, 132), (184, 112), (158, 112, 0), (180, 142), (206, 154)], self.skin, 10, 2)
        face(c, self.skin, 14, chin=4)
        eye(c, 276, 134, 6, "ff8a20", brow="0a1808")
        c.stroke([(258, 168), (276, 164), (294, 168)], 2.6, "0a1808")
        for x in (270, 288):
            c.facet([(x - 4, 170), (x + 4, 170), (x + 1, 148)], "f4ecd4", 1.6)
        for y in (146, 154):
            c.stroke([(248, y), (262, y + 2)], 3, "f07820")
        c.blob([(202, 126), (206, 94), (240, 76), (280, 88), (296, 114), (290, 122), (268, 108), (236, 108), (212, 130)], BONE, 16, 2.2)
        for s in ((216, 88, 184, 36), (270, 84, 292, 30)):
            c.stroke([(s[0], s[1]), ((s[0] + s[2]) / 2 - 6, (s[1] + s[3]) / 2), (s[2], s[3])], 14, "1a0e0c", True), c.stroke([(s[0], s[1]), ((s[0] + s[2]) / 2 - 6, (s[1] + s[3]) / 2), (s[2], s[3])], 9, "bfae8c", True)
        for x, h in ((232, 60), (246, 70), (258, 58)):
            c.blob([(x - 7, 86), (x - 6, 86 - h * .6), (x, 86 - h, 0), (x + 7, 86 - h * .6), (x + 6, 86)], ramp("8a1c12 e05020 ffb040"), 7, 1.8)

    def weapon(self, c):
        staff(c, WOOD, 200)
        c.blob([(210, 186), (232, 170), (262, 176), (272, 200), (262, 224), (232, 230), (210, 214)], BONE, 18, 2.2)
        c.blob(oval(238, 190, 7, 6), ramp("ff7a20 fff0a0"), 5, 1.6), c.blob(oval(238, 211, 7, 6), ramp("ff7a20 fff0a0"), 5, 1.6)
        for pts in ([(268, 200), (300, 176), (296, 192), (328, 196, 0), (296, 210), (302, 226), (268, 206)],):
            c.blob(pts, ramp("e05020 ffb040 fff0a0"), 14, 2)


class IceBarbarian(Folk):
    skin = sleeve = ramp("3e5a7c 6c90b0 a4c4d8 d8ecf4")
    pants, boot = LEATHER, ramp("4c6078 8ca4b8 ccdce8 ffffff")
    arm, leg, hold = (42, 34), (42, 32), (88, 8, -8)

    def torso(self, c):
        chest(c, self.skin, 1.12)
        c.stroke([(244, 214), (246, 296)], 2.4, "3e5a7c")
        for y in (236, 262, 284):
            c.stroke([(222, y), (244, y + 6), (270, y)], 2.2, "5a80a4", True)
        c.blob([(186, 208), (208, 180), (246, 176), (288, 190), (300, 216), (270, 214), (242, 206), (212, 222), (196, 232)], ramp("5c7088 98b0c4 d4e4ee ffffff"), 16, 2, fur=(120, 16, 40, .18), edge=(10, 12))

    def cloth(self, c):
        c.blob([(192, 318), (238, 326), (286, 318), (290, 384, 0), (266, 372), (244, 398, 0), (218, 374), (194, 390, 0)], ramp("5c7088 98b0c4 d4e4ee ffffff"), 18, 0, fur=(94, 20, 40, .2), edge=(8, 12))
        c.blob([(190, 312), (238, 322), (288, 312), (288, 332), (238, 342), (190, 332)], LEATHER, 9, 2)
        c.blob(oval(242, 328, 13, 13), IRON, 9, 2)

    def cape(self, c):
        c.blob([(190, 200), (250, 196), (236, 320), (222, 426, 0), (196, 404), (172, 430, 0), (152, 390), (170, 280)], ramp("2c4468 4c6c98 7ca0c8 b4d0e8"), 26, 0, fur=(98, 26, 50, .2), edge=(7, 14))

    def head(self, c):
        face(c, self.skin, 14)
        c.blob([(240, 150), (262, 158), (296, 154), (300, 176), (284, 222, 0), (268, 212), (256, 226, 0), (238, 190)], ramp("6c90b0 b8d8ec f0faff ffffff"), 14, 1.8, fur=(94, 22, 30, .2), edge=(7, 10))
        eye(c, 276, 134, 6, "60e0ff", brow="e8f4fc")
        c.blob([(200, 142), (200, 104), (226, 80), (264, 78), (294, 100), (300, 122), (260, 112), (226, 122), (214, 150)], IRON, 20, 2.2, hard=.9)
        c.blob([(284, 108), (296, 110), (298, 142), (288, 140)], IRON, 5, 1.8)
        for pts in ([(214, 100), (176, 86), (164, 44, 0), (190, 62), (226, 80)], [(272, 86), (300, 70), (312, 26, 0), (322, 66), (290, 100)]):
            c.blob(pts, BONE, 11, 2.2)

    def weapon(self, c):
        staff(c, WOOD, 180)
        c.blob([(168, 190), (164, 158), (140, 124, 0), (196, 118), (232, 140, 0), (212, 168), (206, 192)], ramp("0f3a78 2f8fd8 8cdcff e8fcff"), 18, 2.6, hard=.95)
        c.blob([(160, 188), (212, 188), (212, 212), (160, 212)], IRON, 9, 2.2)


class Yeti(Folk):
    skin = ramp("30507c 5480ac 88b0d0")
    sleeve = pants = ramp("54709c 90b0d0 cce0f0 f8fcff ffffff")
    boot = skin
    arm, leg, foot, lengths = (56, 46), (56, 44), 50, (76, 68, 54, 46)
    neck, hold, back, hit, after = (262, 212), (100, 52, 0), (212, -96, 0), (356, 18, 0), (394, 54, 0)
    fur, edge = (92, 20, 46, .2), (10, 13)
    heavy, stride, lift = 1.6, 50, 34
    shoulder, offhand = (200, 218), (286, 222)

    def torso(self, c):
        c.blob([(168, 236), (184, 190), (230, 168), (284, 180), (314, 220), (312, 290), (288, 344), (238, 360), (188, 344), (170, 296)], self.pants, 46, 0, fur=(94, 24, 110, .2), edge=(11, 14))
        c.blob([(246, 222), (286, 216), (302, 252), (288, 300), (254, 304), (238, 262)], self.skin, 24, 2, tone=.05)
        for y in (252, 276):
            c.stroke([(252, y), (270, y + 6), (292, y)], 2.4, "30507c", True)

    def head(self, c):
        c.blob([(204, 172), (206, 124), (232, 92), (274, 92), (302, 120), (308, 164), (290, 204), (240, 214), (212, 200)], self.pants, 36, 0, fur=(110, 20, 50, .2), edge=(11, 13))
        c.blob([(248, 158), (254, 128), (284, 124), (306, 142), (312, 168), (296, 194), (262, 192)], self.skin, 22, 2, tone=.1)
        eye(c, 272, 146, 5.5, "ffd840", brow="16283e"), eye(c, 297, 148, 4.4, "ffd840")
        c.blob([(264, 170), (308, 168), (302, 190), (272, 190)], MOUTH, 9, 1.8)
        fangs(c, (274, 298), 170, 9, 3.4), fangs(c, (281, 291), 190, -11, 3.6)
        for pts in ([(220, 108), (192, 84), (190, 44, 0), (212, 66), (240, 90)], [(278, 94), (294, 72), (298, 34, 0), (314, 68), (298, 110)]):
            c.blob(pts, ramp("243850 48688c 80a4c4"), 11, 2.2)

    def held(self, c, x, y):
        c.blob(oval(x + 6, y - 12, 34, 32), ramp("7ca4cc b8d8ee ecf8ff ffffff"), 30, 2.4, fur=(30, 8, 20, .1))


class Ghoul(Folk):
    skin = sleeve = ramp("241a30 463454 70587e a088a8 d0bccc")
    pants, boot = ramp("1c1420 36263a 54405a"), skin
    arm, leg, lengths = (26, 22), (30, 22), (74, 70, 62, 54)
    neck, hold, back, hit, after = (268, 210), (78, 40, 0), (212, -70, 0), (366, 10, 0), (400, 60, 0)
    stride = 64

    def torso(self, c):
        c.blob([(186, 230), (206, 196), (246, 184), (286, 206), (288, 246), (262, 286), (268, 336), (236, 350), (204, 336), (210, 290), (190, 262)], self.skin, 30, 0, fur=(92, 12, 20, .1))
        for i in range(4):
            c.stroke([(234, 224 + i * 17), (258, 230 + i * 17), (280 - i * 5, 222 + i * 17)], 3, "241a30", True)
        for x, y in ((190, 210), (178, 228), (182, 250)):
            c.facet([(x, y - 6), (x + 12, y + 8), (x - 14, y - 4)], "d0bccc", 1.8)

    def cloth(self, c):
        c.blob([(200, 322), (238, 330), (272, 322), (274, 380, 0), (254, 362), (238, 394, 0), (218, 364), (200, 378, 0)], self.pants, 14, 0, fur=(92, 18, 14, .15))

    def head(self, c):
        c.blob([(210, 128), (182, 88, 0), (194, 138), (212, 154)], self.skin, 9, 2)
        face(c, self.skin, 8, chin=8)
        eye(c, 274, 130, 8, "ff4060", "140a18", brow="140a18")
        c.blob([(252, 158), (298, 152), (298, 184), (274, 196), (254, 184)], MOUTH, 12, 2)
        fangs(c, (262, 274, 286, 295), 157, 13, 3.6, "f4ecd8"), fangs(c, (268, 281, 291), 190, -11, 3.4, "f4ecd8")
        c.stroke([(262, 186), (270, 200), (258, 208)], 7, "c04060", True)

    def hand(self, c, x, y):
        c.blob(oval(x, y + 2, 14, 13), self.skin, 9, 0)
        for k in (-11, -3, 5, 13):
            c.facet([(x + k - 4, y + 6), (x + k + 4, y + 6), (x + k * 1.5 + 5, y + 36)], "e0d0c8", 1.8)


class Necromancer(Folk):
    skin, sleeve = BONE, ramp("100c1c 241c3c 3e325e 5e5086")
    pants = boot = ramp("0c0a14 1c1828 302a42")
    hold, aim = (46, -4, -62), (14, -10, -56)

    def torso(self, c):
        chest(c, self.sleeve, 1, fur=(92, 22, 30, .14))
        c.blob([(190, 208), (212, 184), (246, 178), (282, 190), (296, 214), (268, 222), (240, 212), (212, 224)], ramp("28460e 4c8420 8cd840"), 10, 2)
        for x in (208, 240, 274):
            c.blob(oval(x, 208, 11, 12), BONE, 9, 2)
            c.blob(oval(x - 3, 207, 2.4, 3), ramp("140c12 140c12"), 3, 0), c.blob(oval(x + 4, 207, 2.4, 3), ramp("140c12 140c12"), 3, 0)

    def cloth(self, c):
        robe(c, self.sleeve, 474, 1, belt=BONE)
        for x, y in ((206, 380), (268, 372), (240, 424)):
            c.stroke([(x, y - 14), (x + 8, y), (x, y + 14)], 3, "8cd840", True)

    def cape(self, c):
        c.blob([(192, 194), (250, 190), (238, 320), (220, 474, 0), (194, 452), (166, 480, 0), (138, 440), (164, 300)], ramp("0c0818 1a1230 2c2048"), 30, 0, fur=(98, 34, 40, .16))

    def head(self, c):
        hood(c, self.sleeve)
        skull(c, 6, 8, glow="80ff30")
        c.blob([(196, 180), (194, 132), (212, 92), (250, 74, 0), (288, 94), (300, 116), (270, 108), (246, 118), (236, 146), (236, 184), (216, 200)], self.sleeve, 20, 2.2, fur=(105, 24, 26, .16))

    def weapon(self, c):
        staff(c, ramp("141020 2c2440 4c4068"), 210)
        for pts in ([(226, 194), (262, 156), (300, 170, 0), (268, 178), (244, 200)], [(226, 206), (262, 244), (300, 230, 0), (268, 222), (244, 200)]):
            c.blob(pts, BONE, 9, 2.2)
        c.blob(oval(266, 200, 17, 17), ramp("2c7a10 80e830 f0ffc0"), 16, 2.2)


class Vampire(Folk):
    skin, sleeve = ramp("6a6480 a8a4bc d8d6e4 f8f8ff"), ramp("180c14 34141e 5c1c28 8a2c34")
    pants, boot = ramp("0c0a12 1c1822 342e3e"), ramp("0a080e 1a1620 3a3444")
    hold, back, hit, after = (70, -6, 0), (200, -80, 0), (362, 6, 0), (396, 40, 0)

    def torso(self, c):
        chest(c, self.pants, .98, fur=(92, 16, 16, .1))
        c.blob([(232, 186), (262, 186), (274, 250), (256, 330), (240, 262)], ramp("5a1018 a01c28 d84440"), 14, 2)
        c.blob([(238, 190), (264, 188), (262, 216), (250, 234, 0), (240, 214)], ramp("a8a4bc e8e6f0 ffffff"), 10, 1.8)
        c.blob(oval(251, 212, 6, 7), ramp("a01020 ff5050"), 5, 1.6)

    def cape(self, c):
        c.blob([(194, 176), (252, 176), (252, 300), (270, 440, 0), (232, 424), (206, 470, 0), (176, 440), (140, 472, 0), (126, 420), (112, 440, 0), (146, 290)], ramp("0c0810 1a121e 2e2234"), 40, 0, fur=(100, 36, 50, .14))
        c.blob([(214, 220), (248, 210), (244, 320), (222, 440, 0), (196, 420), (200, 310)], ramp("5a1018 981c28 c83840"), 22, 0, fur=(94, 30, 26, .16))

    def head(self, c):
        c.blob([(196, 206), (180, 130, 0), (214, 152), (244, 184), (228, 210)], ramp("180c14 5a1018 a01c28"), 16, 2.2)
        c.blob([(208, 134), (186, 112, 0), (200, 146), (214, 156)], self.skin, 8, 2)
        face(c, self.skin, 14, chin=8)
        c.blob([(202, 146), (200, 106), (226, 78), (266, 76), (290, 98), (272, 100), (290, 120, 0), (256, 108), (234, 116), (224, 140), (216, 160, 0)], ramp("0c0a12 24202e 48425a"), 14, 2, fur=(200, 22, 24, .2))
        eye(c, 276, 134, 5.6, "ff3040", brow="0c0a12")
        c.stroke([(262, 168), (278, 166), (294, 170)], 2.4, "5a1018")
        fangs(c, (272, 287), 168, 10, 2.6)
        c.stroke([(288, 180), (287, 190)], 2.2, "c81c28")

    def hand(self, c, x, y):
        c.blob(oval(x, y + 2, 12, 12), self.skin, 9, 1.6)
        for k in (-9, -3, 3, 9):
            c.facet([(x + k - 3, y + 6), (x + k + 3, y + 6), (x + k * 1.5 + 3, y + 28)], "d8d6e4", 1.6)


FOLK = {"thief": Thief, "zombie": Zombie, "boneArcher": BoneArcher, "cursedMiner": CursedMiner, "swampWitch": SwampWitch, "spearTroll": SpearTroll, "acolyte": Acolyte, "livingStatue": LivingStatue,
        "quartzGolem": QuartzGolem, "orcShaman": OrcShaman, "iceBarbarian": IceBarbarian, "yeti": Yeti, "ghoul": Ghoul, "necromancer": Necromancer, "vampire": Vampire}
