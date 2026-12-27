"""Gera a arte das 28 masmorras a partir da que já existe.

Lê os pares de monstro e elemento de shared/dungeons.ts e cria em public/assets/novo:
- cena/<monstro>.png de esqueleto, ciclope e demônio, recortados de docs/art-references/hunts-tileset.jpeg;
- cena/<monstro>-<elemento>.png de cada par usado e cena/<monstro>-dourado.png;
- materiais.png, com o ícone provisório de cada material.
uso: python prototipo/tools/variants_art.py
"""
import os
import re
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
OUT = ROOT / "public/assets/novo"
SCENE = OUT / "cena"
sys.path.insert(0, str(HERE))
from icons_cut import without_backdrop  # noqa: E402
from scene_art import INK, legs, small  # noqa: E402

ramp = lambda text: np.array([[int(c[i:i + 2], 16) for i in (0, 2, 4)] for c in text.split()], float)

# Do escuro ao claro: a cor que cada elemento dá ao monstro.
TINTS = {
    "fogo": ramp("26080a 8a1c12 e0501c ffab36 fff2a8"),
    "gelo": ramp("0a1836 235a98 56b0e2 aeeaff ffffff"),
    "raio": ramp("170e36 43369c 7c70ee ffe04c fffcd8"),
    "terra": ramp("181208 4a3a1a 7d6a2c a8a04a dcd890"),
    "luz": ramp("4a4030 9c9070 dcd4b0 fffbe4 ffffff"),
    "trevas": ramp("0a0514 2a1444 56288a 9450d0 e4b0ff"),
    "dourado": ramp("3a2206 8c560e dc9418 ffd240 fff8c0"),
}

def painted(picture: Image.Image, colors: np.ndarray, strength: float, ink: bool) -> Image.Image:
    """Troca as cores pela luz de cada ponto. Com `ink`, o contorno escuro fica como está."""
    a = np.array(picture.convert("RGBA")).astype(float)
    light = a[..., :3] @ (.3, .59, .11) / 255
    solid = a[..., 3] > 0
    low, high = np.percentile(light[solid], (3, 98))
    at = np.clip((light - low) / max(high - low, .05), 0, 1) * (len(colors) - 1)
    toned = np.dstack([np.interp(at, range(len(colors)), colors[:, c]) for c in range(3)])
    mix = np.full(light.shape, strength)
    if ink:
        mix[light < .09] = 0
    a[..., :3] = a[..., :3] * (1 - mix[..., None]) + toned * mix[..., None]
    return Image.fromarray(a.astype(np.uint8))


def save(picture: Image.Image, path: Path, colors: int) -> None:
    alpha = picture.getchannel("A")
    flat = picture.convert("RGB").quantize(colors, dither=0).convert("RGBA")
    flat.putalpha(alpha)
    flat.save(path, optimize=True)


# Caixa na folha e tamanho final.
CREATURES = {"skeleton": ((352, 166, 488, 304), .68), "cyclops": ((806, 144, 958, 304), .68), "demon": ((1148, 142, 1302, 306), .7)}


def leaning(frame: np.ndarray, top: int, whole: int) -> np.ndarray:
    """Inclina o corpo: a cabeça anda `top` pontos, os pés ficam."""
    height = frame.shape[0]
    return np.stack([np.roll(row, whole + round(top * (1 - y / height)), 0) for y, row in enumerate(frame)])


def creature(name: str) -> None:
    (left, top, right, bottom), scale = CREATURES[name]
    sheet = cv2.imread(str(ROOT / "docs/art-references/hunts-tileset.jpeg"))
    part = sheet[top:bottom, left:right]
    alpha = without_backdrop(part)
    count, labels, stats, _ = cv2.connectedComponentsWithStats((alpha > 90).astype(np.uint8))
    body = labels == 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    still = np.dstack([part[..., ::-1], np.where(body, 255, 0)]).astype(np.uint8)
    # A sombra no chão da folha é quase da cor do fundo.
    dark = still[..., :3].max(2) < 46
    dark[: int(still.shape[0] * .86)] = False
    still[dark] = 0
    rows = np.nonzero((still[..., 3] > 0).sum(1) > 2)[0]
    still = np.pad(still[rows.min():rows.max() + 1], ((4, 0), (24, 24), (0, 0)))
    breath = np.zeros_like(still)
    waist = int(still.shape[0] * .62)
    breath[2:waist + 2], breath[waist:] = still[:waist], still[waist:]
    walk = [legs(still[:, ::-1], i / 6 * 2 * np.pi, name)[:, ::-1] for i in range(6)]
    frames = [still, breath, *walk, leaning(still, -18, -8), leaning(still, 14, 5)]
    save(Image.fromarray(np.concatenate([small(f, scale) for f in frames], 1)), SCENE / f"{name}.png", 48)


