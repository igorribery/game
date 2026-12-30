"""Criaturas que flutuam das masmorras do nível 50 em diante. Mesmo corpo de floaters.py."""
import math

from floaters import Floater
from ink import Cel, ramp
from kit import BONE, GOLD, MOUTH, TAU, bolt, capsule, eye, fangs, flame, oval

W = H = 360


class Ghost(Floater):
    """A espécie desenha tail, body, head, hand (nos dois lados) e bit (os pedaços que giram)."""
    bits, head_at, tail_at, hand_at = 3, ((184, 140), (190, 70)), ((180, 222), (180, 310)), (128, 246)

    def draw_parts(self):
        for name, at, tip, z, draw in (("tail", *self.tail_at, 38, self.tail), ("body", (180, 188), (180, 120), 40, self.body), ("head", *self.head_at, 46, self.head)):
            cel = Cel(W, H)
            draw(cel)
            self.add(name, cel, at, tip, z)
        for name, x, z in (("far", self.hand_at[0], 30), ("near", self.hand_at[1], 60)):
            cel = Cel(W, H)
            self.hand(cel, x, 194)
            self.add(name, cel.shade(.72) if z < 40 else cel, (x, 194), (x + 40, 194), z)
        for i in range(self.bits):
            cel = Cel(W, H)
            self.bit(cel, i)
            self.add(f"bit{i}", cel, (180, 180), (200, 180), 70)
            self.orbit.append(f"bit{i}")


class LightElemental(Ghost):
    glow_colors = ramp("c07c10 ffc030 ffec80 fffce0 ffffff")
    bits = 5

    def tail(self, c):
        c.blob([(140, 210), (220, 210), (208, 256), (188, 320, 0), (166, 262)], self.glow_colors, 26, 2, tone=-.06)
        c.blob([(160, 214), (204, 214), (192, 252), (184, 292, 0), (170, 250)], self.glow_colors, 14, 0, tone=.2)

    def body(self, c):
        c.blob([(120, 164), (180, 140), (242, 164), (224, 210), (180, 238), (136, 210)], self.glow_colors, 40, 2.4)
        c.facet([(180, 156), (206, 186), (180, 222), (154, 186)], "fff4a0", 2.4), c.facet([(180, 156), (206, 186), (180, 186)], "ffffff")

    def head(self, c):
        for i in range(12):
            a = i * TAU / 12
            c.facet([(184 + 34 * math.cos(a - .2), 100 + 34 * math.sin(a - .2)), (184 + 34 * math.cos(a + .2), 100 + 34 * math.sin(a + .2)), (184 + (72 if i % 2 else 56) * math.cos(a), 100 + (72 if i % 2 else 56) * math.sin(a))], "ffd040", 2)
        c.blob(oval(184, 100, 38, 40), self.glow_colors, 30, 2.4, tone=.1)
        for x in (190, 212):
            c.blob(oval(x, 98, 6, 9), ramp("8c5404 8c5404"), 4, 0), c.blob(oval(x + 1, 95, 2.4, 3), ramp("ffffff ffffff"), 2, 0)
        c.stroke([(194, 118), (204, 122), (214, 117)], 2.6, "8c5404")

    def hand(self, c, x, y):
        c.facet([(x - 18, y), (x, y - 24), (x + 26, y), (x, y + 24)], "ffd040", 2.6), c.facet([(x - 18, y), (x, y - 24), (x + 26, y)], "fff4a0")

    def bit(self, c, i):
        r = 15 - i % 3 * 2
        c.facet([(180 - r * .6, 180), (180, 180 - r), (180 + r * .6, 180), (180, 180 + r)], "ffec80", 2)


