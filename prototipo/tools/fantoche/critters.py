"""Insetos, voadores, serpentes, saltadores e fantasmas pintados por ink.py. Todos olham para a direita, com 300 de chão."""
import copy
import math

import cv2
import numpy as np

from floaters import Floater
from ink import PAD, SS, Cel, curve, ramp
from kit import BONE, GOLD, MOUTH, TAU, Rig, bolt, capsule, eye, fangs, flame, oval
from puppet import ease, keys, place

W, H = 460, 360


def motion(move, t):
    """Corpo inteiro: x, y, giro, cabeça, boca, aperto (largura e altura) e `down`, de 0 a 1 na queda."""
    s = lambda late=0, k=1: math.sin(TAU * t * k - late)
    p = dict(x=0, y=0, lean=0, nod=0, gape=0, sx=1, sy=1, down=0, up=0)
    if move == "idle":
        p.update(y=2 * s(), nod=2 * s(.8), gape=3 + 3 * s(1.2), sy=1 + .015 * s())
    elif move == "run":
        p.update(y=2 * s(0, 2), lean=2 * s(.4, 2), nod=3 * s(.8), gape=5)
    elif move == "blow":
        x, y, lean, nod, gape = keys([(0, 0, 0, 0, 0, 0), (.2, -16, 3, -5, -6, 10), (.36, -30, 5, -9, -12, 22), (.5, 58, -4, 9, 12, 30), (.6, 62, 0, 7, 10, 0), (1, 0, 0, 0, 0, 0)], t)
        p.update(x=x, y=y, lean=lean, nod=nod, gape=gape, up=max(0, -x / 30))
    elif move == "cast":
        k = ease(t / .4)
        q = s(0, 2) if t > .4 else 0
        p.update(y=2 * q, lean=-9 * k, nod=-14 * k + 2 * q, gape=16 * k + 3 * q, up=k)
    elif move == "hurt":
        k = math.sin(math.pi * t ** .6)
        p.update(x=-24 * k, lean=-9 * k, nod=-14 * k, gape=16 * k, sx=1 + .06 * k, sy=1 - .08 * k)
    else:
        p.update(down=min(1, t / .8) ** 1.8)
    return p


class Critter(Rig):
    ground, middle = 300, 215

    def flip(self, k, angle, center, height):
        """Deslocamento para o corpo girar `angle` e acabar deitado a `height` do chão. O giro do quadro é em volta do pé."""
        a = math.radians(-angle * k)
        c, s = math.cos(a), math.sin(a)
        pivot, center = np.array([self.middle, self.ground - 6], float), np.array(center, float) + PAD
        goal = center + (np.array([self.middle, self.ground - height]) - center) * k
        d = goal - pivot
        return pivot + [c * d[0] - s * d[1], s * d[0] + c * d[1]] - center

    def squash(self, out, sx, sy):
        """Achata tudo contra o chão."""
        m = np.array([[sx, 0], [0, sy]])
        off = np.array([self.middle * (1 - sx), self.ground * (1 - sy)])
        return [(part, np.hstack([m @ a[:, :2], (m @ a[:, 2] + off)[:, None]])) for part, a in out]


# ---------- muitas pernas ----------
class Bug(Critter):
    """Partes: body, head, abdomen (opcional) e pernas de `legs`: (quadril, joelho, pé), do fundo para a frente."""
    heart, lying = (215, 220), 46
    neck, waist = (290, 210), (180, 210)
    shell, leg_color, leg_wide, far = BONE, BONE, (13, 9, 5), (20, -8)
    swing = 13

    def draw_parts(self):
        for name, at, z in (("body", self.heart, 40), ("head", self.neck, 46), ("abdomen", self.waist, 36)):
            cel = Cel(W, H)
            if hasattr(self, name):
                getattr(self, name)(cel)
                self.add(name, cel, at, (at[0] + 60, at[1]), z)
        w0, w1, w2 = self.leg_wide
        for i, (hip, knee, foot) in enumerate(self.legs):
            for name, k, z in ((f"near{i}", 1, 50), (f"far{i}", .66, 20)):
                cel = Cel(W, H)
                cel.blob(capsule(hip, knee, w0, w1), self.leg_color, w0 * .5, 0), cel.blob(capsule(knee, foot, w1, w2, 1), self.leg_color, w1 * .5, 0)
                self.leg_marks(cel, hip, knee, foot)
                self.add(name, cel.shade(k), hip, knee, z)

    def leg_marks(self, c, hip, knee, foot): ...

    def layers(self, move, t):
        p, out = motion(move, t), []
        k = p["down"]
        root = self.flip(k, -172, self.heart, self.lying) if k else np.array([p["x"], p["y"]])
        body = self.put(out, "body", self.joint("body") + root, p["lean"])
        self.put(out, "head", self.on(body, "head"), p["lean"] + p["nod"] + 12 * k)
        if "abdomen" in self.parts:
            self.put(out, "abdomen", self.on(body, "abdomen"), p["lean"] * .5 + self.sting(move, t, p))
        n = len(self.legs)
        for i in range(n):
            for side, name in enumerate((f"near{i}", f"far{i}")):
                turn = 0
                if move == "run":
                    turn = self.swing * math.sin(TAU * (t + i * .5 + side * .5 + i / n * .3))
                elif move in ("blow", "cast") and i == n - 1:
                    turn = -26 * p["up"]
                turn += (10 if i < n / 2 else -10) * k + (0 if not k else 5 * math.sin(9 * t + i))
                self.put(out, name, self.on(body, name) + (np.array(self.far) if side else 0), turn, 1, 1 - .25 * k)
        return out, -172 * k

    def sting(self, move, t, p):
        return 2 * math.sin(TAU * t) if move in ("idle", "run") else -8 * p["up"]


class Cockroach(Bug):
    leg_color = ramp("1c0c08 4c2010 84401c b87038")
    legs = [((180, 238), (142, 238), (112, 298)), ((224, 242), (214, 262), (196, 298)), ((272, 238), (300, 240), (314, 298))]
    neck, heart, lying = (296, 216), (215, 220), 34

    def leg_marks(self, c, hip, knee, foot):
        for u in (.25, .5, .75):
            x, y = knee[0] + (foot[0] - knee[0]) * u, knee[1] + (foot[1] - knee[1]) * u
            c.stroke([(x, y), (x - 8, y + 5)], 2.4, "1c0c08")

    def body(self, c):
        brown = ramp("240c08 5c2410 984820 d08038 f4c078")
        c.blob([(84, 238), (140, 214), (230, 206), (300, 212), (300, 246), (240, 260), (150, 258)], ramp("3c1c10 7c4820 b87c40"), 20, 0)
        for x in range(130, 290, 22):
            c.stroke([(x, 238), (x + 5, 250), (x + 2, 258)], 2.4, "3c1c10")
        c.blob([(66, 250, 0), (100, 208), (160, 176), (230, 168), (282, 184), (292, 214), (250, 230), (170, 238)], brown, 40, 0, tone=.04)
        c.stroke([(274, 192), (190, 204), (90, 240)], 2.6, "240c08")
        for a, b in (((250, 190), (150, 196)), ((250, 214), (160, 224)), ((220, 178), (140, 190))):
            c.stroke([a, ((a[0] + b[0]) / 2, a[1] + 1), b], 1.6, "5c2410", True)
        c.blob([(256, 178), (292, 176), (316, 200), (314, 232), (284, 238), (262, 220)], brown, 26, 2.2, tone=.08), c.blob([(276, 190), (294, 188), (304, 204), (292, 214), (278, 208)], ramp("240c08 5c2410"), 12, 0)

    def head(self, c):
        for pts in ([(330, 206), (372, 160), (424, 150)], [(334, 214), (386, 184), (440, 194)]):
            c.stroke(pts, 5, "1a0e0c"), c.stroke(pts, 2.6, "984820")
        c.blob([(294, 208), (316, 196), (340, 208), (346, 230), (330, 248), (304, 242)], ramp("240c08 5c2410 984820 d08038"), 18, 0)
        eye(c, 328, 218, 6, "ffe050", brow="1a0e0c")
        for pts in ([(332, 240), (346, 246), (344, 262, 0), (334, 254)], [(320, 244), (328, 254), (322, 268, 0), (314, 254)]):
            c.blob(pts, ramp("5c2410 d08038"), 5, 1.6)


