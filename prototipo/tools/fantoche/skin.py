"""Malha flexível: dobra um desenho inteiro sem recortar, para bichos sem juntas à vista.

Cada `Bend` gira, estica ou empurra uma região do desenho em volta de uma junta; a borda da região é macia.
As dobras valem na ordem da lista: primeiro as pontas (pata, cabeça), depois o que as carrega (pescoço, corpo).
"""
import math
import cv2
import numpy as np

STEP = 9  # lado de cada quadrado da malha, em pontos do desenho


class Bend:
    def __init__(self, name, region, pivot, soft=14):
        self.name, self.region, self.pivot, self.soft = name, region, np.array(pivot, float), soft


def stretch(image, rest, to_be, cells, view, size):
    """Leva cada quadrado da malha de `rest`, em pontos do desenho, para `to_be`, visto por `view`."""
    width, height = size
    at = to_be @ view[:, :2].T + view[:, 2]
    mx, my = np.full((height, width), -1e4, np.float32), np.full((height, width), -1e4, np.float32)
    for j, i in cells:
        for tri in (((j, i), (j, i + 1), (j + 1, i)), ((j + 1, i + 1), (j + 1, i), (j, i + 1))):
            to = np.array([at[t] for t in tri], np.float32)
            x0, y0 = np.floor(to.min(0)).astype(int) - 1
            x1, y1 = np.ceil(to.max(0)).astype(int) + 2
            x0, y0, x1, y1 = max(0, x0), max(0, y0), min(width, x1), min(height, y1)
            if x1 <= x0 or y1 <= y0:
                continue
            back = cv2.getAffineTransform(to, np.array([rest[t] for t in tri], np.float32))
            mask = np.zeros((y1 - y0, x1 - x0), np.uint8)
            cv2.fillConvexPoly(mask, np.round((to - [x0, y0]) * 16).astype(np.int32), 1, shift=4)
            ys, xs = np.nonzero(mask)
            X, Y = xs + x0, ys + y0
            mx[Y, X] = back[0, 0] * X + back[0, 1] * Y + back[0, 2]
            my[Y, X] = back[1, 0] * X + back[1, 1] * Y + back[1, 2]
    return cv2.remap(image, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)


class Skin:
    """`folds`: do mais solto ao que carrega os outros. Região nula: o desenho todo."""

    def __init__(self, image, folds, hide=()):
        pic = image.astype(np.float32)
        for area in hide:
            mask = np.zeros(pic.shape[:2], np.uint8)
            cv2.fillPoly(mask, [np.array(area, np.int32)], 255)
            pic[mask > 0] = 0
        pic[..., :3] *= pic[..., 3:] / 255
        self.image = pic
        h, w = pic.shape[:2]
        xs, ys = np.arange(0, w + STEP, STEP), np.arange(0, h + STEP, STEP)
        gx, gy = np.meshgrid(xs, ys)
        self.rest = np.stack([gx, gy], -1).astype(np.float64)
        solid = cv2.dilate((pic[..., 3] > 8).astype(np.uint8), np.ones((3, 3), np.uint8))
        self.cells = [(j, i) for j in range(len(ys) - 1) for i in range(len(xs) - 1) if solid[ys[j]:ys[j] + STEP + 1, xs[i]:xs[i] + STEP + 1].any()]
        self.folds = []
        for fold in folds:
            weight = np.ones(gx.shape)
            if fold.region is not None:
                pad = 60
                mask = np.zeros((h + pad * 2, w + pad * 2), np.float32)
                cv2.fillPoly(mask, [np.array(fold.region, np.int32) + pad], 1.0)
                mask = cv2.GaussianBlur(mask, (0, 0), fold.soft)
                weight = mask[np.minimum(gy + pad, h + pad * 2 - 1), np.minimum(gx + pad, w + pad * 2 - 1)]
                weight = np.clip((weight - .5) * 1.6 + .5, 0, 1)
            self.folds.append((fold, weight[..., None]))

    def bent(self, pose):
        """Onde cada ponto da malha vai parar. `pose`: nome -> (graus, dx, dy, sx, sy)."""
        at = self.rest.copy()
        for fold, weight in self.folds:
            turn, dx, dy, sx, sy = (*pose.get(fold.name, ()), 0, 0, 0, 1, 1)[:5] if fold.name not in pose else (tuple(pose[fold.name]) + (0, 0, 0, 1, 1)[len(pose[fold.name]):])
            c, s = math.cos(math.radians(turn)), math.sin(math.radians(turn))
            local = (at - fold.pivot) * [sx, sy]
            moved = np.stack([local[..., 0] * c - local[..., 1] * s, local[..., 0] * s + local[..., 1] * c], -1) + fold.pivot + [dx, dy]
            at += (moved - at) * weight
        return at

    def draw(self, pose, view, size):
        """`view`: matriz 2x3 do desenho para o quadro de saída, de tamanho `size` (largura, altura)."""
        return stretch(self.image, self.rest, self.bent(pose), self.cells, view, size)


class Beast:
    """Um bicho com um ou mais desenhos. `frame(move, t)` devolve as peças: (malha, pose, deslocamento) e o giro do corpo caído."""

    def picture(self, move, t, width, height, foot, zoom, ss=2):
        pieces, tilt = self.frame(move, t)
        k = zoom * ss
        out = np.zeros((height * ss, width * ss, 4), np.float32)
        for skin, pose, (dx, dy) in pieces:
            view = np.array([[k, 0, (dx - self.middle) * k + width * ss / 2], [0, k, (dy - self.ground) * k + (height - foot) * ss], [0, 0, 1]])
            if tilt:
                c, s = math.cos(math.radians(tilt)), math.sin(math.radians(tilt))
                px, py = width * ss / 2, (height - foot) * ss - self.thick * k
                view = np.array([[c, -s, px - c * px + s * py], [s, c, py - s * px - c * py], [0, 0, 1]]) @ view
            pic = skin.draw(pose, view[:2], (width * ss, height * ss))
            out = pic + out * (1 - pic[..., 3:] / 255)
        small = cv2.resize(out, (width, height), interpolation=cv2.INTER_AREA)
        a = small[..., 3:] / 255
        return np.dstack([np.where(a > .01, small[..., :3] / np.maximum(a, .01), 0), small[..., 3]]).clip(0, 255).astype(np.uint8)
