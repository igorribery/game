"""Heróis de lado, a partir das poses de cut_vocations.py. As medidas são em pontos do recorte."""
import copy
import math
import cv2
import numpy as np
from biped import Biped, dark
from puppet import Part, load, matrix, place, polygon
from robed import Robed

K = 3  # o recorte é ampliado antes de montar, para girar sem serrilhar


def enlarge(image):
    pic = image.astype(np.float32)
    pic[..., :3] *= pic[..., 3:] / 255
    pic = cv2.resize(pic, None, fx=K, fy=K, interpolation=cv2.INTER_CUBIC).clip(0, 255)
    pic[..., :3] = np.where(pic[..., 3:] > 1, pic[..., :3] * 255 / np.maximum(pic[..., 3:], 1), 0)
    return pic.clip(0, 255).astype(np.uint8)


def up(pts):
    return [(x * K, y * K) for x, y in pts]


def turn(part, angle):
    """Gira a parte como um cilindro: o que estava no meio vai para a frente, e o outro lado some."""
    image, h = part.image, part.image.shape[0]
    solid = image[..., 3] > 128
    rows = np.where(solid.any(1))[0]
    left = np.array([np.argmax(solid[y]) for y in rows], np.float32)
    right = np.array([solid.shape[1] - 1 - np.argmax(solid[y][::-1]) for y in rows], np.float32)
    smooth = lambda v: np.convolve(np.pad(v, 6, mode="edge"), np.ones(13) / 13, "valid")
    left, right = np.minimum(smooth(left), left + 3), np.maximum(smooth(right), right - 3)
    mx, my = np.meshgrid(np.arange(image.shape[1], dtype=np.float32), np.arange(h, dtype=np.float32))
    for y, l, r in zip(rows, left, right):
        half = max(1, (r - l) / 2)
        u = (mx[y] - l) / half - 1
        inside = np.abs(u) <= 1
        phi = np.degrees(np.arcsin(np.clip(u, -1, 1)))
        source = np.sin(np.radians(-90 + (phi + 90) * (180 - angle) / 180))
        # nas bordas mantém o contorno do desenho
        rim = np.clip((1 - np.abs(u)) * half / (2.2 * K), 0, 1)
        mx[y] = np.where(inside, l + (source * rim + u * (1 - rim) + 1) * half, mx[y])
    part.image = cv2.remap(image, mx, my, cv2.INTER_LINEAR)
    return part


def cape(shape, pts, color, line):
    """Capa pintada: presa no ombro e solta atrás."""
    layer = np.zeros(shape, np.uint8)
    area = np.array(up(pts), np.int32)
    cv2.fillPoly(layer, [area], (*color, 255))
    top, left, right = np.array(pts[0]) * K, np.array(pts[-1]) * K, np.array(pts[2]) * K
    for t, shade in ((.2, .72), (.42, 1.22), (.62, .7), (.82, 1.15)):
        end = left * (1 - t) + right * t
        cv2.line(layer, tuple((top + (end - top) * .15).astype(int)), tuple(end.astype(int)), tuple(min(255, int(c * shade)) for c in color) + (255,), 9)
    layer[polygon(shape, up(pts)) == 0] = 0
    cv2.polylines(layer, [area], True, (*line, 255), 4)
    return layer


