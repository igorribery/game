"""Os outros chefes de elemento e o Final Lord, no esqueleto de `sovereigns.py`.

Cada um escolhe cores, corpo (manto, armadura ou rocha), costas, cabeça e arma.
"""
from ink import Cel, ramp
from sovereigns import H, W, Sovereign

HAND = (344, 264)


def lances(cel, rows, colors, line=2.2):
    """Várias lascas: (base, ponta, largura)."""
    for base, tip, wide in rows:
        cel.shard(base, tip, wide, line, colors)


class Lord(Sovereign):
    """Subclasses: MAIN, DARK, TRIM, SKIN (cores em degraus), GEM (lasca) e os desenhos de costas, cabeça e arma."""
    robed = True

    def draw_parts(self):
        self.draw_back()
        self.draw_skirt()
        self.draw_torso()
        self.draw_offarm()
        self.draw_mane()
        self.draw_head()
        self.draw_arms()

    # ---------- costas ----------
    def cloak(self, cel):
        cel.blob([(214, 176), (262, 182), (264, 270), (250, 390), (228, 514, 0), (192, 486), (160, 522, 0), (130, 480), (84, 508, 0), (104, 416), (142, 316), (180, 230)], self.DARK, 46, 0, fur=(104, 40, 60, .16))
        for pts in ([(222, 214), (186, 320), (150, 486)], [(236, 226), (214, 340), (196, 478)], [(204, 230), (160, 330), (112, 468)]):
            cel.stroke(pts, 4, "08080e", True)

    def draw_back(self):
        cape = Cel(W, H)
        self.cloak(cape)
        self.add("cape", cape, (236, 190), (170, 480), 20)

    # ---------- corpo ----------
    def draw_skirt(self):
        skirt = Cel(W, H)
        if self.robed:
            skirt.blob([(214, 280), (286, 280), (302, 334), (332, 424), (350, 506), (320, 522, 0), (294, 508), (266, 526, 0), (238, 508), (210, 522, 0), (182, 506), (166, 512), (184, 420), (204, 330)], self.MAIN, 52, 0, fur=(92, 44, 80, .15), tone=-.06)
            skirt.blob([(244, 286), (272, 286), (288, 380), (298, 500), (268, 518, 0), (240, 500), (240, 380)], self.TRIM, 26, 2, tone=-.05)
            for pts in ([(226, 300), (206, 400), (196, 500)], [(292, 312), (314, 410), (330, 502)]):
                skirt.stroke(pts, 4.4, "0a0a14", True)
        else:  # pernas abertas com botas e saiote de placas
            for hip, knee, foot, tone in (((268, 300), (312, 400), (316, 500), -.16), ((228, 300), (204, 402), (196, 502), .02)):
                skirt.blob([(hip[0] - 24, hip[1]), (hip[0] + 24, hip[1]), (knee[0] + 26, knee[1]), (foot[0] + 20, foot[1]), (foot[0] - 22, foot[1]), (knee[0] - 24, knee[1])], self.DARK, 24, 2.4, tone=tone)
                skirt.blob([(foot[0] - 28, 474), (foot[0] + 22, 472), (foot[0] + 52, 508), (foot[0] + 46, 524, 0), (foot[0] - 30, 524, 0)], self.MAIN, 20, 2.4, tone=tone, hard=.9)
                skirt.blob([(knee[0] - 30, knee[1] - 22), (knee[0] + 26, knee[1] - 26), (knee[0] + 30, knee[1] + 16), (knee[0] - 2, knee[1] + 36), (knee[0] - 28, knee[1] + 14)], self.TRIM, 18, 2.2, tone=tone, hard=.9)
            for x, long in ((214, 372), (244, 392), (276, 380), (302, 360)):
                skirt.blob([(x - 20, 288), (x + 20, 288), (x + 22, long - 20), (x, long, 0), (x - 22, long - 20)], self.MAIN, 16, 2.4, tone=-.04, hard=.9)
        self.add("skirt", skirt, (250, 292), (254, 500), 30)

    def draw_torso(self):
        torso = Cel(W, H)
        torso.blob([(206, 196), (232, 174), (266, 172), (296, 196), (298, 238), (286, 270), (290, 298), (250, 308), (212, 298), (214, 262), (204, 232)], self.MAIN, 32, 0, tone=.02)
        self.chest(torso)
        torso.blob([(208, 284), (250, 296), (292, 282), (294, 302), (250, 314), (208, 302)], self.TRIM, 9, 2.2)
        torso.shard((252, 302), (252, 278), 16, 1.8, self.GEM)
        self.add("torso", torso, (250, 290), (250, 180), 40)
        collar = Cel(W, H)
        self.collar(collar)
        self.parts["torso"] += collar.part((250, 290), (250, 180), 64)

    def chest(self, torso):
        torso.blob([(232, 192), (276, 190), (286, 224), (270, 262), (254, 280, 0), (236, 258), (226, 222)], self.TRIM, 22, 2.2, tone=-.08, hard=.9)
        torso.shard((256, 236), (256, 200), 18, 2, self.GEM)
        torso.shard((256, 232), (256, 256), 14, 1.6, self.GEM)

    def collar(self, cel):
        """Ombreiras."""
        for side, tone in ((206, .06), (292, -.1)):
            cel.blob([(side - 30, 204), (side - 24, 176), (side + 2, 164), (side + 26, 178), (side + 28, 206), (side, 214)], self.TRIM, 18, 2.4, tone=tone, hard=.9)
            cel.shard((side, 172), (side + (side - 250) * .5, 134), 16, 2, self.GEM)

    def sleeve(self, cel, pts, puff, **more):
        cel.blob(pts, self.MAIN, puff, **more)

    def hand(self, cel, at, turn=0):
        x, y = at
        cel.blob([(x - 22, y - 14), (x, y - 16), (x + 12, y - 8), (x + 10, y + 10), (x - 8, y + 14), (x - 20, y + 6)], self.SKIN, 9, 2.2)
        for dy in (-6, 1, 8):
            cel.stroke([(x - 8, y + dy), (x + 2, y + dy - 1), (x + 11, y + dy + 1)], 1.5, "14101c")

    def draw_offarm(self):
        off = Cel(W, H)
        self.sleeve(off, [(276, 196), (298, 194), (322, 226), (346, 250), (336, 272), (312, 262), (284, 234)], 15, tone=-.14)
        self.sleeve(off, [(326, 244), (354, 240), (364, 264), (348, 282), (326, 278)], 14, tone=-.02)
        self.hand(off, (370, 258))
        off.shade(.86)
        self.add("offarm", off, (286, 206), (366, 258), 32)

    def draw_arms(self):
        arm = Cel(W, H)
        self.sleeve(arm, [(204, 196), (226, 184), (246, 200), (252, 232), (250, 262), (226, 268), (208, 240)], 18, tone=.06)
        self.add("arm", arm, (228, 206), (236, 254), 60)
        fore = Cel(W, H)
        self.weapon(fore)
        self.sleeve(fore, [(224, 248), (250, 238), (292, 246), (322, 250), (324, 276), (290, 284), (252, 290), (232, 280)], 18, line=2.2, tone=.08)
        fore.blob([(296, 244), (324, 244), (330, 280), (300, 286)], self.TRIM, 12, 2, hard=.9)
        self.hand(fore, HAND)
        self.add("fore", fore, (238, 256), HAND, 62)

    def pole(self, fore, top=96, bottom=500):
        fore.blob([(343, top), (353, top), (345, bottom), (335, bottom)], self.TRIM, 5, 2.4, hard=.9)
        for y in (170, 330, 430):
            x = 344 - (y - 280) * .02
            fore.blob([(x - 11, y - 6), (x + 11, y - 6), (x + 11, y + 6), (x - 11, y + 6)], self.TRIM, 5, 2)

    # ---------- cabeça ----------
    def draw_mane(self):
        hair = Cel(W, H)
        self.mane(hair)
        self.add("hair", hair, (244, 98), (170, 280), 42)

    def mane(self, hair):
        hair.blob([(262, 70), (228, 76), (206, 106), (200, 150), (188, 196), (162, 236, 0), (188, 228), (180, 264, 0), (212, 240), (230, 208), (240, 168), (254, 120)], self.HAIR, 22, 0, fur=(112, 30, 60, .2))

    def face(self, head, eye):
        head.blob([(246, 146), (276, 146), (282, 184), (244, 188)], self.SKIN, 13, 0, tone=-.2)
        head.blob([(236, 112), (240, 82), (264, 70), (290, 78), (298, 102), (302, 116), (297, 122), (297, 134), (284, 152), (268, 158), (248, 142)], self.SKIN, 26, 0, tone=.06)
        head.stroke([(268, 100), (282, 101), (295, 108)], 3.4, "0c0a12", True)
        head.blob([(272, 110), (282, 105), (294, 111), (282, 116)], ramp("06040a 101018"), 4, 1.2)
        head.blob([(276, 110), (283, 107), (291, 111), (283, 114)], ramp(eye), 4, 0)
        head.stroke([(278, 137), (288, 135), (297, 138)], 3.2, "20121c", True)

    def helm(self, head, eye):
        """Elmo fechado com fenda acesa."""
        head.blob([(246, 150), (278, 150), (284, 184), (242, 188)], self.DARK, 13, 0, tone=-.1)
        head.blob([(226, 110), (232, 76), (262, 58), (292, 68), (306, 98), (308, 140), (294, 164), (266, 170), (236, 156)], self.MAIN, 30, 2.4, hard=.9)
        head.blob([(262, 104), (312, 100), (310, 118), (264, 120)], ramp("06040a 101018"), 5, 2)
        head.blob([(276, 108), (306, 105), (305, 114), (278, 115)], ramp(eye), 4, 0)
        head.stroke([(286, 120), (284, 166)], 3, "0c0a12")
        for y in (132, 144):
            head.stroke([(292, y), (306, y - 2)], 2.4, "0c0a12")

    def build_head(self, head):
        raise NotImplementedError

    def draw_head(self):
        head = Cel(W, H)
        self.build_head(head)
        self.add("head", head, (262, 172), (268, 80), 46)


