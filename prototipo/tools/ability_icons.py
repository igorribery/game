"""Desenha os ícones das 29 habilidades e das 7 passivas.

Gera public/assets/novo/habilidades.png: uma linha, na ordem de ICONS, que é a de ABILITIES em shared/abilities.ts e depois a de PASSIVES em shared/passives.ts.
Cada ícone junta um fundo da cor da habilidade, quadros das magias do próprio jogo (arte3d) e uma figura simples.

uso: python prototipo/tools/ability_icons.py
"""
import math
import runpy
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
SPELLS = ROOT / "public/assets/novo/luta/magia"
CELL, FINE = 80, 4
SIDE = CELL * FINE
FRAMES = {"bola": 8, "golpe-fogo": 18, "golpe-luz": 18, "golpe-trevas": 20, "golpe-raio": 14, "golpe-gelo": 20,
          "golpe-terra": 20, "golpe-fisico": 16, "cura": 18, "corte": 10, "giro": 14, "impacto": 8, "estilhaco": 8}
INK = (20, 12, 16, 255)

# Cor clara e escura do fundo.
BACK = {"aco": ("#5f86ad", "#101a28"), "guerra": ("#c4512a", "#260a08"), "ouro": ("#c99a35", "#2a1a06"), "luz": ("#d8bd74", "#33260e"),
        "cura": ("#4aa860", "#0b2814"), "fogo": ("#c8481c", "#280a06"), "raio": ("#6d5fd0", "#140e30"), "gelo": ("#3f8ed0", "#081a34"),
        "terra": ("#94703c", "#22160a"), "trevas": ("#7a40b8", "#140826"), "praga": ("#6f9a3a", "#150c24"), "sangue": ("#b0282c", "#24060a"), "mata": ("#5c9a44", "#0e2210")}


def rgb(text):
    return tuple(int(text[i:i + 2], 16) for i in (1, 3, 5))


def backdrop(name):
    light, dark = (np.array(rgb(c), float) for c in BACK[name])
    y, x = np.mgrid[0:SIDE, 0:SIDE] / SIDE - .5
    part = np.clip(np.hypot(x, y + .06) / .68, 0, 1)[..., None] ** .8
    return Image.fromarray((light * (1 - part) + dark * part).astype(np.uint8)).convert("RGBA")


def spell(name, at, high, x=.5, y=.5, turn=0, flip=False):
    """Um quadro da folha `name`, com `high` da altura do ícone e o centro em (x, y)."""
    sheet = Image.open(SPELLS / f"{name}.png").convert("RGBA")
    frames = FRAMES["bola" if name.startswith("bola") else name]
    width = sheet.width // frames
    part = sheet.crop((width * at, 0, width * (at + 1), sheet.height))
    part = part.crop(part.getbbox())
    grow = high * SIDE / part.height
    part = part.resize((max(1, round(part.width * grow)), max(1, round(part.height * grow))), Image.NEAREST)
    if flip:
        part = part.transpose(Image.FLIP_LEFT_RIGHT)
    part = part.rotate(turn, Image.BICUBIC, expand=True)

    def paint(icon):
        layer = Image.new("RGBA", icon.size)
        layer.paste(part, (round(x * SIDE - part.width / 2), round(y * SIDE - part.height / 2)))
        icon.alpha_composite(layer)
    return paint


def figure(draw_on, outline=.028, glow=None):
    """Figura lisa com contorno escuro e, se pedido, um brilho em volta."""
    def paint(icon):
        layer = Image.new("RGBA", icon.size)
        draw_on(ImageDraw.Draw(layer))
        solid = layer.getchannel("A")
        size = int(outline * SIDE) | 1
        if glow:
            halo = Image.new("RGBA", icon.size, rgb(glow) + (0,))
            halo.putalpha(solid.filter(ImageFilter.MaxFilter(size)).filter(ImageFilter.GaussianBlur(SIDE * .05)))
            icon.alpha_composite(halo)
        edge = Image.new("RGBA", icon.size, INK)
        edge.putalpha(solid.filter(ImageFilter.MaxFilter(size)))
        icon.alpha_composite(edge)
        icon.alpha_composite(layer)
    return paint


