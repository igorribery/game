"""Desenha public/assets/novo/pocoes.png: 32x32 pontos por frasco, ampliados 3 vezes.
Uma coluna por elemento, na ordem de ELEMENTS (shared/catalog.ts). Linhas 0 a 2: ataque Menor, Média e Forte.
Linhas 3 a 5: defesa Menor, Média e Forte. O número romano marca o tamanho: I, II e III.
Linha 6: Poção de XP na coluna 1. Linhas 7 e 8: Elixir de Proteção, graus I a XII.
uso: python prototipo/tools/potions_art.py
"""
from pathlib import Path

from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parents[2] / "public/assets/novo/pocoes.png"
SIZE, ZOOM = 32, 3
INK = "#18111c"
GLASS, GLASS_LIGHT = "#b9d3e6", "#f2fbff"
# Sombra, base, luz e brilho do líquido.
ELEMENTS = {
    "fisico": "#59616e #929cab #c6ced9 #ffffff",
    "fogo": "#8e1f10 #e0451a #ff9a2b #ffe28a",
    "gelo": "#155a93 #2ea3e0 #8fe9ff #f0feff",
    "raio": "#9a6b00 #e0b110 #ffe45c #fffbd0",
    "terra": "#27571f #4c9a32 #8fd05a #e0ffb0",
    "luz": "#a98a3c #e8cf74 #fff3b0 #ffffff",
    "trevas": "#35165c #6a2fa8 #b06cf0 #efd4ff",
}
# Metal das guarnições: ferro na Menor, prata na Média, ouro na Forte.
TRIMS = [t.split() for t in ("#5b4a44 #8d7468 #bfa596", "#5f6b80 #a9b8cc #e8f2ff", "#8a5a10 #e0a82c #ffe58a")]

# Emblema de cada elemento, 9x9, com o centro em (4, 4).
EMBLEMS = {
    "fisico": ["....#....", "...###...", "...###...", "...###...", "...###...", ".#######.", "....#....", "....#....", "...###..."],
    "fogo": ["....#....", "...##....", "...###...", "..####.#.", ".#####.#.", ".###.###.", ".##...##.", ".##...##.", "..#####.."],
    "gelo": ["....#....", ".#.###.#.", "..#.#.#..", ".#.###.#.", "####.####", ".#.###.#.", "..#.#.#..", ".#.###.#.", "....#...."],
    "raio": [".....###.", "....###..", "...###...", "..###....", ".#######.", "....###..", "...###...", "..##.....", ".##......"],
    "terra": ["......###", "....#####", "..###.###", ".###.###.", ".##.####.", ".#.####..", "..####...", ".##......", "##......."],
    "luz": ["....#....", ".#..#..#.", "..#...#..", "...###...", "##.###.##", "...###...", "..#...#..", ".#..#..#.", "....#...."],
    "trevas": ["..#####..", ".#######.", "#########", "#..###..#", "#..###..#", "####.####", ".###.###.", "..#####..", "..#.#.#.."],
}
# Algarismos de 8 linhas, com travessas desenhadas por cima e por baixo.
GLYPHS = {
    "I": ["##"] * 8,
    "V": ["##...##"] * 3 + [".##.##."] * 2 + ["..###.."] * 2 + ["...#..."],
    "X": ["##..##", "##..##", ".####.", "..##..", "..##..", ".####.", "##..##", "##..##"],
}
ROMAN = "I II III IV V VI VII VIII IX X XI XII".split()
PARCHMENT, PARCHMENT_SHADE, NUMERAL = "#f4e6c1", "#cfb988", "#33201a"
ELIXIR_RAMP = "#0d5c56 #19a08c #4fe0bc #d8fff2"
XP_EMBLEM = ["....#....", "....#....", "...###...", "#########", ".#######.", "..#####..", "..#####..", ".###.###.", ".#.....#."]


def outline(image):
    """Contorno escuro em volta de tudo o que foi desenhado."""
    solid = image.getchannel("A").point(lambda a: 255 if a else 0)
    edge = Image.new("RGBA", image.size, (0, 0, 0, 0))
    ink = Image.new("RGBA", image.size, INK)
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        shifted = Image.new("L", image.size, 0)
        shifted.paste(solid, (dx, dy))
        edge.paste(ink, (0, 0), shifted)
    edge.alpha_composite(image)
    return edge