class FireAnt(Bug):
    shell = ramp("3c0808 8c1810 d43c1c f87c38 ffc478")
    leg_color, leg_wide = ramp("2c0808 641410 a83018 e06830"), (12, 8, 5)
    legs = [((212, 232), (164, 196), (134, 298)), ((232, 236), (222, 206), (206, 298)), ((252, 230), (296, 200), (314, 298))]
    neck, waist, heart = (262, 206), (206, 220), (232, 222)

    def body(self, c):
        c.blob(oval(206, 224, 12, 12), self.shell, 9, 0), c.blob([(202, 222), (214, 196), (244, 188), (268, 202), (266, 228), (240, 242), (214, 238)], self.shell, 26, 0)
        for x in (222, 238):
            c.facet([(x - 5, 198), (x + 5, 196), (x - 6, 178)], "f87c38", 1.6)

    def abdomen(self, c):
        c.blob([(208, 222), (186, 184), (140, 166), (92, 184), (72, 222), (92, 252), (142, 262), (188, 246)], self.shell, 46, 0)
        for x, w in ((174, 34), (146, 42), (116, 38)):
            c.stroke([(x, 214 - w), (x - 12, 214), (x, 214 + w * .9)], 5, "3c0808", True), c.stroke([(x - 5, 218 - w), (x - 17, 214), (x - 5, 208 + w * .9)], 2.6, "ffd060", True)
        c.facet([(80, 224), (82, 240), (50, 244)], "3c0808", 1.4), c.glow((122, 214), 54, "ffb030", .5)
        flame(c, 58, 246, 30, 18)

    def head(self, c):
        for pts in ([(296, 184), (322, 150), (356, 152)], [(304, 190), (340, 172), (372, 186)]):
            c.stroke(pts, 7, "1a0e0c"), c.stroke(pts, 4, "a83018")
        c.blob([(258, 206), (268, 178), (300, 170), (328, 188), (334, 214), (312, 236), (278, 234)], self.shell, 32, 0)
        eye(c, 308, 204, 9, "ffe860", brow="2c0808")
        for pts in ([(322, 218), (352, 220), (362, 244, 0), (342, 236), (320, 234)], [(306, 230), (328, 242), (328, 262, 0), (314, 250)]):
            c.blob(pts, ramp("2c0808 8c1810 f87c38"), 8, 2)


class ShadowSpider(Bug):
    shell, leg_color, leg_wide = ramp("0c0818 201838 3c2c60 645090 9884c4"), ramp("0c0818 281c44 4c3874 7c64ac"), (15, 10, 5)
    legs = [((206, 214), (128, 130), (84, 298)), ((222, 218), (172, 150), (148, 298)), ((246, 218), (276, 146), (288, 298)), ((258, 212), (328, 132), (358, 298))]
    neck, waist, heart, far, swing, lying = (262, 208), (208, 206), (232, 212), (16, -4), 9, 52

    def leg_marks(self, c, hip, knee, foot):
        for u in (.25, .45, .65):
            x, y = knee[0] + (foot[0] - knee[0]) * u, knee[1] + (foot[1] - knee[1]) * u
            c.blob(oval(x, y, 5, 4), ramp("a050f0 d8a0ff"), 4, 0)

    def body(self, c):
        c.blob([(200, 208), (216, 188), (248, 184), (272, 200), (268, 228), (238, 238), (210, 230)], self.shell, 26, 0, edge=(4, 9))

    def abdomen(self, c):
        c.blob([(214, 206), (190, 160), (142, 138), (92, 152), (66, 196), (80, 236), (130, 254), (186, 240)], self.shell, 56, 0, fur=(195, 12, 90, .13), edge=(5, 11))
        c.blob([(112, 166), (134, 160), (156, 170), (152, 192), (144, 200), (144, 212), (124, 212), (122, 200), (112, 192)], ramp("7c30d0 b870ff ecd0ff"), 14, 1.8)
        for x in (126, 143):
            c.blob(oval(x, 182, 5.4, 6), ramp("0c0818 0c0818"), 4, 0)

    def head(self, c):
        c.blob([(258, 204), (270, 184), (298, 182), (318, 200), (316, 226), (292, 238), (266, 230)], self.shell, 24, 0, edge=(3, 9))
        for x, y, r in ((302, 200, 8), (284, 196, 5), (312, 212, 5), (294, 214, 5), (278, 208, 3.4)):
            c.blob(oval(x, y, r + 1.6, r + 1.6), ramp("0c0818 0c0818"), 3, 0), c.blob(oval(x, y, r, r), ramp("d02060 ff5080 ffe0e8"), r, 0)
        for x in (296, 312):
            c.blob([(x - 6, 226), (x + 6, 226), (x + 9, 242), (x + 1, 262, 0), (x - 4, 244)], ramp("201838 645090 e0d0f8"), 6, 2)


# ---------- asas ----------
class Flyer(Critter):
    """Partes: body, head, wing (presa em `wing_at`) e as duas patas de `legs`. A asa é pintada levantada."""
    heart, neck, wing_at = (210, 200), (262, 180), (214, 176)
    hover, beats, wing_low, far = 22, (2, 3), -.55, (16, -6)
    lying, tumble = 30, -168
    wing_alpha, wings = 1.0, ("wing",)

    def draw_parts(self):
        for name, at, z in (("body", self.heart, 40), ("head", self.neck, 46), ("legs", (self.heart[0], self.heart[1] + 20), 38), ("wing", self.wing_at, 54), ("wing2", self.wing_at, 53)):
            if hasattr(self, name):
                cel = Cel(W, H)
                getattr(self, name)(cel)
                self.add(name, cel, at, (at[0] + 60, at[1]), z, **({"alpha": self.wing_alpha} if name.startswith("wing") else {}))
                if name.startswith("wing"):
                    self.add("far" + name, cel.shade(.68), at, (at[0] + 60, at[1]), z - 34, alpha=self.wing_alpha)

    def layers(self, move, t):
        p, out = motion(move, t), []
        k = p["down"]
        slow, fast = self.beats
        beat = fast if move in ("run", "blow") else slow
        phase = math.sin(TAU * t * beat + .6)
        x, y, lean = p["x"], p["y"] + 5 * math.sin(TAU * t) * (move in ("idle", "run")), p["lean"]
        if move == "run":
            lean += 9
        elif move == "blow":  # sobe e mergulha
            y += keys([(0, 0), (.36, -34), (.5, 16), (.62, 12), (1, 0)], t)[0]
            lean *= 2.2
        root = self.flip(k, self.tumble, self.heart, self.lying) if k else np.array([x, y - self.hover + 8])
        body = self.put(out, "body", self.joint("body") + root, lean)
        self.put(out, "head", self.on(body, "head"), lean * .4 + p["nod"])
        if "legs" in self.parts:
            self.put(out, "legs", self.on(body, "legs"), lean + (12 * math.sin(TAU * t) if move == "run" else -34 * p["up"] + (18 if move == "blow" else 0)))
        middle, half = (1 + self.wing_low) / 2, (1 - self.wing_low) / 2
        for i, name in enumerate(self.wings):
            tall = middle + half * math.sin(TAU * t * beat + .6 - i * .5)
            if move == "cast":
                tall = tall * .4 + .6
            tall = tall * (1 - k) + .3 * k
            tall = math.copysign(max(abs(tall), .14), tall)
            self.put(out, name, self.on(body, name), lean + 8 * phase * (1 - k), 1, tall)
            self.put(out, "far" + name, self.on(body, "far" + name) + np.array(self.far), lean - 6 + 8 * phase * (1 - k), 1, tall * .94)
        return out, self.tumble * k


