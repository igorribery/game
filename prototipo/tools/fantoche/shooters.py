"""Arqueiro (meio-elfo) e Besteiro de lado: corpo de duas pernas com as duas mãos na arma."""
import copy
import math
import cv2
import numpy as np
from biped import Biped, dark
from puppet import Part, ease, keys, load, matrix, place, polygon, reach
from side import K, enlarge, turn, up

EMPTY = (460, 420, 4)
OUTLINE = (24, 13, 18)


class Canvas:
    """Peça pintada na hora, já na posição da cena (corda e flecha)."""
    a = np.zeros(2)
    rest = 0
    scale = 1.0

    def __init__(self, z):
        self.z = z
        self.pic = np.zeros((EMPTY[0] + 300, EMPTY[1] + 300, 4), np.float32)

    def line(self, p, q, color, width):
        cv2.line(self.pic, tuple(int(round(v + 150)) for v in p), tuple(int(round(v + 150)) for v in q), (*color, 255.0), width, cv2.LINE_AA)

    def shape(self, pts, color):
        cv2.fillPoly(self.pic, [np.round(np.array(pts) + 150).astype(np.int32)], (*color, 255.0), cv2.LINE_AA)

    def layer(self):
        self.image = self.pic
        return self, np.array([[1., 0, -150], [0, 1., -150]])


def recolor(image, area, hue, sat=1.0, val=1.0):
    """Troca a cor de `area` (máscara de 0 a 1) sem perder luz e sombra."""
    hsv = cv2.cvtColor(image[..., :3], cv2.COLOR_BGR2HSV).astype(np.float32)
    hsv[..., 0], hsv[..., 1], hsv[..., 2] = hue, (hsv[..., 1] * sat).clip(0, 255), (hsv[..., 2] * val).clip(0, 255)
    new = cv2.cvtColor(hsv.astype(np.uint8), cv2.COLOR_HSV2BGR).astype(np.float32)
    k = cv2.GaussianBlur(area.astype(np.float32), (0, 0), 1)[..., None]
    out = image.copy()
    out[..., :3] = (image[..., :3] * (1 - k) + new * k).astype(np.uint8)
    return out


class Shooter(Biped):
    """Partes: torso, hips_part, head, pad, quiver, upper, fore (e as de trás), thigh, shin.

    `near` e `far` são os ombros; `neck`, `belt` e `back_at`, onde a cabeça, o cinto e a aljava se prendem.
    """
    pad = None
    bow_arm_first = False

    def body(self, move, t):
        """Corpo: o do Biped, menos no tiro e no lançamento, que são de pés firmes."""
        if move not in ("blow", "cast"):
            return super().pose(move, t)
        p = self.neutral()
        if move == "blow":
            v = keys([(0, 0, 2, 0, 0, 0, 0), (.2, -5, 4, -3, 1, -6, -2), (.36, -9, 7, -5, 2, -9, -4), (.49, -10, 8, -6, 2, -10, -4), (.55, 9, 3, 5, -4, 4, 9), (.7, 3, 3, 1, -1, 2, 5), (1, 0, 2, 0, 0, 0, 0)], t)
            p.update(x=v[0], y=v[1], torso=v[2], head=v[3], cloth=v[5])
            p["feet"][0] = [self.feet[0][0] + v[4], self.feet[0][1]]
        else:
            k, q = ease(t / .4), math.sin((t - .4) / .6 * math.tau) if t > .4 else 0
            p.update(x=-6 * k, y=2 + 4 * k + 1.5 * q, torso=-9 * k, head=-4 * k, cloth=-4 * k + 3 * q)
            p["feet"][0] = [self.feet[0][0] - 10 * k, self.feet[0][1]]
        return p

    def arm(self, shoulder, hand, parts, bend):
        upper, fore = parts
        a1, a2, elbow = reach(shoulder, hand, upper.length, fore.length, bend)
        return [(upper, matrix(upper, shoulder, a1)), (fore, matrix(fore, elbow, a2))]

    def layers(self, move, t):
        p = self.body(move, t)
        root, lean = np.array([p["x"], p["y"]]), p["torso"]
        torso = matrix(self.torso, self.torso.a + root, self.torso.rest + lean)
        waist = matrix(self.hips_part, np.array(self.belt) + root, self.hips_part.rest + lean * .3 + p["cloth"] * .25)
        out = [(self.torso, torso), (self.hips_part, waist)]
        out.append((self.head, matrix(self.head, place(torso, self.neck), self.head.rest + lean + p["head"])))
        out.append((self.quiver, matrix(self.quiver, place(torso, self.back_at), self.quiver.rest + lean + p["cloth"] * .3)))
        if self.pad:
            out.append((self.pad, matrix(self.pad, place(torso, self.pad.a), self.pad.rest + lean)))
        out += self.weapon(move, t, torso, p)
        for i, (thigh, shin) in enumerate(self.legs):
            hip, foot = np.array(self.hips[i]) + root, np.array(p["feet"][i])
            a1, a2, knee = reach(hip, foot - self.sole, thigh.length, shin.length, -1)
            out += [(thigh, matrix(thigh, hip, a1)), (shin, matrix(shin, knee, a2 + p["toe"][i] * .5))]
        return out, p["tilt"]

    def far_copy(self, parts, z, k=.7):
        out = []
        for part, layer in zip(parts, z):
            other = dark(part, k)
            other.z = layer
            out.append(other)
        return out


