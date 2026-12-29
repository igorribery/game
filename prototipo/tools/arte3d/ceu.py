"""Pinta o céu de cada masmorra: ar livre, caverna, salão, fundo do mar e abismo. Uso: python ceu.py SAIDA [masmorras...]

Tudo se repete na horizontal. É pintado na metade do tamanho e ampliado, para o pontilhado aparecer.
"""
import sys
from multiprocessing import Pool

import numpy as np
from PIL import Image

W, H = 960, 270
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16 - .47
DITHER = np.tile(BAYER, (H // 4 + 1, W // 4))[:H, :W]
Y, X = np.mgrid[0:H, 0:W].astype(float)


def rgb(c):
    return np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], float)


def ramp(value, colors, spread=1.0):
    """Troca um valor de 0 a 1 por uma das cores, com pontilhado na passagem."""
    n = len(colors)
    index = np.clip(np.floor(value * n + DITHER * spread), 0, n - 1).astype(int)
    return np.array([rgb(c) for c in colors])[index]


def noise(sx, sy, seed, shift=0):
    """Ruído suave com período W em x; sx e sy são o tamanho das manchas."""
    n = max(1, round(W / sx))
    m = int(H / sy) + 3
    grid = np.random.default_rng(seed).random((m, n))
    u, v = (X + shift) / W * n, Y / sy
    i, j = np.floor(u).astype(int), np.floor(v).astype(int)
    a, b = u - i, v - j
    a, b = a * a * (3 - 2 * a), b * b * (3 - 2 * b)
    g = lambda q, p: grid[q % m, p % n]
    return (g(j, i) * (1 - a) + g(j, i + 1) * a) * (1 - b) + (g(j + 1, i) * (1 - a) + g(j + 1, i + 1) * a) * b


def fbm(sx, sy, seed, octaves=4):
    total, weight = 0, 0
    for k in range(octaves):
        total = total + noise(sx / 2 ** k, sy / 2 ** k, seed + k) * .55 ** k
        weight += .55 ** k
    return total / weight


def puffs(seed, count, top, bottom, size):
    """Nuvens fofas: a altura de cada bola serve para achar o lado que pega sol."""
    rng = np.random.default_rng(seed)
    height = np.zeros((H, W))
    for k in range(count):
        cx, cy = (k + .2 + .6 * rng.random()) * W / count, top + (bottom - top) * rng.random()
        long = size * (1.9 + 2 * rng.random())
        cloud = np.zeros((H, W))
        for _ in range(34):
            t = rng.random() * 2 - 1
            r = size * (.2 + .4 * rng.random()) * (1 - .7 * abs(t))
            px, py = cx + t * long, cy - rng.random() * size * .6 * (1 - t * t)
            dx = (X - px + W / 2) % W - W / 2
            d = 1 - (dx / (r * 1.45)) ** 2 - ((Y - py) / r) ** 2
            cloud = np.maximum(cloud, np.sqrt(np.clip(d, 0, 1)) * r)
        cloud[Y > cy + size * .1 + 1.6 * np.sin(X / 9 + k)] = 0  # base quase reta
        height = np.maximum(height, cloud)
    return height