class Bat(Flyer):
    skin = ramp("140c20 30203c 54385c 84607c b898a4")
    membrane = ramp("2c0c28 5c1c44 943460 c86080")
    neck, wing_at, heart, hover, lying = (246, 176), (212, 184), (212, 204), 34, 62

    def body(self, c):
        c.blob([(172, 214), (182, 180), (212, 164), (246, 172), (258, 200), (240, 234), (206, 246), (180, 238)], self.skin, 38, 0, fur=(120, 14, 80, .18), edge=(8, 12))
        c.blob([(218, 184), (244, 182), (250, 206), (234, 228), (214, 220)], ramp("54385c 906c84 ccaab0 f0d8d0"), 16, 0, fur=(110, 13, 24, .18), edge=(5, 10))

    def legs(self, c):
        for x in (192, 212):
            c.stroke([(x, 236), (x - 3, 256)], 7, "1a0e0c"), c.stroke([(x, 236), (x - 3, 256)], 4, "84607c")
            for d in (-7, 0, 7):
                c.facet([(x - 6, 254), (x, 254), (x - 3 + d, 270)], "e8dcc8", 1.2)

    def head(self, c):
        for pts in ([(236, 158), (212, 112), (222, 84, 0), (250, 116), (264, 146)], [(266, 146), (270, 104), (294, 80, 0), (298, 120), (290, 150)]):
            c.blob(pts, self.skin, 13, 2.2), c.blob([(p[0] * .72 + pts[4][0] * .28, p[1] * .72 + pts[0][1] * .28 - 3) for p in pts], self.membrane, 8, 0)
        c.blob([(230, 180), (236, 152), (264, 140), (296, 150), (310, 174), (300, 198), (268, 208), (240, 200)], self.skin, 32, 0, fur=(120, 12, 50, .17), edge=(5, 11))
        for x, r in ((272, 7), (297, 5.6)):
            eye(c, x, 166, r, "ffd030", brow="140c20")
        c.blob([(284, 172), (296, 170), (298, 182), (286, 182)], ramp("5c1c44 c86080"), 5, 1.4)
        c.blob([(262, 186), (302, 184), (294, 202), (272, 204)], MOUTH, 8, 1.8), fangs(c, (272, 294), 186, 13, 3.4)

    def wing(self, c):
        tip = (30, 72)
        c.blob([(212, 184), (190, 96), (142, 44, 0), (76, 40), (*tip, 0), (58, 104), (64, 148, 0), (96, 128), (122, 168, 0), (146, 152), (166, 192, 0), (190, 186)], self.membrane, 22, 0, tone=-.04)
        for end in (tip, (64, 146), (122, 166)):
            c.stroke([(142, 44), ((142 + end[0]) / 2, (44 + end[1]) / 2 - 5), end], 7, "140c20", True), c.stroke([(142, 44), ((142 + end[0]) / 2, (44 + end[1]) / 2 - 5), end], 4, "84607c", True)
        c.blob(capsule((210, 184), (178, 106), 17, 11), self.skin, 7, 0), c.blob(capsule((178, 106), (142, 46), 11, 9), self.skin, 6, 0), c.facet([(136, 48), (146, 40), (140, 18)], "e8dcc8", 1.8)


class Firefly(Flyer):
    neck, wing_at, heart, hover, beats, wing_alpha, wing_low = (258, 186), (222, 172), (214, 200), 36, (3, 4), .78, .2
    shell = ramp("1c1408 44300f 7c5a1c b88c34 e8c870")

    def body(self, c):
        c.blob([(208, 190), (170, 184), (120, 206), (92, 246), (112, 272), (152, 268), (196, 240), (220, 216)], ramp("b87810 f0b820 ffe860 fffcc8 ffffff"), 40, 0, tone=.14)
        for a, b in (((182, 188), (204, 232)), ((156, 194), (178, 252)), ((128, 212), (148, 266))):
            c.stroke([a, ((a[0] + b[0]) / 2 - 7, (a[1] + b[1]) / 2 + 5), b], 4, "b87810", True)
        c.glow((130, 238), 60, "ffffff", .7)
        c.blob([(196, 196), (208, 170), (240, 162), (266, 178), (264, 206), (238, 224), (208, 220)], self.shell, 30, 0), c.blob([(212, 178), (240, 168), (258, 180), (240, 190)], ramp("a83020 e06840"), 12, 0)

    def legs(self, c):
        for x, y in ((214, 216), (232, 218), (250, 212)):
            c.stroke([(x, y), (x + 9, y + 22), (x - 3, y + 38)], 6, "1a0e0c"), c.stroke([(x, y), (x + 9, y + 22), (x - 3, y + 38)], 3.4, "7c5a1c")

    def head(self, c):
        for pts in ([(284, 164), (296, 130), (322, 118)], [(294, 168), (318, 146), (346, 146)]):
            c.stroke(pts, 6, "1a0e0c"), c.stroke(pts, 3.2, "b88c34"), c.blob(oval(*pts[2], 6, 6), ramp("ffe860 ffffff"), 5, 1.6)
        c.blob([(256, 190), (262, 166), (288, 158), (310, 174), (312, 198), (290, 214), (264, 208)], self.shell, 27, 0)
        c.blob(oval(294, 182, 12, 13), ramp("141018 34404c 7898a0 e8ffff"), 12, 1.8), c.stroke([(278, 168), (292, 166), (306, 174)], 4, "1c1408", True)
        c.stroke([(292, 206), (302, 204), (308, 199)], 2.4, "1c1408")

    def wing(self, c):
        c.blob([(222, 172), (196, 120), (150, 72), (108, 66), (100, 92), (128, 134), (176, 166)], ramp("a8b8a0 d8e4c0 f8ffe0 ffffff"), 24, 0)
        for end in ((112, 78), (118, 110), (150, 146)):
            c.stroke([(218, 170), ((218 + end[0]) / 2 + 4, (170 + end[1]) / 2 - 8), end], 1.8, "8c9c78")


