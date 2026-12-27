"""Rato, besouro, verme e dragão: desenhos inteiros dobrados por skin.py. Todos olham para a direita aqui e são espelhados no fim."""
import math
import cv2
import numpy as np
from puppet import ease, keys, load
from skin import Beast, Bend, Skin

TAU = 2 * math.pi


def gait(t, late, swing, lift):
    """Pata que apoia indo para trás e volta pelo ar: (graus, dx, dy)."""
    c = TAU * (t + late)
    return (swing * math.cos(c), 0, -lift * max(0, math.sin(c)))


def bump(t, start, end):
    """Sobe e desce uma vez entre `start` e `end`."""
    return math.sin(math.pi * min(1, max(0, (t - start) / (end - start))))


class Rat(Beast):
    ground, middle, thick, body = 262, 165, 76, 262

    def __init__(self, crops):
        sitting = lambda n: Skin(load(f"{crops}/ratn{n}.png"), [
            Bend("tail", [(-5, 85), (62, 85), (62, 196), (78, 205), (78, 248), (-5, 248)], (84, 228), 16),
            Bend("paw", [(168, 152), (202, 152), (202, 192), (168, 192)], (172, 150), 7),
            Bend("head", [(115, -10), (295, -10), (295, 132), (205, 128), (140, 88), (115, 75)], (172, 108), 18),
            Bend("body", None, (165, 262))])
        self.calm, self.angry, self.hurt = sitting(0), sitting(1), sitting(3)
        self.leap = Skin(load(f"{crops}/ratn2.png"), [
            Bend("tail", [(-8, 115), (100, 115), (104, 152), (-8, 198)], (104, 134), 14),
            Bend("back", [(60, 172), (104, 172), (104, 236), (60, 236)], (102, 172), 8),
            Bend("far", [(158, 194), (208, 194), (208, 236), (158, 236)], (200, 192), 8),
            Bend("hand", [(278, 142), (328, 146), (332, 190), (278, 190)], (270, 145), 9),
            Bend("reach", [(326, 126), (376, 126), (376, 172), (326, 172)], (318, 138), 9),
            Bend("head", [(205, -8), (380, -8), (380, 134), (292, 134), (238, 112), (205, 72)], (238, 108), 18),
            Bend("body", None, (200, 130))])

    def frame(self, move, t):
        s = lambda late=0: math.sin(TAU * t - late)
        tail = (7 * s(.6),)
        if move == "idle":
            sniff = 2.5 * math.sin(3 * TAU * t) * bump(t, .1, .55)
            return [(self.calm, dict(tail=tail, paw=(6 * s(1),), head=(1.5 * s(.8) + sniff,), body=(0, 0, 0, 1 - .012 * s(), 1 + .018 * s())), (0, 0))], 0
        if move == "run":  # galope: encolhe e estica
            c = TAU * t
            reach = math.sin(c)
            pose = dict(tail=(10 * math.sin(c - 1),), back=(-34 * reach, 0, 0), far=(-30 * math.sin(c - .5), 0, 0), hand=(24 * reach, 0, 0), reach=(26 * math.sin(c - .4), 0, 0), head=(-5 * math.sin(c + .6),), body=(6 * math.cos(c), 0, 0, 1 + .07 * reach, 1 - .06 * reach))
            return [(self.leap, pose, (-38, 34 - 15 * max(0, reach)))], 0
        if move == "blow":
            if t < .36 or t > .74:
                x, squat, head = keys([(0, 0, 0, 0), (.2, -14, .1, 4), (.36, -20, .2, 12), (.74, 34, .16, -6), (.86, 14, -.04, 3), (1, 0, 0, 0)], t)
                return [(self.angry if t < .74 else self.calm, dict(tail=(14 * squat * 5,), head=(head,), body=(0, 0, 0, 1 + squat * .5, 1 - squat)), (x, 0))], 0
            x, y, turn, bite = keys([(.36, -20, 26, -14, -10), (.5, 66, 2, 4, 12), (.6, 72, 14, 10, 6), (.74, 40, 32, 0, 0)], t)
            return [(self.leap, dict(tail=(-turn,), head=(bite,), hand=(-bite,), reach=(-bite,), back=(24,), far=(20,), body=(turn, 0, 0, 1.06, .96)), (x - 38, y))], 0
        if move == "cast":
            k = ease(t / .4)
            q = math.sin((t - .4) / .6 * TAU * 2) if t > .4 else 0
            return [(self.angry, dict(tail=(12 * k + 4 * q,), head=(-9 * k + 1.5 * q,), paw=(-20 * k,), body=(0, 0, 0, 1 - .03 * k, 1 + .05 * k)), (0, 0))], 0
        if move == "hurt":
            k = math.sin(math.pi * t ** .6)
            return [(self.hurt, dict(tail=(-18 * k,), head=(-14 * k,), body=(-7 * k, 0, 0, 1 + .05 * k, 1 - .08 * k)), (-22 * k, 0))], 0
        k = min(1, t / .8) ** 2
        return [(self.hurt, dict(tail=(96 * k,), head=(-16 * k,), paw=(-30 * k,), body=(0, 0, 0)), (0, -14 * bump(t, 0, .7)))], -88 * k


