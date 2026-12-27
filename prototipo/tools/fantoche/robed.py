"""Mago e Druida: corpo de manto, com o cajado apontado para o alvo."""
import math
import numpy as np
from puppet import Part, matrix, place, ease

TAU = 2 * math.pi


class Robed:
    """Partes: feet (dois sapatos), skirt (da cintura para baixo), torso, head e arm (braço do cajado)."""
    aim = 0  # giro do braço ao lançar

    def layers(self, move, t):
        s = lambda late=0: math.sin(TAU * t - late)
        lean = lift = push = arm = sway = nod = 0.0
        steps = [(0, 0), (0, 0)]
        tilt = 0
        if move == "idle":
            lift, lean, arm, nod, sway = 2.4 + 2.4 * s(), .8 * s(.5), 2.2 * s(1), -1 * s(1.1), .8 * s(1.4)
        elif move == "run":
            c = TAU * t
            hop = math.cos(2 * c)
            lean, lift, arm, nod, sway = 7 + hop, 5 - 6 * hop, -5 + 5 * math.sin(c), -4, 8 + 5 * math.sin(2 * c - .8)
            steps = [(self.middle + 6 + 40 * math.cos(c + k) - f.a[0], -26 * max(0, -math.sin(c + k))) for f, k in zip(self.feet, (0, math.pi))]
        elif move == "blow":  # recolhe, lança e volta
            back = ease(t / .36) * (1 - ease((t - .36) / .12))
            out = ease((t - .36) / .12) * (1 - ease((t - .62) / .38))
            lean, push, lift = -7 * back + 9 * out, -10 * back + 20 * out, 5 * back + 7 * out
            arm, nod, sway = 26 * self.raising * back + self.aim * out, 4 * back - 5 * out, -5 * back + 9 * out
        elif move == "cast":  # ergue o cajado até 0,4 e sustenta a magia
            k = ease(t / .4)
            hum = math.sin((t - .4) / .6 * TAU) if t > .4 else 0
            lean, lift, arm, nod, sway = -5 * k, 2 + 2 * hum, (24 * self.raising + 2 * hum) * k, 5 * k, (4 + 5 * hum) * k
        elif move == "fall":  # cai de costas e fica em cima do chão
            k = min(1, t / .8) ** 2
            tilt, lift, push = -84 * k, 6 * k, 66 * k
            arm, nod, sway = 26 * k, -8 * k, -6 * k
            steps = [(46 * k, 6 * k), (46 * k, 6 * k)]
        elif move == "hurt":
            k = math.sin(math.pi * t ** .6)
            lean, push, arm, nod, sway = -11 * k, -12 * k, 9 * k, -8 * k, 6 * k
        root = np.array([push, lift])
        skirt = matrix(self.skirt, self.skirt.a + root, self.skirt.rest + sway * .55 - lean * .2)
        torso = matrix(self.torso, self.torso.a + root, self.torso.rest + lean)
        out = [(self.skirt, skirt), (self.torso, torso)]
        out.append((self.head, matrix(self.head, place(torso, self.head.a), self.head.rest + lean * .5 + nod)))
        if self.arm:
            out.append((self.arm, matrix(self.arm, place(torso, self.arm.a), self.arm.rest + lean * .5 + arm)))
        for foot, (x, y) in zip(self.feet, steps):
            out.append((foot, matrix(foot, foot.a + np.array([x + push * .3, y]), foot.rest)))
        return out, tilt

    def tip(self, layers):
        """Ponta do cajado."""
        holder = self.arm or self.torso
        return place(next(m for p, m in layers if p is holder), self.point)


class Mage(Robed):
    ground, middle, raising, aim = 424, 100, -1, 6
    point = (302, 80)

    def __init__(self, im):
        im = im[:, ::-1].copy()  # no desenho o cajado aponta para a esquerda
        w = im.shape[1] - 1
        P = lambda pts, a, b, z, **k: Part(im, [(w - x, y) for x, y in pts], (w - a[0], a[1]), (w - b[0], b[1]), z, **k)
        self.arm = P([(0, 25), (80, 25), (110, 118), (150, 118), (192, 134), (192, 176), (160, 196), (148, 228), (118, 226), (100, 170), (0, 125)], (184, 152), (60, 100), 60)
        self.head = P([(165, 0), (300, 0), (302, 70), (282, 98), (268, 128), (216, 128), (200, 108), (165, 92)], (240, 124), (240, 40), 50)
        self.torso = P([(178, 140), (196, 116), (222, 104), (262, 104), (300, 130), (345, 180), (345, 285), (300, 285), (290, 236), (188, 240), (184, 200)], (238, 232), (240, 130), 45)
        self.skirt = P([(184, 206), (292, 206), (296, 262), (326, 380), (320, 398), (200, 402), (122, 372), (122, 356), (176, 250)], (238, 216), (238, 390), 40)
        self.feet = [P([(255, 392), (340, 392), (340, 428), (255, 428)], (296, 400), (296, 424), 30), P([(125, 392), (196, 392), (196, 428), (125, 428)], (160, 400), (160, 424), 31)]


class Druid(Robed):
    ground, middle, raising, aim = 362, 205, 0, 0
    point = (305, 108)
    arm = None

    def __init__(self, im):
        P = lambda *a, **k: Part(im, *a, **k)
        self.head = P([(120, 0), (242, 0), (242, 62), (222, 100), (206, 110), (178, 108), (150, 104), (138, 92), (120, 70)], (190, 104), (190, 30), 50)
        self.torso = P([(0, 105), (100, 105), (150, 84), (225, 84), (240, 40), (347, 40), (347, 175), (290, 200), (236, 196), (230, 204), (146, 204), (100, 206), (92, 150), (0, 168)], (190, 194), (190, 100), 45)
        self.skirt = P([(146, 176), (232, 176), (240, 214), (296, 300), (290, 316), (270, 338), (110, 336), (90, 304), (120, 230)], (190, 186), (190, 330), 40)
        self.feet = [P([(255, 318), (310, 318), (310, 364), (255, 364)], (280, 334), (280, 360), 30), P([(75, 318), (142, 318), (142, 364), (75, 364)], (110, 334), (110, 360), 31)]