class LunaMoth(Flyer):
    neck, wing_at, heart, hover, beats, wing_low, wings = (250, 178), (224, 184), (212, 204), 30, (2, 3), -.2, ("wing", "wing2")
    down = ramp("7c7088 b4a8bc e4dce4 ffffff")
    pale = ramp("3c7c70 74b89c b0e4bc e4fcd8 ffffff")

    def body(self, c):
        c.blob([(214, 190), (184, 200), (150, 228), (134, 256), (152, 264), (188, 248), (222, 224)], self.down, 20, 0, fur=(150, 10, 26, .12))
        for a, b in (((196, 200), (206, 232)), ((174, 214), (186, 246)), ((154, 232), (166, 258))):
            c.stroke([a, b], 3.4, "b48cb8")
        c.blob([(200, 198), (212, 172), (242, 166), (262, 184), (258, 210), (232, 226), (208, 220)], self.down, 28, 0, fur=(120, 13, 50, .16), edge=(7, 11))

    def legs(self, c):
        for x in (220, 238):
            c.stroke([(x, 216), (x + 9, 234), (x, 250)], 5.4, "1a0e0c"), c.stroke([(x, 216), (x + 9, 234), (x, 250)], 3, "b48cb8")

    def head(self, c):
        for line in ([(272, 156), (284, 120), (318, 104)], [(284, 160), (312, 138), (344, 140)]):
            pts = curve(line, False)
            for i in range(4, len(pts), 2):  # antenas de pena
                d = pts[i] - pts[i - 1]
                n = np.array([-d[1], d[0]]) / max(np.hypot(*d), 1e-6) * 9
                c.stroke([pts[i] - n, pts[i] + n], 2.6, "c89c30")
            c.stroke(line, 4, "7c5a1c")
        c.blob([(246, 180), (254, 158), (278, 150), (298, 164), (300, 188), (278, 202), (254, 198)], self.down, 24, 0, fur=(130, 10, 30, .14), edge=(5, 10))
        c.blob(oval(284, 174, 11, 12), ramp("2c1c40 5c3c88 a888e0 ffffff"), 11, 1.8), c.stroke([(270, 162), (284, 160), (296, 168)], 3, "7c7088", True)

    def moon(self, c, x, y, r):
        c.blob(oval(x, y, r, r), ramp("5c3c88 8c68b8"), 8, 1.6), c.blob(oval(x + 1, y - 1, r * .68, r * .68), ramp("f0d060 fff8c0"), 6, 0), c.blob(oval(x + r * .3, y - r * .16, r * .5, r * .56), ramp("5c3c88 7858a8"), 6, 0)

    def wing(self, c):
        c.blob([(226, 186), (218, 116), (186, 56), (128, 22), (84, 30, 0), (92, 80), (124, 132), (176, 176)], self.pale, 34, 0, fur=(230, 16, 40, .06))
        c.stroke([(224, 178), (212, 112), (180, 58), (128, 24), (86, 32)], 7, "8c68b8", True)
        for end in ((104, 62), (124, 104), (152, 142)):
            c.stroke([(220, 178), ((220 + end[0]) / 2 + 5, (178 + end[1]) / 2 - 6), end], 1.8, "74b89c")
        self.moon(c, 158, 84, 15)

    def wing2(self, c):
        """A asa de trás, com a cauda comprida das mariposas-lua."""
        c.blob([(224, 186), (160, 150), (110, 142), (84, 168), (88, 204), (56, 242), (28, 294, 0), (76, 268), (114, 226), (160, 218), (206, 206)], self.pale, 28, 0, tone=-.03, fur=(200, 14, 30, .06))
        self.moon(c, 124, 178, 12)


class EmberWasp(Flyer):
    neck, wing_at, heart, hover, beats, wing_alpha, wing_low = (258, 180), (224, 170), (214, 196), 34, (3, 4), .8, .1
    black = ramp("140a0c 34181c 60302c 985040")

    def body(self, c):
        c.blob([(206, 196), (176, 184), (136, 200), (104, 240), (90, 284, 0), (134, 274), (178, 246), (208, 220)], ramp("8c2008 d85010 f89020 ffd050 fff0a0"), 36, 0)
        for a, m, b, w in (((186, 184), (184, 212), (198, 236), 13), ((156, 190), (152, 224), (170, 254), 14), ((126, 212), (124, 244), (138, 272), 12)):
            c.stroke([a, m, b], w, "34181c")
        c.facet([(102, 268), (90, 258), (66, 306)], "f0e0c0", 2), flame(c, 76, 304, 26, 18)
        c.blob([(198, 196), (208, 168), (240, 158), (266, 174), (264, 204), (236, 220), (208, 216)], self.black, 30, 0, fur=(120, 9, 24, .12)), c.stroke([(214, 184), (236, 176), (256, 184)], 6, "f89020", True)

    def legs(self, c):
        for x, y in ((212, 212), (230, 214), (248, 208)):
            c.stroke([(x, y), (x + 13, y + 22), (x - 4, y + 48)], 7, "1a0e0c"), c.stroke([(x, y), (x + 13, y + 22), (x - 4, y + 48)], 4, "d85010")

    def head(self, c):
        for pts in ([(282, 156), (302, 122), (330, 126)], [(292, 160), (322, 140), (346, 156)]):
            c.stroke(pts, 6.4, "1a0e0c"), c.stroke(pts, 3.6, "d85010")
        c.blob([(254, 182), (262, 156), (288, 148), (308, 166), (312, 196), (290, 212), (264, 204)], ramp("8c2008 d85010 f89020 ffd050"), 26, 0)
        c.blob([(284, 156), (302, 164), (306, 184), (294, 194), (280, 180)], ramp("200c14 581828 a83040 ffb0a0"), 13, 1.8), c.stroke([(270, 158), (286, 154), (304, 164)], 4, "140a0c", True)
        for pts in ([(298, 196), (316, 200), (318, 216, 0), (304, 210)], [(284, 206), (296, 214), (292, 226, 0), (280, 214)]):
            c.blob(pts, self.black, 6, 1.6)

    def wing(self, c):
        for pts in ([(224, 170), (200, 106), (150, 54), (102, 46), (98, 74), (132, 122), (180, 160)], [(220, 176), (170, 130), (118, 118), (90, 136), (112, 162), (168, 180)]):
            c.blob(pts, ramp("d87840 ffb870 ffe8b8 ffffff"), 22, 1.6)
        for end in ((106, 58), (118, 92), (102, 140)):
            c.stroke([(220, 172), ((220 + end[0]) / 2 + 4, (172 + end[1]) / 2 - 6), end], 2, "a83818")


class ThunderHarpy(Flyer):
    neck, wing_at, heart, hover, wing_low, lying, tumble = (250, 128), (216, 158), (222, 190), 14, -.5, 84, -84
    plume = ramp("1c1444 3c3080 6858b8 a094e4 e0dcff")
    skin = ramp("6c3c50 b07478 e4b4a0 ffe0c8")

    def body(self, c):
        for i, tip in enumerate(((104, 262), (112, 286), (134, 302))):
            c.blob([(196, 214), (150 + i * 8, 226 + i * 12), (*tip, 0), (168 + i * 10, 254 + i * 8), (212, 232)], self.plume, 13, 2, tone=.04 * i)
        c.blob([(188, 176), (204, 146), (236, 136), (264, 152), (270, 184), (260, 222), (228, 246), (200, 232)], self.plume, 36, 0, fur=(105, 15, 60, .16), edge=(6, 12))
        c.blob([(226, 142), (252, 144), (262, 166), (240, 174), (222, 164)], self.skin, 16, 0)
        c.blob([(210, 172), (238, 162), (270, 170), (274, 196), (242, 204), (212, 198)], ramp("5c3a10 a8741c e8b83c ffec98"), 16, 2.2), bolt(c, [(250, 168), (240, 182), (248, 184), (238, 198)], 2.4, "ffffff", "6858b8")

    def legs(self, c):
        gold = ramp("5c3a10 b07c20 f0c040")
        for x in (214, 240):
            c.blob(capsule((x, 222), (x + 5, 252), 24, 15), self.plume, 10, 2, edge=(4, 9)), c.blob(capsule((x + 5, 254), (x + 1, 284), 10, 8), gold, 5, 2)
            for d in (-14, 2, 15):
                c.facet([(x - 4, 281), (x + 6, 281), (x + 1 + d, 304)], "f0c040", 1.8)

    def head(self, c):
        for i, tip in enumerate(((176, 70), (164, 98), (172, 130))):
            c.blob([(236, 78 + i * 12), (204, 72 + i * 14), (*tip, 0), (200, 100 + i * 14), (238, 112 + i * 10)], ramp("7c6410 d0a820 ffe860 fffcd0"), 13, 2)
        c.blob([(226, 104), (234, 76), (262, 66), (286, 82), (292, 102), (302, 112), (290, 118), (284, 134), (258, 144), (236, 130)], self.skin, 27, 0)
        c.blob([(224, 112), (224, 78), (250, 54), (280, 60), (292, 80), (268, 82), (252, 94), (246, 116), (234, 138, 0)], ramp("7c6410 d0a820 ffe860 fffcd0"), 16, 2)
        eye(c, 276, 100, 5.4, "fff27c", brow="1c1444"), c.stroke([(272, 126), (282, 124), (290, 126)], 2.6, "6c1c30"), fangs(c, (280,), 125, 6, 2.2)

    def wing(self, c):
        for i, tip in enumerate(((34, 30), (22, 66), (28, 104), (48, 138), (78, 164), (112, 184))):  # penas compridas
            c.blob([(182 - i * 3, 92 + i * 12), ((182 + tip[0]) / 2, (76 + i * 14 + tip[1]) / 2 - 12), (*tip, 0), ((182 + tip[0]) / 2 + 6, (106 + i * 14 + tip[1]) / 2 + 6), (192, 118 + i * 12)], self.plume, 13, 2, tone=.05 * (i % 2) - .04, fur=(200, 12, 10, .08))
        c.blob([(218, 160), (200, 108), (160, 66), (110, 46), (124, 78), (160, 116), (186, 158), (204, 176)], ramp("3c3080 6858b8 a094e4 e0dcff ffffff"), 24, 2, fur=(210, 13, 40, .14), edge=(5, 12))
        bolt(c, [(196, 134), (172, 108), (176, 102), (142, 78)], 2.8)