class SideWarrior(Biped):
    ground = 123 * K
    middle = 66 * K
    hips = ((59 * K, 80 * K), (68 * K, 80 * K))
    feet = ((50 * K, 121 * K), (78 * K, 123 * K))
    sole = np.array([3 * K, 5 * K])
    neck = (67 * K, 41 * K)
    shoulder = (56 * K, 43 * K)
    hold = (118, 44, -14)
    back = (215, -95, -152)
    hit = (358, 6, 12)
    after = (396, 44, 58)
    twist = 14
    stride = 60
    lift = 52

    def __init__(self, folder):
        walk, still = enlarge(load(folder + "/warrior1.png")), enlarge(load(folder + "/warrior0.png"))
        P = lambda im, pts, a, b, z, **k: Part(im, up(pts), (a[0] * K, a[1] * K), (b[0] * K, b[1] * K), z, **k)
        self.weapon = P(walk, [(15, 63), (24, 62), (29, 69), (38, 69), (42, 66), (47, 66), (46, 73), (62, 79), (99, 101), (99, 105), (92, 105), (60, 94), (43, 84), (41, 90), (32, 90), (33, 81), (26, 78), (24, 74), (15, 74)], (33, 74), (98, 104), 60)
        self.fore = P(walk, [(27, 48), (38, 50), (42, 57), (38, 70), (28, 70), (27, 60)], (35, 51), (33, 72), 61)
        self.upper = P(walk, [(35, 44), (50, 44), (50, 50), (43, 60), (35, 58)], (47, 40), (38, 55), 58)
        self.pad = P(walk, [(33, 40), (40, 31), (47, 26), (52, 27), (58, 38), (58, 47), (50, 50), (36, 46)], (52, 40), (38, 44), 62)
        self.torso = turn(P(walk, [(49, 46), (56, 38), (80, 38), (81, 58), (77, 64), (80, 70), (81, 82), (79, 89), (70, 84), (60, 78), (46, 72), (48, 62)], (64, 80), (68, 42), 40), 46)
        self.head = turn(P(walk, [(54, 25), (55, 14), (62, 6), (72, 6), (80, 14), (81, 28), (80, 38), (72, 43), (62, 41), (54, 35)], (67, 41), (67, 10), 45), 54)
        shield = P(walk, [(82, 44), (98, 33), (111, 35), (115, 44), (112, 80), (101, 94), (92, 90), (82, 66)], (86, 56), (100, 90), 56)
        shield.a = np.array([95. * K, 58 * K])  # mais perto do corpo do que no desenho
        shield = copy.copy(shield)
        arm = P(walk, [(79, 28), (90, 34), (92, 42), (82, 52), (79, 44)], (82, 40), (88, 48), 38)
        self.offs = [shield, arm]
        cloth = cape(walk.shape, [(52, 36), (62, 42), (57, 98), (50, 103), (43, 99), (36, 104), (31, 98)], (112, 70, 38), (24, 14, 12))
        self.cloths = [(Part(cloth, up([(40, 34), (66, 40), (62, 112), (20, 112)]), (56 * K, 40 * K), (44 * K, 104 * K), 12), 1.5)]
        thigh = P(still, [(55, 72), (70, 74), (71, 90), (68, 101), (54, 101), (53, 90)], (63, 76), (61, 98), 30)
        shin = P(walk, [(60, 98), (75, 98), (75, 110), (81, 113), (85, 117), (84, 122), (80, 124), (63, 124), (63, 110)], (67, 98), (69, 119), 29)
        far = dark(thigh, .66), dark(shin, .66)
        far[0].z, far[1].z = 26, 25
        self.legs = [far, (thigh, shin)]

    def layers(self, move, t):
        out, tilt = super().layers(move, t)
        return out, tilt


class SideRobed(Robed):
    ground, middle = 121 * K, 66 * K
    skin = None
    nape = -9  # até onde vai o contorno atrás do rosto

    def build(self, folder, name, shapes, image=None, face=None, spin=62):
        im = enlarge(load(f"{folder}/{name}1.png")) if image is None else image
        P = lambda pts, a, b, z, **k: Part(im, up(pts), (a[0] * K, a[1] * K), (b[0] * K, b[1] * K), z, **k)
        self.head = turn(P(shapes["head"], (68, 42), (68, 10), 50), spin)
        if face is not None:  # cabeça de outra pose, com o pescoço no mesmo lugar
            self.head = turn(Part(face, up(shapes["head"]), (74 * K, 44 * K), (74 * K, 12 * K), 50), spin)
            self.head.a = np.array([79. * K, 44 * K])
        self.torso = turn(P(shapes["torso"], (66, 76), (66, 42), 45), 44)
        self.skirt = turn(P(shapes["skirt"], (66, 74), (66, 112), 40), 36)
        self.cape = P(shapes["cape"], (46, 50), (16, 92), 20)
        self.arm = P(shapes["arm"], (84, 55), self.gem, 42)
        self.point = (self.gem[0] * K, self.gem[1] * K)
        foot = P(shapes["foot"], (84, 110), (84, 121), 31)
        far = dark(foot, .66)
        far.z = 30
        far.a = far.a.copy()
        self.feet = [far, foot]
        self.rest = [(-26 * K, 0), (0, 0)]
        self.face()

    def face(self):
        """Pinta o rosto de perfil na boca do capuz: testa, nariz, boca, queixo e um olho."""
        x, y = self.front
        paint = lambda pts, c: cv2.fillPoly(self.head.image, [np.round(np.array([((x + a) * K, (y + b) * K) for a, b in pts])).astype(np.int32)], (*c, 255.0), cv2.LINE_AA)
        dark_, skin, light = (26, 20, 34), self.skin, tuple(min(255, c * 1.14) for c in self.skin)
        paint([(self.nape, -6), (-1, -7), (1, -2), (4.2, 2.6), (2, 4), (2.6, 6), (1, 9.6), (-4, 10.6), (self.nape, 7)], dark_)
        paint([(-7.6, -5), (-1.6, -6), (-.2, -1.6), (2.8, 2.2), (.8, 3.2), (1.4, 5.6), (0, 8.2), (-4, 9), (-7.6, 6)], skin)
        paint([(-3, -5), (-1.6, -5.6), (-.4, -1.4), (2.2, 2), (.2, 2.6), (.4, 7), (-2, 7.6)], light)
        paint([(-3.6, -1.2), (-1.2, -1.6), (-1.2, 1), (-3, 1.2)], (30, 22, 26))
        paint([(-4.4, -3), (-.8, -2.8), (-.8, -1.8), (-4.4, -2)], self.brow)
        paint([(-1.6, 5), (1, 4.7), (1, 5.4), (-1.6, 5.6)], (70, 60, 120))

    def layers(self, move, t):
        out, tilt = super().layers(move, t)
        fixed = []
        for part, m in out:
            for k, foot in enumerate(self.feet):
                if part is foot and move != "run":
                    m = m.copy()
                    m[0, 2] += self.rest[k][0]
            fixed.append((part, m))
        torso = next(m for p, m in out if p is self.torso)
        c = 2 * math.pi * t
        blow = {"idle": 2 * math.sin(c - 1), "run": 13 + 7 * math.sin(2 * c), "blow": 10 * math.sin(math.pi * t), "cast": 8 * min(1, t * 2.5) + 5 * math.sin(2 * math.pi * (t - .4) / .6) * (t > .4), "fall": -10}.get(move, 6)
        fixed.append((self.cape, matrix(self.cape, place(torso, self.cape.a), self.cape.rest + blow)))
        return fixed, tilt


