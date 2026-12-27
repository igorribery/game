"""Corpo de duas pernas com arma na mão: os movimentos servem para todos, cada um com seu jeito de segurar."""
import math
import numpy as np
from puppet import matrix, place, reach, keys

TAU = 2 * math.pi


def dark(part, k):
    """Cópia mais escura, para a perna que fica atrás."""
    import copy
    other = copy.copy(part)
    other.image = part.image.copy()
    other.image[..., :3] *= k
    return other


class Biped:
    """Partes: torso, head, upper, fore, weapon, pad, off (outro braço), thigh, shin, e panos em `cloths`.

    `hold` são os ângulos parado de braço, antebraço e arma; `back`, os do alto do golpe.
    `hips` e `feet` são os pontos da perna de trás e da frente; `ground` é a linha do chão.
    """
    hold = (112, 34, -30)
    back = (205, -100, -160)
    hit = (356, 8, 14)
    after = (398, 46, 62)
    twist = 34  # quanto o ombro da arma vem para a frente no golpe
    stride = 62
    lift = 58
    heavy = 1.0  # peso do corpo ao correr

    def neutral(self):
        a, f, w = self.hold
        return dict(x=0, y=0, torso=0, head=0, arm=a, fore=f, weapon=w, turn=0, off=0, ox=0, oy=0, feet=[list(self.feet[0]), list(self.feet[1])], toe=[0, 0], cloth=0, tilt=0)

    def pose(self, move, t):
        p = self.neutral()
        a, f, w = self.hold
        s = lambda late=0: math.sin(TAU * t - late)
        if move == "idle":
            p.update(y=2 + 2.6 * s(), torso=.9 * s(.5), head=-1.2 * s(1), arm=a + 2 * s(.7), fore=f + 3 * s(1), weapon=w + 3 * s(1.3), oy=2 * s(.8), off=1.5 * s(.8), cloth=2.5 * s(1.5))
        elif move == "run":
            c = TAU * t
            mid = (self.hips[0][0] + self.hips[1][0]) / 2 + 6

            def foot(late):
                u = (t + late) % 1
                if u < .5:  # apoiado, indo para trás
                    return [mid + self.stride * (1 - 4 * u), self.ground], 0
                v = (u - .5) * 2
                return [mid - self.stride + 2 * self.stride * v, self.ground - self.lift * math.sin(math.pi * v)], 42 * math.sin(math.pi * v) * (1 - v)
            back, front = foot(0), foot(.5)
            hop = math.cos(2 * c - .6)
            p.update(x=6, y=(9 - 7 * hop) * self.heavy, torso=9 + 1.5 * math.sin(2 * c), head=-6 + 1.5 * hop, arm=a + 16 * math.cos(c), fore=f - 10 + 18 * math.cos(c - .4), weapon=w - 14 + 9 * math.cos(c - .8), ox=4 * math.cos(c), oy=-3 - 4 * hop, off=-6 * math.cos(c), feet=[back[0], front[0]], toe=[back[1], front[1]], cloth=20 + 7 * math.sin(2 * c))
        elif move == "blow":
            up, hit, end = self.back, self.hit, self.after
            half = [(x + y) / 2 for x, y in zip(self.hold, up)]
            #          t    x    y  torso head giro  braço, antebraço, arma      outro  pé  pano
            v = keys([(0, 0, 2, 0, 0, 0, a, f, w, 0, 0, 0),
                      (.18, -10, 7, -8, 4, -6, *half, -5, 0, -5),
                      (.36, -18, 11, -14, 7, -12, *up, -9, 0, -9),
                      (.44, 6, 8, 2, 1, 10, *[u + (h - u) * .55 for u, h in zip(up, hit)], 0, 24, 3),
                      (.5, 32, 14, 17, -8, self.twist, *hit, 6, 38, 16),
                      (.6, 37, 20, 23, -11, self.twist, *end, 8, 40, 21),
                      (.78, 20, 11, 10, -4, self.twist * .5, a + 345, f, w + 14, 4, 24, 7),
                      (1, 0, 2, 0, 0, 0, a + 360, f, w, 0, 0, 0)], t)
            step = 18 * math.sin(math.pi * (t - .36) / .14) if .36 < t < .5 else 14 * math.sin(math.pi * (t - .76) / .24) if t > .76 else 0
            p.update(x=v[0], y=v[1], torso=v[2], head=v[3], turn=v[4], arm=v[5], fore=v[6], weapon=v[7], ox=v[8], off=v[8], cloth=v[10])
            p["feet"][1] = [self.feet[1][0] + v[9], self.feet[1][1] - step]
        elif move == "cast":
            k = min(1, t / .4)
            k = k * k * (3 - 2 * k)
            q = math.sin((t - .4) / .6 * TAU) if t > .4 else 0
            goal = (200, -80, -84)
            arm, fore, weapon = [x + (y - x) * k for x, y in zip(self.hold, goal)]
            p.update(arm=arm, fore=fore + 2 * q, weapon=weapon + 2 * q, torso=-5 * k, head=4 * k, y=2 + q, oy=q, cloth=3 * q)
        elif move == "hurt":
            k = math.sin(math.pi * t ** .6)
            p.update(x=-16 * k, y=6 * k, torso=-13 * k, head=-9 * k, arm=a + 26 * k, fore=f - 34 * k, weapon=w - 20 * k, ox=8 * k, oy=-10 * k, off=-16 * k, cloth=10 * k)
        elif move == "fall":
            k = min(1, t / .8) ** 2
            rise = 48 * k  # deitado, o corpo fica em cima do chão, não dentro dele
            p["feet"] = [[x + rise, y] for x, y in p["feet"]]
            p.update(tilt=-86 * k, x=rise - 10 * k, y=4 * k, torso=-8 * math.sin(math.pi * min(1, t * 1.5)), head=-10 * k, arm=a + 60 * k, fore=f + 70 * k, weapon=w + 50 * k, ox=14 * k, oy=-8 * k, off=-20 * k, cloth=-14 * k)
        return p

    def layers(self, move, t):
        p = self.pose(move, t)
        root = np.array([p["x"], p["y"]])
        lean = p["torso"]
        torso = matrix(self.torso, self.torso.a + root, self.torso.rest + lean)
        out = [(self.torso, torso), (self.head, matrix(self.head, place(torso, self.neck), self.head.rest + lean + p["head"]))]
        turn = np.array([p["turn"], p["turn"] * .1])
        upper = matrix(self.upper, place(torso, self.shoulder) + turn, p["arm"] + lean * .5)
        fore = matrix(self.fore, place(upper, self.upper.b), p["fore"] + lean * .5)
        out += [(self.upper, upper), (self.fore, fore), (self.weapon, matrix(self.weapon, place(fore, self.fore.b), p["weapon"]))]
        out.append((self.pad, matrix(self.pad, place(torso, self.pad.a) + turn, self.pad.rest + lean + p["turn"] * .3)))
        away = np.array([p["ox"], p["oy"]])
        for part in self.offs:  # o outro braço, com ou sem escudo
            out.append((part, matrix(part, place(torso, part.a) + (away if part.z > 50 else 0), part.rest + lean * .6 + p["off"])))
        for i, (thigh, shin) in enumerate(self.legs):  # o pé manda e o joelho acompanha
            hip = np.array(self.hips[i]) + root + np.array([lean * .25, 0])
            foot = np.array(p["feet"][i])
            ankle = foot - self.sole
            a1, a2, knee = reach(hip, ankle, thigh.length, shin.length, -1)
            out += [(thigh, matrix(thigh, hip, a1)), (shin, matrix(shin, knee, a2 + p["toe"][i] * .5))]
        for part, k in self.cloths:  # panos atrasam em relação ao corpo
            out.append((part, matrix(part, part.a + root, part.rest + p["cloth"] * k)))
        return out, p["tilt"]
