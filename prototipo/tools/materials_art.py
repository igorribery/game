"""Desenha public/assets/novo/materiais.png: 24x24 pontos por material, ampliados 3 vezes.
Uma linha por família (metal, madeira, couro, tecido, osso, gema) e uma coluna por faixa de nível.
A última linha tem muco, pó de chifre e escama. A ordem é a de MATERIAL_IDS, em shared/materials.ts.
uso: python prototipo/tools/materials_art.py
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parents[2] / "public/assets/novo/materiais.png"
INK = (24, 17, 28, 255)
SIZE, ZOOM, RANKS = 24, 3, 9

# Sombra, base, luz e brilho de cada faixa.
RAMPS = {
    "metal": "6b3a22 a8623a d08a56 f0bc88|4e4a4c 7d7674 a8a09a d8d0c4|56657a 8c9db4 bccadb f2f8ff|37503c 5c7f58 8bb07a c8e2a4|36458c 5a78d0 8cb4f8 e0f4ff|7c1f1a c2402c f07a44 ffd08a|2a1a48 54348c 8a5cd0 dcb0ff|3c4650 687884 98a8b0 dce8ea|6a3c14 b06c24 e0a040 ffe49a",
    "wood": "4a3a2c 75604a 9c8468 c4ae8c|5a3a1e 8c5e32 b88450 e0b47c|34402a 58683c 82945a b4c484|56606c 8a98a4 b8c8d2 eefaff|1c1824 383040 5a4e66 8c7c9c|4a1a10 8a3418 d8641c ffc04c|8a7440 c8b06a ecdc9c fffbe0|1c1416 3c2c2e 5c4644 ff8a2c|3a5a7c 6c94b8 a8d0e8 f0fcff",
    "leather": "4e443e 7a6c62 a09084 c8baae|6a3e20 a0653a c88c58 e8ba88|3c4a2a 647a42 8ea662 bccf90|4a3018 7a4e24 a4763a d0a868|5a2418 8e4028 b86444 e09a74|701812 b03020 e0583a ffa070|2c1230 5a2450 8c3c74 cc78ac|0e3c30 1e6e52 40a878 a8f0a0|10202c 1e4452 347a84 f0a8c4",
    "cloth": "5a5248 8a8070 b0a694 d4ccbc|8a7a58 bcaa80 dccda6 f6eed4|6c6c74 a2a2ac d0d0d8 ffffff|4a1640 7c2a68 ae4c94 dc8cc4|1c4a6a 2f7ca4 5cb0d4 b4e6f8|94701c d0a434 f2d060 fff4b4|3a4a9c 6c8ce0 a4ccff f0fcff|2c3048 586090 98a4d0 f0f4ff|b04c30 f08c3c ffc85c fff6c4",
    "bone": "847658 b4a582 d4c8a6 f0e8d0|948a74 c8bea4 e8e0ca ffffff|8a7c4c c0b070 e2d69c fcf6d0|7a5c34 b48e58 dcbc84 f8e4b8|4a3424 7c5c40 ac8a64 dcc09c|2c2628 544a4c 847678 c0b0b0|501010 8c2020 c84434 ff9470|5c6038 a8ac70 e0e0b0 8cf45c|5c5048 988878 d0c0a8 fff4dc",
    "gem": "7c8490 b0bac6 dce6ee ffffff|9c5008 dc8418 ffb840 ffecac|4c2080 8440c8 b87cf4 ecd0ff|a07c08 e0bc20 ffe45c fffad0|143c9c 2c6ce4 6cacff d8f0ff|7c0c24 cc1c3c ff5c6c ffc4c4|58a8c4 a4e4f4 dcfaff ffffff|8c7ca0 d4c4e4 f4ecfc ffffff|1c5c9c 4ca0e0 9cdcff ffffff",
}


def metal(d, r, rank):
    """Pedra de minério nas duas primeiras faixas, barras empilhadas nas outras."""
    s, b, l, h = r
    if rank == 7:  # barra ainda presa na terra
        d.polygon([(4, 9), (8, 4), (19, 4), (21, 9), (21, 14), (4, 14)], b); d.polygon([(8, 4), (19, 4), (21, 9), (4, 9)], l); d.line([(9, 5), (16, 5)], h); d.line([(12, 5), (10, 9), (13, 13)], s)
        d.polygon([(1, 21), (2, 15), (6, 12), (9, 15), (13, 12), (17, 15), (21, 13), (22, 21)], "#6a4628"); d.polygon([(3, 20), (4, 16), (7, 14), (9, 17), (13, 15), (16, 18), (13, 20)], "#94683c")
        d.point([(18, 17), (15, 20), (6, 18), (19, 19)], "#c89a60"); d.point([(11, 18), (20, 16)], h)
        return
    if rank == 8:  # chapa sextavada com rebites
        d.polygon([(6, 2), (17, 2), (22, 11), (17, 20), (6, 20), (1, 11)], s); d.polygon([(7, 3), (16, 3), (21, 11), (16, 18), (7, 18), (2, 11)], b); d.polygon([(7, 3), (16, 3), (18, 7), (5, 7)], l); d.line([(8, 4), (14, 4)], h)
        d.polygon([(9, 8), (14, 8), (17, 11), (14, 15), (9, 15), (6, 11)], s); d.polygon([(10, 9), (13, 9), (15, 11), (13, 14), (10, 14), (8, 11)], "#ff9c30"); d.rectangle((10, 10, 12, 11), "#ffe890")
        d.point([(7, 5), (16, 5), (4, 11), (19, 11), (7, 17), (16, 17)], h)
        return
    if rank < 2:
        d.polygon([(3, 14), (7, 7), (13, 4), (19, 8), (21, 15), (17, 20), (7, 20)], s)
        d.polygon([(7, 8), (13, 5), (15, 10), (9, 13)], l); d.polygon([(15, 10), (19, 9), (20, 15), (16, 15)], b); d.polygon([(4, 14), (8, 13), (10, 19), (7, 19)], b)
        d.line([(8, 9), (12, 6)], h); d.point([(17, 12), (12, 16), (14, 18)], h)
        return
    def ingot(x, y):
        d.polygon([(x, y + 4), (x + 3, y), (x + 11, y), (x + 13, y + 4), (x + 13, y + 7), (x, y + 7)], b)
        d.polygon([(x + 3, y), (x + 11, y), (x + 13, y + 4), (x, y + 4)], l); d.line([(x, y + 7), (x + 13, y + 7)], s); d.line([(x + 4, y + 1), (x + 9, y + 1)], h)
    ingot(5, 4)
    ingot(1, 13) if rank < 4 else ingot(5, 13)
    if rank >= 4:
        d.rectangle((10, 16, 13, 18), h); d.rectangle((10, 7, 13, 9), h)
    if rank == 6:
        d.point([(3, 5), (20, 11), (2, 12), (21, 3)], h)


def wood(d, r, rank):
    s, b, l, h = r
    if rank == 7:  # tora queimada, com brasa nas rachaduras
        d.polygon([(2, 12), (6, 6), (19, 4), (22, 9), (20, 15), (7, 20)], b); d.polygon([(6, 6), (19, 4), (21, 7), (8, 10)], l); d.ellipse((1, 9, 9, 20), s); d.ellipse((3, 11, 7, 18), h); d.ellipse((4, 13, 6, 16), "#ffe07a")
        d.line([(9, 11), (13, 9), (14, 13), (19, 10)], h); d.line([(10, 17), (13, 14)], h); d.line([(17, 6), (16, 9)], h); d.polygon([(14, 5), (15, 0), (18, 4)], "#ffc84a"); d.polygon([(9, 7), (10, 2), (12, 6)], h)
        return
    if rank == 8:  # tronco de pé com pingentes
        d.rectangle((6, 6, 17, 17), b); d.rectangle((8, 7, 10, 17), l); d.line([(13, 8), (13, 17)], s); d.line([(16, 8), (16, 16)], s); d.ellipse((5, 2, 18, 9), l); d.ellipse((7, 3, 16, 8), b); d.ellipse((9, 4, 14, 7), h)
        for x, y in ((5, 21), (8, 19), (11, 22), (14, 20), (17, 22)):
            d.polygon([(x, 15), (x + 2, 15), (x + 1, y)], h)
        d.line([(5, 15), (19, 15)], h, 2); d.point([(3, 6), (21, 10), (2, 13), (20, 4)], h)
        return
    if rank == 0:
        d.line([(4, 20), (9, 14), (12, 8), (18, 3)], b, 4); d.line([(9, 14), (4, 9)], b, 2); d.line([(11, 11), (19, 13)], b, 2); d.line([(13, 14), (15, 20)], s, 2); d.line([(5, 18), (12, 8), (17, 3)], l)
        return
    for x, y in ((2, 13), (6, 5)):
        d.polygon([(x, y + 3), (x + 11, y - 1), (x + 15, y + 3), (x + 14, y + 6), (x + 3, y + 10)], b)
        d.line([(x + 2, y + 3), (x + 11, y)], l, 2); d.line([(x + 6, y + 8), (x + 14, y + 5)], s)
        d.ellipse((x - 1, y + 2, x + 5, y + 9), l); d.ellipse((x + 1, y + 4, x + 3, y + 7), s)
    if rank == 5:
        d.point([(11, 7), (14, 6), (9, 16), (13, 14), (17, 7), (7, 2), (19, 14)], h); d.line([(10, 15), (13, 16)], h)
    if rank in (3, 6):
        d.polygon([(15, 3), (20, 0), (21, 5), (17, 6)], h); d.line([(16, 5), (20, 1)], l)


def leather(d, r, rank):
    s, b, l, h = r
    if rank == 7:  # pele com três pescoços
        d.polygon([(2, 2), (6, 1), (8, 7), (10, 6), (9, 0), (14, 0), (13, 6), (15, 7), (17, 1), (21, 2), (20, 10), (17, 13), (18, 19), (12, 22), (5, 19), (6, 13), (3, 10)], b)
        for y in range(3, 21, 3):
            for x in range(4 + (y // 3 % 2) * 2, 20, 4):
                if Image.Image.getpixel(d._image, (x, y))[3]:
                    d.line([(x - 1, y), (x, y + 1), (x + 1, y)], s); d.point((x, y - 1), l)
        d.line([(4, 3), (5, 8)], h); d.line([(11, 2), (11, 8)], h); d.line([(19, 3), (18, 8)], h)
        return
    if rank == 8:  # couro molhado, com ventosas
        d.polygon([(4, 3), (12, 1), (20, 4), (18, 11), (21, 18), (17, 22), (15, 17), (12, 22), (9, 17), (6, 22), (2, 18), (5, 11)], b); d.polygon([(6, 4), (12, 3), (17, 5), (12, 8), (7, 8)], l)
        for x, y in ((7, 11), (12, 11), (16, 12), (9, 15), (14, 16), (5, 18), (18, 18)):
            d.ellipse((x - 1, y - 1, x + 1, y + 1), h); d.point((x, y), s)
        d.line([(7, 4), (12, 3)], "#c8f4f0")
        return
    if rank == 1:
        d.rectangle((3, 6, 20, 18), b); d.ellipse((1, 5, 8, 19), l); d.ellipse((3, 8, 6, 16), s); d.line([(9, 8), (19, 8)], h); d.rectangle((13, 6, 14, 18), s); d.rectangle((13, 11, 14, 12), h)
        return
    d.polygon([(4, 2), (8, 5), (15, 5), (19, 2), (22, 7), (18, 10), (18, 15), (22, 19), (17, 22), (13, 18), (10, 18), (6, 22), (1, 19), (5, 15), (5, 10), (1, 7)], s)
    d.polygon([(6, 6), (17, 6), (16, 10), (16, 15), (13, 16), (9, 16), (7, 14), (7, 10)], b); d.line([(9, 7), (14, 7)], h); d.line([(8, 9), (8, 13)], l)
    if rank >= 5:  # escamas
        for y in (9, 12, 15):
            for x in range(9 + (y % 2), 16, 3):
                d.point([(x, y), (x + 1, y + 1)], h); d.point((x + 1, y), l)
    elif rank >= 2:
        d.point([(11, 10), (14, 12), (10, 14), (13, 9)], s)
    if rank in (4, 6):
        d.line([(11, 6), (11, 15)], l, 2)


def cloth(d, r, rank):
    s, b, l, h = r
    if rank == 7:  # carretel de fio colorido
        d.rectangle((4, 2, 19, 5), l); d.rectangle((4, 18, 19, 21), l); d.line([(5, 2), (17, 2)], h); d.line([(4, 5), (19, 5)], s); d.line([(4, 21), (19, 21)], s)
        for i, c in enumerate(("#e0405c", "#f4b838", "#3cb86c", "#3c88ec", "#9458e0", "#e0405c")):
            d.line([(6, 6 + i * 2), (17, 6 + i * 2)], c, 2); d.point([(8, 6 + i * 2), (9, 6 + i * 2)], h)
        d.line([(17, 14), (21, 16), (20, 20), (22, 22)], "#3c88ec")
        return
    if rank == 8:  # rolo de seda com o sol
        d.polygon([(3, 3), (18, 3), (18, 20), (14, 18), (11, 21), (7, 18), (3, 20)], l); d.rectangle((3, 3, 5, 19), b); d.rectangle((1, 1, 20, 5), b); d.line([(2, 2), (18, 2)], h); d.line([(1, 5), (20, 5)], s); d.ellipse((18, 0, 22, 6), s); d.point((20, 3), h)
        d.ellipse((8, 9, 14, 15), s); d.ellipse((9, 10, 13, 14), h)
        for x, y in ((11, 7), (11, 17), (6, 12), (16, 12), (8, 8), (14, 8), (8, 16), (14, 16)):
            d.point((x, y), s)
        return
    if rank == 0:
        d.polygon([(3, 6), (9, 4), (15, 6), (20, 4), (21, 12), (18, 14), (20, 19), (14, 17), (11, 21), (8, 17), (3, 19), (5, 12)], b); d.line([(6, 8), (10, 7)], l, 2); d.line([(12, 9), (16, 15)], s); d.rectangle((8, 12, 10, 14), s)
        return
    if rank in (2, 6):  # novelo
        d.ellipse((3, 3, 20, 20), b); d.ellipse((5, 4, 15, 13), l)
        for k in range(3):
            d.arc((2 + k * 4, 2, 16 + k * 4, 21), 100, 250, s); d.arc((3, 3 + k * 4, 20, 14 + k * 4), 190, 330, h if k == 0 else l)
        d.line([(17, 18), (22, 21)], l, 2)
        return
    d.rectangle((3, 14, 20, 20), s); d.rectangle((3, 9, 20, 15), b); d.rectangle((3, 4, 20, 10), l)  # panos dobrados
    d.line([(3, 9), (20, 9)], s); d.line([(3, 15), (20, 15)], s); d.line([(5, 5), (16, 5)], h); d.rectangle((17, 4, 20, 20), b); d.line([(18, 5), (18, 19)], l)
    if rank >= 3:
        d.line([(4, 12), (15, 12)], h); d.line([(4, 18), (15, 18)], l)


def bone(d, r, rank):
    s, b, l, h = r
    if rank == 7:  # duas presas com veneno
        for x, k in ((3, 1), (20, -1)):
            d.polygon([(x, 3), (x + 7 * k, 3), (x + 8 * k, 10), (x + 5 * k, 19), (x + 3 * k, 12), (x, 8)], b); d.line([(x + 3 * k, 5), (x + 5 * k, 10), (x + 5 * k, 15)], l, 2)
        d.rectangle((2, 1, 21, 4), "#b0405c"); d.line([(3, 2), (20, 2)], "#e87c94"); d.rectangle((7, 19, 9, 22), h); d.rectangle((14, 20, 16, 22), h); d.point([(8, 18), (15, 18), (11, 14)], h)
        return
    if rank == 8:  # osso grande, com cinta de bronze
        d.line([(12, 6), (12, 17)], b, 8); d.line([(10, 6), (10, 17)], l, 3)
        for x, y in ((4, 1), (13, 1), (4, 16), (13, 16)):
            d.ellipse((x, y, x + 6, y + 6), b); d.ellipse((x + 1, y + 1, x + 4, y + 4), h)
        d.rectangle((7, 10, 16, 13), "#c07c2c"); d.line([(8, 10), (15, 10)], "#ffd880"); d.point([(9, 12), (14, 12)], "#ffe8a0"); d.line([(15, 7), (14, 9)], s); d.line([(9, 15), (11, 16)], s)
        return
    if rank < 2:
        d.line([(6, 17), (17, 6)], b, 5); d.line([(6, 16), (16, 6)], h, 2)
        for x, y in ((3, 13), (6, 17), (14, 2), (17, 6)):
            d.ellipse((x, y, x + 4, y + 4), l)
        if rank == 0:
            d.polygon([(10, 14), (13, 13), (12, 17)], (0, 0, 0, 0)); d.point([(9, 12), (14, 8)], s)
        else:
            d.line([(7, 18), (17, 8)], s)
        return
    if rank in (2, 3):  # presa
        d.polygon([(5, 2), (16, 2), (18, 9), (15, 16), (8, 22), (10, 14), (8, 8)], b); d.polygon([(8, 4), (12, 4), (13, 10), (10, 17), (11, 11)], h); d.rectangle((5, 2, 16, 5), s)
        if rank == 3:
            d.rectangle((9, 8, 17, 9), "#a02c20")
        return
    if rank == 5:  # garras
        for x in (1, 7, 13):
            d.polygon([(x + 2, 3), (x + 8, 4), (x + 8, 12), (x + 1, 21), (x + 4, 12)], b); d.line([(x + 4, 5), (x + 5, 12), (x + 3, 17)], h); d.rectangle((x + 2, 3, x + 8, 5), s)
        return
    d.polygon([(3, 18), (9, 21), (17, 17), (21, 9), (20, 2), (16, 8), (11, 12), (5, 13)], b); d.line([(6, 15), (13, 13), (18, 7), (19, 4)], h, 2); d.line([(9, 20), (16, 16), (20, 9)], s)  # chifre
    for x in (8, 12, 15):
        d.line([(x, 13), (x + 2, 18 - (x - 8) // 3)], s)


def gem(d, r, rank):
    s, b, l, h = r
    if rank == 7:  # opala lisa, com as cores por dentro
        d.ellipse((2, 4, 21, 20), s); d.ellipse((3, 4, 20, 18), b); d.ellipse((5, 5, 18, 16), l)
        for pts, c in (([(6, 10), (9, 7), (11, 11)], "#ff9cb8"), ([(11, 7), (15, 8), (13, 11)], "#8ce8d0"), ([(9, 12), (14, 12), (11, 16)], "#8cb4ff"), ([(15, 11), (18, 11), (15, 15)], "#ffd47c"), ([(6, 13), (8, 15), (8, 12)], "#b8f09c")):
            d.polygon(pts, c)
        d.line([(6, 8), (9, 5)], h, 2); d.point([(17, 7), (12, 10)], h)
        return
    if rank == 8:  # feixe de gelo em estrela
        for a, c in ((0, l), (60, b), (120, l), (180, b), (240, l), (300, b)):
            x, y = np.sin(np.radians(a)), -np.cos(np.radians(a))
            d.polygon([(11.5 + x * 10.5, 11.5 + y * 10.5), (11.5 + x * 6 - y * 3, 11.5 + y * 6 + x * 3), (11.5, 11.5), (11.5 + x * 6 + y * 3, 11.5 + y * 6 - x * 3)], c); d.line([(11.5, 11.5), (11.5 + x * 9, 11.5 + y * 9)], h)
        d.ellipse((8, 8, 15, 15), s); d.ellipse((9, 9, 14, 14), h)
        return
    if rank == 0:
        for x, top, w in ((3, 11, 5), (8, 3, 7), (15, 8, 5)):
            d.polygon([(x, top + 3), (x + w // 2, top), (x + w, top + 3), (x + w, 20), (x, 20)], b); d.line([(x + 1, top + 4), (x + 1, 19)], h); d.line([(x + w, top + 4), (x + w, 20)], s)
        return
    if rank == 1:
        d.ellipse((4, 3, 19, 21), b); d.ellipse((6, 5, 15, 15), l); d.ellipse((7, 6, 10, 9), h); d.line([(11, 13), (14, 15)], s, 2); d.point([(10, 12), (15, 17), (13, 11)], s)
        return
    shapes = {2: [(11, 2), (18, 7), (18, 15), (11, 21), (4, 15), (4, 7)], 3: [(5, 4), (18, 4), (20, 7), (20, 16), (18, 19), (5, 19), (3, 16), (3, 7)], 4: [(11, 1), (17, 9), (19, 15), (16, 20), (7, 20), (4, 15), (6, 9)], 5: [(7, 3), (16, 3), (21, 8), (21, 14), (16, 20), (7, 20), (2, 14), (2, 8)], 6: [(6, 4), (17, 4), (22, 9), (11, 21), (1, 9)]}
    points = shapes[rank]
    cx, cy = 11.5, 9 if rank == 6 else 11.5
    inner = [(cx + (x - cx) * .52, cy + (y - cy) * .52) for x, y in points]
    for i, (p, q) in enumerate(zip(points, points[1:] + points[:1])):
        mx, my = (p[0] + q[0]) / 2 - cx, (p[1] + q[1]) / 2 - cy
        d.polygon([p, q, inner[(i + 1) % len(points)], inner[i]], h if mx + my < -5 else l if mx + my < 0 else b if mx < my else s)
    d.polygon(inner, l if rank != 6 else h); d.line([inner[-1], inner[0]], h)


def slime(d):
    d.ellipse((3, 11, 20, 21), "#6c9426"); d.ellipse((6, 5, 17, 18), "#94c23a"); d.ellipse((8, 6, 13, 11), "#dcf48c")
    d.rectangle((5, 18, 7, 20), "#94c23a"); d.point([(15, 13), (12, 16), (16, 18)], "#dcf48c")


def horn(d):
    d.polygon([(2, 20), (7, 14), (12, 11), (17, 14), (21, 20)], "#8c6cc0"); d.polygon([(6, 18), (10, 13), (14, 13), (16, 18)], "#c9a6ff")
    d.point([(10, 14), (12, 16), (8, 17), (6, 9), (17, 8), (12, 6), (15, 11)], "#fff0ff"); d.rectangle((9, 8, 10, 9), "#c9a6ff")


def scale(d):
    d.polygon([(11, 2), (18, 6), (20, 12), (11, 21), (3, 12), (5, 6)], "#a83420"); d.polygon([(11, 4), (16, 7), (17, 12), (11, 18), (6, 12), (7, 7)], "#e85c34")
    d.polygon([(11, 5), (14, 7), (11, 12), (8, 8)], "#ffb078"); d.line([(11, 12), (11, 18)], "#a83420")


def heart(d):
    """Coração Elemental: um cristal em forma de coração com as cores dos elementos."""
    d.polygon([(12, 21), (3, 12), (3, 7), (6, 4), (9, 4), (12, 7), (15, 4), (18, 4), (21, 7), (21, 12)], "#8a1c40")
    d.polygon([(12, 19), (5, 12), (5, 8), (7, 6), (9, 6), (12, 9), (15, 6), (17, 6), (19, 8), (19, 12)], "#d83a68")
    d.polygon([(5, 8), (7, 6), (9, 6), (12, 9), (9, 12)], "#ff9a2b")
    d.polygon([(12, 9), (15, 6), (17, 6), (19, 8), (15, 12)], "#8fe9ff")
    d.polygon([(9, 12), (12, 9), (15, 12), (12, 16)], "#ffe45c")
    d.line([(7, 7), (9, 7)], "#fff0d8")


def icon(draw_it) -> Image.Image:
    cell = Image.new("RGBA", (SIZE, SIZE))
    draw_it(ImageDraw.Draw(cell))
    a = np.array(cell)
    solid = np.pad(a[..., 3] > 0, 1)
    edge = (solid[:-2, 1:-1] | solid[2:, 1:-1] | solid[1:-1, :-2] | solid[1:-1, 2:]) & ~solid[1:-1, 1:-1]
    a[edge] = INK
    return Image.fromarray(a).resize((SIZE * ZOOM,) * 2, Image.NEAREST)


if __name__ == "__main__":
    rows = [[lambda d, f=f, t=text, k=k: f(d, ["#" + c for c in t.split()], k) for k, text in enumerate(RAMPS[f.__name__].split("|"))] for f in (metal, wood, leather, cloth, bone, gem)]
    rows.append([slime, horn, scale, heart])
    atlas = Image.new("RGBA", (SIZE * ZOOM * RANKS, SIZE * ZOOM * len(rows)))
    for y, row in enumerate(rows):
        for x, draw_it in enumerate(row):
            atlas.paste(icon(draw_it), (x * SIZE * ZOOM, y * SIZE * ZOOM))
    atlas.save(OUT, optimize=True)
