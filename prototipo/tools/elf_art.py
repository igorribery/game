"""Transforma o Arqueiro em meio-elfo: orelha pontuda, mecha comprida e tiara de folhas.

Uso: python prototipo/tools/elf_art.py
Lê os desenhos sem orelha de prototipo/img/arqueiro-base e grava em public/assets/novo.
"""
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
BASE = ROOT / "prototipo" / "img" / "arqueiro-base"
ART = ROOT / "public" / "assets" / "novo"
FRAMES = 10
COLORS = {"o": (18, 13, 24), "s": (252, 200, 132), "l": (255, 226, 168), "d": (190, 116, 66), "h": (232, 176, 62), "H": (255, 222, 92), "b": (150, 96, 34)}
# A orelha aponta para trás e para cima. A coluna 7 encosta na borda da cabeça.
EAR = [
    "oo........",
    "olo.......",
    "oslloo....",
    ".oslsllo..",
    ".osdsslso.",
    "..osddsso.",
    "...osdsso.",
    "....ohHho.",
    "....ohho..",
    "....obho..",
    ".....oo...",
]
EDGE = 6
EAR_TOP = 5  # linhas da orelha acima da altura dos olhos
LEAF, LEAF_LIGHT = (62, 140, 70), (150, 220, 120)


def is_hair(pixel):
    red, green, blue = pixel[:3]
    return red > 200 and green > 150 and blue < 130


def head_of(frame):
    """Primeira linha de cabelo e borda de trás da cabeça na altura dos olhos."""
    pixels = frame.load()
    for y in range(frame.height):
        row = [x for x in range(frame.width) if pixels[x, y][3] > 128 and is_hair(pixels[x, y])]
        if len(row) >= 4:
            return y, row[len(row) // 2]
    raise ValueError("cabeça não encontrada")


def paint_ear(put, left, eyes):
    for dy, row in enumerate(EAR):
        for dx, key in enumerate(row):
            if key != ".":
                put(left - EDGE + dx, eyes - EAR_TOP + dy, COLORS[key])


def build(source, target, eye_drop):
    sheet = Image.open(BASE / source).convert("RGBA")
    width = sheet.width // FRAMES
    for i in range(FRAMES):
        frame = sheet.crop((i * width, 0, (i + 1) * width, sheet.height))
        pixels = frame.load()
        top, middle = head_of(frame)
        eyes = top + eye_drop
        left = next(x for x in range(middle - 14, middle) if x >= 0 and pixels[x, eyes][3] > 128)

        def put(x, y, color):
            if 0 <= x < width and 0 <= y < frame.height:
                pixels[x, y] = (*color, 255)

        paint_ear(put, left, eyes)
        # tiara: folhas na linha da testa, só sobre o cabelo
        line = top + round(eye_drop * 0.45)
        for x in range(left, middle + 12):
            if x < width and pixels[x, line][3] > 128 and sum(pixels[x, line][:3]) > 200:
                put(x, line, LEAF_LIGHT if (x - left) % 3 == 0 else LEAF)
        sheet.paste(frame, (i * width, 0))
    sheet.save(ART / target, optimize=True)


def portrait(block=4, left=16, eyes=16):
    image = Image.open(BASE / "retrato.jpg").convert("RGB")
    draw = ImageDraw.Draw(image)

    def put(x, y, color):
        draw.rectangle((x * block, y * block, x * block + block - 1, y * block + block - 1), fill=color)

    paint_ear(put, left, eyes)
    for x in range(left + 2, left + 19):
        if image.getpixel((x * block + 2, 9 * block + 2))[0] > 120:
            put(x, 9, LEAF_LIGHT if x % 3 == 0 else LEAF)
    image.save(ART / "archer.jpg", quality=95, subsampling=0)


if __name__ == "__main__":
    build("cena.png", "cena/archer.png", 11)
    build("vila.png", "vila/heroi-archer.png", 9)
    portrait()