class Brakkar(Lord):
    """O Senhor da Guerra: armadura de ferro, elmo de chifres, capa vermelha e montante."""
    robed = False
    MAIN = ramp("1c1e26 3a404e 626a7c 929cae c8d0dc f2f6fc")
    DARK = ramp("2a0608 561014 8a1c20 b8342c e0604a")
    TRIM = ramp("2c1a0c 5c3a16 96682a cfa04c f4d488")
    SKIN = MAIN
    HAIR = ramp("3a0a0c 7a1618 b83028 e86a48")
    GEM = "4a0a10 a81c24 e85048 ffc0a8"

    def mane(self, hair):  # penacho do elmo
        hair.blob([(266, 62), (240, 36), (202, 40), (166, 68), (140, 120, 0), (172, 104), (160, 152, 0), (196, 122), (222, 96), (246, 78)], self.HAIR, 22, 2.2, fur=(150, 30, 60, .22))

    def build_head(self, head):
        for base, tip, wide in (((236, 84), (190, 36), 24), ((292, 80), (336, 30), 22)):
            head.shard(base, tip, wide, 2.6, "4a3a28 a89878 d8ccb0 fff8e8")
        self.helm(head, "ff3a20 ffa040 ffe890")

    def weapon(self, fore):
        fore.blob([(330, 26, 0), (352, 0, 0), (372, 30), (362, 224), (332, 224)], self.MAIN, 16, 2.6, hard=.95)
        fore.stroke([(351, 30), (347, 216)], 3, "2c3040")
        fore.blob([(296, 224), (398, 218), (400, 240), (298, 248)], self.TRIM, 10, 2.4, hard=.9)
        fore.blob([(338, 240), (354, 240), (348, 320), (334, 320)], self.DARK, 7, 2.2)
        fore.shard((341, 314), (340, 342), 20, 2, self.GEM)