# ---------- corpos compridos ----------
class Serpent(Critter):
    """O corpo é uma fila de anéis que segue uma curva da cauda ao pescoço; `path` dá os pontos de cada movimento."""
    count, back, belly = 34, BONE, BONE
    widths = [(0, 5), (.3, 20), (.75, 24), (1, 18)]
    over = 1.0  # a partir de que ponto o corpo passa por cima dele mesmo

    def draw_parts(self):
        for i in range(self.count):
            u = i / (self.count - 1)
            r = float(np.interp(u, *zip(*self.widths)))
            cel = Cel(140, 140)
            self.ring(cel, i, u, r)
            self.add(f"ring{i}", cel, (70, 70), (110, 70), 42 if u >= self.over else 32)
            if hasattr(self, "limb") and 2 < i < self.count - 2:
                for name, k, z in ((f"near{i}", 1, 50), (f"far{i}", .62, 20)):
                    leg = Cel(140, 140)
                    self.limb(leg, i, u, r)
                    self.add(name, leg.shade(k), (70, 70), (70, 110), z)
        head = Cel(W, H)
        self.head(head)
        self.add("head", head, self.neck, (self.neck[0] + 60, self.neck[1]), 46)
        jaw = Cel(W, H)
        self.jaw(jaw)
        if jaw.pic[..., 3].any():
            self.add("jaw", jaw, self.chin, (self.chin[0] + 50, self.chin[1]), 45)

    def ring(self, c, i, u, r):
        """Um pedaço do corpo: costas em cima, barriga embaixo, sem emenda com o vizinho."""
        disc = c.mask(oval(70, 70, r * 1.05, r))
        ys = np.mgrid[0:c.pic.shape[0], 0:c.pic.shape[1]][0] / SS
        v = (ys - 70) / r
        n = len(self.back) - 1
        tone = np.clip(.72 - .5 * np.abs(v + .35), 0, .999) * n
        low = np.floor(tone).astype(int)
        color = self.back[low] + (self.back[low + 1] - self.back[low]) * np.clip((tone - low - .5) * 4 + .5, 0, 1)[..., None]
        m = len(self.belly) - 1
        under = np.clip(.95 - (v - .3) * .9, 0, .999) * m
        low = np.floor(under).astype(int)
        pale = self.belly[low] + (self.belly[low + 1] - self.belly[low]) * np.clip((under - low - .5) * 4 + .5, 0, 1)[..., None]
        k = np.clip((v - .3) * 9, 0, 1)[..., None]
        c.over((color * (1 - k) + pale * k).astype(np.float32), disc)
        self.marks(c, i, u, r)

    def marks(self, c, i, u, r): ...
    def jaw(self, c): ...

    def layers(self, move, t):
        p = motion(move, t)
        line = curve([(x + PAD, y + PAD) for x, y in self.path(move, t, p)], False, 24)
        walk = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(line, axis=0).T))])
        at = lambda d: np.array([np.interp(d, walk, line[:, k]) for k in (0, 1)])
        out = []
        for i in range(self.count):
            d = walk[-1] * i / (self.count - 1)
            a, b = at(max(0, d - 6)), at(min(walk[-1], d + 6))
            turn = math.degrees(math.atan2(b[1] - a[1], b[0] - a[0]))
            if f"near{i}" in self.parts:
                step = 20 * math.sin(TAU * (t * (2 if move == "run" else 1) - i * .16)) * (1 if move != "idle" else .25)
                self.put(out, f"far{i}", at(d) + [7, -5], turn - step)
                self.put(out, f"near{i}", at(d), turn + step)
            self.put(out, f"ring{i}", at(d), turn)
        nod = p["nod"] + self.face(move, t, p)
        head = self.put(out, "head", at(walk[-1]), nod)
        if "jaw" in self.parts:
            self.put(out, "jaw", self.on(head, "jaw"), nod + p["gape"])
        return out, 0

    def face(self, move, t, p):
        return 34 * p["down"]

    def blend(self, still, lying, k):
        return [(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k) for a, b in zip(still, lying)]


class Cobra(Serpent):
    back, belly = ramp("0c1c10 1c3c1c 3c6c2c 74a03c b4d068"), ramp("6c6428 b4a850 e8e08c fffcd0")
    count, over, neck, chin, middle = 40, .52, (250, 150), (272, 156), 210
    widths = [(0, 5), (.25, 20), (.6, 24), (.85, 19), (1, 17)]

    def path(self, move, t, p):
        s = lambda late=0: math.sin(TAU * t - late)
        still = [(70, 286), (120, 272), (190, 276), (264, 276), (300, 258), (262, 238), (190, 242), (160, 258), (200, 266), (240, 240), (226, 200), (234, 160), (256, 128)]
        if move == "run":
            still = [(20, 278 + 5 * s()), (62, 270 - 9 * s(.6)), (104, 276 + 9 * s(1.2)), (146, 270 - 9 * s(1.8)), (188, 276 + 8 * s(2.4)), (226, 268), (250, 246), (254, 214), (252, 184), (262, 158), (276, 138)]
        lying = [(30, 288), (70, 280), (110, 288), (150, 280), (185, 288), (215, 280), (240, 288), (265, 282), (285, 288), (305, 282), (325, 286), (345, 282), (362, 284)]
        if p["down"]:
            return self.blend(still, lying, p["down"])
        n = len(still)
        reachx = p["x"] * 1.25
        return [(x + reachx * max(0, i / (n - 1) - .55) / .45 + (3 * s(i * .3) if i > n - 5 else 0), y + (p["y"] + max(0, p["x"]) * .5 - 14 * p["up"]) * max(0, i / (n - 1) - .55) / .45) for i, (x, y) in enumerate(still)]

    def marks(self, c, i, u, r):
        if i % 4 == 1 and u < .9:
            c.facet([(70, 70 - r * .85), (70 + r * .34, 70 - r * .3), (70, 70 + r * .2), (70 - r * .34, 70 - r * .3)], "142c14"), c.facet([(70, 70 - r * .6), (70 + r * .17, 70 - r * .3), (70, 70), (70 - r * .17, 70 - r * .3)], "e8d048")

    def head(self, c):
        """Capelo aberto e cabeça."""
        c.blob([(256, 100), (222, 118), (196, 160), (200, 204), (232, 226), (264, 214), (286, 176), (290, 134)], self.back, 32, 0, fur=(90, 8, 30, .08))
        c.blob([(262, 118), (246, 140), (240, 178), (246, 214), (268, 204), (284, 172), (284, 136)], self.belly, 14, 0)
        for y in (150, 166, 182, 198):
            c.stroke([(243, y), (262, y + 4), (282 - (y - 150) * .2, y - 2)], 2, "b4a850")
        c.stroke([(214, 146), (208, 168), (218, 188), (230, 170), (222, 156)], 5, "e8d048", True)
        c.blob([(236, 124), (244, 96), (276, 84), (312, 98), (336, 118), (334, 134), (300, 142), (262, 144)], self.back, 26, 2.2)
        eye(c, 298, 112, 6.4, "ffd020", slit=True, brow="0c1c10"), c.stroke([(324, 116), (329, 118)], 2.6, "0c1c10"), fangs(c, (320, 308), 137, 16, 3)

    def jaw(self, c):
        c.blob([(266, 138), (326, 134), (320, 148), (284, 156)], self.belly, 9, 0), c.blob([(278, 137), (322, 134), (314, 143), (288, 147)], MOUTH, 6, 0)
        c.stroke([(312, 140), (336, 146), (350, 142)], 3, "d02040"), c.stroke([(336, 146), (350, 152)], 3, "d02040")