at = lambda points, x=.5, y=.5, size=1.0, turn=0.0: [
    ((x + size * (px * math.cos(turn) - py * math.sin(turn))) * SIDE, (y + size * (px * math.sin(turn) + py * math.cos(turn))) * SIDE) for px, py in points]


def shield(x, y, size, light, dark, mark=None):
    half = [(0, -.34), (.27, -.25), (.27, .04), (.17, .23), (0, .36)]
    left = [(-px, py) for px, py in half]

    def draw(d):
        d.polygon(at(half, x, y, size), fill=dark)
        d.polygon(at(left, x, y, size), fill=light)
        if mark:
            d.polygon(at([(-.05, -.2), (.05, -.2), (.05, -.07), (.15, -.07), (.15, .03), (.05, .03), (.05, .2), (-.05, .2), (-.05, .03), (-.15, .03), (-.15, -.07), (-.05, -.07)], x, y, size), fill=mark)
    return draw


def sword(x, y, size, turn, light="#f2f6fb", dark="#9fb2c6", hilt="#d9a441"):
    def draw(d):
        d.polygon(at([(0, -.5), (.07, -.4), (.07, .18), (0, .18)], x, y, size, turn), fill=dark)
        d.polygon(at([(0, -.5), (-.07, -.4), (-.07, .18), (0, .18)], x, y, size, turn), fill=light)
        d.polygon(at([(-.2, .17), (.2, .17), (.2, .25), (-.2, .25)], x, y, size, turn), fill=hilt)
        d.polygon(at([(-.045, .25), (.045, .25), (.045, .42), (-.045, .42)], x, y, size, turn), fill="#7a4a24")
    return draw


def arrow(x, y, size, turn, head="#eef4fa", tail="#e0c060", shaft="#c08a4a"):
    """Aponta para cima antes de girar."""
    def draw(d):
        d.polygon(at([(-.028, -.3), (.028, -.3), (.028, .42), (-.028, .42)], x, y, size, turn), fill=shaft)
        d.polygon(at([(0, -.52), (.12, -.26), (0, -.32), (-.12, -.26)], x, y, size, turn), fill=head)
        for side in (-1, 1):
            d.polygon(at([(.02 * side, .22), (.12 * side, .32), (.12 * side, .5), (.02 * side, .4)], x, y, size, turn), fill=tail)
    return draw


def star(x, y, size, color, points=5, inner=.42, turn=0.0):
    ring = [(math.sin(i * math.pi / points) * (1 if i % 2 == 0 else inner), -math.cos(i * math.pi / points) * (1 if i % 2 == 0 else inner)) for i in range(points * 2)]
    return lambda d: d.polygon(at(ring, x, y, size, turn), fill=color)


def heart(x, y, size, light, dark):
    curve = [(16 * math.sin(t) ** 3 / 34, -(13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) / 34) for t in np.linspace(0, 2 * math.pi, 60)]

    def draw(d):
        d.polygon(at(curve, x, y, size), fill=dark)
        d.polygon(at([(px * .8 - .03, py * .8 - .03) for px, py in curve], x, y, size), fill=light)
    return draw


def skull(x, y, size, bone="#efe8d2", hole="#1c1020"):
    def round_at(d, px, py, rx, ry, color):
        (x0, y0), (x1, y1) = at([(px - rx, py - ry), (px + rx, py + ry)], x, y, size)
        d.ellipse((x0, y0, x1, y1), fill=color)

    def draw(d):
        round_at(d, 0, -.08, .3, .28, bone)
        d.polygon(at([(-.17, .08), (.17, .08), (.14, .32), (-.14, .32)], x, y, size), fill=bone)
        round_at(d, -.12, -.03, .085, .095, hole)
        round_at(d, .12, -.03, .085, .095, hole)
        d.polygon(at([(0, .06), (.045, .15), (-.045, .15)], x, y, size), fill=hole)
        for px in (-.06, .0, .06):
            d.polygon(at([(px - .011, .21), (px + .011, .21), (px + .011, .32), (px - .011, .32)], x, y, size), fill=hole)
    return draw