class Ignivar(Lord):
    """O Rei das Brasas: pele de carvão rachada em lava, cabelos de fogo e cetro em chamas."""
    MAIN = ramp("2a0806 62140a a82c0e e0561a ff9a2b ffd060")
    DARK = ramp("14060a 30080c 5a1010 8a1c10 c43c14")
    TRIM = ramp("2c1204 6a3008 b06010 eca420 ffe070")
    SKIN = ramp("140c0e 2c181a 4a2a24 6e3e2c")
    HAIR = ramp("8a1c06 e04c0a ff9a20 ffd850 fff4b0")
    GEM = "7a1404 e8480a ffa028 fff0a0"

    def mane(self, hair):
        hair.blob([(268, 80), (240, 44), (222, 62), (200, 10, 0), (196, 64), (156, 36, 0), (168, 100), (120, 100, 0), (164, 140), (128, 186, 0), (184, 180), (170, 230, 0), (222, 196), (244, 140)], self.HAIR, 26, 2.2, fur=(130, 34, 60, .2))

    def build_head(self, head):
        lances(head, (((240, 78), (222, 24), 16), ((260, 70), (262, 2), 22), ((282, 74), (312, 18), 16)), self.GEM)
        self.face(head, "ffd040 fff0a0 ffffff")
        for pts in ([(250, 92), (262, 112), (254, 128), (262, 146)], [(282, 82), (274, 96), (286, 100)]):
            head.stroke(pts, 2.6, "ff8a1a", True)
        head.blob([(234, 80), (264, 66), (300, 80), (298, 92), (264, 82), (236, 94)], self.TRIM, 7, 2.2)

    def chest(self, torso):
        torso.blob([(234, 190), (274, 188), (284, 230), (268, 272), (238, 270), (224, 226)], self.SKIN, 24, 2.2)
        for pts in ([(254, 194), (248, 218), (262, 236), (250, 264)], [(248, 218), (232, 232), (236, 252)], [(262, 236), (278, 226)]):
            torso.stroke(pts, 4.4, "e8480a", True)
            torso.stroke(pts, 1.8, "ffe070", True)

    def weapon(self, fore):
        self.pole(fore, 110)
        fore.blob([(316, 112), (312, 74), (330, 90), (326, 30, 0), (352, 60), (364, 0, 0), (376, 62), (396, 34, 0), (384, 100), (366, 118), (340, 120)], self.HAIR, 22, 2.4)
        fore.glow((350, 76), 84, "ffe070", .6)