class SideMage(SideRobed):
    raising, aim = -1, 10
    gem, front = (116, 42), (83, 28)
    skin, brow = (118, 164, 228), (34, 34, 52)

    def __init__(self, folder):
        self.build(folder, "mage", {
            "head": [(54, 40), (54, 12), (62, 6), (76, 7), (86, 17), (87, 30), (84, 40), (74, 45), (64, 44)],
            "torso": [(46, 26), (54, 30), (62, 40), (80, 40), (85, 37), (91, 41), (92, 48), (87, 60), (86, 74), (80, 82), (60, 86), (45, 86), (41, 76), (44, 62), (38, 50), (41, 38), (48, 37)],
            "skirt": [(56, 70), (86, 70), (91, 88), (91, 104), (93, 109), (80, 114), (50, 116), (33, 103), (32, 94), (40, 88), (48, 78)],
            "cape": [(10, 99), (10, 78), (20, 68), (36, 51), (42, 46), (56, 48), (58, 84), (46, 90), (28, 92), (18, 88), (17, 99)],
            "arm": [(83, 48), (90, 50), (93, 55), (100, 55), (100, 12), (134, 12), (134, 62), (109, 62), (107, 72), (98, 83), (90, 83), (84, 66)],
            "foot": [(80, 106), (91, 106), (98, 110), (97, 116), (90, 122), (80, 122)]})
        flame = self.arm.image  # a chama tinha o fundo da folha em volta: vira luz
        area = polygon(flame.shape, up([(98, 10), (135, 10), (135, 64), (112, 64), (108, 52), (98, 52)])) > 0
        k = np.clip((flame[..., :3].max(-1) - 72) / 90, 0, 1) * area + (1 - area)
        self.arm.image = flame * k[..., None]


class SideDruid(SideRobed):
    raising, aim = -1, 12
    gem, front = (123, 31), (84, 28)
    skin, brow = (112, 158, 226), (28, 48, 82)

    def __init__(self, folder):
        self.build(folder, "druid", {
            "head": [(52, 34), (52, 14), (60, 7), (76, 7), (86, 16), (87, 34), (86, 42), (76, 49), (70, 49), (58, 44)],
            "torso": [(37, 44), (48, 33), (84, 33), (90, 41), (89, 52), (82, 57), (80, 68), (80, 76), (62, 78), (60, 86), (46, 86), (44, 82), (33, 80), (33, 58), (40, 50)],
            "skirt": [(46, 70), (80, 70), (90, 90), (91, 104), (76, 110), (70, 113), (50, 112), (34, 102), (34, 94), (44, 84)],
            "cape": [(11, 80), (20, 66), (36, 52), (44, 46), (56, 48), (58, 86), (46, 88), (28, 91), (20, 86), (20, 95), (14, 97)],
            "arm": [(82, 50), (90, 56), (100, 59), (110, 44), (110, 22), (118, 15), (134, 15), (134, 42), (127, 58), (118, 58), (114, 52), (104, 64), (103, 74), (94, 82), (88, 88), (84, 84), (92, 76), (82, 66)],
            "foot": [(78, 104), (90, 104), (98, 109), (97, 114), (88, 121), (79, 121), (77, 112)]})