def drop(x, y, size, light, dark):
    ring = [(.22 * math.sin(t) * math.sin(t / 2) ** 1.4, -.34 * math.cos(t)) for t in np.linspace(0, 2 * math.pi, 50)]

    def draw(d):
        d.polygon(at(ring, x, y, size), fill=dark)
        d.polygon(at([(px * .5 - .05, py * .5 + .08) for px, py in ring], x, y, size), fill=light)
    return draw


def sight(x, y, size, color):
    def draw(d):
        c, w = (x * SIDE, y * SIDE), round(.05 * SIDE)
        r = size * SIDE
        d.ellipse((c[0] - r, c[1] - r, c[0] + r, c[1] + r), outline=color, width=w)
        for i in range(4):
            a = i * math.pi / 2
            d.line([(c[0] + math.cos(a) * r * .55, c[1] + math.sin(a) * r * .55), (c[0] + math.cos(a) * r * 1.4, c[1] + math.sin(a) * r * 1.4)], fill=color, width=w)
    return draw


def bolt(x, y, size, light, turn=0.0):
    ring = [(.06, -.5), (-.2, .06), (-.03, .06), (-.1, .5), (.22, -.12), (.04, -.12), (.18, -.5)]
    return lambda d: d.polygon(at(ring, x, y, size, turn), fill=light)


def dome(color):
    def draw(d):
        d.ellipse((.1 * SIDE, .08 * SIDE, .9 * SIDE, .92 * SIDE), outline=color, width=round(.045 * SIDE))
    return draw


def swoosh(color):
    """Rastro em volta, que afina no fim."""
    def draw(d):
        turn = np.linspace(-.4, 5.2, 70)
        outer = [(math.cos(a) * .43, math.sin(a) * .43) for a in turn]
        inner = [(math.cos(a) * (.43 - .14 * i / 69), math.sin(a) * (.43 - .14 * i / 69)) for i, a in enumerate(turn)]
        d.polygon(at(outer + inner[::-1]), fill=color)
    return draw


def flame(x, y, size, color):
    ring = [(0, -.5), (.1, -.3), (.26, -.12), (.32, .12), (.24, .36), (0, .46), (-.24, .36), (-.32, .12), (-.24, -.08), (-.15, -.2), (-.11, -.06), (-.03, -.2)]
    return lambda d: d.polygon(at(ring, x, y, size), fill=color)


def rays(color, count=12):
    def paint(icon):
        layer = Image.new("RGBA", icon.size)
        d = ImageDraw.Draw(layer)
        for i in range(count):
            a = i * 2 * math.pi / count
            d.polygon(at([(0, 0), (math.cos(a - .1), math.sin(a - .1)), (math.cos(a + .1), math.sin(a + .1))]), fill=rgb(color) + (90,))
        icon.alpha_composite(layer)
    return paint


def cracks(color):
    def draw(d):
        for path in ([(.5, .78), (.36, .7), (.24, .8), (.08, .72)], [(.5, .78), (.62, .69), (.76, .79), (.94, .7)], [(.5, .78), (.46, .88), (.56, .97)]):
            d.line([(px * SIDE, py * SIDE) for px, py in path], fill=color, width=round(.05 * SIDE), joint="curve")
    return draw