class Bug(Beast):
    ground, middle, thick, body = 236, 138, 92, 245
    LEGS = {"hind": ([(34, 172), (76, 166), (72, 240), (34, 240)], (76, 166)), "mid": ([(80, 170), (113, 166), (110, 244), (78, 244)], (111, 166)),
            "farmid": ([(122, 184), (162, 184), (164, 230), (130, 230)], (132, 180)), "front": ([(162, 142), (190, 142), (256, 248), (194, 248), (170, 192)], (172, 144)),
            "farfront": ([(200, 146), (226, 140), (274, 180), (274, 200), (230, 200)], (204, 150))}

    def __init__(self, crops):
        legs = [Bend(name, region, pivot, 8) for name, (region, pivot) in self.LEGS.items()]
        build = lambda n: Skin(load(f"{crops}/bugn{n}.png"), [
            Bend("high", [(165, -8), (246, -8), (246, 34), (204, 46), (190, 78), (165, 74)], (180, 78), 8),
            Bend("low", [(246, -8), (290, -8), (290, 62), (262, 106), (236, 98)], (244, 98), 8), *legs,
            Bend("head", [(192, 40), (290, -10), (290, 148), (204, 148), (194, 105)], (192, 108), 12),
            Bend("tail", [(-8, 140), (32, 140), (32, 186), (-8, 186)], (36, 162), 8),
            Bend("body", None, (140, 190))])
        self.whole = build(0)

    def frame(self, move, t):
        s = lambda late=0: math.sin(TAU * t - late)
        still = {}
        if move == "idle":
            return [(self.whole, dict(high=(3 * s(.6),), low=(-3 * s(.6),), head=(1.6 * s(.4),), tail=(5 * s(1.2),), body=(0, 0, 1.5 * s(), 1, 1 + .015 * s())), (0, 0))], 0
        if move == "run":  # três patas de cada vez
            walk = {name: gait(2 * t, late, 13, 13) for name, late in (("hind", 0), ("farmid", .05), ("front", .5), ("mid", .5), ("farfront", 0))}
            c = 2 * TAU * t
            return [(self.whole, dict(walk, high=(3 * math.sin(c),), low=(-3 * math.sin(c),), head=(2 * math.sin(c - .8),), tail=(6 * math.sin(c),), body=(1.6 * math.sin(c - .5), 0, -4 * abs(math.sin(c)))), (0, 0))], 0
        if move == "blow":
            x, y, turn, head, jaw = keys([(0, 0, 0, 0, 0, 0), (.2, -16, 2, -5, -7, -9), (.36, -24, 0, -11, -14, -17), (.5, 50, -4, 9, 12, 15), (.6, 54, 0, 10, 13, 17), (.78, 26, 0, 2, 3, 4), (1, 0, 0, 0, 0, 0)], t)
            legs = dict(front=(-turn * 1.6,), farfront=(-turn * 1.8,), hind=(-turn,), mid=(-turn,), farmid=(-turn,))
            return [(self.whole, dict(legs, high=(jaw,), low=(-jaw,), head=(head,), body=(turn, 0, 0)), (x, y))], 0
        if move == "cast":
            k = ease(t / .4)
            q = math.sin((t - .4) / .6 * TAU) if t > .4 else 0
            return [(self.whole, dict(high=(-13 * k + 3 * q,), low=(12 * k - 3 * q,), head=(-8 * k + q,), front=(-24 * k + 5 * q,), farfront=(-26 * k - 5 * q,), hind=(11 * k,), mid=(11 * k,), farmid=(11 * k,), body=(-11 * k, 0, 0)), (0, 0))], 0
        if move == "hurt":
            k = math.sin(math.pi * t ** .6)
            return [(self.whole, dict(high=(-12 * k,), low=(14 * k,), head=(-10 * k,), front=(-14 * k,), farfront=(-18 * k,), body=(-8 * k, 0, 0, 1, 1 - .05 * k)), (-22 * k, 0))], 0
        k = min(1, t / .75) ** 1.6
        kick = 10 * math.sin(t * 20) * (t > .5) * (1 - t) * 2
        curl = {name: ((-1 if "front" in name else 1) * 22 * k + kick,) for name in self.LEGS}
        return [(self.whole, dict(curl, high=(-34 * k,), low=(-60 * k,), head=(-12 * k,), **still), (0, -46 * bump(t, 0, .7)))], -168 * k


