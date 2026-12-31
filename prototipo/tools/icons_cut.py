"""Recorta os ícones dos menus das folhas de docs/art-references.

Gera public/assets/novo/icones.png: uma linha, na ordem de ICONS (a mesma de client/src/novo/icons.ts).
"""
import runpy
from pathlib import Path
import cv2
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
SHEETS = ROOT / "docs/art-references"
CELL = 80
ITEMS, HUNTS, TOWN = "items-runes-loot", "hunts-tileset", "buildings-evolution"

# Folha e caixa: esquerda, topo, direita, base.
def slot(x, y): return ITEMS, (x - 38, y - 38, x + 38, y + 38)

ICONS = {
    "village": (TOWN, (258, 146, 412, 280)),
    "dungeon": (HUNTS, (856, 564, 962, 698)),
    "heroes": slot(778, 208),
    "bag": slot(926, 335),
    "forge": (TOWN, (906, 116, 1074, 280)),
    "alchemy": slot(269, 530),
    "temple": (TOWN, (474, 114, 640, 282)),
    "boss": (HUNTS, (1150, 142, 1302, 306)),
    "market": slot(926, 657),
    "ranking": slot(1224, 657),
    "gold": slot(778, 530),
    "essence": (HUNTS, (1016, 582, 1118, 696)),
    "life": slot(120, 530),
    "attack": slot(120, 208),
    "defense": slot(120, 335),
    "kills": slot(269, 657),
    "floor": (HUNTS, (1152, 416, 1298, 520)),
    "battle": slot(269, 208),
    "chest": (HUNTS, (698, 590, 804, 696)),
}


def without_backdrop(part):
    """Apaga o fundo liso ligado à borda e amacia só o contorno."""
    border = np.concatenate([part[:3].reshape(-1, 3), part[-3:].reshape(-1, 3), part[:, :3].reshape(-1, 3), part[:, -3:].reshape(-1, 3)])
    away = np.abs(part.astype(int) - np.median(border, axis=0)).max(axis=2)
    _, labels = cv2.connectedComponents((away < 20).astype(np.uint8), connectivity=4)
    outside = np.unique(np.concatenate([labels[0], labels[-1], labels[:, 0], labels[:, -1]]))
    backdrop = np.isin(labels, outside[outside > 0])
    near = cv2.dilate(backdrop.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
    alpha = np.where(near, np.clip((away - 14) * 9, 0, 255), 255)
    alpha[backdrop] = 0
    solid = (alpha > 0).astype(np.uint8)
    count, labels, stats, _ = cv2.connectedComponentsWithStats(solid)
    for label in range(1, count):
        if stats[label, cv2.CC_STAT_AREA] < 14:
            alpha[labels == label] = 0
    return alpha.astype(np.uint8)


def cut(sheet, box):
    left, top, right, bottom = box
    part = sheet[top:bottom, left:right]
    alpha = without_backdrop(part)
    rows, columns = np.where(alpha > 40)
    picture = np.dstack([part, alpha])[rows.min():rows.max() + 1, columns.min():columns.max() + 1].astype(np.float32)
    height, width = picture.shape[:2]
    zoom = min(1, (CELL - 4) / max(height, width))
    if zoom < 1:
        picture[..., :3] *= picture[..., 3:] / 255
        picture = cv2.resize(picture, None, fx=zoom, fy=zoom, interpolation=cv2.INTER_AREA)
        picture[..., :3] /= np.maximum(picture[..., 3:], 1) / 255
    height, width = picture.shape[:2]
    cell = np.zeros((CELL, CELL, 4), np.uint8)
    y, x = (CELL - height) // 2, (CELL - width) // 2
    cell[y:y + height, x:x + width] = np.clip(picture, 0, 255)
    return cell


if __name__ == "__main__":
    sheets = {name: cv2.imread(str(SHEETS / f"{name}.jpeg")) for name in (ITEMS, HUNTS, TOWN)}
    atlas = np.hstack([cut(sheets[name], box) for name, box in ICONS.values()])
    cv2.imwrite(str(ROOT / "public/assets/novo/icones.png"), atlas)
    runpy.run_path(str(ROOT / "prototipo/tools/webp_sem_perda.py"), run_name="__main__")
    print(atlas.shape)
