"""Titã e hidra: criaturas do nível 150 em diante, montadas com pedaços de outras.

O Titã é um corpo de pedra que veste a armadura de arte3d (`go run . tita PASTA_DOS_RECORTES`).
A hidra tem o corpo do dragão, sem asas, e três pescoços que são fitas com a textura do pescoço dele.
"""
import math

import cv2
import numpy as np

from beasts import Dragon, gait
from brutes import Cyclops
from puppet import Part, ease, keys, load
from skin import Bend, Skin, stretch

TAU = 2 * math.pi


def over(under, layer):
    a = layer[..., 3:].astype(np.float32) / 255
    out = under.astype(np.float32)
    out[..., :3] = out[..., :3] * (1 - a) + layer[..., :3] * a
    out[..., 3:] = np.maximum(out[..., 3:], layer[..., 3:])
    return out.clip(0, 255).astype(np.uint8)


def tones(value, colors):
    """Troca uma luz de 0 a 1 por uma rampa de cores em BGR."""
    stops = np.array([[int(c[i:i + 2], 16) for i in (4, 2, 0)] for c in colors.split()], np.float32)
    at = np.clip(value, 0, .9999) * (len(stops) - 1)
    low = at.astype(int)
    return stops[low] + (stops[low + 1] - stops[low]) * (at - low)[..., None]


