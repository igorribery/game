"""Quanto espaço as criaturas pintadas ocupam em todos os movimentos, para escolher a folha: python medir.py NOME=ALTURA...

Mostra, por criatura, a altura do desenho e, em pontos do jogo, quanto ela vai para cada lado do meio e do chão.
"""
import sys
from concurrent.futures import ProcessPoolExecutor

import numpy as np

from publicar import MOVES, figure, shot


def measure(job):
    name, top = job.split("=")
    who = figure(name, None, None)
    see = lambda move, t: shot(who, move, t, 700, 700, 150, .5, 1)[..., 3] > 40
    still = see("idle", 0)
    body = (550 - np.nonzero(still.any(1))[0][0]) / .5
    k = float(top) / body / .5
    left = right = above = below = 0
    for move, count in MOVES:
        for i in range(0, count, 2):
            a = see(move, i / count if move in ("idle", "run") else i / (count - 1))
            xs, ys = np.nonzero(a.any(0))[0], np.nonzero(a.any(1))[0]
            left, right, above, below = max(left, 350 - xs[0]), max(right, xs[-1] - 350), max(above, 550 - ys[0]), max(below, ys[-1] - 550)
    wide = np.nonzero(still.any(0))[0]
    return f"{name} body {round(body)} parado {round((wide[-1] - wide[0]) * k)} esq {round(left * k)} dir {round(right * k)} alto {round(above * k)} baixo {round(below * k)}"


if __name__ == "__main__":
    with ProcessPoolExecutor(9) as pool:
        print("\n".join(pool.map(measure, sys.argv[1:])))