class Beholder(Ghost):
    skin = ramp("14081c 2c1440 4c2468 783c94 a864bc")
    bits, head_at, tail_at, hand_at = 4, ((184, 170), (190, 100)), ((180, 222), (180, 310)), (96, 270)

    def tail(self, c):
        for x, sway in ((142, -30), (180, 6), (216, 30)):
            line = [(x, 216), (x + sway * .3, 254), (x + sway, 282), (x + sway * .6, 314)]
            c.stroke(line, 19, "1a0e0c", True), c.stroke(line, 13, "4c2468", True), c.stroke(line, 4, "a864bc", True)

    def body(self, c):
        for base, mid, tip in (((140, 140), (104, 108), (112, 66)), ((176, 112), (162, 70), (178, 34)), ((214, 118), (232, 76), (262, 56))):  # olhos em hastes
            c.stroke([base, mid, tip], 17, "1a0e0c"), c.stroke([base, mid, tip], 11, "783c94")
            c.blob(oval(*tip, 17, 16), self.skin, 13, 2.2)
            c.blob(oval(tip[0] + 5, tip[1] + 1, 8, 9), ramp("e0d020 fff890"), 7, 1.6), c.blob(oval(tip[0] + 7, tip[1] + 1, 2.4, 6), ramp("14081c 14081c"), 2, 0)
        c.blob(oval(180, 170, 74, 70), self.skin, 60, 2.8, fur=(30, 6, 80, .12))

    def head(self, c):
        c.blob(oval(206, 150, 44, 40), ramp("8c5c78 d8b4c8 fff0f4 ffffff"), 30, 2.8)
        c.blob(oval(218, 150, 22, 24), ramp("801030 d02050 ff7090"), 18, 1.8)
        c.blob(oval(222, 150, 6, 18), ramp("0c0408 0c0408"), 4, 0), c.blob(oval(212, 138, 7, 6), ramp("ffffff ffffff"), 5, 0)
        c.stroke([(160, 128), (206, 104), (252, 130)], 12, "4c2468", True)
        c.blob([(166, 204), (206, 214), (244, 196), (232, 228), (196, 238), (172, 228)], MOUTH, 10, 2.4)
        fangs(c, (180, 196, 212, 228), 208, 13, 4), fangs(c, (188, 206, 222), 232, -11, 3.6)

    def hand(self, c, x, y): ...

    def bit(self, c, i):
        c.blob(oval(180, 180, 8, 8), ramp("783c94 e0b0f0"), 7, 1.8)


class SoulDevourer(Ghost):
    cloth = ramp("06040c 100c1c 201834 342854 50407c")
    soul = ramp("107c70 30d0b0 a0ffe8 ffffff")

    def tail(self, c):
        c.blob([(128, 206), (232, 206), (240, 264), (218, 318, 0), (202, 276), (182, 340, 0), (164, 282), (138, 326, 0), (136, 276), (104, 300, 0), (116, 246)], self.cloth, 30, 0, fur=(98, 36, 60, .18), edge=(8, 14))

    def body(self, c):
        c.blob([(116, 176), (134, 128), (182, 112), (228, 128), (246, 176), (236, 232), (182, 246), (128, 228)], self.cloth, 40, 0, fur=(98, 28, 60, .16), edge=(6, 12))
        c.blob(oval(196, 190, 34, 44), ramp("030208 0c0818"), 18, 3)
        for x, y, r in ((188, 176, 13), (206, 204, 11), (190, 218, 8)):  # almas presas no peito
            c.blob(oval(x, y, r, r), self.soul, r, 0)
            for dx in (-r * .35, r * .35):
                c.blob(oval(x + dx, y - 2, r * .16, r * .22), ramp("06302c 06302c"), 2, 0)
        for y in (164, 188, 212):
            for a, b in (((156, y - 6), (178, y)), ((236, y - 6), (214, y))):
                c.stroke([a, b], 7, "1a0e0c", True), c.stroke([a, b], 4.4, "d8c8a4", True)

    def head(self, c):
        for line in ([(154, 82), (122, 56), (112, 20), (128, 4)], [(218, 80), (250, 52), (258, 16), (240, 2)]):
            c.stroke(line, 17, "1a0e0c", True), c.stroke(line, 11, "bfae8c", True)
        c.blob([(136, 132), (138, 90), (164, 62), (204, 60), (234, 88), (236, 126), (214, 148), (166, 148)], self.cloth, 32, 2.4)
        c.blob([(166, 92), (206, 80), (230, 102), (226, 128), (204, 152), (176, 138)], BONE, 24, 2.4)
        for x, r in ((192, 9), (216, 7)):
            c.blob(oval(x, 104, r, r + 2), ramp("06040c 06040c"), 5, 0), c.blob(oval(x + 1, 105, r * .45, r * .5), self.soul, 4, 0)
        for x in (188, 200, 212):
            c.facet([(x - 5, 132), (x + 5, 132), (x, 148)], "e8dcbc", 1.6)

    def hand(self, c, x, y):
        c.blob([(x - 30, y - 26), (x, y - 16), (x + 8, y + 6), (x - 10, y + 20, 0), (x - 34, y + 4)], self.cloth, 14, 2)
        for dy, reach in ((-20, 44), (-4, 54), (14, 48), (28, 30)):
            line = [(x, y), (x + reach * .6, y + dy - 6), (x + reach, y + dy + 6)]
            c.stroke(line, 9, "1a0e0c", True), c.stroke(line, 5.4, "bfae8c", True)

    def bit(self, c, i):
        flame(c, 180, 196, 34, 22, 2, ("107c70", "30d0b0", "e0fff8"))