def cracks(shape, size, seed):
    """Distância até a rachadura mais próxima, de 0 a 1, em pedras de `size` pontos."""
    rng = np.random.default_rng(seed)
    h, w = shape
    spots = np.stack([rng.random(w * h // size ** 2) * w, rng.random(w * h // size ** 2) * h], -1)
    ys, xs = np.mgrid[0:h, 0:w]
    far = np.sort(np.hypot(xs[..., None] - spots[:, 0], ys[..., None] - spots[:, 1]), -1)
    return np.clip((far[..., 1] - far[..., 0]) / size * 2, 0, 1)


def to_stone(image):
    """A pele do ciclope vira pedra rachada; o pano vira vinho."""
    b, g, r = (image[..., i].astype(np.float32) for i in range(3))
    light = (.3 * r + .59 * g + .11 * b) / 255
    skin = (light > .25) & (r < b * 2.1) & (g > r * .72)
    out = image.copy()
    gap = cracks(image.shape[:2], 40, 5)
    out[..., :3] = np.where(skin[..., None], tones(light * 1.12 - .05, "1c1c24 3c3e48 6a6c74 96969a c2c0bc e8e4da"), tones(light * 1.5, "1a0c14 401828 702c34 a84c40 d88a5c"))
    seam = skin & (gap < .1)
    out[seam, :3] = (out[seam, :3] * .42).astype(np.uint8)
    lit = skin & (gap < .05) & (cracks(image.shape[:2], 130, 9) > .7)
    out[lit, :3] = (60, 170, 255)
    return out


class Titan(Cyclops):
    hold = (80, 58, 40)
    back, hit, after = (212, -96, -150), (356, 18, 20), (394, 54, 62)
    stride, lift, heavy = 58, 36, 1.9

    def pose(self, move, t):
        p = super().pose(move, t)
        if move == "fall":  # a armadura é grossa: o corpo deitado fica mais alto
            p["x"] += 34 * min(1, t / .8) ** 2
        return p

    def __init__(self, crops):
        super().__init__(crops)
        gear = lambda name: load(f"{crops}/titan-{name}.png")
        body = to_stone(load(f"{crops}/cyclopsn0.png"))
        limbs = over(over(over(body, gear("greva")), gear("bracelete")), gear("punho"))
        P, chest = self.cutter(limbs), self.cutter(over(body, gear("peito")))
        helm, pad, arm, hammer = (self.cutter(image) for image in (gear("elmo"), over(np.zeros_like(body), gear("ombreira")), over(limbs, gear("ombro")), gear("martelo")))
        everything = [(-1, -1), (471, -1), (471, 498), (-1, 498)]
        from side import turn
        self.head = turn(helm(everything, (266, 146), (268, 28), 45), 24)
        self.torso = turn(chest([(180, 96), (240, 84), (300, 84), (345, 100), (392, 118), (396, 175), (372, 200), (370, 262), (374, 292), (198, 292), (200, 250), (188, 200), (180, 150)], (285, 288), (270, 140), 40), 16)
        self.pad = pad(everything, (204, 122), (180, 150), 62)
        self.upper = P([(180, 114), (212, 110), (204, 180), (200, 240), (150, 254), (138, 235), (164, 190), (168, 140)], (196, 132), (170, 240), 42)
        self.fore = P([(128, 222), (222, 222), (222, 262), (206, 300), (182, 304), (172, 326), (140, 312), (124, 296)], (170, 242), (156, 312), 43)
        self.weapon = hammer(everything, (155, 318), (60, 395), 44)
        self.offs = [arm([(330, 84), (440, 84), (440, 200), (448, 238), (452, 300), (442, 342), (420, 362), (383, 364), (372, 345), (362, 304), (364, 238), (388, 225), (352, 200), (334, 170)], (384, 138), (410, 340), 57)]
        belt = turn(P([(196, 262), (290, 280), (372, 256), (386, 330), (340, 336), (300, 352), (262, 386), (238, 362), (190, 314)], (285, 272), (270, 378), 41), 16)
        self.cloths = [(belt, .3)]
        self.stand(P([(190, 306), (258, 306), (252, 378), (192, 378)], (228, 304), (222, 374), 30), P([(184, 346), (262, 346), (262, 445), (215, 464), (163, 458), (163, 440), (186, 424)], (222, 372), (222, 440), 31))


def recolor(image):
    """Do vermelho do dragão para o verde-mar da hidra; a barriga fica creme."""
    hsv = cv2.cvtColor(image[..., :3], cv2.COLOR_BGR2HSV).astype(np.float32)
    hue = np.where(hsv[..., 0] > 150, hsv[..., 0] - 180, hsv[..., 0])
    warm = np.clip((hue - 9) / 7, 0, 1) * (hsv[..., 1] > 110)
    vivid = hsv[..., 1] > 90
    light = hsv[..., 2] / 255
    skin = tones(light * .98 - .02, "0a1420 0e3440 145c5c 1f8a70 4cb880 a0e49c")
    belly = tones(light * .98, "1c1c20 5c5434 a89058 dcc888 f8ecbc")
    out = image.copy()
    out[..., :3] = np.where(vivid[..., None], skin * (1 - warm[..., None]) + belly * warm[..., None], image[..., :3]).clip(0, 255)
    return out


def inked(image, wide=1.6):
    """Contorno escuro em toda a borda, também onde o desenho foi cortado."""
    solid = (image[..., 3] > 127).astype(np.uint8)
    deep = cv2.distanceTransform(np.pad(solid, 1), cv2.DIST_L2, 5)[1:-1, 1:-1]
    out = image.copy()
    rim = (solid > 0) & (deep <= wide)
    out[rim, :3] = (32, 14, 12)
    return out


def alone(image):
    """Só o maior pedaço: tira os restos soltos do recorte."""
    _, marks, stats, _ = cv2.connectedComponentsWithStats((image[..., 3] > 40).astype(np.uint8))
    out = image.copy()
    out[marks != 1 + np.argmax(stats[1:, cv2.CC_STAT_AREA])] = 0
    return out


def keep(image, area, away=()):
    mask = np.zeros(image.shape[:2], np.uint8)
    cv2.fillPoly(mask, [np.array(area, np.int32)], 255)
    for hole in away:
        cv2.fillPoly(mask, [np.array(hole, np.int32)], 0)
    out = image.copy()
    out[mask == 0] = 0
    return out


class Hydra(Dragon):
    ground, middle, thick, body = 249, 158, 80, 300
    NAPE = np.array([205., 88.])  # onde a cabeça prende no pescoço, no recorte do dragão
    # nome, base no corpo, cabeça parada, tamanho, escuro, atraso do movimento
    NECKS = (("far", (186, 152), (140, 34), .66, .7, 2.1), ("mid", (206, 146), (206, -6), .76, .88, 1), ("near", (221, 152), (262, 62), .74, 1, 0))

    def __init__(self, crops):
        shut, roar = recolor(load(f"{crops}/dragonn0.png")), recolor(load(f"{crops}/dragonn1.png"))
        trunk = keep(shut, [(-1, 110), (57, 110), (57, 141), (44, 152), (58, 176), (76, 168), (92, 158), (130, 156), (168, 152), (180, 140), (196, 130), (214, 127), (232, 130), (246, 140), (252, 156), (290, 200), (290, 262), (-1, 262)])
        for x, y, tall in ((104, 160, 17), (122, 158, 19), (140, 157, 18), (157, 155, 15)):  # barbatanas nas costas, no lugar das asas
            cv2.fillPoly(trunk, [np.array([(x - 9, y + 3), (x - 11, y - tall), (x + 9, y + 3)], np.int32)], (92, 60, 20, 255))
            cv2.line(trunk, (x - 9, y - tall + 4), (x - 1, y + 1), (150, 130, 50, 255), 2)
        legs = [Bend(name, region, pivot, 9) for name, (region, pivot) in self.LEGS.items()]
        tail = Bend("tail", [(-10, 105), (66, 105), (66, 150), (84, 172), (84, 228), (-10, 228)], (100, 198), 22)
        self.trunk = Skin(inked(alone(trunk)), [*legs, tail, Bend("body", None, (150, 200))])
        horns = ([(155, -5), (176, -5), (201, 24), (203, 36), (198, 44), (166, 28)], [(209, -5), (250, -5), (250, 34), (238, 30), (226, 12), (217, 12)])
        closed = inked(keep(shut, [(160, -5), (280, -5), (280, 102), (236, 102), (226, 90), (196, 92), (180, 84), (160, 82)], horns))
        opened = inked(keep(roar, [(160, -5), (280, -5), (280, 118), (240, 118), (212, 92), (196, 92), (178, 82), (160, 80)], horns))
        self.heads = {}
        for name, _, _, _, shade, _ in self.NECKS:
            pics = []
            for pic in (closed, opened):
                pic = pic.copy()
                pic[..., :3] = (pic[..., :3] * shade).astype(np.uint8)
                pics.append(Part(pic, [(-1, -1), (290, -1), (290, 262), (-1, 262)], self.NAPE, self.NAPE + [60, 0], 0))
            self.heads[name] = pics
        self.scales = self.unrolled(shut)

    @staticmethod
    def unrolled(image):
        """O pescoço do dragão esticado em um retângulo de 40 x 160, com contorno dos dois lados."""
        rows = np.linspace(93, 180, 160)
        left = np.interp(rows, [92, 110, 125, 150, 170, 185], [183, 190, 199, 210, 210, 205])
        right = np.interp(rows, [92, 110, 125, 150, 170, 185], [227, 234, 242, 248, 245, 236])
        u = np.linspace(0, 1, 40)
        mx = (left[:, None] + (right - left)[:, None] * u).astype(np.float32)
        strip = cv2.remap(image, mx, np.repeat(rows[:, None], 40, 1).astype(np.float32), cv2.INTER_LINEAR)
        strip[..., 3] = 255
        strip[:, :2, :3] = strip[:, -2:, :3] = (32, 14, 12)
        return strip

    def ribbon(self, base, nape, angle, size, bulge, shade):
        """Pescoço curvo da base até a nuca: devolve o desenho e a malha já no lugar."""
        base, nape = np.array(base, float), np.array(nape, float)
        long = np.hypot(*(nape - base))
        down = math.radians(angle + 112)
        a, b = base + [bulge, -long * .52], nape + long * .42 * np.array([math.cos(down), math.sin(down)])
        v = np.linspace(0, 1, 23)[:, None]
        line = base * (1 - v) ** 3 + 3 * a * v * (1 - v) ** 2 + 3 * b * v ** 2 * (1 - v) + nape * v ** 3
        side = np.gradient(line, axis=0)
        side = np.stack([-side[:, 1], side[:, 0]], -1) / np.maximum(np.hypot(*side.T), 1e-3)[:, None]
        wide = (25 - 9 * v ** .7) * size / .74
        at = np.stack([line - side * wide, line, line + side * wide], 1)
        # a textura vai e volta, para as escamas não esticarem em pescoço comprido
        along = np.abs((np.linspace(1, 0, 23) * long * 1.15 + 159) % 318 - 159)
        rest = np.stack([np.stack([np.full(23, x), along], -1) for x in (0, 19.5, 39)], 1)
        strip = self.scales.astype(np.float32)
        strip[..., :3] *= shade
        return strip, rest, at

    def necks(self, move, t):
        """Para cada pescoço: quanto a cabeça sai do lugar, o giro dela e se a boca está aberta."""
        out = {}
        for i, (name, _, _, _, _, late) in enumerate(self.NECKS):
            s = lambda k=0: math.sin(TAU * t - late - k)
            if move == "idle":
                out[name] = (5 * s(), 4 * s(.9), 3 * s(1.4), False)
            elif move == "run":
                c = 2 * TAU * t - late
                out[name] = (6 + 5 * math.sin(c), 5 * math.cos(c), 4 * math.sin(c - .8), False)
            elif move == "blow":  # as cabeças mordem uma atrás da outra; a da frente acerta no meio do golpe
                u = min(1, max(0, t + (-.1, -.05, 0)[i]))
                x, y, turn = keys([(0, 0, 0, 0), (.2, -24, -10, -8), (.36, -42, -16, -16), (.5, 60, 26, 14), (.6, 62, 32, 16), (.78, 22, 10, 4), (1, 0, 0, 0)], u)
                out[name] = (x, y * (1.4, 1.9, 1)[i], turn, .24 < u < .74)
            elif move == "cast":
                k, q = ease(t / .4), math.sin((t - .4) / .6 * TAU - late) if t > .4 else 0
                out[name] = (-12 * k + 3 * q, -13 * k + 3 * q, -13 * k + 3 * q, t > .2)
            elif move == "hurt":
                k = math.sin(math.pi * t ** .6)
                out[name] = ((-30, -36, -26)[i] * k, (4, 14, -10)[i] * k, -18 * k, i == 1)
            else:  # os pescoços caem para a frente, um por vez
                k = ease(min(1, max(0, t * 1.35 - .12 * i))) ** 1.5
                x, y = ((104, 150), (76, 184), (30, 134))[i]
                out[name] = (x * k, y * k, (16, 20, 14)[i] * k, i == 1 and t < .7)
        return out

    def trunk_pose(self, move, t):
        s = lambda late=0: math.sin(TAU * t - late)
        if move == "idle":
            return dict(tail=(6 * s(.8),), body=(0, 0, 0, 1, 1 + .012 * s())), (0, 0)
        if move == "run":
            walk = {name: gait(t, late, 15, 13) for name, late in (("hind", 0), ("front", .3), ("farhind", .5), ("farfront", .8))}
            return dict(walk, tail=(9 * s(),), body=(1.4 * math.sin(2 * TAU * t), 0, -4 * abs(s()))), (0, 0)
        if move == "blow":
            x, turn, low = keys([(0, 0, 0, 0), (.2, -12, -3, .05), (.36, -20, -6, .08), (.5, 26, 5, .02), (.6, 30, 6, .03), (.78, 12, 2, 0), (1, 0, 0, 0)], t)
            return dict(tail=(-turn * 2.4,), body=(turn, 0, 0, 1, 1 - low)), (x, 0)
        if move == "cast":
            k, q = ease(t / .4), s(0)
            return dict(tail=(-14 * k + 5 * q,), body=(-3 * k, 0, 0, 1, 1 + .02 * k)), (-4 * k, 0)
        if move == "hurt":
            k = math.sin(math.pi * t ** .6)
            return dict(tail=(-10 * k,), body=(-4 * k, 0, 0, 1, 1 - .05 * k)), (-18 * k, 0)
        k = min(1, t / .8) ** 2
        return dict(hind=(-30 * k,), farhind=(-26 * k,), front=(-40 * k,), farfront=(-44 * k,), tail=(-16 * k,), body=(0, 0, 0, 1 + .06 * k, 1 - .24 * k)), (0, 5 * k)

    def picture(self, move, t, width, height, foot, zoom, ss=2):
        k, size = zoom * ss, (width * ss, height * ss)
        pose, (dx, dy) = self.trunk_pose(move, t)
        view = np.array([[k, 0, (dx - self.middle) * k + width * ss / 2], [0, k, (dy - self.ground) * k + (height - foot) * ss]])
        turn, bx, by, sx, sy = (tuple(pose["body"]) + (0, 0, 0, 1, 1)[len(pose["body"]):])
        c, s = math.cos(math.radians(turn)), math.sin(math.radians(turn))

        def carried(p):  # o mesmo giro que a dobra "body" dá ao tronco
            q = (np.array(p, float) - (150, 200)) * [sx, sy]
            return np.array([q[0] * c - q[1] * s, q[0] * s + q[1] * c]) + (150 + bx, 200 + by)
        moves, layers = self.necks(move, t), []
        for name, base, nape, scale, shade, _ in self.NECKS:
            hx, hy, angle, mouth = moves[name]
            at = carried(nape) + [hx, hy]
            layers.append((self.ribbon(carried(base) + [0, 8], at, angle, scale, -14 if name == "far" else 0 if name == "mid" else 12, shade), self.heads[name][mouth], scale, at, angle))
        out = np.zeros((height * ss, width * ss, 4), np.float32)

        def put(pic):
            nonlocal out
            out = pic + out * (1 - pic[..., 3:] / 255)
        cells = [(j, i) for j in range(22) for i in range(2)]
        for (strip, rest, line), head, scale, at, angle in layers:
            put(stretch(strip, rest, line, cells, view, size))
            r = math.radians(angle)
            m = scale * np.array([[math.cos(r), -math.sin(r)], [math.sin(r), math.cos(r)]])
            whole = np.hstack([m, (at - m @ head.a)[:, None]])
            full = view @ np.vstack([whole, [0, 0, 1]])
            put(cv2.warpAffine(head.image, full, size, flags=cv2.INTER_LINEAR))
        body = self.trunk.draw(pose, view, size)
        put(body)
        small = cv2.resize(out, (width, height), interpolation=cv2.INTER_AREA)
        a = small[..., 3:] / 255
        return np.dstack([np.where(a > .01, small[..., :3] / np.maximum(a, .01), 0), small[..., 3]]).clip(0, 255).astype(np.uint8)


GIANTS = {"hydra": Hydra, "titan": Titan}
