"""Grava ao lado de cada folha PNG a cópia WebP que o jogo carrega: os mesmos pontos, em metade do tamanho.

O PNG continua sendo a fonte. Rodar de novo quando uma destas folhas mudar; os scripts que as desenham já chamam este no fim.
"""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image

NOVO = Path(__file__).resolve().parents[2] / "public/assets/novo"
SHEETS = ["icones.png", "habilidades.png", "varinhas-maestrias.png", "vila/frente.png", "pecas/*.png"]


def seen(image):
    """O que aparece na tela: a cor de um ponto transparente não conta."""
    points = np.array(image.convert("RGBA"))
    points[points[..., 3] == 0] = 0
    return points


def convert(source):
    image = Image.open(source)
    target = source.with_suffix(".webp")
    image.save(target, lossless=True, quality=100, method=6)
    assert np.array_equal(seen(image), seen(Image.open(target))), f"{source.name} mudou ao converter"
    return f"{source.name}: {source.stat().st_size // 1024} KB -> {target.stat().st_size // 1024} KB"


if __name__ == "__main__":
    files = [file for pattern in SHEETS for file in sorted(NOVO.glob(pattern))]
    with ThreadPoolExecutor(4) as pool:
        print(*pool.map(convert, files), sep="\n")
