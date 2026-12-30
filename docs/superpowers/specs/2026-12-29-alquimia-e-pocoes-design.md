# Alquimia e poções

Aprovado pelo Igor em 2026-12-29. As regras estão em `shared/potions.ts`, `shared/work.ts` e `shared/state.ts`.

## Decisões do Igor
- O ar pesado das masmorras de XP tira 20% do dano sem elixir (antes, 50%).
- Poções de aumento de dano e de redução de golpe para os 7 elementos, com efeito pequeno.
- **Cada poção é de um herói só.** O bônus não vai para o time.
- Poção de XP: rara, cara, de nível alto. O ingrediente só cairá dos chefes da aba Chefes.
- Tela com o nível de alquimia no alto e as receitas em fileiras por nível, como as Masmorras. Sem o nível, a receita fica apagada, mas abre.
- Na Caçada, liga e desliga do automático, e quais poções cada herói tem em efeito.

## Regras
Ar pesado: `dano = dano × 0,8` sem dose. O elixir continua sendo uma dose por andar para o time todo, e custa o ouro de 12 monstros do andar (antes, 35).

| Tamanho | Dano | Golpe recebido | Ouro | Extratos | Base | Alquimia |
|---|---|---|---|---|---|---|
| Menor | +5% | −4% | 200 | 1 | 1 Muco | 10 |
| Média | +8% | −6% | 800 | 2 | 1 Muco | 30 |
| Forte | +12% | −8% | 1.700 | 3 | 1 Pó de chifre | 45 |
| XP | +50% de XP | | 13.000 | ingrediente da aba Chefes | | 50 |

- O preço é cerca de um terço do que foi proposto, porque a proposta contava uma poção para o time e agora são três.
- Dura 2 horas de caçada. No treino o tempo não corre.
- Uma de ataque, uma de defesa e uma de XP por herói. Beber outra do mesmo tipo troca a que estava.
- Ataque: `1 + mín(50%, bônus do time + poção)`, só nos golpes e magias do elemento.
- Defesa: `golpe × (1 − poção)`, só do elemento, dentro dos mesmos tetos das peças.
- XP: `XP do herói × 1,5`, uma por herói a cada 24 horas.
- Automático, por herói e desligado de início: no começo do andar repõe o que acabou, com a poção mais forte do estoque. O ataque é o do elemento que ele mais usa ali, e a defesa é a do elemento dos monstros. A poção em efeito não é trocada antes de acabar.
- O elixir tem o próprio liga e desliga, ligado de início.

## Economia
- Entra: 7 extratos. Cada monstro tem 1% de chance de soltar o do elemento dele (o material comum tem 5%). Toda faixa de nível tem os 7 elementos.
- Sai: ouro, extratos, Muco e Pó de chifre. Nada é vendido pelo jogo.

## Medido com o jogador simulado (11 contas)
| | Nível 50 | Nível 100 | Ouro guardado no dia 3 | No dia 25 |
|---|---|---|---|---|
| Sem varinha | 6,4 dias | 26,9 dias | 28 h de caçada | 25 h |
| Com varinha | 4,9 dias | 23,5 dias | 2 h | 19 h |

O ouro que sobra vem do elixir mais barato, não das poções: com o preço antigo eram 3 h no dia 3, e com o de 20 monstros seriam 16 h.

## Telas e arte
- Os frascos são desenhados por `prototipo/tools/potions_art.py` (`pocoes.png`): ataque é facetado, defesa é um escudo, o símbolo é do elemento; o metal e o número romano (I a III) marcam o tamanho. O elixir tem o grau (I a XII) no rótulo.
- Cada grau do elixir mostra o desenho das masmorras em que serve. O grau segue a força dos monstros, não o número do andar, e um grau maior também serve nos andares mais fracos.
- O Igor escolheu manter o elixir barato.

## O que falta
- A aba Chefes e o ingrediente da Poção de XP. Até lá ela aparece fechada, e o servidor recusa o pedido.