class ElectricEel(Serpent):
    back, belly = ramp("0c1430 1c3060 305c98 5c98cc a8d8f0"), ramp("a07820 e0b838 ffe868 fffcc0")
    count, neck, chin = 38, (262, 176), (288, 190)
    widths = [(0, 4), (.25, 17), (.7, 27), (1, 27)]

    def path(self, move, t, p):
        s = lambda late=0, k=1: math.sin(TAU * t * k - late)
        still, n = [(30, 240), (70, 262), (110, 252), (146, 222), (182, 216), (214, 226), (244, 214), (270, 184)], 8
        if p["down"]:
            return self.blend(still, [(40, 276), (76, 270), (112, 278), (148, 270), (184, 276), (220, 270), (252, 274), (284, 272)], p["down"])
        wave = 15 if move == "run" else 8
        return [(x + p["x"] * i / (n - 1), y + wave * s(-i * .9, 2 if move == "run" else 1) * (1 - i / n * .6) + p["y"] - 20 * p["up"] * i / n) for i, (x, y) in enumerate(still)]

    def marks(self, c, i, u, r):
        c.facet([(70 - r * .5, 70 - r * .82), (70 + r * .4, 70 - r * .86), (70 - r * .3, 70 - r * 1.75 - 2)], "305c98", 2), c.facet([(70 - r * .5, 70 + r * .85), (70 + r * .4, 70 + r * .85), (70 - r * .3, 70 + r * 1.4 + 2)], "e0b838", 1.6)
        if i % 5 == 2 and u > .15:
            c.blob(oval(70, 70 - r * .1, r * .26, r * .2), ramp("ffe040 ffffff"), 4, 1.2)

    def head(self, c):
        c.blob([(236, 180), (244, 146), (278, 132), (318, 146), (346, 172), (344, 188), (306, 196), (262, 206), (240, 200)], self.back, 32, 0)
        c.blob([(258, 180), (232, 166), (208, 180, 0), (220, 198), (206, 214, 0), (240, 212)], ramp("a07820 e0b838 ffe868"), 10, 2)
        eye(c, 306, 160, 9, "fff060", brow="0c1430"), c.stroke([(336, 172), (341, 175)], 3, "0c1430"), fangs(c, (334, 320, 306, 292), 191, 12, 3.2)
        c.blob([(262, 142), (274, 108), (300, 92, 0), (296, 128), (306, 144)], self.back, 10, 2), bolt(c, [(278, 118), (290, 124), (284, 128), (296, 136)], 2)

    def jaw(self, c):
        c.blob([(274, 190), (338, 186), (332, 206), (290, 216)], self.belly, 11, 0), c.blob([(286, 189), (334, 186), (324, 200), (296, 204)], MOUTH, 8, 0), fangs(c, (326, 312, 298), 200, -11, 3)


class Centipede(Serpent):
    back, belly = ramp("240c08 5c2010 9c4018 d87830 f8bc68"), ramp("5c3c14 a87830 e4b860")
    count, neck, chin = 26, (284, 196), (300, 212)
    widths = [(0, 10), (.2, 18), (.8, 24), (1, 22)]

    def path(self, move, t, p):
        s = lambda late=0, k=1: math.sin(TAU * t * k - late)
        still, n = [(36, 262), (78, 256), (122, 262), (166, 256), (210, 260), (246, 246), (266, 220), (290, 198)], 8
        if p["down"]:
            return self.blend(still, [(60, 282), (90, 276), (122, 282), (154, 276), (188, 282), (222, 276), (254, 282), (284, 280)], p["down"])
        wave = 6 if move == "run" else 2
        return [(x + p["x"] * i / (n - 1), y + wave * s(-i, 1) * (1 - i / n) + (p["y"] - 26 * p["up"]) * max(0, i - 4) / 3) for i, (x, y) in enumerate(still)]

    def marks(self, c, i, u, r):
        if i % 2:
            c.stroke([(70 - r * .2, 70 - r * .95), (70 + r * .12, 70 - r * .2), (70 - r * .1, 70 + r * .55)], 3.4, "240c08"), c.facet([(70 - r * .5, 70 - r * .8), (70 + r * .2, 70 - r * .9), (70 - r * .5, 70 - r * 1.35)], "5c2010", 1.6)

    def limb(self, c, i, u, r):
        if i % 2:
            pts = [(70, 70 + r * .5), (76, 70 + r * .9), (66, 70 + r + 17, 0), (71, 70 + r * .9), (62, 70 + r * .4)]
            c.blob(pts, ramp("8c5010 e0a030 ffe080"), 5, 0)

    def head(self, c):
        for pts in ([(312, 178), (338, 138), (378, 130)], [(320, 184), (358, 164), (394, 178)]):
            c.stroke(pts, 7, "1a0e0c"), c.stroke(pts, 4, "d87830")
        c.blob([(262, 200), (274, 172), (306, 164), (334, 182), (338, 206), (314, 224), (280, 222)], ramp("3c0c08 8c2010 cc4418 f08038 ffc478"), 28, 0)
        for x, y, r in ((314, 190, 7), (300, 184, 4.4), (324, 201, 4)):
            c.blob(oval(x, y, r + 1.6, r + 1.6), ramp("140808 140808"), 3, 0), c.blob(oval(x, y, r, r), ramp("88d830 e0ff80 ffffff"), r, 0)

    def jaw(self, c):
        for pts in ([(318, 206), (354, 206), (364, 236, 0), (342, 226), (318, 226)], [(296, 214), (324, 226), (326, 252, 0), (306, 238), (290, 230)]):
            c.blob(pts, ramp("3c0c08 a03018 f0a040"), 9, 2)


