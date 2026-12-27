# Fantoche: anima os desenhos do projeto

Recorta os desenhos em partes e move cada parte com um esqueleto. Tudo em Python (cv2 e numpy).

- `puppet.py`: parte, encaixe e desenho. `biped.py`: corpo com duas pernas e arma. `robed.py`: corpo de túnica.
- `cut_vocations.py PASTA`: recorta as poses de `docs/art-references/vocations-sheet.jpeg`.
- `side.py`: Guerreiro, Mago, Druida, Sacerdote e Mago das Trevas de perfil. `turn()` gira cabeça e tronco; `face()` pinta o rosto de lado.
- `shooters.py`: Arqueiro (meio-elfo) e Besteiro, com corda, flecha e virote pintados em cada quadro.
- `orc.py`: Orc de perfil. `warrior.py`: versão antiga, de frente.
- `previa_cena.py`, `previa_chefe.py`, `previa_tamanhos.py`: cópias dos programas que geraram os vídeos e o quadro
  de tamanhos. Leem recortes de uma pasta temporária, então servem de referência, não rodam sozinhos.
- `brutes.py`: troll, minotauro, esqueleto, ciclope e demônio, com o corpo de `biped.py`.
- `beasts.py`: rato, besouro, verme e dragão. `skin.py` dobra o desenho inteiro como uma malha, sem emendas.
- `cut_monsters.py PASTA`: recorta os monstros. `cut_sheets.py`: recorte antigo, que ainda serve ao Orc.
- `pairs.ts`: os elementos em que cada monstro aparece no jogo.
- `publicar.py POSES RECORTES [NOMES]`: grava as folhas da luta em `public/assets/novo/luta/*.webp` (heróis, monstros, elementos, dourados e chefes).
- `portraits.py POSES SAIDA RECORTES`: retratos dos menus, feitos das mesmas poses.
- `../cenario_publish.py orcs PASTA`: camadas e marcas do cenário em `public/assets/novo/fase` e `stage-orcs.ts`.
