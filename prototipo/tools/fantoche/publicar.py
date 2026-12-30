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
from painted_ones import PAINTED, painted as drawn  # noqa: E402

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
    "brakkar": dict(body=538, top=120, cell=(244, 156, 15)),
    "ignivar": dict(body=538, top=120, cell=(256, 160, 17)),
    "skadryn": dict(body=538, top=120, cell=(254, 158, 16)),
    "voltharion": dict(body=538, top=120, cell=(252, 162, 17)),
    "morgrum": dict(body=538, top=120, cell=(232, 156, 14)),
    "serapheon": dict(body=538, top=120, cell=(254, 164, 21)),
    "nyxara": dict(body=532, top=120, cell=(258, 164, 17)),
    "ashkaryn": dict(body=536, top=128, cell=(272, 176, 25)),
    "titan": dict(body=444, top=108, cell=(250, 168, 24)),
    "wolf": dict(body=260, top=62, cell=(144, 84, 11)), "lynx": dict(body=284, top=58, cell=(118, 80, 10)),
    "iceSpirit": dict(body=338, top=84, cell=(124, 108, 16)),
    "giantMole": dict(body=180, top=43, cell=(140, 62, 12)), "centipede": dict(body=176, top=42, cell=(130, 76, 18)),
    "firefly": dict(body=256, top=57, cell=(104, 90, 23)), "lunaMoth": dict(body=268, top=60, cell=(104, 108, 33)),
    "cockroach": dict(body=158, top=36, cell=(142, 96, 28)), "thief": dict(body=408, top=66, cell=(136, 84, 12)),
    "bat": dict(body=260, top=57, cell=(116, 104, 30)), "zombie": dict(body=414, top=69, cell=(142, 78, 6)),
    "wraith": dict(body=304, top=78, cell=(120, 106, 21)), "electricEel": dict(body=206, top=57, cell=(122, 82, 14)),
    "sparkToad": dict(body=206, top=51, cell=(106, 80, 7)), "electricSlime": dict(body=166, top=48, cell=(150, 84, 6)),
    "fireAnt": dict(body=160, top=45, cell=(138, 104, 39)), "salamander": dict(body=144, top=41, cell=(150, 62, 13)),
    "emberWasp": dict(body=270, top=60, cell=(100, 100, 28)), "boneArcher": dict(body=410, top=72, cell=(148, 100, 20)),
    "boneHound": dict(body=212, top=60, cell=(166, 86, 13)), "shadowSpider": dict(body=180, top=57, cell=(152, 108, 34)),
    "cursedMiner": dict(body=412, top=72, cell=(148, 110, 24)), "blindCrawler": dict(body=162, top=48, cell=(160, 80, 19)),
    "cobra": dict(body=244, top=66, cell=(142, 92, 16)), "crocodile": dict(body=126, top=36, cell=(180, 62, 13)),
    "swampWitch": dict(body=482, top=84, cell=(170, 106, 11)), "spearTroll": dict(body=456, top=108, cell=(232, 178, 29)),
    "caveBear": dict(body=234, top=90, cell=(224, 124, 21)), "acolyte": dict(body=426, top=81, cell=(166, 118, 26)),
    "livingStatue": dict(body=452, top=105, cell=(212, 150, 20)), "wisp": dict(body=302, top=66, cell=(108, 84, 12)),
    "quartzGolem": dict(body=438, top=117, cell=(234, 150, 29)), "thunderHarpy": dict(body=258, top=84, cell=(168, 148, 40)),
    "thunderRam": dict(body=250, top=78, cell=(170, 108, 13)), "orcShaman": dict(body=466, top=96, cell=(196, 136, 13)),
    "hellhound": dict(body=266, top=78, cell=(172, 110, 15)), "yeti": dict(body=448, top=114, cell=(230, 152, 34)),
    "mammoth": dict(body=290, top=110, cell=(264, 141, 15)), "iceBarbarian": dict(body=456, top=102, cell=(210, 134, 20)),
    "ghoul": dict(body=396, top=78, cell=(158, 108, 20)), "necromancer": dict(body=436, top=84, cell=(162, 122, 12)),
    "vampire": dict(body=410, top=87, cell=(178, 104, 13)),
    "carnivorousPlant": dict(body=254, top=78, cell=(178, 130, 37)), "gorgon": dict(body=470, top=87, cell=(178, 112, 21)),
    "forgeDwarf": dict(body=386, top=63, cell=(132, 86, 15)), "lightElemental": dict(body=312, top=81, cell=(112, 100, 13)),
    "goldenGolem": dict(body=420, top=114, cell=(228, 148, 29)), "lion": dict(body=254, top=69, cell=(154, 102, 14)),
    "gladiator": dict(body=444, top=90, cell=(184, 134, 24)), "griffin": dict(body=270, top=102, cell=(220, 140, 18)),
    "gargoyle": dict(body=448, top=90, cell=(186, 144, 38)), "stormMage": dict(body=482, top=90, cell=(182, 118, 12)),
    "drownedPirate": dict(body=438, top=84, cell=(172, 126, 16)), "triton": dict(body=456, top=90, cell=(184, 140, 24)),
    "abyssCrab": dict(body=192, top=72, cell=(220, 150, 37)), "drake": dict(body=284, top=87, cell=(180, 122, 16)),
    "magmaScorpion": dict(body=230, top=72, cell=(178, 128, 36)), "ifrit": dict(body=480, top=96, cell=(196, 108, 7)),
    "wyvern": dict(body=286, top=108, cell=(244, 144, 18)), "basilisk": dict(body=200, top=63, cell=(180, 96, 16)),
    "fallenAngel": dict(body=444, top=108, cell=(220, 188, 42)), "nightmare": dict(body=290, top=105, cell=(212, 140, 14)),
    "corruptPaladin": dict(body=462, top=93, cell=(190, 122, 20)), "deathKnight": dict(body=450, top=99, cell=(204, 164, 26)),
    "livingArmor": dict(body=462, top=99, cell=(202, 140, 29)), "royalMummy": dict(body=436, top=96, cell=(196, 126, 14)),
    "beholder": dict(body=324, top=90, cell=(110, 114, 17)), "soulDevourer": dict(body=340, top=102, cell=(142, 132, 20)),
    "solarEagle": dict(body=246, top=90, cell=(184, 168, 50)), "cloudGiant": dict(body=420, top=132, cell=(264, 188, 18)),
    "goldenDragon": dict(body=302, top=126, cell=(278, 172, 21)), "lightningGuard": dict(body=462, top=99, cell=(202, 166, 29)),
    "chimera": dict(body=288, top=108, cell=(212, 142, 19)), "royalSorcerer": dict(body=442, top=96, cell=(194, 134, 14)),
    "giantScarab": dict(body=212, top=66, cell=(188, 118, 20)), "sandGolem": dict(body=396, top=120, cell=(240, 160, 32)),
    "sphinx": dict(body=290, top=108, cell=(210, 148, 19)), "phoenix": dict(body=270, top=96, cell=(180, 172, 50)),
    "ashLord": dict(body=474, top=108, cell=(220, 160, 20)), "magmaDragon": dict(body=302, top=126, cell=(278, 172, 21)),
    "nagaWarrior": dict(body=428, top=96, cell=(154, 164, 36)), "ancientTurtle": dict(body=252, top=96, cell=(224, 132, 17)),
    "crystalKnight": dict(body=464, top=99, cell=(202, 148, 19)), "stainedGolem": dict(body=436, top=120, cell=(240, 154, 29)),
    "glassSeraph": dict(body=310, top=108, cell=(172, 138, 23)), "bronzeColossus": dict(body=458, top=138, cell=(276, 178, 35)),
    "behemoth": dict(body=302, top=126, cell=(286, 158, 20)), "stormElemental": dict(body=334, top=102, cell=(138, 128, 17)),
    "kraken": dict(body=320, top=114, cell=(228, 164, 36)), "leviathan": dict(body=296, top=126, cell=(242, 184, 46)),
    "wendigo": dict(body=482, top=114, cell=(230, 144, 26)), "darkEnt": dict(body=480, top=132, cell=(266, 172, 34)),
    "shadowWorm": dict(body=174, top=78, cell=(204, 120, 23)), "sunLion": dict(body=268, top=81, cell=(184, 116, 16)),
    "sunGuardian": dict(body=462, top=105, cell=(214, 166, 30)), "sunHerald": dict(body=486, top=108, cell=(208, 178, 39)),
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
    if name in PAINTED:
        return drawn(name)
    from giants import GIANTS
    if name in GIANTS:
        return GIANTS[name](crops)
    from brutes import BRUTES
    if name in BRUTES:
        return BRUTES[name](crops)
    if name in ("archer", "arbalist"):
        return {"archer": SideArcher, "arbalist": SideArbalist}[name](poses, crops)
    return {"warrior": SideWarrior, "mage": SideMage, "druid": SideDruid, "priest": SidePriest, "warlock": SideWarlock}[name](poses)


def shot(who, move, t, width, height, foot, zoom, ss=2):
    """Um quadro, com os pés na linha do chão."""
    from puppet import draw
    if hasattr(who, "picture"):
        return who.picture(move, t, width, height, foot, zoom)
    middle = getattr(who, "middle", 130)
    layers, tilt = who.layers(move, t)
    return draw(layers, width, height, (middle - width / 2 / zoom, who.ground - (height - foot) / zoom), zoom, tilt=(tilt, (middle, who.ground - 6)), ss=ss)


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
                native = name.split("-")[0] in PAINTED  # já nasce na cor do elemento
                used = [] if native else [element for element in pairs[kind][name.split("-")[0]] if element != "fisico"]
                colors += [(sheet, name, element) for element in used + ["dourado"] * (kind == "common")]
        list(pool.map(paint, colors))


if __name__ == "__main__":
    main()
