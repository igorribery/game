"""Grava no jogo o cenário das masmorras: python cenario_publish.py PASTA_DAS_CAMADAS

A pasta tem, para cada masmorra, <masmorra>-ceu.png (ceu.py), -longe.png, -perto.png e -luzes.json (arte3d).
`python cenario_publish.py --miniaturas` só refaz as miniaturas, a partir dos cartões prontos.
Cria public/assets/novo/fase/<masmorra>-*.webp, as folhas de chamas e client/src/novo/stage-marks.ts.
"""
import json
import re
import sys
from multiprocessing.pool import ThreadPool
from pathlib import Path

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "public/assets/novo/fase"
FLAMES = (8, 13, 17, 30, 38)  # tamanhos de chama que os cenários usam
CELL, FRAMES = 40, 20  # a chama é desenhada na metade do tamanho, para o ponto aparecer
COLORS = {  # da borda para o miolo, em BGR
    "": ((28, 60, 214), (24, 120, 250), (60, 190, 255), (190, 245, 255)),
    "azul": ((200, 84, 30), (250, 150, 40), (255, 214, 110), (255, 250, 225)),
    "verde": ((40, 130, 30), (50, 200, 90), (110, 245, 170), (220, 255, 235)),
    "roxa": ((190, 30, 110), (245, 70, 170), (255, 140, 225), (255, 225, 250)),
    "rosa": ((90, 24, 190), (140, 60, 245), (190, 140, 255), (240, 225, 255)),
}
# O que aparece no meio do cartão de cada masmorra, em pontos da camada da frente.
CARD_AT = {
    "rotworms": 1180, "bugs": 980, "rats": 236, "crypt": 1850, "sewer": 1260, "emberNest": 2050, "glacier": 1930, "ossuary": 1120, "mine": 960,
    "swamp": 520, "trolls": 420, "chapel": 1440, "quarry": 1580, "orcs": 455, "frozenPass": 1440, "catacombs": 1440, "minotaurs": 1930,
    "lostForge": 900, "arena": 480, "stormTower": 1500, "sunkenHoard": 560, "ravine": 1560, "dragons": 1400, "shrine": 1440,
    "deadKingVault": 900, "abyss": 1450, "eternalPeak": 560, "brokenThrone": 1440,
    "buriedCity": 1440, "livingCrater": 1440, "hydraTemple": 1440, "glassCathedral": 1440, "titanVault": 1230, "stormSea": 560, "frozenRoot": 1440, "sunPalace": 1440,
}
CARD_HEIGHT, CARD_CENTER = 320, 707  # o centro também é em pontos da camada da frente
MINI_HEIGHT = 200  # a altura do cenário nos cartões da lista em uma tela de 1440 linhas


def write(name, image, quality=90):
    cv2.imwrite(str(OUT / name), image, [cv2.IMWRITE_WEBP_QUALITY, quality])


def near_layer(image):
    """O que fica atrás da rua escurece um pouco, para os bonecos aparecerem."""
    out = image.astype(np.float32)
    rows = np.arange(image.shape[0])
    out[..., :3] *= (.8 + .18 * np.clip((rows - 330) / 60, 0, 1))[:, None, None] * np.array([1, .965, .985], np.float32)
    return out.clip(0, 255).astype(np.uint8)


def flame(size, turn, colors):
    """Um quadro. `turn` vai de 0 a 1 e a chama volta ao começo sem salto."""
    y, x = np.mgrid[0:CELL, 0:CELL].astype(np.float32)
    w, h, tau = size * .85, size * 1.6, 2 * np.pi * turn
    u, v = ((x + .5 - CELL / 2) * 2) / w * 1.7, ((CELL - 3 - y) * 2 + 3) / h
    sway = (np.sin(v * 8 - 3 * tau) + np.sin(v * 4.5 - 2 * tau + 1) + np.sin(v * 3 - tau + 2)) / 3 * .38 * v
    tongue = .1 * (np.sin(u * 5.4 + 2 * tau) + np.sin(u * 2.9 - v * 7.8 + 3 * tau) + np.sin(v * 12.6 + u * 1.9 - 4 * tau))
    body = 1.05 * np.clip(1 - v, 0, 1) ** .7 * np.clip(v * 7 + .45, 0, 1)
    f = 1 - np.abs(u + sway) / np.clip(body, .02, 9) * .8 - v * .55 + tongue * (.3 + v)
    out = np.zeros((CELL, CELL, 4), np.uint8)
    for limit, color in zip((.04, .24, .46, .68), colors):
        out[f > limit] = (*color, 255)
    return out