class Voltharion(Lord):
    """O Arauto da Tempestade: túnica violeta, coroa de raios e lança de relâmpago."""
    robed = False
    MAIN = ramp("140c30 2c1c66 4a36a4 7662d8 aa9cf8 dcd4ff")
    DARK = ramp("0c0a1c 1c1838 302a5c 4c4488")
    TRIM = ramp("3a2604 7a5808 c49810 f8d428 fff6a0")
    SKIN = ramp("2c3468 505ca4 8290d8 b8c4fa e4eaff")
    HAIR = ramp("8a6a08 d8b410 ffe440 fff8b8 ffffff")
    GEM = "6a4a04 d8a808 ffe440 fffde0"

    def bolt(self, cel, pts, wide=13):
        for a, b in zip(pts, pts[1:]):
            cel.shard(a, b, wide, 2, self.GEM)

    def mane(self, hair):
        for pts in ([(246, 92), (196, 76), (214, 126), (150, 130)], [(238, 120), (190, 140), (212, 176), (158, 214)]):
            self.bolt(hair, pts, 20)

    def cloak(self, cel):  # anel de tempestade nas costas
        for i, (x, y) in enumerate(((168, 84), (124, 150), (112, 238), (132, 326), (186, 392))):
            cel.blob([(x - 30, y - 16), (x + 12, y - 30), (x + 34, y + 4), (x + 6, y + 30), (x - 26, y + 20)], self.DARK, 24, 2.4, fur=(60 + i * 25, 16, 20, .2))
            self.bolt(cel, [(x - 8, y - 14), (x + 8, y + 2), (x - 6, y + 6), (x + 8, y + 24)], 9)
        cel.blob([(204, 186), (250, 190), (238, 300), (200, 396, 0), (188, 320), (150, 360, 0), (176, 262)], self.MAIN, 30, 2.4, tone=-.2)

    def build_head(self, head):
        for base, tip in (((236, 82), (210, 20)), ((258, 70), (262, 6)), ((282, 72), (318, 14))):
            mid = ((base[0] + tip[0]) / 2 + 12, (base[1] + tip[1]) / 2)
            self.bolt(head, [base, mid, tip], 15)
        self.face(head, "ffe440 fff8b8 ffffff")
        head.blob([(232, 82), (264, 68), (300, 80), (298, 94), (264, 84), (234, 96)], self.TRIM, 7, 2.2)

    def weapon(self, fore):
        self.pole(fore, 130)
        self.bolt(fore, [(346, 150), (318, 108), (370, 90), (336, 44), (374, 0)], 26)
        fore.glow((348, 74), 90, "fff8b8", .55)


