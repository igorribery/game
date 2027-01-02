# Balance Check: vida dos heróis (issue 32)

Situação: APLICADO em 2027-01-02, com −30%. Não há GDD nem registry: os alvos são os testes de `tests/shared`.
Fontes: `shared/balance.ts`, `catalog.ts`, `combat.ts`, `stats.ts`, `abilities.ts`, `bosses.ts`, `dungeons.ts`.

## Resultado: CONCERNS

## Causa
`vida = (150 + 15 × nível + vida das peças) × vocação`. A vocação vai só de 0,90 a 1,12: o Guerreiro tem 1,12 e o Druida e o Arqueiro 1,10.

## Proposta: −30% em todos, menos no Guerreiro
| Herói | Hoje | Proposta | Vida no nível 15, peças Incomuns |
|---|---|---|---|
| Guerreiro | 1,12 | 1,12 | 554 → 554 |
| Druida | 1,10 | 0,77 | 545 → 381 |
| Arqueiro | 1,10 | 0,77 | 545 → 381 |
| Besteiro | 1,05 | 0,735 | 520 → 364 |
| Mago | 0,98 | 0,686 | 485 → 340 |
| Sacerdote | 0,95 | 0,665 | 470 → 329 |
| Mago das Trevas | 0,90 | 0,63 | 446 → 312 |

## Andar médio alcançado (35 trios, 12 masmorras)
| Cenário | Com Guerreiro | Sem Guerreiro | Vencem o andar 10, com / sem |
|---|---|---|---|
| Hoje | 6,3 | 5,9 | 41% / 29% |
| −30% | 5,5 | 4,2 | 34% / 13% |
| −45% | 5,0 | 3,3 | 31% / 10% |

Nota: heróis com nível = nível da masmorra × 1,16 + 2, peças Incomuns.

## O que −30% quebra, e o ajuste
| Achado | Ajuste proposto |
|---|---|
| Sozinhos no nível 1, cinco heróis perdem o andar 1 | Golpe do monstro no comecinho: 65% → 50% do valor (sobe até o inteiro na força 20). Testado: todos voltam a vencer |
| Brakkar Fácil cai de 16 para 7 dos 25 trios, e quase todos os chefes perdem times | Força dos 7 chefes cerca de 4 a 6 menor, um a um. O Final Lord precisa de ajuste próprio: no Inferno baixar a força não resolveu (4 de 35) |
| Melhor trio ÷ pior trio: 1,34 → 1,49 no meio e 1,52 no fim (limite 1,35) | É o Guerreiro passando a valer. Limite 1,35 dentro de cada grupo (com e sem Guerreiro: medido 1,17 a 1,33) e um limite maior entre os grupos |

## Arqueiro
- Golpes por segundo = 1,6 × (1 + velocidade de ataque). Nível 15: 1,92. Nível 100: 2,0 a 2,1. Nível 250 todo Celestial: 2,24. Teto absoluto: 2,72.
- Com a Rajada Élfica (+128% na tela da issue) chega a 4,4 por 7 s, a cada 17 s.
- O dano por segundo dele em um alvo é o segundo menor. Na caçada, com o melhor par de habilidades, fica em 4º ou 5º de 6 no Ossário e no meio do jogo.
- Conclusão: o que o deixava forte era segurar a frente com a vida do Guerreiro. Proposta: cortar a vida e não mexer no ataque.

## Aplicado
| O que | Antes | Agora |
|---|---|---|
| Golpe do monstro na força 1 (inteiro na força 20) | 65% | 50% |
| Força dos 7 chefes, Fácil / Difícil / Inferno | 38 / 68 / 83 | 34 / 64 / 79 |
| Acerto do Brakkar | −7 / −5 / −5 | −9 / −6 / −6 |
| Acerto do Ignivar e do Morgrum | −1 / −1 / −1 | −1 / −2 / −1 |
| Acerto da Skadryn | −2 / −3 / −4 | −3 / −3 / −5 |
| Acerto do Voltharion | −3 / −3 / −2 | −3 / −3 / −3 |
| Acerto do Serapheon | −2 / −1 / −2 | −3 / −1 / −2 |
| Força do Final Lord | 63 / 89 / 115 | 58 / 83 / 98 |

Acima da força 100 o ataque do monstro cresce devagar: por isso o Final Lord no Inferno precisou de um corte maior.
Times que vencem cada chefe no nível da dificuldade: perto do de antes em todos (Final Lord 11, 10 e 11 de 35; antes 10, 9 e 10).

## Limites dos testes que mudaram
- Melhor ÷ pior trio: 1,35 entre times com Guerreiro, 1,35 entre times sem ele, e 1,55 entre todos.
- Pares de habilidades da Sacerdote com cura: até 7 andares de diferença (era 5). As duas curas juntas foram do andar 69 para o 68 com Guerreiro e do 68 para o 61 sem ele; os outros pares caíram mais.
- Teste novo: no mesmo nível e com as mesmas peças, ninguém passa de 70% da vida do Guerreiro.

## Ritmo de longo prazo, com tudo aplicado
Os 4 testes de ritmo passam.

| Marco (trio) | Agora | Limites |
|---|---|---|
| Nível 20 | 0,77 dia | 0,7 a 1,25 |
| Nível 50 | 6,86 dias | 5,25 a 8,75 |
| Nível 100 | 28,3 dias | 18,75 a 32,5 |
| Nível 100, com varinha | 25,5 dias | 19 a 30,5 |
| Recorde no dia 25, com varinha | 86,6 | 80 a 98 |
| Ouro guardado no dia 25 | 28,8 h | até 30 |
