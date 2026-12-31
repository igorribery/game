"""Bonecos provisórios do rei e da rainha, a partir do Mago e da Druida, até chegar a arte definitiva.

Uso: python prototipo/tools/ruler_art.py
Gera public/assets/novo/vila/heroi-{king,queen}.png e public/assets/novo/{king,queen}.jpg.
"""
import colorsys
from pathlib import Path

from PIL import Image

ART = Path(__file__).resolve().parents[2] / "public" / "assets" / "novo"
FRAMES = 10
GOLD = {"d": (122, 74, 18, 255), "g": (230, 169, 60, 255), "l": (255, 226, 122, 255), "r": (217, 67, 47, 255), "o": (18, 13, 24, 255)}
CROWN = ["o...o...o", "go.olo.og", "glogrgolg", "ggggrgggg", "dgggggggd", "ooooooooo"]
# Ajuste da coroa (x, y) até o meio do rosto: o cabelo e a flor da Druida puxam o centro achado para a esquerda.
CROWN_SHIFT = {"king": (0, 0), "queen": (3, 1)}


def king_color(hue, sat, val, hair):
    """Cabelo castanho, manto carmesim e barra dourada."""
    if hair and hue > 0.6 and val > 0.12:
        return 0.06, 0.6, min(1, val * 1.7)
    if 0.6 < hue < 0.85 and sat > 0.15:
        return 0.985, min(1, sat * 1.3), min(1, val * 1.4)
    if hue < 0.09 and sat > 0.7 and val > 0.5:
        return 0.12, 0.75, val
    return hue, sat, val


def queen_color(hue, sat, val, hair):
    """Vestido púrpura e cetro dourado."""
    if 0.16 < hue < 0.45 and sat > 0.2:
        return 0.82, min(1, sat * 1.05), min(1, val * 1.7)
    if 0.45 <= hue < 0.62 and sat > 0.15:
        return 0.12, min(1, sat + 0.2), val
    if not hair and 0.03 < hue < 0.12 and sat > 0.55 and val < 0.62:
        return 0.8, sat * 0.75, min(1, val * 1.15)
    return hue, sat, val


def head_of(frame):
    """Centro e topo da cabeça: a primeira linha larga de pontos perto do meio do corpo."""
    width, height = frame.size
    columns = sorted(x for x in range(width) for y in range(height) if frame.getpixel((x, y))[3] > 128)
    middle = columns[len(columns) // 2]
    for y in range(height):
        row = [x for x in range(middle - 8, middle + 13) if frame.getpixel((x, y))[3] > 128]
        run = max(row) - min(row) + 1 if row else 0
        if len(row) >= 9 and run <= 24:
            return (min(row) + max(row)) // 2, y
    raise ValueError("cabeça não encontrada")


def recolor(frame, look, top):
    for y in range(frame.height):
        for x in range(frame.width):
            red, green, blue, alpha = frame.getpixel((x, y))
            if not alpha:
                continue
            hsv = colorsys.rgb_to_hsv(red / 255, green / 255, blue / 255)
            changed = (king_color if look == "king" else queen_color)(*hsv, hair=y < top + 15)
            frame.putpixel((x, y), (*(round(c * 255) for c in colorsys.hsv_to_rgb(*changed)), alpha))


def put_crown(frame, center, top):
    for dy, row in enumerate(CROWN):
        for dx, key in enumerate(row):
            x, y = center - 4 + dx, top - 3 + dy
            if key != "." and 0 <= x < frame.width and 0 <= y < frame.height:
                frame.putpixel((x, y), GOLD[key])


def build(look, source):
    sheet = Image.open(ART / "vila" / f"heroi-{source}.png").convert("RGBA")
    width = sheet.width // FRAMES
    result = Image.new("RGBA", sheet.size)
    for i in range(FRAMES):
        frame = sheet.crop((i * width, 0, (i + 1) * width, sheet.height))
        center, top = head_of(frame)
        recolor(frame, look, top)
        put_crown(frame, center + CROWN_SHIFT[look][0], top + CROWN_SHIFT[look][1])
        result.paste(frame, (i * width, 0))
        if i == 0:
            save_portrait(frame, look, center, top)
    result.save(ART / "vila" / f"heroi-{look}.png")


def save_portrait(frame, look, center, top):
    side = 36
    back = Image.new("RGBA", (side, side), (52, 38, 58, 255) if look == "queen" else (38, 44, 58, 255))
    back.alpha_composite(frame.crop((center - side // 2, top - 6, center + side // 2, top - 6 + side)))
    back.convert("RGB").resize((220, 220), Image.NEAREST).save(ART / f"{look}.jpg", quality=92)


if __name__ == "__main__":
    build("king", "mage")
    build("queen", "druid")