class Morgrum(Lord):
    """O Coração da Montanha: corpo de rocha com musgo e cristais, e uma clava de pedra."""
    robed = False
    MAIN = ramp("221a12 443420 6a5434 94784c bea06c e0c894")
    DARK = ramp("1a140e 342818 544028 7a6040")
    TRIM = ramp("14240a 2c4a14 4c7a20 7cac34 b4dc60")
    SKIN = MAIN
    HAIR = TRIM
    GEM = "1a4a10 3a9a28 7ce048 e0ffb0"

    def rocks(self, cel, spots, colors=None):
        for i, (x, y, r) in enumerate(spots):
            cel.blob([(x - r, y - r * .3, 0), (x - r * .4, y - r, 0), (x + r * .7, y - r * .8, 0), (x + r, y + r * .2, 0), (x + r * .4, y + r, 0), (x - r * .7, y + r * .7, 0)], self.MAIN if colors is None else colors, r * .8, 2.4, tone=.04 if i % 2 else -.08, hard=.95)

    def cloak(self, cel):  # costas de montanha
        self.rocks(cel, ((190, 210, 62), (162, 286, 50), (208, 156, 40), (150, 360, 36)), self.DARK)
        lances(cel, (((176, 180), (108, 100), 34), ((196, 150), (170, 56), 30), ((156, 240), (74, 206), 30), ((148, 300), (86, 322), 22)), self.GEM)

    def mane(self, hair):
        hair.blob([(266, 76), (234, 66), (206, 96), (196, 140, 0), (216, 128), (214, 170, 0), (236, 140), (250, 104)], self.TRIM, 18, 2.2, fur=(100, 16, 90, .3), edge=(9, 12))

    def build_head(self, head):
        self.rocks(head, ((262, 112, 46), (286, 138, 30), (240, 142, 28)))
        head.blob([(230, 80), (250, 62), (292, 68), (312, 92), (282, 88), (256, 92), (234, 106)], self.TRIM, 10, 2.2, fur=(100, 12, 40, .3), edge=(7, 10))
        head.blob([(262, 104), (308, 100), (306, 116), (266, 118)], ramp("06040a 101018"), 5, 2)
        head.blob([(274, 108), (302, 105), (301, 112), (276, 113)], ramp("7ce048 e0ffb0 ffffff"), 4, 0)
        head.stroke([(264, 142), (282, 136), (306, 142)], 4, "140e08")

    def chest(self, torso):
        self.rocks(torso, ((238, 214, 30), (274, 220, 28), (252, 258, 30)))
        torso.shard((256, 244), (256, 196), 28, 2.4, self.GEM)

    def collar(self, cel):
        self.rocks(cel, ((200, 192, 34), (298, 196, 30)))
        lances(cel, (((192, 178), (170, 124), 20), ((304, 182), (330, 132), 18)), self.GEM)

    def sleeve(self, cel, pts, puff, **more):
        more.setdefault("hard", .95)
        cel.blob([(x, y, 0) for x, y in pts], self.MAIN, puff, **{"line": 2.4, **more})

    def weapon(self, fore):
        fore.blob([(336, 130), (358, 130), (346, 420), (332, 420)], self.DARK, 9, 2.4, fur=(94, 24, 30, .25))
        self.rocks(fore, ((352, 92, 62), (322, 132, 30), (386, 130, 28)))
        lances(fore, (((352, 46), (352, 2), 26), ((398, 90), (434, 64), 20), ((308, 84), (276, 52), 18)), self.GEM)