class StormElemental(Ghost):
    cloud = ramp("181c38 30386c 4c60a4 7c98d4 c0d4f8")
    bits = 4

    def tail(self, c):
        for y, rx, ry in ((222, 52, 18), (252, 40, 16), (280, 28, 13), (305, 16, 10)):  # redemoinho
            c.blob(oval(180 + (y % 7) * 2 - 6, y, rx, ry, 6), self.cloud, ry, 2.2)
            c.stroke([(180 - rx * .8, y + 2), (180, y + ry * .7), (180 + rx * .8, y - 2)], 3, "c0d4f8", True)

    def body(self, c):
        for x, y, r in ((136, 160, 36), (222, 158, 38), (150, 196, 34), (212, 198, 34), (180, 168, 48)):
            c.blob(oval(x, y, r, r * .85), self.cloud, r * .8, 2.2)
        bolt(c, [(186, 140), (166, 176), (190, 178), (168, 224)], 5, "ffffff", "ffd23c")

    def head(self, c):
        for x, y, r in ((162, 100, 24), (208, 96, 28), (186, 76, 30), (188, 112, 34)):
            c.blob(oval(x, y, r, r * .85), self.cloud, r * .8, 2.2)
        for x in (196, 222):
            eye(c, x, 102, 8, "fff27c", "181c38")
        c.stroke([(182, 84), (198, 94), (208, 92)], 5, "181c38", True), c.stroke([(214, 92), (226, 94), (238, 82)], 5, "181c38", True)
        bolt(c, [(170, 62), (154, 40), (168, 38), (156, 14)], 4), bolt(c, [(206, 60), (224, 36), (210, 34), (228, 10)], 4)

    def hand(self, c, x, y):
        for dx, dy, r in ((0, 0, 22), (16, -8, 15), (14, 12, 14)):
            c.blob(oval(x + dx, y + dy, r, r), self.cloud, r * .8, 2.2)
        bolt(c, [(x + 8, y - 4), (x + 28, y + 4), (x + 20, y + 8), (x + 46, y + 18)], 3.4)

    def bit(self, c, i):
        bolt(c, [(170, 160), (188, 178), (174, 182), (194, 200)], 4)