# ---------- saltadores ----------
class SparkToad(Critter):
    skin = ramp("241848 443078 7050a8 a884d8 e0ccf8")
    pale = ramp("a07820 e8c040 fff080 ffffff")
    heart = (212, 214)

    def draw_parts(self):
        body = Cel(W, H)
        body.blob([(108, 250), (118, 200), (158, 160), (212, 146), (258, 132), (306, 146), (326, 184), (314, 226), (280, 262), (200, 278), (130, 276)], self.skin, 62, 0)
        body.blob([(206, 226), (262, 212), (322, 194), (316, 234), (282, 264), (218, 276), (186, 262)], self.pale, 28, 0, tone=-.05)
        for x, y, r in ((146, 196, 11), (178, 176, 13), (212, 170, 10), (156, 226, 9), (192, 206, 11), (126, 222, 8)):  # verrugas que faíscam
            body.blob(oval(x, y, r, r), self.pale, r, 1.8)
        for x, y in ((276, 134), (314, 146)):
            body.blob(oval(x, y, 21, 20), self.skin, 18, 2.2), body.blob(oval(x + 3, y, 12, 12), ramp("d8a010 ffe840 ffffd0"), 11, 1.8), body.blob(oval(x + 4, y, 8, 3.4), ramp("140c20 140c20"), 3, 0)
            body.stroke([(x - 16, y - 13), (x + 2, y - 13), (x + 17, y - 5)], 5, "241848", True)
        body.stroke([(242, 194), (284, 198), (324, 180)], 3.4, "241848"), body.stroke([(312, 164), (317, 165)], 3, "241848")
        bolt(body, [(150, 160), (138, 142), (150, 138), (140, 116)], 2.8), bolt(body, [(196, 144), (192, 126), (204, 122), (198, 100)], 2.8)
        self.add("body", body, self.heart, (300, 214), 40)
        sac = Cel(W, H)
        sac.blob(oval(286, 218, 34, 26), self.pale, 28, 2)
        self.add("sac", sac, (272, 204), (320, 204), 42)
        for name, dx, z, k in (("hind", 0, 50, 1), ("farhind", 26, 20, .7)):
            leg = Cel(W, H)
            leg.blob([(120 + dx, 232), (150 + dx, 208), (186 + dx, 222), (194 + dx, 254), (168 + dx, 280), (128 + dx, 276)], self.skin, 32, 0), leg.blob([(130 + dx, 272), (170 + dx, 274), (206 + dx, 288), (212 + dx, 299), (120 + dx, 299), (112 + dx, 286)], self.skin, 11, 1.8)
            leg.blob(oval(156 + dx, 238, 9, 8), self.pale, 8, 1.6)
            self.add(name, leg.shade(k), (142 + dx, 246), (180 + dx, 246), z)
        for name, dx, z, k in (("front", 0, 52, 1), ("farfront", 26, 22, .7)):
            leg = Cel(W, H)
            leg.blob(capsule((262 + dx, 230), (272 + dx, 290), 30, 18), self.skin, 14, 0), leg.blob([(256 + dx, 288), (284 + dx, 284), (306 + dx, 299), (252 + dx, 299)], self.skin, 8, 1.8)
            self.add(name, leg.shade(k), (262 + dx, 232), (272 + dx, 290), z)

    def layers(self, move, t):
        p, out = motion(move, t), []
        x, y, lean, sx, sy, kick, puff = p["x"], p["y"], p["lean"], p["sx"], p["sy"], 0, 1 + .1 * math.sin(TAU * t)
        if move == "run":  # agacha, salta e pousa
            air = max(0, math.sin(math.pi * (t - .2) / .6)) if .2 < t < .8 else 0
            low = 1 - air if not .3 < t < .7 else 0
            y, lean, kick, sy, sx = -62 * air, -14 * math.cos(math.pi * (t - .2) / .6) * (air > 0), air, 1 - .14 * low + .05 * air, 1 + .1 * low
        elif move == "blow":
            y, kick, _ = keys([(0, 0, 0, 0), (.36, 0, 0, 0), (.44, -44, 1, 0), (.52, -14, .7, 0), (.62, 0, 0, 0), (1, 0, 0, 0)], t)
            sy, sx = sy - .16 * p["up"], sx + .1 * p["up"]
        elif move == "cast":
            puff = 1 + .5 * p["up"]
        elif p["down"]:
            sy, sx, lean = 1 - .4 * p["down"], 1 + .16 * p["down"], 5 * p["down"]
        root = np.array([x, y])
        body = self.put(out, "body", self.joint("body") + root, lean)
        self.put(out, "sac", self.on(body, "sac"), lean, puff, puff)
        for name, turn in (("hind", 62), ("farhind", 54), ("front", 46), ("farfront", 40)):
            self.put(out, name, self.on(body, name), lean + turn * kick)
        return self.squash(out, sx, sy), 0


class ElectricSlime(Critter):
    """Gosma transparente com faíscas dentro. Só tem o corpo, o rosto e os raios em volta."""
    goo = ramp("201060 4830a8 7c60e8 b0a4ff ecf0ff")

    def draw_parts(self):
        body = Cel(W, H)
        body.blob([(94, 292), (96, 246), (120, 196), (164, 152), (214, 136), (266, 152), (308, 196), (332, 246), (336, 292), (300, 302), (216, 304), (126, 302)], self.goo, 74, 0, tone=.05)
        body.blob([(94, 290), (126, 276), (170, 288), (214, 278), (262, 288), (306, 276), (338, 290), (320, 304), (216, 306), (110, 304)], self.goo, 13, 0, tone=.12)
        for x, y, r in ((142, 244, 12), (166, 206, 8), (290, 262, 10), (188, 264, 7), (300, 222, 6), (244, 172, 7)):
            body.blob(oval(x, y, r, r), ramp("7c60e8 b0a4ff ffffff"), r, 0, tone=.1)
        for pts in ([(176, 184), (196, 206), (182, 216), (210, 244), (200, 252), (222, 276)], [(210, 244), (236, 252), (232, 262), (262, 270)], [(196, 206), (152, 222), (156, 232), (122, 256)]):
            bolt(body, pts, 3.4)
        body.blob([(142, 192), (166, 164), (188, 156), (180, 172), (156, 200)], ramp("ffffff ffffff"), 6, 0)
        self.add("body", body, (215, 302), (300, 302), 40)
        face = Cel(W, H)
        for x in (252, 296):
            face.blob(oval(x, 214, 11, 15), ramp("100838 100838"), 5, 0), face.blob(oval(x + 2, 210, 5, 7), ramp("fff080 ffffff"), 5, 0), face.stroke([(x - 14 if x < 270 else x + 14, 192), (x + 6 if x < 270 else x - 6, 200)], 5, "201060", True)
        face.blob([(252, 240), (276, 246), (300, 238), (294, 260), (274, 268), (256, 258)], ramp("100838 301878"), 8, 1.6), fangs(face, (264, 288), 243, 10, 3.4)
        self.add("face", face, (274, 226), (320, 226), 44)
        for i in range(4):
            arc = Cel(100, 100)
            bolt(arc, [(34, 24), (54, 40), (44, 48), (66, 74)], 3.4)
            self.add(f"arc{i}", arc, (50, 50), (80, 50), 60)

    def layers(self, move, t):
        p, out = motion(move, t), []
        x, y, sx, sy, spin = p["x"], 0, 1 + .04 * math.sin(TAU * t), 1 - .05 * math.sin(TAU * t), t
        if move == "run":
            air = max(0, math.sin(TAU * t))
            low = max(0, -math.sin(TAU * t))
            y, sx, sy = -34 * air, 1 - .12 * air + .14 * low, 1 + .14 * air - .16 * low
        elif move == "blow":
            sx, sy, y = keys([(0, 1, 1, 0), (.36, 1.2, .74, 0), (.46, .86, 1.24, -30), (.56, 1.24, .8, 0), (1, 1, 1, 0)], t)
        elif move == "cast":
            sx, sy, spin = 1 - .1 * p["up"], 1 + .16 * p["up"], t * 2
        elif move == "hurt":
            k = math.sin(math.pi * t ** .6)
            sx, sy = 1 + .16 * k, 1 - .2 * k
        elif move == "fall":
            sx, sy = 1 + .3 * p["down"], 1 - .74 * p["down"]
        self.put(out, "body", self.joint("body") + [x, y], 0)
        self.put(out, "face", self.joint("face") + [x + 4 * math.sin(TAU * t) * (move == "idle"), y], 0)
        for i in range(4):
            a = TAU * (spin + i / 4)
            for part, m in self.ring_arc(i, a, x, y, 1 - p["down"]):
                out.append((part, m))
        return self.squash(out, sx, sy), 0

    def ring_arc(self, i, a, x, y, size):
        if size < .1:
            return []
        out = []
        self.put(out, f"arc{i}", (self.middle + x + 128 * math.cos(a), self.ground - 90 + y + 34 * math.sin(a)), math.degrees(a) * 2, size, size)
        for j, (part, m) in enumerate(out):
            other = copy.copy(part)
            other.z = (20 if math.sin(a) < 0 else 60) + part.z % 1
            out[j] = (other, m)
        return out