class Serapheon(Lord):
    """O Serafim: túnica branca e ouro, asas abertas, auréola e cetro solar."""
    MAIN = ramp("8a7450 c4ac7c ead9a8 fbf0cc fffbe8 ffffff")
    DARK = ramp("9a8a6a ccbc98 ece0c0 fbf6e4 ffffff")
    TRIM = ramp("4a2e04 8a5c0a cc941a f8cc3c fff098")
    SKIN = ramp("8a5a44 c08a68 e8b894 fcdcc0 fff0e0")
    HAIR = ramp("8a5c0a d0a020 f8d850 fff4b0")
    GEM = "8a5c04 e0a410 ffe048 fffbe0"

    def cloak(self, cel):
        """Duas asas: penas longas em leque."""
        for base, tone, rows in (((226, 196), -.18, ((250, 6), (206, 4), (160, 24), (130, 66))), ((214, 214), .02, ((106, 40), (60, 84), (30, 146), (26, 220), (40, 294), (72, 358), (118, 408)))):
            for tip in reversed(rows):
                dx, dy = tip[0] - base[0], tip[1] - base[1]
                mid = (base[0] + dx * .55, base[1] + dy * .55)
                nx, ny = -dy * .11, dx * .11
                cel.blob([base, (mid[0] + nx, mid[1] + ny), (tip[0], tip[1], 0), (mid[0] - nx, mid[1] - ny)], self.DARK, 14, 2.2, tone=tone)
                cel.stroke([base, mid, (base[0] + dx * .9, base[1] + dy * .9)], 2, "b89440", True)

    def mane(self, hair):
        hair.blob([(266, 70), (228, 74), (206, 108), (206, 160), (188, 214), (206, 226, 0), (226, 196), (232, 228, 0), (246, 190), (250, 130)], self.HAIR, 24, 2.2, fur=(104, 34, 50, .2))

    def build_head(self, head):
        ring = [(262 + 52 * x, 34 + 17 * y) for x, y in ((1, 0), (.7, .7), (0, 1), (-.7, .7), (-1, 0), (-.7, -.7), (0, -1), (.7, -.7), (1, 0))]
        head.stroke(ring, 13, "140e0c")
        head.stroke(ring, 8, "f8d850")
        self.face(head, "f8b818 ffe880 ffffff")
        head.blob([(230, 104), (236, 74), (264, 60), (294, 72), (300, 94), (280, 86), (258, 92), (248, 116), (240, 144), (230, 132)], self.HAIR, 14, 2, fur=(115, 20, 26, .2))
        head.blob([(236, 80), (264, 70), (298, 82), (296, 92), (264, 82), (238, 94)], self.TRIM, 6, 2)

    def collar(self, cel):
        cel.blob([(206, 196), (222, 172), (250, 190), (278, 170), (298, 194), (274, 212), (250, 230), (226, 212)], self.TRIM, 14, 2.2, hard=.9)

    def weapon(self, fore):
        self.pole(fore, 110)
        lances(fore, [((350, 62), (350 + x, 62 + y), 16) for x, y in ((0, -60), (44, -44), (60, 0), (44, 44), (-44, 44), (-60, 0), (-44, -44))], self.GEM)
        fore.blob([(322, 62), (350, 34), (378, 62), (350, 90)], self.TRIM, 18, 2.4)
        fore.glow((350, 62), 80, "ffffff", .7)