class GlassSeraph(Ghost):
    glass = ramp("2c58a0 58a0e0 98d8f8 d8f8ff ffffff")
    panes = ("d02848 ff8090 ffd8e0", "d8a010 ffd840 fff8c0", "10a060 40e098 d0ffe8", "7030c0 a870f0 e8d0ff")
    bits, head_at, hand_at = 4, ((184, 132), (190, 70)), (96, 264)

    def pane(self, c, pts, i, line=2.6):
        c.blob([(*p, 0) for p in pts], ramp(self.panes[i % 4]), 11, line, tone=.04, hard=.9)

    def tail(self, c):
        c.blob([(146, 214, 0), (214, 214, 0), (236, 300, 0), (180, 328, 0), (124, 300, 0)], self.glass, 30, 2.6, tone=.02, hard=.9)
        for i, pts in enumerate(([(150, 222), (176, 222), (150, 298)], [(180, 222), (210, 222), (222, 296)], [(178, 240), (206, 314), (154, 314)])):
            self.pane(c, pts, i + 1, 2)

    def body(self, c):
        for i, (a, b, d) in enumerate((((150, 170), (34, 70), (84, 150)), ((150, 184), (26, 168), (80, 214)), ((154, 200), (60, 262), (122, 246)), ((214, 170), (322, 62), (280, 146)), ((216, 186), (330, 168), (280, 216)), ((212, 200), (298, 260), (240, 246)))):
            self.pane(c, [a, b, d], i)
        c.blob([(146, 162, 0), (180, 148, 0), (214, 162, 0), (206, 218, 0), (180, 232, 0), (154, 218, 0)], self.glass, 30, 2.8, hard=.9)
        c.facet([(180, 164), (196, 188), (180, 212), (164, 188)], "fff4a0", 2.4)

    def head(self, c):
        for a, b in (((150, 56), (182, 34)), ((182, 34), (216, 56))):
            c.stroke([a, b], 9, "1a0e0c"), c.stroke([a, b], 5, "ffd840")
        c.blob([(154, 92, 0), (184, 64, 0), (216, 92, 0), (206, 130, 0), (184, 144, 0), (162, 130, 0)], self.glass, 28, 2.8, tone=.08, hard=.9)
        for x in (186, 206):
            c.blob(oval(x, 100, 6, 4), ramp("ffd840 ffffff"), 4, 1.8)
        c.stroke([(184, 68), (184, 92)], 2.4, "58a0e0"), c.stroke([(186, 122), (200, 122)], 2.4, "2c58a0")

    def hand(self, c, x, y):
        c.shard((x, y + 20), (x + 16, y - 36), 24, 2.6, "2c58a0 58a0e0 98d8f8 ffffff")

    def bit(self, c, i):
        self.pane(c, [(180, 166), (192, 184), (170, 190)], i, 2)


class Kraken(Ghost):
    skin = ramp("3c0820 741440 b02c64 dc5c8c f8a0bc")
    bits, head_at, tail_at, hand_at = 3, ((180, 148), (180, 70)), ((180, 210), (180, 300)), (118, 252)

    def arm(self, c, line, wide):
        for k in range(len(line) - 1):
            w = wide * (1 - k / len(line) * .8)
            c.blob(capsule(line[k], line[k + 1], w, w * .7, 1), self.skin, w * .5, 2 if k == 0 else 1.6)
        for x, y in line[1:-1]:
            c.blob(oval(x + 3, y + 5, 5, 5), ramp("f8a0bc ffe0ec"), 4, 1.4)

    def tail(self, c):
        for line in ([(156, 214), (112, 256), (64, 262), (44, 230), (56, 214)], [(168, 222), (148, 276), (106, 306), (72, 296)], [(190, 222), (186, 280), (210, 314), (248, 308)],
                     [(204, 214), (250, 262), (298, 268), (316, 238), (302, 220)]):
            self.arm(c, line, 36)

    def body(self, c):
        c.blob([(128, 204), (136, 164), (180, 150), (226, 164), (234, 204), (206, 232), (154, 232)], self.skin, 36, 2.4)

    def head(self, c):
        c.blob([(130, 178), (112, 120), (122, 60), (160, 24), (204, 28), (238, 68), (244, 124), (232, 176), (180, 194)], self.skin, 58, 2.8, fur=(100, 10, 60, .1))
        for x, y, r in ((150, 62, 11), (178, 46, 8), (138, 100, 7), (208, 66, 9)):
            c.blob(oval(x, y, r, r), ramp("dc5c8c ffd0e0"), r, 1.6)
        for x, r in ((182, 16), (220, 12)):
            c.blob(oval(x, 138, r, r), ramp("a07810 ffd030 fff8c0"), r, 2.6), c.blob(oval(x + 3, 138, r * .3, r * .7), ramp("14040c 14040c"), 3, 0)
        c.stroke([(160, 116), (182, 122), (198, 130)], 8, "3c0820", True), c.stroke([(208, 130), (222, 122), (238, 118)], 7, "3c0820", True)

    def hand(self, c, x, y):
        side = 1 if x > 180 else -1
        self.arm(c, [(x, y - 40), (x + side * 40, y - 30), (x + side * 70, y - 52), (x + side * 76, y - 88), (x + side * 58, y - 96)], 34)

    def bit(self, c, i):
        c.blob(oval(180, 180, 9, 9), ramp("58a0e0 d8f8ff ffffff"), 8, 1.8)


FLOATERS_HIGH = {"lightElemental": LightElemental, "beholder": Beholder, "soulDevourer": SoulDevourer, "stormElemental": StormElemental, "glassSeraph": GlassSeraph, "kraken": Kraken}
