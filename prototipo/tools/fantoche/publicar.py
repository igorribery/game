"""Grava no jogo os bonecos desta pasta: python publicar.py PASTA_DAS_POSES PASTA_DOS_RECORTES [NOMES]

A primeira pasta vem de cut_vocations.py; a segunda, de cut_monsters.py e de `go run . tita PASTA` (armadura do Titã).
Cria em public/assets/novo/luta uma folha .webp por herói e, de cada monstro, uma por elemento em que ele
aparece (pairs.ts), a dourada e as de chefe.
"""
import json
import subprocess
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import cv2
import numpy as np

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
OUT = ROOT / "public/assets/novo/luta"
sys.path[:0] = [str(HERE), str(HERE.parent)]
from fight_publish import TINTS, painted, ramp  # noqa: E402

MOVES = (("idle", 12), ("run", 16), ("blow", 16), ("cast", 10), ("hurt", 6), ("fall", 10))
COLUMNS = 16
# Altura do corpo no desenho e em pontos do jogo; largura, altura e chão da folha, em pontos. Igual a sheets.ts.
HERO = dict(body=345, top=72, cell=(144, 132, 21))
ELF = dict(HERO, body=392)  # desenho de outra folha, maior
ORC = dict(body=355, top=82, cell=(160, 126, 27))
SPECS = {
    "rat": dict(body=262, top=40, cell=(84, 62, 12)), "bug": dict(body=245, top=48, cell=(92, 78, 14)),
    "rotworm": dict(body=242, top=58, cell=(150, 84, 10)), "dragon": dict(body=255, top=100, cell=(204, 138, 12)), "orc": ORC,
    "troll": dict(body=325, top=74, cell=(150, 128, 18)), "minotaur": dict(body=330, top=88, cell=(172, 144, 26)),
    "skeleton": dict(body=368, top=78, cell=(162, 124, 12)), "cyclops": dict(body=444, top=98, cell=(202, 162, 18)),
    "demon": dict(body=395, top=106, cell=(214, 152, 34)), "hydra": dict(body=321, top=120, cell=(208, 146, 14)),
    "titan": dict(body=444, top=108, cell=(250, 168, 24)),
}
DENSITY = {"hero": 2, "common": 1.5, "boss": 2.5}
WIDE = 170  # folhas mais largas que isto: chefe com menos pontos, para caber na memória do navegador


def figure(name, poses, crops):
    from orc import Orc
    from puppet import load
    from shooters import SideArbalist, SideArcher
    from side import SideDruid, SideMage, SidePriest, SideWarlock, SideWarrior
    if name == "orc":
        return Orc(load(f"{crops}/orc0.png"), load(f"{crops}/orc3.png"))
    from beasts import BEASTS
    if name in BEASTS:
        return BEASTS[name](crops)
    from giants import GIANTS
    if name in GIANTS:
        return GIANTS[name](crops)
    from brutes import BRUTES
    if name in BRUTES:
        return BRUTES[name](crops)
    if name in ("archer", "arbalist"):
        return {"archer": SideArcher, "arbalist": SideArbalist}[name](poses, crops)
    return {"warrior": SideWarrior, "mage": SideMage, "druid": SideDruid, "priest": SidePriest, "warlock": SideWarlock}[name](poses)


def shot(who, move, t, width, height, foot, zoom):
    """Um quadro, com os pés na linha do chão."""
    from puppet import draw
    if hasattr(who, "picture"):
        return who.picture(move, t, width, height, foot, zoom)
    middle = getattr(who, "middle", 130)
    layers, tilt = who.layers(move, t)
    return draw(layers, width, height, (middle - width / 2 / zoom, who.ground - (height - foot) / zoom), zoom, tilt=(tilt, (middle, who.ground - 6)), ss=2)


