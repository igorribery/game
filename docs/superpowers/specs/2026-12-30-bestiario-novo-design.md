# Bestiário novo

Pedido do Igor em 2026-12-30: monstros iguais apareciam em masmorras diferentes com proteções diferentes, e uma masmorra de gelo tinha bicho de raio. Ele quer realismo de MMORPG, mais variedade, 7 bosses de elemento e o Final Lord of the Elements. A arte segue o padrão dos monstros que já existem, e a criação dos novos ficou comigo.

## Regras
- Uma masmorra, um elemento, do andar 1 ao boss.
- Cada espécie vive em uma masmorra só, com elemento, proteção e nome fixos ("Lobo Branco", nunca "Lobo de Gelo" e "Lobo de Fogo").
- Três espécies por masmorra: cada uma lidera uma ala, e as outras duas fazem as demais funções das ondas. Ninguém de fora entra.
- As três espécies de uma masmorra têm a mesma proteção, porque a luta usa a da ala: assim nenhuma muda ao acompanhar outra.
- Proteções continuam de 85 a 120%, de 5 em 5; Luz contra Trevas, 125%.

## Lista (* = desenho que já existe)
| Nível | Masmorra | Espécies |
|---|---|---|
| 1 | Raízes (Terra) | Verme*, Toupeira Gigante, Centopeia |
| 1 | Toca (Luz) | Besouro-Lanterna*, Vagalume, Mariposa Lunar |
| 1 | Porão (Físico) | Rato*, Barata Gigante, Ladrão |
| 1 | Cripta Rasa (Trevas) | Morcego, Zumbi, Aparição |
| 8 | Esgoto (Raio) | Enguia Elétrica, Sapo-Faísca, Gosma Elétrica |
| 8 | Ninho de Brasas (Fogo) | Formiga de Fogo, Salamandra, Vespa de Brasa |
| 8 | Geleira Menor (Gelo) | Lobo Branco, Lince das Neves, Espírito de Gelo |
| 8 | Ossário (Físico) | Esqueleto*, Esqueleto Arqueiro, Cão de Ossos |
| 20 | Mina Abandonada (Trevas) | Aranha das Sombras, Mineiro Amaldiçoado, Rastejador Cego |
| 20 | Pântano (Terra) | Cobra, Crocodilo, Bruxa do Pântano |
| 20 | Caverna (Físico) | Troll*, Troll Lanceiro, Urso das Cavernas |
| 20 | Capela Caída (Luz) | Acólito Caído, Estátua Viva, Fogo-Fátuo |
| 35 | Pedreira (Raio) | Golem de Quartzo, Harpia do Trovão, Carneiro-Trovão |
| 35 | Acampamento (Fogo) | Orc Incendiário*, Xamã Orc, Cão Infernal |
| 35 | Passo Gelado (Gelo) | Yeti, Mamute, Bárbaro do Gelo |
| 35 | Catacumbas (Trevas) | Carniçal, Necromante, Vampiro |
| 50 | Labirinto (Terra) | Minotauro*, Górgona, Planta Carnívora |
| 50 | Forja Perdida (Luz) | Golem Dourado, Anão da Forja, Elemental de Luz |
| 50 | Arena (Físico) | Ciclope*, Gladiador, Leão |
| 50 | Torre da Tempestade (Raio) | Grifo, Gárgula, Mago da Tempestade |
| 65 | Tesouro Afundado (Gelo) | Tritão, Pirata Afogado, Caranguejo Abissal |
| 65 | Ravina Ardente (Fogo) | Dragonete, Escorpião de Magma, Ifrit |
| 65 | Covil (Terra) | Dragão Verde*, Basilisco, Serpe |
| 65 | Santuário Profanado (Trevas) | Anjo Caído, Paladino Corrompido, Pesadelo |
| 80 | Cofre do Rei Morto (Físico) | Cavaleiro Morto, Armadura Viva, Múmia Real |
| 80 | Abismo (Trevas) | Demônio*, Observador, Devorador de Almas |
| 80 | Pico Eterno (Luz) | Dragão Dourado, Gigante das Nuvens, Águia Solar |
| 80 | Trono Partido (Raio) | Guarda Relâmpago, Quimera, Feiticeiro Real |
| 120 | Cidade Soterrada (Terra) | Escaravelho Gigante, Golem de Areia, Esfinge |
| 120 | Cratera Viva (Fogo) | Dragão de Magma, Fênix, Senhor das Cinzas |
| 120 | Templo da Hidra (Gelo) | Hidra*, Naga Guerreira, Tartaruga Ancestral |
| 120 | Catedral de Vidro (Luz) | Serafim de Vidro, Cavaleiro de Cristal, Golem de Vitral |
| 200 | Cofre dos Titãs (Físico) | Titã*, Colosso de Bronze, Beemote |
| 200 | Mar de Tempestades (Raio) | Leviatã, Kraken, Elemental da Tempestade |
| 200 | Raiz Sombria (Trevas) | Ent Sombrio, Wendigo, Verme das Sombras |
| 200 | Palácio do Sol (Luz) | Leão Solar, Guardião do Sol, Arauto do Sol |

## Bosses de elemento
Brakkar (Físico), Ignivar (Fogo), Skadryn (Gelo), Voltharion (Raio), Morgrum (Terra), Serapheon (Luz), Nyxara (Trevas) e Ashkaryn, Final Lord of the Elements: os seis elementos entram a 60% e o Físico a 100%.

Como se chega neles é sugestão minha, ainda sem resposta do Igor: 10.000 abates de um elemento dão uma invocação do boss dele, sem limite; vencer os 7 dá uma do Lord. Depende da aba Chefes.

## Arte
Pintada por código em `prototipo/tools/fantoche/ink.py`, no traço das folhas atuais. Cada tipo de corpo tem um esqueleto com os seis movimentos, e a espécie só desenha as partes: `quads.py` e `beasts_painted.py` (quatro patas), `folk.py` (duas pernas), `critters.py` (insetos, voadores, serpentes, saltadores e fantasmas), `floaters.py` e `sovereigns.py`; os do nível 50 em diante estão em `folk_high.py`, `beasts_high.py`, `critters_high.py` e `floaters_high.py`. Conferir com `prova.py`, medir com `medir.py`, gravar com `publicar.py` e depois `menu_figures.py`.

## Ordem
1. Níveis 1, 8, 20 e 35: feitos (16 masmorras, 42 espécies novas). O estilo foi aprovado pelo Igor em 2026-12-30, com a Geleira Menor.
2. Níveis 50 a 200: feitos (20 masmorras, 54 espécies novas), com as 4 trocas de elemento aprovadas pelo Igor em 2026-12-30: Forja Perdida virou Luz, Santuário Profanado virou Trevas, Pico Eterno virou Luz e a Raiz Congelada virou Raiz Sombria (Trevas).
3. Os bosses, junto com a aba Chefes.

## Alcance e equilíbrio
- Até o nível 65, cada ala mantém o alcance de ataque que tinha; do 80 em diante, todas as espécies atacam com força (0,5).
- Mar de Tempestades e Cratera Viva têm a proteção ajustada para a regra do nível 220 (o melhor trio rende no máximo 1,75 vez o pior): hoje dá 1,74.