class Nyxara(Lord):
    """A Senhora do Vazio: manto rasgado, chifres curvos, olhos roxos e foice."""
    MAIN = ramp("0c0618 1e0c38 341660 54288c 7c48bc a878e0")
    DARK = ramp("06040c 100a20 1c1038 2c1a54")
    TRIM = ramp("161022 302844 565070 8c86a8 c8c4dc")
    SKIN = ramp("3a2c50 6a5880 9c8cb0 c8bcd8 e8e0f0")
    HAIR = ramp("1a0830 3c1468 6c2cac a860e8")
    GEM = "24064a 5a18a8 a850f0 ecd0ff"

    def cloak(self, cel):
        cel.blob([(214, 176), (262, 182), (264, 280), (246, 380), (240, 500, 0), (210, 430), (196, 524, 0), (168, 420), (120, 500, 0), (132, 396), (56, 430, 0), (108, 336), (50, 300, 0), (140, 270), (100, 180, 0), (186, 220)], self.DARK, 44, 2.4, fur=(120, 44, 80, .2))
        for x, y in ((92, 376), (150, 452), (84, 250)):
            cel.shard((x, y), (x - 22, y + 26), 16, 2, self.GEM)

    def mane(self, hair):
        hair.blob([(266, 72), (230, 72), (200, 100), (172, 110, 0), (190, 140), (132, 190, 0), (186, 188), (150, 270, 0), (212, 224), (200, 286, 0), (238, 210), (252, 120)], self.HAIR, 24, 2.2, fur=(120, 40, 70, .2))

    def build_head(self, head):
        for pts in (((240, 84), (206, 62), (196, 18), (224, 0)), ((284, 78), (316, 58), (324, 16), (300, 0))):
            a, b, c, d = pts
            side = 1 if c[0] > 250 else -1
            head.blob([(a[0] - 12, a[1]), (b[0] - 10, b[1]), (c[0] - 8, c[1]), (d[0], d[1], 0), (c[0] + 8, c[1] + 2), (b[0] + 10, b[1] + 10 * side), (a[0] + 12, a[1])], self.TRIM, 9, 2.4, hard=.9)
        self.face(head, "a850f0 e0b0ff ffffff")
        head.blob([(230, 104), (236, 74), (264, 62), (294, 74), (300, 94), (278, 84), (256, 96), (248, 120), (240, 150), (228, 138)], self.HAIR, 14, 2, fur=(115, 20, 26, .2))
        head.shard((278, 90), (280, 60), 18, 2, self.GEM)

    def weapon(self, fore):
        self.pole(fore, 56)
        fore.blob([(350, 58), (404, 40), (462, 62), (498, 122), (506, 188, 0), (470, 130), (426, 100), (388, 94), (350, 100)], self.TRIM, 18, 2.6, hard=.95)
        fore.stroke([(360, 92), (420, 88), (472, 118), (502, 180)], 4, "a850f0", True)
        fore.shard((348, 60), (330, 14), 22, 2.2, self.GEM)