class Worm(Beast):
    ground, middle, thick, body = 241, 122, 60, 242

    def __init__(self, crops):
        coiled = lambda n, dx, hide=(): Skin(load(f"{crops}/rotwormn{n}.png"), [
            Bend("face", [(150 + dx, 18), (262 + dx, -10), (262 + dx, 130), (165 + dx, 126)], (150 + dx, 92), 14),
            Bend("neck", [(50 + dx, -10), (262 + dx, -10), (262 + dx, 112), (205 + dx, 122), (55 + dx, 96)], (135 + dx, 135), 22),
            Bend("body", None, (110 + dx, 241))], hide)
        self.calm, self.roar, self.hurt = coiled(0, 0), coiled(1, 32, [[(-1, 212), (26, 214), (44, 230), (58, 246), (-1, 246)]]), coiled(3, 0)
        self.lunge = Skin(load(f"{crops}/rotwormn2.png"), [
            Bend("face", [(262, -10), (384, -10), (384, 130), (290, 126)], (270, 70), 16),
            Bend("neck", [(130, -10), (384, -10), (384, 130), (240, 170), (130, 140)], (160, 190), 30),
            Bend("body", None, (90, 244))])

    def frame(self, move, t):
        s = lambda late=0: math.sin(TAU * t - late)
        if move == "idle":
            return [(self.calm, dict(face=(2.5 * s(1.3),), neck=(2.2 * s(.6), 0, 1.5 * s()), body=(0, 0, 0, 1 - .015 * s(), 1 + .02 * s())), (0, 0))], 0
        if move == "run":  # encolhe, estica e puxa o resto do corpo
            k = s()
            return [(self.calm, dict(face=(-5 * s(.7),), neck=(8 * s(-.5), 7 * k, 0), body=(0, 0, 0, 1 + .1 * k, 1 - .09 * k)), (6 * s(-.4), -3 * max(0, -k)))], 0
        if move == "blow":
            if .42 < t < .72:
                x, turn, long = keys([(.42, -30, -10, .86), (.5, 10, 6, 1.06), (.58, 12, 8, 1.04), (.72, -14, -3, .84)], t)
                return [(self.lunge, dict(face=(turn * .8,), neck=(turn,), body=(0, 0, 0, long, 2 - long)), (x, 0))], 0
            x, neck, tall = keys([(0, 0, 0, 1), (.2, -10, -8, 1.02), (.42, -20, -20, 1.07), (.72, 26, 10, .9), (.86, 8, 2, 1.02), (1, 0, 0, 1)], t)
            if .08 < t < .42:
                return [(self.roar, dict(face=(neck * .5,), neck=(neck,), body=(0, 0, 0, 2 - tall, tall)), (x - 32, 0))], 0
            return [(self.calm, dict(neck=(neck,), body=(0, 0, 0, 2 - tall, tall)), (x, 0))], 0
        if move == "cast":
            k = ease(t / .4)
            q = math.sin((t - .4) / .6 * TAU) if t > .4 else 0
            return [(self.roar if t > .12 else self.calm, dict(face=(-8 * k + 3 * q,), neck=(-9 * k + 1.5 * q,), body=(0, 0, 0, 1 - .05 * k, 1 + .07 * k + .015 * q)), (-32 if t > .12 else 0, 0))], 0
        if move == "hurt":
            k = math.sin(math.pi * t ** .6)
            return [(self.hurt, dict(neck=(-13 * k,), body=(0, 0, 0, 1 + .06 * k, 1 - .08 * k)), (-18 * k, 0))], 0
        k = min(1, t / .8) ** 2
        return [(self.hurt, dict(face=(8 * k,), neck=(26 * k, 24 * k, 30 * k), body=(0, 0, 0, 1 + .16 * k, 1 - .3 * k)), (-10 * k, 0))], 0


