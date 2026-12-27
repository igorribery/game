"""Grava no jogo os bonecos e as magias da luta desenhados por arte3d.

uso: python prototipo/tools/fight_publish.py <pasta de `go run . luta`> <pasta de `go run . magias`>
Cria em public/assets/novo/luta uma folha por herói, uma por par de monstro e elemento usado em
shared/dungeons.ts, a mesma em tamanho de chefe, a versão dourada e as magias.
"""
import re
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "public/assets/novo/luta"
HEROES = ("warrior", "priest", "mage", "druid", "warlock", "archer", "arbalist")
ramp = lambda text: np.array([[int(c[i:i + 2], 16) for i in (0, 2, 4)] for c in text.split()], np.float32)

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


def painted(a: np.ndarray, colors: np.ndarray, strength: float) -> np.ndarray:
    """Troca as cores pela luz de cada ponto. O contorno escuro fica como está."""
    solid = a[..., 3] > 0
    rgb = a[solid][:, :3].astype(np.float32)
    light = rgb @ np.array([.3, .59, .11], np.float32) / 255
    low, high = np.percentile(light, (4, 98))
    at = np.clip((light - low) / max(high - low, .05), 0, 1) * (len(colors) - 1)
    toned = np.stack([np.interp(at, range(len(colors)), colors[:, c]) for c in range(3)], 1)
    mix = np.where(light < .07, 0, strength)[:, None]
    out = a.copy()
    out[solid, :3] = (rgb * (1 - mix) + toned * mix).astype(np.uint8)
    return out


def save(a: np.ndarray, path: Path, colors: int = 63) -> None:
    """Folha com paleta: a cor 0 é a transparente."""
    solid = a[..., 3] > 127
    points = Image.fromarray(a[solid][:, :3][None])  # só o que é boneco entra na conta das cores
    small = points.quantize(colors, dither=0)
    index = np.zeros(solid.shape, np.uint8)
    index[solid] = np.array(small)[0] + 1
    sheet = Image.fromarray(index, "P")
    sheet.putpalette([0, 0, 0] + small.getpalette()[:colors * 3])
    sheet.save(path, optimize=True, transparency=0)


def pairs() -> dict[str, set[str]]:
    source = (ROOT / "shared/dungeons.ts").read_text(encoding="utf8")
    found: dict[str, set[str]] = {}
    for name, element in re.findall(r'\["(\w+)", "(\w+)"\]', source):
        if element == "fisico" or element in TINTS:
            found.setdefault(name, set()).add(element)
    return found


def publish(job: tuple[str, str, str, list[str]]) -> None:
    folder, name, size, elements = job
    a = np.array(Image.open(Path(folder) / f"{name}{size}.png").convert("RGBA"))
    for element in elements:
        if element == "fisico":
            save(a, OUT / f"{name}{size}.png")
        else:
            save(painted(a, TINTS[element], .95 if element == "luz" else .84), OUT / f"{name}{size}-{element}.png")


def main() -> None:
    art, magic = sys.argv[1:3]
    (OUT / "magia").mkdir(parents=True, exist_ok=True)
    for path in Path(magic).glob("*.png"):
        save(np.array(Image.open(path).convert("RGBA")), OUT / "magia" / path.name, 31)
    jobs = [(art, hero, "", ["fisico"]) for hero in HEROES]
    for name, elements in pairs().items():
        jobs += [(art, name, "", sorted(elements | {"fisico", "dourado"})), (art, name, "-chefe", sorted(elements))]
    with ProcessPoolExecutor(4) as pool:
        list(pool.map(publish, jobs))
    files = list(OUT.rglob("*.png"))
    print(len(files), "folhas,", sum(f.stat().st_size for f in files) // 1024, "KB")


if __name__ == "__main__":
    main()
