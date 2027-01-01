"""Ícone do Ashoria: a coroa do reino, desenhada em 16 × 16 e ampliada sem borrar.

Uso: python prototipo/tools/favicon.py
Gera public/favicon.ico (16, 32 e 48) e public/apple-touch-icon.png (180, tela inicial do celular).
"""
from pathlib import Path

from PIL import Image

PUBLIC = Path(__file__).resolve().parents[2] / "public"
SLATE = (30, 38, 52, 255)
COLORS = {
    ".": (0, 0, 0, 0), "b": (186, 138, 72, 255), "s": SLATE, "o": (14, 12, 22, 255),
    "l": (255, 232, 140, 255), "g": (236, 176, 58, 255), "d": (158, 100, 30, 255), "r": (226, 62, 48, 255),
}
ICON = [
    "..bbbbbbbbbbbb..",
    ".bssssssssssssb.",
    "bssssssoossssssb",
    "bsssssolgosssssb",
    "bsoossolgossoosb",
    "bolgosolgosolgob",
    "boggoolgggoogdob",
    "bolgglggggggggob",
    "boggggggggggggob",
    "boggglgrrgggggob",
    "boddddddddddddob",
    "bolllgggggggddob",
    "boooooooooooooob",
    "bssssssssssssssb",
    ".bssssssssssssb.",
    "..bbbbbbbbbbbb..",
]


def draw(rows):
    picture = Image.new("RGBA", (len(rows[0]), len(rows)))
    picture.putdata([COLORS[key] for row in rows for key in row])
    return picture


def main():
    small, medium, large = (draw(ICON).resize((side, side), Image.NEAREST) for side in (16, 32, 48))
    large.save(PUBLIC / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)], append_images=[small, medium])
    # O celular arredonda os cantos sozinho: fundo cheio, sem moldura, e só a coroa.
    crown = draw([row[1:-1].replace("b", "s").replace(".", "s") for row in ICON[2:13]])
    home = Image.new("RGBA", (180, 180), SLATE)
    home.alpha_composite(crown.resize((14 * 11, 11 * 11), Image.NEAREST), (13, 29))
    home.convert("RGB").save(PUBLIC / "apple-touch-icon.png")


if __name__ == "__main__":
    main()