class SideArcher(Shooter):
    ground, middle = 452, 150
    hips = ((134, 300), (166, 300))
    feet = ((116, 449), (186, 452))
    sole = np.array([14, 14])
    neck, belt, back_at = (146, 156), (150, 256), (100, 172)
    near, far = (96, 186), (178, 186)
    stride, lift = 66, 58

    def __init__(self, folder, crops):
        still, aim = load(crops + "/paladin1.png"), load(crops + "/paladin2.png")
        aim = self.unstring(aim)
        cut = lambda im, off: lambda pts, a, b, z, **k: Part(im, [(x - off[0], y - off[1]) for x, y in pts], (a[0] - off[0], a[1] - off[1]), (b[0] - off[0], b[1] - off[1]), z, **k)
        # as medidas valem no quadro da folha; `still` é a própria cena
        big = np.zeros((480, 320, 4), np.uint8)
        big[52:52 + still.shape[0], 35:35 + still.shape[1]] = still
        A, B = cut(big, (0, 0)), cut(aim, (14, 11))
        self.head = turn(A([(86, 96), (100, 58), (140, 46), (182, 62), (200, 100), (181, 106), (179, 130), (167, 150), (153, 158), (136, 152), (122, 140), (112, 142), (104, 136), (98, 112)], (142, 150), (142, 50), 50), 26)
        self.ear()
        self.torso = A([(112, 142), (128, 138), (160, 166), (172, 142), (192, 146), (214, 188), (214, 208), (192, 206), (185, 232), (186, 258), (110, 258), (104, 240), (96, 216), (98, 190)], (150, 256), (150, 160), 40)
        self.pad = A([(50, 202), (54, 180), (66, 160), (86, 146), (104, 141), (119, 160), (119, 184), (102, 200), (84, 208)], (100, 172), (64, 186), 63)
        self.quiver = A([(33, 100), (70, 76), (84, 100), (98, 121), (108, 142), (62, 164), (52, 144)], (100, 150), (60, 100), 14)
        self.hips_part = B([(82, 248), (168, 248), (172, 268), (197, 334), (182, 341), (160, 328), (138, 294), (133, 322), (116, 346), (98, 324), (97, 288), (84, 326), (70, 340), (63, 336), (84, 268)], (125, 256), (125, 340), 42)
        sleeve = B([(152, 178), (176, 180), (200, 166), (212, 166), (214, 206), (186, 208), (156, 200)], (162, 190), (208, 187), 60)
        hand = B([(200, 166), (232, 166), (240, 164), (262, 164), (277, 168), (277, 198), (262, 202), (246, 199), (220, 207), (200, 206)], (208, 187), (258, 182), 61)
        self.arm_near = (sleeve, hand)
        self.arm_far = self.far_copy((sleeve, hand), (37, 39), .8)
        grip = aim.copy()
        cv2.rectangle(grip, (250 - 14, 142 - 11), (265 - 14, 214 - 11), (30, 52, 84, 255), -1)
        for x in (250, 265):
            cv2.line(grip, (x - 14, 142 - 11), (x - 14, 214 - 11), (*OUTLINE, 255), 4)
        self.bow = cut(grip, (14, 11))([(204, 6), (224, 6), (224, 28), (242, 50), (264, 84), (274, 110), (278, 140), (268, 146), (268, 212), (276, 222), (270, 250), (260, 280), (242, 302), (224, 322), (224, 344), (204, 344), (203, 322), (226, 294), (244, 262), (247, 230), (242, 218), (248, 210), (248, 146), (242, 138), (249, 110), (238, 72), (212, 42), (203, 32)], (258, 182), (300, 182), 38)
        self.tips = [(212 - 14, 36 - 11), (211 - 14, 314 - 11)]
        thigh = A([(140, 330), (156, 340), (170, 330), (196, 336), (199, 352), (194, 378), (140, 378)], (168, 296), (168, 366), 30)
        shin = A([(138, 370), (194, 370), (194, 398), (183, 401), (182, 414), (212, 434), (213, 456), (140, 456), (141, 436), (146, 404), (138, 390)], (168, 366), (164, 438), 29)
        self.legs = [self.far_copy((thigh, shin), (26, 25), .66), (thigh, shin)]

    @staticmethod
    def unstring(image):
        """Apaga a corda do desenho, que é refeita em cada quadro."""
        mask = np.zeros(image.shape[:2], np.uint8)
        for p, q in (((195, 26), (105, 138)), ((96, 154), (196, 305))):
            cv2.line(mask, p, q, 255, 7)
        out = image.copy()
        out[..., :3] = cv2.inpaint(image[..., :3], mask, 4, cv2.INPAINT_TELEA)
        out[..., 3] = np.where(mask > 0, cv2.morphologyEx(image[..., 3], cv2.MORPH_OPEN, np.ones((9, 9))), image[..., 3])
        return out

    def ear(self):
        """Orelha pontuda por cima da orelha do desenho."""
        paint = lambda pts, c: cv2.fillPoly(self.head.image, [np.array(pts, np.int32)], (*c, 255.0), cv2.LINE_AA)
        x, y = self.lobe = (118, 122)
        paint([(x - 38, y - 33), (x - 12, y - 23), (x + 7, y - 17), (x + 8, y), (x + 2, y + 9), (x - 9, y + 7)], OUTLINE)
        paint([(x - 31, y - 28), (x - 12, y - 19), (x + 10, y - 15), (x + 10, y), (x + 1, y + 5), (x - 7, y + 3)], (130, 188, 242))
        paint([(x - 21, y - 21), (x - 9, y - 13), (x, y - 9), (x, y), (x - 4, y - 1)], (84, 132, 204))

    def weapon(self, move, t, torso, p):
        tau = math.tau
        aim, draw, arrow = 58, 0, False
        hold = np.array([-34, 96])  # mão livre em descanso, a partir do ombro
        if move == "idle":
            aim += 2 * math.sin(tau * t - .6)
        elif move == "run":
            aim, hold = 50 + 8 * math.cos(tau * t), np.array([-20 - 42 * math.cos(tau * t), 82 - 10 * abs(math.sin(tau * t))])
        elif move == "blow":
            aim = keys([(0, 58), (.2, 6), (.34, 0), (.5, 0), (.56, -7), (.72, 4), (1, 58)], t)[0]
            draw = ease((t - .12) / .24) if t < .505 else 0
            arrow = .1 < t < .505
        elif move == "cast":
            k = ease(t / .4)
            aim, draw, arrow = 58 - 92 * k, ease((t - .1) / .3), t > .08
        elif move == "hurt":
            aim = 58 + 20 * math.sin(math.pi * t ** .6)
        elif move == "fall":
            aim, hold = 58 - 30 * min(1, t), np.array([-60, 70])
        far, near = place(torso, self.far), place(torso, self.near)
        lean = p["torso"]
        r = math.radians(aim + lean * .5)
        along, side = np.array([math.cos(r), math.sin(r)]), np.array([-math.sin(r), math.cos(r)])
        grip = far + along * 97
        tilt = aim + lean * .5 if move in ("blow", "cast") else (aim - 58) * .6 + 14 + lean * .5
        b = math.radians(tilt)
        ahead, down = np.array([math.cos(b), math.sin(b)]), np.array([-math.sin(b), math.cos(b)])
        bow = matrix(self.bow, grip, tilt)
        top, bottom = place(bow, self.tips[0]), place(bow, self.tips[1])
        rest = (top + bottom) / 2
        rest = rest + ahead * 2 - down * 14
        nock = rest + (grip - ahead * 158 - down * 14 - rest) * draw
        string = Canvas(52 if draw > .02 else 36)
        string.line(top, nock, (190, 226, 250), 4)
        string.line(nock, bottom, (190, 226, 250), 4)
        out = self.arm(far, grip, self.arm_far, 1) + [(self.bow, bow), string.layer()]
        reachable = nock - ahead * 6 + down * 4
        if move == "blow":  # vai à corda, puxa, solta e volta
            go = ease(t / .12) if t < .5 else 1 - ease((t - .62) / .38)
            loose = ease((t - .5) / .06) * (t >= .5)
            anchor = grip - ahead * (158 + 34 * loose) - down * 10
            hand = (near + hold) * (1 - go) + (reachable if t < .505 else anchor) * go
        elif move == "cast":
            go = ease(t / .12)
            hand = (near + hold) * (1 - go) + reachable * go
        else:
            hand = near + hold
        out += self.arm(near, hand, self.arm_near, 1)
        if arrow:
            shaft = Canvas(53)
            tip = nock + ahead * 196
            shaft.line(nock, tip, OUTLINE, 10)
            shaft.line(nock + ahead * 3, tip, (86, 140, 190), 5)
            shaft.shape([tip + ahead * 26, tip - down * 10 - ahead * 4, tip + down * 10 - ahead * 4], OUTLINE)
            shaft.shape([tip + ahead * 19, tip - down * 5, tip + down * 5], (232, 232, 226))
            for k in (-1, 1):
                shaft.shape([nock, nock + down * 11 * k + ahead * 2, nock + down * 11 * k + ahead * 26, nock + ahead * 36], OUTLINE)
                shaft.shape([nock + ahead * 4 + down * 3 * k, nock + down * 8 * k + ahead * 5, nock + down * 8 * k + ahead * 24, nock + ahead * 30 + down * 3 * k], (214, 236, 240))
            out.append(shaft.layer())
        return out