class LooseHand(SideRobed):
    """A mão de trás é uma peça à parte: girada junto com o tronco, ela ficava achatada."""

    def loosen(self, folder, name, hand, wrist, shift, lining):
        im = enlarge(load(f"{folder}/{name}1.png"))
        self.hand = Part(im, up(hand), (wrist[0] * K, wrist[1] * K), (wrist[0] * K, (wrist[1] + 10) * K), 46)
        self.wrist = ((wrist[0] + shift) * K, wrist[1] * K)
        area = np.array(up(hand), np.int32)
        cv2.fillPoly(im, [area], (*lining, 255))
        cv2.polylines(im, [area], True, (*lining, 255), 9)
        return im

    def layers(self, move, t):
        out, tilt = super().layers(move, t)
        torso = next(m for p, m in out if p is self.torso)
        swing = {"idle": 3 * math.sin(2 * math.pi * t), "run": -16 * math.sin(2 * math.pi * t)}.get(move, 8)
        out.append((self.hand, matrix(self.hand, place(torso, self.wrist), self.hand.rest + swing)))
        return out, tilt


class SidePriest(LooseHand):
    raising, aim = -1, 12
    gem, front = (106, 20), (86, 40)
    skin, brow = (128, 172, 232), (150, 200, 226)
    nape = -7

    def __init__(self, folder):
        base = self.loosen(folder, "priest", [(33, 77), (46, 77), (46, 86), (42, 90), (36, 89), (33, 84)], (40, 77), 4, (96, 104, 112))
        still = enlarge(load(f"{folder}/priest0.png"))  # de frente a mitra é inteira
        self.build(folder, "priest", {
            "head": [(58, 36), (57, 20), (64, 10), (73, 4), (82, 10), (89, 21), (89, 35), (87, 46), (80, 53), (66, 53), (57, 47)],
            "torso": [(38, 54), (50, 45), (74, 45), (83, 54), (83, 62), (78, 66), (78, 80), (60, 82), (50, 80), (47, 89), (37, 89), (32, 80), (36, 64)],
            "skirt": [(47, 76), (77, 76), (80, 108), (74, 119), (40, 116), (35, 100), (43, 86)],
            "cape": [(9, 105), (9, 88), (30, 66), (40, 56), (50, 52), (52, 84), (40, 95), (24, 94), (20, 104)],
            "arm": [(77, 57), (86, 57), (90, 62), (95, 60), (98, 46), (92, 40), (86, 26), (86, 3), (126, 3), (126, 42), (107, 46), (105, 72), (96, 104), (92, 118), (83, 118), (84, 106), (90, 81), (84, 81), (77, 70)],
            "foot": [(66, 111), (79, 112), (84, 114), (86, 118), (82, 124), (74, 126), (67, 122)]}, base, still, 40)


class SideWarlock(LooseHand):
    raising, aim = -1, 12
    gem, front = (116, 24), (82, 29)

    def __init__(self, folder):
        base = self.loosen(folder, "warlock", [(34, 67), (45, 66), (46, 75), (44, 81), (37, 81), (34, 76)], (40, 67), 5, (34, 24, 32))
        self.build(folder, "warlock", {
            "head": [(50, 44), (51, 30), (51, 16), (62, 8), (76, 9), (86, 22), (87, 38), (82, 47), (70, 50), (58, 47)],
            "torso": [(37, 47), (46, 36), (56, 42), (82, 44), (89, 44), (89, 52), (80, 60), (80, 76), (62, 78), (46, 82), (34, 82), (33, 70), (38, 58)],
            "skirt": [(46, 72), (80, 72), (86, 92), (88, 108), (82, 115), (60, 120), (44, 113), (26, 98), (38, 86)],
            "cape": [(7, 97), (7, 80), (20, 64), (38, 46), (50, 46), (54, 84), (42, 91), (28, 93), (16, 88)],
            "arm": [(80, 50), (90, 56), (97, 58), (103, 50), (102, 40), (99, 28), (99, 9), (132, 9), (132, 38), (114, 43), (108, 66), (98, 84), (90, 99), (85, 99), (88, 84), (92, 70), (82, 66)],
            "foot": [(78, 108), (90, 110), (98, 110), (95, 118), (84, 124), (77, 122)]}, base)
        cv2.circle(self.hand.image, (int(42.4 * K), int(78.4 * K)), 7, (206, 134, 172, 255.0), -1, cv2.LINE_AA)  # a sombra entre os dedos parecia um olho

    def face(self):
        """Só escuridão no capuz, com um olho aceso."""
        x, y = self.front
        paint = lambda pts, c: cv2.fillPoly(self.head.image, [np.round(np.array([((x + a) * K, (y + b) * K) for a, b in pts])).astype(np.int32)], (*c, 255.0), cv2.LINE_AA)
        paint([(-10, -7), (-2, -9), (1.4, -3), (2, 4), (0, 11), (-5, 13), (-10, 8)], (18, 8, 14))
        paint([(-6.4, -2.6), (-.6, -.8), (-1, 1.6), (-5.4, 1.2)], (214, 84, 176))
        paint([(-5, -1.4), (-1.4, -.2), (-1.8, .9), (-4.6, .5)], (255, 236, 255))