def over(base, layer, y=0):
    """Põe uma camada que se repete em cima do fundo."""
    layer = np.tile(layer, (1, base.shape[1] // layer.shape[1] + 1, 1))[:, :base.shape[1]].astype(np.float32)
    alpha = layer[..., 3:] / 255
    part = base[y:y + layer.shape[0]]
    part[:] = part * (1 - alpha) + layer[..., :3] * alpha


def card(sky, far, near, middle):
    """As três camadas juntas em uma imagem só, para o cartão e a faixa da tela de masmorras."""
    base = np.tile(sky[..., :3], (1, 2, 1))[:, :near.shape[1]].astype(np.float32)
    over(base, far, 20)
    over(base, np.roll(near, CARD_CENTER - middle, 1))
    width = round(near.shape[1] * CARD_HEIGHT / near.shape[0])
    return cv2.resize(base.clip(0, 255).astype(np.uint8), (width, CARD_HEIGHT), interpolation=cv2.INTER_AREA)


def write_mini(hunt, picture):
    """O mesmo cartão, pequeno, para as listas que mostram dezenas deles."""
    width = round(picture.shape[1] * MINI_HEIGHT / picture.shape[0])
    write(f"{hunt}-mini.webp", cv2.resize(picture, (width, MINI_HEIGHT), interpolation=cv2.INTER_AREA), 84)


def mark(m):
    """[tipo, x, y, raio, cor]: na chama a cor é o nome da folha, e some quando é a comum."""
    color = f', "{m["Color"]}"' if m["Color"] else ""
    return f'["{m["Kind"]}", {round(m["X"])}, {round(m["Y"])}, {round(m["R"])}{color}]'


def publish(folder, hunt):
    read = lambda part: with_alpha(cv2.imread(str(folder / f"{hunt}-{part}.png"), cv2.IMREAD_UNCHANGED))
    sky, far, near = read("ceu"), read("longe"), near_layer(read("perto"))
    write(f"{hunt}-ceu.webp", sky[..., :3])
    write(f"{hunt}-longe.webp", far)
    write(f"{hunt}-perto.webp", near, 90)
    picture = card(sky, far, near, CARD_AT[hunt])
    write(f"{hunt}-cartao.webp", picture, 82)
    write_mini(hunt, picture)
    marks = json.loads((folder / f"{hunt}-luzes.json").read_text(encoding="utf8"))
    return f"  {hunt}: [\n" + "\n".join(f"    {mark(m)}," for m in marks) + "\n  ],"


def with_alpha(image):
    return image if image.shape[2] == 4 else cv2.cvtColor(image, cv2.COLOR_BGR2BGRA)


def main():
    if sys.argv[1] == "--miniaturas":
        for hunt in CARD_AT:
            write_mini(hunt, cv2.imread(str(OUT / f"{hunt}-cartao.webp")))
        return
    folder = Path(sys.argv[1])
    OUT.mkdir(exist_ok=True)
    for tint, colors in COLORS.items():
        sheet = np.vstack([np.hstack([flame(size, i / FRAMES, colors) for i in range(FRAMES)]) for size in FLAMES])
        cv2.imwrite(str(OUT / f"chama{tint and '-' + tint}.png"), sheet)
    chosen, target = sys.argv[2:] or list(CARD_AT), ROOT / "client/src/novo/stage-marks.ts"
    # as masmorras que ficaram de fora mantêm as marcas que já tinham
    marks = dict(re.findall(r"^(?=  (\w+): \[$)(.*?^  \],)$", target.read_text(encoding="utf8"), re.S | re.M))
    with ThreadPool(6) as pool:
        marks.update(zip(chosen, pool.map(lambda hunt: publish(folder, hunt), chosen)))
    marks = [marks[hunt] for hunt in CARD_AT]
    target.write_text(
        "// Gerado por prototipo/tools/cenario_publish.py: fogo, luzes e fumaça de cada cenário, em pontos da camada da frente.\n"
        'import type { HuntId } from "../../../shared/dungeons.js";\nimport type { Mark } from "./stages.js";\n\n'
        "export const MARKS: Readonly<Record<HuntId, readonly Mark[]>> = {\n" + "\n".join(marks) + "\n};\n", encoding="utf8", newline="\n")


if __name__ == "__main__":
    main()
