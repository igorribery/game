"""Encolhe as folhas dos heróis para o tamanho em que a luta as desenha: cada uma cai de 28 para 9 MB aberta.

uso: python prototipo/tools/hero_sheets.py
Rodar depois de trocar a folha de um herói em public/assets/novo/luta. Cria luta/cena/<herói>.webp.
"""
from pathlib import Path

from PIL import Image

FIGHT = Path(__file__).resolve().parents[2] / "public/assets/novo/luta"
OUT = FIGHT / "cena"
HEROES = ("warrior", "mage", "druid", "priest", "warlock", "archer", "arbalist")
# Os mesmos números de SHEET em client/src/novo/sheets.ts.
COLUMNS, ROWS = 16, 6
# HERO (144 x 132) vezes SCALE (1,125), arredondado como em Painter.cel.
CELL = (162, 149)


def shrink(name: str) -> None:
    sheet = Image.open(FIGHT / f"{name}.webp").convert("RGBA").convert("RGBa")  # alfa pré-multiplicado: sem borda escura
    width, height = sheet.width // COLUMNS, sheet.height // ROWS
    small = Image.new("RGBa", (CELL[0] * COLUMNS, CELL[1] * ROWS))
    for row in range(ROWS):
        for column in range(COLUMNS):  # um quadro por vez, para o vizinho não vazar
            cell = sheet.crop((column * width, row * height, (column + 1) * width, (row + 1) * height))
            small.paste(cell.resize(CELL, Image.LANCZOS), (column * CELL[0], row * CELL[1]))
    small.convert("RGBA").save(OUT / f"{name}.webp", quality=95, method=6)


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    for hero in HEROES:
        shrink(hero)
    print(sum(f.stat().st_size for f in OUT.glob("*.webp")) // 1024, "KB")