# Asa de trás do dragão erguido: peça separada, para o chifre não puxar a asa.
WING = [(108, -6), (140, -6), (168, 30), (170, 42), (146, 34), (141, 40), (148, 58), (163, 66), (152, 92), (148, 136), (166, 158), (126, 140), (118, 96), (112, 60)]


class Dragon(Beast):
    ground, middle, thick, body = 249, 142, 80, 255
    LEGS = {"hind": ([(82, 208), (140, 208), (142, 262), (82, 262)], (118, 196)), "farhind": ([(142, 206), (172, 206), (176, 254), (142, 254)], (156, 198)),
            "front": ([(168, 186), (212, 190), (220, 262), (178, 262)], (190, 176)), "farfront": ([(210, 206), (234, 204), (272, 238), (272, 260), (224, 256)], (220, 198))}

    def __init__(self, crops):
        legs = [Bend(name, region, pivot, 9) for name, (region, pivot) in self.LEGS.items()]
        head = Bend("head", [(158, -12), (288, -12), (288, 110), (208, 102), (188, 62), (158, 52)], (210, 86), 14)
        neck = Bend("neck", [(158, -12), (288, -12), (288, 112), (250, 128), (188, 128), (165, 100)], (214, 152), 26)
        tail = Bend("tail", [(-10, 105), (66, 105), (66, 150), (84, 172), (84, 228), (-10, 228)], (100, 198), 22)
        self.stand = Skin(load(f"{crops}/dragonn0.png"), [Bend("wing", [(42, 80), (165, 82), (190, 118), (168, 148), (72, 168), (42, 168)], (192, 132), 9), *legs, head, neck, tail, Bend("body", None, (150, 200))])
        self.beaten = Skin(load(f"{crops}/dragonn3.png"), [*legs, head, neck, tail, Bend("body", None, (150, 249))], [[(-1, 20), (40, 20), (40, 60), (30, 100), (-1, 100)]])
        rear = load(f"{crops}/dragonn2.png")
        cv2.fillPoly(rear, [np.array([(206, 91), (238, 91), (238, 108), (206, 101)], np.int32)], (34, 10, 40, 255))  # dentro da boca, no lugar da chama
        away = np.zeros(rear.shape[:2], np.uint8)
        cv2.fillPoly(away, [np.array(WING, np.int32)], 255)
        wing = rear.copy()
        wing[away == 0] = 0
        self.farwing = Skin(wing, [Bend("farwing", None, (158, 120)), Bend("body", None, (118, 276))])
        self.rear = Skin(rear, [
            Bend("wing", [(-8, -4), (96, 14), (122, 66), (108, 138), (146, 176), (74, 184), (-8, 96)], (132, 146), 14),
            Bend("claw", [(212, 200), (274, 180), (274, 240), (214, 230)], (206, 210), 9),
            Bend("head", [(140, 20), (270, 20), (270, 140), (206, 136), (182, 100), (146, 92)], (190, 104), 14),
            Bend("neck", [(140, 20), (270, 20), (270, 142), (222, 150), (164, 140), (146, 100)], (188, 176), 26),
            Bend("tail", [(-10, 145), (62, 145), (62, 185), (84, 206), (84, 262), (-10, 262)], (100, 232), 22),
            Bend("body", None, (118, 276))], [WING, [(237, 90), (256, 88), (268, 60), (320, 50), (320, 160), (280, 145), (250, 122), (237, 109)]])

    def frame(self, move, t):
        s = lambda late=0: math.sin(TAU * t - late)
        if move == "idle":
            return [(self.stand, dict(wing=(4 * s(.5),), tail=(5 * s(.8),), head=(-1.6 * s(1.2),), neck=(1.8 * s(.4), 0, 1.5 * s()), body=(0, 0, 0, 1, 1 + .012 * s())), (0, 0))], 0
        if move == "run":
            walk = {name: gait(t, late, 15, 13) for name, late in (("hind", 0), ("front", .3), ("farhind", .5), ("farfront", .8))}
            c = TAU * t
            return [(self.stand, dict(walk, wing=(7 * math.sin(2 * c),), tail=(8 * math.sin(c),), head=(3 * math.sin(2 * c),), neck=(3 * math.sin(2 * c + 1),), body=(1.4 * math.sin(2 * c), 0, -4 * abs(math.sin(c)))), (0, 0))], 0
        if move == "blow":
            if .2 < t < .74:
                x, neck, wing, body = keys([(.2, -18, -4, 26, 5), (.36, -26, -20, -8, -5), (.5, 44, 17, 22, 11), (.6, 48, 19, 26, 12), (.74, 18, 6, 12, 5)], t)
                return [(self.farwing, dict(farwing=(neck * .5 - wing * .3,), body=(body,)), (x + 22, -33)), (self.rear, dict(wing=(wing,), claw=(neck,), head=(neck * .4,), neck=(neck,), tail=(-neck * .5,), body=(body,)), (x + 22, -33))], 0
            x, neck, low = keys([(0, 0, 0, 0), (.2, -14, -8, .07), (.74, 22, 10, .07), (.88, 8, 2, 0), (1, 0, 0, 0)], t)
            return [(self.stand, dict(neck=(neck,), wing=(-neck,), body=(0, 0, 8 * low, 1, 1 - low)), (x, 0))], 0
        if move == "cast":
            k = ease(t / .4)
            q = math.sin((t - .4) / .6 * TAU) if t > .4 else 0
            if t < .16:
                return [(self.stand, dict(neck=(-20 * k,), body=(0, 0, 0, 1, 1 - .1 * k)), (0, 0))], 0
            return [(self.farwing, dict(farwing=(-5 * k - 6 * q,), body=(-3 * k + q,)), (22, -33)), (self.rear, dict(wing=(24 - 24 * k + 9 * q,), head=(-6 * k,), neck=(-11 * k + 2 * q,), tail=(6 * q,), claw=(8 * q,), body=(-3 * k + q,)), (22, -33))], 0
        if move == "hurt":
            k = math.sin(math.pi * t ** .6)
            return [(self.beaten, dict(head=(-8 * k,), neck=(-11 * k,), tail=(-9 * k,), body=(-4 * k, 0, 0, 1, 1 - .04 * k)), (-20 * k, 5))], 0
        k = min(1, t / .8) ** 2
        return [(self.beaten, dict(hind=(-30 * k,), farhind=(-26 * k,), front=(-40 * k,), farfront=(-44 * k,), head=(6 * k,), neck=(30 * k, 16 * k, 42 * k), tail=(-16 * k,), body=(0, 0, 0, 1 + .06 * k, 1 - .22 * k)), (0, 5))], 0


BEASTS = {"rat": Rat, "bug": Bug, "rotworm": Worm, "dragon": Dragon}