def pairs() -> set[tuple[str, str]]:
    source = (ROOT / "shared/dungeons.ts").read_text(encoding="utf8")
    return set(re.findall(r'\["(\w+)", "(\w+)"\]', source))


def materials() -> None:
    """Um ícone de 24 pontos por material, na ordem de MATERIAL_IDS."""
    def icon(draw_it) -> Image.Image:
        cell = Image.new("RGBA", (24, 24))
        draw_it(ImageDraw.Draw(cell))
        a = np.array(cell)
        solid = a[..., 3] > 0
        edge = np.pad(solid, 1)
        edge = (edge[:-2, 1:-1] | edge[2:, 1:-1] | edge[1:-1, :-2] | edge[1:-1, 2:]) & ~solid
        a[edge] = (*INK, 255)
        return Image.fromarray(a).resize((72, 72), Image.NEAREST)

    def hide(d):
        d.polygon([(4, 3), (8, 5), (15, 5), (19, 3), (21, 7), (18, 10), (18, 15), (21, 19), (17, 21), (13, 18), (10, 18), (6, 21), (2, 19), (5, 15), (5, 10), (2, 7)], "#8a5a34")
        d.polygon([(6, 6), (17, 6), (16, 10), (16, 15), (13, 16), (9, 16), (7, 14), (7, 10)], "#b98450")
        d.line([(9, 8), (13, 8)], "#e0b47c"); d.line([(8, 11), (8, 13)], "#e0b47c"); d.point([(12, 12), (14, 13), (11, 14)], "#8a5a34")

    def chitin(d):
        d.ellipse((3, 4, 20, 20), "#1f6b46"); d.ellipse((5, 5, 17, 16), "#38a062"); d.ellipse((7, 6, 13, 10), "#8ae8a0")
        d.line([(11, 5), (11, 20)], "#154a34"); d.line([(4, 13), (19, 13)], "#1f6b46")

    def iron(d):
        d.polygon([(3, 14), (7, 7), (13, 4), (19, 8), (21, 15), (17, 20), (7, 20)], "#5c6878")
        d.polygon([(7, 8), (13, 5), (15, 10), (9, 13)], "#a9b4c4"); d.polygon([(15, 10), (19, 9), (20, 15), (16, 15)], "#7c8a9c")
        d.line([(8, 9), (12, 6)], "#e6eef6"); d.rectangle((8, 15, 10, 16), "#c07840"); d.point([(14, 17), (17, 12), (13, 8)], "#c07840")

    def fang(d):
        d.polygon([(6, 3), (16, 3), (17, 9), (14, 16), (8, 21), (10, 14), (8, 9)], "#d8c8a0")
        d.polygon([(8, 4), (12, 4), (13, 10), (10, 17), (11, 11)], "#fff8e0"); d.rectangle((6, 3, 16, 5), "#b06a5a")

    def slime(d):
        d.ellipse((3, 11, 20, 21), "#6c9426"); d.ellipse((6, 5, 17, 18), "#94c23a"); d.ellipse((8, 6, 13, 11), "#dcf48c")
        d.rectangle((5, 18, 7, 20), "#94c23a"); d.point([(15, 13), (12, 16), (16, 18)], "#dcf48c")

    def horn(d):
        d.polygon([(2, 20), (7, 14), (12, 11), (17, 14), (21, 20)], "#8c6cc0"); d.polygon([(6, 18), (10, 13), (14, 13), (16, 18)], "#c9a6ff")
        d.point([(10, 14), (12, 16), (8, 17), (6, 9), (17, 8), (12, 6), (15, 11)], "#fff0ff"); d.rectangle((9, 8, 10, 9), "#c9a6ff")

    def scale(d):
        d.polygon([(11, 2), (18, 6), (20, 12), (11, 21), (3, 12), (5, 6)], "#a83420"); d.polygon([(11, 4), (16, 7), (17, 12), (11, 18), (6, 12), (7, 7)], "#e85c34")
        d.polygon([(11, 5), (14, 7), (11, 12), (8, 8)], "#ffb078"); d.line([(11, 12), (11, 18)], "#a83420")

    icons = [icon(f) for f in (hide, chitin, iron, fang, slime, horn, scale)]
    atlas = Image.new("RGBA", (72 * len(icons), 72))
    for i, cell in enumerate(icons):
        atlas.paste(cell, (72 * i, 0))
    atlas.save(OUT / "materiais.png", optimize=True)


if __name__ == "__main__":
    for name in CREATURES:
        creature(name)
    for name, element in sorted(pairs() | {(m, "dourado") for m in CREATURES}):
        if element != "fisico":
            save(painted(Image.open(SCENE / f"{name}.png"), TINTS[element], .97 if element == "luz" else .82, True), SCENE / f"{name}-{element}.png", 40)
    materials()
    print("ok")
