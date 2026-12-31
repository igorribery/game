"""Recorta a arte da vila da imagem de referência do Igor (prototipo/referencia/vila.webp).

Gera em public/assets/novo/vila:
  mapa.jpg    o chão com tudo desenhado
  frente.png  só o que cobre o boneco quando ele passa por trás (árvores e postes)
  heroi-*.png os heróis em tamanho de vila (os da luta ficam em cena/)
  predios.jpg as 3 fases de cada prédio, em uma grade de 3 colunas
"""
import runpy
from pathlib import Path
import cv2
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "public/assets/novo/vila"
ZOOM = 2
MAP_BOX = (25, 55, 841, 553)  # dentro da moldura dourada

# Coordenadas no mapa já ampliado.
LAMPS = [(642, 193, 308), (985, 193, 308), (484, 404, 487), (1145, 404, 487), (663, 485, 591),
         (964, 485, 591), (658, 684, 802), (967, 684, 802), (484, 762, 876), (1145, 762, 876)]  # centro, topo, base
# Árvores: esquerda, topo, direita, base.
TREES = [(454, 208, 550, 362), (1074, 208, 1168, 358), (368, 440, 508, 596), (1133, 428, 1273, 584)]

# Fases na folha: linhas de prédios e, em cada uma, as três caixas no tamanho original.
PHASES = {
    "temple": [(54, 628, 114, 702), (174, 612, 254, 702), (302, 604, 410, 702)],
    "forge": [(42, 758, 126, 822), (164, 748, 264, 822), (296, 726, 416, 826)],
    "training": [(36, 880, 128, 946), (164, 876, 266, 946), (298, 866, 414, 945)],
    "alchemy": [(458, 626, 536, 702), (582, 610, 670, 702), (726, 600, 812, 702)],
    "depot": [(466, 766, 538, 822), (574, 752, 676, 824), (710, 746, 828, 824)],
    "gate": [(448, 916, 542, 942), (578, 886, 676, 945), (710, 866, 824, 947)],
}
CELL = (240, 210)


def enlarge(image, zoom=ZOOM):
    big = cv2.resize(image, None, fx=zoom, fy=zoom, interpolation=cv2.INTER_LANCZOS4)
    return cv2.addWeighted(big, 1.45, cv2.GaussianBlur(big, (0, 0), 1.4), -0.45, 0)


def cut_map(sheet):
    left, top, right, bottom = MAP_BOX
    part = sheet[top:bottom, left:right].copy()
    height, width = part.shape[:2]
    # Os cantos têm restos da moldura: copia a mata vizinha por cima.
    for y in (0, height - 12):
        part[y:y + 12, :12] = part[y:y + 12, 12:24][:, ::-1]
        part[y:y + 12, width - 12:] = part[y:y + 12, width - 24:width - 12][:, ::-1]
    return enlarge(part)