def liquid(image, shape, ramp, level):
    """Vidro no formato `shape`, com líquido da linha `level` para baixo: sombra à direita e embaixo, luz à esquerda."""
    mask = Image.new("L", image.size, 0)
    ImageDraw.Draw(mask).polygon(shape, fill=255)
    pixels, inside = image.load(), mask.load()
    dark, base, light, shine = ramp
    bottom = max(y for _, y in shape)
    rows = {y: [x for x in range(SIZE) if inside[x, y]] for y in range(SIZE)}
    for y, xs in rows.items():
        for x in xs:
            left, right = x - xs[0], xs[-1] - x
            if y < level:
                color = GLASS_LIGHT if left <= 1 else GLASS
            elif y == level:
                color = shine
            elif right <= 1 or y >= bottom - 1:
                color = dark
            else:
                color = light if left <= 2 else base
            pixels[x, y] = Image.new("RGBA", (1, 1), color).getpixel((0, 0))
    draw = ImageDraw.Draw(image)
    if rows.get(level + 2):
        x = rows[level + 2][0] + 2
        draw.line([(x, level + 2), (x, level + 4)], fill=shine)
    return draw


def emblem(draw, art, cx, cy, color):
    """O desenho claro no meio do frasco, com sombra escura para aparecer em qualquer líquido."""
    for dx, dy, ink in ((1, 1, INK), (0, 0, color)):
        for y, row in enumerate(art):
            for x, mark in enumerate(row):
                if mark == "#":
                    draw.point((cx - 4 + x + dx, cy - 4 + y + dy), fill=ink)


def cork(draw, y, trim):
    draw.rectangle((13, y, 18, y + 3), fill="#8a5a30")
    draw.line([(13, y), (18, y)], fill="#c08a52")
    draw.rectangle((12, y + 4, 19, y + 5), fill=trim[1])
    draw.line([(12, y + 4), (15, y + 4)], fill=trim[2])


def attack(image, ramp, size):
    """Frasco facetado, de pontas: losango que cresce. Média ganha cinta; Forte, asas de lâmina."""
    half, top = ((8, 11), (10, 9), (11, 7))[size]
    mid, bottom = (top + 30) // 2 + 1, 29
    trim = TRIMS[size]
    if size == 2:
        ImageDraw.Draw(image).polygon([(1, 9), (9, mid - 3), (7, mid + 2)], fill=trim[1])
        ImageDraw.Draw(image).polygon([(30, 9), (22, mid - 3), (24, mid + 2)], fill=trim[1])
        ImageDraw.Draw(image).line([(2, 10), (8, mid - 2)], fill=trim[2])
    shape = [(14, top), (17, top), (17, top + 3), (16 + half, mid), (19, bottom), (12, bottom), (15 - half, mid), (14, top + 3)]
    draw = liquid(image, shape, ramp, top + 5)
    cork(draw, top - 5, trim)
    if size >= 1:
        draw.rectangle((11, bottom - 1, 20, bottom), fill=trim[1])
        draw.line([(11, bottom - 1), (15, bottom - 1)], fill=trim[2])
    if size == 2:
        for x in (15 - half, 16 + half):
            draw.rectangle((x - 1, mid - 1, x, mid), fill=trim[2])
    return draw, mid


def guard(image, ramp, size):
    """Frasco em escudo: ombros retos e ponta embaixo. A armação de metal engrossa com o tamanho."""
    half, top = ((7, 11), (9, 9), (11, 7))[size]
    left, right, waist, bottom = 16 - half, 15 + half, top + 14 + size, 30
    trim = TRIMS[size]
    shape = [(14, top), (17, top), (17, top + 3), (right, top + 4), (right, waist), (16, bottom), (15, bottom), (left, waist), (left, top + 4), (14, top + 3)]
    draw = liquid(image, shape, ramp, top + 6)
    cork(draw, top - 5, trim)
    draw.line([(left, top + 4), (right, top + 4)], fill=trim[1], width=1)
    draw.line([(left, top + 4), (15, top + 4)], fill=trim[2])
    draw.line([(left, waist), (15, bottom), (16, bottom), (right, waist)], fill=trim[1])
    if size >= 1:
        draw.line([(left, top + 4), (left, waist)], fill=trim[1])
        draw.line([(right, top + 4), (right, waist)], fill=trim[1])
    if size == 2:
        for x, y in ((left, top + 4), (right, top + 4), (15, bottom - 1)):
            draw.rectangle((x - 1, y - 1, x + 1, y + 1), fill=trim[2])
    return draw, (top + 4 + bottom) // 2