def row(job):
    """Uma linha da folha: todos os quadros de um movimento."""
    name, density, spec, poses, crops, (move, count) = job
    who = figure(name, poses, crops)
    width, height, foot = (round(v * density) for v in spec["cell"])
    zoom = spec["top"] * density / spec["body"]
    line = np.zeros((height, width * COLUMNS, 4), np.uint8)
    for i in range(count):
        pic = shot(who, move, i / count if move in ("idle", "run") else i / (count - 1), width, height, foot, zoom)
        line[:, i * width:(i + 1) * width] = pic[:, ::-1] if name in SPECS else pic
    if name in ("mage", "warlock"):  # o manto preto some no cenário escuro
        line[..., :3] = np.clip(line[..., :3] * 1.18, 0, 255)
    return line


def save(sheet, name):
    cv2.imwrite(str(OUT / f"{name}.webp"), sheet, [cv2.IMWRITE_WEBP_QUALITY, 92])


# No raio, pele clara vira manchas de amarelo e roxo: nestes, o amarelo fica só no brilho.
PALE = {"rat", "skeleton", "cyclops", "demon"}
BOLT = ramp("170e36 43369c 7c70ee b9b0ff fff0a0")


def hide_of(name, r, g, b):
    """O que é corpo no desenho, e não roupa ou arma: é o que toma a cor do elemento por inteiro."""
    light = .3 * r + .59 * g + .11 * b
    if name in ("orc", "troll"):
        return (g > r + 14) & (g > b + 14)
    if name == "minotaur":
        return (r > b + 14) & (g * 2 > r) & (light < 150)
    if name == "skeleton":
        return (light > 100) & (r > b + 12) & (r < b * 1.9)
    if name == "cyclops":
        return (light > 74) & (r > b + 14) & (r < b * 2.1)
    if name == "titan":  # a pedra; o bronze só puxa para a cor
        return (np.abs(r - b) < 34) & (light > 24)
    if name == "demon":
        return (r > g * 1.7) & (r > b * 1.4)
    return light > -1  # bicho sem roupa: o corpo todo


def tinted(sheet, element, name):
    """O corpo toma a cor do elemento; roupa, arma e metal só puxam para ela."""
    colors = TINTS[element]
    rgba = sheet[..., [2, 1, 0, 3]]
    strong, weak = painted(rgba, BOLT if element == "raio" and name in PALE else colors, .88), painted(rgba, colors, .84 if element == "dourado" else .3)
    r, g, b = (rgba[..., c].astype(np.int16) for c in range(3))
    skin = cv2.GaussianBlur(hide_of(name, r, g, b).astype(np.float32), (0, 0), .8)[..., None]
    out = weak * (1 - skin) + strong * skin
    out[..., 3] = rgba[..., 3]
    return out.clip(0, 255).astype(np.uint8)[..., [2, 1, 0, 3]]


def paint(job):
    sheet, name, element = job
    save(tinted(sheet, element, name.split("-")[0]), f"{name}-{element}")


def main():
    poses, crops = sys.argv[1:3]
    pairs = json.loads(subprocess.run(["node", "--import", "tsx", str(HERE / "pairs.ts")], cwd=ROOT, capture_output=True, text=True, check=True).stdout)
    heroes = [(name, "hero", ELF if name == "archer" else HERO) for name in ("warrior", "mage", "druid", "priest", "warlock", "archer", "arbalist")]
    sheets = [*heroes, *((name, "common", spec) for name, spec in SPECS.items()), *((f"{name}-chefe", "boss", spec) for name, spec in SPECS.items())]
    only = sys.argv[3:]  # nomes a gravar; sem nenhum, grava todos
    sheets = [one for one in sheets if not only or one[0].split("-")[0] in only]
    jobs = [(name.split("-")[0], DENSITY[kind] - .3 * (kind == "boss" and spec["cell"][0] > WIDE), spec, poses, crops, move) for name, kind, spec in sheets for move in MOVES]
    with ProcessPoolExecutor(9) as pool:
        lines = list(pool.map(row, jobs))
        colors = []
        for i, (name, kind, _) in enumerate(sheets):
            sheet = np.vstack(lines[i * 6:i * 6 + 6])
            save(sheet, name)
            if kind != "hero":
                used = [element for element in pairs[kind][name.split("-")[0]] if element != "fisico"]
                colors += [(sheet, name, element) for element in used + ["dourado"] * (kind == "common")]
        list(pool.map(paint, colors))


if __name__ == "__main__":
    main()