def silhouette(image, box, seed):
    """Separa o objeto do gramado. `seed` marca o que com certeza é objeto."""
    left, top, right, base = box
    pad = 14
    x0, y0, x1, y1 = left - pad, top - pad, right + pad, base + 8
    crop = image[y0:y1, x0:x1]
    mask = np.full(crop.shape[:2], cv2.GC_BGD, np.uint8)
    mask[pad:pad + base - top, pad:pad + right - left] = cv2.GC_PR_BGD
    seed(mask, pad, right - left, base - top)
    cv2.grabCut(crop, mask, None, np.zeros((1, 65)), np.zeros((1, 65)), 6, cv2.GC_INIT_WITH_MASK)
    solid = np.isin(mask, (cv2.GC_FGD, cv2.GC_PR_FGD)).astype(np.uint8)
    solid = cv2.morphologyEx(solid, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    count, labels, stats, _ = cv2.connectedComponentsWithStats(solid)
    keep = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    return (x0, y0), (labels == keep).astype(np.uint8) * 255


def draw_lamp(alpha, middle, top, base):
    lantern = [(0, 0), (13, 13), (9, 38), (4, 42), (4, base - top - 22), (9, base - top - 4), (-9, base - top - 4),
               (-4, base - top - 22), (-4, 42), (-9, 38), (-13, 13)]
    cv2.fillPoly(alpha, [np.array([(middle + x, top + y) for x, y in lantern])], 255, cv2.LINE_AA)


def pine_seed(mask, pad, width, height):
    middle, foliage = pad + width // 2, height - 30
    for y in range(6, foliage):
        reach = int(width * 0.36 * y / foliage)
        mask[pad + y, middle - reach:middle + reach + 1] = cv2.GC_FGD
    mask[pad + foliage:pad + height - 4, middle - 8:middle + 9] = cv2.GC_FGD


def oak_seed(mask, pad, width, height):
    middle, crown = pad + width // 2, int((height - 34) / 2)
    cv2.ellipse(mask, (middle, pad + crown + 2), (width // 2 - 10, crown - 6), 0, 0, 360, cv2.GC_FGD, -1)
    mask[pad + height - 46:pad + height - 6, middle - 12:middle + 13] = cv2.GC_FGD


def cut_front(image):
    alpha = np.zeros(image.shape[:2], np.uint8)
    for lamp in LAMPS:
        draw_lamp(alpha, *lamp)
    for i, box in enumerate(TREES):
        (x0, y0), shape = silhouette(image, box, pine_seed if i < 2 else oak_seed)
        height, width = shape.shape
        area = alpha[y0:y0 + height, x0:x0 + width]
        np.maximum(area, shape, out=area)
    front = np.dstack([image, alpha])
    front[alpha == 0] = 0
    return front


def without_backdrop(part, tolerance=15, speck=120):
    """Separa o boneco do fundo liso da folha: o que destoa do fundo, mais o que ficar cercado."""
    border = np.concatenate([part[:6].reshape(-1, 3), part[:, :6].reshape(-1, 3), part[:, -6:].reshape(-1, 3)])
    away = np.abs(part.astype(int) - np.median(border, axis=0)).max(axis=2)
    solid = cv2.morphologyEx((away > tolerance).astype(np.uint8), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
    for value, smallest in ((1, speck), (0, 700)):  # tira ciscos, depois tampa furos
        count, labels, stats, _ = cv2.connectedComponentsWithStats((solid == value).astype(np.uint8), connectivity=4)
        for label in range(1, count):
            if stats[label, cv2.CC_STAT_AREA] < smallest:
                solid[labels == label] = 1 - value
    return solid * 255


def cut_phases(sheet):
    width, height = CELL
    backdrop = np.median(sheet[650:690, 262:275].reshape(-1, 3), axis=0)
    grid = np.full((height * len(PHASES), width * 3, 3), backdrop, np.uint8)
    for row, boxes in enumerate(PHASES.values()):
        for column, (left, top, right, bottom) in enumerate(boxes):
            part = enlarge(sheet[top:bottom, left:right])
            h, w = part.shape[:2]
            x, y = column * width + (width - w) // 2, (row + 1) * height - h - 4
            grid[y:y + h, x:x + w] = part
    return grid


# Poses na folha: parado, andando, andando, atacando e habilidade.
POSES = {
    "priest": [(44, 1048, 104, 1125), (124, 1048, 166, 1125), (185, 1048, 229, 1125), (247, 1048, 338, 1125), (345, 1042, 420, 1125)],
    "warlock": [(454, 1048, 514, 1125), (532, 1048, 577, 1125), (597, 1048, 642, 1125), (655, 1048, 754, 1125), (756, 1042, 832, 1125)],
}
STAFF_START = 0.6  # no parado, o cajado ocupa a parte direita da pose
HERO_ZOOM = 1.27
FRAME = (170, 100)
VILLAGE_ZOOM = 0.86


def cut_pose(sheet, box, glows):
    """Boneco sem o fundo. `glows`: o brilho no alto à direita some aos poucos em vez de ter borda."""
    left, top, right, bottom = box
    part = enlarge(sheet[top:bottom, left:right], 4)
    alpha = without_backdrop(part).astype(np.float32)
    if glows:
        height, width = alpha.shape
        corner = np.s_[:int(height * 0.42), int(width * 0.62):]
        away = np.abs(part[corner].astype(np.float32) - part[-6:, -6:].reshape(-1, 3).mean(axis=0)).max(axis=2)
        alpha[corner] *= np.clip((away - 24) / 60, 0, 1)
    picture = np.dstack([part, alpha]).astype(np.float32)
    picture[..., :3] *= picture[..., 3:] / 255  # evita borda escura ao reduzir
    size = (round((right - left) * HERO_ZOOM), round((bottom - top) * HERO_ZOOM))
    small = cv2.resize(picture, size, interpolation=cv2.INTER_AREA)
    small[..., :3] /= np.maximum(small[..., 3:], 1) / 255
    if not glows:
        small[..., 3] = np.where(small[..., 3] > 120, 255, 0)
    small = np.clip(small, 0, 255).astype(np.uint8)
    rows = np.where((small[..., 3] > 0).any(axis=1))[0]
    return small[:rows.max() + 1]


def middle_of(pose, reach=1.0):
    """Meio dos pés, para as poses não pularem de lugar."""
    columns = np.where((pose[-9:, :int(pose.shape[1] * reach), 3] > 0).any(axis=0))[0]
    return int(columns.min() + columns.max()) // 2


def put(frame, pose, middle, lift=0):
    """Cola a pose por cima do quadro, centrada e com o pé na última linha."""
    height, width = pose.shape[:2]
    x, y = FRAME[0] // 2 - middle, FRAME[1] - height - lift
    left, top = max(0, -x), max(0, -y)
    right = min(width, FRAME[0] - x)
    piece = pose[top:, left:right]
    area = frame[y + top:y + height, x + left:x + right]
    shown = piece[..., 3] >= np.maximum(area[..., 3], 1)
    area[shown] = piece[shown]


def hero_frames(sheet, boxes):
    idle, walk_a, walk_b, attack, skill = (cut_pose(sheet, box, i == 4) for i, box in enumerate(boxes))
    center = middle_of(idle, STAFF_START - 0.05)
    staff = idle.copy()
    staff[:, :int(idle.shape[1] * STAFF_START)] = 0

    def frame(pose, middle, lift=0, with_staff=False):
        picture = np.zeros((FRAME[1], FRAME[0], 4), np.uint8)
        if with_staff:
            put(picture, staff, center, lift)
        put(picture, pose, middle, lift)
        return picture

    a, b = middle_of(walk_a), middle_of(walk_b)
    return [frame(idle, center), frame(idle, center, 1),
            frame(walk_a, a, 0, True), frame(walk_a, a, 2, True), frame(idle, center, 1),
            frame(walk_b, b, 0, True), frame(walk_b, b, 2, True), frame(idle, center, 1),
            frame(skill, middle_of(skill)), frame(attack, middle_of(attack))]


def shrink(frame):
    """Versão menor, para andar na vila."""
    picture = frame.astype(np.float32)
    picture[..., :3] *= picture[..., 3:] / 255
    small = cv2.resize(picture, None, fx=VILLAGE_ZOOM, fy=VILLAGE_ZOOM, interpolation=cv2.INTER_AREA)
    small[..., :3] /= np.maximum(small[..., 3:], 1) / 255
    small[..., 3] = np.where(small[..., 3] > 110, 255, 0)
    return np.clip(small, 0, 255).astype(np.uint8)


def portrait(frame):
    """Retrato quadrado: cabeça e peito ampliados sobre um fundo escuro com luz atrás."""
    size, zoom = 220, 4
    rows, columns = np.where(frame[..., 3] > 0)
    foot = rows > rows.max() - 9
    top, middle = rows.max() - 80, int(np.median(columns[foot]))
    y, x = np.mgrid[0:size, 0:size]
    light = np.clip(1 - np.hypot(x - size / 2, y - size * 0.45) / (size * 0.62), 0, 1)[..., None]
    picture = np.array([52, 38, 30]) * (1 - light) + np.array([130, 112, 74]) * light
    span = size // zoom
    padded = cv2.copyMakeBorder(frame, 60, 60, 60, 60, cv2.BORDER_CONSTANT)
    piece = padded[top + 60:top + 60 + span, middle + 60 - span // 2:middle + 60 - span // 2 + span]
    big = cv2.resize(piece, (size, size), interpolation=cv2.INTER_NEAREST).astype(np.float32)
    alpha = big[..., 3:] / 255
    return (picture * (1 - alpha) + big[..., :3] * alpha).astype(np.uint8)


def write_heroes(sheet):
    scene = OUT.parent / "cena"
    for name, boxes in POSES.items():
        cv2.imwrite(str(scene / f"{name}.png"), np.hstack(hero_frames(sheet, boxes)))
    for name in ("warrior", "priest", "mage", "druid", "warlock", "archer", "arbalist"):
        row = cv2.imread(str(scene / f"{name}.png"), cv2.IMREAD_UNCHANGED)
        cv2.imwrite(str(OUT.parent / f"{name}.jpg"), portrait(np.hsplit(row, 10)[0]), [cv2.IMWRITE_JPEG_QUALITY, 92])
        cv2.imwrite(str(OUT / f"heroi-{name}.png"), np.hstack([shrink(frame) for frame in np.hsplit(row, 10)]))


if __name__ == "__main__":
    sheet = cv2.imread(str(ROOT / "prototipo/referencia/vila.webp"))
    town = cut_map(sheet)
    OUT.mkdir(parents=True, exist_ok=True)
    cv2.imwrite(str(OUT / "mapa.jpg"), town, [cv2.IMWRITE_JPEG_QUALITY, 90])
    cv2.imwrite(str(OUT / "frente.png"), cut_front(town))
    cv2.imwrite(str(OUT / "predios.jpg"), cut_phases(sheet), [cv2.IMWRITE_JPEG_QUALITY, 90])
    write_heroes(sheet)
    runpy.run_path(str(ROOT / "prototipo/tools/webp_sem_perda.py"), run_name="__main__")
