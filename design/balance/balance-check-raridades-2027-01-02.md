# Balance Check: Mítico, Divino, Celestial e a velocidade do Arqueiro

Alvo, pedido do Igor: as raridades raríssimas têm de dar um ganho muito acima das outras, em todos os heróis. Não há GDD: os outros limites são os dos testes.

## Resultado: era CONCERNS, corrigido

## Causa
- O ganho por raridade era quase uma reta: o Celestial dava só +39% a +54% de dano sobre o Incomum.
- O Arqueiro começava com 1,6 golpe por segundo e a curva do atributo entregava 37% do bônus já no Comum: a velocidade ia de 1,84 a 2,24.

## Mudança (do Comum ao Lendário nada muda)
| O que | Antes: Mítico / Divino / Celestial | Agora |
|---|---|---|
| Ataque e vida da peça | 2,1 / 2,55 / 3,1 | 2,6 / 4 / 6 |
| Maestria do conjunto | 5 / 8 / 12 | 8 / 14 / 24 |
| Pontos dos atributos em % | 0,70 / 0,85 / 1 | 0,85 / 1,10 / 1,33 |

Atributos: `efeito = teto × pontos ÷ (pontos + metade)`. O salto neles é menor de propósito: sobra espaço para poções e fontes futuras, como os testes cobram.

Arqueiro: golpes por segundo 1,6 → 1,2, parte do dano nos golpes 0,65 → 0,63. Velocidade de ataque: teto 70% → 180%, metade em 60 → 150 pontos. Cada flecha fere 29% mais.

## Dano sobre um conjunto Incomum, nível 100
| Herói | Lendário | Mítico | Divino | Celestial | Celestial antes |
|---|---|---|---|---|---|
| Guerreiro | +13% | +33% | +60% | +103% | +45% |
| Sacerdote | +13% | +34% | +61% | +104% | +48% |
| Mago | +14% | +33% | +57% | +92% | +44% |
| Druida | +14% | +34% | +59% | +97% | +46% |
| Mago das Trevas | +15% | +38% | +68% | +114% | +54% |
| Arqueiro | +17% | +40% | +69% | +112% | +45% |
| Besteiro | +11% | +29% | +53% | +91% | +41% |
| Vida, todos | +15% | +37% | +74% | +127% | +50% |

## Golpes por segundo do Arqueiro
| Comum | Incomum | Raro | Lendário | Mítico | Divino | Celestial |
|---|---|---|---|---|---|---|
| 1,41 | 1,50 | 1,60 | 1,70 | 1,87 | 2,00 | 2,10 |

## Trios (de 35) que vencem um dos 7 chefes, na média dos 7
Nível 100 no Inferno: todo Raro 5, todo Lendário 7, todo Mítico 16, todo Divino 28. O Final Lord: 0, 0, 2 e 4.

## Ritmo
Os 4 testes passam. Trio: nível 8 em 30 min (o mínimo), nível 50 em 6,75 dias, nível 100 em 26,7 dias (antes desta mudança 28,3) e em 24,9 com varinha (antes 25,5). Ouro guardado no dia 25: 27,6 h (limite 30).