def shade(height, light):
    gy, gx = np.gradient(height)
    n = np.stack([-gx, -gy, np.full_like(gx, .9)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    return np.clip(n @ np.array(light) * .5 + .5, 0, 1)


def ridge(base, tall, seed, colors, step):
    """Uma serra com faces de luz e sombra. Devolve cor e máscara."""
    top = base - tall * (fbm(150, 9999, seed, 6)[0] ** 1.5) * 1.5
    # vincos descem dos picos em diagonal, e cada face pega a luz de um lado
    fold = fbm(46, 60, seed + 20, 4) + .5 * fbm(20, 46, seed + 30, 3)
    slope = np.gradient(fold, axis=1) * 9 + np.gradient(top)[None, :] * .32
    down = (Y - top[None, :]) / tall
    value = np.clip(.52 + slope - down * .22, 0, .999)
    color = ramp(value, colors, .8)
    fog = np.clip((Y - (base - tall * .45)) / (tall * .8), 0, 1)
    fog = np.floor(fog * 6 + DITHER) / 6
    color = color * (1 - fog[..., None] * .75) + rgb(step) * fog[..., None] * .75
    edge = np.abs(Y - top[None, :]) < 1
    color[edge] = rgb(colors[-1])
    return color, Y >= top[None, :]


def dusk():
    glow = np.exp(-(((X - 640 + W / 2) % W - W / 2) / 300) ** 2 - ((Y - 128) / 74) ** 2)
    sky = ramp(np.clip(Y / 150 * .82 + glow * .3 + .02, 0, .999),
               ["#4b3b78", "#5d437f", "#744c86", "#8f5788", "#ad6485", "#c9737d", "#df8674", "#ee9f70", "#f8bc78", "#fdd790"])
    d = np.hypot((X - 640), (Y - 104))
    halo = np.clip(1 - d / 62, 0, 1)
    halo = np.floor(halo * 5 + DITHER) / 5
    sky += (rgb("#fff0b4") - sky) * halo[..., None] * .55
    sky[d < 25] = rgb("#fff3c4")
    sky[d < 21] = rgb("#fffbe2")
    # véus finos, depois nuvens grandes, as mais baixas mais quentes
    veil = (fbm(210, 13, 5) > .6) & (Y < 110)
    sky[veil] = sky[veil] * .7 + rgb("#f2a487") * .3
    for args, colors in [((11, 6, 74, 98, 15), ["#935a80", "#a86782", "#c07880", "#d68b7f", "#e8a07f"]),
                         ((4, 4, 26, 58, 34), ["#553d76", "#67467c", "#7d5281", "#986284", "#b87584", "#d68d84", "#efac8c"])]:
        height = puffs(*args)
        lit = shade(height, (.42, -.62, .66))
        lit = np.clip((lit - .45) * 1.7, 0, .999)
        mask = height > 1.2
        sky[mask] = ramp(lit, colors, .9)[mask]
    for base, tall, seed, colors, fog in [(170, 104, 40, ["#6d4a7c", "#83557f", "#a06682", "#c17d83", "#dc9882"], "#e79a80"),
                                          (188, 62, 60, ["#573a66", "#6a436c", "#834f70", "#a16272", "#bd7a74"], "#c67c74")]:
        color, mask = ridge(base, tall, seed, colors, fog)
        sky[mask] = color[mask]
    return sky


def at(x, y):
    """Distância até um ponto, dando a volta na emenda."""
    return (X - x + W / 2) % W - W / 2, Y - y


def blend(sky, color, amount, steps=6):
    amount = np.clip(np.floor(np.clip(amount, 0, 1) * steps + DITHER) / steps, 0, 1)
    sky += (rgb(color) - sky) * amount[..., None]


def orb(sky, x, y, size, halo, face, rim, craters=False):
    dx, dy = at(x, y)
    d = np.hypot(dx, dy)
    blend(sky, halo, (1 - d / (size * 3)) * .6)
    sky[d < size + 3] = rgb(rim)
    sky[d < size] = rgb(face)
    if craters:
        for cx, cy, r in ((-.35, -.2, .24), (.3, .25, .3), (.15, -.45, .15), (-.25, .45, .17)):
            sky[(np.hypot(dx - cx * size, dy - cy * size) < r * size) & (d < size)] = rgb(rim)


def stars(sky, count, below, seed=3):
    rng = np.random.default_rng(seed)
    for _ in range(count):
        x, y = rng.integers(W), rng.integers(below)
        sky[y, x] += (255 - sky[y, x]) * (.4 + .6 * rng.random())
        if rng.random() > .86:
            for a, b in ((0, 1), (0, -1), (1, 0), (-1, 0)):
                sky[(y + a) % H, (x + b) % W] += 60


def bolt(sky, x, seed, color):
    """Um raio com dois galhos, desenhado ponto a ponto."""
    rng = np.random.default_rng(seed)

    def walk(px, py, end, wide):
        while py < end:
            px += rng.normal(0, 1.7) + (.5 if wide == 1 else 0)
            for k in range(wide):
                sky[int(py), int(px + k) % W] = rgb("#ffffff" if wide > 1 else color)
            if wide > 1 and rng.random() < .03:
                walk(px, py, min(end, py + 50), 1)
            py += 1
    dx, dy = at(x, 60)
    blend(sky, color, np.exp(-(dx / 90) ** 2 - (dy / 90) ** 2) * .6)
    walk(x, 8, 165, 2)


def outdoor(colors, clouds=(), ridges=(), glow=None, disc=None, night=0, veil=None, extra=None, low=150):
    """Ar livre. clouds: (semente, quantas, topo, base, tamanho, cores). ridges: (base, altura, semente, cores, névoa)."""
    warm = 0
    if glow:
        dx, dy = at(glow[0], glow[1])
        warm = np.exp(-(dx / 300) ** 2 - (dy / 74) ** 2) * glow[2]
    sky = ramp(np.clip(Y / low * .82 + warm + .02, 0, .999), colors)
    if night:
        stars(sky, night, 150)
    if disc:
        orb(sky, *disc)
    if extra:
        extra(sky)
    if veil:
        mask = (fbm(210, 13, 5) > .6) & (Y < 110)
        sky[mask] = sky[mask] * .7 + rgb(veil) * .3
    for *args, tones in clouds:
        height = puffs(*args)
        lit = np.clip((shade(height, (.42, -.62, .66)) - .45) * 1.7, 0, .999)
        mask = height > 1.2
        sky[mask] = ramp(lit, tones, .9)[mask]
    for base, tall, seed, tones, fog in ridges:
        color, mask = ridge(base, tall, seed, tones, fog)
        sky[mask] = color[mask]
    return sky


def cave(colors, light, seed, glows=()):
    """Fundo de caverna: rocha em planos que somem no escuro, com clarões ao longe."""
    rock = fbm(120, 90, seed, 5)
    gy, gx = np.gradient(rock)
    sky = ramp(np.clip(.44 + (gx * 9 - gy * 7) + (rock - .5) * .7 - np.abs(Y - 130) / 420, 0, .999), colors, .9)
    for x, y, wide, tall, power in glows:
        dx, dy = at(x, y)
        blend(sky, light, np.exp(-(dx / wide) ** 2 - (dy / tall) ** 2) * power, 8)
    # duas fileiras de pontas no teto e no chão, as da frente mais escuras
    for k, (reach, tone) in enumerate(((78, colors[1]), (50, colors[0]))):
        teeth = np.abs(((X + 31 * k + 9 * noise(60, 9999, seed + k)) % (W / (22 + 6 * k))) / (W / (22 + 6 * k)) - .5) * 2
        size = reach * (.35 + 1.0 * noise(44, 9999, seed + 7 + k))
        mask = (Y < size * (.35 + .9 * teeth ** 2)) | (Y > 205 + 22 * k - size * .5 * teeth ** 2)
        sky[mask] = rgb(tone) * (.86 + .28 * rock[mask][:, None])
    return sky


def room(colors, light, seed):
    """Parede do fundo de um salão: blocos quase apagados e um clarão a cada vão."""
    size_x, size_y = 40, 15
    row = np.floor(Y / size_y)
    u = X / size_x + .5 * (row % 2)
    edge = np.minimum((u % 1) * size_x, (Y / size_y % 1) * size_y)
    tone = np.random.default_rng(seed).random((40, W // size_x + 1))[row.astype(int), np.floor(u).astype(int) % (W // size_x)]
    value = .3 + .3 * tone + .2 * fbm(90, 60, seed) - .22 * (edge < 1.4)
    sky = ramp(np.clip(value, 0, .999), colors, .8)
    for k in range(6):
        dx, dy = at(80 + k * 160, 130)
        blend(sky, light, np.exp(-(dx / 56) ** 2 - (dy / 76) ** 2) * .5, 8)
    return sky


def undersea():
    sky = ramp(np.clip(1 - Y / 215 + .1 * (fbm(200, 60, 4) - .5), 0, .999),
               ["#0f3a50", "#12485e", "#17596e", "#1d6c80", "#278292", "#3799a4", "#50b2b4", "#77cbc4"])
    for k in range(9):  # raios de sol que descem inclinados
        dx, _ = at(50 + k * 107 + 30 * np.sin(k * 5), 0)
        beam = np.clip(1 - np.abs(dx + Y * .34) / (9 + Y * .1 + 6 * (k % 3)), 0, 1)
        blend(sky, "#b8f4e0", beam * np.clip(1 - Y / 200, 0, 1) * .42)
    for base, tall, seed, tones, fog in [(180, 80, 44, ["#1a5c70", "#1f687a", "#267686", "#2f8692"], "#2a7c8a"),
                                         (200, 50, 61, ["#134c60", "#175a6c", "#1e6878", "#277884"], "#1f6a7a")]:
        color, mask = ridge(base, tall, seed, tones, fog)
        sky[mask] = color[mask]
    rng = np.random.default_rng(9)
    for _ in range(110):
        dx, dy = at(rng.random() * W, rng.random() * 200)
        r = 1 + 2.6 * rng.random() ** 2
        d = np.hypot(dx, dy)
        sky[np.abs(d - r) < .6] += 60
    for k in range(3):  # cardumes
        cx, cy = 150 + k * 320, 50 + 24 * (k % 2)
        for _ in range(17):
            px, py = int(cx + rng.normal(0, 28)) % W, int(cy + rng.normal(0, 9))
            for a in range(5):
                sky[py, (px + a) % W] = rgb("#0f3f54")
            sky[py - 1, (px + 1) % W] = sky[py - 1, (px + 2) % W] = sky[py + 1, px % W] = sky[py - 1, (px - 1) % W] = rgb("#0f3f54")
    return sky


def void():
    """O abismo: nuvens roxas em redemoinho, estrelas e fendas acesas."""
    swirl = fbm(170, 70, 12, 5) + .16 * np.sin(X / W * 4 * np.pi + Y / 26 + 5 * noise(200, 70, 3))
    sky = ramp(np.clip((swirl - .2) * 1.15 - Y / 900, 0, .999),
               ["#120a24", "#1e0f38", "#2e1450", "#451a6a", "#642484", "#8a349c", "#b84cb0"])
    stars(sky, 260, 230, 8)
    orb(sky, 470, 84, 30, "#c040e0", "#0a0516", "#ff9aff")
    for x, seed in ((160, 4), (760, 8)):
        dx, _ = at(x, 0)
        jag = 16 * (fbm(9999, 26, seed, 3) - .5) * 3
        gap = np.clip(7 - np.abs(Y - 90) / 13, 0, 9)
        d = np.abs(dx + jag)
        blend(sky, "#d050ff", np.exp(-(d / 26) ** 2) * np.clip(gap / 3, 0, 1) * .8)
        sky[d < gap] = rgb("#ffd0ff")
    return sky


def aurora(sky):
    for k, (color, y, seed) in enumerate((("#4af0b0", 70, 3), ("#58c8ff", 48, 9), ("#b88aff", 88, 15))):
        line = y + 46 * (fbm(260, 9999, seed, 3)[0] - .5) * 2
        fall = (Y - line[None, :]) / 52
        rays = .55 + .45 * noise(7, 9999, seed + 1)
        blend(sky, color, np.where(fall > -.06, np.clip(1 - fall, 0, 1) ** 1.6, 0) * rays * .75, 8)


def storm(sky):
    for x, seed in ((190, 2), (560, 6), (800, 11)):
        bolt(sky, x, seed, "#a8d4ff")


def embers(sky):
    blend(sky, "#ffb04a", np.clip((Y - 100) / 90, 0, 1) * (.4 + .5 * fbm(120, 60, 2)) * .7, 8)


NIGHT = ["#141a3c", "#1b2450", "#263264", "#334278", "#43558c", "#586c9c", "#7488ac"]
SKIES = {
    "orcs": dusk,
    "crypt": lambda: outdoor(NIGHT, [(21, 5, 40, 90, 24, ["#222c58", "#2f3c6c", "#40507f", "#566894", "#7488ac"])],
                             [(176, 74, 41, ["#1e2850", "#283460", "#34426e", "#44547e"], "#4a5c88")],
                             disc=(650, 74, 34, "#a8c4f0", "#f0f4e4", "#cfd8d8", True), night=170, veil="#8ea4d0"),
    "chapel": lambda: outdoor(["#6f8cb4", "#8aa0bc", "#a8b4be", "#c8c4b4", "#e4d0a4", "#f6dc9c", "#fde8b0"],
                              [(31, 5, 20, 70, 30, ["#8c94ac", "#a8a8b4", "#c8bcb4", "#e8d4b8", "#fbeccc"])],
                              [(172, 70, 43, ["#8a98a4", "#9ca4a4", "#b4b0a0", "#ccc0a0"], "#dccaa4"),
                               (190, 44, 62, ["#76866c", "#8a9470", "#a0a478", "#b8b484"], "#bcb48c")],
                              glow=(640, 110, .34), disc=(640, 96, 20, "#fff4c4", "#fffbe2", "#fff0b8", False), veil="#fff0d0"),
    "swamp": lambda: outdoor(["#2c4a4c", "#3a5c54", "#4c705c", "#648664", "#829c6c", "#a4b478", "#c4c888"],
                             [(33, 5, 26, 70, 26, ["#34524c", "#446656", "#587c60", "#74926a", "#98ac78"])],
                             [(176, 60, 45, ["#3c5c50", "#4a6c56", "#5c7e5e", "#729066"], "#7c986c")],
                             glow=(500, 120, .3), veil="#b8c890"),
    "quarry": lambda: outdoor(["#5c94c8", "#74a8d0", "#90bcd8", "#b0cedc", "#d0dcd4", "#ecdfc0", "#f8dca8"],
                              [(35, 5, 24, 74, 28, ["#a4b4c4", "#bcc8d0", "#d8dcd8", "#f0ece0", "#fffaf0"])],
                              [(172, 84, 47, ["#b08c74", "#c49c7c", "#d8b088", "#ecc89c"], "#e8cca4"),
                               (190, 50, 63, ["#9c7450", "#b08458", "#c49864", "#d8ac74"], "#d0a878")],
                              glow=(700, 120, .22), disc=(300, 50, 18, "#fff8d0", "#fffff0", "#fff4c0", False)),
    "frozenPass": lambda: outdoor(["#4c5c94", "#6070a4", "#7c86b0", "#9c9cbc", "#c0b0c0", "#e0c4bc", "#f4d8bc"],
                                  [(37, 5, 20, 72, 28, ["#6c78a4", "#8890b4", "#a8a8c4", "#ccc0cc", "#f0dcd4"])],
                                  [(176, 128, 49, ["#6c7cac", "#8494bc", "#a4b0cc", "#ccd0dc", "#f0ecec"], "#a8b4d0"),
                                   (192, 70, 65, ["#5c6c9c", "#7484ac", "#94a4c0", "#bcc8d8", "#e4ecf4"], "#94a4c4")],
                                  glow=(620, 124, .3)),
    "glacier": lambda: outdoor(["#0f1c44", "#152a58", "#1d3c6c", "#285080", "#386894", "#5084a8", "#74a4bc"], [],
                               [(176, 110, 51, ["#2c5480", "#3c6c98", "#5488b0", "#7cacc8", "#b0d8e4"], "#5c90b4"),
                                (194, 60, 67, ["#34648c", "#4880a4", "#649cbc", "#90c0d4", "#c4e8f0"], "#6ca4c0")], night=190, extra=aurora),
    "eternalPeak": lambda: outdoor(["#3c74c4", "#548cd0", "#74a8dc", "#98c4e8", "#bcdcf0", "#dceef4", "#f8f4e4"],
                                   [(39, 4, 26, 60, 26, ["#98b4dc", "#b4cce8", "#d0e0f0", "#ecf2f8", "#ffffff"]),
                                    (40, 6, 150, 176, 34, ["#a4bce0", "#c0d4ec", "#dce8f4", "#f4f8fc", "#ffffff"]),
                                    (41, 8, 190, 220, 34, ["#b4c8e8", "#d0def0", "#e8f0f8", "#fbfcfe", "#ffffff"])],
                                   glow=(480, 110, .3), disc=(480, 62, 22, "#fff8d8", "#fffff4", "#fff0c0", False)),
    "minotaurs": lambda: outdoor(["#4a90c0", "#64a4c8", "#84b8cc", "#a8cccc", "#cadcc4", "#e4e4b8", "#f4e8b4"],
                                 [(42, 5, 22, 74, 28, ["#94b0bc", "#b0c4c4", "#d0d8cc", "#ecece0", "#fffcf0"])],
                                 [(174, 74, 53, ["#6c9484", "#80a48c", "#98b494", "#b4c8a0"], "#b8cca8"),
                                  (192, 40, 69, ["#587c50", "#6c9058", "#84a464", "#a0b874"], "#a0b480")], glow=(680, 120, .2)),
    "arena": lambda: outdoor(["#4c8cc8", "#68a0d0", "#8cb8d8", "#b4d0dc", "#dcdccc", "#f4dcb0", "#fcd494"],
                             [(43, 5, 20, 70, 28, ["#a4b0c4", "#c0c4cc", "#dcd4cc", "#f4e4d0", "#fff4e4"])],
                             [(180, 50, 55, ["#b89478", "#cca484", "#dcb490", "#ecc8a0"], "#e4c49c")], glow=(560, 120, .26)),
    "stormTower": lambda: outdoor(["#161c38", "#1e2646", "#283254", "#343f64", "#424f74", "#546184", "#6c7a98"],
                                  [(44, 5, 20, 60, 40, ["#1c2340", "#28304f", "#364060", "#485474", "#64708e"]),
                                   (45, 7, 80, 110, 30, ["#232a48", "#303a58", "#404b6a", "#54607f", "#717e9a"])],
                                  [(190, 70, 57, ["#20294a", "#2a3456", "#364264", "#465274"], "#46547a")], extra=storm, glow=(560, 120, .16)),
    "ravine": lambda: outdoor(["#4c2440", "#6c2c44", "#903844", "#b44c44", "#d46a44", "#ec9048", "#fcbc5c"],
                              [(46, 5, 16, 66, 34, ["#44203c", "#602a40", "#843844", "#b05048", "#dc7c50"])],
                              [(174, 100, 59, ["#64303c", "#80383c", "#a0483e", "#c06044"], "#c8684a"),
                               (194, 56, 71, ["#54262e", "#6c2e30", "#8c3c34", "#ac503c"], "#a84c3c")], glow=(420, 126, .34), extra=embers),
    "shrine": lambda: outdoor(["#341c48", "#4c2458", "#6c3064", "#90406c", "#b45474", "#d47480", "#ec9c90"],
                              [(47, 5, 18, 72, 34, ["#3c2048", "#582c58", "#7c3c64", "#a45070", "#d07880"])],
                              [(176, 80, 61, ["#54305c", "#6c3c64", "#884c6c", "#a86078"], "#a85c78")],
                              glow=(480, 120, .3), disc=(700, 66, 26, "#ff8ab0", "#2c1238", "#ff9cc0", False)),
    "brokenThrone": lambda: outdoor(["#342c50", "#4c385c", "#6c4866", "#90586a", "#b46c6c", "#d48870", "#f0ac7c"],
                                    [(48, 5, 18, 72, 34, ["#3c3054", "#584062", "#7c526c", "#a86a74", "#d8907c"])],
                                    [(176, 90, 73, ["#54405c", "#6c4e64", "#885e6c", "#a87474"], "#a87074")],
                                    glow=(300, 124, .34), disc=(300, 112, 24, "#ffd4a0", "#ffe8c0", "#ffc890", False)),
    "sunkenHoard": undersea,
    "abyss": void,
    "rotworms": lambda: cave(["#1e1410", "#2c1e16", "#3c2a1c", "#4e3824", "#62482c", "#7a5c36"], "#e8b050", 14, [(180, 130, 90, 60, .5), (620, 120, 120, 70, .6), (880, 140, 60, 50, .4)]),
    "bugs": lambda: cave(["#0c1c1a", "#122a26", "#1a3a32", "#244c3e", "#30604c", "#427a5e"], "#6affb0", 24, [(240, 120, 110, 66, .5), (560, 140, 80, 50, .5), (800, 110, 100, 60, .5)]),
    "mine": lambda: cave(["#1a1210", "#281c18", "#382822", "#4a362c", "#5e4638", "#785a44"], "#ffc060", 34, [(130, 130, 70, 56, .55), (470, 120, 110, 66, .6), (790, 130, 80, 56, .5)]),
    "trolls": lambda: cave(["#10142a", "#181e38", "#222b4a", "#2e3a5e", "#3e4c74", "#54648c"], "#6ac8ff", 54, [(200, 120, 130, 70, .5), (680, 130, 130, 70, .6)]),
    "emberNest": lambda: cave(["#1e0c0c", "#301210", "#481a14", "#642618", "#84361e", "#a84a24"], "#ff8a30", 64, [(150, 150, 120, 70, .7), (500, 150, 130, 80, .8), (830, 150, 110, 70, .7)]),
    "dragons": lambda: cave(["#1c0e10", "#2c1614", "#40201a", "#582e22", "#743e2a", "#945434"], "#ffa040", 84, [(320, 130, 160, 84, .75), (760, 140, 110, 66, .6)]),
    "rats": lambda: room(["#1e1210", "#2c1a16", "#3a241e", "#4a3026", "#5c3e30"], "#d88a48", 1),
    "sewer": lambda: room(["#101a12", "#18261a", "#223424", "#2e4430", "#3c563c"], "#98c848", 2),
    "ossuary": lambda: room(["#1e1812", "#2c241a", "#3c3224", "#4e4230", "#62543e"], "#e8b060", 3),
    "catacombs": lambda: room(["#140e20", "#1e162e", "#2a203e", "#382c50", "#483a64"], "#b070f0", 4),
    "lostForge": lambda: room(["#1e100e", "#2e1814", "#42221a", "#5a3020", "#784228"], "#ff8830", 5),
    "deadKingVault": lambda: room(["#14101a", "#1e1824", "#2c2230", "#3e303a", "#544044"], "#f0b040", 6),
    "buriedCity": lambda: cave(["#1e1610", "#2e2218", "#423020", "#5a422c", "#74583a", "#90704a"], "#ffc870", 94, [(120, 120, 90, 70, .55), (480, 110, 150, 80, .75), (820, 130, 100, 60, .55)]),
    "livingCrater": lambda: cave(["#200a0c", "#380e10", "#561614", "#7c2418", "#a83a1c", "#d45c24"], "#ffa03c", 104, [(480, 120, 200, 100, .9), (120, 160, 110, 60, .7), (840, 160, 110, 60, .7)]),
    "hydraTemple": lambda: outdoor(["#1c4c50", "#286460", "#387c6c", "#529678", "#76b084", "#a0c890", "#cce0a0"],
                                   [(49, 5, 24, 72, 28, ["#3c7468", "#549080", "#74a890", "#9cc4a0", "#c8e0b4"])],
                                   [(174, 84, 75, ["#2c6454", "#3c785c", "#508c64", "#70a470"], "#7cb088"),
                                    (192, 50, 77, ["#24543c", "#306444", "#427a4c", "#5c9058"], "#649870")],
                                   glow=(480, 120, .3), veil="#c8f0b8"),
    "glassCathedral": lambda: room(["#1c1c38", "#282850", "#38386a", "#4c4a86", "#6664a4"], "#e0c0ff", 7),
    "titanVault": lambda: room(["#1c120c", "#2c1c12", "#40291a", "#5a3b24", "#785232"], "#ffb84c", 8),
    "stormSea": lambda: outdoor(["#141c30", "#1c2840", "#263650", "#344862", "#465e78", "#5e7a90", "#7c98a8"],
                                [(50, 5, 18, 62, 40, ["#1a2438", "#263248", "#36445c", "#4c5c74", "#6c7e92"]),
                                 (51, 7, 84, 116, 30, ["#22304a", "#30405a", "#42546e", "#5a6e86", "#7c90a4"])],
                                [(196, 30, 79, ["#1c3c54", "#285068", "#38687e", "#528498"], "#4a7088")], extra=storm, glow=(480, 124, .24)),
    "frozenRoot": lambda: outdoor(["#141c4c", "#1c2c64", "#28407c", "#385894", "#5078ac", "#74a0c4", "#a4c8dc"], [],
                                  [(174, 120, 81, ["#34548c", "#4870a4", "#648cbc", "#8cb4d4", "#c4e0f0"], "#7ca4c8"),
                                   (194, 60, 83, ["#3c6498", "#5080ac", "#709cc0", "#9cc4dc", "#d4ecf6"], "#84b0d0")],
                                  night=150, extra=aurora, disc=(700, 60, 20, "#b8d8ff", "#f4fbff", "#d8ecff", False)),
    "sunPalace": lambda: outdoor(["#3c8cd4", "#58a4dc", "#7cbce4", "#a8d4e8", "#d4e8e0", "#f8ecc4", "#ffe49c"],
                                 [(52, 5, 22, 70, 30, ["#c0ccd8", "#d8dce0", "#ecece4", "#fbf6e8", "#ffffff"]),
                                  (53, 7, 160, 196, 32, ["#e4cca8", "#f0dcb8", "#f8ecd0", "#fff8e8", "#ffffff"])], (),
                                 glow=(480, 100, .36), disc=(480, 60, 30, "#fff0a8", "#fffff0", "#ffe070", False)),
}


def paint(job):
    hunt, folder = job
    image = Image.fromarray(np.clip(SKIES[hunt](), 0, 255).astype(np.uint8))
    image.resize((W * 2, H * 2), Image.NEAREST).save(f"{folder}/{hunt}-ceu.png")


if __name__ == "__main__":
    with Pool(8) as pool:
        pool.map(paint, [(hunt, sys.argv[1]) for hunt in sys.argv[2:] or SKIES], chunksize=1)
