"""Anima um desenho pronto: recorta as partes do corpo, prende num esqueleto e gera os quadros.

Ângulos em graus na tela: 0 aponta para a direita, 90 para baixo, -90 para cima.
O herói e o monstro são montados virados para a direita; o monstro é espelhado no fim.
"""
import math
import cv2
import numpy as np


def load(path):
    return cv2.imread(path, cv2.IMREAD_UNCHANGED)


def polygon(shape, pts):
    mask = np.zeros(shape[:2], np.uint8)
    cv2.fillPoly(mask, [np.array(pts, np.int32)], 255)
    return mask


class Part:
    """Pedaço do desenho com o osso `a` -> `b` (a é a junta). `z` maior fica na frente."""

    def __init__(self, image, pts, a, b, z, parent=None, hide=(), fill=(), scale=1.0, grow=None):
        mask = polygon(image.shape, pts)
        for h in hide:
            mask[polygon(image.shape, h) > 0] = 0
        out = image.copy()
        for source, area, (dx, dy) in fill:  # o que outra parte tapava vem de outro ponto do desenho
            hole = (polygon(image.shape, area) > 0) & (mask > 0)
            ys, xs = np.where(hole)
            out[ys, xs] = source[ys + dy, xs + dx]
        out[..., 3] = np.minimum(out[..., 3], mask)
        self.image = out.astype(np.float32)
        self.image[..., :3] *= self.image[..., 3:] / 255  # cor já multiplicada, para a borda não vazar
        self.a, self.b, self.z, self.parent, self.scale = np.array(a, float), np.array(b, float), z, parent, scale
        self.rest = math.degrees(math.atan2(b[1] - a[1], b[0] - a[0]))
        self.length = math.hypot(b[0] - a[0], b[1] - a[1]) * scale


def matrix(part, at, angle, sx=1.0, shear=0.0):
    """Leva o desenho da parte para a cena: junta em `at`, osso em `angle`."""
    t = math.radians(angle - part.rest)
    c, s = math.cos(t), math.sin(t)
    m = np.array([[c, -s], [s, c]]) @ np.array([[sx, shear], [0, 1]]) * part.scale
    off = np.array(at) - m @ part.a
    return np.hstack([m, off[:, None]])


def place(m, p):
    return m[:, :2] @ np.array(p, float) + m[:, 2]


def reach(hip, foot, l1, l2, bend):
    """Joelho para o pé chegar em `foot`. Devolve os dois ângulos."""
    d = np.array(foot, float) - hip
    dist = min(max(np.hypot(*d), abs(l1 - l2) + 1e-3), (l1 + l2) * .9995)
    base = math.atan2(d[1], d[0])
    k = math.acos((l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist))
    first = base + bend * k
    knee = np.array(hip) + l1 * np.array([math.cos(first), math.sin(first)])
    end = np.array(hip) + dist * np.array([math.cos(base), math.sin(base)])
    return math.degrees(first), math.degrees(math.atan2(end[1] - knee[1], end[0] - knee[0])), knee


def inked(part):
    """O retângulo pintado da parte, com 1 ponto de folga, e a imagem recortada nele."""
    if getattr(part, "crop", (None,))[0] is not part.image:
        x, y, w, h = cv2.boundingRect((part.image[..., 3] > 0).astype(np.uint8))
        x0, y0 = max(0, x - 1), max(0, y - 1)
        cut = part.image[y0:y + h + 1, x0:x + w + 1]
        part.crop = (part.image, (x0, y0, cut.shape[1], cut.shape[0]), np.ascontiguousarray(cut))
    return part.crop[1:]


def draw(layers, width, height, origin, zoom, tilt=(0, None), ss=3):
    """layers: (parte, matriz). `origin` é o ponto do desenho que cai no canto de cima do quadro."""
    k = zoom * ss
    out = np.zeros((height * ss, width * ss, 4), np.float32)
    view = np.array([[k, 0, -origin[0] * k], [0, k, -origin[1] * k], [0, 0, 1]])
    if tilt[0]:
        t = math.radians(tilt[0])
        c, s = math.cos(t), math.sin(t)
        px, py = tilt[1]
        view = view @ np.array([[c, -s, px - c * px + s * py], [s, c, py - s * px - c * py], [0, 0, 1]])
    for part, m in sorted(layers, key=lambda x: x[0].z):
        full = view @ np.vstack([m, [0, 0, 1]])
        (x0, y0, w, h), image = inked(part)
        ends = full[:2] @ np.array([[x0, x0 + w, x0, x0 + w], [y0, y0, y0 + h, y0 + h], [1, 1, 1, 1]], float)
        low = np.maximum(0, np.floor(ends.min(1)).astype(int) - 2)
        high = np.minimum((out.shape[1], out.shape[0]), np.ceil(ends.max(1)).astype(int) + 2)
        if (high <= low).any():
            continue
        # só o pedaço pintado, no pedaço da folha onde ele cai
        local = np.hstack([full[:2, :2], (full[:2, 2] + full[:2, :2] @ (x0, y0) - low)[:, None]])
        pic = cv2.warpAffine(image, local, tuple(int(v) for v in high - low), flags=cv2.INTER_LINEAR)
        spot = out[low[1]:high[1], low[0]:high[0]]
        spot[:] = pic + spot * (1 - pic[..., 3:] / 255)
    small = cv2.resize(out, (width, height), interpolation=cv2.INTER_AREA)
    a = small[..., 3:] / 255
    rgb = np.where(a > .01, small[..., :3] / np.maximum(a, .01), 0)
    return np.dstack([rgb, small[..., 3]]).clip(0, 255).astype(np.uint8)


def ease(t):
    t = min(1, max(0, t))
    return t * t * (3 - 2 * t)


def keys(track, t):
    """track: [(tempo, valores…)]. Curva que passa por todos os pontos, sem quinas."""
    n = len(track)
    i = max(0, min(n - 2, next((j - 1 for j in range(n) if track[j][0] > t), n - 2)))
    t0, t1 = track[i][0], track[i + 1][0]
    u = min(1, max(0, (t - t0) / (t1 - t0)))
    p1, p2 = np.array(track[i][1:], float), np.array(track[i + 1][1:], float)

    def slope(j):
        if j == 0 or j == n - 1:
            return np.zeros_like(p1)
        a, b = np.array(track[j - 1][1:], float), np.array(track[j + 1][1:], float)
        c = np.array(track[j][1:], float)
        # parada onde o movimento inverte, para não passar do ponto
        m = (b - a) / (track[j + 1][0] - track[j - 1][0])
        return np.where((c - a) * (b - c) <= 0, 0, m)
    h = t1 - t0
    m1, m2 = slope(i) * h, slope(i + 1) * h
    return (2 * u ** 3 - 3 * u ** 2 + 1) * p1 + (u ** 3 - 2 * u ** 2 + u) * m1 + (-2 * u ** 3 + 3 * u ** 2) * p2 + (u ** 3 - u ** 2) * m2