ICONS = {
    "whirl": ("aco", figure(swoosh("#bfe3ff"), glow="#6ea6ff"), figure(sword(.5, .5, .8, .7))),
    "ironAura": ("aco", rays("#9fc4e8"), figure(shield(.5, .5, 1.12, "#dfe9f3", "#7f9ab6"), glow="#9fc4e8")),
    "warAura": ("guerra", rays("#ff9a4a"), figure(sword(.5, .5, .86, -.7), glow="#ff7a3a"), figure(sword(.5, .5, .86, .7), glow="#ff7a3a")),
    "bulwark": ("ouro", figure(dome("#ffe27a"), glow="#ffe27a"), figure(shield(.5, .52, .82, "#fff0b0", "#d89a3c", "#7a4a12"))),
    "judgment": ("luz", spell("golpe-luz", 8, 1.05, .5, .5), figure(sword(.5, .55, .8, math.pi, "#fffbe4", "#f0d890"), glow="#fff3b0")),
    "mending": ("cura", spell("cura", 9, .95, .5, .5), figure(heart(.5, .5, .72, "#eaffdc", "#7fdc7a"), glow="#8df08a")),
    "aegis": ("luz", rays("#fff3b0"), figure(shield(.5, .5, 1.12, "#fffbe4", "#e8c874", "#c8922c"), glow="#fff3b0")),
    "resurrection": ("luz", spell("golpe-luz", 10, 1.15, .5, .46), figure(skull(.5, .6, .8), glow="#fff3b0")),
    "meteor": ("fogo", spell("bola-fogo", 2, .62, .5, .5, -52), spell("golpe-fogo", 5, .34, .72, .84)),
    "thunderbolt": ("raio", spell("golpe-raio", 5, .8, .5, .6), figure(bolt(.5, .48, .92, "#fff08a"), glow="#ffe45c")),
    "combustion": ("fogo", spell("golpe-fogo", 6, 1.0, .5, .5), figure(flame(.5, .5, .86, "#ff7a1c"), glow="#ff9a2b"), figure(flame(.5, .62, .52, "#ffe27a"), outline=.004)),
    "chain": ("raio", figure(bolt(.24, .36, .56, "#ffe45c", .35), glow="#ffe45c"), figure(bolt(.52, .52, .62, "#fff6b8", .35), glow="#ffe45c"), figure(bolt(.8, .66, .56, "#ffe45c", .35), glow="#ffe45c")),
    "iceLances": ("gelo", spell("bola-gelo", 1, .34, .26, .36, -62), spell("bola-gelo", 4, .4, .52, .52, -62), spell("bola-gelo", 6, .34, .78, .64, -62)),
    "spikes": ("terra", spell("golpe-terra", 9, .92, .5, .52)),
    "blizzard": ("gelo", spell("golpe-gelo", 9, .62, .5, .72), figure(star(.5, .36, .3, "#f0fbff", 6, .3), glow="#8fe9ff"), figure(star(.17, .28, .13, "#c8f2ff", 6, .3)), figure(star(.83, .24, .13, "#c8f2ff", 6, .3))),
    "quake": ("terra", spell("golpe-fisico", 6, .4, .5, .6), figure(cracks("#ffcf6a"), glow="#ff9a2b"), figure(star(.28, .28, .14, "#ffe45c")), figure(star(.52, .18, .14, "#ffe45c")), figure(star(.75, .3, .14, "#ffe45c"))),
    "siphon": ("trevas", spell("bola-trevas", 3, .42, .44, .4, 40), figure(drop(.6, .6, .92, "#ffb0b0", "#d83440"), glow="#a05ae8")),
    "plague": ("praga", spell("golpe-trevas", 8, .9, .5, .5), figure(skull(.5, .5, .88, "#d8f0a0", "#1c2a10"), glow="#9be04a")),
    "weakness": ("trevas", spell("golpe-trevas", 11, .85, .5, .46), figure(sword(.5, .52, .84, math.pi - .5, "#c8a8e8", "#6a4a90", "#4a2a70"), glow="#a05ae8")),
    "bloodPact": ("sangue", rays("#ff5a4a"), figure(heart(.5, .52, .86, "#ff8a7a", "#c81e2c"), glow="#ff5a4a"), figure(sword(.5, .47, .62, math.pi, "#f2e4e4", "#b08a90", "#6a0f1a"))),
    "arrowRain": ("mata", figure(arrow(.24, .4, .62, math.pi + .3)), figure(arrow(.52, .54, .7, math.pi + .3)), figure(arrow(.8, .44, .62, math.pi + .3))),
    "lightArrow": ("luz", spell("golpe-luz", 6, .8, .72, .34), figure(arrow(.5, .5, .95, .8, "#fffbe4", "#ffe27a", "#f0c860"), glow="#fff3b0")),
    "elvenFlash": ("luz", rays("#fff3b0", 16), spell("golpe-luz", 8, 1.0), figure(star(.5, .5, .42, "#fffbe4", 8, .36), glow="#ffe27a"), figure(star(.5, .5, .2, "#ffe27a", 8, .4, .39), outline=.004)),
    "rapidFire": ("mata", figure(arrow(.62, .24, .7, math.pi / 2, "#f4ffd8", "#9fe86a")), figure(arrow(.46, .5, .8, math.pi / 2, "#f4ffd8", "#9fe86a"), glow="#9fe86a"), figure(arrow(.62, .76, .7, math.pi / 2, "#f4ffd8", "#9fe86a"))),
    "piercing": ("ouro", spell("impacto", 3, .8, .64, .4), figure(arrow(.48, .52, 1.05, .8, "#fff", "#ffe27a", "#8a6a3a"), glow="#ffe27a")),
    "explosive": ("fogo", spell("golpe-fogo", 5, .8, .66, .36), figure(arrow(.42, .58, .84, .8, "#ffd28a", "#ff7a3a"), glow="#ff9a2b")),
    "finisher": ("sangue", figure(skull(.5, .46, .98), glow="#ff5a48"), figure(arrow(.5, .52, 1.0, .8, "#fff", "#e8413a", "#5a3a2a"))),
    "stunBolt": ("raio", figure(arrow(.44, .6, .84, .8, "#fff6b8", "#ffe45c"), glow="#ffe45c"), figure(star(.7, .22, .13, "#ffe45c")), figure(star(.86, .44, .1, "#ffe45c")), figure(star(.46, .16, .1, "#ffe45c"))),
    "lightTouch": ("cura", rays("#fff3b0", 8), figure(heart(.5, .58, .66, "#fffbe4", "#f0c860"), glow="#fff3b0"), figure(star(.5, .2, .2, "#fffbe4", 4, .3), glow="#fff3b0")),
    # passivas, uma por vocação
    "warrior": ("sangue", figure(shield(.5, .5, 1.12, "#dfe9f3", "#7f9ab6"), glow="#ff5a48"), figure(drop(.5, .52, .6, "#ffb0b0", "#d83440"))),
    "priest": ("luz", rays("#fff3b0"), figure(star(.5, .5, .36, "#fffbe4", 4, .32), glow="#fff3b0"), figure(star(.2, .24, .1, "#ffe27a", 4, .35)), figure(star(.8, .76, .1, "#ffe27a", 4, .35))),
    "mage": ("raio", figure(dome("#8fc4ff"), glow="#6ea6ff"), figure(shield(.5, .5, .92, "#a8d4ff", "#3f6fd8"), glow="#6ea6ff"), figure(drop(.5, .52, .56, "#f0fbff", "#8fe9ff"))),
    "druid": ("mata", spell("golpe-terra", 9, .5, .5, .78), figure(heart(.5, .44, .74, "#c8f0a0", "#5c9a44"), glow="#9fe86a")),
    "warlock": ("trevas", figure(skull(.5, .42, .8, "#e4d0ff", "#1c0f30"), glow="#a05ae8"), figure(drop(.5, .8, .42, "#ffb0b0", "#d83440"))),
    "archer": ("luz", figure(heart(.54, .46, .84, "#ff9a8a", "#d83440"), glow="#fff3b0"), figure(arrow(.46, .54, 1.0, .8, "#fffbe4", "#ffe27a", "#f0c860"), glow="#ffe27a")),
    "arbalist": ("ouro", figure(skull(.5, .5, .86), glow="#ffe27a"), figure(sight(.5, .5, .36, "#ffe27a"))),
}


def icon_of(back, *layers):
    icon = backdrop(back)
    for paint in layers:
        paint(icon)
    frame = ImageDraw.Draw(icon)
    frame.rectangle((0, 0, SIDE - 1, SIDE - 1), outline="#0e0b10", width=2 * FINE)
    frame.rectangle((2 * FINE, 2 * FINE, SIDE - 1 - 2 * FINE, SIDE - 1 - 2 * FINE), outline="#8f6a3a", width=2 * FINE)
    return icon.resize((CELL, CELL), Image.LANCZOS)


def main():
    sheet = Image.new("RGB", (CELL * len(ICONS), CELL))
    for i, layers in enumerate(ICONS.values()):
        sheet.paste(icon_of(*layers).convert("RGB"), (i * CELL, 0))
    sheet.save(ROOT / "public/assets/novo/habilidades.png", optimize=True)
    runpy.run_path(str(ROOT / "prototipo/tools/webp_sem_perda.py"), run_name="__main__")


if __name__ == "__main__":
    main()