# ---------- fantasmas ----------
class Wraith(Floater):
    cloth = ramp("0c0a20 1c1c40 383868 60609c 9c9cd0")
    ghost = ramp("385080 6c94c0 b0d8f0 f0ffff")

    def draw_parts(self):
        w, h = 360, 360
        tail = Cel(w, h)
        tail.blob([(130, 210), (226, 210), (232, 262), (212, 312, 0), (200, 282), (182, 330, 0), (168, 288), (142, 322, 0), (138, 280), (112, 298, 0), (120, 250)], self.cloth, 28, 0, fur=(98, 34, 50, .16), tone=-.04)
        self.add("tail", tail, (178, 222), (170, 310), 38)
        body = Cel(w, h)
        body.blob([(122, 170), (138, 132), (178, 116), (220, 130), (238, 168), (234, 222), (216, 254, 0), (196, 236), (176, 262, 0), (156, 238), (134, 254, 0), (124, 214)], self.cloth, 38, 0, fur=(98, 28, 50, .16))
        for i in range(4):
            body.stroke([(182, 160 + i * 15), (204, 166 + i * 15), (224, 158 + i * 15)], 4, "b0d8f0", True)
        body.glow((204, 184), 44, "80d0ff", .55)
        self.add("body", body, (180, 188), (180, 120), 40)
        head = Cel(w, h)
        head.blob([(130, 148), (128, 92), (152, 52), (190, 34, 0), (224, 56), (238, 92), (230, 128), (200, 150), (160, 160)], self.cloth, 32, 0, fur=(104, 24, 40, .15))
        head.blob([(178, 134), (172, 92), (192, 66), (220, 74), (230, 100), (222, 128), (204, 144)], ramp("060814 060814"), 10, 2)
        head.blob([(186, 104), (194, 82), (214, 80), (226, 98), (222, 120), (208, 138), (194, 128)], self.ghost, 18, 0)
        for x in (202, 219):
            head.blob(oval(x, 100, 5.4, 7), ramp("060814 060814"), 4, 0), head.blob(oval(x + 1, 101, 2.6, 3), ramp("60f0ff ffffff"), 3, 0)
        head.blob(oval(211, 121, 5, 9), ramp("060814 060814"), 4, 0)
        self.add("head", head, (184, 140), (190, 70), 46)
        for name, x, z in (("far", 128, 30), ("near", 246, 60)):
            hand = Cel(w, h)
            hand.blob([(x - 40, 168), (x - 6, 172), (x + 8, 190), (x - 6, 214, 0), (x - 20, 202), (x - 34, 222, 0), (x - 46, 194)], self.cloth, 14, 2)
            for tip in ((x + 38, 178), (x + 43, 192), (x + 38, 207), (x + 22, 218)):
                hand.stroke([(x + 2, 194), ((x + 2 + tip[0]) / 2, (194 + tip[1]) / 2 - 4), tip], 8, "1a0e0c", True), hand.stroke([(x + 2, 194), ((x + 2 + tip[0]) / 2, (194 + tip[1]) / 2 - 4), tip], 5, "b0d8f0", True)
            hand.blob(oval(x + 2, 194, 10, 10), self.ghost, 8, 1.8)
            self.add(name, hand.shade(.72) if z < 40 else hand, (x, 194), (x + 40, 194), z)
        for i in range(3):
            bit = Cel(w, h)
            flame(bit, 180, 196, 32, 20, 2, ("3050a0", "60b0f0", "e8ffff"))
            self.add(f"bit{i}", bit, (180, 180), (200, 180), 70)
            self.orbit.append(f"bit{i}")


class Wisp(Floater):
    """Fogo-fátuo: uma chama dourada viva com um rosto claro."""
    fire = ramp("b05808 f0a018 ffdc50 fffab0 ffffff")

    def draw_parts(self):
        w, h = 360, 360
        tail = Cel(w, h)
        tail.blob([(132, 206), (228, 206), (224, 252), (196, 280), (188, 326, 0), (166, 292), (146, 300, 0), (138, 256)], self.fire, 30, 0, tone=-.08), tail.blob([(156, 212), (208, 212), (204, 248), (184, 270), (180, 298, 0), (162, 254)], self.fire, 18, 0, tone=.2)
        self.add("tail", tail, (180, 220), (180, 310), 38)
        body = Cel(w, h)
        body.blob([(112, 190), (122, 146), (100, 104, 0), (144, 116), (148, 66, 0), (180, 96), (206, 36, 0), (216, 98), (252, 82, 0), (242, 132), (256, 178), (238, 224), (180, 246), (128, 226)], self.fire, 50, 0, tone=.02)
        body.blob([(142, 192), (150, 154), (176, 128), (198, 100, 0), (206, 134), (228, 166), (222, 204), (182, 222), (152, 212)], self.fire, 34, 0, tone=.26)
        self.add("body", body, (180, 188), (180, 120), 40)
        head = Cel(w, h)
        for x in (182, 214):
            head.blob(oval(x, 166, 8, 13), ramp("7c3808 7c3808"), 5, 0), head.blob(oval(x + 2, 162, 3.4, 5), ramp("ffffff ffffff"), 3, 0)
        head.stroke([(168, 146), (178, 146), (190, 152)], 4, "b05808", True), head.stroke([(206, 152), (218, 146), (226, 147)], 4, "b05808", True)
        head.blob([(188, 186), (200, 190), (212, 185), (206, 202), (194, 202)], ramp("7c3808 b05808"), 6, 0)
        self.add("head", head, (190, 190), (190, 130), 46, line=0)
        for name, x, z in (("far", 118, 30), ("near", 270, 60)):
            hand = Cel(w, h)
            hand.blob([(x - 14, 200), (x - 26, 178, 0), (x - 4, 184), (x + 10, 168, 0), (x + 14, 188), (x + 32, 190, 0), (x + 16, 206), (x, 212)], self.fire, 14, 0, tone=.1)
            self.add(name, hand.shade(.85) if z < 40 else hand, (x, 194), (x + 40, 194), z)
        for i, r in enumerate((9, 7, 8, 6)):
            bit = Cel(w, h)
            bit.blob(oval(180, 180, r, r), self.fire, r, 0, tone=.2)
            self.add(f"bit{i}", bit, (180, 180), (200, 180), 70)
            self.orbit.append(f"bit{i}")


CRITTERS = {"cockroach": Cockroach, "fireAnt": FireAnt, "shadowSpider": ShadowSpider, "bat": Bat, "firefly": Firefly, "lunaMoth": LunaMoth, "emberWasp": EmberWasp, "thunderHarpy": ThunderHarpy,
            "cobra": Cobra, "electricEel": ElectricEel, "centipede": Centipede, "sparkToad": SparkToad, "electricSlime": ElectricSlime, "wraith": Wraith, "wisp": Wisp}
