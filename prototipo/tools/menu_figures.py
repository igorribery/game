"""Recorta das folhas da luta os bonecos pequenos dos menus, para a tela não abrir a folha inteira.

uso: python prototipo/tools/menu_figures.py [NOMES]   (sem nomes, refaz todos)
Rodar depois de trocar qualquer folha de public/assets/novo/luta. Cria em luta/menu, por boneco:
  <nome>.webp         os quadros do movimento parado, em uma linha
  <nome>-quieto.webp  só o primeiro quadro
"""
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

from PIL import Image

FIGHT = Path(__file__).resolve().parents[2] / "public/assets/novo/luta"
OUT = FIGHT / "menu"
# Os mesmos números de SHEET e MOVES.idle em client/src/novo/sheets.ts.
COLUMNS, ROWS, IDLE_FRAMES = 16, 6, 12


def cut(path: Path) -> None:
    sheet = Image.open(path).convert("RGBA")
    width, height = sheet.width // COLUMNS, sheet.height // ROWS
    for frames, ending in ((IDLE_FRAMES, ""), (1, "-quieto")):
        sheet.crop((0, 0, width * frames, height)).save(OUT / f"{path.stem}{ending}.webp", quality=90, method=6)


def main() -> None:
    OUT.mkdir(exist_ok=True)
    with ProcessPoolExecutor(6) as pool:
        list(pool.map(cut, (path for path in FIGHT.glob("*.webp") if "-chefe" not in path.stem and (not sys.argv[1:] or path.stem.split("-")[0] in sys.argv[1:]))))
    files = list(OUT.glob("*.webp"))
    print(len(files), "desenhos,", sum(f.stat().st_size for f in files) // 1024, "KB")


if __name__ == "__main__":
    main()