def numeral(draw, text, cx, y):
    width = sum(len(GLYPHS[c][0]) for c in text) + len(text) - 1
    x = cx - width // 2
    draw.line([(x - 1, y), (x + width, y)], fill=NUMERAL)
    draw.line([(x - 1, y + 7), (x + width, y + 7)], fill=NUMERAL)
    for c in text:
        for dy, row in enumerate(GLYPHS[c]):
            for dx, mark in enumerate(row):
                if mark == "#":
                    draw.point((x + dx, y + dy), fill=NUMERAL)
        x += len(GLYPHS[c][0]) + 1


def plaque(image, size):
    """Plaquinha no canto com o tamanho da poção em número romano."""
    draw = ImageDraw.Draw(image)
    text = ROMAN[size]
    width = len(text) * 3 - 1
    x0 = 31 - width - 5
    draw.rectangle((x0, 20, 31, 31), fill=INK)
    draw.rectangle((x0 + 1, 21, 30, 30), fill=PARCHMENT)
    numeral(draw, text, x0 + 3 + width // 2, 22)
    return image


def elixir(grade):
    """Frasco largo com o grau no rótulo. A borda do rótulo é ferro, prata ou ouro, uma a cada quatro graus."""
    image = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    trim = TRIMS[(grade - 1) // 4]
    shape = [(13, 7), (18, 7), (18, 10), (25, 12), (28, 16), (28, 27), (25, 30), (6, 30), (3, 27), (3, 16), (6, 12), (13, 10)]
    draw = liquid(image, shape, ELIXIR_RAMP.split(), 12)
    cork(draw, 2, trim)
    draw.rectangle((6, 16, 25, 27), fill=trim[1])
    draw.rectangle((7, 17, 24, 26), fill=PARCHMENT)
    draw.line([(7, 26), (24, 26)], fill=PARCHMENT_SHADE)
    numeral(draw, ROMAN[grade - 1], 16, 18)
    return outline(image)


def round_flask(image, ramp, trim):
    shape = [(14, 7), (17, 7), (17, 11), (21, 13), (25, 17), (26, 22), (24, 27), (20, 29), (11, 29), (7, 27), (5, 22), (6, 17), (10, 13), (14, 11)]
    draw = liquid(image, shape, ramp, 13)
    cork(draw, 2, trim)
    return draw


def flask(shape_of, element, size):
    image = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    ramp = ELEMENTS[element].split()
    draw, cy = shape_of(image, ramp, size)
    emblem(draw, EMBLEMS[element], 16, cy, ramp[3])
    return plaque(outline(image), size)


def main():
    sheet = Image.new("RGBA", (SIZE * len(ELEMENTS), SIZE * 9), (0, 0, 0, 0))
    for col, element in enumerate(ELEMENTS):
        for row, (shape_of, size) in enumerate([(s, n) for s in (attack, guard) for n in range(3)]):
            sheet.paste(flask(shape_of, element, size), (col * SIZE, row * SIZE))
    image = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    draw.polygon([(0, 9), (8, 14), (8, 24), (4, 22), (4, 18), (2, 15)], fill=TRIMS[2][1])
    draw.polygon([(31, 9), (23, 14), (23, 24), (27, 22), (27, 18), (29, 15)], fill=TRIMS[2][1])
    draw = round_flask(image, "#8a4a00 #e89a10 #ffd23c #fff6c0".split(), TRIMS[2])
    emblem(draw, XP_EMBLEM, 16, 21, "#ffffff")
    sheet.paste(outline(image), (SIZE, 6 * SIZE))
    for i in range(len(ROMAN)):
        sheet.paste(elixir(i + 1), (i % len(ELEMENTS) * SIZE, (7 + i // len(ELEMENTS)) * SIZE))
    sheet.resize((sheet.width * ZOOM, sheet.height * ZOOM), Image.NEAREST).save(OUT)
    print(OUT, sheet.width * ZOOM, sheet.height * ZOOM)


if __name__ == "__main__":
    main()
