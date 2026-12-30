"""Grava no jogo o que o renderizador desenhou: python publicar.py <pasta do desenho> <pasta do projeto>."""
import shutil
import sys
from pathlib import Path

from PIL import Image

art, game = map(Path, sys.argv[1:3])
novo = game / "public/assets/novo"


def flat(name, color):
    image = Image.open(art / name).convert("RGBA")
    base = Image.new("RGB", image.size, color)
    base.paste(image, (0, 0), image)
    return base


flat("mapa.png", (32, 50, 58)).save(novo / "vila/mapa.jpg", quality=91, optimize=True)
flat("predios.png", (32, 50, 58)).save(novo / "vila/predios.jpg", quality=90, optimize=True)  # fundo de .phases em novo.css
Image.open(art / "frente.png").save(novo / "vila/frente.png", optimize=True)
for drawing in sorted(art.glob("predio-*-?.png")):  # os prédios da vila, um por fase
    Image.open(drawing).save(novo / f"vila/{drawing.stem}.webp", quality=90, method=6)
(novo / "pecas").mkdir(exist_ok=True)
for cls in ("warrior", "priest", "mage", "druid", "warlock", "archer", "arbalist"):
    Image.open(art / f"{cls}.png").save(novo / f"pecas/{cls}.png", optimize=True)
Image.open(art / "varinhas-maestrias.png").save(novo / "varinhas-maestrias.png", optimize=True)
shutil.copy(art / "village-layout.ts", game / "client/src/novo/village-layout.ts")
