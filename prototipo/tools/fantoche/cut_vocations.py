"""Recorta as poses de lado de docs/art-references/vocations-sheet.jpeg. Uso: python cut_vocations.py SAIDA"""
import sys
import cv2
import numpy as np

SHEET = "docs/art-references/vocations-sheet.jpeg"
#        classe: linha (topo, base) e colunas (parado, andando, atacando)
ROWS = {"top": (172, 304), "mid": (386, 518), "low": (598, 732)}
CLASSES = {"warrior": ("top", 0), "archer": ("mid", 0), "priest": ("low", 0), "mage": ("top", 1), "druid": ("mid", 1), "warlock": ("low", 1)}
COLUMNS = {0: [(36, 176), (196, 330), (336, 500)], 1: [(700, 832), (846, 986), (990, 1160)]}


def cut(sheet, x0, x1, y0, y1):
    """O fundo é um azul quase liso: tira o que é ligado à borda e parecido com ele."""
    pic = sheet[y0:y1, x0:x1].astype(np.float32)
    h, w = pic.shape[:2]
    edge = np.concatenate([pic[:, :3].reshape(-1, 3), pic[:, -3:].reshape(-1, 3), pic[:3].reshape(-1, 3)])
    back = np.median(edge, 0)
    # o fundo e a sombra têm a mesma cor, só mudam de claridade; o contorno do boneco é preto neutro
    soft = cv2.GaussianBlur(pic, (0, 0), .6)
    tone = soft @ np.array([.114, .587, .299], np.float32)
    level = np.clip(tone / (back @ np.array([.114, .587, .299])), .3, 1.15)
    diff = np.abs(soft - back * level[..., None]).max(-1)
    like = ((diff < 5.5) & (level > .66)).astype(np.uint8)
    filled = np.zeros((h + 2, w + 2), np.uint8)
    canvas = np.pad(like, 1, constant_values=1)
    mask = np.zeros((h + 4, w + 4), np.uint8)
    cv2.floodFill(canvas, mask, (0, 0), 2, flags=4)
    body = (canvas[1:-1, 1:-1] != 2).astype(np.uint8)
    n, label, stats, _ = cv2.connectedComponentsWithStats(body, connectivity=8)
    big = stats[1:, 4].max()
    keep = np.isin(label, [i for i in range(1, n) if stats[i, 4] > big * .02])
    alpha = np.where(keep, 255, 0).astype(np.uint8)
    return np.dstack([pic.astype(np.uint8), alpha])


if __name__ == "__main__":
    sheet = cv2.imread(SHEET)
    for name, (row, side) in CLASSES.items():
        for i, (x0, x1) in enumerate(COLUMNS[side]):
            cv2.imwrite(f"{sys.argv[1]}/{name}{i}.png", cut(sheet, x0, x1, *ROWS[row]))
