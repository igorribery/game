"""Gera a arte das 28 masmorras a partir da que já existe.

Lê os pares de monstro e elemento de shared/dungeons.ts e cria em public/assets/novo:
- cena/<monstro>.png de esqueleto, ciclope e demônio, recortados de docs/art-references/hunts-tileset.jpeg;
- cena/<monstro>-<elemento>.png de cada par usado e cena/<monstro>-dourado.png;
uso: python prototipo/tools/variants_art.py
"""
import os
import re
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
OUT = ROOT / "public/assets/novo"
SCENE = OUT / "cena"
sys.path.insert(0, str(HERE))
from icons_cut import without_backdrop  # noqa: E402
from scene_art import legs, small  # noqa: E402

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


if __name__ == "__main__":
    for name in CREATURES:
        creature(name)
    for name, element in sorted(pairs() | {(m, "dourado") for m in CREATURES}):
        if element != "fisico":
            save(painted(Image.open(SCENE / f"{name}.png"), TINTS[element], .97 if element == "luz" else .82, True), SCENE / f"{name}-{element}.png", 40)
    print("ok")
