"""Bonecos provisórios do rei e da rainha, a partir do Mago e da Druida, até chegar a arte definitiva.

Uso: python prototipo/tools/ruler_art.py
Gera public/assets/novo/vila/heroi-{king,queen}.png e public/assets/novo/{king,queen}.jpg.

Parado, o boneco é o desenho de frente da vila. Andando (quadros 2 a 7), é a corrida de lado
do fantoche da luta, vestido com o cabelo, a coroa e as cores do rei ou da rainha.
"""
import colorsys
import sys
import tempfile
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw

TOOLS = Path(__file__).resolve().parent
sys.path.insert(0, str(TOOLS / "fantoche"))
import cut_vocations  # noqa: E402
from puppet import draw, place  # noqa: E402
from side import K, SideDruid, SideMage  # noqa: E402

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


# Corrida de lado: os quadros de andar da folha, e a folga dos lados para o cajado não ser cortado.
WALK = range(2, 8)
SIDE_WIDTH = 100
STEP = 1.7
PUPPETS = {"king": (SideMage, "mage"), "queen": (SideDruid, "druid")}
# Cabeça de perfil, olhando para a direita: o capuz do fantoche viraria barba.
INK, DARK, HAIR, LIGHT = (18, 13, 24, 255), (74, 42, 30, 255), (112, 66, 40, 255), (156, 100, 56, 255)
SKIN, SHADE, GLOW = (238, 184, 132, 255), (190, 122, 88, 255), (255, 212, 164, 255)
# Formas numa caixa de 21 × 22; NECK é o ponto dela que encaixa no pescoço do fantoche.
NECK = (10, 17)
# Cor da roupa: matiz e saturação; a claridade vem do desenho.
ROBE = {"king": (0.985, 0.68), "queen": (0.81, 0.6)}


def dress(part, look, gem=None):
    """Pinta uma parte do fantoche com a roupa do reino; a chama ou a pedra do cajado, em volta de `gem`, vira ouro."""
    image = part.image
    alpha = image[..., 3:]
    rgb = np.where(alpha > 0, image[..., :3] * 255 / np.maximum(alpha, 1), 0).clip(0, 255).astype(np.float32) / 255
    hsv = cv2.cvtColor(rgb, cv2.COLOR_BGR2HSV)
    hue, sat, val = hsv[..., 0] / 360, hsv[..., 1], hsv[..., 2]
    skin = (hue > 0.02) & (hue < 0.12) & (val > 0.62) & (sat > 0.25) & (sat < 0.66)
    gold = (hue > 0.08) & (hue < 0.16) & (sat > 0.45) & (val > 0.5)
    ink = val < 0.12
    new_hue, new_sat, new_val = hue.copy(), sat.copy(), val.copy()

    def paint(where, h, s, v):
        new_hue[where], new_sat[where], new_val[where] = h, s, np.clip(v, 0, 1)[where]

    y, x = np.mgrid[0:hue.shape[0], 0:hue.shape[1]]
    near = np.hypot(x - gem[0], y - gem[1]) < 15 * K if gem else np.zeros(hue.shape, bool)
    green = (hue > 0.2) & (hue < 0.62)
    flame = near & ~ink & (sat > 0.25) & ((green & (val > 0.2)) | ((val > 0.6) & ((hue < 0.17) | (hue > 0.9))))
    paint(~skin & ~gold & ~ink & ~flame, ROBE[look][0], ROBE[look][1], val * 1.45 + 0.04)
    paint(flame, 0.12, 0.72, val * 1.4)
    hsv = np.dstack([new_hue * 360, new_sat, new_val]).astype(np.float32)
    out = cv2.cvtColor(hsv, cv2.COLOR_HSV2BGR) * 255
    part.image = np.dstack([out * alpha / 255, alpha]).astype(np.float32)


def puppet_of(look, poses):
    kind, name = PUPPETS[look]
    who = kind(str(poses))
    for part in [who.torso, who.skirt]:
        dress(part, look)
    dress(who.arm, look, gem=who.point)
    if look == "king":  # a chama do Mago sai; o cetro é desenhado por cima
        y, x = np.mgrid[0:who.arm.image.shape[0], 0:who.arm.image.shape[1]]
        who.arm.image[(np.hypot(x - who.point[0], y - who.point[1]) < 14 * K) | (y < who.point[1] - 8 * K)] = 0
        solid = who.skirt.image[..., 3] > 128  # barra dourada do manto
        below = np.roll(solid, -6 * K, axis=0)
        trim = solid & ~below & np.roll(solid, -2 * K, axis=0)
        who.skirt.image[trim] = (60, 169, 230, 255)
    who.cape.image = np.zeros_like(who.cape.image)  # de frente o boneco não tem capa
    return who


def longer_step(who, part, matrix):
    """Na vila o boneco é pequeno e o manto é longo: o pé vai e sobe mais, para a passada aparecer."""
    if not any(part is foot for foot in who.feet):
        return matrix
    x, y = place(matrix, part.a)
    wider = matrix.copy()
    wider[0, 2] += (x - who.middle - 6) * (STEP - 1)
    wider[1, 2] += (y - part.a[1]) * (STEP - 1)
    return wider


