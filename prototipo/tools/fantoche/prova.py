"""Criaturas em alguns movimentos, para conferir sem gravar no jogo: python prova.py SAIDA.png NOME..."""
import sys
from concurrent.futures import ProcessPoolExecutor

import cv2
import numpy as np

from publicar import figure, shot

SHOTS = [("idle", 0), ("run", .15), ("blow", .36), ("blow", .5), ("cast", .7), ("fall", 1)]


def row(name):
    who = figure(name, None, None)
    pics = []
    for i, (move, t) in enumerate(SHOTS):
        size, zoom = ((330, 330), .62) if i == 0 else ((250, 250), .42)
        pic = cv2.copyMakeBorder(shot(who, move, t, *size, 36, zoom)[:, ::-1], 330 - size[1], 0, 0, 0, cv2.BORDER_CONSTANT)
        a = pic[..., 3:] / 255
        pics.append((pic[..., :3] * a + np.array([88, 72, 62]) * (1 - a)).astype(np.uint8))
    line = np.hstack(pics)
    cv2.putText(line, name, (6, 18), cv2.FONT_HERSHEY_SIMPLEX, .55, (255, 255, 255), 1, cv2.LINE_AA)
    return line


if __name__ == "__main__":
    with ProcessPoolExecutor(8) as pool:
        cv2.imwrite(sys.argv[1], np.vstack(list(pool.map(row, sys.argv[2:]))))