class Ashkaryn(Lord):
    """O Final Lord: armadura negra e ouro, as seis pedras dos elementos e o cetro do mundo."""
    MAIN = ramp("08080c 16161e 2a2a36 444454 68687c 9c9cb0")
    DARK = ramp("100408 280810 4a0c1c 741428 a42438")
    TRIM = ramp("3a2204 7a4c08 c08814 f4c034 fff08c")
    SKIN = ramp("201418 402830 6a4450 946470")
    HAIR = ramp("701018 c02820 f06020 ffc040 fff4b0")
    GEM = "4a2e04 c08814 ffd840 fff8d0"
    ELEMENTS = ("7a1404 e8480a ffa028 fff0a0", "0f3a78 2f8fd8 8cdcff e8fcff", "6a4a04 d8a808 ffe440 fffde0",
                "1a4a10 3a9a28 7ce048 e0ffb0", "8a6a20 e8c860 fff0a8 ffffff", "24064a 5a18a8 a850f0 ecd0ff")

    def cloak(self, cel):
        """Capa larga e, em leque, as seis pedras flutuando."""
        cel.blob([(208, 170), (266, 182), (268, 300), (250, 420), (232, 520, 0), (180, 490), (130, 528, 0), (98, 470), (30, 508, 0), (76, 380), (116, 270), (164, 196)], self.DARK, 52, 2.4, fur=(104, 44, 70, .16))
        for pts in ([(222, 214), (176, 340), (130, 500)], [(240, 230), (214, 360), (200, 488)], [(202, 224), (130, 340), (60, 488)]):
            cel.stroke(pts, 4.6, "1c040a", True)
        for (x, y), gem in zip(((196, 34), (134, 66), (90, 122), (66, 192), (62, 268), (76, 340)), self.ELEMENTS):
            cel.shard((x, y + 30), (x, y - 30), 30, 2.6, gem)

    def mane(self, hair):
        hair.blob([(266, 72), (232, 56), (216, 74), (196, 34, 0), (190, 90), (150, 84, 0), (178, 130), (140, 170, 0), (194, 164), (186, 208, 0), (232, 170), (250, 116)], self.HAIR, 22, 2.2, fur=(130, 30, 50, .2))

    def build_head(self, head):
        for (base, tip), gem in zip((((230, 82), (196, 40)), ((240, 72), (224, 14)), ((256, 66), (254, 0)), ((272, 66), (290, 2)), ((286, 72), (320, 18)), ((296, 82), (338, 48))), self.ELEMENTS):
            head.shard(base, tip, 17, 2.4, gem)
        self.helm(head, "ffd840 fff8d0 ffffff")
        head.blob([(228, 90), (262, 68), (302, 86), (300, 100), (264, 84), (232, 104)], self.TRIM, 8, 2.2)

    def chest(self, torso):
        torso.blob([(228, 188), (280, 186), (292, 232), (254, 286, 0), (220, 230)], self.TRIM, 24, 2.4, hard=.9)
        torso.blob([(240, 200), (270, 199), (278, 230), (255, 262, 0), (234, 228)], self.MAIN, 16, 2)
        for (x, y), gem in zip(((255, 204), (272, 218), (268, 242), (254, 252), (240, 240), (238, 218)), self.ELEMENTS):
            torso.shard((x, y + 8), (x, y - 8), 10, 1.4, gem)

    def weapon(self, fore):
        self.pole(fore, 110)
        for (x, y), gem in zip(((0, -58), (50, -30), (50, 30), (0, 56), (-50, 30), (-50, -30)), self.ELEMENTS):
            fore.shard((348 + x * .4, 62 + y * .4), (348 + x, 62 + y), 20, 2.2, gem)
        fore.blob([(322, 62), (330, 42), (350, 34), (370, 42), (376, 62), (368, 82), (350, 90), (330, 82)], self.TRIM, 22, 2.4)
        fore.blob([(334, 62), (340, 50), (356, 48), (366, 60), (358, 76), (342, 76)], ramp("c08814 ffe880 ffffff"), 14, 0)
        fore.glow((350, 62), 90, "fff8d0", .5)


LORDS = {"brakkar": Brakkar, "ignivar": Ignivar, "voltharion": Voltharion, "morgrum": Morgrum, "serapheon": Serapheon, "nyxara": Nyxara, "ashkaryn": Ashkaryn}