def run_frames(look, size, body, foot):
    """A corrida, olhando para a direita. `body` e `foot`: altura do desenho parado e o chão dele na folha."""
    with tempfile.TemporaryDirectory() as folder:
        sheet = cv2.imread(str(TOOLS.parents[1] / cut_vocations.SHEET))
        row, side = cut_vocations.CLASSES[PUPPETS[look][1]]
        for i, (x0, x1) in enumerate(cut_vocations.COLUMNS[side]):
            cv2.imwrite(f"{folder}/{PUPPETS[look][1]}{i}.png", cut_vocations.cut(sheet, x0, x1, *cut_vocations.ROWS[row]))
        who = puppet_of(look, folder)
    width, height = size
    rows = np.where(who.head.image[..., 3] > 128)[0]  # o capuz dá o alto da cabeça
    zoom = body / (who.ground - rows.min())
    origin = (who.middle - width / 2 / zoom, who.ground - (height - foot) / zoom)
    for i in range(len(WALK)):
        layers, tilt = who.layers("run", i / len(WALK))
        layers = [(part, longer_step(who, part, matrix)) for part, matrix in layers]
        pixels = draw([layer for layer in layers if layer[0] is not who.head], width, height, origin, zoom, ss=3)
        pixels[..., 3] = np.where(pixels[..., 3] > 110, 255, 0)
        frame = Image.fromarray(cv2.cvtColor(pixels, cv2.COLOR_BGRA2RGBA))
        head = next(matrix for part, matrix in layers if part is who.head)
        x, y = (place(head, who.head.a) - origin) * zoom
        put_head(frame, look, round(x) - NECK[0], round(y) - NECK[1])
        if look == "king":
            arm = next(matrix for part, matrix in layers if part is who.arm)
            tip = (place(arm, who.point) - origin) * zoom
            put_sceptre(frame, round(tip[0]) - 1, round(tip[1]) + 2)
        yield frame


def head_picture(look):
    """A cabeça de lado, do tamanho da de frente: cabelo, rosto, olho e, na rainha, cabelo comprido e flor."""
    picture = Image.new("RGBA", (21, 22))
    pen = ImageDraw.Draw(picture)
    if look == "queen":
        pen.polygon([(2, 8), (10, 8), (10, 20), (7, 21), (2, 20), (1, 15)], HAIR, INK)
        pen.line([(3, 12), (3, 19)], DARK)
    pen.ellipse([1, 1, 18, 17], HAIR, INK)
    pen.polygon([(11, 6), (17, 6), (18, 10), (20, 12), (18, 13), (17, 16), (14, 18), (11, 17), (9, 13), (9, 9)], SKIN)
    pen.line([(18, 7), (18, 10), (20, 12), (18, 13), (17, 16), (14, 18), (11, 17)], INK)
    pen.line([(11, 6), (9, 9), (9, 13), (11, 16)], DARK)  # costeleta e franja
    pen.line([(11, 6), (17, 6)], DARK)
    pen.rectangle([14, 9, 15, 11], (42, 26, 34, 255))  # olho
    pen.point((14, 9), (255, 255, 255, 255))
    pen.line([(13, 7), (16, 7)], DARK)
    pen.line([(15, 15), (17, 15)], (170, 82, 76, 255))
    pen.point([(16, 12), (17, 12), (12, 14)], GLOW)
    pen.line([(9, 11), (10, 13)], SHADE)  # orelha
    pen.line([(5, 4), (11, 3)], LIGHT)
    pen.line([(4, 6), (8, 5)], LIGHT)
    pen.line([(3, 9), (6, 13)], DARK)
    if look == "queen":
        pen.ellipse([5, 5, 9, 9], (190, 90, 200, 255), INK)
        pen.point((7, 7), (255, 226, 122, 255))
    return picture


def put_head(frame, look, left, top):
    picture = head_picture(look)
    layer = Image.new("RGBA", frame.size)
    layer.paste(picture, (left, top))
    frame.alpha_composite(layer)
    put_crown(frame, left + 10, top + 1)


def put_sceptre(frame, x, y):
    """O cetro do rei: haste até a mão e bola de ouro."""
    pen = ImageDraw.Draw(frame)
    for color, width in ((INK, 4), ((122, 74, 40, 255), 2)):
        pen.line([(x - 5, y + 11), (x, y)], color, width)
    pen.ellipse([x - 3, y - 5, x + 4, y + 2], GOLD["g"], INK)
    pen.point([(x - 1, y - 3), (x, y - 3), (x - 1, y - 2)], GOLD["l"])


def build(look, source):
    sheet = Image.open(ART / "vila" / f"heroi-{source}.png").convert("RGBA")
    source_width = sheet.width // FRAMES
    width = max(source_width, SIDE_WIDTH)
    margin = (width - source_width) // 2
    result = Image.new("RGBA", (width * FRAMES, sheet.height))
    for i in range(FRAMES):
        frame = sheet.crop((i * source_width, 0, (i + 1) * source_width, sheet.height))
        center, top = head_of(frame)
        recolor(frame, look, top)
        put_crown(frame, center + CROWN_SHIFT[look][0], top + CROWN_SHIFT[look][1])
        if i == 0:
            save_portrait(frame, look, center, top)
            body, foot = frame.getbbox()[3] - top, frame.height - frame.getbbox()[3]
        if i not in WALK:
            result.paste(frame, (i * width + margin, 0))
    for i, frame in zip(WALK, run_frames(look, (width, sheet.height), body, foot)):
        result.paste(frame, (i * width, 0))
    result.save(ART / "vila" / f"heroi-{look}.png")


def save_portrait(frame, look, center, top):
    side = 36
    back = Image.new("RGBA", (side, side), (52, 38, 58, 255) if look == "queen" else (38, 44, 58, 255))
    back.alpha_composite(frame.crop((center - side // 2, top - 6, center + side // 2, top - 6 + side)))
    back.convert("RGB").resize((220, 220), Image.NEAREST).save(ART / f"{look}.jpg", quality=92)


if __name__ == "__main__":
    build("king", "mage")
    build("queen", "druid")
