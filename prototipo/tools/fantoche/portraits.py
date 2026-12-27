"""Retratos dos heróis já redesenhados: python portraits.py PASTA_DAS_POSES PASTA_DE_SAIDA PASTA_DOS_RECORTES."""
import sys
from pathlib import Path

import cv2
import numpy as np

SIZE = 220
# Pose, canto e lado do busto. O Guerreiro parado tem chifres no elmo que o da luta não tem.
BUSTS = {"warrior": (1, 30, 1, 74), "mage": (0, 39, 0, 74), "druid": (0, 39, 0, 74), "warlock": (0, 37, 2, 74)}
# Quem não tem rosto ou pose na folha sai do próprio boneco: canto e lado, nos pontos dele.
FIGURES = {"priest": (100, 0, 250), "archer": (26, 22, 250), "arbalist": (76, 2, 250)}


def backdrop():
    y, x = np.mgrid[0:SIZE, 0:SIZE].astype(np.float32)
    far = np.clip(np.hypot(x - SIZE / 2, y - SIZE * .45) / (SIZE * .72), 0, 1)[..., None]
    return np.array([96, 78, 52]) * (1 - far) + np.array([40, 27, 20]) * far


def write(out, name, pose, side):
    pose = pose.astype(np.float32)
    pose[..., :3] *= pose[..., 3:] / 255
    big = cv2.resize(pose, (SIZE, SIZE), interpolation=cv2.INTER_CUBIC if side < SIZE else cv2.INTER_AREA).clip(0, 255)
    face = backdrop() * (1 - big[..., 3:] / 255) + big[..., :3]
    cv2.imwrite(str(out / f"{name}.jpg"), face.astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 92])


def main():
    from publicar import figure
    from puppet import draw
    poses, out, crops = map(Path, sys.argv[1:4])
    for name, (number, left, top, side) in BUSTS.items():
        pose = cv2.imread(str(poses / f"{name}{number}.png"), cv2.IMREAD_UNCHANGED)
        pose = cv2.copyMakeBorder(pose, 0, 20, 0, 20, cv2.BORDER_CONSTANT)[top:top + side, left:left + side]
        write(out, name, pose, side)
    for name, (left, top, side) in FIGURES.items():
        layers, _ = figure(name, str(poses), str(crops)).layers("idle", 0)
        write(out, name, draw(layers, side, side, (left, top), 1, ss=2), side)


if __name__ == "__main__":
    main()