class SideArbalist(Shooter):
    ground, middle = 120 * K, 72 * K
    hips = ((67 * K, 82 * K), (79 * K, 82 * K))
    feet = ((61 * K, 118 * K), (86 * K, 119 * K))
    sole = np.array([3 * K, 5 * K])
    neck, belt, back_at = (75 * K, 43 * K), (73 * K, 68 * K), (56 * K, 40 * K)
    near, far = (62 * K, 45 * K), (84 * K, 45 * K)
    stride, lift = 58, 50

    def __init__(self, folder, crops):
        still, walk, aim = (self.dye(enlarge(load(f"{folder}/archer{i}.png"))) for i in range(3))
        P = lambda im, pts, a, b, z, **k: Part(im, up(pts), (a[0] * K, a[1] * K), (b[0] * K, b[1] * K), z, **k)
        self.head = turn(P(walk, [(50, 40), (52, 28), (52, 14), (60, 5), (74, 6), (83, 18), (84, 34), (81, 44), (70, 48), (58, 46)], (67, 44), (67, 8), 50), 40)
        self.face()
        self.torso = turn(P(still, [(58, 38), (66, 40), (84, 40), (87, 43), (87, 50), (86, 62), (88, 72), (60, 72), (57, 60), (56, 46)], (74, 70), (74, 40), 40), 34)
        self.hips_part = P(aim, [(51, 65), (85, 65), (93, 86), (82, 89), (70, 91), (58, 88), (47, 87)], (70, 68), (70, 90), 42)
        self.quiver = P(walk, [(27, 18), (36, 12), (42, 14), (47, 28), (52, 36), (42, 44), (35, 40)], (47, 38), (36, 16), 14)
        sleeve = P(still, [(46, 36), (56, 35), (61, 40), (60, 56), (57, 62), (43, 61), (43, 48)], (54, 43), (50, 60), 60)
        hand = P(still, [(42, 58), (57, 60), (56, 74), (55, 85), (43, 85), (41, 74)], (50, 60), (49, 81), 61)
        self.arm_near = (sleeve, hand)
        self.arm_far = self.far_copy((sleeve, hand), (37, 57), .72)
        thigh = P(aim, [(76, 84), (94, 82), (99, 92), (99, 103), (84, 103)], (84, 82), (91, 101), 30)
        shin = P(aim, [(83, 98), (99, 98), (99, 108), (107, 113), (106, 120), (85, 120), (83, 110)], (91, 101), (92, 114), 29)
        self.legs = [self.far_copy((thigh, shin), (26, 25), .66), (thigh, shin)]
        self.gun = self.crossbow()

    @staticmethod
    def dye(image):
        """Túnica azul-aço e capuz vinho."""
        hsv = cv2.cvtColor(image[..., :3], cv2.COLOR_BGR2HSV)
        green = (hsv[..., 0] > 26) & (hsv[..., 0] < 80) & (hsv[..., 1] > 60) & (hsv[..., 2] > 34)
        image = recolor(image, green, 105, .95, 1.12)
        return image

    def face(self):
        """Capuz vinho, rosto de perfil com barba ruiva e óculos de latão na testa."""
        im = self.head.image
        solid = im[..., 3] > 0
        pic = im.astype(np.uint8)
        rows = np.arange(im.shape[0])[:, None]
        hood = solid & (cv2.cvtColor(pic[..., :3], cv2.COLOR_BGR2HSV)[..., 1] > 50) & (rows < 60 * K)
        self.head.image = recolor(pic, hood, 176, 1.25, .92).astype(np.float32)
        x, y = 80.5, 27
        paint = lambda pts, c: cv2.fillPoly(self.head.image, [np.round(np.array([((x + a) * K, (y + b) * K) for a, b in pts])).astype(np.int32)], (*c, 255.0), cv2.LINE_AA)
        skin = (120, 166, 230)
        paint([(-10, -7), (-1, -8), (1.4, -2), (4.4, 2.6), (2.2, 4), (2.8, 7), (.6, 11.6), (-5, 12.6), (-10, 8)], (22, 14, 26))
        paint([(-8.4, -6), (-1.6, -7), (0, -1.6), (3, 2.2), (1, 3.2), (1.4, 6), (0, 9), (-4, 10), (-8.4, 7)], skin)
        paint([(-3, -6), (-1.6, -6.6), (-.2, -1.4), (2.4, 2), (.2, 2.6), (.2, 5), (-2, 5)], tuple(min(255, c * 1.12) for c in skin))
        paint([(-8.4, 1), (-5.6, 1.4), (-4, 4.6), (1.4, 4.4), (1.8, 6.6), (0, 10.6), (-4.6, 11.4), (-8.4, 8)], (34, 84, 188))
        paint([(-3, 6), (.8, 5.8), (.8, 6.5), (-3, 6.8)], (30, 40, 96))
        paint([(-3.9, -1.4), (-1.3, -1.8), (-1.3, .9), (-3.2, 1.1)], (30, 22, 26))
        paint([(-4.8, -3.2), (-.9, -3), (-.9, -1.9), (-4.8, -2.1)], (30, 70, 160))
        # óculos presos no capuz
        cv2.line(self.head.image, (int(56 * K), int(18 * K)), (int(79 * K), int(17 * K)), (24, 32, 52, 255.0), 9, cv2.LINE_AA)
        for r, c in ((4.6, (22, 14, 20)), (3.7, (60, 168, 222)), (2.4, (22, 14, 20)), (2, (226, 206, 120))):
            cv2.circle(self.head.image, (int(76.6 * K), int(16.6 * K)), int(r * K), (*c, 255.0), -1, cv2.LINE_AA)
        cv2.circle(self.head.image, (int(77.3 * K), int(15.8 * K)), 2, (255, 255, 255, 255.0), -1, cv2.LINE_AA)

    @staticmethod
    def crossbow():
        """Besta pintada à mão: coronha à esquerda, arco de aço à direita. O gatilho fica em (50, 60)."""
        layer = np.zeros((130, 230, 4), np.uint8)
        fill = lambda pts, c: cv2.fillPoly(layer, [np.array(pts, np.int32)], (*c, 255), cv2.LINE_AA)
        stock = [(4, 58), (30, 48), (62, 46), (176, 46), (182, 52), (176, 62), (96, 64), (84, 72), (64, 68), (40, 70), (12, 82), (4, 78)]
        fill(stock, (42, 74, 122))
        fill([(8, 60), (32, 51), (174, 49), (174, 53), (36, 57), (10, 68)], (74, 122, 182))
        for x in range(70, 170, 26):
            cv2.line(layer, (x, 56), (x + 14, 57), (30, 52, 92, 255), 2, cv2.LINE_AA)
        cv2.polylines(layer, [np.array(stock, np.int32)], True, (*OUTLINE, 255), 4, cv2.LINE_AA)
        cv2.ellipse(layer, (62, 70), (11, 10), 0, 0, 180, (*OUTLINE, 255), 3, cv2.LINE_AA)
        curve = [(158 + 24 * math.cos(a) - 8 * abs(math.sin(a)) ** 6, 54 + 52 * math.sin(a)) for a in np.linspace(-1.45, 1.45, 25)]
        curve = np.array(curve).round().astype(np.int32)
        for width, color in ((13, OUTLINE), (8, (158, 138, 120)), (3, (236, 226, 214))):
            cv2.polylines(layer, [curve], False, (*color, 255), width, cv2.LINE_AA)
        fill([(160, 42), (190, 42), (190, 66), (160, 66)], OUTLINE)
        fill([(164, 45), (186, 45), (186, 63), (164, 63)], (64, 160, 214))
        fill([(166, 47), (184, 47), (184, 51), (166, 51)], (150, 224, 250))
        fill([(84, 38), (98, 38), (98, 50), (84, 50)], OUTLINE)
        fill([(87, 41), (95, 41), (95, 48), (87, 48)], (170, 170, 176))
        part = Part(layer, [(0, 0), (229, 0), (229, 129), (0, 129)], (62, 62), (180, 62), 58)
        part.tips = [tuple(curve[0]), tuple(curve[-1])]
        return part

    def weapon(self, move, t, torso, p):
        tau = math.tau
        aim, spot, cocked = 16, np.array([68, 67]), 1.0
        if move == "idle":
            aim += 1.6 * math.sin(tau * t - .8)
        elif move == "run":
            aim, spot = 24 + 4 * math.sin(2 * tau * t), spot + [0, 1.2 * math.cos(2 * tau * t)]
        elif move == "blow":
            v = keys([(0, 16, 68, 67), (.2, 2, 72, 53), (.36, -1, 73, 50), (.5, -1, 73, 50), (.555, -17, 66, 48), (.72, -3, 71, 51), (1, 16, 68, 67)], t)
            aim, spot = v[0], np.array([v[1], v[2]])
            cocked = 1 if t < .505 else ease((t - .72) / .2)
        elif move == "cast":
            k, q = ease(t / .4), math.sin((t - .4) / .6 * tau) if t > .4 else 0
            aim, spot = 16 - 34 * k + q, spot + (np.array([72, 50]) - spot) * k
        elif move == "hurt":
            k = math.sin(math.pi * t ** .6)
            aim, spot = 16 + 26 * k, spot + [-4 * k, 2 * k]
        elif move == "fall":
            aim = 16 + 40 * min(1, t)
        grip = place(torso, spot * K)
        angle = aim + p["torso"] * .5
        gun = matrix(self.gun, grip, angle)
        far, near = place(torso, self.far), place(torso, self.near)
        out = [(self.gun, gun)]
        out += self.arm(near, place(gun, (56, 66)), self.arm_near, 1)
        out += self.arm(far, place(gun, (118, 64)), self.arm_far, 1)
        string = Canvas(58.5)
        nut = place(gun, (156 + (92 - 156) * cocked, 46))
        for tip in self.gun.tips:
            string.line(place(gun, tip), nut, (206, 224, 236), 4)
        if cocked > .9:
            tail, tip = place(gun, (92, 44)), place(gun, (196, 44))
            string.line(tail, tip, OUTLINE, 9)
            string.line(tail, tip, (110, 170, 214), 4)
            string.line(place(gun, (188, 44)), place(gun, (204, 44)), (236, 236, 230), 6)
        out.append(string.layer())
        return out
